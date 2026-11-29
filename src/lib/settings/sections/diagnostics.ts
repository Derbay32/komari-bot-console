"use client";

import { createElement } from "react";

import {
  type CardRenderer,
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import {
  SENTRY_LOG_LEVELS,
  SentryLogsCard,
} from "@/components/config/cards/sentry-logs-card";
import { GenericSettingsCard } from "@/components/config/generic-settings-card";
import {
  getResourceConstraints,
  registerResourceConstraints,
  type ResourceConstraintSpec,
} from "@/lib/settings/constraints";

/** Ordered card IDs belonging to settings category C08 (运行诊断). */
export const DIAGNOSTICS_CARD_IDS = [
  "sentry-connection",
  "sentry-logs",
  "sentry-sampling",
] as const;

export type DiagnosticsCardId = (typeof DIAGNOSTICS_CARD_IDS)[number];

function hasWhitespaceOrControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f || /\s/.test(value[i])) {
      return true;
    }
  }
  return false;
}

/**
 * Validate `komari_sentry.dsn`: allow `""`, `null`, `undefined`, and masked `"******"`,
 * otherwise require a valid http/https Sentry DSN without whitespace or control chars.
 */
function validateSentryDsn(value: unknown): string | null {
  if (value === null || value === undefined || value === "" || value === "******") {
    return null;
  }
  if (typeof value !== "string") {
    return "请输入有效的 Sentry DSN 地址";
  }
  if (hasWhitespaceOrControlChars(value)) {
    return "Sentry DSN 不能包含空白或控制字符";
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return "请输入有效的 http:// 或 https:// Sentry DSN";
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "Sentry DSN 仅支持 http:// 或 https:// 协议";
  }
  if (!parsed.hostname) {
    return "请输入包含主机名的完整 Sentry DSN";
  }

  return null;
}

/** Validate optional text fields (`environment`, `release`) tolerating empty or unset values. */
function validateOptionalString(value: unknown): string | null {
  if (value === null || value === undefined || typeof value === "string") {
    return null;
  }
  return "请输入有效的文本";
}

const KOMARI_SENTRY_CONSTRAINTS: ResourceConstraintSpec = {
  fields: {
    sentry_enabled: { kind: "boolean" },
    dsn: { kind: "custom", validate: validateSentryDsn },
    environment: { kind: "custom", validate: validateOptionalString },
    release: { kind: "custom", validate: validateOptionalString },
    shutdown_timeout: { kind: "number", min: 0, max: 30 },
    attach_stacktrace: { kind: "boolean" },
    debug: { kind: "boolean" },
    breadcrumb_level: { kind: "enum", options: SENTRY_LOG_LEVELS },
    event_level: { kind: "enum", options: SENTRY_LOG_LEVELS },
    sentry_logs_level: { kind: "enum", options: SENTRY_LOG_LEVELS },
    max_breadcrumbs: { kind: "integer", min: 0, max: 2000 },
    send_default_pii: { kind: "boolean" },
    error_sample_rate: { kind: "number", min: 0, max: 1 },
    profiles_sample_rate: { kind: "number", min: 0, max: 1 },
    traces_sample_rate: { kind: "number", min: 0, max: 1 },
  },
};

function mergeKomariSentryConstraints(): void {
  const existing = getResourceConstraints("komari_sentry");
  if (!existing) {
    registerResourceConstraints("komari_sentry", KOMARI_SENTRY_CONSTRAINTS);
    return;
  }

  registerResourceConstraints("komari_sentry", {
    ...existing,
    fields: {
      ...existing.fields,
      ...KOMARI_SENTRY_CONSTRAINTS.fields,
    },
  });
}

function renderGenericCard(props: CardRendererProps) {
  return createElement(GenericSettingsCard, props);
}

function renderSentryLogsCard(props: CardRendererProps) {
  return createElement(SentryLogsCard, props);
}

/** Register `komari_sentry` constraints and all C08 (运行诊断) card renderers. */
export function registerDiagnosticsSection(
  register: (cardId: string, renderer: CardRenderer) => void = registerSettingsCard,
): void {
  mergeKomariSentryConstraints();
  register("sentry-connection", renderGenericCard);
  register("sentry-logs", renderSentryLogsCard);
  register("sentry-sampling", renderGenericCard);
}
