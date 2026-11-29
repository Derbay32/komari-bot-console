"use client";

import { createElement, type ReactNode } from "react";

import {
  type CardRenderer,
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import { WebSearchCard } from "@/components/config/cards/web-search-card";
import { GenericSettingsCard } from "@/components/config/generic-settings-card";
import {
  registerResourceConstraints,
  type ResourceConstraintSpec,
} from "@/lib/settings/constraints";

/** Ordered card IDs belonging to settings category C10 (联网搜索). */
export const WEB_SEARCH_CARD_IDS = [
  "web-search",
  "web-fetch",
  "search-resilience",
] as const;

export type WebSearchCardId = (typeof WEB_SEARCH_CARD_IDS)[number];

function isPrintableNonSpaceAscii(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x21 || code > 0x7e) {
      return false;
    }
  }
  return true;
}

/** Validate `search_api_key`: empty/unset/mask allowed, otherwise printable non-space ASCII only. */
function validateSearchApiKey(value: unknown): string | null {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    value === "******"
  ) {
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

const KOMARI_SEARCH_CONSTRAINTS: ResourceConstraintSpec = {
  fields: {
    search_enabled: { kind: "boolean" },
    search_provider: { kind: "enum", options: ["tavily", "exa"] },
    search_api_key: { kind: "custom", validate: validateSearchApiKey },
    max_results: { kind: "integer", min: 1, max: 10 },
    result_content_limit: { kind: "integer", min: 80, max: 1000 },
    search_timeout_seconds: { kind: "number", min: 1, max: 60 },
    tavily_include_answer: { kind: "boolean" },
    tavily_search_depth: { kind: "enum", options: ["basic", "advanced"] },
    exa_search_type: { kind: "enum", options: ["neural", "keyword", "auto"] },
    exa_fetch_format: {
      kind: "enum",
      options: ["text", "highlights", "summary"],
    },
    fetch_enabled: { kind: "boolean" },
    fetch_max_urls: { kind: "integer", min: 1, max: 5 },
    fetch_content_limit: { kind: "integer", min: 500, max: 10000 },
    fetch_timeout_seconds: { kind: "number", min: 1, max: 60 },
    circuit_breaker_failure_threshold: { kind: "integer", min: 1, max: 10 },
    circuit_breaker_recovery_seconds: { kind: "number", min: 1, max: 300 },
  },
};

function renderWebSearchCard(props: CardRendererProps): ReactNode {
  return createElement(WebSearchCard, props);
}

function renderGenericCard(props: CardRendererProps): ReactNode {
  return createElement(GenericSettingsCard, props);
}

/** Register `komari_search` validation constraints and all 3 C10 card renderers. */
export function registerWebSearchSection(
  register: (cardId: string, renderer: CardRenderer) => void = registerSettingsCard,
): void {
  registerResourceConstraints("komari_search", KOMARI_SEARCH_CONSTRAINTS);
  for (const cardId of WEB_SEARCH_CARD_IDS) {
    if (cardId === "web-search") {
      register(cardId, renderWebSearchCard);
    } else {
      register(cardId, renderGenericCard);
    }
  }
}
