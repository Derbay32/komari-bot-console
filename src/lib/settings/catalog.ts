import type { SettingsFieldCopyKey, SettingsTextCopyKey } from "./copy";

export type SettingsCategoryId =
  | "C01"
  | "C02"
  | "C03"
  | "C10"
  | "C04"
  | "C05"
  | "C06"
  | "C07"
  | "C08"
  | "C09";

export type SettingsCategoryMeta = {
  readonly id: SettingsCategoryId;
  readonly titleKey: SettingsTextCopyKey;
  readonly descriptionKey: SettingsTextCopyKey;
};

export type SettingsCardMeta = {
  readonly id: string;
  readonly categoryId: SettingsCategoryId;
  readonly titleKey: SettingsTextCopyKey;
  readonly descriptionKey: SettingsTextCopyKey;
};

export type SettingsFieldKind = "color" | "context" | "list" | "models" | "multi-select" | "number" | "object" | "pairs" | "password" | "readonly" | "reasoning-map" | "select" | "text" | "toggle";

export type SettingsFieldSource = "console" | "dedicated" | "generic" | "nested";

export type SettingsFieldSpec = {
  readonly key: SettingsFieldCopyKey;
  readonly cardId: string;
  readonly categoryId: SettingsCategoryId;
  readonly kind: SettingsFieldKind;
  readonly source: SettingsFieldSource;
  readonly wide: boolean;
  readonly resourceId: string | null;
  readonly fieldName: string | null;
  readonly nestedPath: readonly string[] | null;
  readonly placeholderKey: SettingsTextCopyKey | null;
};

export const SETTINGS_CATEGORIES: readonly SettingsCategoryMeta[] = [
  {
    "id": "C01",
    "titleKey": "C01.title",
    "descriptionKey": "C01.description"
  },
  {
    "id": "C02",
    "titleKey": "C02.title",
    "descriptionKey": "C02.description"
  },
  {
    "id": "C03",
    "titleKey": "C03.title",
    "descriptionKey": "C03.description"
  },
  {
    "id": "C10",
    "titleKey": "C10.title",
    "descriptionKey": "C10.description"
  },
  {
    "id": "C04",
    "titleKey": "C04.title",
    "descriptionKey": "C04.description"
  },
  {
    "id": "C05",
    "titleKey": "C05.title",
    "descriptionKey": "C05.description"
  },
  {
    "id": "C06",
    "titleKey": "C06.title",
    "descriptionKey": "C06.description"
  },
  {
    "id": "C07",
    "titleKey": "C07.title",
    "descriptionKey": "C07.description"
  },
  {
    "id": "C08",
    "titleKey": "C08.title",
    "descriptionKey": "C08.description"
  },
  {
    "id": "C09",
    "titleKey": "C09.title",
    "descriptionKey": "C09.description"
  }
];

export const SETTINGS_CARDS: readonly SettingsCardMeta[] = [
  {
    "id": "bot-info",
    "categoryId": "C01",
    "titleKey": "card.bot-info.title",
    "descriptionKey": "card.bot-info.description"
  },
  {
    "id": "favorability",
    "categoryId": "C01",
    "titleKey": "card.favorability.title",
    "descriptionKey": "card.favorability.description"
  },
  {
    "id": "group-admission",
    "categoryId": "C01",
    "titleKey": "card.group-admission.title",
    "descriptionKey": "card.group-admission.description"
  },
  {
    "id": "chat-basics",
    "categoryId": "C02",
    "titleKey": "card.chat-basics.title",
    "descriptionKey": "card.chat-basics.description"
  },
  {
    "id": "chat-context",
    "categoryId": "C02",
    "titleKey": "card.chat-context.title",
    "descriptionKey": "card.chat-context.description"
  },
  {
    "id": "proactive",
    "categoryId": "C02",
    "titleKey": "card.proactive.title",
    "descriptionKey": "card.proactive.description"
  },
  {
    "id": "tools",
    "categoryId": "C02",
    "titleKey": "card.tools.title",
    "descriptionKey": "card.tools.description"
  },
  {
    "id": "reply-fulfillment",
    "categoryId": "C02",
    "titleKey": "card.reply-fulfillment.title",
    "descriptionKey": "card.reply-fulfillment.description"
  },
  {
    "id": "images",
    "categoryId": "C02",
    "titleKey": "card.images.title",
    "descriptionKey": "card.images.description"
  },
  {
    "id": "decision-basics",
    "categoryId": "C02",
    "titleKey": "card.decision-basics.title",
    "descriptionKey": "card.decision-basics.description"
  },
  {
    "id": "decision-execution",
    "categoryId": "C02",
    "titleKey": "card.decision-execution.title",
    "descriptionKey": "card.decision-execution.description"
  },
  {
    "id": "jev-request",
    "categoryId": "C03",
    "titleKey": "card.jev-request.title",
    "descriptionKey": "card.jev-request.description"
  },
  {
    "id": "embedding",
    "categoryId": "C03",
    "titleKey": "card.embedding.title",
    "descriptionKey": "card.embedding.description"
  },
  {
    "id": "rerank",
    "categoryId": "C03",
    "titleKey": "card.rerank.title",
    "descriptionKey": "card.rerank.description"
  },
  {
    "id": "model-requests",
    "categoryId": "C03",
    "titleKey": "card.model-requests.title",
    "descriptionKey": "card.model-requests.description"
  },
  {
    "id": "agent-provider",
    "categoryId": "C03",
    "titleKey": "card.agent-provider.title",
    "descriptionKey": "card.agent-provider.description"
  },
  {
    "id": "agent-binding-chat",
    "categoryId": "C03",
    "titleKey": "card.agent-binding-chat.title",
    "descriptionKey": "card.agent-binding-chat.description"
  },
  {
    "id": "agent-binding-summary",
    "categoryId": "C03",
    "titleKey": "card.agent-binding-summary.title",
    "descriptionKey": "card.agent-binding-summary.description"
  },
  {
    "id": "web-search",
    "categoryId": "C10",
    "titleKey": "card.web-search.title",
    "descriptionKey": "card.web-search.description"
  },
  {
    "id": "web-fetch",
    "categoryId": "C10",
    "titleKey": "card.web-fetch.title",
    "descriptionKey": "card.web-fetch.description"
  },
  {
    "id": "search-resilience",
    "categoryId": "C10",
    "titleKey": "card.search-resilience.title",
    "descriptionKey": "card.search-resilience.description"
  },
  {
    "id": "memory-connection",
    "categoryId": "C04",
    "titleKey": "card.memory-connection.title",
    "descriptionKey": "card.memory-connection.description"
  },
  {
    "id": "memory-recovery",
    "categoryId": "C04",
    "titleKey": "card.memory-recovery.title",
    "descriptionKey": "card.memory-recovery.description"
  },
  {
    "id": "knowledge-search",
    "categoryId": "C05",
    "titleKey": "card.knowledge-search.title",
    "descriptionKey": "card.knowledge-search.description"
  },
  {
    "id": "knowledge-chat",
    "categoryId": "C05",
    "titleKey": "card.knowledge-chat.title",
    "descriptionKey": "card.knowledge-chat.description"
  },
  {
    "id": "knowledge-rules",
    "categoryId": "C05",
    "titleKey": "card.knowledge-rules.title",
    "descriptionKey": "card.knowledge-rules.description"
  },
  {
    "id": "help-generation",
    "categoryId": "C05",
    "titleKey": "card.help-generation.title",
    "descriptionKey": "card.help-generation.description"
  },
  {
    "id": "help-search",
    "categoryId": "C05",
    "titleKey": "card.help-search.title",
    "descriptionKey": "card.help-search.description"
  },
  {
    "id": "help-display",
    "categoryId": "C05",
    "titleKey": "card.help-display.title",
    "descriptionKey": "card.help-display.description"
  },
  {
    "id": "help-rules",
    "categoryId": "C05",
    "titleKey": "card.help-rules.title",
    "descriptionKey": "card.help-rules.description"
  },
  {
    "id": "knowledge-proposals",
    "categoryId": "C05",
    "titleKey": "card.knowledge-proposals.title",
    "descriptionKey": "card.knowledge-proposals.description"
  },
  {
    "id": "summary-runtime",
    "categoryId": "C06",
    "titleKey": "card.summary-runtime.title",
    "descriptionKey": "card.summary-runtime.description"
  },
  {
    "id": "summary-range",
    "categoryId": "C06",
    "titleKey": "card.summary-range.title",
    "descriptionKey": "card.summary-range.description"
  },
  {
    "id": "summary-history",
    "categoryId": "C06",
    "titleKey": "card.summary-history.title",
    "descriptionKey": "card.summary-history.description"
  },
  {
    "id": "summary-layout",
    "categoryId": "C06",
    "titleKey": "card.summary-layout.title",
    "descriptionKey": "card.summary-layout.description"
  },
  {
    "id": "sr",
    "categoryId": "C07",
    "titleKey": "card.sr.title",
    "descriptionKey": "card.sr.description"
  },
  {
    "id": "roulette-copy",
    "categoryId": "C07",
    "titleKey": "card.roulette-copy.title",
    "descriptionKey": "card.roulette-copy.description"
  },
  {
    "id": "roulette-weights",
    "categoryId": "C07",
    "titleKey": "card.roulette-weights.title",
    "descriptionKey": "card.roulette-weights.description"
  },
  {
    "id": "sentry-connection",
    "categoryId": "C08",
    "titleKey": "card.sentry-connection.title",
    "descriptionKey": "card.sentry-connection.description"
  },
  {
    "id": "sentry-logs",
    "categoryId": "C08",
    "titleKey": "card.sentry-logs.title",
    "descriptionKey": "card.sentry-logs.description"
  },
  {
    "id": "sentry-sampling",
    "categoryId": "C08",
    "titleKey": "card.sentry-sampling.title",
    "descriptionKey": "card.sentry-sampling.description"
  },
  {
    "id": "account",
    "categoryId": "C09",
    "titleKey": "card.account.title",
    "descriptionKey": "card.account.description"
  }
];

export const SETTINGS_FIELD_SPECS: readonly SettingsFieldSpec[] = [
  {
    "key": "komari_context.error_notify_enabled",
    "cardId": "bot-info",
    "categoryId": "C01",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_context",
    "fieldName": "error_notify_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_context.bot_nickname",
    "cardId": "bot-info",
    "categoryId": "C01",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_context",
    "fieldName": "bot_nickname",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_context.redis_db",
    "cardId": "bot-info",
    "categoryId": "C01",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_context",
    "fieldName": "redis_db",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "user_data.initial_favorability",
    "cardId": "favorability",
    "categoryId": "C01",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "user_data",
    "fieldName": "initial_favorability",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "user_data.max_favorability_delta_per_reply",
    "cardId": "favorability",
    "categoryId": "C01",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "user_data",
    "fieldName": "max_favorability_delta_per_reply",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group-admission.policy.mode",
    "cardId": "group-admission",
    "categoryId": "C01",
    "kind": "select",
    "source": "dedicated",
    "wide": true,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group-admission.policy.group_ids",
    "cardId": "group-admission",
    "categoryId": "C01",
    "kind": "list",
    "source": "dedicated",
    "wide": true,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.chat_enabled",
    "cardId": "chat-basics",
    "categoryId": "C02",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "chat_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.face_reaction_enabled",
    "cardId": "chat-basics",
    "categoryId": "C02",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "face_reaction_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.face_reaction_id",
    "cardId": "chat-basics",
    "categoryId": "C02",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "face_reaction_id",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.context_max_estimated_tokens",
    "cardId": "chat-context",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "context_max_estimated_tokens",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.context_max_utf8_bytes",
    "cardId": "chat-context",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "context_max_utf8_bytes",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.context_messages_limit",
    "cardId": "chat-context",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "context_messages_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.proactive_enabled",
    "cardId": "proactive",
    "categoryId": "C02",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "proactive_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.proactive_cooldown",
    "cardId": "proactive",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "proactive_cooldown",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.proactive_max_per_hour",
    "cardId": "proactive",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "proactive_max_per_hour",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.proactive_reservation_ttl_seconds",
    "cardId": "proactive",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "proactive_reservation_ttl_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.agent_max_rounds",
    "cardId": "tools",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "agent_max_rounds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.agent_max_tool_calls_per_round",
    "cardId": "tools",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "agent_max_tool_calls_per_round",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.agent_max_total_tool_calls",
    "cardId": "tools",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "agent_max_total_tool_calls",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.reply_fulfillment_batch_size",
    "cardId": "reply-fulfillment",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "reply_fulfillment_batch_size",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.reply_fulfillment_freshness_seconds",
    "cardId": "reply-fulfillment",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "reply_fulfillment_freshness_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.reply_fulfillment_lease_seconds",
    "cardId": "reply-fulfillment",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "reply_fulfillment_lease_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.reply_fulfillment_max_attempts",
    "cardId": "reply-fulfillment",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "reply_fulfillment_max_attempts",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.reply_fulfillment_retry_base_seconds",
    "cardId": "reply-fulfillment",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "reply_fulfillment_retry_base_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.reply_fulfillment_retry_max_seconds",
    "cardId": "reply-fulfillment",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "reply_fulfillment_retry_max_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.reply_fulfillment_tombstone_retention_days",
    "cardId": "reply-fulfillment",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "reply_fulfillment_tombstone_retention_days",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.reply_fulfillment_worker_interval_seconds",
    "cardId": "reply-fulfillment",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "reply_fulfillment_worker_interval_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.vision_image_download_concurrency",
    "cardId": "images",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "vision_image_download_concurrency",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.vision_image_download_connect_timeout_seconds",
    "cardId": "images",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "vision_image_download_connect_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.vision_image_download_max_bytes",
    "cardId": "images",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "vision_image_download_max_bytes",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.vision_image_download_max_count",
    "cardId": "images",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "vision_image_download_max_count",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.vision_image_download_max_pixels",
    "cardId": "images",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "vision_image_download_max_pixels",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.vision_image_download_read_timeout_seconds",
    "cardId": "images",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "vision_image_download_read_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.vision_image_download_total_max_bytes",
    "cardId": "images",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "vision_image_download_total_max_bytes",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.vision_image_download_total_timeout_seconds",
    "cardId": "images",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "vision_image_download_total_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.bot_aliases",
    "cardId": "decision-basics",
    "categoryId": "C02",
    "kind": "list",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_decision",
    "fieldName": "bot_aliases",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.max_concurrent_decisions",
    "cardId": "decision-execution",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "max_concurrent_decisions",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.max_queued_messages_per_group",
    "cardId": "decision-execution",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "max_queued_messages_per_group",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.optional_reply_probability",
    "cardId": "decision-execution",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "optional_reply_probability",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.queue_timeout_seconds",
    "cardId": "decision-execution",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "queue_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.reference_timeout_seconds",
    "cardId": "decision-execution",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "reference_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.decision_log_retention_days",
    "cardId": "decision-execution",
    "categoryId": "C02",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "decision_log_retention_days",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.jev_base_url",
    "cardId": "jev-request",
    "categoryId": "C03",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "jev_base_url",
    "nestedPath": null,
    "placeholderKey": "placeholder.komari_decision.jev_base_url"
  },
  {
    "key": "komari_decision.jev_api_key",
    "cardId": "jev-request",
    "categoryId": "C03",
    "kind": "password",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "jev_api_key",
    "nestedPath": null,
    "placeholderKey": "secret.placeholder"
  },
  {
    "key": "komari_decision.jev_model",
    "cardId": "jev-request",
    "categoryId": "C03",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "jev_model",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.jev_http_timeout_seconds",
    "cardId": "jev-request",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "jev_http_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_decision.jev_request_timeout_seconds",
    "cardId": "jev-request",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_decision",
    "fieldName": "jev_request_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.embedding_api_url",
    "cardId": "embedding",
    "categoryId": "C03",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "embedding_api_url",
    "nestedPath": null,
    "placeholderKey": "placeholder.embedding_provider.embedding_api_url"
  },
  {
    "key": "embedding_provider.embedding_model",
    "cardId": "embedding",
    "categoryId": "C03",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "embedding_model",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.embedding_api_key",
    "cardId": "embedding",
    "categoryId": "C03",
    "kind": "password",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "embedding_api_key",
    "nestedPath": null,
    "placeholderKey": "secret.placeholder"
  },
  {
    "key": "embedding_provider.embedding_dimension",
    "cardId": "embedding",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "embedding_dimension",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.rerank_enabled",
    "cardId": "rerank",
    "categoryId": "C03",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "rerank_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.rerank_api_url",
    "cardId": "rerank",
    "categoryId": "C03",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "rerank_api_url",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.rerank_api_key",
    "cardId": "rerank",
    "categoryId": "C03",
    "kind": "password",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "rerank_api_key",
    "nestedPath": null,
    "placeholderKey": "secret.placeholder"
  },
  {
    "key": "embedding_provider.rerank_model",
    "cardId": "rerank",
    "categoryId": "C03",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "rerank_model",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.rerank_top_n",
    "cardId": "rerank",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "rerank_top_n",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.request_connect_timeout_seconds",
    "cardId": "model-requests",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "request_connect_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.request_read_timeout_seconds",
    "cardId": "model-requests",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "request_read_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.request_total_timeout_seconds",
    "cardId": "model-requests",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "request_total_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.request_retry_attempts",
    "cardId": "model-requests",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "request_retry_attempts",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.request_retry_backoff_seconds",
    "cardId": "model-requests",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "request_retry_backoff_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "embedding_provider.response_max_bytes",
    "cardId": "model-requests",
    "categoryId": "C03",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "embedding_provider",
    "fieldName": "response_max_bytes",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.credentials.provider",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "context",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.credentials.value",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "password",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": "secret.placeholder"
  },
  {
    "key": "agent.providers.displayName",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.baseURL",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": "placeholder.agent.providers.baseURL"
  },
  {
    "key": "agent.providers.api",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "select",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.provider",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": true,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.defaultContextWindow",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "number",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.defaultMaxTokens",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "number",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.defaultInput",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "multi-select",
    "source": "dedicated",
    "wide": true,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.timeoutMs",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "number",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.streamIdleTimeoutMs",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "number",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.models",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "models",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.models[].id",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": "placeholder.agent.providers.models[].id"
  },
  {
    "key": "agent.providers.models[].name",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": "placeholder.agent.providers.models[].name"
  },
  {
    "key": "agent.providers.models[].contextWindow",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "number",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.models[].maxTokens",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "number",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.models[].input",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "multi-select",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.providers.models[].reasoningEfforts",
    "cardId": "agent-provider",
    "categoryId": "C03",
    "kind": "reasoning-map",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.bindings.chat.provider",
    "cardId": "agent-binding-chat",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.bindings.chat.model",
    "cardId": "agent-binding-chat",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.bindings.chat.reasoningEffort",
    "cardId": "agent-binding-chat",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.bindings.summary.provider",
    "cardId": "agent-binding-summary",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.bindings.summary.model",
    "cardId": "agent-binding-summary",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "agent.bindings.summary.reasoningEffort",
    "cardId": "agent-binding-summary",
    "categoryId": "C03",
    "kind": "text",
    "source": "dedicated",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.search_enabled",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "search_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.search_provider",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "select",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "search_provider",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.tavily_include_answer",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "tavily_include_answer",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.tavily_search_depth",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "select",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "tavily_search_depth",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.exa_search_type",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "select",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "exa_search_type",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.exa_fetch_format",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "select",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "exa_fetch_format",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.search_api_key",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "password",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "search_api_key",
    "nestedPath": null,
    "placeholderKey": "secret.placeholder"
  },
  {
    "key": "komari_search.max_results",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "max_results",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.result_content_limit",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "result_content_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.search_timeout_seconds",
    "cardId": "web-search",
    "categoryId": "C10",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "search_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.fetch_enabled",
    "cardId": "web-fetch",
    "categoryId": "C10",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "fetch_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.fetch_max_urls",
    "cardId": "web-fetch",
    "categoryId": "C10",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "fetch_max_urls",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.fetch_content_limit",
    "cardId": "web-fetch",
    "categoryId": "C10",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "fetch_content_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.fetch_timeout_seconds",
    "cardId": "web-fetch",
    "categoryId": "C10",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "fetch_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.circuit_breaker_failure_threshold",
    "cardId": "search-resilience",
    "categoryId": "C10",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "circuit_breaker_failure_threshold",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_search.circuit_breaker_recovery_seconds",
    "cardId": "search-resilience",
    "categoryId": "C10",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_search",
    "fieldName": "circuit_breaker_recovery_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_memory.hindsight_base_url",
    "cardId": "memory-connection",
    "categoryId": "C04",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_memory",
    "fieldName": "hindsight_base_url",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_memory.hindsight_bank_id",
    "cardId": "memory-connection",
    "categoryId": "C04",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_memory",
    "fieldName": "hindsight_bank_id",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_memory.hindsight_api_key",
    "cardId": "memory-connection",
    "categoryId": "C04",
    "kind": "password",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_memory",
    "fieldName": "hindsight_api_key",
    "nestedPath": null,
    "placeholderKey": "secret.placeholder"
  },
  {
    "key": "komari_memory.hindsight_request_timeout_seconds",
    "cardId": "memory-recovery",
    "categoryId": "C04",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_memory",
    "fieldName": "hindsight_request_timeout_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_memory.hindsight_recovery_interval_seconds",
    "cardId": "memory-recovery",
    "categoryId": "C04",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_memory",
    "fieldName": "hindsight_recovery_interval_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_knowledge.knowledge_enabled",
    "cardId": "knowledge-search",
    "categoryId": "C05",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_knowledge",
    "fieldName": "knowledge_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_knowledge.layer1_limit",
    "cardId": "knowledge-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_knowledge",
    "fieldName": "layer1_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_knowledge.layer2_limit",
    "cardId": "knowledge-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_knowledge",
    "fieldName": "layer2_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_knowledge.similarity_threshold",
    "cardId": "knowledge-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_knowledge",
    "fieldName": "similarity_threshold",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_knowledge.total_limit",
    "cardId": "knowledge-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_knowledge",
    "fieldName": "total_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.knowledge_enabled",
    "cardId": "knowledge-chat",
    "categoryId": "C05",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "knowledge_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_chat.knowledge_limit",
    "cardId": "knowledge-chat",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_chat",
    "fieldName": "knowledge_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_knowledge.query_rewrite_rules",
    "cardId": "knowledge-rules",
    "categoryId": "C05",
    "kind": "pairs",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_knowledge",
    "fieldName": "query_rewrite_rules",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.help_enabled",
    "cardId": "help-generation",
    "categoryId": "C05",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "help_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.auto_scan_on_startup",
    "cardId": "help-generation",
    "categoryId": "C05",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "auto_scan_on_startup",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.disabled_auto_help_plugins",
    "cardId": "help-generation",
    "categoryId": "C05",
    "kind": "list",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_help",
    "fieldName": "disabled_auto_help_plugins",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.default_result_limit",
    "cardId": "help-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "default_result_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.layer1_limit",
    "cardId": "help-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "layer1_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.layer2_limit",
    "cardId": "help-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "layer2_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.similarity_threshold",
    "cardId": "help-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "similarity_threshold",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.total_limit",
    "cardId": "help-search",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "total_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.show_category_emoji",
    "cardId": "help-display",
    "categoryId": "C05",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "show_category_emoji",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.max_content_preview_length",
    "cardId": "help-display",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "max_content_preview_length",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.max_reply_result_count",
    "cardId": "help-display",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_help",
    "fieldName": "max_reply_result_count",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_help.query_rewrite_rules",
    "cardId": "help-rules",
    "categoryId": "C05",
    "kind": "pairs",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_help",
    "fieldName": "query_rewrite_rules",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_custom.knowledge_proposals_enabled",
    "cardId": "knowledge-proposals",
    "categoryId": "C05",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_custom",
    "fieldName": "knowledge_proposals_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_custom.required_votes",
    "cardId": "knowledge-proposals",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_custom",
    "fieldName": "required_votes",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_custom.vote_emoji_id",
    "cardId": "knowledge-proposals",
    "categoryId": "C05",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_custom",
    "fieldName": "vote_emoji_id",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_custom.proposal_expire_hours",
    "cardId": "knowledge-proposals",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_custom",
    "fieldName": "proposal_expire_hours",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_custom.list_chunk_size",
    "cardId": "knowledge-proposals",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_custom",
    "fieldName": "list_chunk_size",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_custom.max_proposals_per_user",
    "cardId": "knowledge-proposals",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_custom",
    "fieldName": "max_proposals_per_user",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_custom.redis_db",
    "cardId": "knowledge-proposals",
    "categoryId": "C05",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_custom",
    "fieldName": "redis_db",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.summary_enabled",
    "cardId": "summary-runtime",
    "categoryId": "C06",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "summary_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.redis_db",
    "cardId": "summary-runtime",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "redis_db",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.summary_lock_ttl_seconds",
    "cardId": "summary-runtime",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "summary_lock_ttl_seconds",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.summary_planning_round_limit",
    "cardId": "summary-runtime",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "summary_planning_round_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.summary_default_count",
    "cardId": "summary-range",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "summary_default_count",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.min_summary_count",
    "cardId": "summary-range",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "min_summary_count",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.max_summary_count",
    "cardId": "summary-range",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "max_summary_count",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.fetch_batch_size",
    "cardId": "summary-history",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "fetch_batch_size",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.history_min_coverage_ratio",
    "cardId": "summary-history",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "history_min_coverage_ratio",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.summary_tool_scan_limit",
    "cardId": "summary-history",
    "categoryId": "C06",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "summary_tool_scan_limit",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "object",
    "source": "generic",
    "wide": true,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.char_enabled",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "toggle",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "char_enabled"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.bg_color",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "color",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "bg_color"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.title_color",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "color",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "title_color"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.body_color",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "color",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "body_color"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.canvas_width",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "canvas_width"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.canvas_height",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "canvas_height"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.title_x",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "title_x"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.title_y",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "title_y"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.title_size",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "title_size"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.body_x",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "body_x"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.body_y",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "body_y"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.body_size",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "body_size"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.body_line_gap",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "body_line_gap"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.body_max_width",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "body_max_width"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.char_scale",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "char_scale"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.char_max_height_ratio",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "char_max_height_ratio"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.char_x_offset",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "char_x_offset"
    ],
    "placeholderKey": null
  },
  {
    "key": "group_history_summary.layout_params.char_y_offset",
    "cardId": "summary-layout",
    "categoryId": "C06",
    "kind": "number",
    "source": "nested",
    "wide": false,
    "resourceId": "group_history_summary",
    "fieldName": "layout_params",
    "nestedPath": [
      "char_y_offset"
    ],
    "placeholderKey": null
  },
  {
    "key": "sr.sr_enabled",
    "cardId": "sr",
    "categoryId": "C07",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "sr",
    "fieldName": "sr_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "sr.list_chunk_size",
    "cardId": "sr",
    "categoryId": "C07",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "sr",
    "fieldName": "list_chunk_size",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "sr.redis_db",
    "cardId": "sr",
    "categoryId": "C07",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "sr",
    "fieldName": "redis_db",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "sr.sr_list",
    "cardId": "sr",
    "categoryId": "C07",
    "kind": "list",
    "source": "generic",
    "wide": true,
    "resourceId": "sr",
    "fieldName": "sr_list",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.roulette_enabled",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_roulette",
    "fieldName": "roulette_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "object",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.created",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "created"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.joined",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "joined"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.left",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "left"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.host_transferred",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "host_transferred"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.started",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "started"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.shoot",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "shoot"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.reloaded",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "reloaded"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.turn_ended",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "turn_ended"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.forfeited",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "forfeited"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.item_used",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "item_used"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.item_discarded",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "item_discarded"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.item_choice_pending",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "item_choice_pending"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.item_choice_updated",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "item_choice_updated"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.action_copy_pool.lock_used",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "action_copy_pool",
    "nestedPath": [
      "lock_used"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.final_copy_pool",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "object",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "final_copy_pool",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.final_copy_pool.shot",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "final_copy_pool",
    "nestedPath": [
      "shot"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.final_copy_pool.forfeit",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "final_copy_pool",
    "nestedPath": [
      "forfeit"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.final_copy_pool.timeout",
    "cardId": "roulette-copy",
    "categoryId": "C07",
    "kind": "list",
    "source": "nested",
    "wide": true,
    "resourceId": "komari_roulette",
    "fieldName": "final_copy_pool",
    "nestedPath": [
      "timeout"
    ],
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.item_weight_beer",
    "cardId": "roulette-weights",
    "categoryId": "C07",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_roulette",
    "fieldName": "item_weight_beer",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.item_weight_burst",
    "cardId": "roulette-weights",
    "categoryId": "C07",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_roulette",
    "fieldName": "item_weight_burst",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.item_weight_lock",
    "cardId": "roulette-weights",
    "categoryId": "C07",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_roulette",
    "fieldName": "item_weight_lock",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_roulette.item_weight_magnifier",
    "cardId": "roulette-weights",
    "categoryId": "C07",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_roulette",
    "fieldName": "item_weight_magnifier",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.sentry_enabled",
    "cardId": "sentry-connection",
    "categoryId": "C08",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "sentry_enabled",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.dsn",
    "cardId": "sentry-connection",
    "categoryId": "C08",
    "kind": "password",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "dsn",
    "nestedPath": null,
    "placeholderKey": "secret.placeholder"
  },
  {
    "key": "komari_sentry.environment",
    "cardId": "sentry-connection",
    "categoryId": "C08",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "environment",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.release",
    "cardId": "sentry-connection",
    "categoryId": "C08",
    "kind": "text",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "release",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.shutdown_timeout",
    "cardId": "sentry-connection",
    "categoryId": "C08",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "shutdown_timeout",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.attach_stacktrace",
    "cardId": "sentry-logs",
    "categoryId": "C08",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "attach_stacktrace",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.debug",
    "cardId": "sentry-logs",
    "categoryId": "C08",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "debug",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.breadcrumb_level",
    "cardId": "sentry-logs",
    "categoryId": "C08",
    "kind": "select",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_sentry",
    "fieldName": "breadcrumb_level",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.event_level",
    "cardId": "sentry-logs",
    "categoryId": "C08",
    "kind": "select",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_sentry",
    "fieldName": "event_level",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.sentry_logs_level",
    "cardId": "sentry-logs",
    "categoryId": "C08",
    "kind": "select",
    "source": "generic",
    "wide": true,
    "resourceId": "komari_sentry",
    "fieldName": "sentry_logs_level",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.max_breadcrumbs",
    "cardId": "sentry-logs",
    "categoryId": "C08",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "max_breadcrumbs",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.send_default_pii",
    "cardId": "sentry-sampling",
    "categoryId": "C08",
    "kind": "toggle",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "send_default_pii",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.error_sample_rate",
    "cardId": "sentry-sampling",
    "categoryId": "C08",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "error_sample_rate",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.profiles_sample_rate",
    "cardId": "sentry-sampling",
    "categoryId": "C08",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "profiles_sample_rate",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "komari_sentry.traces_sample_rate",
    "cardId": "sentry-sampling",
    "categoryId": "C08",
    "kind": "number",
    "source": "generic",
    "wide": false,
    "resourceId": "komari_sentry",
    "fieldName": "traces_sample_rate",
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "console-account.username",
    "cardId": "account",
    "categoryId": "C09",
    "kind": "readonly",
    "source": "console",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": null
  },
  {
    "key": "console-account.current-password",
    "cardId": "account",
    "categoryId": "C09",
    "kind": "password",
    "source": "console",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": "console-account.current-password.placeholder"
  },
  {
    "key": "console-account.new-password",
    "cardId": "account",
    "categoryId": "C09",
    "kind": "password",
    "source": "console",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": "console-account.new-password.placeholder"
  },
  {
    "key": "console-account.confirm-password",
    "cardId": "account",
    "categoryId": "C09",
    "kind": "password",
    "source": "console",
    "wide": false,
    "resourceId": null,
    "fieldName": null,
    "nestedPath": null,
    "placeholderKey": "console-account.confirm-password.placeholder"
  }
];

export function getCardsForCategory(
  categoryId: SettingsCategoryId,
): readonly SettingsCardMeta[] {
  return SETTINGS_CARDS.filter((card) => card.categoryId === categoryId);
}

export function getFieldsForCard(
  cardId: string,
): readonly SettingsFieldSpec[] {
  return SETTINGS_FIELD_SPECS.filter((field) => field.cardId === cardId);
}

export function getMappedGenericFieldNames(
  resourceId: string,
): ReadonlySet<string> {
  const names = new Set<string>();
  for (const field of SETTINGS_FIELD_SPECS) {
    if (
      (field.source === "generic" || field.source === "nested") &&
      field.resourceId === resourceId &&
      field.fieldName
    ) {
      names.add(field.fieldName);
    }
  }
  return names;
}
