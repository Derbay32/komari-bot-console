"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { observePromise } from "@/lib/async";
import {
  isRevisionConflictError,
  isSessionExpiredError,
  isUnknownOutcomeError,
} from "@/lib/http/client";
import {
  type DshCredentialResponse,
  type DshProviderDefinition,
  type DshProviderDetail,
  type DshProviderModel,
  type DshProviderModelInput,
  type DshProviderPutRequest,
  type UpdateAgentProviderCredentialInput,
  type UpdateAgentProviderInput,
  useAgentProviderCredential,
  useAgentProviderDetail,
  useAgentProviders,
  useUpdateAgentProvider,
  useUpdateAgentProviderCredential,
} from "@/lib/hooks/use-agent-providers";
import {
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import { CopyText } from "@/components/config/cards/bot-basics-read-cards";
import {
  formatModelEntryTitle,
  SETTINGS_FIELD_COPY,
  SETTINGS_TEXT_COPY,
  type SettingsTextCopyKey,
} from "@/lib/settings/copy";
import styles from "@/components/config/settings.module.css";

export const THINKING_LEVELS = [
  "off",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

export type ThinkingLevel = (typeof THINKING_LEVELS)[number];
export type InputModality = "text" | "image";
export type ReasoningMode = "unset" | "disabled" | "enabled";

const PROVIDER_ID_PATTERN = /^[a-z][a-z0-9-]{0,63}$/;
const MODEL_ID_PATTERN = /^[^\s\u0000-\u001f\u007f]{1,128}$/;
const MAX_INT32 = 2147483647;
const SEED_REASONING_LEVELS: readonly ThinkingLevel[] = ["off", "low", "high", "max"];
const MODALITIES: readonly InputModality[] = ["text", "image"];

export type ReasoningRowDraft = {
  readonly rowId: string;
  readonly level: ThinkingLevel;
  readonly value: string;
};

export type ModelRowDraft = {
  readonly rowId: string;
  readonly id: string;
  readonly name: string;
  readonly contextWindow: string;
  readonly maxTokens: string;
  readonly input: readonly InputModality[];
  readonly reasoningMode: ReasoningMode;
  readonly reasoningRows: readonly ReasoningRowDraft[];
  readonly expanded: boolean;
};

export type ProviderDraft = {
  readonly provider: string;
  readonly displayName: string;
  readonly baseURL: string;
  readonly api: string;
  readonly defaultContextWindow: string;
  readonly defaultMaxTokens: string;
  readonly defaultInput: readonly InputModality[];
  readonly timeoutMs: string;
  readonly streamIdleTimeoutMs: string;
  readonly models: readonly ModelRowDraft[];
};

let rowSequence = 0;

function nextUniqueRowId(prefix: string): string {
  rowSequence += 1;
  return `${prefix}-${rowSequence}`;
}

function isThinkingLevel(value: string): value is ThinkingLevel {
  return (THINKING_LEVELS as readonly string[]).includes(value);
}

function normalizeModalities(
  input: readonly InputModality[] | null | undefined,
): InputModality[] {
  if (!input || input.length === 0) {
    return [];
  }
  return MODALITIES.filter((modality) => input.includes(modality));
}

function optionalIntToString(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? String(value) : "";
}

/** Create a reasoning effort row draft with a stable unique row ID. */
export function createReasoningRowDraft(
  level: ThinkingLevel = "minimal",
  value?: string,
): ReasoningRowDraft {
  const initialValue = value ?? (level === "off" ? "" : level);
  return {
    rowId: nextUniqueRowId("reasoning-row"),
    level,
    value: initialValue,
  };
}

/** Create a model row draft with a stable unique row ID. */
export function createModelRowDraft(
  seed?: Partial<Omit<ModelRowDraft, "rowId">>,
): ModelRowDraft {
  return {
    rowId: nextUniqueRowId("model-row"),
    id: seed?.id ?? "",
    name: seed?.name ?? "",
    contextWindow: seed?.contextWindow ?? "",
    maxTokens: seed?.maxTokens ?? "",
    input: seed?.input ? normalizeModalities(seed.input) : [],
    reasoningMode: seed?.reasoningMode ?? "unset",
    reasoningRows: seed?.reasoningRows ? [...seed.reasoningRows] : [],
    expanded: seed?.expanded ?? false,
  };
}

function modelToDraft(model: DshProviderModel): ModelRowDraft {
  let reasoningMode: ReasoningMode = "unset";
  let reasoningRows: ReasoningRowDraft[] = [];

  if (model.reasoningEfforts === false) {
    reasoningMode = "disabled";
  } else if (model.reasoningEfforts === true) {
    reasoningMode = "enabled";
    reasoningRows = SEED_REASONING_LEVELS.map((level) => createReasoningRowDraft(level));
  } else if (model.reasoningEfforts && typeof model.reasoningEfforts === "object") {
    reasoningMode = "enabled";
    reasoningRows = Object.entries(model.reasoningEfforts)
      .filter(([level]) => isThinkingLevel(level))
      .map(([level, value]) =>
        createReasoningRowDraft(level as ThinkingLevel, value ?? ""),
      );
  }

  return createModelRowDraft({
    id: model.id ?? "",
    name: model.name ?? "",
    contextWindow: optionalIntToString(model.contextWindow),
    maxTokens: optionalIntToString(model.maxTokens),
    input: normalizeModalities(model.input),
    reasoningMode,
    reasoningRows,
    expanded: false,
  });
}

/** Convert an API provider definition/detail into an editable draft with stable row IDs. */
export function providerDetailToDraft(
  detail: DshProviderDefinition | DshProviderDetail | null | undefined,
  defaultApi = "",
): ProviderDraft {
  if (!detail) {
    return {
      provider: "",
      displayName: "",
      baseURL: "",
      api: defaultApi,
      defaultContextWindow: "",
      defaultMaxTokens: "",
      defaultInput: [],
      timeoutMs: "",
      streamIdleTimeoutMs: "",
      models: [],
    };
  }

  return {
    provider: detail.provider ?? "",
    displayName: detail.displayName ?? "",
    baseURL: detail.baseURL ?? "",
    api: detail.api ?? defaultApi,
    defaultContextWindow: optionalIntToString(detail.defaultContextWindow),
    defaultMaxTokens: optionalIntToString(detail.defaultMaxTokens),
    defaultInput: normalizeModalities(detail.defaultInput),
    timeoutMs: optionalIntToString(detail.timeoutMs),
    streamIdleTimeoutMs: optionalIntToString(detail.streamIdleTimeoutMs),
    models: (detail.models ?? []).map(modelToDraft),
  };
}

/** Append a new model row with a fresh stable unique row ID. */
export function addModelRow(draft: ProviderDraft): ProviderDraft {
  return {
    ...draft,
    models: [...draft.models, createModelRowDraft()],
  };
}

/** Remove a model row by its stable unique row ID without disturbing other rows. */
export function removeModelRow(draft: ProviderDraft, rowId: string): ProviderDraft {
  return {
    ...draft,
    models: draft.models.filter((model) => model.rowId !== rowId),
  };
}

/** Update a single model row by its stable unique row ID. */
export function updateModelRow(
  draft: ProviderDraft,
  rowId: string,
  updater: (model: ModelRowDraft) => ModelRowDraft,
): ProviderDraft {
  return {
    ...draft,
    models: draft.models.map((model) =>
      model.rowId === rowId ? updater(model) : model,
    ),
  };
}

/** Toggle a model row's expanded state by its stable unique row ID. */
export function toggleModelExpanded(draft: ProviderDraft, rowId: string): ProviderDraft {
  return updateModelRow(draft, rowId, (model) => ({
    ...model,
    expanded: !model.expanded,
  }));
}

/** Transition a model's reasoningEfforts mode while preserving or seeding level rows. */
export function setModelReasoningMode(
  model: ModelRowDraft,
  mode: ReasoningMode,
): ModelRowDraft {
  if (mode === "enabled" && model.reasoningRows.length === 0) {
    return {
      ...model,
      reasoningMode: mode,
      reasoningRows: SEED_REASONING_LEVELS.map((level) => createReasoningRowDraft(level)),
    };
  }
  return {
    ...model,
    reasoningMode: mode,
  };
}

/** Add a reasoning effort row to a model, preferring the first unused level. */
export function addReasoningRowToModel(model: ModelRowDraft): ModelRowDraft {
  const used = new Set(model.reasoningRows.map((row) => row.level));
  const nextLevel =
    THINKING_LEVELS.find((level) => !used.has(level)) ?? "minimal";
  return {
    ...model,
    reasoningRows: [...model.reasoningRows, createReasoningRowDraft(nextLevel)],
  };
}

/** Remove a reasoning effort row by its stable unique row ID. */
export function removeReasoningRowFromModel(
  model: ModelRowDraft,
  effortRowId: string,
): ModelRowDraft {
  return {
    ...model,
    reasoningRows: model.reasoningRows.filter((row) => row.rowId !== effortRowId),
  };
}

function parseOptionalPositiveInt(
  raw: string,
  label: string,
): { ok: true; value: number | null } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, error: `${label} 必须是正整数。` };
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_INT32) {
    return { ok: false, error: `${label} 必须是 1 至 ${MAX_INT32} 之间的整数。` };
  }
  return { ok: true, value: parsed };
}

function validateHttpBaseUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "请填写服务地址。";
  }
  if (trimmed.includes("?") || trimmed.includes("#")) {
    return "服务地址不能包含查询参数或片段。";
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "请填写有效的服务地址 URL。";
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "服务地址仅支持 http 或 https 协议。";
  }
  if (!parsed.hostname) {
    return "请填写有效的服务地址主机名。";
  }
  if (parsed.username !== "" || parsed.password !== "") {
    return "服务地址不能包含用户名或密码凭据。";
  }
  if (parsed.search !== "" || parsed.hash !== "") {
    return "服务地址不能包含查询参数或片段。";
  }
  return null;
}

function buildModelInput(
  model: ModelRowDraft,
  index: number,
  errors: string[],
  seenModelIds: Set<string>,
): DshProviderModelInput | null {
  const ordinal = index + 1;
  const trimmedId = model.id.trim();
  if (!MODEL_ID_PATTERN.test(trimmedId)) {
    errors.push(`模型 ${ordinal} 的模型 ID 无效，需为 1 至 128 个非空白字符。`);
  } else if (seenModelIds.has(trimmedId)) {
    errors.push(`模型 ${ordinal} 的模型 ID「${trimmedId}」重复。`);
  } else {
    seenModelIds.add(trimmedId);
  }

  const contextWindow = parseOptionalPositiveInt(
    model.contextWindow,
    `模型 ${ordinal} 上下文窗口`,
  );
  if (!contextWindow.ok) {
    errors.push(contextWindow.error);
  }
  const maxTokens = parseOptionalPositiveInt(
    model.maxTokens,
    `模型 ${ordinal} 输出 Token 上限`,
  );
  if (!maxTokens.ok) {
    errors.push(maxTokens.error);
  }

  let reasoningEfforts: DshProviderModelInput["reasoningEfforts"] | undefined;
  if (model.reasoningMode === "disabled") {
    reasoningEfforts = false;
  } else if (model.reasoningMode === "enabled") {
    if (model.reasoningRows.length === 0) {
      errors.push(`模型 ${ordinal} 启用了推理等级，但尚未添加任何档位。`);
    } else {
      const map: Record<string, string | null> = {};
      const seenLevels = new Set<ThinkingLevel>();
      for (const row of model.reasoningRows) {
        if (seenLevels.has(row.level)) {
          errors.push(`模型 ${ordinal} 的推理档位「${row.level}」重复。`);
          continue;
        }
        seenLevels.add(row.level);
        const trimmedVal = row.value.trim();
        if (row.level === "off") {
          map.off = trimmedVal === "" ? null : trimmedVal;
        } else if (!trimmedVal) {
          errors.push(`模型 ${ordinal} 的推理档位「${row.level}」需要填写 API 参数值。`);
        } else {
          map[row.level] = trimmedVal;
        }
      }
      reasoningEfforts = map;
    }
  }

  if (!contextWindow.ok || !maxTokens.ok) {
    return null;
  }

  const built: DshProviderModelInput = {
    id: trimmedId,
    name: model.name.trim() || null,
    contextWindow: contextWindow.value,
    maxTokens: maxTokens.value,
    input: model.input.length > 0 ? normalizeModalities(model.input) : null,
  };
  if (reasoningEfforts !== undefined) {
    built.reasoningEfforts = reasoningEfforts;
  }
  return built;
}

export type ProviderValidationResult =
  | {
      readonly ok: true;
      readonly provider: string;
      readonly payload: DshProviderPutRequest;
    }
  | {
      readonly ok: false;
      readonly errors: readonly string[];
    };

/** Validate the provider draft and build a DshProviderPutRequest payload. */
export function validateAndBuildProviderPutRequest(
  draft: ProviderDraft,
  allowedProtocols?: readonly string[],
): ProviderValidationResult {
  const errors: string[] = [];
  const provider = draft.provider.trim();
  if (!PROVIDER_ID_PATTERN.test(provider)) {
    errors.push("提供者标识需以小写字母开头，仅支持小写字母、数字和连字符，长度 1 至 64。");
  }

  const api = draft.api.trim();
  if (!api || (allowedProtocols && allowedProtocols.length > 0 && !allowedProtocols.includes(api))) {
    errors.push("请选择有效的接口协议。");
  }

  const urlError = validateHttpBaseUrl(draft.baseURL);
  if (urlError) {
    errors.push(urlError);
  }

  const defaultContextWindow = parseOptionalPositiveInt(
    draft.defaultContextWindow,
    SETTINGS_FIELD_COPY["agent.providers.defaultContextWindow"].label,
  );
  if (!defaultContextWindow.ok) {
    errors.push(defaultContextWindow.error);
  }
  const defaultMaxTokens = parseOptionalPositiveInt(
    draft.defaultMaxTokens,
    SETTINGS_FIELD_COPY["agent.providers.defaultMaxTokens"].label,
  );
  if (!defaultMaxTokens.ok) {
    errors.push(defaultMaxTokens.error);
  }
  const timeoutMs = parseOptionalPositiveInt(
    draft.timeoutMs,
    SETTINGS_FIELD_COPY["agent.providers.timeoutMs"].label,
  );
  if (!timeoutMs.ok) {
    errors.push(timeoutMs.error);
  }
  const streamIdleTimeoutMs = parseOptionalPositiveInt(
    draft.streamIdleTimeoutMs,
    SETTINGS_FIELD_COPY["agent.providers.streamIdleTimeoutMs"].label,
  );
  if (!streamIdleTimeoutMs.ok) {
    errors.push(streamIdleTimeoutMs.error);
  }

  if (draft.models.length < 1) {
    errors.push("模型目录至少需要包含 1 个模型。");
  }

  const seenModelIds = new Set<string>();
  const builtModels: DshProviderModelInput[] = [];
  draft.models.forEach((model, index) => {
    const built = buildModelInput(model, index, errors, seenModelIds);
    if (built) {
      builtModels.push(built);
    }
  });

  if (
    errors.length > 0 ||
    !defaultContextWindow.ok ||
    !defaultMaxTokens.ok ||
    !timeoutMs.ok ||
    !streamIdleTimeoutMs.ok
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    provider,
    payload: {
      api,
      baseURL: draft.baseURL.trim(),
      displayName: draft.displayName.trim() || null,
      models: builtModels,
      defaultContextWindow: defaultContextWindow.value,
      defaultMaxTokens: defaultMaxTokens.value,
      defaultInput:
        draft.defaultInput.length > 0
          ? normalizeModalities(draft.defaultInput)
          : null,
      timeoutMs: timeoutMs.value,
      streamIdleTimeoutMs: streamIdleTimeoutMs.value,
    },
  };
}

function serializeDraftForCompare(draft: ProviderDraft): string {
  return JSON.stringify({
    provider: draft.provider.trim(),
    displayName: draft.displayName.trim(),
    baseURL: draft.baseURL.trim(),
    api: draft.api.trim(),
    defaultContextWindow: draft.defaultContextWindow.trim(),
    defaultMaxTokens: draft.defaultMaxTokens.trim(),
    defaultInput: normalizeModalities(draft.defaultInput),
    timeoutMs: draft.timeoutMs.trim(),
    streamIdleTimeoutMs: draft.streamIdleTimeoutMs.trim(),
    models: draft.models.map((model) => ({
      id: model.id.trim(),
      name: model.name.trim(),
      contextWindow: model.contextWindow.trim(),
      maxTokens: model.maxTokens.trim(),
      input: normalizeModalities(model.input),
      reasoningMode: model.reasoningMode,
      reasoningRows:
        model.reasoningMode === "enabled"
          ? model.reasoningRows.map((row) => ({
              level: row.level,
              value: row.level === "off" ? row.value.trim() : row.value.trim(),
            }))
          : [],
    })),
  });
}

/** Compare two provider drafts semantically, ignoring UI-only row IDs and expanded state. */
export function areProviderDraftsEqual(a: ProviderDraft, b: ProviderDraft): boolean {
  return serializeDraftForCompare(a) === serializeDraftForCompare(b);
}

/** Clone a draft cleanly while preserving stable row IDs. */
export function cloneProviderDraft(draft: ProviderDraft): ProviderDraft {
  return {
    ...draft,
    defaultInput: [...draft.defaultInput],
    models: draft.models.map((model) => ({
      ...model,
      input: [...model.input],
      reasoningRows: model.reasoningRows.map((row) => ({ ...row })),
    })),
  };
}

/** Build the cancelled state: restore saved normal fields, clear secret input, close editor. */
export function createCancelState(savedDraft: ProviderDraft) {
  return {
    draft: cloneProviderDraft(savedDraft),
    secretValue: "",
    isEditing: false,
  };
}

export type EndpointOutcome = "saved" | "unchanged" | "skipped" | "failed" | "unsubmitted";
export type SaveOverallKind =
  | "success"
  | "partial"
  | "conflict"
  | "session-expired"
  | "unknown"
  | "validation-error"
  | "error";

export type SaveExecutionResult = {
  readonly ok: boolean;
  readonly overallKind: SaveOverallKind;
  readonly providerOutcome: EndpointOutcome;
  readonly credentialOutcome: EndpointOutcome;
  readonly message: string;
  readonly providerDetailMessage: string;
  readonly credentialDetailMessage: string;
  readonly clearSecret: boolean;
  readonly savedProviderDetail?: DshProviderDetail;
  readonly savedCredential?: DshCredentialResponse;
  readonly nextProviderEtag?: string;
  readonly nextCredentialEtag?: string;
};

export type ExecuteProviderCardSaveParams = {
  readonly draft: ProviderDraft;
  readonly savedDraft: ProviderDraft;
  readonly isNewProvider: boolean;
  readonly secretValue: string;
  readonly credentialWritable: boolean;
  readonly providerEtag?: string | null;
  readonly credentialEtag?: string | null;
  readonly allowedProtocols?: readonly string[];
  readonly saveProvider: (input: UpdateAgentProviderInput) => Promise<DshProviderDetail>;
  readonly saveCredential: (
    input: UpdateAgentProviderCredentialInput,
  ) => Promise<DshCredentialResponse>;
};

function classifyFailure(error: unknown): {
  kind: Exclude<SaveOverallKind, "success" | "partial" | "validation-error">;
  message: string;
} {
  if (isSessionExpiredError(error)) {
    return {
      kind: "session-expired",
      message: SETTINGS_TEXT_COPY["save.session-expired"],
    };
  }
  if (isRevisionConflictError(error)) {
    return {
      kind: "conflict",
      message: SETTINGS_TEXT_COPY["save.revision-conflict"],
    };
  }
  if (isUnknownOutcomeError(error)) {
    return {
      kind: "unknown",
      message: `${SETTINGS_TEXT_COPY["save.unknown"]}\n${SETTINGS_TEXT_COPY["save.unknown-message"]}`,
    };
  }
  return {
    kind: "error",
    message: SETTINGS_TEXT_COPY["save.failed"],
  };
}

function resolveCredentialDecision(
  secretValue: string,
  credentialWritable: boolean,
):
  | { readonly action: "send"; readonly value: string }
  | { readonly action: "skip" }
  | { readonly action: "readonly-blocked" } {
  if (secretValue.trim().length === 0) {
    return { action: "skip" };
  }
  if (!credentialWritable) {
    return { action: "readonly-blocked" };
  }
  return { action: "send", value: secretValue };
}

/**
 * Execute provider definition and credential updates independently, reporting
 * both endpoint results clearly without assuming cross-endpoint atomicity.
 */
export async function executeProviderCardSave(
  params: ExecuteProviderCardSaveParams,
): Promise<SaveExecutionResult> {
  const {
    draft,
    savedDraft,
    isNewProvider,
    secretValue,
    credentialWritable,
    providerEtag,
    credentialEtag,
    allowedProtocols,
    saveProvider,
    saveCredential,
  } = params;

  const providerDirty =
    isNewProvider || !areProviderDraftsEqual(draft, savedDraft);
  const credentialDecision = resolveCredentialDecision(
    secretValue,
    credentialWritable,
  );

  if (credentialDecision.action === "readonly-blocked") {
    return {
      ok: false,
      overallKind: "validation-error",
      providerOutcome: "unsubmitted",
      credentialOutcome: "failed",
      message: SETTINGS_TEXT_COPY["credential.readonly"],
      providerDetailMessage: SETTINGS_TEXT_COPY["save.field-unsubmitted"],
      credentialDetailMessage: SETTINGS_TEXT_COPY["credential.readonly"],
      clearSecret: false,
    };
  }

  let targetProvider = draft.provider.trim();
  let savedProviderDetail: DshProviderDetail | undefined;
  let nextProviderEtag: string | undefined;
  let providerOutcome: EndpointOutcome = "unchanged";
  let providerDetailMessage = "未修改";

  if (providerDirty) {
    const validated = validateAndBuildProviderPutRequest(draft, allowedProtocols);
    if (!validated.ok) {
      return {
        ok: false,
        overallKind: "validation-error",
        providerOutcome: "unsubmitted",
        credentialOutcome: "unsubmitted",
        message: validated.errors.join("\n"),
        providerDetailMessage: validated.errors[0] ?? SETTINGS_TEXT_COPY["save.field-failed"],
        credentialDetailMessage: SETTINGS_TEXT_COPY["save.field-unsubmitted"],
        clearSecret: false,
      };
    }

    targetProvider = validated.provider;
    try {
      savedProviderDetail = await saveProvider({
        provider: validated.provider,
        data: validated.payload,
        etag: providerEtag,
      });
      nextProviderEtag = savedProviderDetail.etag;
      providerOutcome = "saved";
      providerDetailMessage = SETTINGS_TEXT_COPY.G17;
    } catch (error: unknown) {
      const classified = classifyFailure(error);
      return {
        ok: false,
        overallKind: classified.kind,
        providerOutcome: "failed",
        credentialOutcome:
          credentialDecision.action === "send" ? "unsubmitted" : "skipped",
        message: classified.message,
        providerDetailMessage: SETTINGS_TEXT_COPY["save.field-failed"],
        credentialDetailMessage:
          credentialDecision.action === "send"
            ? SETTINGS_TEXT_COPY["save.field-unsubmitted"]
            : "留空未提交",
        clearSecret: false,
      };
    }
  }

  if (credentialDecision.action === "skip") {
    return {
      ok: true,
      overallKind: "success",
      providerOutcome,
      credentialOutcome: "skipped",
      message: SETTINGS_TEXT_COPY.G18,
      providerDetailMessage,
      credentialDetailMessage: "留空未修改",
      clearSecret: false,
      savedProviderDetail,
      nextProviderEtag,
    };
  }

  try {
    const savedCredential = await saveCredential({
      provider: targetProvider,
      value: credentialDecision.value,
      etag: credentialEtag,
    });
    return {
      ok: true,
      overallKind: "success",
      providerOutcome,
      credentialOutcome: "saved",
      message: SETTINGS_TEXT_COPY.G18,
      providerDetailMessage,
      credentialDetailMessage: SETTINGS_TEXT_COPY.G17,
      clearSecret: true,
      savedProviderDetail,
      savedCredential,
      nextProviderEtag,
      nextCredentialEtag: savedCredential.etag,
    };
  } catch (error: unknown) {
    const classified = classifyFailure(error);
    const isPartial = providerOutcome === "saved";
    const message = isPartial
      ? `${SETTINGS_TEXT_COPY["save.partial"]}\n${SETTINGS_TEXT_COPY["save.partial-message"]}`
      : classified.message;

    return {
      ok: false,
      overallKind: isPartial ? "partial" : classified.kind,
      providerOutcome,
      credentialOutcome: "failed",
      message,
      providerDetailMessage,
      credentialDetailMessage: SETTINGS_TEXT_COPY["save.field-failed"],
      clearSecret: false,
      savedProviderDetail,
      nextProviderEtag,
    };
  }
}

function getProtocolLabel(protocol: string): string {
  const key = `option.agent.providers.api.${protocol}` as SettingsTextCopyKey;
  return key in SETTINGS_TEXT_COPY ? SETTINGS_TEXT_COPY[key] : protocol;
}

function getModalityLabel(
  prefix: "option.agent.providers.defaultInput" | "option.agent.providers.models[].input",
  modality: InputModality,
): string {
  const key = `${prefix}.${modality}` as SettingsTextCopyKey;
  return SETTINGS_TEXT_COPY[key];
}

export type AgentProviderCardProps = {
  readonly registerDraftController?: CardRendererProps["registerDraftController"];
};

/** Settings card for managing DSH LLM providers, model catalogs, and credentials. */
export function AgentProviderCard({ registerDraftController }: AgentProviderCardProps) {
  const providersQuery = useAgentProviders();
  const items = useMemo(() => providersQuery.data?.items ?? [], [providersQuery.data]);
  const protocols = useMemo(
    () => providersQuery.data?.protocols ?? [],
    [providersQuery.data],
  );
  const defaultProtocol = protocols[0] ?? "";

  const [selectedProviderChoice, setSelectedProviderChoice] = useState<string | null>(null);
  const [isNewMode, setIsNewMode] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [secretValue, setSecretValue] = useState("");
  const [saveOutcome, setSaveOutcome] = useState<SaveExecutionResult | null>(null);
  const [draftSession, setDraftSession] = useState<{
    sourceKey: string;
    savedDraft: ProviderDraft;
    draft: ProviderDraft;
  } | null>(null);

  const effectiveSelectedProvider = useMemo(() => {
    if (isNewMode) {
      return null;
    }
    if (selectedProviderChoice && items.some((item) => item.provider === selectedProviderChoice)) {
      return selectedProviderChoice;
    }
    return items[0]?.provider ?? null;
  }, [isNewMode, items, selectedProviderChoice]);

  const detailQuery = useAgentProviderDetail(effectiveSelectedProvider);
  const credentialQuery = useAgentProviderCredential(effectiveSelectedProvider);
  const updateProviderMutation = useUpdateAgentProvider();
  const updateCredentialMutation = useUpdateAgentProviderCredential();

  const selectedListItem = useMemo(
    () => items.find((item) => item.provider === effectiveSelectedProvider) ?? null,
    [effectiveSelectedProvider, items],
  );
  const activeDetail = isNewMode ? null : (detailQuery.data ?? selectedListItem);
  const currentSourceKey = isNewMode
    ? "__new__"
    : `${effectiveSelectedProvider ?? "empty"}:${detailQuery.data?.etag ?? "list"}`;

  const derivedSavedDraft = useMemo(
    () => providerDetailToDraft(activeDetail, defaultProtocol),
    [activeDetail, defaultProtocol],
  );

  const activeSession =
    draftSession &&
    (isEditing || draftSession.sourceKey === currentSourceKey)
      ? draftSession
      : {
          sourceKey: currentSourceKey,
          savedDraft: derivedSavedDraft,
          draft: derivedSavedDraft,
        };

  const draft = activeSession.draft;
  const savedDraft = activeSession.savedDraft;
  const effectiveIsEditing = isEditing || (items.length === 0 && !isNewMode && !providersQuery.isPending && draftSession === null);

  const updateDraft = useCallback(
    (updater: (prev: ProviderDraft) => ProviderDraft) => {
      setDraftSession((prev) => {
        const base =
          prev && (isEditing || prev.sourceKey === currentSourceKey)
            ? prev
            : {
                sourceKey: currentSourceKey,
                savedDraft: derivedSavedDraft,
                draft: cloneProviderDraft(derivedSavedDraft),
              };
        return {
          ...base,
          draft: updater(base.draft),
        };
      });
    },
    [currentSourceKey, derivedSavedDraft, isEditing],
  );

  const targetProviderId = draft.provider.trim();
  const targetMatchesLoadedProvider =
    !isNewMode &&
    effectiveSelectedProvider !== null &&
    targetProviderId === effectiveSelectedProvider;
  const activeCredential = targetMatchesLoadedProvider ? credentialQuery.data : undefined;
  const isReadonlyCredential = activeCredential?.writable === false;

  const isDirty = useMemo(() => {
    if (secretValue.length > 0) {
      return true;
    }
    if (!effectiveIsEditing) {
      return false;
    }
    return isNewMode
      ? !areProviderDraftsEqual(draft, providerDetailToDraft(null, defaultProtocol))
      : !areProviderDraftsEqual(draft, savedDraft);
  }, [defaultProtocol, draft, effectiveIsEditing, isNewMode, savedDraft, secretValue.length]);

  const handleStartEdit = useCallback(() => {
    const snapshot = cloneProviderDraft(derivedSavedDraft);
    setDraftSession({
      sourceKey: currentSourceKey,
      savedDraft: snapshot,
      draft: cloneProviderDraft(snapshot),
    });
    setSecretValue("");
    setSaveOutcome(null);
    setIsEditing(true);
  }, [currentSourceKey, derivedSavedDraft]);

  const handleCancel = useCallback(() => {
    const cancelled = createCancelState(savedDraft);
    if (isNewMode) {
      setDraftSession(null);
    } else {
      setDraftSession({
        sourceKey: currentSourceKey,
        savedDraft: cloneProviderDraft(savedDraft),
        draft: cancelled.draft,
      });
    }
    setSecretValue(cancelled.secretValue);
    setSaveOutcome(null);
    setIsNewMode(false);
    setIsEditing(cancelled.isEditing);
  }, [currentSourceKey, isNewMode, savedDraft]);

  const handleSelectProvider = useCallback(
    (value: string) => {
      setSaveOutcome(null);
      setSecretValue("");
      if (value === "__new__") {
        const blank = providerDetailToDraft(null, defaultProtocol);
        setIsNewMode(true);
        setSelectedProviderChoice(null);
        setDraftSession({
          sourceKey: "__new__",
          savedDraft: cloneProviderDraft(blank),
          draft: cloneProviderDraft(blank),
        });
        setIsEditing(true);
        return;
      }
      setIsNewMode(false);
      setSelectedProviderChoice(value);
      setDraftSession(null);
      setIsEditing(false);
    },
    [defaultProtocol],
  );

  const handleSave = useCallback(async (): Promise<boolean> => {
    const isCreatingProvider =
      isNewMode || items.length === 0 || !targetMatchesLoadedProvider;
    const providerEtag = isCreatingProvider
      ? providersQuery.data?.etag ?? null
      : detailQuery.data?.etag ?? null;
    const credentialEtag = targetMatchesLoadedProvider
      ? credentialQuery.data?.etag ?? null
      : null;

    const result = await executeProviderCardSave({
      draft,
      savedDraft,
      isNewProvider: isCreatingProvider,
      secretValue,
      credentialWritable: !isReadonlyCredential,
      providerEtag,
      credentialEtag,
      allowedProtocols: protocols,
      saveProvider: (input) => updateProviderMutation.mutateAsync(input),
      saveCredential: (input) => updateCredentialMutation.mutateAsync(input),
    });

    setSaveOutcome(result);

    if (result.clearSecret) {
      setSecretValue("");
    }

    if (result.savedProviderDetail) {
      const nextSaved = providerDetailToDraft(
        result.savedProviderDetail,
        defaultProtocol,
      );
      setIsNewMode(false);
      setSelectedProviderChoice(result.savedProviderDetail.provider);
      setDraftSession({
        sourceKey: `${result.savedProviderDetail.provider}:${result.savedProviderDetail.etag}`,
        savedDraft: cloneProviderDraft(nextSaved),
        draft: cloneProviderDraft(nextSaved),
      });
    }

    if (result.ok) {
      setIsEditing(false);
    }

    return result.ok;
  }, [
    credentialQuery.data?.etag,
    defaultProtocol,
    detailQuery.data?.etag,
    draft,
    isNewMode,
    isReadonlyCredential,
    items.length,
    protocols,
    providersQuery.data?.etag,
    savedDraft,
    secretValue,
    targetMatchesLoadedProvider,
    updateCredentialMutation,
    updateProviderMutation,
  ]);

  useEffect(() => {
    if (!registerDraftController) {
      return undefined;
    }
    return registerDraftController({
      cardId: "agent-provider",
      isDirty,
      save: handleSave,
      discard: handleCancel,
    });
  }, [handleCancel, handleSave, isDirty, registerDraftController]);

  const isSaving =
    updateProviderMutation.isPending || updateCredentialMutation.isPending;

  const credentialStatusText = !targetProviderId
    ? SETTINGS_TEXT_COPY["provider.credential-unbound"]
    : targetMatchesLoadedProvider && credentialQuery.isPending && !activeCredential
      ? SETTINGS_TEXT_COPY["settings.loading"]
      : targetMatchesLoadedProvider && credentialQuery.isError
        ? SETTINGS_TEXT_COPY["settings.load-failed"]
        : activeCredential?.configured
          ? SETTINGS_TEXT_COPY["credential.configured"]
          : SETTINGS_TEXT_COPY["credential.empty"];

  const protocolOptions = useMemo(() => {
    const set = new Set(protocols);
    if (draft.api && !set.has(draft.api)) {
      return [...protocols, draft.api];
    }
    return protocols;
  }, [draft.api, protocols]);

  if (providersQuery.isPending && !providersQuery.data) {
    return (
      <article
        className={styles.card}
        data-card-id="agent-provider"
        data-card-availability="available"
      >
        <div className={styles.cardHead}>
          <h3 className={styles.cardTitle}>
            {SETTINGS_TEXT_COPY["card.agent-provider.title"]}
          </h3>
        </div>
        <p className={styles.cardDescription}>
          <CopyText text={SETTINGS_TEXT_COPY["card.agent-provider.description"]} />
        </p>
        <div className={styles.loadingBox} role="status">
          <span className={styles.statusText}>
            {SETTINGS_TEXT_COPY["settings.loading"]}
          </span>
        </div>
      </article>
    );
  }

  if (providersQuery.isError) {
    return (
      <article
        className={styles.card}
        data-card-id="agent-provider"
        data-card-availability="available"
      >
        <div className={styles.cardHead}>
          <h3 className={styles.cardTitle}>
            {SETTINGS_TEXT_COPY["card.agent-provider.title"]}
          </h3>
        </div>
        <p className={styles.cardDescription}>
          <CopyText text={SETTINGS_TEXT_COPY["card.agent-provider.description"]} />
        </p>
        <div className={styles.errorBox} role="alert">
          <span className={styles.statusError}>
            {SETTINGS_TEXT_COPY["settings.load-failed"]}
          </span>
          <button
            type="button"
            className={styles.reloadBtn}
            onClick={() => {
              observePromise(providersQuery.refetch());
              if (effectiveSelectedProvider) {
                observePromise(detailQuery.refetch());
                observePromise(credentialQuery.refetch());
              }
            }}
          >
            {SETTINGS_TEXT_COPY["settings.reload"]}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      className={styles.card}
      data-card-id="agent-provider"
      data-card-availability="available"
    >
      <div className={styles.cardHead}>
        <div>
          <h3 className={styles.cardTitle}>
            {SETTINGS_TEXT_COPY["card.agent-provider.title"]}
          </h3>
        </div>
        <button
          type="button"
          className={styles.secondaryBtn}
          data-provider-edit
          aria-expanded={effectiveIsEditing}
          aria-controls="provider-editor"
          hidden={effectiveIsEditing}
          onClick={handleStartEdit}
        >
          {SETTINGS_TEXT_COPY["provider.edit"]}
        </button>
      </div>

      <p className={styles.cardDescription}>
        <CopyText text={SETTINGS_TEXT_COPY["card.agent-provider.description"]} />
      </p>

      {items.length > 0 ? (
        <div className={styles.field} style={{ marginBottom: 14 }}>
          <label className={styles.fieldLabel} htmlFor="provider-selector">
            {SETTINGS_FIELD_COPY["agent.providers.provider"].label}
          </label>
          <div className={styles.control}>
            <select
              id="provider-selector"
              className={styles.selectInput}
              value={isNewMode ? "__new__" : (effectiveSelectedProvider ?? "")}
              disabled={effectiveIsEditing}
              onChange={(event) => handleSelectProvider(event.target.value)}
            >
              {items.map((item) => (
                <option key={item.provider} value={item.provider}>
                  {item.displayName
                    ? `${item.displayName} (${item.provider})`
                    : item.provider}
                </option>
              ))}
              <option value="__new__">新增提供方</option>
            </select>
          </div>
        </div>
      ) : null}

      <div
        className={styles.metaRow}
        data-field-key="agent.credentials.provider"
        data-field-kind="context"
        role="group"
        aria-label={SETTINGS_FIELD_COPY["agent.credentials.provider"].label}
        style={{ marginBottom: 16 }}
      >
        <span>{SETTINGS_FIELD_COPY["agent.credentials.provider"].label}：</span>
        <code data-provider-target>
          {targetProviderId || SETTINGS_TEXT_COPY["provider.credential-unbound"]}
        </code>
        <span data-secret-state role="status">
          {credentialStatusText}
        </span>
      </div>

      {!effectiveIsEditing && activeDetail ? (
        <div
          className={styles.metaRow}
          data-provider-summary
          style={{ marginBottom: 12 }}
        >
          {activeDetail.displayName ? (
            <span>
              {SETTINGS_FIELD_COPY["agent.providers.displayName"].label}：
              {activeDetail.displayName}
            </span>
          ) : null}
          {activeDetail.baseURL ? (
            <span>
              {SETTINGS_FIELD_COPY["agent.providers.baseURL"].label}：
              {activeDetail.baseURL}
            </span>
          ) : null}
          {activeDetail.api ? (
            <span>
              {SETTINGS_FIELD_COPY["agent.providers.api"].label}：
              {getProtocolLabel(activeDetail.api)}
            </span>
          ) : null}
          <span>
            {SETTINGS_TEXT_COPY["provider.models-title"]}：
            {activeDetail.models?.length ?? 0}
          </span>
        </div>
      ) : null}

      <div id="provider-editor" hidden={!effectiveIsEditing}>
        <div
          className={styles.field}
          data-field-key="agent.credentials.value"
          data-field-kind="password"
          style={{ marginBottom: 16 }}
        >
          <div className={styles.fieldText}>
            <div className={styles.secretHeading}>
              <label
                className={styles.fieldLabel}
                htmlFor="provider-credential-value"
              >
                {SETTINGS_FIELD_COPY["agent.credentials.value"].label}
              </label>
              <span
                className={styles.secretState}
                id="provider-credential-value-secret-status"
                role="status"
              >
                {credentialStatusText}
              </span>
            </div>
            <p className={styles.fieldHelp} id="provider-credential-value-help">
              <CopyText
                text={SETTINGS_FIELD_COPY["agent.credentials.value"].description}
              />
            </p>
            {isReadonlyCredential ? (
              <p className={styles.statusText} role="status">
                {SETTINGS_TEXT_COPY["credential.readonly"]}
              </p>
            ) : null}
          </div>
          <div className={styles.control}>
            <input
              id="provider-credential-value"
              type="password"
              className={styles.textInput}
              autoComplete="off"
              value={secretValue}
              placeholder={SETTINGS_TEXT_COPY["secret.placeholder"]}
              disabled={!targetProviderId || isReadonlyCredential || isSaving}
              aria-describedby="provider-credential-value-help provider-credential-value-secret-status"
              onChange={(event) => setSecretValue(event.target.value)}
            />
          </div>
        </div>

        <details open style={{ borderTop: "1px solid var(--settings-border)", paddingTop: 12 }}>
          <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 15, marginBottom: 12 }}>
            {SETTINGS_TEXT_COPY["provider.custom-settings"]}
          </summary>
          <div className={styles.fields} style={{ marginBottom: 16 }}>
            <div className={styles.field} data-field-key="agent.providers.displayName">
              <div className={styles.fieldText}>
                <label className={styles.fieldLabel} htmlFor="provider-display-name">
                  {SETTINGS_FIELD_COPY["agent.providers.displayName"].label}
                </label>
                <p className={styles.fieldHelp} id="provider-display-name-help">
                  <CopyText
                    text={SETTINGS_FIELD_COPY["agent.providers.displayName"].description}
                  />
                </p>
              </div>
              <div className={styles.control}>
                <input
                  id="provider-display-name"
                  type="text"
                  className={styles.textInput}
                  value={draft.displayName}
                  placeholder="例如：我的模型服务"
                  aria-describedby="provider-display-name-help"
                  onChange={(event) =>
                    updateDraft((prev) => ({
                      ...prev,
                      displayName: event.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className={styles.field} data-field-key="agent.providers.baseURL">
              <div className={styles.fieldText}>
                <label className={styles.fieldLabel} htmlFor="provider-base-url">
                  {SETTINGS_FIELD_COPY["agent.providers.baseURL"].label}
                </label>
                <p className={styles.fieldHelp} id="provider-base-url-help">
                  <CopyText
                    text={SETTINGS_FIELD_COPY["agent.providers.baseURL"].description}
                  />
                </p>
              </div>
              <div className={styles.control}>
                <input
                  id="provider-base-url"
                  type="text"
                  className={styles.textInput}
                  value={draft.baseURL}
                  placeholder={SETTINGS_TEXT_COPY["placeholder.agent.providers.baseURL"]}
                  aria-describedby="provider-base-url-help"
                  onChange={(event) =>
                    updateDraft((prev) => ({
                      ...prev,
                      baseURL: event.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div
              className={`${styles.field} ${styles.fieldWide}`}
              data-field-key="agent.providers.api"
            >
              <div className={styles.fieldText}>
                <span className={styles.fieldLabel} id="provider-api-label">
                  {SETTINGS_FIELD_COPY["agent.providers.api"].label}
                </span>
                <p className={styles.fieldHelp} id="provider-api-help">
                  <CopyText text={SETTINGS_FIELD_COPY["agent.providers.api"].description} />
                </p>
              </div>
              <div className={styles.control}>
                <div
                  className={styles.segmented}
                  role="radiogroup"
                  aria-labelledby="provider-api-label"
                  aria-describedby="provider-api-help"
                >
                  {protocolOptions.map((protocol) => (
                    <label key={protocol} className={styles.segment}>
                      <input
                        type="radio"
                        name="agent-provider-api"
                        value={protocol}
                        checked={draft.api === protocol}
                        onChange={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            api: protocol,
                          }))
                        }
                      />
                      <span className={styles.segmentLabel}>
                        {getProtocolLabel(protocol)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </details>

        <details style={{ borderTop: "1px solid var(--settings-border)", paddingTop: 12 }}>
          <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 15, marginBottom: 12 }}>
            {SETTINGS_TEXT_COPY["provider.advanced-settings"]}
          </summary>
          <div className={styles.fields} style={{ marginBottom: 16 }}>
            <div
              className={`${styles.field} ${styles.fieldWide}`}
              data-field-key="agent.providers.provider"
            >
              <div className={styles.fieldText}>
                <label className={styles.fieldLabel} htmlFor="provider-id">
                  {SETTINGS_FIELD_COPY["agent.providers.provider"].label}
                </label>
                <p className={styles.fieldHelp} id="provider-id-help">
                  <CopyText
                    text={SETTINGS_FIELD_COPY["agent.providers.provider"].description}
                  />
                </p>
              </div>
              <div className={styles.control}>
                <input
                  id="provider-id"
                  type="text"
                  className={styles.textInput}
                  autoComplete="off"
                  value={draft.provider}
                  placeholder="例如：my-provider"
                  aria-describedby="provider-id-help"
                  onChange={(event) =>
                    updateDraft((prev) => ({
                      ...prev,
                      provider: event.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className={styles.field} data-field-key="agent.providers.defaultContextWindow">
              <div className={styles.fieldText}>
                <label
                  className={styles.fieldLabel}
                  htmlFor="provider-default-context-window"
                >
                  {SETTINGS_FIELD_COPY["agent.providers.defaultContextWindow"].label}
                </label>
                <p
                  className={styles.fieldHelp}
                  id="provider-default-context-window-help"
                >
                  <CopyText
                    text={
                      SETTINGS_FIELD_COPY["agent.providers.defaultContextWindow"]
                        .description
                    }
                  />
                </p>
              </div>
              <div className={styles.control}>
                <input
                  id="provider-default-context-window"
                  type="number"
                  className={styles.numberInput}
                  value={draft.defaultContextWindow}
                  placeholder="例如：128000"
                  aria-describedby="provider-default-context-window-help"
                  onChange={(event) =>
                    updateDraft((prev) => ({
                      ...prev,
                      defaultContextWindow: event.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className={styles.field} data-field-key="agent.providers.defaultMaxTokens">
              <div className={styles.fieldText}>
                <label
                  className={styles.fieldLabel}
                  htmlFor="provider-default-max-tokens"
                >
                  {SETTINGS_FIELD_COPY["agent.providers.defaultMaxTokens"].label}
                </label>
                <p
                  className={styles.fieldHelp}
                  id="provider-default-max-tokens-help"
                >
                  <CopyText
                    text={
                      SETTINGS_FIELD_COPY["agent.providers.defaultMaxTokens"]
                        .description
                    }
                  />
                </p>
              </div>
              <div className={styles.control}>
                <input
                  id="provider-default-max-tokens"
                  type="number"
                  className={styles.numberInput}
                  value={draft.defaultMaxTokens}
                  placeholder="例如：8192"
                  aria-describedby="provider-default-max-tokens-help"
                  onChange={(event) =>
                    updateDraft((prev) => ({
                      ...prev,
                      defaultMaxTokens: event.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div
              className={`${styles.field} ${styles.fieldWide}`}
              data-field-key="agent.providers.defaultInput"
            >
              <div className={styles.fieldText}>
                <span className={styles.fieldLabel} id="provider-default-input-label">
                  {SETTINGS_FIELD_COPY["agent.providers.defaultInput"].label}
                </span>
                <p className={styles.fieldHelp} id="provider-default-input-help">
                  <CopyText
                    text={
                      SETTINGS_FIELD_COPY["agent.providers.defaultInput"].description
                    }
                  />
                </p>
              </div>
              <div
                className={styles.control}
                role="group"
                aria-labelledby="provider-default-input-label"
                aria-describedby="provider-default-input-help"
                style={{ display: "flex", flexWrap: "wrap", gap: 16 }}
              >
                {MODALITIES.map((modality) => {
                  const checked = draft.defaultInput.includes(modality);
                  return (
                    <label
                      key={modality}
                      style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44 }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => {
                          const nextChecked = event.target.checked;
                          updateDraft((prev) => {
                            const next = nextChecked
                              ? [...prev.defaultInput, modality]
                              : prev.defaultInput.filter((item) => item !== modality);
                            return {
                              ...prev,
                              defaultInput: normalizeModalities(next),
                            };
                          });
                        }}
                      />
                      <span>
                        {getModalityLabel("option.agent.providers.defaultInput", modality)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className={styles.field} data-field-key="agent.providers.timeoutMs">
              <div className={styles.fieldText}>
                <label className={styles.fieldLabel} htmlFor="provider-timeout-ms">
                  {SETTINGS_FIELD_COPY["agent.providers.timeoutMs"].label}
                </label>
                <p className={styles.fieldHelp} id="provider-timeout-ms-help">
                  <CopyText
                    text={SETTINGS_FIELD_COPY["agent.providers.timeoutMs"].description}
                  />
                </p>
              </div>
              <div className={styles.control}>
                <input
                  id="provider-timeout-ms"
                  type="number"
                  className={styles.numberInput}
                  value={draft.timeoutMs}
                  placeholder="例如：60000"
                  aria-describedby="provider-timeout-ms-help"
                  onChange={(event) =>
                    updateDraft((prev) => ({
                      ...prev,
                      timeoutMs: event.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className={styles.field} data-field-key="agent.providers.streamIdleTimeoutMs">
              <div className={styles.fieldText}>
                <label
                  className={styles.fieldLabel}
                  htmlFor="provider-stream-idle-timeout-ms"
                >
                  {SETTINGS_FIELD_COPY["agent.providers.streamIdleTimeoutMs"].label}
                </label>
                <p
                  className={styles.fieldHelp}
                  id="provider-stream-idle-timeout-ms-help"
                >
                  <CopyText
                    text={
                      SETTINGS_FIELD_COPY["agent.providers.streamIdleTimeoutMs"]
                        .description
                    }
                  />
                </p>
              </div>
              <div className={styles.control}>
                <input
                  id="provider-stream-idle-timeout-ms"
                  type="number"
                  className={styles.numberInput}
                  value={draft.streamIdleTimeoutMs}
                  placeholder="例如：30000"
                  aria-describedby="provider-stream-idle-timeout-ms-help"
                  onChange={(event) =>
                    updateDraft((prev) => ({
                      ...prev,
                      streamIdleTimeoutMs: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </details>

        <section
          data-field-key="agent.providers.models"
          role="group"
          aria-labelledby="provider-models-title"
          aria-describedby="provider-models-help"
          style={{
            borderTop: "1px solid var(--settings-border)",
            paddingTop: 14,
            marginTop: 6,
          }}
        >
          <div style={{ marginBottom: 8 }}>
            <h4 id="provider-models-title" style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>
              {SETTINGS_TEXT_COPY["provider.models-title"]}
            </h4>
            <p className={styles.fieldHelp} id="provider-models-help">
              <CopyText
                text={SETTINGS_FIELD_COPY["agent.providers.models"].description}
              />
            </p>
          </div>

          {draft.models.length === 0 ? (
            <p className={styles.statusText} data-model-empty>
              {SETTINGS_TEXT_COPY["provider.models-empty"]}
            </p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {draft.models.map((model, index) => (
                <ModelRowEditor
                  key={model.rowId}
                  model={model}
                  index={index}
                  onChange={(updater) =>
                    updateDraft((prev) => updateModelRow(prev, model.rowId, updater))
                  }
                  onToggleExpand={() =>
                    updateDraft((prev) => toggleModelExpanded(prev, model.rowId))
                  }
                  onRemove={() =>
                    updateDraft((prev) => removeModelRow(prev, model.rowId))
                  }
                />
              ))}
            </div>
          )}

          <button
            type="button"
            className={styles.addBtn}
            onClick={() => updateDraft(addModelRow)}
          >
            {SETTINGS_TEXT_COPY["model.add"]}
          </button>
        </section>

        {saveOutcome ? (
          <div
            role="status"
            style={{ marginTop: 14 }}
            className={saveOutcome.ok ? styles.statusText : styles.statusError}
          >
            <div>
              <CopyText text={saveOutcome.message} />
            </div>
            <div className={styles.metaRow}>
              <span>提供方定义：{saveOutcome.providerDetailMessage}</span>
              <span>提供方凭据：{saveOutcome.credentialDetailMessage}</span>
            </div>
          </div>
        ) : null}

        <footer className={styles.cardFooter}>
          <button
            type="button"
            className={styles.secondaryBtn}
            data-provider-cancel
            disabled={isSaving}
            onClick={handleCancel}
          >
            {SETTINGS_TEXT_COPY["provider.cancel"]}
          </button>
          <button
            type="button"
            className={styles.saveBtn}
            data-provider-save
            disabled={isSaving}
            onClick={() => {
              observePromise(handleSave());
            }}
          >
            {isSaving
              ? SETTINGS_TEXT_COPY["save.pending"]
              : SETTINGS_TEXT_COPY["settings.save"]}
          </button>
        </footer>
      </div>
    </article>
  );
}

type ModelRowEditorProps = {
  readonly model: ModelRowDraft;
  readonly index: number;
  readonly onChange: (updater: (model: ModelRowDraft) => ModelRowDraft) => void;
  readonly onToggleExpand: () => void;
  readonly onRemove: () => void;
};

function ModelRowEditor({
  model,
  index,
  onChange,
  onToggleExpand,
  onRemove,
}: ModelRowEditorProps) {
  const ordinal = index + 1;
  const rowId = model.rowId;
  const detailsId = `${rowId}-details`;
  const titleId = `${rowId}-title`;

  return (
    <div
      data-model-row-id={rowId}
      data-model-index={index}
      role="group"
      aria-labelledby={titleId}
      style={{
        borderTop: "1px solid var(--settings-border)",
        paddingTop: 12,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <h5 id={titleId} style={{ margin: 0, fontSize: 13.5, fontWeight: 600 }}>
          {formatModelEntryTitle(ordinal)}
        </h5>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className={styles.secondaryBtn}
            aria-expanded={model.expanded}
            aria-controls={detailsId}
            aria-label={
              model.expanded
                ? SETTINGS_TEXT_COPY["provider.model-collapse"]
                : SETTINGS_TEXT_COPY["provider.model-expand"]
            }
            onClick={onToggleExpand}
          >
            {model.expanded
              ? SETTINGS_TEXT_COPY["provider.model-collapse"]
              : SETTINGS_TEXT_COPY["provider.model-expand"]}
          </button>
          <button
            type="button"
            className={styles.removeBtn}
            aria-label={`${SETTINGS_TEXT_COPY["model.remove"]} ${ordinal}`}
            onClick={onRemove}
          >
            ×
          </button>
        </div>
      </div>

      <div className={styles.fields}>
        <div className={styles.field}>
          <div className={styles.fieldText}>
            <label className={styles.fieldLabel} htmlFor={`${rowId}-id`}>
              {SETTINGS_FIELD_COPY["agent.providers.models[].id"].label}
            </label>
            <p className={styles.fieldHelp} id={`${rowId}-id-help`}>
              <CopyText
                text={SETTINGS_FIELD_COPY["agent.providers.models[].id"].description}
              />
            </p>
          </div>
          <div className={styles.control}>
            <input
              id={`${rowId}-id`}
              type="text"
              className={styles.textInput}
              value={model.id}
              placeholder={SETTINGS_TEXT_COPY["placeholder.agent.providers.models[].id"]}
              aria-describedby={`${rowId}-id-help`}
              onChange={(event) =>
                onChange((prev) => ({ ...prev, id: event.target.value }))
              }
            />
          </div>
        </div>

        <div className={styles.field}>
          <div className={styles.fieldText}>
            <label className={styles.fieldLabel} htmlFor={`${rowId}-name`}>
              {SETTINGS_FIELD_COPY["agent.providers.models[].name"].label}
            </label>
            <p className={styles.fieldHelp} id={`${rowId}-name-help`}>
              <CopyText
                text={SETTINGS_FIELD_COPY["agent.providers.models[].name"].description}
              />
            </p>
          </div>
          <div className={styles.control}>
            <input
              id={`${rowId}-name`}
              type="text"
              className={styles.textInput}
              value={model.name}
              placeholder={SETTINGS_TEXT_COPY["placeholder.agent.providers.models[].name"]}
              aria-describedby={`${rowId}-name-help`}
              onChange={(event) =>
                onChange((prev) => ({ ...prev, name: event.target.value }))
              }
            />
          </div>
        </div>
      </div>

      <div
        id={detailsId}
        hidden={!model.expanded}
        style={{
          marginTop: 12,
          paddingTop: 12,
          borderTop: "1px dashed var(--settings-border)",
          display: "grid",
          gap: 12,
        }}
      >
        <div className={styles.fields}>
          <div className={styles.field}>
            <div className={styles.fieldText}>
              <label className={styles.fieldLabel} htmlFor={`${rowId}-contextWindow`}>
                {SETTINGS_FIELD_COPY["agent.providers.models[].contextWindow"].label}
              </label>
              <p className={styles.fieldHelp} id={`${rowId}-contextWindow-help`}>
                <CopyText
                  text={
                    SETTINGS_FIELD_COPY["agent.providers.models[].contextWindow"]
                      .description
                  }
                />
              </p>
            </div>
            <div className={styles.control}>
              <input
                id={`${rowId}-contextWindow`}
                type="number"
                className={styles.numberInput}
                value={model.contextWindow}
                placeholder="例如：128000"
                aria-describedby={`${rowId}-contextWindow-help`}
                onChange={(event) =>
                  onChange((prev) => ({ ...prev, contextWindow: event.target.value }))
                }
              />
            </div>
          </div>

          <div className={styles.field}>
            <div className={styles.fieldText}>
              <label className={styles.fieldLabel} htmlFor={`${rowId}-maxTokens`}>
                {SETTINGS_FIELD_COPY["agent.providers.models[].maxTokens"].label}
              </label>
              <p className={styles.fieldHelp} id={`${rowId}-maxTokens-help`}>
                <CopyText
                  text={
                    SETTINGS_FIELD_COPY["agent.providers.models[].maxTokens"]
                      .description
                  }
                />
              </p>
            </div>
            <div className={styles.control}>
              <input
                id={`${rowId}-maxTokens`}
                type="number"
                className={styles.numberInput}
                value={model.maxTokens}
                placeholder="例如：8192"
                aria-describedby={`${rowId}-maxTokens-help`}
                onChange={(event) =>
                  onChange((prev) => ({ ...prev, maxTokens: event.target.value }))
                }
              />
            </div>
          </div>

          <div className={`${styles.field} ${styles.fieldWide}`}>
            <div className={styles.fieldText}>
              <span className={styles.fieldLabel} id={`${rowId}-input-label`}>
                {SETTINGS_FIELD_COPY["agent.providers.models[].input"].label}
              </span>
              <p className={styles.fieldHelp} id={`${rowId}-input-help`}>
                <CopyText
                  text={
                    SETTINGS_FIELD_COPY["agent.providers.models[].input"].description
                  }
                />
              </p>
            </div>
            <div
              className={styles.control}
              role="group"
              aria-labelledby={`${rowId}-input-label`}
              aria-describedby={`${rowId}-input-help`}
              style={{ display: "flex", flexWrap: "wrap", gap: 16 }}
            >
              {MODALITIES.map((modality) => {
                const checked = model.input.includes(modality);
                return (
                  <label
                    key={modality}
                    htmlFor={`${rowId}-input-${modality}`}
                    style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44 }}
                  >
                    <input
                      id={`${rowId}-input-${modality}`}
                      type="checkbox"
                      name={`${rowId}-input`}
                      checked={checked}
                      onChange={(event) => {
                        const nextChecked = event.target.checked;
                        onChange((prev) => {
                          const next = nextChecked
                            ? [...prev.input, modality]
                            : prev.input.filter((item) => item !== modality);
                          return {
                            ...prev,
                            input: normalizeModalities(next),
                          };
                        });
                      }}
                    />
                    <span>
                      {getModalityLabel("option.agent.providers.models[].input", modality)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <ReasoningEffortsEditor model={model} onChange={onChange} />
      </div>
    </div>
  );
}

function ReasoningEffortsEditor({
  model,
  onChange,
}: {
  readonly model: ModelRowDraft;
  readonly onChange: (updater: (model: ModelRowDraft) => ModelRowDraft) => void;
}) {
  const rowId = model.rowId;
  const modeOptions: ReadonlyArray<{ mode: ReasoningMode; label: string }> = [
    { mode: "unset", label: "未配置" },
    { mode: "disabled", label: "禁用" },
    { mode: "enabled", label: SETTINGS_TEXT_COPY["provider.reasoning-enabled"] },
  ];

  return (
    <div
      role="group"
      aria-labelledby={`${rowId}-reasoning-label`}
      aria-describedby={`${rowId}-reasoning-help`}
      style={{
        paddingTop: 10,
        borderTop: "1px dashed var(--settings-border)",
        display: "grid",
        gap: 10,
      }}
    >
      <div className={styles.fieldText}>
        <span className={styles.fieldLabel} id={`${rowId}-reasoning-label`}>
          {SETTINGS_FIELD_COPY["agent.providers.models[].reasoningEfforts"].label}
        </span>
        <p className={styles.fieldHelp} id={`${rowId}-reasoning-help`}>
          <CopyText
            text={
              SETTINGS_FIELD_COPY["agent.providers.models[].reasoningEfforts"]
                .description
            }
          />
        </p>
      </div>

      <div
        className={styles.segmented}
        role="radiogroup"
        aria-label={SETTINGS_FIELD_COPY["agent.providers.models[].reasoningEfforts"].label}
      >
        {modeOptions.map((option) => (
          <label key={option.mode} className={styles.segment}>
            <input
              type="radio"
              name={`${rowId}-reasoning-mode`}
              value={option.mode}
              checked={model.reasoningMode === option.mode}
              onChange={() =>
                onChange((prev) => setModelReasoningMode(prev, option.mode))
              }
            />
            <span className={styles.segmentLabel}>{option.label}</span>
          </label>
        ))}
      </div>

      {model.reasoningMode === "enabled" ? (
        <div style={{ display: "grid", gap: 8 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) 44px",
              gap: 8,
              fontSize: 12,
              color: "var(--settings-muted)",
            }}
          >
            <span>{SETTINGS_TEXT_COPY["provider.reasoning-level"]}</span>
            <span>{SETTINGS_TEXT_COPY["provider.reasoning-value"]}</span>
            <span />
          </div>

          {model.reasoningRows.map((effort, effortIndex) => (
            <div
              key={effort.rowId}
              data-reasoning-row-id={effort.rowId}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) 44px",
                gap: 8,
                alignItems: "center",
              }}
            >
              <div
                className={styles.segmented}
                role="radiogroup"
                aria-label={`${SETTINGS_TEXT_COPY["provider.reasoning-level"]} ${effortIndex + 1}`}
              >
                {THINKING_LEVELS.map((level) => (
                  <label key={level} className={styles.segment}>
                    <input
                      type="radio"
                      name={`${rowId}-${effort.rowId}-level`}
                      value={level}
                      checked={effort.level === level}
                      onChange={() =>
                        onChange((prev) => ({
                          ...prev,
                          reasoningRows: prev.reasoningRows.map((item) => {
                            if (item.rowId !== effort.rowId) {
                              return item;
                            }
                            const nextValue =
                              level === "off"
                                ? ""
                                : item.level === "off" || !item.value
                                  ? level
                                  : item.value;
                            return { ...item, level, value: nextValue };
                          }),
                        }))
                      }
                    />
                    <span className={styles.segmentLabel}>{level}</span>
                  </label>
                ))}
              </div>

              <input
                type="text"
                className={styles.textInput}
                value={effort.value}
                placeholder={
                  effort.level === "off"
                    ? SETTINGS_TEXT_COPY["provider.reasoning-off"]
                    : SETTINGS_TEXT_COPY["provider.reasoning-value"]
                }
                aria-label={`${SETTINGS_TEXT_COPY["provider.reasoning-value"]} ${effortIndex + 1}`}
                onChange={(event) => {
                  const nextVal = event.target.value;
                  onChange((prev) => ({
                    ...prev,
                    reasoningRows: prev.reasoningRows.map((item) =>
                      item.rowId === effort.rowId
                        ? { ...item, value: nextVal }
                        : item,
                    ),
                  }));
                }}
              />

              <button
                type="button"
                className={styles.removeBtn}
                aria-label={`${SETTINGS_TEXT_COPY["provider.reasoning-remove"]} ${effortIndex + 1}`}
                onClick={() =>
                  onChange((prev) =>
                    removeReasoningRowFromModel(prev, effort.rowId),
                  )
                }
              >
                ×
              </button>
            </div>
          ))}

          <div>
            <button
              type="button"
              className={styles.addBtn}
              onClick={() => onChange(addReasoningRowToModel)}
            >
              {SETTINGS_TEXT_COPY["provider.reasoning-add"]}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Register the agent-provider card renderer in the settings card registry. */
export function registerAgentProviderCard(): void {
  registerSettingsCard("agent-provider", (props) => (
    <AgentProviderCard registerDraftController={props.registerDraftController} />
  ));
}
