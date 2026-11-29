import { createElement } from "react";

import {
  type CardRenderer,
  registerSettingsCard,
} from "@/components/config/card-registry";
import { GenericSettingsCard } from "@/components/config/generic-settings-card";
import {
  type FieldConstraintSpec,
  getResourceConstraints,
  registerResourceConstraints,
} from "@/lib/settings/constraints";
import { isPlainObject } from "@/lib/settings/save-coordinator";

/** Ordered card IDs belonging to settings category C05 (知识与帮助). */
export const KNOWLEDGE_AND_HELP_CARD_IDS = [
  "knowledge-search",
  "knowledge-chat",
  "knowledge-rules",
  "help-generation",
  "help-search",
  "help-display",
  "help-rules",
  "knowledge-proposals",
] as const;

function validateRewriteRulesObject(value: unknown): string | null {
  if (!isPlainObject(value)) {
    return "查询替换规则必须是键值对对象";
  }

  for (const [query, replacement] of Object.entries(value)) {
    if (query.trim().length === 0) {
      return "查询词不能为空";
    }
    if (typeof replacement !== "string") {
      return "替换词必须是文本";
    }
  }

  return null;
}

function validateStringArray(value: unknown): string | null {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    return "请输入有效的文本列表";
  }
  return null;
}

const KOMARI_KNOWLEDGE_FIELDS: Readonly<Record<string, FieldConstraintSpec>> = {
  knowledge_enabled: { kind: "boolean" },
  layer1_limit: { kind: "integer", min: 0, max: 10 },
  layer2_limit: { kind: "integer", min: 0, max: 10 },
  similarity_threshold: { kind: "number", min: 0, max: 1 },
  total_limit: { kind: "integer", min: 1, max: 20 },
  query_rewrite_rules: {
    kind: "custom",
    validate: validateRewriteRulesObject,
  },
};

const KOMARI_CHAT_KNOWLEDGE_FIELDS: Readonly<
  Record<string, FieldConstraintSpec>
> = {
  knowledge_enabled: { kind: "boolean" },
  knowledge_limit: { kind: "integer", min: 1, max: 10 },
};

const KOMARI_HELP_FIELDS: Readonly<Record<string, FieldConstraintSpec>> = {
  help_enabled: { kind: "boolean" },
  auto_scan_on_startup: { kind: "boolean" },
  disabled_auto_help_plugins: {
    kind: "custom",
    validate: validateStringArray,
  },
  default_result_limit: { kind: "integer", min: 1, max: 10 },
  layer1_limit: { kind: "integer", min: 0, max: 10 },
  layer2_limit: { kind: "integer", min: 0, max: 10 },
  similarity_threshold: { kind: "number", min: 0, max: 1 },
  total_limit: { kind: "integer", min: 1, max: 20 },
  show_category_emoji: { kind: "boolean" },
  max_content_preview_length: { kind: "integer", min: 20, max: 500 },
  max_reply_result_count: { kind: "integer", min: 1, max: 10 },
  query_rewrite_rules: {
    kind: "custom",
    validate: validateRewriteRulesObject,
  },
};

const KOMARI_CUSTOM_FIELDS: Readonly<Record<string, FieldConstraintSpec>> = {
  knowledge_proposals_enabled: { kind: "boolean" },
  required_votes: { kind: "integer", min: 2, max: 50 },
  vote_emoji_id: { kind: "string" },
  proposal_expire_hours: { kind: "integer", min: 1, max: 720 },
  list_chunk_size: { kind: "integer", min: 5, max: 50 },
  max_proposals_per_user: { kind: "integer", min: 1, max: 20 },
  redis_db: { kind: "integer", min: 0, max: 15 },
};

function mergeResourceConstraints(
  resourceId: string,
  fields: Readonly<Record<string, FieldConstraintSpec>>,
): void {
  const existing = getResourceConstraints(resourceId);
  registerResourceConstraints(resourceId, {
    ...existing,
    fields: {
      ...existing?.fields,
      ...fields,
    },
  });
}

/**
 * Register validation constraints and GenericSettingsCard renderers for all C05
 * (知识与帮助) settings cards, merging safely into shared resources such as `komari_chat`.
 */
export function registerKnowledgeAndHelpSection(
  register: (cardId: string, renderer: CardRenderer) => void = registerSettingsCard,
): void {
  mergeResourceConstraints("komari_knowledge", KOMARI_KNOWLEDGE_FIELDS);
  mergeResourceConstraints("komari_chat", KOMARI_CHAT_KNOWLEDGE_FIELDS);
  mergeResourceConstraints("komari_help", KOMARI_HELP_FIELDS);
  mergeResourceConstraints("komari_custom", KOMARI_CUSTOM_FIELDS);

  const renderGenericCard: CardRenderer = (props) =>
    createElement(GenericSettingsCard, props);
  for (const cardId of KNOWLEDGE_AND_HELP_CARD_IDS) {
    register(cardId, renderGenericCard);
  }
}
