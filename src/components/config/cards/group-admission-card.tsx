"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";

import { observeCallback, observePromise } from "@/lib/async";
import {
  classifyGroupAdmissionSaveError,
  type GroupAdmissionFieldName,
  type GroupAdmissionMode,
  type GroupAdmissionPolicy,
  type GroupAdmissionPolicySnapshot,
  type GroupAdmissionStatus,
  parseGroupIdsDraft,
  type PutGroupAdmissionPolicyInput,
  useGroupAdmissionPolicy,
  useGroupAdmissionStatus,
  useUpdateGroupAdmissionPolicy,
} from "@/lib/hooks/use-group-admission";
import {
  SETTINGS_FIELD_COPY,
  SETTINGS_TEXT_COPY,
  splitCopyLines,
} from "@/lib/settings/copy";
import {
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/config/controls/segmented-control";
import {
  StringListControl,
  type StringListItem,
  toStringListItems,
} from "@/components/config/controls/string-list-control";
import styles from "@/components/config/settings.module.css";

export type GroupAdmissionDraftOverride = {
  readonly baseRevision: number;
  readonly basePolicy: GroupAdmissionPolicy;
  readonly mode: GroupAdmissionMode;
  readonly items: readonly StringListItem[];
};

export type GroupAdmissionFeedback =
  | { readonly kind: "idle" }
  | { readonly kind: "saving" }
  | {
      readonly kind: "saved";
      readonly title: string;
      readonly message: string;
    }
  | {
      readonly kind: "validation_error";
      readonly rowErrors: Readonly<Record<string, string>>;
      readonly message: string;
    }
  | { readonly kind: "revision_conflict"; readonly message: string }
  | {
      readonly kind: "snapshot_publish_failed";
      readonly persisted: true;
      readonly message: string;
    }
  | { readonly kind: "session_expired"; readonly message: string }
  | {
      readonly kind: "unknown";
      readonly title: string;
      readonly message: string;
    }
  | { readonly kind: "failed"; readonly message: string };

export type ResolvedGroupAdmissionDraft = {
  readonly baseline: GroupAdmissionPolicy;
  readonly revision: number;
  readonly mode: GroupAdmissionMode;
  readonly items: readonly StringListItem[];
  readonly isDirty: boolean;
};

const MODE_OPTIONS: readonly SegmentedOption<GroupAdmissionMode>[] = [
  {
    value: "blacklist",
    label: SETTINGS_TEXT_COPY["option.group-admission.policy.mode.blacklist"],
  },
  {
    value: "whitelist",
    label: SETTINGS_TEXT_COPY["option.group-admission.policy.mode.whitelist"],
  },
];

function numberArraysEqual(
  left: readonly number[],
  right: readonly number[],
): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

/** Determine whether the local draft differs from its baseline policy. */
export function isPolicyDraftDirty(
  baseline: GroupAdmissionPolicy,
  mode: GroupAdmissionMode,
  items: readonly StringListItem[],
): boolean {
  if (mode !== baseline.mode) {
    return true;
  }

  const parsed = parseGroupIdsDraft(items.map((item) => item.value));
  if (!parsed.ok) {
    return true;
  }

  return !numberArraysEqual(parsed.groupIds, baseline.group_ids);
}

/**
 * Resolve the effective draft displayed by the card while isolating dirty user
 * edits from background query refetches.
 */
export function resolveEffectiveGroupAdmissionDraft(
  snapshot: GroupAdmissionPolicySnapshot,
  draftOverride: GroupAdmissionDraftOverride | null,
  cleanItems?: readonly StringListItem[],
): ResolvedGroupAdmissionDraft {
  if (draftOverride !== null) {
    return {
      baseline: draftOverride.basePolicy,
      revision: draftOverride.baseRevision,
      mode: draftOverride.mode,
      items: draftOverride.items,
      isDirty: isPolicyDraftDirty(
        draftOverride.basePolicy,
        draftOverride.mode,
        draftOverride.items,
      ),
    };
  }

  return {
    baseline: snapshot.policy,
    revision: snapshot.revision,
    mode: snapshot.policy.mode,
    items: cleanItems ?? toStringListItems(snapshot.policy.group_ids),
    isDirty: false,
  };
}

/** Validate draft inputs and submit full-object PUT while handling every outcome. */
export async function executeGroupAdmissionSave({
  snapshot,
  draftOverride,
  setDraftOverride,
  setFeedback,
  mutateAsync,
}: {
  snapshot: GroupAdmissionPolicySnapshot;
  draftOverride: GroupAdmissionDraftOverride | null;
  setDraftOverride: (next: GroupAdmissionDraftOverride | null) => void;
  setFeedback: (next: GroupAdmissionFeedback) => void;
  mutateAsync: (
    input: PutGroupAdmissionPolicyInput,
  ) => Promise<GroupAdmissionPolicySnapshot>;
}): Promise<boolean> {
  const effective = resolveEffectiveGroupAdmissionDraft(snapshot, draftOverride);
  const parsed = parseGroupIdsDraft(effective.items.map((item) => item.value));

  if (!parsed.ok) {
    const rowErrors: Record<string, string> = {};
    effective.items.forEach((item, index) => {
      const errorMessage = parsed.errors[index];
      if (errorMessage) {
        rowErrors[item.id] = errorMessage;
      }
    });

    setFeedback({
      kind: "validation_error",
      rowErrors,
      message: "存在无效群号，请修正后再保存。",
    });
    return false;
  }

  const changedFields: GroupAdmissionFieldName[] = [];
  if (effective.mode !== effective.baseline.mode) {
    changedFields.push("mode");
  }
  if (!numberArraysEqual(parsed.groupIds, effective.baseline.group_ids)) {
    changedFields.push("group_ids");
  }

  setFeedback({ kind: "saving" });

  try {
    await mutateAsync({
      mode: effective.mode,
      group_ids: parsed.groupIds,
      revision: effective.revision,
      changedFields,
    });
    setDraftOverride(null);
    setFeedback({
      kind: "saved",
      title: SETTINGS_TEXT_COPY.G17,
      message: SETTINGS_TEXT_COPY.G18,
    });
    return true;
  } catch (error) {
    const outcome = classifyGroupAdmissionSaveError(error);

    if (outcome.kind === "revision_conflict") {
      setDraftOverride({
        baseRevision: effective.revision,
        basePolicy: effective.baseline,
        mode: effective.mode,
        items: effective.items,
      });
      setFeedback({
        kind: "revision_conflict",
        message: outcome.message,
      });
      return false;
    }

    if (outcome.kind === "snapshot_publish_failed") {
      if (outcome.configuredRevision !== null) {
        setDraftOverride({
          baseRevision: outcome.configuredRevision,
          basePolicy: {
            mode: effective.mode,
            group_ids: parsed.groupIds,
          },
          mode: effective.mode,
          items: effective.items,
        });
      } else {
        setDraftOverride({
          baseRevision: effective.revision,
          basePolicy: effective.baseline,
          mode: effective.mode,
          items: effective.items,
        });
      }
      setFeedback({
        kind: "snapshot_publish_failed",
        persisted: true,
        message: outcome.message,
      });
      return false;
    }

    if (outcome.kind === "session_expired") {
      setFeedback({
        kind: "session_expired",
        message: outcome.message,
      });
      return false;
    }

    if (outcome.kind === "unknown") {
      setFeedback({
        kind: "unknown",
        title: outcome.title,
        message: outcome.message,
      });
      return false;
    }

    setFeedback({
      kind: "failed",
      message: outcome.message,
    });
    return false;
  }
}

export function GroupAdmissionCard({
  card,
  registerDraftController,
}: Partial<CardRendererProps>) {
  const cardId = card?.id ?? "group-admission";
  const cardTitle =
    SETTINGS_TEXT_COPY[card?.titleKey ?? "card.group-admission.title"];
  const cardDescription =
    SETTINGS_TEXT_COPY[
      card?.descriptionKey ?? "card.group-admission.description"
    ];

  const policyQuery = useGroupAdmissionPolicy();
  const statusQuery = useGroupAdmissionStatus();
  const updateMutation = useUpdateGroupAdmissionPolicy();

  const [draftOverride, setDraftOverride] =
    useState<GroupAdmissionDraftOverride | null>(null);
  const [feedback, setFeedback] = useState<GroupAdmissionFeedback>({
    kind: "idle",
  });

  const snapshot = policyQuery.data;
  const cleanItems = useMemo(
    () => toStringListItems(snapshot?.policy.group_ids ?? []),
    [snapshot],
  );

  const effectiveDraft = useMemo(() => {
    if (!snapshot) {
      return null;
    }
    return resolveEffectiveGroupAdmissionDraft(
      snapshot,
      draftOverride,
      cleanItems,
    );
  }, [cleanItems, draftOverride, snapshot]);

  const isDirty = effectiveDraft?.isDirty ?? false;

  const handleSave = useCallback(async (): Promise<boolean> => {
    if (!snapshot) {
      return false;
    }

    if (!isDirty) {
      return true;
    }

    return executeGroupAdmissionSave({
      snapshot,
      draftOverride,
      setDraftOverride,
      setFeedback,
      mutateAsync: updateMutation.mutateAsync,
    });
  }, [draftOverride, isDirty, snapshot, updateMutation.mutateAsync]);

  const handleDiscard = useCallback(() => {
    setDraftOverride(null);
    setFeedback({ kind: "idle" });
  }, []);

  const handleReload = useCallback(() => {
    setDraftOverride(null);
    setFeedback({ kind: "idle" });
    observePromise(policyQuery.refetch());
    observePromise(statusQuery.refetch());
  }, [policyQuery, statusQuery]);

  useEffect(() => {
    if (!registerDraftController) {
      return undefined;
    }

    return registerDraftController({
      cardId,
      isDirty,
      save: handleSave,
      discard: handleDiscard,
    });
  }, [cardId, handleDiscard, handleSave, isDirty, registerDraftController]);

  if (policyQuery.isPending && !snapshot) {
    return (
      <article
        className={styles.card}
        data-card-id={cardId}
        data-card-availability="loading"
      >
        <div className={styles.cardHead}>
          <h3 className={styles.cardTitle}>{cardTitle}</h3>
        </div>
        <p className={styles.cardDescription}>
          <CopyText text={cardDescription} />
        </p>
        <p className={styles.statusText} role="status">
          {SETTINGS_TEXT_COPY["settings.loading"]}
        </p>
      </article>
    );
  }

  if (policyQuery.isError && !snapshot) {
    return (
      <article
        className={styles.card}
        data-card-id={cardId}
        data-card-availability="error"
      >
        <div className={styles.cardHead}>
          <h3 className={styles.cardTitle}>{cardTitle}</h3>
        </div>
        <p className={styles.cardDescription}>
          <CopyText text={cardDescription} />
        </p>
        <div className={styles.cardFooter}>
          <span className={styles.statusError} role="alert">
            {SETTINGS_TEXT_COPY["settings.load-failed"]}
          </span>
          <button
            type="button"
            className={styles.reloadBtn}
            onClick={handleReload}
          >
            {SETTINGS_TEXT_COPY["settings.reload"]}
          </button>
        </div>
      </article>
    );
  }

  if (!snapshot || !effectiveDraft) {
    return null;
  }

  const modeCopy = SETTINGS_FIELD_COPY["group-admission.policy.mode"];
  const groupIdsCopy = SETTINGS_FIELD_COPY["group-admission.policy.group_ids"];
  const hasAnyGroupId = effectiveDraft.items.some(
    (item) => item.value.trim().length > 0,
  );
  const rowErrors =
    feedback.kind === "validation_error" ? feedback.rowErrors : undefined;

  const updateDraftMode = (nextMode: GroupAdmissionMode) => {
    setDraftOverride({
      baseRevision: effectiveDraft.revision,
      basePolicy: effectiveDraft.baseline,
      mode: nextMode,
      items: effectiveDraft.items,
    });
    if (feedback.kind !== "idle") {
      setFeedback({ kind: "idle" });
    }
  };

  const updateDraftItems = (nextItems: readonly StringListItem[]) => {
    setDraftOverride({
      baseRevision: effectiveDraft.revision,
      basePolicy: effectiveDraft.baseline,
      mode: effectiveDraft.mode,
      items: nextItems,
    });
    if (feedback.kind !== "idle") {
      setFeedback({ kind: "idle" });
    }
  };

  return (
    <article
      className={styles.card}
      data-card-id={cardId}
      data-card-availability="available"
    >
      <div className={styles.cardHead}>
        <h3 className={styles.cardTitle}>{cardTitle}</h3>
        {isDirty ? (
          <span className={styles.statusText}>{SETTINGS_TEXT_COPY.G04}</span>
        ) : null}
      </div>
      <p className={styles.cardDescription}>
        <CopyText text={cardDescription} />
      </p>

      <RuntimeStatusRow
        persistedRevision={effectiveDraft.revision}
        statusData={statusQuery.data}
        isError={statusQuery.isError}
      />

      {!hasAnyGroupId ? (
        <p
          className={styles.cardNotice}
          role="note"
          data-copy-id="group-admission.empty-list"
        >
          {SETTINGS_TEXT_COPY["group-admission.empty-list"]}
        </p>
      ) : null}

      <div className={styles.fields}>
        <div
          className={`${styles.field} ${styles.fieldWide}`}
          data-field-key="group-admission.policy.mode"
          data-field-kind="select"
          data-field-source="dedicated"
        >
          <div className={styles.fieldText}>
            <span className={styles.fieldLabel} id="group-admission-mode-label">
              {modeCopy.label}
            </span>
            <p
              className={styles.fieldHelp}
              id="group-admission-mode-help"
              data-copy-id="group-admission.policy.mode"
            >
              <CopyText text={modeCopy.description} />
            </p>
          </div>
          <div className={styles.control}>
            <SegmentedControl
              name="group-admission-policy-mode"
              value={effectiveDraft.mode}
              options={MODE_OPTIONS}
              ariaLabelledBy="group-admission-mode-label"
              ariaDescribedBy="group-admission-mode-help"
              disabled={updateMutation.isPending}
              onChange={updateDraftMode}
            />
          </div>
        </div>

        <div
          className={`${styles.field} ${styles.fieldWide}`}
          data-field-key="group-admission.policy.group_ids"
          data-field-kind="list"
          data-field-source="dedicated"
        >
          <div className={styles.fieldText}>
            <span
              className={styles.fieldLabel}
              id="group-admission-group-ids-label"
            >
              {groupIdsCopy.label}
            </span>
            <p
              className={styles.fieldHelp}
              id="group-admission-group-ids-help"
              data-copy-id="group-admission.policy.group_ids"
            >
              <CopyText text={groupIdsCopy.description} />
            </p>
          </div>
          <StringListControl
            fieldLabel={groupIdsCopy.label}
            items={effectiveDraft.items}
            ariaLabelledBy="group-admission-group-ids-label"
            ariaDescribedBy="group-admission-group-ids-help"
            inputMode="numeric"
            placeholder="例如：123456789"
            disabled={updateMutation.isPending}
            rowErrors={rowErrors}
            onChange={updateDraftItems}
          />
        </div>
      </div>

      <footer className={styles.cardFooter}>
        <button
          type="button"
          className={styles.saveBtn}
          data-save-card-id={cardId}
          disabled={updateMutation.isPending || !isDirty}
          onClick={observeCallback(handleSave)}
        >
          {SETTINGS_TEXT_COPY["settings.save"]}
        </button>
        {feedback.kind === "revision_conflict" ? (
          <button
            type="button"
            className={styles.reloadBtn}
            onClick={handleReload}
          >
            {SETTINGS_TEXT_COPY["settings.reload"]}
          </button>
        ) : null}
        <FeedbackMessage feedback={feedback} />
      </footer>
    </article>
  );
}

function RuntimeStatusRow({
  persistedRevision,
  statusData,
  isError,
}: {
  persistedRevision: number;
  statusData: GroupAdmissionStatus | undefined;
  isError: boolean;
}) {
  if (isError || !statusData) {
    return (
      <div className={styles.metaRow} data-group-admission-status="unknown">
        <span>
          {SETTINGS_TEXT_COPY["config.saved-value"]} v{persistedRevision}
        </span>
        <span>{SETTINGS_TEXT_COPY["config.unknown-apply"]}</span>
      </div>
    );
  }

  const configuredRevision = statusData.configured_revision ?? persistedRevision;
  const hasKnownEffectiveRevision =
    statusData.effective_revision !== null &&
    statusData.effective_revision !== undefined;
  const effectiveLabel = hasKnownEffectiveRevision
    ? `v${statusData.effective_revision}`
    : SETTINGS_TEXT_COPY["config.unknown-apply"];

  const isEffective =
    statusData.status === "ready" &&
    hasKnownEffectiveRevision &&
    statusData.effective_revision === configuredRevision;

  const statusText = !hasKnownEffectiveRevision
    ? SETTINGS_TEXT_COPY["config.unknown-apply"]
    : isEffective
      ? `当前运行状态：${SETTINGS_TEXT_COPY["config.apply-immediate"]}（${statusData.status}）`
      : `${SETTINGS_TEXT_COPY["config.pending-apply"]}（${statusData.status}${
          statusData.problem_code ? `: ${statusData.problem_code}` : ""
        }）`;

  return (
    <div
      className={styles.metaRow}
      data-group-admission-status={statusData.status}
    >
      <span>
        {SETTINGS_TEXT_COPY["config.saved-value"]} v{configuredRevision}
      </span>
      <span>
        {SETTINGS_TEXT_COPY["config.effective-value"]} {effectiveLabel}
      </span>
      <span className={isEffective ? undefined : styles.statusError}>
        {statusText}
      </span>
    </div>
  );
}

function FeedbackMessage({
  feedback,
}: {
  feedback: GroupAdmissionFeedback;
}) {
  if (feedback.kind === "idle") {
    return null;
  }

  if (feedback.kind === "saving") {
    return (
      <span className={styles.statusText} role="status">
        {SETTINGS_TEXT_COPY["save.pending"]}
      </span>
    );
  }

  if (feedback.kind === "saved") {
    return (
      <span className={styles.statusText} role="status">
        {feedback.title} · {feedback.message}
      </span>
    );
  }

  if (feedback.kind === "unknown") {
    return (
      <span className={styles.statusError} role="alert">
        {feedback.title}：
        <CopyText text={feedback.message} />
      </span>
    );
  }

  return (
    <span className={styles.statusError} role="alert">
      <CopyText text={feedback.message} />
    </span>
  );
}

function CopyText({ text }: { text: string }) {
  const lines = splitCopyLines(text);
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={`${index}-${line}`}>
          {index > 0 ? <br /> : null}
          {line}
        </Fragment>
      ))}
    </>
  );
}

export function registerGroupAdmissionCard(): void {
  registerSettingsCard("group-admission", (props) => (
    <GroupAdmissionCard {...props} />
  ));
}
