"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { App as AntdApp } from "antd";

import { observeCallback, observePromise } from "@/lib/async";
import {
  type ConfigResourceDetail,
  type PatchConfigFieldInput,
  useUpdateConfigField,
} from "@/lib/hooks/use-config";
import {
  getFieldsForCard,
  type SettingsFieldSpec,
} from "@/lib/settings/catalog";
import { validateFieldValue } from "@/lib/settings/constraints";
import {
  SETTINGS_FIELD_COPY,
  SETTINGS_TEXT_COPY,
} from "@/lib/settings/copy";
import {
  areConfigValuesEqual,
  executeGenericCardSave,
  type ExecuteGenericCardSaveResult,
  type FieldSaveOutcome,
} from "@/lib/settings/save-coordinator";
import type { CardRendererProps } from "@/components/config/card-registry";
import { CopyText } from "@/components/config/cards/bot-basics-read-cards";
import { FieldStatusBadges } from "@/components/config/controls/field-status-badges";
import { SecretFieldControl } from "@/components/config/controls/secret-field-control";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/config/controls/segmented-control";
import {
  type CardSaveBanner,
  computeBaselineValues,
  type GenericCardState,
  isGenericCardDirty,
} from "@/components/config/generic-settings-card";
import styles from "@/components/config/settings.module.css";

export type SearchProvider = "tavily" | "exa";

export type WebSearchCardProps = CardRendererProps & {
  readonly patchField?: (
    input: PatchConfigFieldInput,
  ) => Promise<ConfigResourceDetail>;
  readonly onNotifySuccess?: (message: string) => void;
};

export type WebSearchDraftState = {
  readonly draftOverrides: Readonly<Record<string, unknown>>;
  readonly fieldOutcomes: Readonly<Record<string, FieldSaveOutcome>>;
  readonly validationErrors: Readonly<Record<string, string>>;
  readonly saveBanner: CardSaveBanner | null;
};

const TAVILY_FIELD_KEYS = new Set<string>([
  "komari_search.tavily_include_answer",
  "komari_search.tavily_search_depth",
]);

const EXA_FIELD_KEYS = new Set<string>([
  "komari_search.exa_search_type",
  "komari_search.exa_fetch_format",
]);

const SEGMENTED_OPTIONS_BY_FIELD: Readonly<
  Record<string, readonly SegmentedOption[]>
> = {
  "komari_search.search_provider": [
    {
      value: "tavily",
      label: SETTINGS_TEXT_COPY["option.komari_search.search_provider.tavily"],
    },
    {
      value: "exa",
      label: SETTINGS_TEXT_COPY["option.komari_search.search_provider.exa"],
    },
  ],
  "komari_search.tavily_search_depth": [
    {
      value: "basic",
      label:
        SETTINGS_TEXT_COPY["option.komari_search.tavily_search_depth.basic"],
    },
    {
      value: "advanced",
      label:
        SETTINGS_TEXT_COPY[
          "option.komari_search.tavily_search_depth.advanced"
        ],
    },
  ],
  "komari_search.exa_search_type": [
    {
      value: "neural",
      label: SETTINGS_TEXT_COPY["option.komari_search.exa_search_type.neural"],
    },
    {
      value: "keyword",
      label:
        SETTINGS_TEXT_COPY["option.komari_search.exa_search_type.keyword"],
    },
    {
      value: "auto",
      label: SETTINGS_TEXT_COPY["option.komari_search.exa_search_type.auto"],
    },
  ],
  "komari_search.exa_fetch_format": [
    {
      value: "text",
      label: SETTINGS_TEXT_COPY["option.komari_search.exa_fetch_format.text"],
    },
    {
      value: "highlights",
      label:
        SETTINGS_TEXT_COPY["option.komari_search.exa_fetch_format.highlights"],
    },
    {
      value: "summary",
      label:
        SETTINGS_TEXT_COPY["option.komari_search.exa_fetch_format.summary"],
    },
  ],
};

/** Resolve active search provider strictly from the current draft value. */
export function resolveActiveSearchProvider(
  draftValues: Readonly<Record<string, unknown>>,
): SearchProvider | null {
  const provider = draftValues["komari_search.search_provider"];
  if (provider === "tavily" || provider === "exa") {
    return provider;
  }
  return null;
}

/** Combine server baselines with local overrides without dropping hidden provider drafts. */
export function buildWebSearchCardState({
  fields,
  baselineValues,
  draftState,
  isSaving = false,
}: {
  readonly fields: readonly SettingsFieldSpec[];
  readonly baselineValues: Readonly<Record<string, unknown>>;
  readonly draftState: WebSearchDraftState;
  readonly isSaving?: boolean;
}): GenericCardState {
  const draftValues: Record<string, unknown> = {};
  for (const field of fields) {
    if (
      Object.prototype.hasOwnProperty.call(draftState.draftOverrides, field.key)
    ) {
      draftValues[field.key] = draftState.draftOverrides[field.key];
    } else {
      draftValues[field.key] = baselineValues[field.key];
    }
  }

  return {
    draftValues,
    baselineValues,
    fieldOutcomes: draftState.fieldOutcomes,
    validationErrors: draftState.validationErrors,
    saveBanner: draftState.saveBanner,
    isSaving,
  };
}

/**
 * Apply a field draft update while preserving all existing overrides across
 * both Tavily and Exa subgroups so switching providers never discards edits.
 */
export function applyWebSearchDraftChange(
  prev: WebSearchDraftState,
  field: SettingsFieldSpec,
  nextValue: unknown,
): WebSearchDraftState {
  const nextDraftOverrides = {
    ...prev.draftOverrides,
    [field.key]: nextValue,
  };

  const nextValidationErrors = { ...prev.validationErrors };
  const fieldError = validateFieldValue(field, nextValue);
  if (fieldError) {
    nextValidationErrors[field.key] = fieldError;
  } else {
    delete nextValidationErrors[field.key];
  }

  const nextFieldOutcomes = { ...prev.fieldOutcomes };
  delete nextFieldOutcomes[field.key];

  return {
    draftOverrides: nextDraftOverrides,
    fieldOutcomes: nextFieldOutcomes,
    validationErrors: nextValidationErrors,
    saveBanner: prev.saveBanner?.status === "saved" ? null : prev.saveBanner,
  };
}

/** Prune only overrides that succeeded on save, keeping failed/unsubmitted drafts intact. */
export function applyWebSearchSaveResultToDraftState(
  prev: WebSearchDraftState,
  fields: readonly SettingsFieldSpec[],
  submittedDrafts: Readonly<Record<string, unknown>>,
  result: ExecuteGenericCardSaveResult,
): WebSearchDraftState {
  const nextDraftOverrides = { ...prev.draftOverrides };
  for (const field of fields) {
    const outcome = result.fieldOutcomes[field.key];
    if (
      outcome?.status === "saved" &&
      areConfigValuesEqual(
        nextDraftOverrides[field.key],
        submittedDrafts[field.key],
      )
    ) {
      delete nextDraftOverrides[field.key];
    }
  }

  return {
    draftOverrides: nextDraftOverrides,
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
  };
}

/** Stateful web-search settings card with provider-conditional subgroup rendering. */
export function WebSearchCard({
  card,
  detailsByResourceId,
  registerDraftController,
  patchField,
  onNotifySuccess,
}: WebSearchCardProps) {
  const fields = useMemo(() => getFieldsForCard(card.id), [card.id]);
  const updateFieldMutation = useUpdateConfigField();
  const antdApp = AntdApp.useApp();

  const [draftState, setDraftState] = useState<WebSearchDraftState>({
    draftOverrides: {},
    fieldOutcomes: {},
    validationErrors: {},
    saveBanner: null,
  });
  const [isSaving, setIsSaving] = useState(false);

  const baselineValues = useMemo(
    () => computeBaselineValues(fields, detailsByResourceId),
    [fields, detailsByResourceId],
  );

  const state = useMemo(
    () =>
      buildWebSearchCardState({
        fields,
        baselineValues,
        draftState,
        isSaving,
      }),
    [baselineValues, draftState, fields, isSaving],
  );

  const isDirty = useMemo(
    () => isGenericCardDirty(fields, state),
    [fields, state],
  );

  const handleFieldChange = useCallback(
    (field: SettingsFieldSpec, nextValue: unknown) => {
      setDraftState((prev) => applyWebSearchDraftChange(prev, field, nextValue));
    },
    [],
  );

  const handleDiscard = useCallback(() => {
    setDraftState({
      draftOverrides: {},
      fieldOutcomes: {},
      validationErrors: {},
      saveBanner: null,
    });
  }, []);

  const handleSave = useCallback(async (): Promise<boolean> => {
    if (isSaving) {
      return false;
    }

    const submittedDrafts = { ...state.draftValues };
    setIsSaving(true);
    setDraftState((prev) => ({ ...prev, saveBanner: null }));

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

      setDraftState((prev) =>
        applyWebSearchSaveResultToDraftState(
          prev,
          fields,
          submittedDrafts,
          result,
        ),
      );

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
    <WebSearchCardView
      card={card}
      fields={fields}
      detailsByResourceId={detailsByResourceId}
      state={state}
      onFieldChange={handleFieldChange}
      onSave={handleSaveClick}
    />
  );
}

/** Pure presentational web-search card shared by runtime and SSR tests. */
export function WebSearchCardView({
  card,
  fields,
  detailsByResourceId,
  state,
  onFieldChange,
  onSave,
}: {
  readonly card: WebSearchCardProps["card"];
  readonly fields: readonly SettingsFieldSpec[];
  readonly detailsByResourceId: Readonly<
    Record<string, ConfigResourceDetail | undefined>
  >;
  readonly state: GenericCardState;
  readonly onFieldChange: (field: SettingsFieldSpec, nextValue: unknown) => void;
  readonly onSave: () => void;
}) {
  const isDirty = isGenericCardDirty(fields, state);
  const activeProvider = resolveActiveSearchProvider(state.draftValues);

  const sharedBeforeProvider: SettingsFieldSpec[] = [];
  const tavilyFields: SettingsFieldSpec[] = [];
  const exaFields: SettingsFieldSpec[] = [];
  const sharedAfterProvider: SettingsFieldSpec[] = [];

  for (const field of fields) {
    if (TAVILY_FIELD_KEYS.has(field.key)) {
      tavilyFields.push(field);
    } else if (EXA_FIELD_KEYS.has(field.key)) {
      exaFields.push(field);
    } else if (
      field.key === "komari_search.search_enabled" ||
      field.key === "komari_search.search_provider"
    ) {
      sharedBeforeProvider.push(field);
    } else {
      sharedAfterProvider.push(field);
    }
  }

  const activeProviderFields =
    activeProvider === "tavily"
      ? tavilyFields
      : activeProvider === "exa"
        ? exaFields
        : [];
  const activeProviderTitle =
    activeProvider === "tavily"
      ? SETTINGS_TEXT_COPY["card.search-tavily.title"]
      : activeProvider === "exa"
        ? SETTINGS_TEXT_COPY["card.search-exa.title"]
        : null;

  const renderField = (field: SettingsFieldSpec) => {
    const detail = field.resourceId
      ? detailsByResourceId[field.resourceId]
      : undefined;
    return (
      <WebSearchFieldRow
        key={field.key}
        field={field}
        detail={detail}
        value={state.draftValues[field.key]}
        validationError={state.validationErrors[field.key]}
        outcome={state.fieldOutcomes[field.key]}
        disabled={state.isSaving}
        onChange={(nextValue) => onFieldChange(field, nextValue)}
      />
    );
  };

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
        {sharedBeforeProvider.map(renderField)}

        {activeProvider && activeProviderTitle && activeProviderFields.length > 0 ? (
          <section
            className={styles.fieldGroup}
            data-provider-group={activeProvider}
            aria-labelledby={`group-search-${activeProvider}`}
          >
            <div className={styles.groupHead}>
              <h4
                id={`group-search-${activeProvider}`}
                className={styles.groupTitle}
              >
                {activeProviderTitle}
              </h4>
            </div>
            <div className={styles.fields}>
              {activeProviderFields.map(renderField)}
            </div>
          </section>
        ) : null}

        {sharedAfterProvider.map(renderField)}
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

function WebSearchFieldRow({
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
  readonly onChange: (nextValue: unknown) => void;
}) {
  if (field.kind === "password") {
    return (
      <SecretFieldControl
        field={field}
        detail={detail}
        value={value}
        validationError={validationError}
        outcome={outcome}
        disabled={disabled}
        onChange={onChange}
      />
    );
  }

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
  const feedback = (
    <WebSearchFieldFeedback
      validationError={validationError}
      outcome={outcome}
    />
  );

  if (field.kind === "toggle") {
    const checked = typeof value === "boolean" ? value : false;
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
        <div className={styles.control}>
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
        </div>
      </div>
    );
  }

  const segmentedOptions = SEGMENTED_OPTIONS_BY_FIELD[field.key];
  if (field.kind === "select" && segmentedOptions) {
    const selectValue = typeof value === "string" ? value : "";
    return (
      <div
        className={`${styles.field}${field.wide ? ` ${styles.fieldWide}` : ""}`}
        data-field-key={field.key}
        data-field-kind={field.kind}
      >
        <div className={styles.fieldText}>
          <span id={labelId} className={styles.fieldLabel}>
            {copy.label}
          </span>
          {hasDescription ? (
            <p className={styles.fieldHelp} id={helpId}>
              <CopyText text={copy.description} />
            </p>
          ) : null}
        </div>
        <div className={styles.control}>
          <SegmentedControl
            name={field.key}
            value={selectValue}
            options={segmentedOptions}
            ariaLabelledBy={labelId}
            ariaDescribedBy={hasDescription ? helpId : undefined}
            disabled={disabled}
            onChange={onChange}
          />
        </div>
        <FieldStatusBadges field={field} detail={detail} />
        {feedback}
      </div>
    );
  }

  const numText =
    typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : typeof value === "string"
        ? value
        : "";

  return (
    <div
      className={`${styles.field}${field.wide ? ` ${styles.fieldWide}` : ""}`}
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
      </div>
      <div className={styles.control}>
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
      </div>
      <FieldStatusBadges field={field} detail={detail} />
      {feedback}
    </div>
  );
}

function WebSearchFieldFeedback({
  validationError,
  outcome,
}: {
  readonly validationError: string | undefined;
  readonly outcome: FieldSaveOutcome | undefined;
}) {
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
