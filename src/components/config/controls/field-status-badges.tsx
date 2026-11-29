"use client";

import type { ConfigResourceDetail } from "@/lib/hooks/use-config";
import type { SettingsFieldSpec } from "@/lib/settings/catalog";
import { SETTINGS_TEXT_COPY } from "@/lib/settings/copy";
import { areConfigValuesEqual } from "@/lib/settings/save-coordinator";
import styles from "@/components/config/settings.module.css";

export type FieldApplyMode = "immediate" | "rebuild" | "restart";
export type FieldApplyState = "applied" | "pending" | "unknown";

export type FieldStatusInfo = {
  readonly applyMode: FieldApplyMode | null;
  readonly applyModeLabel: string | null;
  readonly applyState: FieldApplyState;
  readonly savedValueText: string | null;
  readonly effectiveValueText: string | null;
};

const APPLY_MODE_LABELS: Readonly<Record<FieldApplyMode, string>> = {
  immediate: SETTINGS_TEXT_COPY["config.apply-immediate"],
  rebuild: SETTINGS_TEXT_COPY["config.apply-rebuild"],
  restart: SETTINGS_TEXT_COPY["config.apply-restart"],
};

/** Resolve server-confirmed saved vs effective state without assuming apply. */
export function resolveFieldStatusInfo(
  fieldName: string | null,
  detail: ConfigResourceDetail | undefined,
): FieldStatusInfo {
  if (!fieldName || !detail) {
    return {
      applyMode: null,
      applyModeLabel: null,
      applyState: "unknown",
      savedValueText: null,
      effectiveValueText: null,
    };
  }

  const fieldState = detail.field_states?.[fieldName];
  const applyMode =
    fieldState?.apply_mode ??
    detail.field_metadata?.[fieldName]?.apply_mode ??
    null;
  const applyModeLabel = applyMode ? APPLY_MODE_LABELS[applyMode] : null;
  const isSecret = Boolean(
    fieldState?.secret ?? detail.field_metadata?.[fieldName]?.secret,
  );

  const hasSavedValue =
    (fieldState && fieldState.configured_value !== undefined) ||
    Object.prototype.hasOwnProperty.call(detail.values ?? {}, fieldName);
  const configuredValue =
    fieldState && fieldState.configured_value !== undefined
      ? fieldState.configured_value
      : detail.values?.[fieldName];
  const savedValueText = hasSavedValue
    ? formatDisplayValue(configuredValue, isSecret)
    : null;

  if (
    !fieldState ||
    fieldState.effective_value === null ||
    fieldState.effective_value === undefined
  ) {
    return {
      applyMode,
      applyModeLabel,
      applyState: "unknown",
      savedValueText,
      effectiveValueText: null,
    };
  }

  const effectiveValueText = formatDisplayValue(
    fieldState.effective_value,
    isSecret,
  );
  const differsFromSaved = !areConfigValuesEqual(
    configuredValue,
    fieldState.effective_value,
  );
  const applyState: FieldApplyState =
    fieldState.restart_required || differsFromSaved ? "pending" : "applied";

  return {
    applyMode,
    applyModeLabel,
    applyState,
    savedValueText,
    effectiveValueText,
  };
}

/** Display a field's apply-mode badge, saved value, and confirmed effective state. */
export function FieldStatusBadges({
  field,
  detail,
}: {
  readonly field: SettingsFieldSpec;
  readonly detail: ConfigResourceDetail | undefined;
}) {
  const info = resolveFieldStatusInfo(field.fieldName, detail);

  if (
    !info.applyModeLabel &&
    info.savedValueText === null &&
    info.effectiveValueText === null
  ) {
    return null;
  }

  return (
    <div className={styles.metaRow} data-field-status-badges={field.key}>
      {info.applyModeLabel ? (
        <span
          className={styles.statusBadge}
          data-apply-mode={info.applyMode ?? undefined}
        >
          {info.applyModeLabel}
        </span>
      ) : null}

      {info.applyState === "unknown" ? (
        <span
          className={`${styles.statusBadge} ${styles.statusBadgeUnknown}`}
          data-apply-state="unknown"
        >
          {SETTINGS_TEXT_COPY["config.unknown-apply"]}
        </span>
      ) : info.applyState === "pending" ? (
        <span
          className={`${styles.statusBadge} ${styles.statusBadgePending}`}
          data-apply-state="pending"
        >
          {SETTINGS_TEXT_COPY["config.pending-apply"]}
        </span>
      ) : null}

      {info.savedValueText !== null ? (
        <span className={styles.metaItem}>
          {SETTINGS_TEXT_COPY["config.saved-value"]}：{info.savedValueText}
        </span>
      ) : null}

      {info.effectiveValueText !== null ? (
        <span className={styles.metaItem}>
          {SETTINGS_TEXT_COPY["config.effective-value"]}：{info.effectiveValueText}
        </span>
      ) : null}
    </div>
  );
}

function formatDisplayValue(value: unknown, isSecret: boolean): string {
  if (isSecret) {
    return value ? SETTINGS_TEXT_COPY["credential.configured"] : SETTINGS_TEXT_COPY["credential.empty"];
  }
  if (typeof value === "boolean") {
    return value ? "开启" : "关闭";
  }
  if (typeof value === "string") {
    return value === "" ? "（空）" : value;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "（无效）";
  }
  if (value === null || value === undefined) {
    return "（未设置）";
  }
  return JSON.stringify(value);
}
