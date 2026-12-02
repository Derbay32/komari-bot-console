"use client";

import {
  CONTENT_TEXT_BUDGET,
  type PromptTextValidationResult,
} from "@/lib/prompt/validation";
import styles from "@/components/prompt/prompt.module.css";

export type PromptEditorFieldProps = {
  readonly id: string;
  readonly value: string;
  readonly rows: number;
  readonly ariaLabel?: string;
  readonly ariaLabelledBy?: string;
  readonly disabled?: boolean;
  readonly validation: PromptTextValidationResult;
  readonly onChange: (nextValue: string) => void;
  readonly dataFieldKey?: string;
};

const MAX_CHARS_TEXT = CONTENT_TEXT_BUDGET.maxChars.toLocaleString("en-US");

/** Framed multi-line prompt textarea with live budget count and error feedback. */
export function PromptEditorField({
  id,
  value,
  rows,
  ariaLabel,
  ariaLabelledBy,
  disabled = false,
  validation,
  onChange,
  dataFieldKey,
}: PromptEditorFieldProps) {
  const errId = `${id}-err`;
  const countId = `${id}-count`;
  const isInvalid = validation.error !== null;

  return (
    <div>
      <div
        className={`${styles.editorBox}${isInvalid ? ` ${styles.editorBoxInvalid}` : ""}`}
      >
        <textarea
          id={id}
          className={styles.editorTextarea}
          rows={rows}
          value={value}
          disabled={disabled}
          data-field-key={dataFieldKey}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-invalid={isInvalid}
          aria-describedby={`${errId} ${countId}`}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <div className={styles.editorMeta}>
        <span id={errId} className={styles.editorError} role="alert">
          {validation.error ?? ""}
        </span>
        <span id={countId} className={styles.tabular}>
          {validation.chars.toLocaleString("en-US")} / {MAX_CHARS_TEXT} 字
        </span>
      </div>
    </div>
  );
}
