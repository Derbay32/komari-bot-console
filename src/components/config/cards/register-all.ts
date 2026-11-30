import { registerAccountSecurityCard } from "@/components/config/cards/account-security-card";
import { registerAgentBindingCards } from "@/components/config/cards/agent-bindings-card";
import { registerAgentProviderCard } from "@/components/config/cards/agent-provider-card";
import { registerBotBasicsCards } from "@/components/config/cards/bot-basics-cards";
import { registerGroupAdmissionCard } from "@/components/config/cards/group-admission-card";
import type { CardRenderer } from "@/components/config/card-registry";
import { registerChatAndDecisionSection } from "@/lib/settings/sections/chat-and-decision";
import { registerDiagnosticsSection } from "@/lib/settings/sections/diagnostics";
import { registerEntertainmentCards } from "@/lib/settings/sections/entertainment";
import { registerKnowledgeAndHelpSection } from "@/lib/settings/sections/knowledge-and-help";
import { registerModelAndMemorySection } from "@/lib/settings/sections/model-and-memory";
import { registerSummarySection } from "@/lib/settings/sections/summary";
import { registerWebSearchSection } from "@/lib/settings/sections/web-search";

let registered = false;

export function registerAllImplementedCards(
  register: (cardId: string, renderer: CardRenderer) => void,
): void {
  if (registered) {
    return;
  }
  registered = true;
  registerBotBasicsCards(register);
  registerChatAndDecisionSection(register);
  registerModelAndMemorySection(register);
  registerWebSearchSection(register);
  registerGroupAdmissionCard();
  registerAgentProviderCard();
  registerAgentBindingCards();
  registerKnowledgeAndHelpSection(register);
  registerSummarySection(register);
  registerEntertainmentCards(register);
  registerDiagnosticsSection(register);
  registerAccountSecurityCard();
}
