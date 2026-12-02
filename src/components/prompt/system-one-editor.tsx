"use client";

import { type KeyboardEvent, useRef } from "react";

import {
  SYSTEM_ONE_QUESTIONS,
  type SystemOneOptionTone,
  type SystemOnePromptFieldKey,
  type SystemOnePromptValues,
  type SystemOneQuestionId,
  type SystemOneQuestionSpec,
} from "@/lib/prompt/catalog";
import type { PromptFooterStatusDisplay } from "@/lib/prompt/save-coordinator";
import {
  isSystemOneQuestionDirty,
  isSystemOneQuestionInvalid,
  validatePromptText,
} from "@/lib/prompt/validation";
import { PromptEditorField } from "@/components/prompt/prompt-editor-field";
import {
  PromptActionFooter,
  PromptStatusDot,
} from "@/components/prompt/prompt-status-controls";
import { SystemOnePreviewCard } from "@/components/prompt/system-one-preview-card";
import styles from "@/components/prompt/prompt.module.css";

export type SystemOneEditorProps = {
  readonly baselineValues: SystemOnePromptValues;
  readonly draftValues: SystemOnePromptValues;
  readonly activeQuestionId: SystemOneQuestionId;
  readonly isDirty: boolean;
  readonly isSaving: boolean;
  readonly isPullingLatest: boolean;
  readonly footerStatus: PromptFooterStatusDisplay;
  readonly onSelectQuestion: (questionId: SystemOneQuestionId) => void;
  readonly onFieldChange: (
    fieldKey: SystemOnePromptFieldKey,
    nextValue: string,
  ) => void;
  readonly onSave: () => void;
  readonly onCancel: () => void;
  readonly onPullLatest: () => void;
};

const TAB_ICON_CLASS: Record<SystemOneQuestionSpec["tone"], string> = {
  green: styles.questionTabIconGreen,
  gold: styles.questionTabIconGold,
  rose: "",
};

const ROUTE_DOT_CLASS: Record<SystemOneOptionTone, string> = {
  green: styles.routeDotGreen,
  gold: styles.routeDotGold,
  gray: styles.routeDotGray,
  rose: styles.routeDotRose,
};

function renderQuestionIcon(questionId: SystemOneQuestionId) {
  if (questionId === "reply_eligibility") {
    return (
      <svg viewBox="0 0 24 24">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    );
  }

  if (questionId === "retention_purpose") {
    return (
      <svg viewBox="0 0 24 24">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  );
}

function getSystemOneFieldId(fieldKey: SystemOnePromptFieldKey): string {
  return `prompt-system-one-${fieldKey}`;
}

/** Shared System One decision prompt editor with role anchor, 3 question tabs, and preview. */
export function SystemOneEditor({
  baselineValues,
  draftValues,
  activeQuestionId,
  isDirty,
  isSaving,
  isPullingLatest,
  footerStatus,
  onSelectQuestion,
  onFieldChange,
  onSave,
  onCancel,
  onPullLatest,
}: SystemOneEditorProps) {
  const tabRefs = useRef<
    Partial<Record<SystemOneQuestionId, HTMLButtonElement | null>>
  >({});

  const roleFieldId = getSystemOneFieldId("role_description");
  const roleValidation = validatePromptText(draftValues.role_description);
  const activeQuestion =
    SYSTEM_ONE_QUESTIONS.find((item) => item.id === activeQuestionId) ??
    SYSTEM_ONE_QUESTIONS[0];
  const hasAnyError =
    roleValidation.error !== null ||
    SYSTEM_ONE_QUESTIONS.some((question) =>
      isSystemOneQuestionInvalid(question.id, draftValues),
    );
  const isBusy = isSaving || isPullingLatest;

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = -1;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % SYSTEM_ONE_QUESTIONS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        (index - 1 + SYSTEM_ONE_QUESTIONS.length) %
        SYSTEM_ONE_QUESTIONS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = SYSTEM_ONE_QUESTIONS.length - 1;
    }

    if (nextIndex === -1) {
      return;
    }

    event.preventDefault();
    const nextQuestionId = SYSTEM_ONE_QUESTIONS[nextIndex].id;
    onSelectQuestion(nextQuestionId);
    tabRefs.current[nextQuestionId]?.focus();
  };

  const activeInstructionId = getSystemOneFieldId(
    activeQuestion.instructionKey,
  );
  const activeInstructionValidation = validatePromptText(
    draftValues[activeQuestion.instructionKey],
  );
  const activeTabId = `system-one-tab-${activeQuestion.id}`;
  const activePanelId = `system-one-panel-${activeQuestion.id}`;

  return (
    <>
      <article className={`${styles.card} ${styles.roleCard}`}>
        <div className={styles.cardHeader}>
          <div className={styles.cardIdentity}>
            <span className={styles.iconBadge} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </span>
            <div>
              <h3 className={styles.cardTitle}>
                <label className={styles.cardTitleLabel} htmlFor={roleFieldId}>
                  判定角色描述
                </label>
              </h3>
              <p className={`${styles.cardDesc} ${styles.cardDescTight}`}>
                定义 System One 模型在群聊里的身份、兴趣范围与安全边界，同时注入下方三项判定问题。
              </p>
            </div>
          </div>
        </div>
        <PromptEditorField
          id={roleFieldId}
          value={draftValues.role_description}
          rows={8}
          disabled={isBusy}
          validation={roleValidation}
          dataFieldKey="role_description"
          onChange={(nextValue) =>
            onFieldChange("role_description", nextValue)
          }
        />
      </article>

      <hr className={styles.sectionDivider} aria-hidden="true" />

      <article className={`${styles.card} ${styles.questionCard}`}>
        <div
          className={styles.questionTabs}
          role="tablist"
          aria-label="判定问题切换"
        >
          {SYSTEM_ONE_QUESTIONS.map((question, index) => {
            const isSelected = question.id === activeQuestion.id;
            const tabInvalid = isSystemOneQuestionInvalid(
              question.id,
              draftValues,
            );
            const tabDirty = isSystemOneQuestionDirty(
              question.id,
              baselineValues,
              draftValues,
            );
            const iconToneClass = TAB_ICON_CLASS[question.tone];

            return (
              <button
                key={question.id}
                ref={(element) => {
                  tabRefs.current[question.id] = element;
                }}
                type="button"
                id={`system-one-tab-${question.id}`}
                role="tab"
                tabIndex={isSelected ? 0 : -1}
                aria-selected={isSelected}
                aria-controls={`system-one-panel-${question.id}`}
                className={`${styles.questionTab}${isSelected ? ` ${styles.questionTabActive}` : ""}`}
                data-question-tab={question.id}
                onClick={() => onSelectQuestion(question.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <span
                  className={`${styles.questionTabIcon}${iconToneClass ? ` ${iconToneClass}` : ""}`}
                  aria-hidden="true"
                >
                  {renderQuestionIcon(question.id)}
                </span>
                <span>{question.title}</span>
                <PromptStatusDot isInvalid={tabInvalid} isDirty={tabDirty} />
              </button>
            );
          })}
        </div>

        <div
          id={activePanelId}
          className={styles.questionTabBody}
          role="tabpanel"
          aria-labelledby={activeTabId}
        >
          <div className={styles.subblock}>
            <div className={styles.subhead}>
              <label
                className={`${styles.subtitle} ${styles.subtitleLabel}`}
                htmlFor={activeInstructionId}
              >
                判定指令
              </label>
              <span className={styles.subdesc}>
                {activeQuestion.instructionDesc}
              </span>
            </div>
            <PromptEditorField
              id={activeInstructionId}
              value={draftValues[activeQuestion.instructionKey]}
              rows={3}
              disabled={isBusy}
              validation={activeInstructionValidation}
              dataFieldKey={activeQuestion.instructionKey}
              onChange={(nextValue) =>
                onFieldChange(activeQuestion.instructionKey, nextValue)
              }
            />
          </div>

          <div className={styles.subblock}>
            <div className={styles.subhead}>
              <span className={styles.subtitle}>
                {activeQuestion.criteriaTitle}
              </span>
            </div>
            <div className={styles.criteriaList}>
              {activeQuestion.options.map((option) => {
                const optionFieldId = getSystemOneFieldId(option.fieldKey);
                const optionValidation = validatePromptText(
                  draftValues[option.fieldKey],
                );
                return (
                  <div key={option.fieldKey} className={styles.criteriaItem}>
                    <div className={styles.criteriaHead}>
                      <label
                        className={styles.criteriaLabel}
                        htmlFor={optionFieldId}
                      >
                        <span
                          className={`${styles.routeDot} ${ROUTE_DOT_CLASS[option.dot]}`}
                          aria-hidden="true"
                        />
                        <span className={styles.routeName}>{option.label}</span>
                        <span className={`${styles.routeKey} ${styles.mono}`}>
                          {option.key}
                        </span>
                      </label>
                      <span className={styles.routeAction}>
                        {option.action}
                      </span>
                    </div>
                    <PromptEditorField
                      id={optionFieldId}
                      value={draftValues[option.fieldKey]}
                      rows={option.rows}
                      disabled={isBusy}
                      validation={optionValidation}
                      dataFieldKey={option.fieldKey}
                      onChange={(nextValue) =>
                        onFieldChange(option.fieldKey, nextValue)
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </article>

      <SystemOnePreviewCard />

      <PromptActionFooter
        className={styles.decisionFooter}
        canSave={isDirty && !hasAnyError}
        canCancel={isDirty}
        isSaving={isSaving}
        isPullingLatest={isPullingLatest}
        footerStatus={footerStatus}
        onSave={onSave}
        onCancel={onCancel}
        onPullLatest={onPullLatest}
      />
    </>
  );
}
