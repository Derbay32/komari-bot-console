import {
  type DshPromptResponse,
  type PromptResourceDetail,
  putDshPrompt,
  type PutDshPromptInput,
  putSystemOnePrompt,
  type PutSystemOnePromptInput,
} from "@/lib/hooks/use-prompts";
import {
  ApiError,
  isRevisionConflictError,
  isSessionExpiredError,
  isUnknownOutcomeError,
} from "@/lib/http/client";
import {
  type DshPromptKind,
  FIXED_PROMPT_AUDIT_REASON,
  PROMPT_CATEGORIES,
  type PromptCategoryId,
  type SystemOnePromptValues,
} from "@/lib/prompt/catalog";
import {
  getFirstSystemOneErrorLocation,
  isSystemOneDirty,
  validatePromptText,
} from "@/lib/prompt/validation";

export type PromptSaveOverallStatus =
  | "noop"
  | "saved"
  | "validation_error"
  | "revision_conflict"
  | "unknown"
  | "session_expired"
  | "failed";

export type PromptFooterFeedback = {
  readonly kind: "saved" | "reverted" | "error";
  readonly text: string;
  readonly canPullLatest: boolean;
};

export type PromptFooterStatusDisplay = {
  readonly text: string;
  readonly tone: "default" | "saved" | "error";
  readonly canPullLatest: boolean;
};

export type ExecuteDshPromptSaveOptions = {
  readonly kind: DshPromptKind;
  readonly baselineValue: string;
  readonly baselineEtag: string;
  readonly draftValue: string;
  readonly putPrompt?: (input: PutDshPromptInput) => Promise<DshPromptResponse>;
};

export type ExecuteDshPromptSaveResult = {
  readonly overallStatus: PromptSaveOverallStatus;
  readonly ok: boolean;
  readonly updatedPrompt: DshPromptResponse | null;
  readonly toastMessage: string | null;
  readonly footerFeedback: PromptFooterFeedback | null;
};

export type ExecuteSystemOnePromptSaveOptions = {
  readonly baselineValues: SystemOnePromptValues;
  readonly baselineRevision: number;
  readonly draftValues: SystemOnePromptValues;
  readonly putPrompt?: (
    input: PutSystemOnePromptInput,
  ) => Promise<PromptResourceDetail>;
};

export type ExecuteSystemOnePromptSaveResult = {
  readonly overallStatus: PromptSaveOverallStatus;
  readonly ok: boolean;
  readonly updatedDetail: PromptResourceDetail | null;
  readonly toastMessage: string | null;
  readonly footerFeedback: PromptFooterFeedback | null;
};

const CATEGORY_TITLES = new Map<PromptCategoryId, string>(
  PROMPT_CATEGORIES.map((category) => [category.id, category.title]),
);

function classifyPromptSaveError(error: unknown): {
  readonly overallStatus: Exclude<
    PromptSaveOverallStatus,
    "noop" | "saved" | "validation_error"
  >;
  readonly footerFeedback: PromptFooterFeedback;
} {
  if (isSessionExpiredError(error)) {
    return {
      overallStatus: "session_expired",
      footerFeedback: {
        kind: "error",
        text: "登录会话已过期，请重新登录后再保存。",
        canPullLatest: false,
      },
    };
  }

  if (isRevisionConflictError(error)) {
    return {
      overallStatus: "revision_conflict",
      footerFeedback: {
        kind: "error",
        text: "远端内容已被其他操作修改，当前草稿已保留，请先拉取最新内容核对。",
        canPullLatest: true,
      },
    };
  }

  if (isUnknownOutcomeError(error)) {
    return {
      overallStatus: "unknown",
      footerFeedback: {
        kind: "error",
        text: "保存结果未知（请求超时或连接异常），当前草稿已保留，请拉取最新内容核对后再决定是否重新提交。",
        canPullLatest: true,
      },
    };
  }

  if (
    error instanceof ApiError &&
    (error.status === 413 || error.code === "payload_too_large")
  ) {
    return {
      overallStatus: "failed",
      footerFeedback: {
        kind: "error",
        text: "提示词内容超出服务端单次传输上限（512 KiB），请精简后再保存。",
        canPullLatest: false,
      },
    };
  }

  // System One 422 responses carry a Chinese `detail` without this code, so
  // they keep flowing through the default branch below.
  if (
    error instanceof ApiError &&
    error.status === 422 &&
    error.code === "invalid_prompt"
  ) {
    return {
      overallStatus: "failed",
      footerFeedback: {
        kind: "error",
        text: "提示词内容无效（不可为空白或包含非法 Unicode 字符），请检查后再保存。",
        canPullLatest: false,
      },
    };
  }

  const message =
    error instanceof ApiError && error.message.trim()
      ? error.message.trim().slice(0, 200)
      : error instanceof Error && error.message.trim()
        ? error.message.trim().slice(0, 200)
        : "保存失败，请稍后重试。";

  return {
    overallStatus: "failed",
    footerFeedback: {
      kind: "error",
      text: message,
      canPullLatest: false,
    },
  };
}

async function executeValidatedPromptPut<T>({
  isDirty,
  validationError,
  toastMessage,
  executePut,
}: {
  readonly isDirty: boolean;
  readonly validationError: string | null;
  readonly toastMessage: string;
  readonly executePut: () => Promise<T>;
}): Promise<{
  readonly overallStatus: PromptSaveOverallStatus;
  readonly ok: boolean;
  readonly data: T | null;
  readonly toastMessage: string | null;
  readonly footerFeedback: PromptFooterFeedback | null;
}> {
  if (!isDirty) {
    return {
      overallStatus: "noop",
      ok: true,
      data: null,
      toastMessage: null,
      footerFeedback: null,
    };
  }

  if (validationError) {
    return {
      overallStatus: "validation_error",
      ok: false,
      data: null,
      toastMessage: null,
      footerFeedback: {
        kind: "error",
        text: validationError,
        canPullLatest: false,
      },
    };
  }

  try {
    const data = await executePut();
    return {
      overallStatus: "saved",
      ok: true,
      data,
      toastMessage,
      footerFeedback: {
        kind: "saved",
        text: `已保存 · ${FIXED_PROMPT_AUDIT_REASON}`,
        canPullLatest: false,
      },
    };
  } catch (error) {
    const failure = classifyPromptSaveError(error);
    return {
      overallStatus: failure.overallStatus,
      ok: false,
      data: null,
      toastMessage: null,
      footerFeedback: failure.footerFeedback,
    };
  }
}

/** Validate and save a DSH prompt (`chat` or `summary`) with ETag concurrency control. */
export async function executeDshPromptSave({
  kind,
  baselineValue,
  baselineEtag,
  draftValue,
  putPrompt = putDshPrompt,
}: ExecuteDshPromptSaveOptions): Promise<ExecuteDshPromptSaveResult> {
  const title = CATEGORY_TITLES.get(kind) ?? "提示词";
  const result = await executeValidatedPromptPut({
    isDirty: draftValue !== baselineValue,
    validationError: validatePromptText(draftValue).error,
    toastMessage: `已保存${title} · 变更原因：${FIXED_PROMPT_AUDIT_REASON}`,
    executePut: () =>
      putPrompt({
        kind,
        etag: baselineEtag,
        value: draftValue,
      }),
  });

  return {
    overallStatus: result.overallStatus,
    ok: result.ok,
    updatedPrompt: result.data,
    toastMessage: result.toastMessage,
    footerFeedback: result.footerFeedback,
  };
}

/** Validate and atomically save all 11 System One prompt columns. */
export async function executeSystemOnePromptSave({
  baselineValues,
  baselineRevision,
  draftValues,
  putPrompt = putSystemOnePrompt,
}: ExecuteSystemOnePromptSaveOptions): Promise<ExecuteSystemOnePromptSaveResult> {
  const errorLocation = getFirstSystemOneErrorLocation(draftValues);
  const title = CATEGORY_TITLES.get("decision") ?? "System One 判定提示词";
  const result = await executeValidatedPromptPut({
    isDirty: isSystemOneDirty(baselineValues, draftValues),
    validationError: errorLocation
      ? `「${errorLocation}」存在未完成内容，请检查后再保存`
      : null,
    toastMessage: `已保存 ${title} · 变更原因：${FIXED_PROMPT_AUDIT_REASON}`,
    executePut: () =>
      putPrompt({
        revision: baselineRevision,
        values: draftValues,
      }),
  });

  return {
    overallStatus: result.overallStatus,
    ok: result.ok,
    updatedDetail: result.data,
    toastMessage: result.toastMessage,
    footerFeedback: result.footerFeedback,
  };
}

/** Decide whether switching prompt category should prompt for unsaved drafts. */
export function evaluatePromptCategorySwitch(
  activeCategoryId: PromptCategoryId,
  targetCategoryId: PromptCategoryId,
  isCurrentDirty: boolean,
): {
  readonly shouldPrompt: boolean;
  readonly nextCategoryId: PromptCategoryId;
  readonly pendingCategoryId: PromptCategoryId | null;
} {
  if (targetCategoryId === activeCategoryId || !isCurrentDirty) {
    return {
      shouldPrompt: false,
      nextCategoryId: targetCategoryId,
      pendingCategoryId: null,
    };
  }

  return {
    shouldPrompt: true,
    nextCategoryId: activeCategoryId,
    pendingCategoryId: targetCategoryId,
  };
}

/** Save current category before switching; stay on current category if save fails. */
export async function executePromptCategorySwitchSave(
  activeCategoryId: PromptCategoryId,
  targetCategoryId: PromptCategoryId,
  saveCurrent: () => Promise<boolean>,
): Promise<{
  readonly switched: boolean;
  readonly nextCategoryId: PromptCategoryId;
}> {
  const ok = await saveCurrent();
  return {
    switched: ok,
    nextCategoryId: ok ? targetCategoryId : activeCategoryId,
  };
}

/** Compute the unified bottom status bar text, tone, and pull-latest visibility. */
export function resolvePromptFooterStatus({
  validationError,
  saveFeedback,
  isDirty,
}: {
  readonly validationError: string | null;
  readonly saveFeedback: PromptFooterFeedback | null;
  readonly isDirty: boolean;
}): PromptFooterStatusDisplay {
  const canPullLatest = Boolean(saveFeedback?.canPullLatest);

  if (validationError) {
    return {
      text: validationError,
      tone: "error",
      canPullLatest,
    };
  }

  if (saveFeedback?.kind === "error") {
    return {
      text: saveFeedback.text,
      tone: "error",
      canPullLatest: saveFeedback.canPullLatest,
    };
  }

  if (isDirty) {
    return {
      text: "有未保存更改",
      tone: "default",
      canPullLatest: false,
    };
  }

  if (saveFeedback) {
    return {
      text: saveFeedback.text,
      tone: "saved",
      canPullLatest: false,
    };
  }

  return {
    text: "",
    tone: "default",
    canPullLatest: false,
  };
}
