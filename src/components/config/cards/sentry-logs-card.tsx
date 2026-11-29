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
  type SettingsCardMeta,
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
  type FieldSaveOutcome,
} from "@/lib/settings/save-coordinator";
import type { CardDraftController } from "@/components/config/card-registry";
import { CopyText } from "@/components/config/cards/bot-basics-read-cards";
import { FieldStatusBadges } from "@/components/config/controls/field-status-badges";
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

/** Supported Sentry log level enum values in ascending severity order. */
export const SENTRY_LOG_LEVELS = [
  "DEBUG",
  "INFO",
  "WARNING",
  "ERROR",
  "CRITICAL",
] as const;

export type SentryLogLevel = (typeof SENTRY_LOG_LEVELS)[number];

type SentryLevelFieldKey =
  | "komari_sentry.breadcrumb_level"
  | "komari_sentry.event_level"
  | "komari_sentry.sentry_logs_level";

const SENTRY_LOG_LEVEL_OPTIONS: Readonly<
  Record<SentryLevelFieldKey, readonly SegmentedOption[]>
> = {
  "komari_sentry.breadcrumb_level": [
    {
      value: "DEBUG",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.breadcrumb_level.DEBUG"],
    },
    {
      value: "INFO",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.breadcrumb_level.INFO"],
    },
    {
      value: "WARNING",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.breadcrumb_level.WARNING"],
    },
    {
      value: "ERROR",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.breadcrumb_level.ERROR"],
    },
    {
      value: "CRITICAL",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.breadcrumb_level.CRITICAL"],
    },
  ],
  "komari_sentry.event_level": [
    {
      value: "DEBUG",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.event_level.DEBUG"],
    },
    {
      value: "INFO",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.event_level.INFO"],
    },
    {
      value: "WARNING",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.event_level.WARNING"],
    },
    {
      value: "ERROR",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.event_level.ERROR"],
    },
    {
      value: "CRITICAL",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.event_level.CRITICAL"],
    },
  ],
  "komari_sentry.sentry_logs_level": [
    {
      value: "DEBUG",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.sentry_logs_level.DEBUG"],
    },
    {
      value: "INFO",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.sentry_logs_level.INFO"],
    },
    {
      value: "WARNING",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.sentry_logs_level.WARNING"],
    },
    {
      value: "ERROR",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.sentry_logs_level.ERROR"],
    },
    {
      value: "CRITICAL",
      label: SETTINGS_TEXT_COPY["option.komari_sentry.sentry_logs_level.CRITICAL"],
    },
  ],
};

function isSentryLevelFieldKey(key: string): key is SentryLevelFieldKey {
  return Object.prototype.hasOwnProperty.call(SENTRY_LOG_LEVEL_OPTIONS, key);
}

export type SentryLogsCardProps = {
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

/** Stateful C08 `sentry-logs` card with 3 independent log-level segmented controls. */
export function SentryLogsCard({
  card,
  detailsByResourceId,
  registerDraftController,
  patchField,
  onNotifySuccess,
}: SentryLogsCardProps) {
  const fields = useMemo(() => getFieldsForCard(card.id), [card.id]);
  const updateFieldMutation = useUpdateConfigField();
  const antdApp = AntdApp.useApp();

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

  const handleFieldChange = useCallback(
    (field: SettingsFieldSpec, nextValue: unknown) => {
      setDraftOverrides((prev) => ({
        ...prev,
        [field.key]: nextValue,
      }));
      setValidationErrors((prev) => {
        const next = { ...prev };
        const fieldError = validateFieldValue(field, nextValue);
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
    setSaveBanner(null);
  }, []);

  const handleSave = useCallback(async (): Promise<boolean> => {
    if (isSaving) {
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
    <SentryLogsCardView
      card={card}
      fields={fields}
      detailsByResourceId={detailsByResourceId}
      state={state}
      onFieldChange={handleFieldChange}
      onSave={handleSaveClick}
    />
  );
}

/** Pure presentational `sentry-logs` card view shared by runtime and SSR tests. */
export function SentryLogsCardView({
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
  readonly onFieldChange: (field: SettingsFieldSpec, nextValue: unknown) => void;
  readonly onSave: () => void;
}) {
  const isDirty = isGenericCardDirty(fields, state);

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
        {fields.map((field) => {
          const detail = field.resourceId
            ? detailsByResourceId[field.resourceId]
            : undefined;
          return (
            <SentryLogsFieldRow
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

function SentryLogsFieldRow({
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
  const feedback = renderSentryFieldFeedback(validationError, outcome);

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

  if (isSentryLevelFieldKey(field.key)) {
    const options = SENTRY_LOG_LEVEL_OPTIONS[field.key];
    const currentValue = typeof value === "string" ? value : "";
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
            name={controlId}
            value={currentValue}
            options={options}
            ariaLabelledBy={labelId}
            ariaDescribedBy={hasDescription ? helpId : undefined}
            disabled={disabled}
            onChange={(nextLevel) => onChange(nextLevel)}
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

function renderSentryFieldFeedback(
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
