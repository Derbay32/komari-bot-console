"use client";

import type { HTMLAttributes } from "react";

import {
  formatRemoveRowLabel,
  formatRowLabel,
  SETTINGS_TEXT_COPY,
} from "@/lib/settings/copy";
import styles from "@/components/config/settings.module.css";

export type StringListItem = {
  readonly id: string;
  readonly value: string;
};

export type StringListControlProps = {
  readonly fieldLabel: string;
  readonly items: readonly StringListItem[];
  readonly onChange: (nextItems: readonly StringListItem[]) => void;
  readonly ariaLabelledBy?: string;
  readonly ariaDescribedBy?: string;
  readonly addLabel?: string;
  readonly placeholder?: string;
  readonly inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  readonly disabled?: boolean;
  readonly rowErrors?: Readonly<Record<string, string | undefined>>;
};

let nextRowSequence = 0;

/** Create a string list item with a monotonic unique React key. */
export function createStringListItem(value = ""): StringListItem {
  nextRowSequence += 1;
  return {
    id: `list-row-${nextRowSequence}`,
    value,
  };
}

export function toStringListItems(
  values: readonly (string | number)[],
): StringListItem[] {
  return values.map((entry) => createStringListItem(String(entry)));
}

export function appendStringListItem(
  items: readonly StringListItem[],
  value = "",
): StringListItem[] {
  return [...items, createStringListItem(value)];
}

export function removeStringListItem(
  items: readonly StringListItem[],
  rowId: string,
): StringListItem[] {
  return items.filter((item) => item.id !== rowId);
}

export function updateStringListItem(
  items: readonly StringListItem[],
  rowId: string,
  value: string,
): StringListItem[] {
  return items.map((item) =>
    item.id === rowId ? { ...item, value } : item,
  );
}

/** Dynamic string list editor using stable unique row IDs as React keys. */
export function StringListControl({
  fieldLabel,
  items,
  onChange,
  ariaLabelledBy,
  ariaDescribedBy,
  addLabel = SETTINGS_TEXT_COPY["list.add-item"],
  placeholder,
  inputMode,
  disabled = false,
  rowErrors,
}: StringListControlProps) {
  return (
    <div
      className={styles.control}
      role="group"
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
    >
      <div className={styles.listRows}>
        {items.map((item, index) => {
          const rowNumber = index + 1;
          const rowError = rowErrors?.[item.id];
          const errorId = rowError ? `${item.id}-error` : undefined;

          return (
            <div key={item.id}>
              <div className={styles.listRow}>
                <input
                  type="text"
                  className={styles.textInput}
                  value={item.value}
                  placeholder={placeholder}
                  inputMode={inputMode}
                  disabled={disabled}
                  aria-label={formatRowLabel(fieldLabel, rowNumber)}
                  aria-invalid={rowError ? true : undefined}
                  aria-describedby={errorId}
                  onChange={(event) => {
                    onChange(
                      updateStringListItem(items, item.id, event.target.value),
                    );
                  }}
                />
                <button
                  type="button"
                  className={styles.removeBtn}
                  data-remove
                  aria-label={formatRemoveRowLabel(rowNumber)}
                  disabled={disabled}
                  onClick={() => {
                    onChange(removeStringListItem(items, item.id));
                  }}
                >
                  ×
                </button>
              </div>
              {rowError ? (
                <div id={errorId} className={styles.statusError} role="alert">
                  {rowError}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className={styles.addBtn}
        data-add
        disabled={disabled}
        onClick={() => {
          onChange(appendStringListItem(items));
        }}
      >
        {addLabel}
      </button>
    </div>
  );
}
