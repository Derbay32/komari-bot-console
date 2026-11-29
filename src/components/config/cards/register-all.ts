import { registerAccountSecurityCard } from "@/components/config/cards/account-security-card";
import { registerAgentBindingCards } from "@/components/config/cards/agent-bindings-card";
import { registerAgentProviderCard } from "@/components/config/cards/agent-provider-card";
import { registerBotBasicsCards } from "@/components/config/cards/bot-basics-cards";
import { registerGroupAdmissionCard } from "@/components/config/cards/group-admission-card";
import type { CardRenderer } from "@/components/config/card-registry";

let registered = false;

export function registerAllImplementedCards(
  register: (cardId: string, renderer: CardRenderer) => void,
): void {
  if (registered) {
    return;
  }
  registered = true;
  registerBotBasicsCards(register);
  registerGroupAdmissionCard();
  registerAgentProviderCard();
  registerAgentBindingCards();
  registerAccountSecurityCard();
}
