export const FIXED_PROMPT_AUDIT_REASON = "Console 手动改动" as const;
export const PROMPT_REQUEST_ID_PREFIX = "web-prompt" as const;
export const SYSTEM_ONE_RESOURCE_ID = "komari_decision" as const;

export type DshPromptKind = "chat" | "summary";
export type PromptCategoryId = DshPromptKind | "decision";

export type PromptCategoryMeta = {
  readonly id: PromptCategoryId;
  readonly title: string;
  readonly description: string;
};

export const PROMPT_CATEGORIES: readonly PromptCategoryMeta[] = [
  {
    id: "chat",
    title: "聊天系统提示词",
    description: "控制小鞠在群聊回复中的角色设定、语气风格与通用约束。",
  },
  {
    id: "summary",
    title: "群聊总结提示词",
    description: "控制群聊历史总结的提炼重点、结构风格与输出要求。",
  },
  {
    id: "decision",
    title: "System One 判定提示词",
    description: "配置 System One 模型的判定角色描述与三项判定问题规则。",
  },
];

export const SYSTEM_ONE_FIELD_NAMES = [
  "role_description",
  "reply_eligibility_instruction",
  "reply_eligibility_criteria_required",
  "reply_eligibility_criteria_optional",
  "reply_eligibility_criteria_silent",
  "retention_purpose_instruction",
  "retention_purpose_criteria_candidate",
  "retention_purpose_criteria_noise",
  "summary_request_instruction",
  "summary_request_criteria_true",
  "summary_request_criteria_false",
] as const;

export type SystemOnePromptFieldKey = (typeof SYSTEM_ONE_FIELD_NAMES)[number];

export type SystemOnePromptValues = Record<SystemOnePromptFieldKey, string>;

export type SystemOneQuestionId =
  | "reply_eligibility"
  | "retention_purpose"
  | "summary_request";

export type SystemOneOptionTone = "green" | "gold" | "gray" | "rose";

export type SystemOneOptionSpec = {
  readonly key: string;
  readonly fieldKey: SystemOnePromptFieldKey;
  readonly label: string;
  readonly dot: SystemOneOptionTone;
  readonly action: string;
  readonly rows: number;
};

export type SystemOneQuestionSpec = {
  readonly id: SystemOneQuestionId;
  readonly title: string;
  readonly tone: "green" | "gold" | "rose";
  readonly instructionKey: SystemOnePromptFieldKey;
  readonly instructionDesc: string;
  readonly criteriaTitle: string;
  readonly options: readonly SystemOneOptionSpec[];
};

export const SYSTEM_ONE_QUESTIONS: readonly SystemOneQuestionSpec[] = [
  {
    id: "reply_eligibility",
    title: "回应资格说明",
    tone: "green",
    instructionKey: "reply_eligibility_instruction",
    instructionDesc: "说明本题的判断目标与通用限制",
    criteriaTitle: "分类标准",
    options: [
      {
        key: "required",
        fieldKey: "reply_eligibility_criteria_required",
        label: "必须回应",
        dot: "green",
        action: "直接触发回复生成",
        rows: 4,
      },
      {
        key: "optional",
        fieldKey: "reply_eligibility_criteria_optional",
        label: "可选参与",
        dot: "gold",
        action: "按设定概率抽签回复",
        rows: 2,
      },
      {
        key: "silent",
        fieldKey: "reply_eligibility_criteria_silent",
        label: "保持静默",
        dot: "gray",
        action: "不触发主动回复",
        rows: 2,
      },
    ],
  },
  {
    id: "retention_purpose",
    title: "保留用途说明",
    tone: "gold",
    instructionKey: "retention_purpose_instruction",
    instructionDesc: "说明本题的判断目标与通用限制",
    criteriaTitle: "分类标准",
    options: [
      {
        key: "candidate",
        fieldKey: "retention_purpose_criteria_candidate",
        label: "记忆候选",
        dot: "green",
        action: "进入后续记忆整理流程",
        rows: 3,
      },
      {
        key: "noise",
        fieldKey: "retention_purpose_criteria_noise",
        label: "普通噪声",
        dot: "gray",
        action: "跳过记忆整理",
        rows: 2,
      },
    ],
  },
  {
    id: "summary_request",
    title: "群总结识别说明",
    tone: "rose",
    instructionKey: "summary_request_instruction",
    instructionDesc: "说明是非判断的问题本身与边界前提",
    criteriaTitle: "正反标准",
    options: [
      {
        key: "true",
        fieldKey: "summary_request_criteria_true",
        label: "触发群聊总结",
        dot: "rose",
        action: "判定为本群总结请求",
        rows: 3,
      },
      {
        key: "false",
        fieldKey: "summary_request_criteria_false",
        label: "非本群总结请求",
        dot: "gray",
        action: "不进入群聊总结流程",
        rows: 3,
      },
    ],
  },
];

/** Extract the canonical 11 System One prompt fields from a resource map. */
export function extractSystemOneValues(
  values?: Readonly<Record<string, string>>,
): SystemOnePromptValues {
  return {
    role_description: values?.role_description ?? "",
    reply_eligibility_instruction: values?.reply_eligibility_instruction ?? "",
    reply_eligibility_criteria_required:
      values?.reply_eligibility_criteria_required ?? "",
    reply_eligibility_criteria_optional:
      values?.reply_eligibility_criteria_optional ?? "",
    reply_eligibility_criteria_silent:
      values?.reply_eligibility_criteria_silent ?? "",
    retention_purpose_instruction: values?.retention_purpose_instruction ?? "",
    retention_purpose_criteria_candidate:
      values?.retention_purpose_criteria_candidate ?? "",
    retention_purpose_criteria_noise:
      values?.retention_purpose_criteria_noise ?? "",
    summary_request_instruction: values?.summary_request_instruction ?? "",
    summary_request_criteria_true: values?.summary_request_criteria_true ?? "",
    summary_request_criteria_false:
      values?.summary_request_criteria_false ?? "",
  };
}
