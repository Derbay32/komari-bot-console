"use client";

import type { ReactNode } from "react";

import type { ConfigResourceDetail } from "@/lib/hooks/use-config";
import type { SettingsFieldSpec } from "@/lib/settings/catalog";
import {
  SETTINGS_FIELD_COPY,
  SETTINGS_TEXT_COPY,
} from "@/lib/settings/copy";
import type { FieldSaveOutcome } from "@/lib/settings/save-coordinator";
import { CopyText } from "@/components/config/cards/bot-basics-read-cards";
import { FieldStatusBadges } from "@/components/config/controls/field-status-badges";
import styles from "@/components/config/settings.module.css";

const SECRET_MASK_SENTINEL = "******";

export type SecretFieldControlProps = {
  readonly field: SettingsFieldSpec;
  readonly detail: ConfigResourceDetail | undefined;
  readonly value: unknown;
  readonly validationError?: string | undefined;
  readonly outcome?: FieldSaveOutcome | undefined;
  readonly disabled?: boolean;
  readonly onChange: (nextValue: string) => void;
  readonly feedback?: ReactNode;
};

/**
 * Determine whether a secret field is configured from server resource detail.
 * Checks `field_states[fieldName].configured_value` with fallback to `values[fieldName]`.
 */
export function isSecretFieldConfigured(
  detail: ConfigResourceDetail | undefined,
  fieldName: string | null | undefined,
): boolean {
  if (!detail || !fieldName) {
    return false;
  }

  const fieldState = detail.field_states?.[fieldName];
  const rawValue =
    fieldState && fieldState.configured_value !== undefined
      ? fieldState.configured_value
      : detail.values?.[fieldName];

  return typeof rawValue === "string" && rawValue.trim().length > 0;
}

/** Return true when a secret draft value is missing or contains only whitespace. */
export function isSecretValueBlank(value: unknown): boolean {
  return typeof value !== "string" || value.trim().length === 0;
}

/** Sanitize a secret draft value for controlled input rendering; never echoes `"******"`. */
export function sanitizeSecretDraftValue(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  if (value.trim() === SECRET_MASK_SENTINEL) {
    return "";
  }
  return value;
}

/** Reusable password-input field control for secret configuration fields. */
export function SecretFieldControl({
  field,
  detail,
  value,
  validationError,
  outcome,
  disabled = false,
  onChange,
  feedback,
}: SecretFieldControlProps) {
  const copy = SETTINGS_FIELD_COPY[field.key];
  const controlId = `field-${field.key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const helpId = `${controlId}-help`;
  const statusId = `${controlId}-secret-status`;
  const hasDescription = copy.description.length > 0;
  const configured = isSecretFieldConfigured(detail, field.fieldName);
  const statusText = configured
    ? SETTINGS_TEXT_COPY["credential.configured"]
    : SETTINGS_TEXT_COPY["credential.empty"];
  const inputValue = sanitizeSecretDraftValue(value);
  const hasError = Boolean(
    validationError ||
      outcome?.status === "failed" ||
      outcome?.status === "unknown",
  );
  const describedBy =
    [hasDescription ? helpId : null, statusId].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div
      className={`${styles.field}${field.wide ? ` ${styles.fieldWide}` : ""}`}
      data-field-key={field.key}
      data-field-kind={field.kind}
    >
      <div className={styles.fieldText}>
        <div className={styles.secretHeading}>
          <label className={styles.fieldLabel} htmlFor={controlId}>
            {copy.label}
          </label>
          <span
            className={styles.secretState}
            id={statusId}
            role="status"
            data-secret-configured={configured ? "true" : "false"}
          >
            {statusText}
          </span>
        </div>
        {hasDescription ? (
          <p className={styles.fieldHelp} id={helpId}>
            <CopyText text={copy.description} />
          </p>
        ) : null}
      </div>
      <div className={styles.control}>
        <input
          id={controlId}
          type="password"
          className={styles.textInput}
          autoComplete="off"
          value={inputValue}
          placeholder={SETTINGS_TEXT_COPY["secret.placeholder"]}
          disabled={disabled}
          aria-describedby={describedBy}
          aria-invalid={hasError || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <FieldStatusBadges field={field} detail={detail} />
      {feedback !== undefined
        ? feedback
        : renderSecretFieldFeedback(validationError, outcome)}
    </div>
  );
}

function renderSecretFieldFeedback(
  validationError: string | undefined,
  outcome: FieldSaveOutcome | undefined,
) {
  if (validationError) {
    return (
      <div
        className={styles.fieldFeedbackError}
        role="alert"
        data-field-validation-error
      >
        {validationError}
      </div>
    );
  }

  if (!outcome) {
    return null;
  }

  if (outcome.status === "failed") {
    const detailText =
      outcome.message &&
      outcome.message !== SETTINGS_TEXT_COPY["save.field-failed"]
        ? `：${outcome.message}`
        : "";
    return (
      <div
        className={styles.fieldFeedbackError}
        role="alert"
        data-field-save-status="failed"
      >
        <span>{SETTINGS_TEXT_COPY["save.field-failed"]}</span>
        {detailText ? <CopyText text={detailText} /> : null}
      </div>
    );
  }

  if (outcome.status === "unsubmitted") {
    return (
      <div
        className={styles.fieldFeedbackUnsubmitted}
        data-field-save-status="unsubmitted"
      >
        {SETTINGS_TEXT_COPY["save.field-unsubmitted"]}
      </div>
    );
  }

  if (outcome.status === "unknown") {
    return (
      <div
        className={styles.fieldFeedbackError}
        role="alert"
        data-field-save-status="unknown"
      >
        {SETTINGS_TEXT_COPY["save.unknown"]}
      </div>
    );
  }

  return (
    <div className={styles.fieldFeedbackSaved} data-field-save-status="saved">
      {SETTINGS_TEXT_COPY.G17}
    </div>
  );
}
