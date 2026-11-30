import type { SettingsFieldSpec } from "@/lib/settings/catalog";

/** Validation specification for an individual resource field. */
export type FieldConstraintSpec =
  | { readonly kind: "boolean" }
  | {
      readonly kind: "string";
      readonly minLength?: number;
      readonly maxLength?: number;
      readonly nonEmpty?: boolean;
    }
  | {
      readonly kind: "integer";
      readonly min?: number;
      readonly max?: number;
    }
  | {
      readonly kind: "number";
      readonly min?: number;
      readonly max?: number;
    }
  | {
      readonly kind: "enum";
      readonly options: readonly string[];
    }
  | {
      readonly kind: "custom";
      readonly validate: (
        value: unknown,
        resourceValues: Readonly<Record<string, unknown>>,
      ) => string | null;
    };

/**
 * Cross-field invariant evaluated against a resource's candidate state.
 * Used both for card validation and intermediate-state patch ordering.
 */
export type CrossFieldInvariant = {
  readonly id: string;
  readonly fields: readonly string[];
  readonly targetField?: string;
  readonly message: string;
  readonly predicate: (values: Readonly<Record<string, unknown>>) => boolean;
};

/** Validation and ordering configuration for a settings resource. */
export type ResourceConstraintSpec = {
  readonly fields: Readonly<Record<string, FieldConstraintSpec>>;
  readonly crossFieldInvariants?: readonly CrossFieldInvariant[];
  readonly preferredOrder?: readonly string[];
};

export type CardValidationResult = {
  readonly valid: boolean;
  readonly fieldErrors: Readonly<Record<string, string>>;
};

const resourceConstraintRegistry = new Map<string, ResourceConstraintSpec>([
  [
    "komari_context",
    {
      fields: {
        error_notify_enabled: { kind: "boolean" },
        bot_nickname: { kind: "string" },
        redis_db: { kind: "integer", min: 0, max: 15 },
      },
    },
  ],
  [
    "user_data",
    {
      fields: {
        initial_favorability: { kind: "integer", min: 0, max: 400 },
        max_favorability_delta_per_reply: { kind: "integer", min: 1, max: 20 },
      },
    },
  ],
]);

/** Register or extend validation and ordering rules for a resource. */
export function registerResourceConstraints(
  resourceId: string,
  spec: ResourceConstraintSpec,
): void {
  resourceConstraintRegistry.set(resourceId, spec);
}

/** Look up constraint rules registered for a resource. */
export function getResourceConstraints(
  resourceId: string,
): ResourceConstraintSpec | undefined {
  return resourceConstraintRegistry.get(resourceId);
}

/** Compute the constraint lookup key for a field, including dotted nested paths. */
export function getConstraintKeyForField(field: SettingsFieldSpec): string | null {
  if (!field.fieldName) {
    return null;
  }
  if (field.nestedPath && field.nestedPath.length > 0) {
    return `${field.fieldName}.${field.nestedPath.join(".")}`;
  }
  return field.fieldName;
}

/** Validate a value against a specific registered constraint key on a resource. */
export function validateResourceFieldConstraint(
  resourceId: string,
  constraintKey: string,
  value: unknown,
  resourceValues: Readonly<Record<string, unknown>> = {},
): string | null {
  const spec = resourceConstraintRegistry.get(resourceId);
  const constraint = spec?.fields[constraintKey];
  if (!constraint) {
    return null;
  }

  return checkFieldConstraint(constraint, value, resourceValues);
}

/** Validate a single field value against its registered constraint rule. */
export function validateFieldValue(
  field: SettingsFieldSpec,
  value: unknown,
  resourceValues: Readonly<Record<string, unknown>> = {},
): string | null {
  if (!field.resourceId || field.kind === "object") {
    return null;
  }

  const constraintKey = getConstraintKeyForField(field);
  if (!constraintKey) {
    return null;
  }

  return validateResourceFieldConstraint(
    field.resourceId,
    constraintKey,
    value,
    resourceValues,
  );
}

/** Validate all mapped fields on a card and any applicable cross-field invariants. */
export function validateCardFields(
  fields: readonly SettingsFieldSpec[],
  draftValues: Readonly<Record<string, unknown>>,
): CardValidationResult {
  const fieldErrors: Record<string, string> = {};
  const valuesByResource = new Map<string, Record<string, unknown>>();
  const fieldsByResource = new Map<string, Map<string, SettingsFieldSpec>>();

  for (const field of fields) {
    if (!field.resourceId || field.kind === "object") {
      continue;
    }

    const constraintKey = getConstraintKeyForField(field);
    if (!constraintKey) {
      continue;
    }

    const value = readDraftValueForField(field, draftValues);
    let resValues = valuesByResource.get(field.resourceId);
    if (!resValues) {
      resValues = {};
      valuesByResource.set(field.resourceId, resValues);
    }
    resValues[constraintKey] = value;

    let resFields = fieldsByResource.get(field.resourceId);
    if (!resFields) {
      resFields = new Map();
      fieldsByResource.set(field.resourceId, resFields);
    }
    resFields.set(constraintKey, field);
  }

  for (const field of fields) {
    if (!field.resourceId || !field.fieldName || field.kind === "object") {
      continue;
    }

    const value = readDraftValueForField(field, draftValues);
    const resourceValues = valuesByResource.get(field.resourceId) ?? {};
    const error = validateFieldValue(field, value, resourceValues);
    if (error) {
      fieldErrors[field.key] = error;
    }
  }

  for (const [resourceId, resourceValues] of valuesByResource.entries()) {
    const spec = resourceConstraintRegistry.get(resourceId);
    const invariants = spec?.crossFieldInvariants;
    const resFields = fieldsByResource.get(resourceId);
    if (!invariants || !resFields) {
      continue;
    }

    for (const invariant of invariants) {
      const allPresent = invariant.fields.every((name) => resFields.has(name));
      if (!allPresent) {
        continue;
      }

      if (!invariant.predicate(resourceValues)) {
        const targetFieldName = invariant.targetField ?? invariant.fields[0];
        const targetField = targetFieldName
          ? resFields.get(targetFieldName)
          : undefined;
        if (targetField && !fieldErrors[targetField.key]) {
          fieldErrors[targetField.key] = invariant.message;
        }
      }
    }
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

/**
 * Order dirty root field patches for a resource so that intermediate states
 * satisfy cross-field invariant predicates whenever a valid sequence exists.
 */
export function planResourcePatchOrder(
  resourceId: string,
  dirtyFieldNames: readonly string[],
  baseValues: Readonly<Record<string, unknown>>,
  targetValues: Readonly<Record<string, unknown>>,
): readonly string[] {
  const uniqueFields = deduplicateWithPreferredOrder(
    dirtyFieldNames,
    resourceConstraintRegistry.get(resourceId)?.preferredOrder,
  );
  if (uniqueFields.length <= 1) {
    return uniqueFields;
  }

  const invariants = resourceConstraintRegistry.get(resourceId)?.crossFieldInvariants;
  if (!invariants || invariants.length === 0) {
    return uniqueFields;
  }

  const dirtySet = new Set(uniqueFields);
  const finalState: Record<string, unknown> = { ...baseValues };
  for (const fieldName of uniqueFields) {
    if (Object.prototype.hasOwnProperty.call(targetValues, fieldName)) {
      finalState[fieldName] = targetValues[fieldName];
    }
  }

  const activeInvariants = invariants.filter(
    (inv) =>
      inv.fields.some((f) => dirtySet.has(f)) &&
      inv.fields.every(
        (f) =>
          Object.prototype.hasOwnProperty.call(baseValues, f) ||
          Object.prototype.hasOwnProperty.call(targetValues, f),
      ) &&
      inv.predicate(finalState),
  );

  if (activeInvariants.length === 0) {
    return uniqueFields;
  }

  const ordered = searchInvariantSafeOrder(
    uniqueFields,
    { ...baseValues },
    targetValues,
    activeInvariants,
  );

  return ordered ?? uniqueFields;
}

/** Return registered enum options for a select field constraint, if any. */
export function getFieldEnumOptions(
  field: SettingsFieldSpec,
): readonly string[] | null {
  if (!field.resourceId) {
    return null;
  }
  const constraintKey = getConstraintKeyForField(field);
  if (!constraintKey) {
    return null;
  }
  const constraint = resourceConstraintRegistry.get(field.resourceId)?.fields[
    constraintKey
  ];
  return constraint?.kind === "enum" ? constraint.options : null;
}

function readDraftValueForField(
  field: SettingsFieldSpec,
  draftValues: Readonly<Record<string, unknown>>,
): unknown {
  if (Object.prototype.hasOwnProperty.call(draftValues, field.key)) {
    return draftValues[field.key];
  }

  if (field.nestedPath && field.nestedPath.length > 0) {
    const constraintKey = getConstraintKeyForField(field);
    if (
      constraintKey &&
      Object.prototype.hasOwnProperty.call(draftValues, constraintKey)
    ) {
      return draftValues[constraintKey];
    }

    if (
      field.fieldName &&
      Object.prototype.hasOwnProperty.call(draftValues, field.fieldName)
    ) {
      let current: unknown = draftValues[field.fieldName];
      for (const segment of field.nestedPath) {
        if (
          typeof current !== "object" ||
          current === null ||
          Array.isArray(current)
        ) {
          return undefined;
        }
        current = (current as Record<string, unknown>)[segment];
      }
      return current;
    }

    return undefined;
  }

  if (
    field.fieldName &&
    Object.prototype.hasOwnProperty.call(draftValues, field.fieldName)
  ) {
    return draftValues[field.fieldName];
  }

  return undefined;
}

function checkFieldConstraint(
  constraint: FieldConstraintSpec,
  value: unknown,
  resourceValues: Readonly<Record<string, unknown>>,
): string | null {
  switch (constraint.kind) {
    case "boolean":
      return typeof value === "boolean" ? null : "请选择开启或关闭";
    case "string": {
      if (typeof value !== "string") {
        return "请输入有效的文本";
      }
      if (constraint.nonEmpty && value.trim().length === 0) {
        return "此项不能为空";
      }
      if (
        constraint.minLength !== undefined &&
        value.length < constraint.minLength
      ) {
        return `长度不能少于 ${constraint.minLength} 个字符`;
      }
      if (
        constraint.maxLength !== undefined &&
        value.length > constraint.maxLength
      ) {
        return `长度不能超过 ${constraint.maxLength} 个字符`;
      }
      return null;
    }
    case "integer":
      return checkNumericRange(value, constraint.min, constraint.max, true);
    case "number":
      return checkNumericRange(value, constraint.min, constraint.max, false);
    case "enum":
      return typeof value === "string" && constraint.options.includes(value)
        ? null
        : `请选择有效选项：${constraint.options.join(" / ")}`;
    case "custom":
      return constraint.validate(value, resourceValues);
  }
}

function checkNumericRange(
  value: unknown,
  min: number | undefined,
  max: number | undefined,
  requireInteger: boolean,
): string | null {
  const validNumber =
    typeof value === "number" &&
    Number.isFinite(value) &&
    (!requireInteger || Number.isInteger(value));

  if (!validNumber) {
    return formatRangeMessage(min, max, requireInteger);
  }

  if (min !== undefined && value < min) {
    return formatRangeMessage(min, max, requireInteger);
  }

  if (max !== undefined && value > max) {
    return formatRangeMessage(min, max, requireInteger);
  }

  return null;
}

function formatRangeMessage(
  min: number | undefined,
  max: number | undefined,
  requireInteger: boolean,
): string {
  const kindLabel = requireInteger ? "整数" : "数字";
  if (min !== undefined && max !== undefined) {
    return `请输入 ${min} 至 ${max} 之间的${kindLabel}`;
  }
  if (min !== undefined) {
    return `请输入不小于 ${min} 的${kindLabel}`;
  }
  if (max !== undefined) {
    return `请输入不大于 ${max} 的${kindLabel}`;
  }
  return `请输入有效的${kindLabel}`;
}

function deduplicateWithPreferredOrder(
  dirtyFieldNames: readonly string[],
  preferredOrder?: readonly string[],
): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const name of dirtyFieldNames) {
    if (!seen.has(name)) {
      seen.add(name);
      unique.push(name);
    }
  }

  if (!preferredOrder || preferredOrder.length === 0) {
    return unique;
  }

  const rank = new Map<string, number>();
  preferredOrder.forEach((name, idx) => rank.set(name, idx));
  return [...unique].sort((a, b) => {
    const ra = rank.get(a) ?? Number.MAX_SAFE_INTEGER;
    const rb = rank.get(b) ?? Number.MAX_SAFE_INTEGER;
    return ra - rb;
  });
}

function searchInvariantSafeOrder(
  candidates: readonly string[],
  initialState: Record<string, unknown>,
  targetValues: Readonly<Record<string, unknown>>,
  invariants: readonly CrossFieldInvariant[],
): string[] | null {
  const maxStates = 512;
  let visitedCount = 0;

  function dfs(
    remaining: readonly string[],
    currentState: Record<string, unknown>,
  ): string[] | null {
    if (remaining.length === 0) {
      return [];
    }

    visitedCount += 1;
    if (visitedCount > maxStates) {
      return null;
    }

    for (let i = 0; i < remaining.length; i += 1) {
      const fieldName = remaining[i];
      const nextState: Record<string, unknown> = {
        ...currentState,
        [fieldName]: targetValues[fieldName],
      };

      const holdsAll = invariants.every((inv) => inv.predicate(nextState));
      if (!holdsAll) {
        continue;
      }

      const nextRemaining = [
        ...remaining.slice(0, i),
        ...remaining.slice(i + 1),
      ];
      const tail = dfs(nextRemaining, nextState);
      if (tail !== null) {
        return [fieldName, ...tail];
      }
    }

    return null;
  }

  return dfs(candidates, initialState);
}
