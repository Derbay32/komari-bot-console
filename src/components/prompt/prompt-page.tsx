"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { App as AntdApp } from "antd";

import { observeCallback, observePromise } from "@/lib/async";
import {
  useDshPrompt,
  useSystemOnePrompt,
  useUpdateDshPrompt,
  useUpdateSystemOnePrompt,
} from "@/lib/hooks/use-prompts";
import { getRequestErrorMessage } from "@/lib/http/error";
import {
  type DshPromptKind,
  extractSystemOneValues,
  PROMPT_CATEGORIES,
  type PromptCategoryId,
  type SystemOnePromptFieldKey,
  type SystemOnePromptValues,
  type SystemOneQuestionId,
} from "@/lib/prompt/catalog";
import {
  evaluatePromptCategorySwitch,
  executeDshPromptSave,
  executePromptCategorySwitchSave,
  executeSystemOnePromptSave,
  type PromptFooterFeedback,
  type PromptFooterStatusDisplay,
  resolvePromptFooterStatus,
} from "@/lib/prompt/save-coordinator";
import {
  getFirstSystemOneErrorLocation,
  isSystemOneDirty,
  type PromptTextValidationResult,
  validatePromptText,
} from "@/lib/prompt/validation";
import { CategorySwitchModal } from "@/components/config/category-switch-modal";
import { PromptEditorField } from "@/components/prompt/prompt-editor-field";
import {
  PromptActionFooter,
  PromptStatusDot,
} from "@/components/prompt/prompt-status-controls";
import { SystemOneEditor } from "@/components/prompt/system-one-editor";
import styles from "@/components/prompt/prompt.module.css";

export type DshCategoryViewState = {
  readonly isPending: boolean;
  readonly errorMessage: string | null;
  readonly baselineLoaded: boolean;
  readonly draftValue: string;
  readonly isDirty: boolean;
  readonly validation: PromptTextValidationResult;
  readonly footerStatus: PromptFooterStatusDisplay;
  readonly isSaving: boolean;
  readonly isPullingLatest: boolean;
};

export type DecisionCategoryViewState = {
  readonly isPending: boolean;
  readonly errorMessage: string | null;
  readonly baselineLoaded: boolean;
  readonly baselineValues: SystemOnePromptValues;
  readonly draftValues: SystemOnePromptValues;
  readonly isDirty: boolean;
  readonly footerStatus: PromptFooterStatusDisplay;
  readonly isSaving: boolean;
  readonly isPullingLatest: boolean;
};

export type PromptCategoryStates = {
  readonly chat: DshCategoryViewState;
  readonly summary: DshCategoryViewState;
  readonly decision: DecisionCategoryViewState;
};

export type PromptPageViewProps = {
  readonly activeCategoryId: PromptCategoryId;
  readonly activeQuestionId: SystemOneQuestionId;
  readonly categoryStates: PromptCategoryStates;
  readonly pendingCategoryId: PromptCategoryId | null;
  readonly isSwitchSaving: boolean;
  readonly onSelectCategory: (categoryId: PromptCategoryId) => void;
  readonly onSelectQuestion: (questionId: SystemOneQuestionId) => void;
  readonly onDshDraftChange: (kind: DshPromptKind, nextValue: string) => void;
  readonly onSystemOneFieldChange: (
    fieldKey: SystemOnePromptFieldKey,
    nextValue: string,
  ) => void;
  readonly onSave: () => void;
  readonly onCancel: () => void;
  readonly onPullLatest: () => void;
  readonly onReloadCategory: () => void;
  readonly onCancelSwitch: () => void;
  readonly onDiscardAndSwitch: () => void;
  readonly onSaveAndSwitch: () => Promise<void>;
};

const EMPTY_SYSTEM_ONE_VALUES = extractSystemOneValues();

function getCategoryInvalidFlag(
  categoryId: PromptCategoryId,
  categoryStates: PromptCategoryStates,
): boolean {
  if (categoryId === "decision") {
    const decision = categoryStates.decision;
    return (
      decision.baselineLoaded &&
      getFirstSystemOneErrorLocation(decision.draftValues) !== null
    );
  }

  const dsh = categoryStates[categoryId];
  return dsh.baselineLoaded && dsh.validation.error !== null;
}

/** Pure presentational view for prompt management, shared with SSR tests. */
export function PromptPageView({
  activeCategoryId,
  activeQuestionId,
  categoryStates,
  pendingCategoryId,
  isSwitchSaving,
  onSelectCategory,
  onSelectQuestion,
  onDshDraftChange,
  onSystemOneFieldChange,
  onSave,
  onCancel,
  onPullLatest,
  onReloadCategory,
  onCancelSwitch,
  onDiscardAndSwitch,
  onSaveAndSwitch,
}: PromptPageViewProps) {
  const activeCategory =
    PROMPT_CATEGORIES.find((category) => category.id === activeCategoryId) ??
    PROMPT_CATEGORIES[0];
  const activeState = categoryStates[activeCategory.id];
  const singleFieldId = `prompt-dsh-${activeCategory.id}`;
  const singleTitleId = `prompt-category-title-${activeCategory.id}`;
  const showSingleEditorTitleLabel =
    activeCategory.id !== "decision" &&
    activeState.baselineLoaded &&
    !activeState.errorMessage;

  return (
    <div className={styles.promptPage} data-prompt-page>
      <header className={styles.pageHead}>
        <h1 className={styles.pageTitle}>提示词管理</h1>
      </header>

      <div className={styles.mobileCategoriesWrap}>
        <select
          className={styles.mobileCategories}
          aria-label="提示词分类"
          value={activeCategory.id}
          onChange={(event) =>
            onSelectCategory(event.target.value as PromptCategoryId)
          }
        >
          {PROMPT_CATEGORIES.map((category) => {
            const dirty = categoryStates[category.id].isDirty;
            return (
              <option key={category.id} value={category.id}>
                {category.title}
                {dirty ? " · 已修改" : ""}
              </option>
            );
          })}
        </select>
      </div>

      <div className={styles.layout}>
        <nav className={styles.categories} aria-label="提示词分类">
          <div className={styles.navCaption}>分类</div>
          {PROMPT_CATEGORIES.map((category) => {
            const isActive = category.id === activeCategory.id;
            const dirty = categoryStates[category.id].isDirty;
            const invalid = getCategoryInvalidFlag(category.id, categoryStates);

            return (
              <button
                key={category.id}
                type="button"
                className={`${styles.categoryBtn}${isActive ? ` ${styles.categoryBtnActive}` : ""}`}
                data-category-id={category.id}
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectCategory(category.id)}
              >
                <span>{category.title}</span>
                <PromptStatusDot isInvalid={invalid} isDirty={dirty} />
              </button>
            );
          })}
        </nav>

        <section
          className={styles.content}
          data-prompt-category={activeCategory.id}
        >
          <div className={styles.categoryHead}>
            <div>
              <h2 className={styles.categoryTitle} id={singleTitleId}>
                {showSingleEditorTitleLabel ? (
                  <label className={styles.titleLabel} htmlFor={singleFieldId}>
                    {activeCategory.title}
                  </label>
                ) : (
                  activeCategory.title
                )}
              </h2>
              <p className={styles.categoryDesc}>
                {activeCategory.description}
              </p>
            </div>
          </div>

          {activeState.errorMessage ? (
            <div className={styles.errorBox} role="alert">
              <span className={styles.statusError}>
                {activeState.errorMessage}
              </span>
              <button
                type="button"
                className={styles.reloadBtn}
                onClick={onReloadCategory}
              >
                重新加载
              </button>
            </div>
          ) : activeState.isPending ? (
            <div className={styles.loadingBox} role="status">
              <span className={styles.statusText}>正在加载提示词内容...</span>
            </div>
          ) : activeCategory.id === "decision" ? (
            <SystemOneEditor
              baselineValues={categoryStates.decision.baselineValues}
              draftValues={categoryStates.decision.draftValues}
              activeQuestionId={activeQuestionId}
              isDirty={categoryStates.decision.isDirty}
              isSaving={categoryStates.decision.isSaving}
              isPullingLatest={categoryStates.decision.isPullingLatest}
              footerStatus={categoryStates.decision.footerStatus}
              onSelectQuestion={onSelectQuestion}
              onFieldChange={onSystemOneFieldChange}
              onSave={onSave}
              onCancel={onCancel}
              onPullLatest={onPullLatest}
            />
          ) : (() => {
            const activeDshKind = activeCategory.id;
            return (
              <DshPromptCard
                kind={activeDshKind}
                fieldId={singleFieldId}
                titleId={singleTitleId}
                state={categoryStates[activeDshKind]}
                onDraftChange={(nextValue) =>
                  onDshDraftChange(activeDshKind, nextValue)
                }
                onSave={onSave}
                onCancel={onCancel}
                onPullLatest={onPullLatest}
              />
            );
          })()}
        </section>
      </div>

      <CategorySwitchModal
        open={pendingCategoryId !== null}
        isSaving={isSwitchSaving}
        title="切换提示词分类"
        onCancel={onCancelSwitch}
        onDiscardAndSwitch={onDiscardAndSwitch}
        onSaveAndSwitch={onSaveAndSwitch}
      />
    </div>
  );
}

function DshPromptCard({
  kind,
  fieldId,
  titleId,
  state,
  onDraftChange,
  onSave,
  onCancel,
  onPullLatest,
}: {
  readonly kind: DshPromptKind;
  readonly fieldId: string;
  readonly titleId: string;
  readonly state: DshCategoryViewState;
  readonly onDraftChange: (nextValue: string) => void;
  readonly onSave: () => void;
  readonly onCancel: () => void;
  readonly onPullLatest: () => void;
}) {
  const isBusy = state.isSaving || state.isPullingLatest;
  const hasError = state.validation.error !== null;

  return (
    <article className={styles.card}>
      <PromptEditorField
        id={fieldId}
        value={state.draftValue}
        rows={18}
        ariaLabelledBy={titleId}
        disabled={isBusy}
        validation={state.validation}
        dataFieldKey={kind}
        onChange={onDraftChange}
      />
      <PromptActionFooter
        className={styles.cardFooter}
        canSave={state.isDirty && !hasError}
        canCancel={state.isDirty}
        isSaving={state.isSaving}
        isPullingLatest={state.isPullingLatest}
        footerStatus={state.footerStatus}
        onSave={onSave}
        onCancel={onCancel}
        onPullLatest={onPullLatest}
      />
    </article>
  );
}

/** Stateful prompt management container wired to v2 prompt queries & mutations. */
export function PromptPage() {
  const antdApp = AntdApp.useApp();

  const [activeCategoryId, setActiveCategoryId] =
    useState<PromptCategoryId>("chat");
  const [activeQuestionId, setActiveQuestionId] =
    useState<SystemOneQuestionId>("reply_eligibility");
  const [pendingCategoryId, setPendingCategoryId] =
    useState<PromptCategoryId | null>(null);
  const [isSwitchSaving, setIsSwitchSaving] = useState(false);

  const [dshDraftOverrides, setDshDraftOverrides] = useState<
    Partial<Record<DshPromptKind, string>>
  >({});
  const [systemOneDraftOverride, setSystemOneDraftOverride] =
    useState<SystemOnePromptValues | null>(null);
  const [saveFeedbackByCategory, setSaveFeedbackByCategory] = useState<
    Partial<Record<PromptCategoryId, PromptFooterFeedback | null>>
  >({});
  const [pullingByCategory, setPullingByCategory] = useState<
    Partial<Record<PromptCategoryId, boolean>>
  >({});
  const [savingCategoryId, setSavingCategoryId] =
    useState<PromptCategoryId | null>(null);

  const chatQuery = useDshPrompt("chat", activeCategoryId === "chat");
  const summaryQuery = useDshPrompt("summary", activeCategoryId === "summary");
  const decisionQuery = useSystemOnePrompt(activeCategoryId === "decision");

  const updateDshMutation = useUpdateDshPrompt();
  const updateSystemOneMutation = useUpdateSystemOnePrompt();

  const categoryStates = useMemo<PromptCategoryStates>(() => {
    const buildDshState = (
      kind: DshPromptKind,
      query: typeof chatQuery,
    ): DshCategoryViewState => {
      const baselineLoaded = Boolean(query.data);
      const baselineValue = query.data?.value ?? "";
      const draftValue =
        dshDraftOverrides[kind] !== undefined
          ? dshDraftOverrides[kind]
          : baselineValue;
      const isDirty = baselineLoaded && draftValue !== baselineValue;
      const validation = validatePromptText(draftValue);
      const footerStatus = resolvePromptFooterStatus({
        validationError: baselineLoaded ? validation.error : null,
        saveFeedback: saveFeedbackByCategory[kind] ?? null,
        isDirty,
      });

      return {
        isPending: query.isPending && !query.data,
        errorMessage:
          query.isError && !query.data
            ? getRequestErrorMessage(query.error, "提示词加载失败，请稍后重试。")
            : null,
        baselineLoaded,
        draftValue,
        isDirty,
        validation,
        footerStatus,
        isSaving: savingCategoryId === kind,
        isPullingLatest: Boolean(pullingByCategory[kind]),
      };
    };

    const decisionBaselineLoaded = Boolean(decisionQuery.data);
    const baselineValues = decisionQuery.data
      ? extractSystemOneValues(decisionQuery.data.values)
      : EMPTY_SYSTEM_ONE_VALUES;
    const draftValues = systemOneDraftOverride ?? baselineValues;
    const decisionDirty =
      decisionBaselineLoaded && isSystemOneDirty(baselineValues, draftValues);
    const firstErrorLocation = decisionBaselineLoaded
      ? getFirstSystemOneErrorLocation(draftValues)
      : null;
    const decisionFooterStatus = resolvePromptFooterStatus({
      validationError: firstErrorLocation
        ? `「${firstErrorLocation}」存在未完成内容，请检查后再保存`
        : null,
      saveFeedback: saveFeedbackByCategory.decision ?? null,
      isDirty: decisionDirty,
    });

    return {
      chat: buildDshState("chat", chatQuery),
      summary: buildDshState("summary", summaryQuery),
      decision: {
        isPending: decisionQuery.isPending && !decisionQuery.data,
        errorMessage:
          decisionQuery.isError && !decisionQuery.data
            ? getRequestErrorMessage(
                decisionQuery.error,
                "System One 判定提示词加载失败，请稍后重试。",
              )
            : null,
        baselineLoaded: decisionBaselineLoaded,
        baselineValues,
        draftValues,
        isDirty: decisionDirty,
        footerStatus: decisionFooterStatus,
        isSaving: savingCategoryId === "decision",
        isPullingLatest: Boolean(pullingByCategory.decision),
      },
    };
  }, [
    chatQuery,
    decisionQuery,
    dshDraftOverrides,
    pullingByCategory,
    saveFeedbackByCategory,
    savingCategoryId,
    summaryQuery,
    systemOneDraftOverride,
  ]);

  const activeCategoryState = categoryStates[activeCategoryId];
  const hasAnyDirty =
    categoryStates.chat.isDirty ||
    categoryStates.summary.isDirty ||
    categoryStates.decision.isDirty;

  const isCurrentValid =
    activeCategoryId === "decision"
      ? getFirstSystemOneErrorLocation(categoryStates.decision.draftValues) ===
        null
      : categoryStates[activeCategoryId].validation.error === null;

  const isCurrentBusy =
    activeCategoryState.isSaving || activeCategoryState.isPullingLatest;

  const clearDraftForCategory = useCallback((categoryId: PromptCategoryId) => {
    if (categoryId === "decision") {
      setSystemOneDraftOverride(null);
      return;
    }

    setDshDraftOverrides((prev) => {
      if (prev[categoryId] === undefined) {
        return prev;
      }
      const next = { ...prev };
      delete next[categoryId];
      return next;
    });
  }, []);

  const handleDshDraftChange = useCallback(
    (kind: DshPromptKind, nextValue: string) => {
      setDshDraftOverrides((prev) => ({ ...prev, [kind]: nextValue }));
      setSaveFeedbackByCategory((prev) => {
        const current = prev[kind];
        if (!current || current.kind === "error") {
          return prev;
        }
        return { ...prev, [kind]: null };
      });
    },
    [],
  );

  const handleSystemOneFieldChange = useCallback(
    (fieldKey: SystemOnePromptFieldKey, nextValue: string) => {
      const baseline = categoryStates.decision.baselineValues;
      setSystemOneDraftOverride((prev) => ({
        ...(prev ?? baseline),
        [fieldKey]: nextValue,
      }));
      setSaveFeedbackByCategory((prev) => {
        const current = prev.decision;
        if (!current || current.kind === "error") {
          return prev;
        }
        return { ...prev, decision: null };
      });
    },
    [categoryStates.decision.baselineValues],
  );

  const handleSave = useCallback(async (): Promise<boolean> => {
    if (isCurrentBusy || !activeCategoryState.baselineLoaded) {
      return false;
    }

    if (activeCategoryId === "decision") {
      const baselineDetail = decisionQuery.data;
      if (!baselineDetail) {
        return false;
      }
      const baselineValues = extractSystemOneValues(baselineDetail.values);
      const submittedDraft = { ...categoryStates.decision.draftValues };

      setSavingCategoryId("decision");
      try {
        const result = await executeSystemOnePromptSave({
          baselineValues,
          baselineRevision: baselineDetail.revision,
          draftValues: submittedDraft,
          putPrompt: (input) => updateSystemOneMutation.mutateAsync(input),
        });

        setSaveFeedbackByCategory((prev) => ({
          ...prev,
          decision: result.footerFeedback,
        }));

        if (result.ok && result.overallStatus === "saved") {
          setSystemOneDraftOverride((prev) =>
            prev && !isSystemOneDirty(submittedDraft, prev) ? null : prev,
          );
          if (result.toastMessage) {
            antdApp.notification.success({
              title: result.toastMessage,
              placement: "bottomRight",
              duration: 3,
            });
          }
        }

        return result.ok;
      } finally {
        setSavingCategoryId((prev) => (prev === "decision" ? null : prev));
      }
    }

    const dshQuery = activeCategoryId === "chat" ? chatQuery : summaryQuery;
    const baselinePrompt = dshQuery.data;
    if (!baselinePrompt) {
      return false;
    }

    const submittedDraft = categoryStates[activeCategoryId].draftValue;
    setSavingCategoryId(activeCategoryId);
    try {
      const result = await executeDshPromptSave({
        kind: activeCategoryId,
        baselineValue: baselinePrompt.value,
        baselineEtag: baselinePrompt.etag,
        draftValue: submittedDraft,
        putPrompt: (input) => updateDshMutation.mutateAsync(input),
      });

      setSaveFeedbackByCategory((prev) => ({
        ...prev,
        [activeCategoryId]: result.footerFeedback,
      }));

      if (result.ok && result.overallStatus === "saved") {
        setDshDraftOverrides((prev) => {
          if (prev[activeCategoryId] !== submittedDraft) {
            return prev;
          }
          const next = { ...prev };
          delete next[activeCategoryId];
          return next;
        });
        if (result.toastMessage) {
          antdApp.notification.success({
            title: result.toastMessage,
            placement: "bottomRight",
            duration: 3,
          });
        }
      }

      return result.ok;
    } finally {
      setSavingCategoryId((prev) => (prev === activeCategoryId ? null : prev));
    }
  }, [
    activeCategoryId,
    activeCategoryState.baselineLoaded,
    antdApp.notification,
    categoryStates,
    chatQuery,
    decisionQuery.data,
    isCurrentBusy,
    summaryQuery,
    updateDshMutation,
    updateSystemOneMutation,
  ]);

  const handleCancel = useCallback(() => {
    if (isCurrentBusy || !activeCategoryState.isDirty) {
      return;
    }
    clearDraftForCategory(activeCategoryId);
    setSaveFeedbackByCategory((prev) => ({
      ...prev,
      [activeCategoryId]: {
        kind: "reverted",
        text: "已还原更改",
        canPullLatest: false,
      },
    }));
    antdApp.notification.info({
      title: "已取消修改",
      placement: "bottomRight",
      duration: 2.5,
    });
  }, [
    activeCategoryId,
    activeCategoryState.isDirty,
    antdApp.notification,
    clearDraftForCategory,
    isCurrentBusy,
  ]);

  const handlePullLatest = useCallback(async () => {
    if (isCurrentBusy) {
      return;
    }
    const targetCategoryId = activeCategoryId;
    const targetQuery =
      targetCategoryId === "chat"
        ? chatQuery
        : targetCategoryId === "summary"
          ? summaryQuery
          : decisionQuery;

    setPullingByCategory((prev) => ({ ...prev, [targetCategoryId]: true }));
    try {
      const refreshed = await targetQuery.refetch();
      if (refreshed.error || !refreshed.data) {
        setSaveFeedbackByCategory((prev) => ({
          ...prev,
          [targetCategoryId]: {
            kind: "error",
            text: "拉取最新内容失败，当前草稿已保留，请重试。",
            canPullLatest: true,
          },
        }));
        return;
      }

      clearDraftForCategory(targetCategoryId);
      setSaveFeedbackByCategory((prev) => ({
        ...prev,
        [targetCategoryId]: {
          kind: "saved",
          text: "已拉取最新内容",
          canPullLatest: false,
        },
      }));
    } finally {
      setPullingByCategory((prev) => ({ ...prev, [targetCategoryId]: false }));
    }
  }, [
    activeCategoryId,
    chatQuery,
    clearDraftForCategory,
    decisionQuery,
    isCurrentBusy,
    summaryQuery,
  ]);

  const handleReloadCategory = useCallback(() => {
    const targetQuery =
      activeCategoryId === "chat"
        ? chatQuery
        : activeCategoryId === "summary"
          ? summaryQuery
          : decisionQuery;
    observePromise(targetQuery.refetch());
  }, [activeCategoryId, chatQuery, decisionQuery, summaryQuery]);

  const handleSelectCategory = useCallback(
    (targetCategoryId: PromptCategoryId) => {
      if (isSwitchSaving) {
        return;
      }
      const decision = evaluatePromptCategorySwitch(
        activeCategoryId,
        targetCategoryId,
        activeCategoryState.isDirty,
      );
      if (decision.shouldPrompt) {
        setPendingCategoryId(decision.pendingCategoryId);
        return;
      }
      setActiveCategoryId(decision.nextCategoryId);
    },
    [activeCategoryId, activeCategoryState.isDirty, isSwitchSaving],
  );

  const handleCancelSwitch = useCallback(() => {
    if (isSwitchSaving) {
      return;
    }
    setPendingCategoryId(null);
  }, [isSwitchSaving]);

  const handleDiscardAndSwitch = useCallback(() => {
    if (isSwitchSaving || !pendingCategoryId) {
      return;
    }
    clearDraftForCategory(activeCategoryId);
    setSaveFeedbackByCategory((prev) => ({
      ...prev,
      [activeCategoryId]: null,
    }));
    setActiveCategoryId(pendingCategoryId);
    setPendingCategoryId(null);
  }, [activeCategoryId, clearDraftForCategory, isSwitchSaving, pendingCategoryId]);

  const handleSaveAndSwitch = useCallback(async () => {
    if (isSwitchSaving || !pendingCategoryId) {
      return;
    }
    setIsSwitchSaving(true);
    try {
      const outcome = await executePromptCategorySwitchSave(
        activeCategoryId,
        pendingCategoryId,
        handleSave,
      );
      setPendingCategoryId(null);
      if (outcome.switched) {
        setActiveCategoryId(outcome.nextCategoryId);
      }
    } finally {
      setIsSwitchSaving(false);
    }
  }, [activeCategoryId, handleSave, isSwitchSaving, pendingCategoryId]);

  useEffect(() => {
    if (!hasAnyDirty) {
      return;
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasAnyDirty]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "s"
      ) {
        return;
      }
      event.preventDefault();
      if (
        pendingCategoryId === null &&
        activeCategoryState.isDirty &&
        isCurrentValid &&
        !isCurrentBusy &&
        !isSwitchSaving
      ) {
        observePromise(handleSave());
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeCategoryState.isDirty,
    handleSave,
    isCurrentBusy,
    isCurrentValid,
    isSwitchSaving,
    pendingCategoryId,
  ]);

  const handleSaveClick = useMemo(
    () => observeCallback(handleSave),
    [handleSave],
  );
  const handlePullLatestClick = useMemo(
    () => observeCallback(handlePullLatest),
    [handlePullLatest],
  );

  return (
    <PromptPageView
      activeCategoryId={activeCategoryId}
      activeQuestionId={activeQuestionId}
      categoryStates={categoryStates}
      pendingCategoryId={pendingCategoryId}
      isSwitchSaving={isSwitchSaving}
      onSelectCategory={handleSelectCategory}
      onSelectQuestion={setActiveQuestionId}
      onDshDraftChange={handleDshDraftChange}
      onSystemOneFieldChange={handleSystemOneFieldChange}
      onSave={handleSaveClick}
      onCancel={handleCancel}
      onPullLatest={handlePullLatestClick}
      onReloadCategory={handleReloadCategory}
      onCancelSwitch={handleCancelSwitch}
      onDiscardAndSwitch={handleDiscardAndSwitch}
      onSaveAndSwitch={handleSaveAndSwitch}
    />
  );
}
