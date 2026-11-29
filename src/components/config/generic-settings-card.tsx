"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App as AntdApp } from "antd";

import { observeCallback, observePromise } from "@/lib/async";
import {
  type ConfigResourceDetail,
  type PatchConfigFieldInput,
  useUpdateConfigField,
} from "@/lib/hooks/use-config";
import {
  getFieldsForCard,
  type SettingsCardMeta,
  type SettingsFieldSpec,
} from "@/lib/settings/catalog";
import { getFieldEnumOptions, validateFieldValue } from "@/lib/settings/constraints";
import {
  SETTINGS_FIELD_COPY,
  SETTINGS_TEXT_COPY,
} from "@/lib/settings/copy";
import {
  areConfigValuesEqual,
  type CardSaveOverallStatus,
  executeGenericCardSave,
  type ExecuteGenericCardSaveResult,
  type FieldSaveOutcome,
  getBaselineFieldValue,
  isPlainObject,
} from "@/lib/settings/save-coordinator";
import type { CardDraftController } from "@/components/config/card-registry";
import { CopyText } from "@/components/config/cards/bot-basics-read-cards";
import { ColorFieldControl } from "@/components/config/controls/color-field-control";
import { FieldStatusBadges } from "@/components/config/controls/field-status-badges";
import {
  fromRewriteRuleItems,
  type RewriteRuleItem,
  RewriteRulesControl,
  toRewriteRuleItems,
  validateRewriteRuleItems,
} from "@/components/config/controls/rewrite-rules-control";
import {
  sanitizeSecretDraftValue,
  SecretFieldControl,
} from "@/components/config/controls/secret-field-control";
import {
  type StringListItem,
  StringListControl,
  toStringListItems,
} from "@/components/config/controls/string-list-control";
import styles from "@/components/config/settings.module.css";

export type CardSaveBanner = {
  readonly status: CardSaveOverallStatus;
  readonly title: string | null;
  readonly message: string | null;
};

export type GenericCardState = {
  readonly draftValues: Readonly<Record<string, unknown>>;
  readonly baselineValues: Readonly<Record<string, unknown>>;
  readonly fieldOutcomes: Readonly<Record<string, FieldSaveOutcome>>;
  readonly validationErrors: Readonly<Record<string, string>>;
  readonly saveBanner: CardSaveBanner | null;
  readonly isSaving: boolean;
};

export type GenericSettingsCardProps = {
  readonly card: SettingsCardMeta;
  readonly detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >;
  readonly registerDraftController: (
    controller: CardDraftController,
  ) => () => void;
  readonly patchField?: (
    input: PatchConfigFieldInput,
  ) => Promise<ConfigResourceDetail>;
  readonly onNotifySuccess?: (message: string) => void;
};

/** Compute server baseline values for all mapped fields of a card. */
export function computeBaselineValues(
  fields: readonly SettingsFieldSpec[],
  detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >,
): Readonly<Record<string, unknown>> {
  const baselineValues: Record<string, unknown> = {};
  for (const field of fields) {
    const detail = field.resourceId
      ? detailsByResourceId[field.resourceId]
      : undefined;
    baselineValues[field.key] = getBaselineFieldValue(field, detail);
  }
  return baselineValues;
}

/** Initialize local draft and baseline snapshots from loaded details. */
export function createInitialGenericCardState(
  fields: readonly SettingsFieldSpec[],
  detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >,
): GenericCardState {
  const baselineValues = computeBaselineValues(fields, detailsByResourceId);
  return {
    draftValues: { ...baselineValues },
    baselineValues,
    fieldOutcomes: {},
    validationErrors: {},
    saveBanner: null,
    isSaving: false,
  };
}

/**
 * Sync only clean, non-failed fields to updated server baselines on refetch.
 * Unsaved, failed, and unsubmitted field drafts are never overwritten.
 */
export function reconcileGenericCardState(
  prevState: GenericCardState,
  fields: readonly SettingsFieldSpec[],
  detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >,
): GenericCardState {
  const nextBaselineValues: Record<string, unknown> = {};
  const nextDraftValues: Record<string, unknown> = {};
  let changed = false;

  for (const field of fields) {
    const detail = field.resourceId
      ? detailsByResourceId[field.resourceId]
      : undefined;
    const nextServerValue = getBaselineFieldValue(field, detail);
    const prevBase = prevState.baselineValues[field.key];
    const prevDraft = prevState.draftValues[field.key];
    const isFieldDirty = !areConfigValuesEqual(prevDraft, prevBase);
    const outcomeStatus = prevState.fieldOutcomes[field.key]?.status;
    const hasProtectedOutcome =
      outcomeStatus === "failed" ||
      outcomeStatus === "unsubmitted" ||
      outcomeStatus === "unknown";
    const hasValidationError = Boolean(prevState.validationErrors[field.key]);

    nextBaselineValues[field.key] = nextServerValue;

    if (isFieldDirty || hasProtectedOutcome || hasValidationError) {
      nextDraftValues[field.key] = prevDraft;
    } else {
      nextDraftValues[field.key] = nextServerValue;
      if (!areConfigValuesEqual(prevDraft, nextServerValue)) {
        changed = true;
      }
    }

    if (!areConfigValuesEqual(prevBase, nextServerValue)) {
      changed = true;
    }
  }

  if (!changed) {
    return prevState;
  }

  return {
    ...prevState,
    baselineValues: nextBaselineValues,
    draftValues: nextDraftValues,
  };
}

/** Update local draft state for a single field and validate immediately. */
export function setFieldDraftValue(
  prevState: GenericCardState,
  fieldKey: string,
  nextValue: unknown,
  fieldSpec?: SettingsFieldSpec,
): GenericCardState {
  const nextDraftValues = {
    ...prevState.draftValues,
    [fieldKey]: nextValue,
  };

  const nextValidationErrors = { ...prevState.validationErrors };
  if (fieldSpec) {
    const fieldError = validateFieldValue(fieldSpec, nextValue);
    if (fieldError) {
      nextValidationErrors[fieldKey] = fieldError;
    } else {
      delete nextValidationErrors[fieldKey];
    }
  } else {
    delete nextValidationErrors[fieldKey];
  }

  const nextFieldOutcomes = { ...prevState.fieldOutcomes };
  delete nextFieldOutcomes[fieldKey];

  return {
    ...prevState,
    draftValues: nextDraftValues,
    validationErrors: nextValidationErrors,
    fieldOutcomes: nextFieldOutcomes,
    saveBanner:
      prevState.saveBanner?.status === "saved" ? null : prevState.saveBanner,
  };
}

/** Merge PATCH results into card state while preserving failed/unsubmitted drafts. */
export function applySaveResultToState(
  prevState: GenericCardState,
  fields: readonly SettingsFieldSpec[],
  submittedDrafts: Readonly<Record<string, unknown>>,
  result: ExecuteGenericCardSaveResult,
  detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >,
): GenericCardState {
  const mergedDetails: Record<string, ConfigResourceDetail | undefined> = {
    ...detailsByResourceId,
    ...result.updatedDetails,
  };
  const nextBaselineValues: Record<string, unknown> = {
    ...prevState.baselineValues,
  };
  const nextDraftValues: Record<string, unknown> = {
    ...prevState.draftValues,
  };

  for (const field of fields) {
    const outcome = result.fieldOutcomes[field.key];
    if (outcome?.status === "saved") {
      const detail = field.resourceId
        ? mergedDetails[field.resourceId]
        : undefined;
      const nextServerValue = getBaselineFieldValue(field, detail);
      nextBaselineValues[field.key] = nextServerValue;

      if (
        areConfigValuesEqual(
          prevState.draftValues[field.key],
          submittedDrafts[field.key],
        )
      ) {
        nextDraftValues[field.key] = nextServerValue;
      }
    }
  }

  return {
    ...prevState,
    baselineValues: nextBaselineValues,
    draftValues: nextDraftValues,
    fieldOutcomes: result.fieldOutcomes,
    validationErrors:
      result.overallStatus === "validation_error" ? result.fieldErrors : {},
    saveBanner:
      result.overallStatus === "noop"
        ? null
        : {
            status: result.overallStatus,
            title: result.bannerTitle,
            message: result.bannerMessage,
          },
    isSaving: false,
  };
}

export function isGenericCardDirty(
  fields: readonly SettingsFieldSpec[],
  state: GenericCardState,
): boolean {
  return fields.some((field) => {
    if (field.kind === "object") {
      return false;
    }
    const draftValue =
      field.kind === "password"
        ? sanitizeSecretDraftValue(state.draftValues[field.key])
        : state.draftValues[field.key];
    return !areConfigValuesEqual(draftValue, state.baselineValues[field.key]);
  });
}

/** Stateful generic settings card supporting revision-safe partial saves. */
export function GenericSettingsCard({
  card,
  detailsByResourceId,
  registerDraftController,
  patchField,
  onNotifySuccess,
}: GenericSettingsCardProps) {
  const fields = useMemo(() => getFieldsForCard(card.id), [card.id]);
  const updateFieldMutation = useUpdateConfigField();
  const antdApp = AntdApp.useApp();

  // Store only local overrides/outcomes; clean fields derive directly from server details.
  const [draftOverrides, setDraftOverrides] = useState<
    Readonly<Record<string, unknown>>
  >({});
  const [fieldOutcomes, setFieldOutcomes] = useState<
    Readonly<Record<string, FieldSaveOutcome>>
  >({});
  const [validationErrors, setValidationErrors] = useState<
    Readonly<Record<string, string>>
  >({});
  const [saveBanner, setSaveBanner] = useState<CardSaveBanner | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const baselineValues = useMemo(
    () => computeBaselineValues(fields, detailsByResourceId),
    [fields, detailsByResourceId],
  );

  const state: GenericCardState = useMemo(() => {
    const draftValues: Record<string, unknown> = {};
    for (const field of fields) {
      if (Object.prototype.hasOwnProperty.call(draftOverrides, field.key)) {
        draftValues[field.key] = draftOverrides[field.key];
      } else {
        draftValues[field.key] = baselineValues[field.key];
      }
    }
    return {
      draftValues,
      baselineValues,
      fieldOutcomes,
      validationErrors,
      saveBanner,
      isSaving,
    };
  }, [
    baselineValues,
    draftOverrides,
    fieldOutcomes,
    fields,
    isSaving,
    saveBanner,
    validationErrors,
  ]);

  const isDirty = useMemo(
    () => isGenericCardDirty(fields, state),
    [fields, state],
  );

  const [rowValidationErrors, setRowValidationErrors] = useState<
    Readonly<Record<string, string>>
  >({});

  const handleFieldChange = useCallback(
    (
      field: SettingsFieldSpec,
      nextValue: unknown,
      inlineRowError?: string | null,
    ) => {
      setDraftOverrides((prev) => ({
        ...prev,
        [field.key]: nextValue,
      }));
      setRowValidationErrors((prev) => {
        if (inlineRowError === undefined && !prev[field.key]) {
          return prev;
        }
        const next = { ...prev };
        if (inlineRowError) {
          next[field.key] = inlineRowError;
        } else {
          delete next[field.key];
        }
        return next;
      });
      setValidationErrors((prev) => {
        const next = { ...prev };
        const fieldError =
          inlineRowError || validateFieldValue(field, nextValue);
        if (fieldError) {
          next[field.key] = fieldError;
        } else {
          delete next[field.key];
        }
        return next;
      });
      setFieldOutcomes((prev) => {
        if (!prev[field.key]) {
          return prev;
        }
        const next = { ...prev };
        delete next[field.key];
        return next;
      });
      setSaveBanner((prev) => (prev?.status === "saved" ? null : prev));
    },
    [],
  );

  const handleDiscard = useCallback(() => {
    setDraftOverrides({});
    setFieldOutcomes({});
    setValidationErrors({});
    setRowValidationErrors({});
    setSaveBanner(null);
  }, []);

  const handleSave = useCallback(async (): Promise<boolean> => {
    if (isSaving) {
      return false;
    }

    if (Object.keys(rowValidationErrors).length > 0) {
      setValidationErrors((prev) => ({ ...prev, ...rowValidationErrors }));
      setSaveBanner({
        status: "validation_error",
        title: SETTINGS_TEXT_COPY["save.field-failed"],
        message: SETTINGS_TEXT_COPY["save.failed"],
      });
      return false;
    }

    const submittedDrafts = { ...state.draftValues };
    setIsSaving(true);
    setSaveBanner(null);

    const activePatchField =
      patchField ??
      ((input: PatchConfigFieldInput) => updateFieldMutation.mutateAsync(input));

    try {
      const result = await executeGenericCardSave({
        cardTitle: SETTINGS_TEXT_COPY[card.titleKey],
        fields,
        detailsByResourceId,
        draftValues: submittedDrafts,
        patchField: activePatchField,
      });

      setFieldOutcomes(result.fieldOutcomes);
      setValidationErrors(
        result.overallStatus === "validation_error" ? result.fieldErrors : {},
      );
      setSaveBanner(
        result.overallStatus === "noop"
          ? null
          : {
              status: result.overallStatus,
              title: result.bannerTitle,
              message: result.bannerMessage,
            },
      );

      setDraftOverrides((prev) => {
        const next = { ...prev };
        for (const field of fields) {
          const outcome = result.fieldOutcomes[field.key];
          if (
            outcome?.status === "saved" &&
            areConfigValuesEqual(next[field.key], submittedDrafts[field.key])
          ) {
            delete next[field.key];
          }
        }
        return next;
      });

      if (result.toastMessage) {
        if (onNotifySuccess) {
          onNotifySuccess(result.toastMessage);
        } else if (antdApp?.message?.success) {
          observePromise(antdApp.message.success(result.toastMessage));
        }
      }

      return result.ok;
    } finally {
      setIsSaving(false);
    }
  }, [
    antdApp,
    card.titleKey,
    detailsByResourceId,
    fields,
    isSaving,
    onNotifySuccess,
    patchField,
    rowValidationErrors,
    state.draftValues,
    updateFieldMutation,
  ]);

  useEffect(() => {
    return registerDraftController({
      cardId: card.id,
      isDirty,
      save: handleSave,
      discard: handleDiscard,
    });
  }, [card.id, handleDiscard, handleSave, isDirty, registerDraftController]);

  const handleSaveClick = useMemo(
    () => observeCallback(handleSave),
    [handleSave],
  );

  return (
    <GenericSettingsCardView
      card={card}
      fields={fields}
      detailsByResourceId={detailsByResourceId}
      state={state}
      onFieldChange={handleFieldChange}
      onSave={handleSaveClick}
    />
  );
}

/** Pure presentational card view shared by runtime and SSR tests. */
export function GenericSettingsCardView({
  card,
  fields,
  detailsByResourceId,
  state,
  onFieldChange,
  onSave,
}: {
  readonly card: SettingsCardMeta;
  readonly fields: readonly SettingsFieldSpec[];
  readonly detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >;
  readonly state: GenericCardState;
  readonly onFieldChange: (
    field: SettingsFieldSpec,
    nextValue: unknown,
    inlineRowError?: string | null,
  ) => void;
  readonly onSave: () => void;
}) {
  const isDirty = isGenericCardDirty(fields, state);
  const renderedSections = buildCardFieldSections(fields);

  return (
    <article
      className={styles.card}
      data-card-id={card.id}
      data-card-availability="editable"
      data-card-dirty={isDirty ? "true" : "false"}
    >
      <div className={styles.cardHead}>
        <h3 className={styles.cardTitle}>{SETTINGS_TEXT_COPY[card.titleKey]}</h3>
        {isDirty ? (
          <span className={styles.dirtyBadge} data-dirty-indicator>
            {SETTINGS_TEXT_COPY.G04}
          </span>
        ) : null}
      </div>
      <p className={styles.cardDescription}>
        <CopyText text={SETTINGS_TEXT_COPY[card.descriptionKey]} />
      </p>

      <div className={styles.fields}>
        {renderedSections.map((section) => {
          if (section.kind === "object") {
            const groupCopy = SETTINGS_FIELD_COPY[section.header.key];
            const groupTitleId = `group-${section.header.key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
            return (
              <section
                key={section.header.key}
                className={styles.fieldGroup}
                data-field-key={section.header.key}
                data-field-kind="object"
                aria-labelledby={groupTitleId}
              >
                <div className={styles.groupHead}>
                  <h4 id={groupTitleId} className={styles.groupTitle}>
                    {groupCopy.label}
                  </h4>
                  {groupCopy.description.length > 0 ? (
                    <p className={styles.fieldHelp}>
                      <CopyText text={groupCopy.description} />
                    </p>
                  ) : null}
                </div>
                {section.children.length > 0 ? (
                  <div className={styles.fields}>
                    {section.children.map((field) => {
                      const detail = field.resourceId
                        ? detailsByResourceId[field.resourceId]
                        : undefined;
                      return (
                        <EditableFieldRow
                          key={field.key}
                          field={field}
                          detail={detail}
                          value={state.draftValues[field.key]}
                          validationError={state.validationErrors[field.key]}
                          outcome={state.fieldOutcomes[field.key]}
                          disabled={state.isSaving}
                          onChange={(nextValue, inlineRowError) =>
                            onFieldChange(field, nextValue, inlineRowError)
                          }
                        />
                      );
                    })}
                  </div>
                ) : null}
              </section>
            );
          }

          const field = section.field;
          const detail = field.resourceId
            ? detailsByResourceId[field.resourceId]
            : undefined;
          return (
            <EditableFieldRow
              key={field.key}
              field={field}
              detail={detail}
              value={state.draftValues[field.key]}
              validationError={state.validationErrors[field.key]}
              outcome={state.fieldOutcomes[field.key]}
              disabled={state.isSaving}
              onChange={(nextValue, inlineRowError) =>
                onFieldChange(field, nextValue, inlineRowError)
              }
            />
          );
        })}
      </div>

      {state.saveBanner && state.saveBanner.status !== "saved" ? (
        <div
          className={styles.saveBannerError}
          role="alert"
          data-save-banner={state.saveBanner.status}
        >
          {state.saveBanner.title ? (
            <div className={styles.saveBannerTitle}>
              <CopyText text={state.saveBanner.title} />
            </div>
          ) : null}
          {state.saveBanner.message &&
          state.saveBanner.message !== state.saveBanner.title ? (
            <div className={styles.saveBannerBody}>
              <CopyText text={state.saveBanner.message} />
            </div>
          ) : null}
        </div>
      ) : null}

      <div className={styles.cardFooter}>
        <button
          type="button"
          className={styles.saveBtn}
          disabled={state.isSaving || !isDirty}
          onClick={onSave}
        >
          {state.isSaving
            ? SETTINGS_TEXT_COPY["save.pending"]
            : SETTINGS_TEXT_COPY["settings.save"]}
        </button>

        {state.saveBanner?.status === "saved" ? (
          <span className={styles.statusSaved} role="status">
            {SETTINGS_TEXT_COPY.G17}
          </span>
        ) : null}
      </div>
    </article>
  );
}

function EditableFieldRow({
  field,
  detail,
  value,
  validationError,
  outcome,
  disabled,
  onChange,
}: {
  readonly field: SettingsFieldSpec;
  readonly detail: ConfigResourceDetail | undefined;
  readonly value: unknown;
  readonly validationError: string | undefined;
  readonly outcome: FieldSaveOutcome | undefined;
  readonly disabled: boolean;
  readonly onChange: (
    nextValue: unknown,
    inlineRowError?: string | null,
  ) => void;
}) {
  const copy = SETTINGS_FIELD_COPY[field.key];
  const controlId = `field-${field.key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const labelId = `${controlId}-label`;
  const helpId = `${controlId}-help`;
  const hasDescription = copy.description.length > 0;
  const hasError = Boolean(
    validationError ||
      outcome?.status === "failed" ||
      outcome?.status === "unknown",
  );
  const feedback = renderFieldFeedback(validationError, outcome);

  if (field.kind === "password") {
    return (
      <SecretFieldControl
        field={field}
        detail={detail}
        value={value}
        validationError={validationError}
        outcome={outcome}
        disabled={disabled}
        onChange={(nextValue) => onChange(nextValue)}
        feedback={feedback}
      />
    );
  }

  const placeholderText = field.placeholderKey
    ? SETTINGS_TEXT_COPY[field.placeholderKey]
    : undefined;

  const renderControl = () => {
    if (field.kind === "toggle") {
      const checked = typeof value === "boolean" ? value : false;
      return (
        <button
          id={controlId}
          type="button"
          className={styles.switch}
          role="switch"
          aria-checked={checked}
          aria-label={copy.label}
          aria-describedby={hasDescription ? helpId : undefined}
          aria-invalid={hasError || undefined}
          disabled={disabled}
          onClick={() => onChange(!checked)}
        />
      );
    }

    if (field.kind === "number") {
      const numText =
        typeof value === "number" && Number.isFinite(value)
          ? String(value)
          : typeof value === "string"
            ? value
            : "";
      return (
        <input
          id={controlId}
          type="number"
          className={styles.numberInput}
          value={numText}
          aria-describedby={hasDescription ? helpId : undefined}
          aria-invalid={hasError || undefined}
          disabled={disabled}
          onChange={(event) => {
            const raw = event.target.value;
            if (raw.trim() === "") {
              onChange("");
              return;
            }
            const parsed = Number(raw);
            onChange(Number.isFinite(parsed) ? parsed : raw);
          }}
        />
      );
    }

    if (field.kind === "color") {
      return (
        <ColorFieldControl
          id={controlId}
          label={copy.label}
          value={value}
          ariaDescribedBy={hasDescription ? helpId : undefined}
          ariaInvalid={hasError}
          disabled={disabled}
          onChange={(nextColor) => onChange(nextColor)}
        />
      );
    }

    if (field.kind === "select") {
      const selectValue = typeof value === "string" ? value : "";
      const options = getFieldEnumOptions(field) ?? (selectValue ? [selectValue] : []);
      return (
        <select
          id={controlId}
          className={styles.selectInput}
          value={selectValue}
          aria-describedby={hasDescription ? helpId : undefined}
          aria-invalid={hasError || undefined}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }

    if (field.kind === "list") {
      return (
        <GenericListFieldEditor
          field={field}
          fieldLabel={copy.label}
          value={value}
          ariaLabelledBy={labelId}
          ariaDescribedBy={hasDescription ? helpId : undefined}
          placeholder={placeholderText}
          disabled={disabled}
          onChange={(nextList) => onChange(nextList)}
        />
      );
    }

    if (field.kind === "pairs") {
      return (
        <GenericPairsFieldEditor
          fieldLabel={copy.label}
          value={value}
          ariaLabelledBy={labelId}
          ariaDescribedBy={hasDescription ? helpId : undefined}
          disabled={disabled}
          onChange={(nextRecord, inlineError) =>
            onChange(nextRecord, inlineError)
          }
        />
      );
    }

    const textValue = typeof value === "string" ? value : "";
    return (
      <input
        id={controlId}
        type="text"
        className={styles.textInput}
        value={textValue}
        placeholder={placeholderText}
        aria-describedby={hasDescription ? helpId : undefined}
        aria-invalid={hasError || undefined}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  };

  if (field.kind === "toggle") {
    return (
      <div
        className={`${styles.field} ${styles.fieldToggle}`}
        data-field-key={field.key}
        data-field-kind={field.kind}
      >
        <div className={styles.fieldText}>
          <label className={styles.fieldLabel} htmlFor={controlId}>
            {copy.label}
          </label>
          {hasDescription ? (
            <p className={styles.fieldHelp} id={helpId}>
              <CopyText text={copy.description} />
            </p>
          ) : null}
          <FieldStatusBadges field={field} detail={detail} />
          {feedback}
        </div>
        <div className={styles.control}>{renderControl()}</div>
      </div>
    );
  }

  const isCompositeControl = field.kind === "list" || field.kind === "pairs";

  return (
    <div
      className={`${styles.field}${field.wide ? ` ${styles.fieldWide}` : ""}`}
      data-field-key={field.key}
      data-field-kind={field.kind}
    >
      <div className={styles.fieldText}>
        {isCompositeControl ? (
          <div id={labelId} className={styles.fieldLabel}>
            {copy.label}
          </div>
        ) : (
          <label className={styles.fieldLabel} htmlFor={controlId}>
            {copy.label}
          </label>
        )}
        {hasDescription ? (
          <p className={styles.fieldHelp} id={helpId}>
            <CopyText text={copy.description} />
          </p>
        ) : null}
      </div>
      {isCompositeControl ? (
        renderControl()
      ) : (
        <div className={styles.control}>{renderControl()}</div>
      )}
      <FieldStatusBadges field={field} detail={detail} />
      {feedback}
    </div>
  );
}

type CardFieldSection =
  | { readonly kind: "field"; readonly field: SettingsFieldSpec }
  | {
      readonly kind: "object";
      readonly header: SettingsFieldSpec;
      readonly children: readonly SettingsFieldSpec[];
    };

function buildCardFieldSections(
  fields: readonly SettingsFieldSpec[],
): readonly CardFieldSection[] {
  const sections: CardFieldSection[] = [];
  let index = 0;

  while (index < fields.length) {
    const field = fields[index];
    if (field.kind === "object" && field.fieldName) {
      const children: SettingsFieldSpec[] = [];
      let cursor = index + 1;
      while (cursor < fields.length) {
        const candidate = fields[cursor];
        if (
          candidate.fieldName === field.fieldName &&
          candidate.nestedPath &&
          candidate.nestedPath.length > 0
        ) {
          children.push(candidate);
          cursor += 1;
        } else {
          break;
        }
      }
      sections.push({ kind: "object", header: field, children });
      index = cursor;
      continue;
    }

    sections.push({ kind: "field", field });
    index += 1;
  }

  return sections;
}

function normalizeStringArrayValue(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map((item) => (typeof item === "string" ? item : String(item ?? "")));
}

function GenericListFieldEditor({
  field,
  fieldLabel,
  value,
  ariaLabelledBy,
  ariaDescribedBy,
  placeholder,
  disabled,
  onChange,
}: {
  readonly field: SettingsFieldSpec;
  readonly fieldLabel: string;
  readonly value: unknown;
  readonly ariaLabelledBy: string;
  readonly ariaDescribedBy?: string;
  readonly placeholder?: string;
  readonly disabled: boolean;
  readonly onChange: (nextList: string[]) => void;
}) {
  const normalized = useMemo(() => normalizeStringArrayValue(value), [value]);
  const [items, setItems] = useState<readonly StringListItem[]>(() =>
    toStringListItems(normalized),
  );
  const lastEmittedRef = useRef<readonly string[]>(normalized);

  useEffect(() => {
    if (!areConfigValuesEqual(normalized, lastEmittedRef.current)) {
      lastEmittedRef.current = normalized;
      setItems(toStringListItems(normalized));
    }
  }, [normalized]);

  const addLabel =
    field.resourceId === "komari_roulette"
      ? SETTINGS_TEXT_COPY.G07
      : SETTINGS_TEXT_COPY["list.add-item"];

  return (
    <StringListControl
      fieldLabel={fieldLabel}
      items={items}
      ariaLabelledBy={ariaLabelledBy}
      ariaDescribedBy={ariaDescribedBy}
      addLabel={addLabel}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(nextItems) => {
        const nextValues = nextItems.map((item) => item.value);
        lastEmittedRef.current = nextValues;
        setItems(nextItems);
        onChange(nextValues);
      }}
    />
  );
}

function normalizePairsRecord(value: unknown): Record<string, string> {
  if (!isPlainObject(value)) {
    return {};
  }
  const normalized: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    normalized[key] = typeof entry === "string" ? entry : String(entry ?? "");
  }
  return normalized;
}

function GenericPairsFieldEditor({
  fieldLabel,
  value,
  ariaLabelledBy,
  ariaDescribedBy,
  disabled,
  onChange,
}: {
  readonly fieldLabel: string;
  readonly value: unknown;
  readonly ariaLabelledBy: string;
  readonly ariaDescribedBy?: string;
  readonly disabled: boolean;
  readonly onChange: (
    nextRecord: Record<string, string>,
    inlineRowError: string | null,
  ) => void;
}) {
  const normalized = useMemo(() => normalizePairsRecord(value), [value]);
  const [items, setItems] = useState<readonly RewriteRuleItem[]>(() =>
    toRewriteRuleItems(normalized),
  );
  const [rowErrors, setRowErrors] = useState<Readonly<Record<string, string>>>(
    {},
  );
  const lastEmittedRef = useRef<Readonly<Record<string, string>>>(normalized);

  useEffect(() => {
    if (!areConfigValuesEqual(normalized, lastEmittedRef.current)) {
      lastEmittedRef.current = normalized;
      setItems(toRewriteRuleItems(normalized));
      setRowErrors({});
    }
  }, [normalized]);

  return (
    <RewriteRulesControl
      fieldLabel={fieldLabel}
      items={items}
      ariaLabelledBy={ariaLabelledBy}
      ariaDescribedBy={ariaDescribedBy}
      disabled={disabled}
      rowErrors={rowErrors}
      onChange={(nextItems) => {
        const validation = validateRewriteRuleItems(nextItems);
        const nextRecord = fromRewriteRuleItems(nextItems);
        const firstError = Object.values(validation.rowErrors)[0] ?? null;
        lastEmittedRef.current = nextRecord;
        setItems(nextItems);
        setRowErrors(validation.rowErrors);
        onChange(nextRecord, firstError);
      }}
    />
  );
}

function renderFieldFeedback(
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
      outcome.message && outcome.message !== SETTINGS_TEXT_COPY["save.field-failed"]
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
