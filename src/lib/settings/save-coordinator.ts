import {
  type ConfigResourceDetail,
  type PatchConfigFieldInput,
  patchConfigField,
} from "@/lib/hooks/use-config";
import {
  ApiError,
  isRevisionConflictError,
  isSessionExpiredError,
  isUnknownOutcomeError,
} from "@/lib/http/client";
import {
  getMappedGenericFieldNames,
  type SettingsFieldSpec,
} from "@/lib/settings/catalog";
import {
  planResourcePatchOrder,
  validateCardFields,
  validateResourceFieldConstraint,
} from "@/lib/settings/constraints";
import { SETTINGS_FIELD_COPY, SETTINGS_TEXT_COPY } from "@/lib/settings/copy";

export type FieldSaveStatus = "saved" | "failed" | "unsubmitted" | "unknown";

export type FieldSaveOutcome = {
  readonly status: FieldSaveStatus;
  readonly message?: string;
};

export type CardSaveOverallStatus =
  | "noop"
  | "saved"
  | "partial"
  | "failed"
  | "unknown"
  | "session_expired"
  | "validation_error";

export type ExecuteGenericCardSaveOptions = {
  readonly cardTitle: string;
  readonly fields: readonly SettingsFieldSpec[];
  readonly detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >;
  readonly draftValues: Readonly<Record<string, unknown>>;
  readonly patchField?: (
    input: PatchConfigFieldInput,
  ) => Promise<ConfigResourceDetail>;
  readonly onResourceUpdated?: (
    resourceId: string,
    updatedDetail: ConfigResourceDetail,
  ) => void;
};

export type ExecuteGenericCardSaveResult = {
  readonly overallStatus: CardSaveOverallStatus;
  readonly ok: boolean;
  readonly bannerTitle: string | null;
  readonly bannerMessage: string | null;
  readonly toastMessage: string | null;
  readonly fieldOutcomes: Readonly<Record<string, FieldSaveOutcome>>;
  readonly fieldErrors: Readonly<Record<string, string>>;
  readonly updatedDetails: Readonly<Record<string, ConfigResourceDetail>>;
  readonly patchedFieldCount: number;
  readonly savedFieldKeys: readonly string[];
  readonly failedFieldKeys: readonly string[];
  readonly unsubmittedFieldKeys: readonly string[];
};

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** Deep structural comparison for config field values. */
export function areConfigValuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) {
    return true;
  }

  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) {
      return false;
    }
    return left.every((item, index) =>
      areConfigValuesEqual(item, right[index]),
    );
  }

  if (isPlainObject(left) && isPlainObject(right)) {
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    if (leftKeys.length !== rightKeys.length) {
      return false;
    }
    return leftKeys.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(right, key) &&
        areConfigValuesEqual(left[key], right[key]),
    );
  }

  return false;
}

/** Read a field's baseline value from a loaded ConfigResourceDetail. */
export function getBaselineFieldValue(
  field: SettingsFieldSpec,
  detail: ConfigResourceDetail | undefined,
): unknown {
  if (field.kind === "password") {
    return "";
  }

  if (!detail || !field.fieldName) {
    return undefined;
  }

  const rootValue = detail.values?.[field.fieldName];
  if (!field.nestedPath || field.nestedPath.length === 0) {
    return rootValue;
  }

  let current: unknown = rootValue;
  for (const segment of field.nestedPath) {
    if (!isPlainObject(current)) {
      return undefined;
    }
    current = current[segment];
  }
  return current;
}

/**
 * Generate an audit reason using only card title and field display labels.
 * Config values are intentionally excluded.
 */
export function buildSettingsAuditReason(
  cardTitle: string,
  fieldLabels: readonly string[],
): string {
  const uniqueLabels: string[] = [];
  for (const label of fieldLabels) {
    const trimmed = label.trim();
    if (trimmed && !uniqueLabels.includes(trimmed)) {
      uniqueLabels.push(trimmed);
    }
  }

  const safeTitle = cardTitle.trim() || "设置";
  if (uniqueLabels.length === 0) {
    return `更新「${safeTitle}」配置`;
  }
  return `更新「${safeTitle}」：${uniqueLabels.join("、")}`;
}

/** Execute ordered, revision-checked PATCH requests for modified card fields. */
export async function executeGenericCardSave({
  cardTitle,
  fields,
  detailsByResourceId,
  draftValues,
  patchField = patchConfigField,
  onResourceUpdated,
}: ExecuteGenericCardSaveOptions): Promise<ExecuteGenericCardSaveResult> {
  const mappedFields = filterMappedGenericFields(fields);
  const resolvedValues = buildResolvedDraftMap(
    mappedFields,
    detailsByResourceId,
    draftValues,
  );
  const dirtyFieldsByResource = collectDirtyFieldsByResource(
    mappedFields,
    detailsByResourceId,
    resolvedValues,
  );

  if (dirtyFieldsByResource.size === 0) {
    return createEmptySaveResult();
  }

  const validation = validateCardFields(mappedFields, resolvedValues);
  if (!validation.valid) {
    const outcomes: Record<string, FieldSaveOutcome> = {};
    for (const [fieldKey, message] of Object.entries(validation.fieldErrors)) {
      outcomes[fieldKey] = { status: "failed", message };
    }
    return {
      overallStatus: "validation_error",
      ok: false,
      bannerTitle: SETTINGS_TEXT_COPY["save.field-failed"],
      bannerMessage: SETTINGS_TEXT_COPY["save.failed"],
      toastMessage: null,
      fieldOutcomes: outcomes,
      fieldErrors: validation.fieldErrors,
      updatedDetails: {},
      patchedFieldCount: 0,
      savedFieldKeys: [],
      failedFieldKeys: Object.keys(validation.fieldErrors),
      unsubmittedFieldKeys: [],
    };
  }

  const fieldOutcomes: Record<string, FieldSaveOutcome> = {};
  const fieldErrors: Record<string, string> = {};
  const updatedDetails: Record<string, ConfigResourceDetail> = {};
  let patchedFieldCount = 0;
  let sawSessionExpired = false;
  let sawUnknownOutcome = false;
  let sawRevisionConflict = false;
  let stopAllResources = false;

  for (const [resourceId, resourceDirtySpecs] of dirtyFieldsByResource.entries()) {
    if (stopAllResources) {
      markSpecsUnsubmitted(resourceDirtySpecs, fieldOutcomes);
      continue;
    }

    const detail = detailsByResourceId[resourceId];
    if (!hasValidRevision(detail)) {
      for (const spec of resourceDirtySpecs) {
        const message = "缺少有效配置版本号，无法安全保存。";
        fieldOutcomes[spec.key] = { status: "failed", message };
        fieldErrors[spec.key] = message;
      }
      continue;
    }

    const { specsByFieldName, targetRootValues, patchableFieldNames } =
      prepareResourceRootPatches(
        resourceId,
        resourceDirtySpecs,
        detail,
        resolvedValues,
        fieldOutcomes,
        fieldErrors,
      );

    if (patchableFieldNames.length === 0) {
      continue;
    }

    const orderedFieldNames = planResourcePatchOrder(
      resourceId,
      patchableFieldNames,
      detail.values,
      targetRootValues,
    );

    let currentRevision = detail.revision;
    let stopThisResource = false;

    for (const fieldName of orderedFieldNames) {
      const specs = specsByFieldName.get(fieldName) ?? [];
      if (stopThisResource || stopAllResources) {
        markSpecsUnsubmitted(specs, fieldOutcomes);
        continue;
      }

      const labels = specs.map((spec) => SETTINGS_FIELD_COPY[spec.key].label);
      const auditReason = buildSettingsAuditReason(cardTitle, labels);

      try {
        const updatedDetail = await patchField({
          resourceId,
          fieldName,
          revision: currentRevision,
          auditReason,
          data: { value: targetRootValues[fieldName] },
        });

        patchedFieldCount += 1;
        if (hasValidRevision(updatedDetail)) {
          currentRevision = updatedDetail.revision;
        }
        updatedDetails[resourceId] = updatedDetail;
        onResourceUpdated?.(resourceId, updatedDetail);

        for (const spec of specs) {
          fieldOutcomes[spec.key] = { status: "saved" };
        }
      } catch (error) {
        if (isSessionExpiredError(error)) {
          sawSessionExpired = true;
          stopThisResource = true;
          stopAllResources = true;
          markSpecsOutcome(
            specs,
            "failed",
            SETTINGS_TEXT_COPY["save.session-expired"],
            fieldOutcomes,
            fieldErrors,
          );
        } else if (isRevisionConflictError(error)) {
          sawRevisionConflict = true;
          stopThisResource = true;
          markSpecsOutcome(
            specs,
            "failed",
            SETTINGS_TEXT_COPY["save.revision-conflict"],
            fieldOutcomes,
            fieldErrors,
          );
        } else if (isUnknownOutcomeError(error)) {
          sawUnknownOutcome = true;
          stopThisResource = true;
          stopAllResources = true;
          markSpecsOutcome(
            specs,
            "unknown",
            SETTINGS_TEXT_COPY["save.unknown"],
            fieldOutcomes,
            fieldErrors,
          );
        } else {
          const safeMessage = resolveSafeFieldErrorMessage(error);
          markSpecsOutcome(
            specs,
            "failed",
            safeMessage,
            fieldOutcomes,
            fieldErrors,
          );
        }
      }
    }
  }

  return finalizeSaveResult({
    fieldOutcomes,
    fieldErrors,
    updatedDetails,
    patchedFieldCount,
    sawSessionExpired,
    sawUnknownOutcome,
    sawRevisionConflict,
  });
}

function filterMappedGenericFields(
  fields: readonly SettingsFieldSpec[],
): SettingsFieldSpec[] {
  const mapped: SettingsFieldSpec[] = [];
  for (const field of fields) {
    if (
      (field.source !== "generic" && field.source !== "nested") ||
      field.kind === "object" ||
      !field.resourceId ||
      !field.fieldName
    ) {
      continue;
    }

    if (!getMappedGenericFieldNames(field.resourceId).has(field.fieldName)) {
      continue;
    }

    mapped.push(field);
  }
  return mapped;
}

function buildResolvedDraftMap(
  fields: readonly SettingsFieldSpec[],
  detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >,
  draftValues: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const resolved: Record<string, unknown> = {};
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(draftValues, field.key)) {
      const rawDraft = draftValues[field.key];
      if (
        field.kind === "password" &&
        typeof rawDraft === "string" &&
        rawDraft.trim() === "******"
      ) {
        resolved[field.key] = "";
      } else {
        resolved[field.key] = rawDraft;
      }
    } else {
      const detail = field.resourceId
        ? detailsByResourceId[field.resourceId]
        : undefined;
      resolved[field.key] = getBaselineFieldValue(field, detail);
    }
  }
  return resolved;
}

function collectDirtyFieldsByResource(
  fields: readonly SettingsFieldSpec[],
  detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >,
  resolvedValues: Readonly<Record<string, unknown>>,
): Map<string, SettingsFieldSpec[]> {
  const dirtyByResource = new Map<string, SettingsFieldSpec[]>();

  for (const field of fields) {
    if (!field.resourceId || !field.fieldName) {
      continue;
    }

    const detail = detailsByResourceId[field.resourceId];
    const baseValue = getBaselineFieldValue(field, detail);
    const nextValue = resolvedValues[field.key];
    if (areConfigValuesEqual(baseValue, nextValue)) {
      continue;
    }

    let list = dirtyByResource.get(field.resourceId);
    if (!list) {
      list = [];
      dirtyByResource.set(field.resourceId, list);
    }
    list.push(field);
  }

  return dirtyByResource;
}

function hasValidRevision(
  detail: ConfigResourceDetail | undefined,
): detail is ConfigResourceDetail {
  return (
    detail !== undefined &&
    typeof detail.revision === "number" &&
    Number.isInteger(detail.revision) &&
    detail.revision > 0
  );
}

function prepareResourceRootPatches(
  resourceId: string,
  dirtySpecs: readonly SettingsFieldSpec[],
  detail: ConfigResourceDetail,
  resolvedValues: Readonly<Record<string, unknown>>,
  fieldOutcomes: Record<string, FieldSaveOutcome>,
  fieldErrors: Record<string, string>,
): {
  specsByFieldName: Map<string, SettingsFieldSpec[]>;
  targetRootValues: Record<string, unknown>;
  patchableFieldNames: string[];
} {
  const specsByFieldName = new Map<string, SettingsFieldSpec[]>();
  for (const spec of dirtySpecs) {
    if (!spec.fieldName) {
      continue;
    }
    let list = specsByFieldName.get(spec.fieldName);
    if (!list) {
      list = [];
      specsByFieldName.set(spec.fieldName, list);
    }
    list.push(spec);
  }

  const targetRootValues: Record<string, unknown> = {};
  const patchableFieldNames: string[] = [];

  for (const [fieldName, specs] of specsByFieldName.entries()) {
    const hasNested = specs.some(
      (spec) => spec.nestedPath && spec.nestedPath.length > 0,
    );

    if (!hasNested) {
      targetRootValues[fieldName] = resolvedValues[specs[0].key];
      patchableFieldNames.push(fieldName);
      continue;
    }

    const synthesized = synthesizeNestedPatchValue(
      detail.values[fieldName],
      specs,
      resolvedValues,
    );

    if (!synthesized.ok) {
      markSpecsOutcome(
        specs,
        "failed",
        synthesized.errorMessage,
        fieldOutcomes,
        fieldErrors,
      );
      continue;
    }

    const synthesizedError = validateResourceFieldConstraint(
      resourceId,
      fieldName,
      synthesized.value,
      {
        ...detail.values,
        ...targetRootValues,
        [fieldName]: synthesized.value,
      },
    );
    if (synthesizedError) {
      markSpecsOutcome(
        specs,
        "failed",
        synthesizedError,
        fieldOutcomes,
        fieldErrors,
      );
      continue;
    }

    targetRootValues[fieldName] = synthesized.value;
    patchableFieldNames.push(fieldName);
  }

  return { specsByFieldName, targetRootValues, patchableFieldNames };
}

function synthesizeNestedPatchValue(
  baseRoot: unknown,
  specs: readonly SettingsFieldSpec[],
  resolvedValues: Readonly<Record<string, unknown>>,
):
  | { readonly ok: true; readonly value: Record<string, unknown> }
  | { readonly ok: false; readonly errorMessage: string } {
  if (!isPlainObject(baseRoot)) {
    return {
      ok: false,
      errorMessage: "基础配置结构不是对象，已停止合并以防止覆盖其他字段。",
    };
  }

  const clonedRoot = clonePlainValue(baseRoot);
  if (!isPlainObject(clonedRoot)) {
    return {
      ok: false,
      errorMessage: "基础配置结构不是对象，已停止合并以防止覆盖其他字段。",
    };
  }

  for (const spec of specs) {
    const path = spec.nestedPath;
    if (!path || path.length === 0) {
      continue;
    }

    let cursor: Record<string, unknown> = clonedRoot;
    for (let i = 0; i < path.length - 1; i += 1) {
      const segment = path[i];
      const existing = cursor[segment];
      if (existing === undefined) {
        const nextObj: Record<string, unknown> = {};
        cursor[segment] = nextObj;
        cursor = nextObj;
      } else if (isPlainObject(existing)) {
        cursor = existing;
      } else {
        return {
          ok: false,
          errorMessage: "嵌套配置节点不是对象，无法安全写入。",
        };
      }
    }

    const leafKey = path[path.length - 1];
    cursor[leafKey] = clonePlainValue(resolvedValues[spec.key]);
  }

  return { ok: true, value: clonedRoot };
}

function clonePlainValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => clonePlainValue(item));
  }
  if (isPlainObject(value)) {
    const copy: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      copy[key] = clonePlainValue(entry);
    }
    return copy;
  }
  return value;
}

function markSpecsUnsubmitted(
  specs: readonly SettingsFieldSpec[],
  fieldOutcomes: Record<string, FieldSaveOutcome>,
): void {
  for (const spec of specs) {
    fieldOutcomes[spec.key] = {
      status: "unsubmitted",
      message: SETTINGS_TEXT_COPY["save.field-unsubmitted"],
    };
  }
}

function markSpecsOutcome(
  specs: readonly SettingsFieldSpec[],
  status: FieldSaveStatus,
  message: string,
  fieldOutcomes: Record<string, FieldSaveOutcome>,
  fieldErrors: Record<string, string>,
): void {
  for (const spec of specs) {
    fieldOutcomes[spec.key] = { status, message };
    fieldErrors[spec.key] = message;
  }
}

function resolveSafeFieldErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const trimmed = error.message.trim();
    if (trimmed) {
      return trimmed.slice(0, 200);
    }
  }
  return SETTINGS_TEXT_COPY["save.field-failed"];
}

function createEmptySaveResult(): ExecuteGenericCardSaveResult {
  return {
    overallStatus: "noop",
    ok: true,
    bannerTitle: null,
    bannerMessage: null,
    toastMessage: null,
    fieldOutcomes: {},
    fieldErrors: {},
    updatedDetails: {},
    patchedFieldCount: 0,
    savedFieldKeys: [],
    failedFieldKeys: [],
    unsubmittedFieldKeys: [],
  };
}

function finalizeSaveResult({
  fieldOutcomes,
  fieldErrors,
  updatedDetails,
  patchedFieldCount,
  sawSessionExpired,
  sawUnknownOutcome,
  sawRevisionConflict,
}: {
  fieldOutcomes: Record<string, FieldSaveOutcome>;
  fieldErrors: Record<string, string>;
  updatedDetails: Record<string, ConfigResourceDetail>;
  patchedFieldCount: number;
  sawSessionExpired: boolean;
  sawUnknownOutcome: boolean;
  sawRevisionConflict: boolean;
}): ExecuteGenericCardSaveResult {
  const savedFieldKeys: string[] = [];
  const failedFieldKeys: string[] = [];
  const unsubmittedFieldKeys: string[] = [];

  for (const [key, outcome] of Object.entries(fieldOutcomes)) {
    if (outcome.status === "saved") {
      savedFieldKeys.push(key);
    } else if (outcome.status === "unsubmitted") {
      unsubmittedFieldKeys.push(key);
    } else {
      failedFieldKeys.push(key);
    }
  }

  let overallStatus: CardSaveOverallStatus;
  let ok = false;
  let bannerTitle: string | null;
  let bannerMessage: string | null;
  let toastMessage: string | null = null;

  if (sawSessionExpired) {
    overallStatus = "session_expired";
    bannerTitle = SETTINGS_TEXT_COPY["save.session-expired"];
    bannerMessage = SETTINGS_TEXT_COPY["save.session-expired"];
  } else if (sawUnknownOutcome) {
    overallStatus = "unknown";
    bannerTitle = SETTINGS_TEXT_COPY["save.unknown"];
    bannerMessage = SETTINGS_TEXT_COPY["save.unknown-message"];
  } else if (
    savedFieldKeys.length > 0 &&
    failedFieldKeys.length === 0 &&
    unsubmittedFieldKeys.length === 0
  ) {
    overallStatus = "saved";
    ok = true;
    bannerTitle = SETTINGS_TEXT_COPY.G17;
    bannerMessage = SETTINGS_TEXT_COPY.G18;
    toastMessage = SETTINGS_TEXT_COPY.G18;
  } else if (
    savedFieldKeys.length > 0 &&
    (failedFieldKeys.length > 0 || unsubmittedFieldKeys.length > 0)
  ) {
    overallStatus = "partial";
    bannerTitle = SETTINGS_TEXT_COPY["save.partial"];
    bannerMessage = sawRevisionConflict
      ? `${SETTINGS_TEXT_COPY["save.partial-message"]}\n${SETTINGS_TEXT_COPY["save.revision-conflict"]}`
      : SETTINGS_TEXT_COPY["save.partial-message"];
  } else {
    overallStatus = "failed";
    bannerTitle = SETTINGS_TEXT_COPY["save.field-failed"];
    bannerMessage = sawRevisionConflict
      ? SETTINGS_TEXT_COPY["save.revision-conflict"]
      : SETTINGS_TEXT_COPY["save.failed"];
  }

  return {
    overallStatus,
    ok,
    bannerTitle,
    bannerMessage,
    toastMessage,
    fieldOutcomes,
    fieldErrors,
    updatedDetails,
    patchedFieldCount,
    savedFieldKeys,
    failedFieldKeys,
    unsubmittedFieldKeys,
  };
}
