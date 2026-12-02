import {
  SYSTEM_ONE_QUESTIONS,
  type SystemOnePromptFieldKey,
  type SystemOnePromptValues,
  type SystemOneQuestionId,
} from "@/lib/prompt/catalog";

export const CONTENT_TEXT_BUDGET = {
  maxChars: 12_000,
  maxUtf8Bytes: 36_000,
  maxEstimatedTokens: 6_000,
} as const;

export type PromptTextValidationResult = {
  readonly chars: number;
  readonly utf8Bytes: number;
  readonly estimatedTokens: number;
  readonly error: string | null;
};

const utf8Encoder = new TextEncoder();

/** Count Unicode code points to stay aligned with backend string length limits. */
export function countUnicodeCodePoints(text: string): number {
  let count = 0;
  for (const character of text) {
    if (character) {
      count += 1;
    }
  }
  return count;
}

/** Validate one prompt text field against emptiness and the 3D content budget. */
export function validatePromptText(text: string): PromptTextValidationResult {
  const chars = countUnicodeCodePoints(text);
  const utf8Bytes = utf8Encoder.encode(text).length;
  const estimatedTokens = Math.max(
    Math.floor((chars + 3) / 4),
    Math.floor((utf8Bytes + 2) / 3),
  );

  let error: string | null = null;
  if (text.trim().length === 0) {
    error = "请输入提示词内容";
  } else if (chars > CONTENT_TEXT_BUDGET.maxChars) {
    error = "已超出 12,000 字上限，请精简后再保存";
  } else if (utf8Bytes > CONTENT_TEXT_BUDGET.maxUtf8Bytes) {
    error = "已超出 36,000 字节上限，请精简后再保存";
  } else if (estimatedTokens > CONTENT_TEXT_BUDGET.maxEstimatedTokens) {
    error = "已超出估算 Token 上限，请精简后再保存";
  }

  return {
    chars,
    utf8Bytes,
    estimatedTokens,
    error,
  };
}

function someSystemOneQuestionField(
  questionId: SystemOneQuestionId,
  predicate: (fieldKey: SystemOnePromptFieldKey) => boolean,
): boolean {
  const spec = SYSTEM_ONE_QUESTIONS.find((item) => item.id === questionId);
  if (!spec) {
    return false;
  }

  if (predicate(spec.instructionKey)) {
    return true;
  }

  return spec.options.some((option) => predicate(option.fieldKey));
}

/** Return true if any of the 11 System One fields differs from the baseline. */
export function isSystemOneDirty(
  baseline: SystemOnePromptValues,
  draft: SystemOnePromptValues,
): boolean {
  return (
    Object.keys(baseline) as readonly SystemOnePromptFieldKey[]
  ).some((fieldKey) => draft[fieldKey] !== baseline[fieldKey]);
}

/** Return true if any field belonging to one System One question tab changed. */
export function isSystemOneQuestionDirty(
  questionId: SystemOneQuestionId,
  baseline: SystemOnePromptValues,
  draft: SystemOnePromptValues,
): boolean {
  return someSystemOneQuestionField(
    questionId,
    (fieldKey) => draft[fieldKey] !== baseline[fieldKey],
  );
}

/** Return true if any field belonging to one System One question tab fails validation. */
export function isSystemOneQuestionInvalid(
  questionId: SystemOneQuestionId,
  values: SystemOnePromptValues,
): boolean {
  return someSystemOneQuestionField(
    questionId,
    (fieldKey) => validatePromptText(values[fieldKey]).error !== null,
  );
}

/** Return the human-readable section title of the first invalid System One area. */
export function getFirstSystemOneErrorLocation(
  values: SystemOnePromptValues,
): string | null {
  if (validatePromptText(values.role_description).error !== null) {
    return "判定角色描述";
  }

  for (const question of SYSTEM_ONE_QUESTIONS) {
    if (isSystemOneQuestionInvalid(question.id, values)) {
      return question.title;
    }
  }

  return null;
}
