"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";

import {
  type CardDraftController,
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import styles from "@/components/config/settings.module.css";
import { observeCallback } from "@/lib/async";
import {
  type AgentBindingKind,
  type DshBindingPutRequest,
  type DshBindingResponse,
  useAgentBinding,
  useUpdateAgentBinding,
} from "@/lib/hooks/use-agent-bindings";
import {
  ApiError,
  isRevisionConflictError,
  isSessionExpiredError,
  isUnknownOutcomeError,
} from "@/lib/http/client";
import {
  SETTINGS_FIELD_COPY,
  type SettingsFieldCopyKey,
  SETTINGS_TEXT_COPY,
  type SettingsTextCopyKey,
  splitCopyLines,
} from "@/lib/settings/copy";

const PROVIDER_PATTERN = /^[a-z][a-z0-9-]{0,63}$/;
const MODEL_PATTERN = /^[^\s\u0000-\u001f\u007f]{1,128}$/;
const REASONING_EFFORT_MAX_LENGTH = 32;

const BINDING_FIELD_ORDER: readonly BindingFieldName[] = [
  "provider",
  "model",
  "reasoningEffort",
];

type BindingFieldName = "provider" | "model" | "reasoningEffort";

type BindingKindConfig = {
  readonly cardId: "agent-binding-chat" | "agent-binding-summary";
  readonly titleKey: SettingsTextCopyKey;
  readonly descriptionKey: SettingsTextCopyKey;
  readonly auditReason: string;
  readonly fieldKeys: Readonly<Record<BindingFieldName, SettingsFieldCopyKey>>;
};

const BINDING_KIND_CONFIG: Readonly<Record<AgentBindingKind, BindingKindConfig>> =
  {
    chat: {
      cardId: "agent-binding-chat",
      titleKey: "card.agent-binding-chat.title",
      descriptionKey: "card.agent-binding-chat.description",
      auditReason: "更新聊天模型绑定",
      fieldKeys: {
        provider: "agent.bindings.chat.provider",
        model: "agent.bindings.chat.model",
        reasoningEffort: "agent.bindings.chat.reasoningEffort",
      },
    },
    summary: {
      cardId: "agent-binding-summary",
      titleKey: "card.agent-binding-summary.title",
      descriptionKey: "card.agent-binding-summary.description",
      auditReason: "更新总结模型绑定",
      fieldKeys: {
        provider: "agent.bindings.summary.provider",
        model: "agent.bindings.summary.model",
        reasoningEffort: "agent.bindings.summary.reasoningEffort",
      },
    },
  };

export type AgentBindingDraft = {
  readonly provider: string;
  readonly model: string;
  readonly reasoningEffort: string;
};

export type AgentBindingFieldErrors = Partial<Record<BindingFieldName, string>>;

export type AgentBindingValidationResult =
  | {
      readonly ok: true;
      readonly value: DshBindingPutRequest;
    }
  | {
      readonly ok: false;
      readonly errors: AgentBindingFieldErrors;
    };

export type BindingSaveErrorCode =
  | "session-expired"
  | "revision-conflict"
  | "unknown"
  | "invalid"
  | "failed";

export type BindingSaveErrorOutcome = {
  readonly code: BindingSaveErrorCode;
  readonly message: string;
  readonly fieldErrors?: AgentBindingFieldErrors;
};

type SaveState =
  | { readonly kind: "idle" }
  | { readonly kind: "saved" }
  | {
      readonly kind: "error";
      readonly code: BindingSaveErrorCode;
      readonly message: string;
    };

/** Validate and normalize a chat/summary model binding draft before PUT submission. */
export function validateAgentBindingDraft(
  draft: AgentBindingDraft,
): AgentBindingValidationResult {
  const errors: AgentBindingFieldErrors = {};

  if (!draft.provider.trim()) {
    errors.provider = "请填写提供者标识。";
  } else if (!PROVIDER_PATTERN.test(draft.provider)) {
    errors.provider =
      "提供者标识须以小写字母开头，仅支持小写字母、数字和连字符，长度不超过 64 个字符。";
  }

  if (!draft.model.trim()) {
    errors.model = "请填写模型 ID。";
  } else if (!MODEL_PATTERN.test(draft.model)) {
    errors.model =
      "模型 ID 不能包含空白或控制字符，长度不超过 128 个字符。";
  }

  const trimmedEffort = draft.reasoningEffort.trim();
  if (trimmedEffort.length > REASONING_EFFORT_MAX_LENGTH) {
    errors.reasoningEffort = "思考强度长度不能超过 32 个字符。";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      provider: draft.provider,
      model: draft.model,
      reasoningEffort: trimmedEffort.length === 0 ? null : trimmedEffort,
    },
  };
}

/** Map a binding PUT failure to the corresponding Chinese status copy and optional field errors. */
export function classifyBindingSaveError(
  error: unknown,
): BindingSaveErrorOutcome {
  if (isSessionExpiredError(error)) {
    return {
      code: "session-expired",
      message: SETTINGS_TEXT_COPY["save.session-expired"],
    };
  }

  if (isRevisionConflictError(error)) {
    return {
      code: "revision-conflict",
      message: SETTINGS_TEXT_COPY["save.revision-conflict"],
    };
  }

  if (isUnknownOutcomeError(error)) {
    return {
      code: "unknown",
      message: `${SETTINGS_TEXT_COPY["save.unknown"]}\n${SETTINGS_TEXT_COPY["save.unknown-message"]}`,
    };
  }

  if (error instanceof ApiError && error.status === 422) {
    const fieldErrors = extractValidationFieldErrors(error.payload);
    const detailMessage = error.message.trim();
    const message =
      detailMessage && !detailMessage.startsWith("请求失败，状态码")
        ? `${SETTINGS_TEXT_COPY["save.failed"]}\n${detailMessage}`
        : SETTINGS_TEXT_COPY["save.failed"];

    return {
      code: "invalid",
      message,
      fieldErrors,
    };
  }

  return {
    code: "failed",
    message: SETTINGS_TEXT_COPY["save.failed"],
  };
}

function isBindingFieldName(value: unknown): value is BindingFieldName {
  return (
    value === "provider" || value === "model" || value === "reasoningEffort"
  );
}

function extractValidationFieldErrors(
  payload: unknown,
): AgentBindingFieldErrors | undefined {
  if (!payload || typeof payload !== "object") {
    return undefined;
  }

  const detail = Reflect.get(payload, "detail");
  if (!Array.isArray(detail)) {
    return undefined;
  }

  const errors: AgentBindingFieldErrors = {};
  for (const item of detail) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const loc = Reflect.get(item, "loc");
    const msg = Reflect.get(item, "msg");
    if (!Array.isArray(loc) || typeof msg !== "string" || !msg.trim()) {
      continue;
    }
    const lastSegment: unknown = loc[loc.length - 1];
    if (isBindingFieldName(lastSegment)) {
      errors[lastSegment] = msg;
    }
  }

  return Object.keys(errors).length > 0 ? errors : undefined;
}

function toDraft(binding: DshBindingResponse | undefined): AgentBindingDraft {
  return {
    provider: binding?.provider ?? "",
    model: binding?.model ?? "",
    reasoningEffort: binding?.reasoningEffort ?? "",
  };
}

function areDraftsEqual(a: AgentBindingDraft, b: AgentBindingDraft): boolean {
  return (
    a.provider === b.provider &&
    a.model === b.model &&
    a.reasoningEffort === b.reasoningEffort
  );
}

type AgentBindingCardProps = {
  readonly kind: AgentBindingKind;
  readonly registerDraftController: CardRendererProps["registerDraftController"];
};

/** Self-contained binding card with isolated draft state, validation, and optimistic concurrency. */
export function AgentBindingCard({
  kind,
  registerDraftController,
}: AgentBindingCardProps) {
  const config = BINDING_KIND_CONFIG[kind];
  const bindingQuery = useAgentBinding(kind);
  const updateMutation = useUpdateAgentBinding();

  const [localDraft, setLocalDraft] = useState<AgentBindingDraft | null>(null);
  const [fieldErrors, setFieldErrors] = useState<AgentBindingFieldErrors>({});
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });

  const serverDraft = useMemo(
    () => toDraft(bindingQuery.data),
    [bindingQuery.data],
  );
  const effectiveDraft = localDraft ?? serverDraft;
  const isDirty = useMemo(
    () => localDraft !== null && !areDraftsEqual(localDraft, serverDraft),
    [localDraft, serverDraft],
  );
  const isSaving = updateMutation.isPending;

  const handleFieldChange = useCallback(
    (fieldName: BindingFieldName, value: string) => {
      setLocalDraft((prev) => ({
        ...(prev ?? serverDraft),
        [fieldName]: value,
      }));
      setFieldErrors((prev) => {
        if (!prev[fieldName]) {
          return prev;
        }
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
      setSaveState((prev) => (prev.kind === "idle" ? prev : { kind: "idle" }));
    },
    [serverDraft],
  );

  const discardDraft = useCallback(() => {
    setLocalDraft(null);
    setFieldErrors({});
    setSaveState({ kind: "idle" });
  }, []);

  const handleReload = useCallback(async () => {
    setFieldErrors({});
    setSaveState({ kind: "idle" });
    const result = await bindingQuery.refetch();
    if (!result.isError) {
      setLocalDraft(null);
    }
  }, [bindingQuery]);

  const saveDraft = useCallback(async (): Promise<boolean> => {
    const current = bindingQuery.data;
    if (!current) {
      setSaveState({
        kind: "error",
        code: "failed",
        message: SETTINGS_TEXT_COPY["save.failed"],
      });
      return false;
    }

    const validation = validateAgentBindingDraft(effectiveDraft);
    if (!validation.ok) {
      setFieldErrors(validation.errors);
      setSaveState({ kind: "idle" });
      return false;
    }

    setFieldErrors({});
    setSaveState({ kind: "idle" });

    try {
      await updateMutation.mutateAsync({
        kind,
        etag: current.etag,
        auditReason: config.auditReason,
        data: validation.value,
      });
      setLocalDraft(null);
      setSaveState({ kind: "saved" });
      return true;
    } catch (error: unknown) {
      const outcome = classifyBindingSaveError(error);
      if (outcome.fieldErrors) {
        setFieldErrors(outcome.fieldErrors);
      }
      setSaveState({
        kind: "error",
        code: outcome.code,
        message: outcome.message,
      });
      return false;
    }
  }, [
    bindingQuery.data,
    config.auditReason,
    effectiveDraft,
    kind,
    updateMutation,
  ]);

  useEffect(() => {
    const controller: CardDraftController = {
      cardId: config.cardId,
      isDirty,
      save: saveDraft,
      discard: discardDraft,
    };
    return registerDraftController(controller);
  }, [
    config.cardId,
    discardDraft,
    isDirty,
    registerDraftController,
    saveDraft,
  ]);

  const title = SETTINGS_TEXT_COPY[config.titleKey];
  const description = SETTINGS_TEXT_COPY[config.descriptionKey];

  return (
    <article
      className={styles.card}
      data-card-id={config.cardId}
      data-card-availability="available"
    >
      <div className={styles.cardHead}>
        <h3 className={styles.cardTitle}>{title}</h3>
        {isDirty ? (
          <span className={styles.statusText}>{SETTINGS_TEXT_COPY.G04}</span>
        ) : saveState.kind === "saved" ? (
          <span className={styles.statusText}>{SETTINGS_TEXT_COPY.G17}</span>
        ) : null}
      </div>
      <p className={styles.cardDescription}>
        <CopyLines text={description} />
      </p>

      {bindingQuery.isError && !bindingQuery.data ? (
        <div className={styles.errorBox} role="alert">
          <span className={styles.statusError}>
            <CopyLines
              text={
                isSessionExpiredError(bindingQuery.error)
                  ? SETTINGS_TEXT_COPY["save.session-expired"]
                  : SETTINGS_TEXT_COPY["settings.load-failed"]
              }
            />
          </span>
          <button
            type="button"
            className={styles.reloadBtn}
            onClick={observeCallback(handleReload)}
          >
            {SETTINGS_TEXT_COPY["settings.reload"]}
          </button>
        </div>
      ) : bindingQuery.isPending && !bindingQuery.data ? (
        <div className={styles.statusText} role="status">
          {SETTINGS_TEXT_COPY["settings.loading"]}
        </div>
      ) : (
        <>
          <div className={styles.fields}>
            {BINDING_FIELD_ORDER.map((fieldName) => {
              const fieldKey = config.fieldKeys[fieldName];
              const fieldCopy = SETTINGS_FIELD_COPY[fieldKey];
              const inputId = `field-${fieldKey.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
              const helpId = `${inputId}-help`;
              const fieldError = fieldErrors[fieldName];
              const errorId = fieldError ? `${inputId}-error` : undefined;
              const describedBy = errorId ? `${helpId} ${errorId}` : helpId;

              return (
                <div
                  key={fieldKey}
                  className={styles.field}
                  data-field-key={fieldKey}
                  data-field-kind="text"
                  data-field-source="dedicated"
                >
                  <div className={styles.fieldText}>
                    <label className={styles.fieldLabel} htmlFor={inputId}>
                      {fieldCopy.label}
                    </label>
                    {fieldCopy.description ? (
                      <p className={styles.fieldHelp} id={helpId}>
                        <CopyLines text={fieldCopy.description} />
                      </p>
                    ) : null}
                  </div>
                  <div className={styles.control}>
                    <input
                      id={inputId}
                      type="text"
                      className={styles.textInput}
                      value={effectiveDraft[fieldName]}
                      disabled={isSaving}
                      aria-describedby={
                        fieldCopy.description ? describedBy : errorId
                      }
                      aria-invalid={fieldError ? true : undefined}
                      onChange={(event) =>
                        handleFieldChange(fieldName, event.target.value)
                      }
                    />
                    {fieldError ? (
                      <p
                        id={errorId}
                        className={styles.statusError}
                        role="alert"
                      >
                        {fieldError}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <footer className={styles.cardFooter}>
            <button
              type="button"
              className={styles.saveBtn}
              data-save-card-id={config.cardId}
              disabled={isSaving}
              onClick={observeCallback(saveDraft)}
            >
              {isSaving
                ? SETTINGS_TEXT_COPY["save.pending"]
                : SETTINGS_TEXT_COPY["settings.save"]}
            </button>

            {saveState.kind === "error" &&
            saveState.code === "revision-conflict" ? (
              <button
                type="button"
                className={styles.reloadBtn}
                disabled={isSaving || bindingQuery.isFetching}
                onClick={observeCallback(handleReload)}
              >
                {SETTINGS_TEXT_COPY["settings.reload"]}
              </button>
            ) : null}

            {saveState.kind === "saved" ? (
              <span className={styles.statusText} role="status">
                {SETTINGS_TEXT_COPY.G18}
              </span>
            ) : saveState.kind === "error" ? (
              <span className={styles.statusError} role="alert">
                <CopyLines text={saveState.message} />
              </span>
            ) : null}
          </footer>
        </>
      )}
    </article>
  );
}

/** Register both independent agent binding cards in the shared settings card registry. */
export function registerAgentBindingCards(): void {
  registerSettingsCard("agent-binding-chat", (props) => (
    <AgentBindingCard
      kind="chat"
      registerDraftController={props.registerDraftController}
    />
  ));
  registerSettingsCard("agent-binding-summary", (props) => (
    <AgentBindingCard
      kind="summary"
      registerDraftController={props.registerDraftController}
    />
  ));
}

function CopyLines({ text }: { readonly text: string }) {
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
