"use client";

import {
  formatQueryRuleLabel,
  formatRemoveRowLabel,
  formatReplacementRuleLabel,
  SETTINGS_TEXT_COPY,
} from "@/lib/settings/copy";
import styles from "@/components/config/settings.module.css";

export type RewriteRuleItem = {
  readonly id: string;
  readonly query: string;
  readonly replacement: string;
};

export type RewriteRuleValidationResult = {
  readonly valid: boolean;
  readonly rowErrors: Readonly<Record<string, string>>;
};

export type RewriteRulesControlProps = {
  readonly fieldLabel: string;
  readonly items: readonly RewriteRuleItem[];
  readonly onChange: (nextItems: readonly RewriteRuleItem[]) => void;
  readonly ariaLabelledBy?: string;
  readonly ariaDescribedBy?: string;
  readonly addLabel?: string;
  readonly queryPlaceholder?: string;
  readonly replacementPlaceholder?: string;
  readonly disabled?: boolean;
  readonly rowErrors?: Readonly<Record<string, string | undefined>>;
};

let nextRowSequence = 0;

/** Create a rewrite rule row with a monotonic unique React key. */
export function createRewriteRuleItem(
  query = "",
  replacement = "",
): RewriteRuleItem {
  nextRowSequence += 1;
  return {
    id: `rewrite-row-${nextRowSequence}`,
    query,
    replacement,
  };
}

/** Convert a `query_rewrite_rules` record into editable rows with stable IDs. */
export function toRewriteRuleItems(
  rules: Readonly<Record<string, string>> | null | undefined,
): RewriteRuleItem[] {
  if (!rules || typeof rules !== "object" || Array.isArray(rules)) {
    return [];
  }

  return Object.entries(rules).map(([query, replacement]) =>
    createRewriteRuleItem(
      query,
      typeof replacement === "string" ? replacement : String(replacement ?? ""),
    ),
  );
}

/** Append an empty or prefilled rule row while preserving existing row IDs. */
export function appendRewriteRuleItem(
  items: readonly RewriteRuleItem[],
  query = "",
  replacement = "",
): RewriteRuleItem[] {
  return [...items, createRewriteRuleItem(query, replacement)];
}

/** Remove a rule row by stable ID without re-keying surviving rows. */
export function removeRewriteRuleItem(
  items: readonly RewriteRuleItem[],
  rowId: string,
): RewriteRuleItem[] {
  return items.filter((item) => item.id !== rowId);
}

/** Update query or replacement text for a single rule row by stable ID. */
export function updateRewriteRuleItem(
  items: readonly RewriteRuleItem[],
  rowId: string,
  patch: Partial<Pick<RewriteRuleItem, "query" | "replacement">>,
): RewriteRuleItem[] {
  return items.map((item) =>
    item.id === rowId ? { ...item, ...patch } : item,
  );
}

/** Validate rule rows for empty or duplicate query words. */
export function validateRewriteRuleItems(
  items: readonly RewriteRuleItem[],
): RewriteRuleValidationResult {
  const rowErrors: Record<string, string> = {};
  const seenQueries = new Set<string>();

  for (const item of items) {
    const trimmedQuery = item.query.trim();
    if (trimmedQuery.length === 0) {
      rowErrors[item.id] = "查询词不能为空";
      continue;
    }

    if (seenQueries.has(trimmedQuery)) {
      rowErrors[item.id] = `查询词「${trimmedQuery}」重复`;
      continue;
    }

    seenQueries.add(trimmedQuery);
  }

  return {
    valid: Object.keys(rowErrors).length === 0,
    rowErrors,
  };
}

/** Serialize validated rewrite rule rows into a full `Record<string, string>` payload. */
export function fromRewriteRuleItems(
  items: readonly RewriteRuleItem[],
): Record<string, string> {
  const rules: Record<string, string> = {};
  for (const item of items) {
    const trimmedQuery = item.query.trim();
    if (
      trimmedQuery.length === 0 ||
      Object.prototype.hasOwnProperty.call(rules, trimmedQuery)
    ) {
      continue;
    }
    rules[trimmedQuery] = item.replacement;
  }
  return rules;
}

/** Dynamic key-value query rewrite rules editor using stable unique row IDs. */
export function RewriteRulesControl({
  fieldLabel,
  items,
  onChange,
  ariaLabelledBy,
  ariaDescribedBy,
  addLabel = SETTINGS_TEXT_COPY.G06,
  queryPlaceholder = SETTINGS_TEXT_COPY["rules.query-placeholder"],
  replacementPlaceholder = SETTINGS_TEXT_COPY["rules.replacement-placeholder"],
  disabled = false,
  rowErrors,
}: RewriteRulesControlProps) {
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
                  value={item.query}
                  placeholder={queryPlaceholder}
                  disabled={disabled}
                  aria-label={formatQueryRuleLabel(fieldLabel, rowNumber)}
                  aria-invalid={rowError ? true : undefined}
                  aria-describedby={errorId}
                  onChange={(event) => {
                    onChange(
                      updateRewriteRuleItem(items, item.id, {
                        query: event.target.value,
                      }),
                    );
                  }}
                />
                <span className={styles.rewriteArrow} aria-hidden="true">
                  →
                </span>
                <input
                  type="text"
                  className={styles.textInput}
                  value={item.replacement}
                  placeholder={replacementPlaceholder}
                  disabled={disabled}
                  aria-label={formatReplacementRuleLabel(fieldLabel, rowNumber)}
                  aria-invalid={rowError ? true : undefined}
                  aria-describedby={errorId}
                  onChange={(event) => {
                    onChange(
                      updateRewriteRuleItem(items, item.id, {
                        replacement: event.target.value,
                      }),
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
                    onChange(removeRewriteRuleItem(items, item.id));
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
          onChange(appendRewriteRuleItem(items));
        }}
      >
        {addLabel}
      </button>
    </div>
  );
}
