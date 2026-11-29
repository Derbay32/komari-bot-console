"use client";

import {
  type CardRenderer,
  type CardRendererProps,
  registerSettingsCard,
} from "@/components/config/card-registry";
import { GenericSettingsCard } from "@/components/config/generic-settings-card";

export function BotInfoCard(props: CardRendererProps) {
  return <GenericSettingsCard {...props} />;
}

export function FavorabilityCard(props: CardRendererProps) {
  return <GenericSettingsCard {...props} />;
}

/** Register editable C01 bot basics cards in the settings card registry. */
export function registerBotBasicsCards(
  register: (cardId: string, renderer: CardRenderer) => void = registerSettingsCard,
): void {
  register("bot-info", (props) => <BotInfoCard {...props} />);
  register("favorability", (props) => (
    <FavorabilityCard {...props} />
  ));
}
