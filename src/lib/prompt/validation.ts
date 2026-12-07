import {
  SYSTEM_ONE_QUESTIONS,
  type SystemOnePromptFieldKey,
  type SystemOnePromptValues,
  type SystemOneQuestionId,
} from "@/lib/prompt/catalog";

export type PromptTextValidationResult = {
  readonly chars: number;
  readonly error: string | null;
};

/** Count Unicode code points so the editor count matches the persisted text. */
export function countUnicodeCodePoints(text: string): number {
  let count = 0;
  for (const character of text) {
    if (character) {
      count += 1;
    }
  }
  return count;
}

/**
 * Validate one prompt text field for non-blank content only. Prompt length
 * limits are owned by the backend, so any non-blank length is accepted here.
 */
export function validatePromptText(text: string): PromptTextValidationResult {
  return {
    chars: countUnicodeCodePoints(text),
    error: text.trim().length === 0 ? "请输入提示词内容" : null,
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
