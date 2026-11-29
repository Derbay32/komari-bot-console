import { createElement } from "react";

import {
  type CardRenderer,
  registerSettingsCard,
} from "@/components/config/card-registry";
import { GenericSettingsCard } from "@/components/config/generic-settings-card";
import type { SettingsFieldSpec } from "@/lib/settings/catalog";
import {
  type CardValidationResult,
  registerResourceConstraints,
} from "@/lib/settings/constraints";
import { isPlainObject } from "@/lib/settings/save-coordinator";

export const ENTERTAINMENT_CATEGORY_ID = "C07" as const;

export const ENTERTAINMENT_CARD_IDS = [
  "sr",
  "roulette-copy",
  "roulette-weights",
] as const;

export const SR_LIST_CHUNK_SIZE_RANGE = { min: 5, max: 50 } as const;
export const SR_REDIS_DB_RANGE = { min: 0, max: 15 } as const;
export const SR_LIST_MAX_ITEMS = 500;

export const ROULETTE_WEIGHT_FIELD_NAMES = [
  "item_weight_magnifier",
  "item_weight_beer",
  "item_weight_burst",
  "item_weight_lock",
] as const;

export type RouletteWeightFieldName =
  (typeof ROULETTE_WEIGHT_FIELD_NAMES)[number];

export const ACTION_COPY_POOL_ALLOWED_PLACEHOLDERS = {
  created: ["name"],
  joined: ["name"],
  left: ["name"],
  host_transferred: ["name"],
  started: ["name"],
  shoot: ["name", "kind"],
  reloaded: ["name", "kind"],
  turn_ended: ["name", "kind"],
  forfeited: ["name"],
  item_used: ["name"],
  item_discarded: ["name"],
  item_choice_pending: ["name", "kind"],
  item_choice_updated: ["name", "kind"],
  lock_used: ["actor", "target", "tag"],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type ActionCopyPoolKey =
  keyof typeof ACTION_COPY_POOL_ALLOWED_PLACEHOLDERS;

export const ACTION_COPY_POOL_KEYS = Object.keys(
  ACTION_COPY_POOL_ALLOWED_PLACEHOLDERS,
) as readonly ActionCopyPoolKey[];

export const FINAL_COPY_POOL_KEYS = ["shot", "forfeit", "timeout"] as const;

export type FinalCopyPoolKey = (typeof FINAL_COPY_POOL_KEYS)[number];

export const FINAL_COPY_POOL_REQUIRED_PLACEHOLDERS = [
  "winner",
  "event",
  "wins",
] as const;

const ALL_ACTION_COPY_PLACEHOLDERS = [
  "name",
  "kind",
  "actor",
  "target",
  "tag",
] as const;

const ACTION_COPY_KEY_SET: ReadonlySet<string> = new Set(ACTION_COPY_POOL_KEYS);
const FINAL_COPY_KEY_SET: ReadonlySet<string> = new Set(FINAL_COPY_POOL_KEYS);
const ROULETTE_WEIGHT_SUM_ERROR =
  "四种道具的权重之和必须大于 0，请至少保留一项权重大于 0。";

function formatPlaceholderList(placeholders: readonly string[]): string {
  return placeholders.map((name) => `{${name}}`).join("、");
}

function validateBooleanValue(value: unknown): string | null {
  return typeof value === "boolean" ? null : "请选择开启或关闭";
}

function validateIntegerRange(
  value: unknown,
  min?: number,
  max?: number,
): string | null {
  if (typeof value !== "number" || !Number.isFinite(value) || !Number.isInteger(value)) {
    if (min !== undefined && max !== undefined) {
      return `请输入 ${min} 至 ${max} 之间的整数`;
    }
    if (min !== undefined) {
      return `请输入不小于 ${min} 的整数`;
    }
    return "请输入有效的整数";
  }

  if (min !== undefined && value < min) {
    return max !== undefined
      ? `请输入 ${min} 至 ${max} 之间的整数`
      : `请输入不小于 ${min} 的整数`;
  }

  if (max !== undefined && value > max) {
    return min !== undefined
      ? `请输入 ${min} 至 ${max} 之间的整数`
      : `请输入不大于 ${max} 的整数`;
  }

  return null;
}

function isNonNegativeInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= 0
  );
}

function readWeightValue(
  values: Readonly<Record<string, unknown>>,
  fieldName: RouletteWeightFieldName,
): unknown {
  const fullKey = `komari_roulette.${fieldName}`;
  if (Object.prototype.hasOwnProperty.call(values, fullKey)) {
    return values[fullKey];
  }
  return values[fieldName];
}

function areAllRouletteWeightsValidIntegers(
  values: Readonly<Record<string, unknown>>,
): boolean {
  return ROULETTE_WEIGHT_FIELD_NAMES.every((fieldName) =>
    isNonNegativeInteger(readWeightValue(values, fieldName)),
  );
}

type FormatScanResult =
  | { readonly ok: true; readonly counts: ReadonlyMap<string, number> }
  | { readonly ok: false; readonly error: string };

/**
 * Scan a Python `str.format` template string, rejecting HTML angle brackets,
 * positional/numbered placeholders, conversion flags, format specs, malformed
 * braces, and unallowed placeholder names.
 */
function scanFormatTemplate(
  text: string,
  allowedPlaceholders: readonly string[],
): FormatScanResult {
  if (text.includes("<") || text.includes(">")) {
    return { ok: false, error: "文案不能包含尖括号 < 或 >。" };
  }

  const allowedSet = new Set(allowedPlaceholders);
  const counts = new Map<string, number>();

  let index = 0;
  while (index < text.length) {
    const ch = text[index];
    if (ch === "{") {
      if (text[index + 1] === "{") {
        index += 2;
        continue;
      }

      let closeIndex = index + 1;
      while (closeIndex < text.length && text[closeIndex] !== "}") {
        if (text[closeIndex] === "{") {
          return { ok: false, error: "文案中存在未闭合或嵌套的大括号。" };
        }
        closeIndex += 1;
      }

      if (closeIndex >= text.length) {
        return { ok: false, error: "文案中存在未闭合的大括号 {。" };
      }

      const rawField = text.slice(index + 1, closeIndex);
      if (rawField.length === 0) {
        return { ok: false, error: "不能使用空占位符 {}。" };
      }
      if (rawField.includes("!")) {
        return {
          ok: false,
          error: "占位符不能包含转换标志（如 !r、!s、!a）。",
        };
      }
      if (rawField.includes(":")) {
        return {
          ok: false,
          error: "占位符不能包含格式说明符（如 :...）。",
        };
      }
      if (/^\d+$/.test(rawField)) {
        return {
          ok: false,
          error: `不能使用位置占位符 {${rawField}}。`,
        };
      }
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(rawField)) {
        return {
          ok: false,
          error: `占位符 {${rawField}} 格式无效。`,
        };
      }
      if (!allowedSet.has(rawField)) {
        return {
          ok: false,
          error: `不允许使用占位符 {${rawField}}，仅允许：${formatPlaceholderList(allowedPlaceholders)}。`,
        };
      }

      counts.set(rawField, (counts.get(rawField) ?? 0) + 1);
      index = closeIndex + 1;
      continue;
    }

    if (ch === "}") {
      if (text[index + 1] === "}") {
        index += 2;
        continue;
      }
      return { ok: false, error: "文案中存在未匹配的右大括号 }。" };
    }

    index += 1;
  }

  return { ok: true, counts };
}

function validateTemplateString(
  item: unknown,
  allowedPlaceholders: readonly string[],
  requiredOncePlaceholders: readonly string[] = [],
): string | null {
  if (typeof item !== "string" || item.trim().length === 0) {
    return "文案必须是非空字符串。";
  }

  const scan = scanFormatTemplate(item, allowedPlaceholders);
  if (!scan.ok) {
    return scan.error;
  }

  for (const required of requiredOncePlaceholders) {
    const count = scan.counts.get(required) ?? 0;
    if (count === 0) {
      return `终局文案必须包含占位符 {${required}}。`;
    }
    if (count > 1) {
      return `终局文案中占位符 {${required}} 只能出现 1 次，当前出现了 ${count} 次。`;
    }
  }

  return null;
}

function validateCopyPoolList(
  value: unknown,
  label: string,
  validateItem: (item: unknown) => string | null,
): string | null {
  if (!Array.isArray(value)) {
    return `${label}必须为字符串列表。`;
  }
  if (value.length === 0) {
    return `${label}不能为空，至少需要保留 1 条文案。`;
  }

  for (let index = 0; index < value.length; index += 1) {
    const itemError = validateItem(value[index]);
    if (itemError) {
      return `第 ${index + 1} 条文案无效：${itemError}`;
    }
  }

  return null;
}

function validateCopyPoolObject<K extends string>(
  value: unknown,
  poolLabel: string,
  expectedKeys: readonly K[],
  expectedKeySet: ReadonlySet<string>,
  validateEntry: (key: K, entryValue: unknown) => string | null,
): string | null {
  if (!isPlainObject(value)) {
    return `${poolLabel}必须为对象。`;
  }

  for (const key of expectedKeys) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) {
      return `${poolLabel}缺少必需字段：${key}。`;
    }
    const entryError = validateEntry(key, value[key]);
    if (entryError) {
      return `${key}：${entryError}`;
    }
  }

  for (const extraKey of Object.keys(value)) {
    if (!expectedKeySet.has(extraKey)) {
      return `${poolLabel}包含未知字段：${extraKey}。`;
    }
  }

  return null;
}

export function isActionCopyPoolKey(value: string): value is ActionCopyPoolKey {
  return ACTION_COPY_KEY_SET.has(value);
}

export function isFinalCopyPoolKey(value: string): value is FinalCopyPoolKey {
  return FINAL_COPY_KEY_SET.has(value);
}

/** Validate an individual roulette item weight (integer >= 0). */
export function validateRouletteWeight(value: unknown): string | null {
  return validateIntegerRange(value, 0);
}

/** Return true iff all 4 roulette item weights are valid non-negative integers summing > 0. */
export function hasPositiveRouletteWeightSum(
  values: Readonly<Record<string, unknown>>,
): boolean {
  let sum = 0;
  for (const fieldName of ROULETTE_WEIGHT_FIELD_NAMES) {
    const raw = readWeightValue(values, fieldName);
    if (!isNonNegativeInteger(raw)) {
      return false;
    }
    sum += raw;
  }
  return sum > 0;
}

/** Validate that the 4 roulette item weights have a strictly positive sum. */
export function validateRouletteWeightsSum(
  values: Readonly<Record<string, unknown>>,
): string | null {
  if (!areAllRouletteWeightsValidIntegers(values)) {
    return null;
  }
  return hasPositiveRouletteWeightSum(values) ? null : ROULETTE_WEIGHT_SUM_ERROR;
}

/** Validate a single action copy template string for a given `action_copy_pool` key. */
export function validateActionCopyPoolItem(
  poolKey: ActionCopyPoolKey,
  text: unknown,
): string | null {
  return validateTemplateString(
    text,
    ACTION_COPY_POOL_ALLOWED_PLACEHOLDERS[poolKey],
  );
}

/** Validate a list of templates for one `action_copy_pool` key. */
export function validateActionCopyPoolEntry(
  poolKey: ActionCopyPoolKey,
  value: unknown,
): string | null {
  return validateCopyPoolList(value, `动作文案（${poolKey}）`, (item) =>
    validateActionCopyPoolItem(poolKey, item),
  );
}

/** Validate the complete `komari_roulette.action_copy_pool` object across all 14 keys. */
export function validateActionCopyPool(value: unknown): string | null {
  return validateCopyPoolObject(
    value,
    "动作文案池",
    ACTION_COPY_POOL_KEYS,
    ACTION_COPY_KEY_SET,
    validateActionCopyPoolEntry,
  );
}

/** Validate a single `final_copy_pool` template requiring `{winner}`, `{event}`, `{wins}` once each. */
export function validateFinalCopyPoolItem(text: unknown): string | null {
  return validateTemplateString(
    text,
    FINAL_COPY_POOL_REQUIRED_PLACEHOLDERS,
    FINAL_COPY_POOL_REQUIRED_PLACEHOLDERS,
  );
}

/** Validate a list of templates for one `final_copy_pool` key (`shot`, `forfeit`, `timeout`). */
export function validateFinalCopyPoolEntry(
  poolKey: FinalCopyPoolKey,
  value: unknown,
): string | null {
  return validateCopyPoolList(
    value,
    `终局文案（${poolKey}）`,
    validateFinalCopyPoolItem,
  );
}

/** Validate the complete `komari_roulette.final_copy_pool` object across all 3 keys. */
export function validateFinalCopyPool(value: unknown): string | null {
  return validateCopyPoolObject(
    value,
    "终局文案池",
    FINAL_COPY_POOL_KEYS,
    FINAL_COPY_KEY_SET,
    validateFinalCopyPoolEntry,
  );
}

/** Validate `sr.sr_list`: <= 500 trimmed non-empty strings, case-insensitive unique. */
export function validateSrList(value: unknown): string | null {
  if (!Array.isArray(value)) {
    return "神人榜列表格式无效，请使用字符串列表。";
  }

  if (value.length > SR_LIST_MAX_ITEMS) {
    return `神人榜列表最多包含 ${SR_LIST_MAX_ITEMS} 项，当前有 ${value.length} 项。`;
  }

  const seen = new Map<string, number>();
  for (let index = 0; index < value.length; index += 1) {
    const raw = value[index];
    if (typeof raw !== "string" || raw.trim().length === 0) {
      return `第 ${index + 1} 项不能为空字符串。`;
    }

    const trimmed = raw.trim();
    const normalized = trimmed.toLowerCase();
    const existingIndex = seen.get(normalized);
    if (existingIndex !== undefined) {
      return `神人榜列表存在重复项（忽略大小写与首尾空格）：“${trimmed}”（第 ${existingIndex} 项与第 ${index + 1} 项重复）。`;
    }
    seen.set(normalized, index + 1);
  }

  return null;
}

/** Validate a single field spec in the `entertainment` (`C07`) category with nested-key precision. */
export function validateEntertainmentField(
  field: SettingsFieldSpec,
  value: unknown,
): string | null {
  if (!field.resourceId || !field.fieldName) {
    return null;
  }

  if (field.resourceId === "sr") {
    switch (field.fieldName) {
      case "sr_enabled":
        return validateBooleanValue(value);
      case "list_chunk_size":
        return validateIntegerRange(
          value,
          SR_LIST_CHUNK_SIZE_RANGE.min,
          SR_LIST_CHUNK_SIZE_RANGE.max,
        );
      case "redis_db":
        return validateIntegerRange(
          value,
          SR_REDIS_DB_RANGE.min,
          SR_REDIS_DB_RANGE.max,
        );
      case "sr_list":
        return validateSrList(value);
      default:
        return null;
    }
  }

  if (field.resourceId === "komari_roulette") {
    switch (field.fieldName) {
      case "roulette_enabled":
        return validateBooleanValue(value);
      case "item_weight_magnifier":
      case "item_weight_beer":
      case "item_weight_burst":
      case "item_weight_lock":
        return validateRouletteWeight(value);
      case "action_copy_pool": {
        if (field.nestedPath && field.nestedPath.length === 1) {
          const poolKey = field.nestedPath[0];
          return isActionCopyPoolKey(poolKey)
            ? validateActionCopyPoolEntry(poolKey, value)
            : `未知动作文案字段：${poolKey}。`;
        }
        return validateActionCopyPool(value);
      }
      case "final_copy_pool": {
        if (field.nestedPath && field.nestedPath.length === 1) {
          const poolKey = field.nestedPath[0];
          return isFinalCopyPoolKey(poolKey)
            ? validateFinalCopyPoolEntry(poolKey, value)
            : `未知终局文案字段：${poolKey}。`;
        }
        return validateFinalCopyPool(value);
      }
      default:
        return null;
    }
  }

  return null;
}

function readCardDraftValue(
  field: SettingsFieldSpec,
  draftValues: Readonly<Record<string, unknown>>,
): unknown {
  if (Object.prototype.hasOwnProperty.call(draftValues, field.key)) {
    return draftValues[field.key];
  }
  if (
    (!field.nestedPath || field.nestedPath.length === 0) &&
    field.fieldName &&
    Object.prototype.hasOwnProperty.call(draftValues, field.fieldName)
  ) {
    return draftValues[field.fieldName];
  }
  return undefined;
}

/** Validate all fields on an entertainment card, including nested copy pools and roulette weight sum. */
export function validateEntertainmentCardFields(
  fields: readonly SettingsFieldSpec[],
  draftValues: Readonly<Record<string, unknown>>,
): CardValidationResult {
  const fieldErrors: Record<string, string> = {};
  const weightValues: Record<string, unknown> = {};
  const weightFields = new Map<string, SettingsFieldSpec>();

  for (const field of fields) {
    const value = readCardDraftValue(field, draftValues);
    const isContainerObjectWithNested =
      field.kind === "object" &&
      value === undefined &&
      fields.some(
        (candidate) =>
          candidate.resourceId === field.resourceId &&
          candidate.fieldName === field.fieldName &&
          Boolean(candidate.nestedPath && candidate.nestedPath.length > 0),
      );
    if (!isContainerObjectWithNested) {
      const error = validateEntertainmentField(field, value);
      if (error) {
        fieldErrors[field.key] = error;
      }
    }

    if (
      field.resourceId === "komari_roulette" &&
      field.fieldName &&
      (ROULETTE_WEIGHT_FIELD_NAMES as readonly string[]).includes(field.fieldName)
    ) {
      weightValues[field.fieldName] = value;
      weightFields.set(field.fieldName, field);
    }
  }

  const allWeightsPresent = ROULETTE_WEIGHT_FIELD_NAMES.every((name) =>
    weightFields.has(name),
  );
  if (allWeightsPresent) {
    const sumError = validateRouletteWeightsSum(weightValues);
    const targetField = weightFields.get("item_weight_magnifier");
    if (sumError && targetField && !fieldErrors[targetField.key]) {
      fieldErrors[targetField.key] = sumError;
    }
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

/** Register `sr` and `komari_roulette` validation and patch-ordering constraints. */
export function registerEntertainmentConstraints(): void {
  registerResourceConstraints("sr", {
    fields: {
      sr_enabled: { kind: "boolean" },
      list_chunk_size: {
        kind: "integer",
        min: SR_LIST_CHUNK_SIZE_RANGE.min,
        max: SR_LIST_CHUNK_SIZE_RANGE.max,
      },
      redis_db: {
        kind: "integer",
        min: SR_REDIS_DB_RANGE.min,
        max: SR_REDIS_DB_RANGE.max,
      },
      sr_list: {
        kind: "custom",
        validate: (value) => validateSrList(value),
      },
    },
  });

  const nestedCopyFields: Record<
    string,
    {
      readonly kind: "custom";
      readonly validate: (value: unknown) => string | null;
    }
  > = {};

  for (const actionKey of ACTION_COPY_POOL_KEYS) {
    nestedCopyFields[`action_copy_pool.${actionKey}`] = {
      kind: "custom",
      validate: (value) => validateActionCopyPoolEntry(actionKey, value),
    };
  }

  for (const finalKey of FINAL_COPY_POOL_KEYS) {
    nestedCopyFields[`final_copy_pool.${finalKey}`] = {
      kind: "custom",
      validate: (value) => validateFinalCopyPoolEntry(finalKey, value),
    };
  }

  registerResourceConstraints("komari_roulette", {
    fields: {
      roulette_enabled: { kind: "boolean" },
      item_weight_magnifier: { kind: "integer", min: 0 },
      item_weight_beer: { kind: "integer", min: 0 },
      item_weight_burst: { kind: "integer", min: 0 },
      item_weight_lock: { kind: "integer", min: 0 },
      action_copy_pool: {
        kind: "custom",
        validate: (value) => {
          if (isPlainObject(value)) {
            return validateActionCopyPool(value);
          }
          if (Array.isArray(value)) {
            return validateCopyPoolList(value, "动作文案", (item) =>
              validateTemplateString(item, ALL_ACTION_COPY_PLACEHOLDERS),
            );
          }
          return "动作文案配置格式无效。";
        },
      },
      final_copy_pool: {
        kind: "custom",
        validate: (value) => {
          if (isPlainObject(value)) {
            return validateFinalCopyPool(value);
          }
          if (Array.isArray(value)) {
            return validateCopyPoolList(
              value,
              "终局文案",
              validateFinalCopyPoolItem,
            );
          }
          return "终局文案配置格式无效。";
        },
      },
      ...nestedCopyFields,
    },
    crossFieldInvariants: [
      {
        id: "komari_roulette.item_weights_positive_sum",
        fields: ROULETTE_WEIGHT_FIELD_NAMES,
        targetField: "item_weight_magnifier",
        message: ROULETTE_WEIGHT_SUM_ERROR,
        predicate: (values) =>
          !areAllRouletteWeightsValidIntegers(values) ||
          hasPositiveRouletteWeightSum(values),
      },
    ],
  });
}

/** Register all `C07` entertainment cards (`sr`, `roulette-copy`, `roulette-weights`). */
export function registerEntertainmentCards(
  register: (cardId: string, renderer: CardRenderer) => void = registerSettingsCard,
): void {
  registerEntertainmentConstraints();
  const renderGenericCard: CardRenderer = (props) =>
    createElement(GenericSettingsCard, props);
  for (const cardId of ENTERTAINMENT_CARD_IDS) {
    register(cardId, renderGenericCard);
  }
}

registerEntertainmentConstraints();
