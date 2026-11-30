"use client";

import { createElement, type ReactNode } from "react";

import {
  type CardRenderer,
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import { GenericSettingsCard } from "@/components/config/generic-settings-card";
import {
  type CrossFieldInvariant,
  type FieldConstraintSpec,
  getResourceConstraints,
  registerResourceConstraints,
  type ResourceConstraintSpec,
} from "@/lib/settings/constraints";

/** All card IDs belonging to C02 聊天与决策. */
export const CHAT_AND_DECISION_CARD_IDS = [
  "chat-basics",
  "chat-context",
  "proactive",
  "tools",
  "reply-fulfillment",
  "images",
  "decision-basics",
  "decision-execution",
] as const;

export type ChatAndDecisionCardId = (typeof CHAT_AND_DECISION_CARD_IDS)[number];

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateStringList(value: unknown): string | null {
  if (!Array.isArray(value)) {
    return "请填写有效的文本列表";
  }
  for (const item of value) {
    if (typeof item !== "string" || item.trim().length === 0) {
      return "列表中的每一项都必须为非空文本";
    }
  }
  return null;
}

function validatePositiveFiniteNumber(value: unknown): string | null {
  if (!isFiniteNumber(value) || value <= 0) {
    return "请输入大于 0 的数字";
  }
  return null;
}

const KOMARI_CHAT_CONSTRAINTS: ResourceConstraintSpec = {
  fields: {
    chat_enabled: { kind: "boolean" },
    face_reaction_enabled: { kind: "boolean" },
    face_reaction_id: { kind: "string" },
    context_max_estimated_tokens: { kind: "integer", min: 256, max: 32000 },
    context_max_utf8_bytes: { kind: "integer", min: 1024, max: 131072 },
    context_messages_limit: { kind: "integer", min: 5, max: 50 },
    proactive_enabled: { kind: "boolean" },
    proactive_cooldown: { kind: "integer", min: 5, max: 3600 },
    proactive_max_per_hour: { kind: "integer", min: 1, max: 800 },
    proactive_reservation_ttl_seconds: { kind: "integer", min: 30, max: 900 },
    agent_max_rounds: { kind: "integer", min: 2, max: 20 },
    agent_max_tool_calls_per_round: { kind: "integer", min: 1, max: 8 },
    agent_max_total_tool_calls: { kind: "integer", min: 2, max: 64 },
    reply_fulfillment_batch_size: { kind: "integer", min: 1, max: 200 },
    reply_fulfillment_freshness_seconds: { kind: "integer", min: 30, max: 300 },
    reply_fulfillment_lease_seconds: { kind: "integer", min: 30, max: 900 },
    reply_fulfillment_max_attempts: { kind: "integer", min: 1, max: 100 },
    reply_fulfillment_retry_base_seconds: { kind: "integer", min: 1, max: 300 },
    reply_fulfillment_retry_max_seconds: { kind: "integer", min: 1, max: 86400 },
    reply_fulfillment_tombstone_retention_days: {
      kind: "integer",
      min: 1,
      max: 365,
    },
    reply_fulfillment_worker_interval_seconds: {
      kind: "integer",
      min: 1,
      max: 300,
    },
    vision_image_download_concurrency: { kind: "integer", min: 1, max: 4 },
    vision_image_download_connect_timeout_seconds: {
      kind: "number",
      min: 0.5,
      max: 15.0,
    },
    vision_image_download_max_bytes: {
      kind: "integer",
      min: 65536,
      max: 16777216,
    },
    vision_image_download_max_count: { kind: "integer", min: 1, max: 8 },
    vision_image_download_max_pixels: {
      kind: "integer",
      min: 1000000,
      max: 100000000,
    },
    vision_image_download_read_timeout_seconds: {
      kind: "number",
      min: 1.0,
      max: 60.0,
    },
    vision_image_download_total_max_bytes: {
      kind: "integer",
      min: 65536,
      max: 33554432,
    },
    vision_image_download_total_timeout_seconds: {
      kind: "number",
      min: 5.0,
      max: 90.0,
    },
  },
  crossFieldInvariants: [
    {
      id: "komari_chat.agent_per_round_le_total",
      fields: ["agent_max_tool_calls_per_round", "agent_max_total_tool_calls"],
      targetField: "agent_max_total_tool_calls",
      message: "工具调用总上限不能小于单轮工具调用上限",
      predicate: (values) => {
        const perRound = values.agent_max_tool_calls_per_round;
        const total = values.agent_max_total_tool_calls;
        if (!isFiniteNumber(perRound) || !isFiniteNumber(total)) {
          return true;
        }
        return perRound <= total;
      },
    },
    {
      id: "komari_chat.agent_total_le_rounds_times_per_round",
      fields: [
        "agent_max_rounds",
        "agent_max_tool_calls_per_round",
        "agent_max_total_tool_calls",
      ],
      targetField: "agent_max_total_tool_calls",
      message: "工具调用总上限不能超过轮次上限与单轮工具调用上限的乘积",
      predicate: (values) => {
        const rounds = values.agent_max_rounds;
        const perRound = values.agent_max_tool_calls_per_round;
        const total = values.agent_max_total_tool_calls;
        if (
          !isFiniteNumber(rounds) ||
          !isFiniteNumber(perRound) ||
          !isFiniteNumber(total)
        ) {
          return true;
        }
        return total <= rounds * perRound;
      },
    },
    {
      id: "komari_chat.vision_total_bytes_ge_max_bytes",
      fields: [
        "vision_image_download_max_bytes",
        "vision_image_download_total_max_bytes",
      ],
      targetField: "vision_image_download_total_max_bytes",
      message: "单条消息图片总字节上限不能小于单张图片字节上限",
      predicate: (values) => {
        const maxBytes = values.vision_image_download_max_bytes;
        const totalMaxBytes = values.vision_image_download_total_max_bytes;
        if (!isFiniteNumber(maxBytes) || !isFiniteNumber(totalMaxBytes)) {
          return true;
        }
        return totalMaxBytes >= maxBytes;
      },
    },
    {
      id: "komari_chat.vision_total_timeout_ge_connect_timeout",
      fields: [
        "vision_image_download_connect_timeout_seconds",
        "vision_image_download_total_timeout_seconds",
      ],
      targetField: "vision_image_download_total_timeout_seconds",
      message: "单条消息图片下载总时限不能小于图片连接超时",
      predicate: (values) => {
        const connectTimeout =
          values.vision_image_download_connect_timeout_seconds;
        const totalTimeout = values.vision_image_download_total_timeout_seconds;
        if (!isFiniteNumber(connectTimeout) || !isFiniteNumber(totalTimeout)) {
          return true;
        }
        return totalTimeout >= connectTimeout;
      },
    },
  ],
};

const KOMARI_DECISION_CONSTRAINTS: ResourceConstraintSpec = {
  fields: {
    bot_aliases: { kind: "custom", validate: validateStringList },
    max_concurrent_decisions: { kind: "integer", min: 1 },
    max_queued_messages_per_group: { kind: "integer", min: 1 },
    optional_reply_probability: { kind: "number", min: 0.0, max: 1.0 },
    queue_timeout_seconds: {
      kind: "custom",
      validate: validatePositiveFiniteNumber,
    },
    reference_timeout_seconds: {
      kind: "custom",
      validate: validatePositiveFiniteNumber,
    },
    decision_log_retention_days: { kind: "integer", min: 1, max: 30 },
  },
};

function mergePreferredOrder(
  existing: readonly string[] | undefined,
  addition: readonly string[] | undefined,
): readonly string[] | undefined {
  if (!existing && !addition) {
    return undefined;
  }
  const merged: string[] = [];
  const seen = new Set<string>();
  for (const name of [...(existing ?? []), ...(addition ?? [])]) {
    if (!seen.has(name)) {
      seen.add(name);
      merged.push(name);
    }
  }
  return merged;
}

function mergeResourceConstraints(
  resourceId: string,
  addition: ResourceConstraintSpec,
): void {
  const existing = getResourceConstraints(resourceId);
  if (!existing) {
    registerResourceConstraints(resourceId, addition);
    return;
  }

  const mergedFields: Record<string, FieldConstraintSpec> = {
    ...existing.fields,
    ...addition.fields,
  };

  const invariantById = new Map<string, CrossFieldInvariant>();
  for (const inv of existing.crossFieldInvariants ?? []) {
    invariantById.set(inv.id, inv);
  }
  for (const inv of addition.crossFieldInvariants ?? []) {
    invariantById.set(inv.id, inv);
  }

  const preferredOrder = mergePreferredOrder(
    existing.preferredOrder,
    addition.preferredOrder,
  );

  registerResourceConstraints(resourceId, {
    fields: mergedFields,
    ...(invariantById.size > 0
      ? { crossFieldInvariants: [...invariantById.values()] }
      : {}),
    ...(preferredOrder ? { preferredOrder } : {}),
  });
}

function renderChatAndDecisionCard(props: CardRendererProps): ReactNode {
  return createElement(GenericSettingsCard, props);
}

/**
 * Register C02 chat and decision resource constraints and all 8 card renderers.
 */
export function registerChatAndDecisionSection(
  register: (cardId: string, renderer: CardRenderer) => void = registerSettingsCard,
): void {
  mergeResourceConstraints("komari_chat", KOMARI_CHAT_CONSTRAINTS);
  mergeResourceConstraints("komari_decision", KOMARI_DECISION_CONSTRAINTS);

  for (const cardId of CHAT_AND_DECISION_CARD_IDS) {
    register(cardId, renderChatAndDecisionCard);
  }
}
