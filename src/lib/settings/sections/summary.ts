"use client";

import { createElement, type ReactNode } from "react";

import {
  type CardRenderer,
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import { GenericSettingsCard } from "@/components/config/generic-settings-card";
import {
  type CrossFieldInvariant,
  type FieldConstraintSpec,
  registerResourceConstraints,
  type ResourceConstraintSpec,
} from "@/lib/settings/constraints";
import { isPlainObject } from "@/lib/settings/save-coordinator";

/** Ordered card IDs belonging to settings category C06 (群聊总结). */
export const SUMMARY_CARD_IDS = [
  "summary-runtime",
  "summary-range",
  "summary-history",
  "summary-layout",
] as const;

export type SummaryCardId = (typeof SUMMARY_CARD_IDS)[number];

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

type LayoutParamConstraintSpec =
  | { readonly kind: "boolean" }
  | { readonly kind: "integer"; readonly min: number; readonly max: number }
  | { readonly kind: "number"; readonly min: number; readonly max: number }
  | {
      readonly kind: "custom";
      readonly validate: (value: unknown) => string | null;
    };

type CanvasBoundsRule = {
  readonly id: string;
  readonly nestedFields: readonly LayoutParamFieldName[];
  readonly targetNestedField: LayoutParamFieldName;
  readonly message: string;
  readonly predicate: (
    readValue: (fieldName: LayoutParamFieldName) => unknown,
  ) => boolean;
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Validate `#RRGGBB` hex color strings used by summary layout fields. */
function validateHexColor(value: unknown): string | null {
  if (typeof value !== "string" || !HEX_COLOR_PATTERN.test(value)) {
    return "请输入有效的 #RRGGBB 十六进制颜色值";
  }
  return null;
}

function validateNumericConstraint(
  value: unknown,
  min: number,
  max: number,
  requireInteger: boolean,
): string | null {
  const validType =
    isFiniteNumber(value) && (!requireInteger || Number.isInteger(value));
  if (!validType || value < min || value > max) {
    const kindLabel = requireInteger ? "整数" : "数字";
    return `请输入 ${min} 至 ${max} 之间的${kindLabel}`;
  }
  return null;
}

function validateLayoutParamEntry(
  constraint: LayoutParamConstraintSpec,
  value: unknown,
): string | null {
  switch (constraint.kind) {
    case "boolean":
      return typeof value === "boolean" ? null : "请选择开启或关闭";
    case "integer":
      return validateNumericConstraint(value, constraint.min, constraint.max, true);
    case "number":
      return validateNumericConstraint(
        value,
        constraint.min,
        constraint.max,
        false,
      );
    case "custom":
      return constraint.validate(value);
  }
}

const LAYOUT_PARAM_FIELD_CONSTRAINTS = {
  char_enabled: { kind: "boolean" },
  bg_color: { kind: "custom", validate: validateHexColor },
  title_color: { kind: "custom", validate: validateHexColor },
  body_color: { kind: "custom", validate: validateHexColor },
  canvas_width: { kind: "integer", min: 600, max: 3000 },
  canvas_height: { kind: "integer", min: 300, max: 2000 },
  title_x: { kind: "integer", min: 0, max: 5000 },
  title_y: { kind: "integer", min: 0, max: 5000 },
  title_size: { kind: "integer", min: 10, max: 300 },
  body_x: { kind: "integer", min: 0, max: 5000 },
  body_y: { kind: "integer", min: 0, max: 5000 },
  body_size: { kind: "integer", min: 10, max: 300 },
  body_line_gap: { kind: "integer", min: 0, max: 100 },
  body_max_width: { kind: "integer", min: 100, max: 5000 },
  char_scale: { kind: "number", min: 0.01, max: 1.0 },
  char_max_height_ratio: { kind: "number", min: 0.01, max: 1.0 },
  char_x_offset: { kind: "integer", min: -5000, max: 5000 },
  char_y_offset: { kind: "integer", min: -5000, max: 5000 },
} as const satisfies Readonly<Record<string, LayoutParamConstraintSpec>>;

type LayoutParamFieldName = keyof typeof LAYOUT_PARAM_FIELD_CONSTRAINTS;

const LAYOUT_CANVAS_BOUNDS_RULES: readonly CanvasBoundsRule[] = [
  {
    id: "group_history_summary.layout_params.title_x_lt_canvas_width",
    nestedFields: ["title_x", "canvas_width"],
    targetNestedField: "title_x",
    message: "标题横坐标必须小于画布宽度",
    predicate: (readValue) => {
      const titleX = readValue("title_x");
      const canvasWidth = readValue("canvas_width");
      if (!isFiniteNumber(titleX) || !isFiniteNumber(canvasWidth)) {
        return true;
      }
      return titleX < canvasWidth;
    },
  },
  {
    id: "group_history_summary.layout_params.title_y_lt_canvas_height",
    nestedFields: ["title_y", "canvas_height"],
    targetNestedField: "title_y",
    message: "标题纵坐标必须小于画布高度",
    predicate: (readValue) => {
      const titleY = readValue("title_y");
      const canvasHeight = readValue("canvas_height");
      if (!isFiniteNumber(titleY) || !isFiniteNumber(canvasHeight)) {
        return true;
      }
      return titleY < canvasHeight;
    },
  },
  {
    id: "group_history_summary.layout_params.body_right_le_canvas_width",
    nestedFields: ["body_x", "body_max_width", "canvas_width"],
    targetNestedField: "body_max_width",
    message: "正文横坐标与正文宽度上限之和不能超过画布宽度",
    predicate: (readValue) => {
      const bodyX = readValue("body_x");
      const bodyMaxWidth = readValue("body_max_width");
      const canvasWidth = readValue("canvas_width");
      if (
        !isFiniteNumber(bodyX) ||
        !isFiniteNumber(bodyMaxWidth) ||
        !isFiniteNumber(canvasWidth)
      ) {
        return true;
      }
      return bodyX + bodyMaxWidth <= canvasWidth;
    },
  },
  {
    id: "group_history_summary.layout_params.body_bottom_le_canvas_height",
    nestedFields: ["body_y", "body_size", "canvas_height"],
    targetNestedField: "body_y",
    message: "正文纵坐标与正文字号之和不能超过画布高度",
    predicate: (readValue) => {
      const bodyY = readValue("body_y");
      const bodySize = readValue("body_size");
      const canvasHeight = readValue("canvas_height");
      if (
        !isFiniteNumber(bodyY) ||
        !isFiniteNumber(bodySize) ||
        !isFiniteNumber(canvasHeight)
      ) {
        return true;
      }
      return bodyY + bodySize <= canvasHeight;
    },
  },
  {
    id: "group_history_summary.layout_params.char_x_offset_lt_canvas_width",
    nestedFields: ["char_x_offset", "canvas_width"],
    targetNestedField: "char_x_offset",
    message: "角色图片横向偏移的绝对值必须小于画布宽度",
    predicate: (readValue) => {
      const charXOffset = readValue("char_x_offset");
      const canvasWidth = readValue("canvas_width");
      if (!isFiniteNumber(charXOffset) || !isFiniteNumber(canvasWidth)) {
        return true;
      }
      return Math.abs(charXOffset) < canvasWidth;
    },
  },
  {
    id: "group_history_summary.layout_params.char_y_offset_lt_canvas_height",
    nestedFields: ["char_y_offset", "canvas_height"],
    targetNestedField: "char_y_offset",
    message: "角色图片纵向偏移的绝对值必须小于画布高度",
    predicate: (readValue) => {
      const charYOffset = readValue("char_y_offset");
      const canvasHeight = readValue("canvas_height");
      if (!isFiniteNumber(charYOffset) || !isFiniteNumber(canvasHeight)) {
        return true;
      }
      return Math.abs(charYOffset) < canvasHeight;
    },
  },
];

/**
 * Validate a complete or synthesized `group_history_summary.layout_params` object,
 * checking all 18 schema fields and canvas bounds while allowing unknown keys.
 */
export function validateLayoutParamsObject(value: unknown): string | null {
  if (!isPlainObject(value)) {
    return "总结图片布局参数必须是对象";
  }

  for (const [fieldName, constraint] of Object.entries(
    LAYOUT_PARAM_FIELD_CONSTRAINTS,
  ) as Array<[LayoutParamFieldName, LayoutParamConstraintSpec]>) {
    const error = validateLayoutParamEntry(constraint, value[fieldName]);
    if (error) {
      return `${fieldName}：${error}`;
    }
  }

  for (const rule of LAYOUT_CANVAS_BOUNDS_RULES) {
    if (!rule.predicate((fieldName) => value[fieldName])) {
      return rule.message;
    }
  }

  return null;
}

function buildNestedLayoutFieldConstraints(): Record<string, FieldConstraintSpec> {
  const nestedFields: Record<string, FieldConstraintSpec> = {};
  for (const [fieldName, constraint] of Object.entries(
    LAYOUT_PARAM_FIELD_CONSTRAINTS,
  )) {
    nestedFields[`layout_params.${fieldName}`] = constraint;
  }
  return nestedFields;
}

function buildCanvasBoundsCrossFieldInvariants(): CrossFieldInvariant[] {
  return LAYOUT_CANVAS_BOUNDS_RULES.map((rule) => ({
    id: rule.id,
    fields: rule.nestedFields.map((name) => `layout_params.${name}`),
    targetField: `layout_params.${rule.targetNestedField}`,
    message: rule.message,
    predicate: (values) =>
      rule.predicate((fieldName) => values[`layout_params.${fieldName}`]),
  }));
}

const GROUP_HISTORY_SUMMARY_CONSTRAINTS: ResourceConstraintSpec = {
  fields: {
    summary_enabled: { kind: "boolean" },
    redis_db: { kind: "integer", min: 0, max: 15 },
    summary_lock_ttl_seconds: { kind: "integer", min: 30, max: 3600 },
    summary_planning_round_limit: { kind: "integer", min: 1, max: 6 },
    summary_default_count: { kind: "integer", min: 1, max: 200 },
    min_summary_count: { kind: "integer", min: 1, max: 1000 },
    max_summary_count: { kind: "integer", min: 1, max: 1000 },
    fetch_batch_size: { kind: "integer", min: 1, max: 200 },
    history_min_coverage_ratio: { kind: "number", min: 0.1, max: 1.0 },
    summary_tool_scan_limit: { kind: "integer", min: 10, max: 500 },
    layout_params: { kind: "custom", validate: validateLayoutParamsObject },
    ...buildNestedLayoutFieldConstraints(),
  },
  crossFieldInvariants: [
    {
      id: "group_history_summary.min_le_default",
      fields: ["min_summary_count", "summary_default_count"],
      targetField: "summary_default_count",
      message: "默认总结条数不能小于最小总结条数",
      predicate: (values) => {
        const minCount = values.min_summary_count;
        const defaultCount = values.summary_default_count;
        if (!isFiniteNumber(minCount) || !isFiniteNumber(defaultCount)) {
          return true;
        }
        return minCount <= defaultCount;
      },
    },
    {
      id: "group_history_summary.default_le_max",
      fields: ["summary_default_count", "max_summary_count"],
      targetField: "summary_default_count",
      message: "默认总结条数不能大于最大总结条数",
      predicate: (values) => {
        const defaultCount = values.summary_default_count;
        const maxCount = values.max_summary_count;
        if (!isFiniteNumber(defaultCount) || !isFiniteNumber(maxCount)) {
          return true;
        }
        return defaultCount <= maxCount;
      },
    },
    {
      id: "group_history_summary.min_le_max",
      fields: ["min_summary_count", "max_summary_count"],
      targetField: "max_summary_count",
      message: "最大总结条数不能小于最小总结条数",
      predicate: (values) => {
        const minCount = values.min_summary_count;
        const maxCount = values.max_summary_count;
        if (!isFiniteNumber(minCount) || !isFiniteNumber(maxCount)) {
          return true;
        }
        return minCount <= maxCount;
      },
    },
    {
      id: "group_history_summary.scan_limit_ge_max",
      fields: ["max_summary_count", "summary_tool_scan_limit"],
      targetField: "summary_tool_scan_limit",
      message: "总结工具扫描历史上限不能小于最大总结条数",
      predicate: (values) => {
        const maxCount = values.max_summary_count;
        const scanLimit = values.summary_tool_scan_limit;
        if (!isFiniteNumber(maxCount) || !isFiniteNumber(scanLimit)) {
          return true;
        }
        return scanLimit >= maxCount;
      },
    },
    ...buildCanvasBoundsCrossFieldInvariants(),
  ],
};

function renderSummaryCard(props: CardRendererProps): ReactNode {
  return createElement(GenericSettingsCard, props);
}

/** Register C06 group history summary constraints and all 4 card renderers. */
export function registerSummarySection(
  register: (cardId: string, renderer: CardRenderer) => void = registerSettingsCard,
): void {
  registerResourceConstraints(
    "group_history_summary",
    GROUP_HISTORY_SUMMARY_CONSTRAINTS,
  );
  for (const cardId of SUMMARY_CARD_IDS) {
    register(cardId, renderSummaryCard);
  }
}
