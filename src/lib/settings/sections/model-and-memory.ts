"use client";

import { createElement } from "react";

import {
  type CardRenderer,
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import { GenericSettingsCard } from "@/components/config/generic-settings-card";
import {
  type CrossFieldInvariant,
  getResourceConstraints,
  registerResourceConstraints,
  type ResourceConstraintSpec,
} from "@/lib/settings/constraints";

export const MODEL_AND_MEMORY_CARD_IDS = [
  "jev-request",
  "embedding",
  "rerank",
  "model-requests",
  "memory-connection",
  "memory-recovery",
] as const;

export type ModelAndMemoryCardId = (typeof MODEL_AND_MEMORY_CARD_IDS)[number];

/** Validate `jev_base_url`: empty `""` or absolute http/https URL without credentials, query, fragment, whitespace, or control chars. */
function validateJevBaseUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return "请输入有效的服务地址";
  }
  if (value === "") {
    return null;
  }
  if (hasWhitespaceOrControlChars(value)) {
    return "地址不能包含空白或控制字符";
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return "请输入有效的 http:// 或 https:// 地址";
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "仅支持 http:// 或 https:// 协议";
  }
  if (!parsed.hostname) {
    return "请输入包含主机名的完整地址";
  }
  if (
    parsed.username !== "" ||
    parsed.password !== "" ||
    /^https?:\/\/[^/?#]*@/.test(value)
  ) {
    return "地址不能包含凭据信息";
  }
  if (
    parsed.search !== "" ||
    parsed.hash !== "" ||
    value.includes("?") ||
    value.includes("#")
  ) {
    return "地址不能包含查询参数或锚点";
  }

  return null;
}

/** Validate `jev_api_key`: empty/unset allowed, otherwise printable non-space ASCII only. */
function validateJevApiKey(value: unknown): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  if (typeof value !== "string") {
    return "请输入有效的密钥";
  }
  if (!isPrintableNonSpaceAscii(value)) {
    return "密钥只能包含可见 ASCII 字符，不能包含空格或换行";
  }
  return null;
}

/** Validate optional secret strings while tolerating unconfigured `null`/`undefined` baselines. */
function validateOptionalSecretString(value: unknown): string | null {
  if (value === null || value === undefined || typeof value === "string") {
    return null;
  }
  return "请输入有效的文本";
}

/** Validate a finite number strictly greater than zero with an optional inclusive upper bound. */
function validatePositiveFiniteNumber(
  value: unknown,
  maxInclusive?: number,
): string | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return maxInclusive !== undefined
      ? `请输入大于 0 且不超过 ${maxInclusive} 的数字`
      : "请输入大于 0 的数字";
  }
  if (maxInclusive !== undefined && value > maxInclusive) {
    return `请输入大于 0 且不超过 ${maxInclusive} 的数字`;
  }
  return null;
}

function hasWhitespaceOrControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f || /\s/.test(value[i])) {
      return true;
    }
  }
  return false;
}

function isPrintableNonSpaceAscii(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x21 || code > 0x7e) {
      return false;
    }
  }
  return true;
}

function mergeResourceConstraints(
  resourceId: string,
  spec: ResourceConstraintSpec,
): void {
  const existing = getResourceConstraints(resourceId);
  if (!existing) {
    registerResourceConstraints(resourceId, spec);
    return;
  }

  const mergedInvariants: CrossFieldInvariant[] = [
    ...(existing.crossFieldInvariants ?? []),
  ];
  const seenIds = new Set(mergedInvariants.map((item) => item.id));
  for (const inv of spec.crossFieldInvariants ?? []) {
    if (!seenIds.has(inv.id)) {
      seenIds.add(inv.id);
      mergedInvariants.push(inv);
    }
  }

  registerResourceConstraints(resourceId, {
    fields: {
      ...existing.fields,
      ...spec.fields,
    },
    ...(mergedInvariants.length > 0
      ? { crossFieldInvariants: mergedInvariants }
      : {}),
    ...(spec.preferredOrder ?? existing.preferredOrder
      ? { preferredOrder: spec.preferredOrder ?? existing.preferredOrder }
      : {}),
  });
}

function registerModelAndMemoryConstraints(): void {
  mergeResourceConstraints("komari_decision", {
    fields: {
      jev_base_url: { kind: "custom", validate: validateJevBaseUrl },
      jev_api_key: { kind: "custom", validate: validateJevApiKey },
      jev_model: { kind: "string", nonEmpty: true },
      jev_http_timeout_seconds: {
        kind: "custom",
        validate: (value) => validatePositiveFiniteNumber(value),
      },
      jev_request_timeout_seconds: {
        kind: "custom",
        validate: (value) => validatePositiveFiniteNumber(value),
      },
    },
  });

  mergeResourceConstraints("embedding_provider", {
    fields: {
      embedding_api_url: { kind: "string" },
      embedding_model: { kind: "string" },
      embedding_api_key: {
        kind: "custom",
        validate: validateOptionalSecretString,
      },
      embedding_dimension: { kind: "integer", min: 1, max: 65536 },
      rerank_enabled: { kind: "boolean" },
      rerank_api_url: { kind: "string" },
      rerank_api_key: {
        kind: "custom",
        validate: validateOptionalSecretString,
      },
      rerank_model: { kind: "string" },
      rerank_top_n: { kind: "integer", min: 1, max: 50 },
      request_connect_timeout_seconds: { kind: "number", min: 0.1, max: 60 },
      request_read_timeout_seconds: { kind: "number", min: 0.1, max: 300 },
      request_total_timeout_seconds: { kind: "number", min: 0.1, max: 600 },
      request_retry_attempts: { kind: "integer", min: 1, max: 3 },
      request_retry_backoff_seconds: { kind: "number", min: 0, max: 5 },
      response_max_bytes: { kind: "integer", min: 1024, max: 67108864 },
    },
  });

  mergeResourceConstraints("komari_memory", {
    fields: {
      hindsight_base_url: { kind: "string" },
      hindsight_bank_id: { kind: "string" },
      hindsight_api_key: {
        kind: "custom",
        validate: validateOptionalSecretString,
      },
      hindsight_request_timeout_seconds: {
        kind: "custom",
        validate: (value) => validatePositiveFiniteNumber(value, 120),
      },
      hindsight_recovery_interval_seconds: {
        kind: "custom",
        validate: (value) => validatePositiveFiniteNumber(value, 3600),
      },
    },
  });
}

function renderGenericCard(props: CardRendererProps) {
  return createElement(GenericSettingsCard, props);
}

/** Register validation constraints and all C03/C04 model and memory cards. */
export function registerModelAndMemorySection(
  register: (cardId: string, renderer: CardRenderer) => void = registerSettingsCard,
): void {
  registerModelAndMemoryConstraints();
  for (const cardId of MODEL_AND_MEMORY_CARD_IDS) {
    register(cardId, renderGenericCard);
  }
}
