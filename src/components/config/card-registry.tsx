"use client";

import type { ReactNode } from "react";

import type { ConfigResourceDetail } from "@/lib/hooks/use-config";
import type { SettingsCardMeta } from "@/lib/settings/catalog";
import type { SettingsCategoryId } from "@/lib/settings/catalog";

export type CardSaveAllOutcome = {
  readonly ok: boolean;
};

export type CardDraftController = {
  readonly cardId: string;
  readonly isDirty: boolean;
  readonly save: () => Promise<boolean>;
  readonly discard: () => void;
};

export type CardRendererProps = {
  readonly card: SettingsCardMeta;
  readonly detailsByResourceId: Readonly<Record<string, ConfigResourceDetail | undefined>>;
  readonly registerDraftController: (controller: CardDraftController) => () => void;
};

export type CardRenderer = (props: CardRendererProps) => ReactNode;

const cardRegistry = new Map<string, CardRenderer>();
let allCardsRegistered = false;
let cardRegistryInitializer:
  | ((register: (cardId: string, renderer: CardRenderer) => void) => void)
  | null = null;

export function registerSettingsCard(cardId: string, renderer: CardRenderer): void {
  cardRegistry.set(cardId, renderer);
}

export function getRegisteredSettingsCard(cardId: string): CardRenderer | null {
  return cardRegistry.get(cardId) ?? null;
}

export function setCardRegistryInitializer(
  initializer: (
    register: (cardId: string, renderer: CardRenderer) => void,
  ) => void,
): void {
  cardRegistryInitializer = initializer;
}

/** Register all implemented settings cards idempotently before slot lookup. */
export function ensureAllCardsRegistered(): void {
  if (allCardsRegistered || !cardRegistryInitializer) {
    return;
  }
  allCardsRegistered = true;
  cardRegistryInitializer(registerSettingsCard);
}

export function getRequiredResourceIdsForCategory(
  categoryId: SettingsCategoryId,
): readonly string[] {
  switch (categoryId) {
    case "C01":
      return ["komari_context", "user_data"];
    case "C02":
      return ["komari_chat", "komari_decision"];
    case "C03":
      return ["komari_decision", "embedding_provider"];
    case "C10":
      return ["komari_search"];
    case "C04":
      return ["komari_memory"];
    case "C05":
      return ["komari_knowledge", "komari_chat", "komari_help", "komari_custom"];
    case "C06":
      return ["group_history_summary"];
    case "C07":
      return ["sr", "komari_roulette"];
    case "C08":
      return ["komari_sentry"];
    case "C09":
      return [];
  }
}
