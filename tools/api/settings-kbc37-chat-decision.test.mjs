import { after, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  configureQueryClient,
  resetCapturedHooks,
} from "./react-query-stub.mjs";
import { loadTypeScriptModule, toDataUrl } from "./typescript-modules.mjs";

const reactUrl = new URL("../../node_modules/react/index.js", import.meta.url).href;
const jsxRuntimeUrl = import.meta.resolve("react/jsx-runtime");
const queryStubUrl = new URL("./react-query-stub.mjs", import.meta.url).href;
const asyncUrl = loadTypeScriptModule("src/lib/async.ts");
const clientUrl = loadTypeScriptModule("src/lib/http/client.ts");
const auditUrl = loadTypeScriptModule("src/lib/http/audit.ts");
const copyUrl = loadTypeScriptModule("src/lib/settings/copy.ts");
const catalogUrl = loadTypeScriptModule("src/lib/settings/catalog.ts", {
  "./copy": copyUrl,
});
const useConfigUrl = loadTypeScriptModule("src/lib/hooks/use-config.ts", {
  "@tanstack/react-query": queryStubUrl,
  "@/lib/async": asyncUrl,
  "@/lib/http/audit": auditUrl,
  "@/lib/http/client": clientUrl,
});
const cssStubUrl = toDataUrl(
  "export default new Proxy({}, { get: (_t, k) => String(k) });",
);
const antdStubUrl = toDataUrl(`
  import React from ${JSON.stringify(reactUrl)};
  export const App = {
    useApp: () => ({
      message: {
        success: (msg) => { globalThis.__kbc37Toasts?.push(msg); },
        error: () => {},
      },
    }),
  };
`);
const constraintsUrl = loadTypeScriptModule("src/lib/settings/constraints.ts", {
  "@/lib/settings/catalog": catalogUrl,
});
const saveCoordinatorUrl = loadTypeScriptModule(
  "src/lib/settings/save-coordinator.ts",
  {
    "@/lib/hooks/use-config": useConfigUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/copy": copyUrl,
  },
);
const fieldStatusBadgesUrl = loadTypeScriptModule(
  "src/components/config/controls/field-status-badges.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const readCardsUrl = loadTypeScriptModule(
  "src/components/config/cards/bot-basics-read-cards.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const cardRegistryUrl = loadTypeScriptModule(
  "src/components/config/card-registry.tsx",
  {},
);
const colorFieldControlUrl = loadTypeScriptModule(
  "src/components/config/controls/color-field-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const rewriteRulesControlUrl = loadTypeScriptModule(
  "src/components/config/controls/rewrite-rules-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/copy": copyUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const secretFieldControlUrl = loadTypeScriptModule(
  "src/components/config/controls/secret-field-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/hooks/use-config": useConfigUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
    "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const stringListControlUrl = loadTypeScriptModule(
  "src/components/config/controls/string-list-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/copy": copyUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const genericCardUrl = loadTypeScriptModule(
  "src/components/config/generic-settings-card.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/hooks/use-config": useConfigUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/controls/color-field-control": colorFieldControlUrl,
    "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
    "@/components/config/controls/rewrite-rules-control":
      rewriteRulesControlUrl,
    "@/components/config/controls/secret-field-control": secretFieldControlUrl,
    "@/components/config/controls/string-list-control": stringListControlUrl,
    "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const chatAndDecisionUrl = loadTypeScriptModule(
  "src/lib/settings/sections/chat-and-decision.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
  },
);

const { ApiError } = await import(clientUrl);
const catalogMod = await import(catalogUrl);
const copyMod = await import(copyUrl);
const constraintsMod = await import(constraintsUrl);
const saveMod = await import(saveCoordinatorUrl);
const genericCardMod = await import(genericCardUrl);
const registryMod = await import(cardRegistryUrl);
const sectionMod = await import(chatAndDecisionUrl);
const React = await import(reactUrl);
const { renderToStaticMarkup } = await import(
  new URL("../../node_modules/react-dom/server.js", import.meta.url).href
);

const EXPECTED_C02_CARD_IDS = [
  "chat-basics",
  "chat-context",
  "proactive",
  "tools",
  "reply-fulfillment",
  "images",
  "decision-basics",
  "decision-execution",
];

function makeKomariChatDetail(overrides = {}) {
  const defaultValues = {
    chat_enabled: true,
    face_reaction_enabled: true,
    face_reaction_id: "76",
    context_max_estimated_tokens: 4096,
    context_max_utf8_bytes: 16384,
    context_messages_limit: 20,
    proactive_enabled: false,
    proactive_cooldown: 60,
    proactive_max_per_hour: 10,
    proactive_reservation_ttl_seconds: 120,
    agent_max_rounds: 5,
    agent_max_tool_calls_per_round: 4,
    agent_max_total_tool_calls: 12,
    reply_fulfillment_batch_size: 20,
    reply_fulfillment_freshness_seconds: 120,
    reply_fulfillment_lease_seconds: 180,
    reply_fulfillment_max_attempts: 5,
    reply_fulfillment_retry_base_seconds: 5,
    reply_fulfillment_retry_max_seconds: 300,
    reply_fulfillment_tombstone_retention_days: 30,
    reply_fulfillment_worker_interval_seconds: 10,
    vision_image_download_concurrency: 2,
    vision_image_download_connect_timeout_seconds: 5.0,
    vision_image_download_max_bytes: 2097152,
    vision_image_download_max_count: 4,
    vision_image_download_max_pixels: 16000000,
    vision_image_download_read_timeout_seconds: 15.0,
    vision_image_download_total_max_bytes: 8388608,
    vision_image_download_total_timeout_seconds: 30.0,
  };
  return {
    resource_id: "komari_chat",
    display_name: "Komari Chat",
    config_source: "sqlite",
    fields: Object.keys(defaultValues),
    field_descriptions: {},
    field_metadata: {},
    sections: [],
    revision: 10,
    updated_at: "2026-11-29T10:00:00Z",
    ...overrides,
    values: {
      ...defaultValues,
      ...(overrides.values ?? {}),
    },
    field_states: overrides.field_states ?? {},
  };
}

function makeKomariDecisionDetail(overrides = {}) {
  const defaultValues = {
    bot_aliases: ["小鞠", "Komari"],
    max_concurrent_decisions: 4,
    max_queued_messages_per_group: 8,
    optional_reply_probability: 0.35,
    queue_timeout_seconds: 15.0,
    reference_timeout_seconds: 5.0,
    decision_log_retention_days: 7,
  };
  return {
    resource_id: "komari_decision",
    display_name: "Komari Decision",
    config_source: "sqlite",
    fields: Object.keys(defaultValues),
    field_descriptions: {},
    field_metadata: {},
    sections: [],
    revision: 4,
    updated_at: "2026-11-29T10:00:00Z",
    ...overrides,
    values: {
      ...defaultValues,
      ...(overrides.values ?? {}),
    },
    field_states: overrides.field_states ?? {},
  };
}

function buildValidDraftForCard(cardId) {
  const chatValues = makeKomariChatDetail().values;
  const decisionValues = makeKomariDecisionDetail().values;
  const draft = {};
  for (const field of catalogMod.getFieldsForCard(cardId)) {
    if (field.resourceId === "komari_chat") {
      draft[field.key] = chatValues[field.fieldName];
    } else if (field.resourceId === "komari_decision") {
      draft[field.key] = decisionValues[field.fieldName];
    }
  }
  return draft;
}

function assertInvariantsHold(invariants, state) {
  for (const inv of invariants) {
    assert.equal(
      inv.predicate(state),
      true,
      `Invariant ${inv.id} failed for state: ${JSON.stringify(state)}`,
    );
  }
}

const originalFetch = globalThis.fetch;

beforeEach(() => {
  resetCapturedHooks();
  globalThis.__kbc37Toasts = [];
  configureQueryClient({
    setQueryData: () => {},
    invalidateQueries: () => Promise.resolve(),
  });
});

after(() => {
  globalThis.fetch = originalFetch;
});

describe("KBC-37 section registration & safe constraint merge", () => {
  it("exports all 8 C02 card IDs and registers them with GenericSettingsCard while preserving sibling resource constraints", () => {
    assert.deepEqual([...sectionMod.CHAT_AND_DECISION_CARD_IDS], EXPECTED_C02_CARD_IDS);

    const catalogC02Ids = catalogMod
      .getCardsForCategory("C02")
      .map((card) => card.id);
    assert.deepEqual(catalogC02Ids, EXPECTED_C02_CARD_IDS);

    // Pre-populate sibling constraints on komari_chat (KBC-38) and komari_decision (KBC-30)
    constraintsMod.registerResourceConstraints("komari_chat", {
      fields: {
        knowledge_enabled: { kind: "boolean" },
        knowledge_limit: { kind: "integer", min: 1, max: 20 },
      },
      crossFieldInvariants: [
        {
          id: "sibling-chat-invariant",
          fields: ["knowledge_enabled", "knowledge_limit"],
          message: "sibling",
          predicate: () => true,
        },
      ],
      preferredOrder: ["knowledge_enabled"],
    });
    constraintsMod.registerResourceConstraints("komari_decision", {
      fields: {
        jev_model: { kind: "string", nonEmpty: true },
      },
      preferredOrder: ["jev_model"],
    });

    sectionMod.registerChatAndDecisionSection();
    // Idempotent second call must not duplicate invariants or lose fields
    sectionMod.registerChatAndDecisionSection();

    for (const cardId of EXPECTED_C02_CARD_IDS) {
      const renderer = registryMod.getRegisteredSettingsCard(cardId);
      assert.equal(typeof renderer, "function", `missing renderer for ${cardId}`);
      const cardMeta = catalogMod.SETTINGS_CARDS.find((c) => c.id === cardId);
      const element = renderer({
        card: cardMeta,
        detailsByResourceId: {},
        registerDraftController: () => () => {},
      });
      assert.ok(React.isValidElement(element), `${cardId} renderer must return React element`);
    }

    const chatConstraints = constraintsMod.getResourceConstraints("komari_chat");
    assert.ok(chatConstraints.fields.knowledge_enabled);
    assert.ok(chatConstraints.fields.knowledge_limit);
    assert.ok(chatConstraints.fields.chat_enabled);
    assert.equal(
      chatConstraints.crossFieldInvariants.filter(
        (inv) => inv.id === "sibling-chat-invariant",
      ).length,
      1,
    );
    assert.ok(chatConstraints.preferredOrder.includes("knowledge_enabled"));

    const decisionConstraints = constraintsMod.getResourceConstraints("komari_decision");
    assert.ok(decisionConstraints.fields.jev_model);
    assert.ok(decisionConstraints.fields.bot_aliases);
    assert.ok(decisionConstraints.fields.decision_log_retention_days);
    assert.ok(decisionConstraints.preferredOrder.includes("jev_model"));
  });

  it("covers every field across all 8 C02 cards and renders each card view cleanly", () => {
    sectionMod.registerChatAndDecisionSection();

    const details = {
      komari_chat: makeKomariChatDetail(),
      komari_decision: makeKomariDecisionDetail(),
    };

    const expectedCounts = {
      "chat-basics": 3,
      "chat-context": 3,
      proactive: 4,
      tools: 3,
      "reply-fulfillment": 8,
      images: 8,
      "decision-basics": 1,
      "decision-execution": 6,
    };

    let totalFields = 0;
    for (const cardId of EXPECTED_C02_CARD_IDS) {
      const cardMeta = catalogMod.SETTINGS_CARDS.find((c) => c.id === cardId);
      const fields = catalogMod.getFieldsForCard(cardId);
      assert.equal(fields.length, expectedCounts[cardId], `unexpected field count for ${cardId}`);
      totalFields += fields.length;

      for (const field of fields) {
        const spec = constraintsMod.getResourceConstraints(field.resourceId);
        assert.ok(
          spec?.fields[field.fieldName],
          `missing constraint for ${field.key}`,
        );
      }

      const baselineState = genericCardMod.createInitialGenericCardState(fields, details);
      const validation = constraintsMod.validateCardFields(fields, baselineState.draftValues);
      assert.equal(validation.valid, true, `baseline invalid for ${cardId}: ${JSON.stringify(validation.fieldErrors)}`);

      const html = renderToStaticMarkup(
        React.createElement(genericCardMod.GenericSettingsCardView, {
          card: cardMeta,
          fields,
          detailsByResourceId: details,
          state: baselineState,
          onFieldChange: () => {},
          onSave: () => {},
        }),
      );
      assert.match(html, new RegExp(`data-card-id="${cardId}"`));
      assert.match(html, new RegExp(copyMod.SETTINGS_TEXT_COPY[cardMeta.titleKey]));
    }
    assert.equal(totalFields, 36);
  });
});

describe("KBC-37 field boundary validation", () => {
  beforeEach(() => {
    sectionMod.registerChatAndDecisionSection();
  });

  it("validates chat-basics, chat-context, proactive, tools, reply-fulfillment, and images numeric/boolean/string boundaries", () => {
    const integerCases = [
      ["chat-context", "komari_chat.context_max_estimated_tokens", 256, 32000],
      ["chat-context", "komari_chat.context_max_utf8_bytes", 1024, 131072],
      ["chat-context", "komari_chat.context_messages_limit", 5, 50],
      ["proactive", "komari_chat.proactive_cooldown", 5, 3600],
      ["proactive", "komari_chat.proactive_max_per_hour", 1, 800],
      ["proactive", "komari_chat.proactive_reservation_ttl_seconds", 30, 900],
      ["tools", "komari_chat.agent_max_rounds", 2, 20],
      ["tools", "komari_chat.agent_max_tool_calls_per_round", 1, 8],
      ["tools", "komari_chat.agent_max_total_tool_calls", 2, 64],
      ["reply-fulfillment", "komari_chat.reply_fulfillment_batch_size", 1, 200],
      ["reply-fulfillment", "komari_chat.reply_fulfillment_freshness_seconds", 30, 300],
      ["reply-fulfillment", "komari_chat.reply_fulfillment_lease_seconds", 30, 900],
      ["reply-fulfillment", "komari_chat.reply_fulfillment_max_attempts", 1, 100],
      ["reply-fulfillment", "komari_chat.reply_fulfillment_retry_base_seconds", 1, 300],
      ["reply-fulfillment", "komari_chat.reply_fulfillment_retry_max_seconds", 1, 86400],
      ["reply-fulfillment", "komari_chat.reply_fulfillment_tombstone_retention_days", 1, 365],
      ["reply-fulfillment", "komari_chat.reply_fulfillment_worker_interval_seconds", 1, 300],
      ["images", "komari_chat.vision_image_download_concurrency", 1, 4],
      ["images", "komari_chat.vision_image_download_max_bytes", 65536, 16777216],
      ["images", "komari_chat.vision_image_download_max_count", 1, 8],
      ["images", "komari_chat.vision_image_download_max_pixels", 1000000, 100000000],
      ["images", "komari_chat.vision_image_download_total_max_bytes", 65536, 33554432],
    ];

    for (const [cardId, key, min, max] of integerCases) {
      const field = catalogMod
        .getFieldsForCard(cardId)
        .find((entry) => entry.key === key);
      assert.ok(field, `missing field ${key}`);
      assert.equal(constraintsMod.validateFieldValue(field, min), null, `${key} min ${min}`);
      assert.equal(constraintsMod.validateFieldValue(field, max), null, `${key} max ${max}`);
      assert.ok(constraintsMod.validateFieldValue(field, min - 1), `${key} below min`);
      assert.ok(constraintsMod.validateFieldValue(field, max + 1), `${key} above max`);
      assert.ok(constraintsMod.validateFieldValue(field, min + 0.5), `${key} float rejected`);
      assert.ok(constraintsMod.validateFieldValue(field, ""), `${key} empty rejected`);
    }

    const floatCases = [
      ["images", "komari_chat.vision_image_download_connect_timeout_seconds", 0.5, 15.0],
      ["images", "komari_chat.vision_image_download_read_timeout_seconds", 1.0, 60.0],
      ["images", "komari_chat.vision_image_download_total_timeout_seconds", 5.0, 90.0],
    ];

    for (const [cardId, key, min, max] of floatCases) {
      const field = catalogMod
        .getFieldsForCard(cardId)
        .find((entry) => entry.key === key);
      assert.equal(constraintsMod.validateFieldValue(field, min), null);
      assert.equal(constraintsMod.validateFieldValue(field, max), null);
      assert.equal(constraintsMod.validateFieldValue(field, (min + max) / 2), null);
      assert.ok(constraintsMod.validateFieldValue(field, min - 0.1));
      assert.ok(constraintsMod.validateFieldValue(field, max + 0.1));
      assert.ok(constraintsMod.validateFieldValue(field, Number.NaN));
    }

    const basicsFields = catalogMod.getFieldsForCard("chat-basics");
    assert.equal(
      constraintsMod.validateCardFields(basicsFields, {
        "komari_chat.chat_enabled": false,
        "komari_chat.face_reaction_enabled": true,
        "komari_chat.face_reaction_id": "",
      }).valid,
      true,
    );
    const invalidBasics = constraintsMod.validateCardFields(basicsFields, {
      "komari_chat.chat_enabled": "true",
      "komari_chat.face_reaction_enabled": 1,
      "komari_chat.face_reaction_id": 76,
    });
    assert.equal(invalidBasics.valid, false);
    assert.ok(invalidBasics.fieldErrors["komari_chat.chat_enabled"]);
    assert.ok(invalidBasics.fieldErrors["komari_chat.face_reaction_enabled"]);
    assert.ok(invalidBasics.fieldErrors["komari_chat.face_reaction_id"]);

    const proactiveFields = catalogMod.getFieldsForCard("proactive");
    const invalidProactiveToggle = constraintsMod.validateCardFields(proactiveFields, {
      ...buildValidDraftForCard("proactive"),
      "komari_chat.proactive_enabled": "yes",
    });
    assert.equal(invalidProactiveToggle.valid, false);
    assert.ok(invalidProactiveToggle.fieldErrors["komari_chat.proactive_enabled"]);
  });

  it("validates decision-execution boundaries (0..1, 1..30, >= 1, > 0) and bot_aliases list validation", () => {
    const execFields = catalogMod.getFieldsForCard("decision-execution");

    assert.equal(
      constraintsMod.validateCardFields(execFields, {
        "komari_decision.max_concurrent_decisions": 1,
        "komari_decision.max_queued_messages_per_group": 1,
        "komari_decision.optional_reply_probability": 0.0,
        "komari_decision.queue_timeout_seconds": 0.01,
        "komari_decision.reference_timeout_seconds": 0.5,
        "komari_decision.decision_log_retention_days": 1,
      }).valid,
      true,
    );

    assert.equal(
      constraintsMod.validateCardFields(execFields, {
        "komari_decision.max_concurrent_decisions": 100,
        "komari_decision.max_queued_messages_per_group": 200,
        "komari_decision.optional_reply_probability": 1.0,
        "komari_decision.queue_timeout_seconds": 60,
        "komari_decision.reference_timeout_seconds": 30,
        "komari_decision.decision_log_retention_days": 30,
      }).valid,
      true,
    );

    const invalidExec = constraintsMod.validateCardFields(execFields, {
      "komari_decision.max_concurrent_decisions": 0,
      "komari_decision.max_queued_messages_per_group": 1.5,
      "komari_decision.optional_reply_probability": 1.01,
      "komari_decision.queue_timeout_seconds": 0,
      "komari_decision.reference_timeout_seconds": -0.5,
      "komari_decision.decision_log_retention_days": 31,
    });
    assert.equal(invalidExec.valid, false);
    assert.ok(invalidExec.fieldErrors["komari_decision.max_concurrent_decisions"]);
    assert.ok(invalidExec.fieldErrors["komari_decision.max_queued_messages_per_group"]);
    assert.ok(invalidExec.fieldErrors["komari_decision.optional_reply_probability"]);
    assert.ok(invalidExec.fieldErrors["komari_decision.queue_timeout_seconds"]);
    assert.ok(invalidExec.fieldErrors["komari_decision.reference_timeout_seconds"]);
    assert.ok(invalidExec.fieldErrors["komari_decision.decision_log_retention_days"]);

    // Negative probability and retention_days = 0 also fail
    const invalidLowExec = constraintsMod.validateCardFields(execFields, {
      ...buildValidDraftForCard("decision-execution"),
      "komari_decision.optional_reply_probability": -0.01,
      "komari_decision.decision_log_retention_days": 0,
      "komari_decision.queue_timeout_seconds": Number.POSITIVE_INFINITY,
    });
    assert.equal(invalidLowExec.valid, false);
    assert.ok(invalidLowExec.fieldErrors["komari_decision.optional_reply_probability"]);
    assert.ok(invalidLowExec.fieldErrors["komari_decision.decision_log_retention_days"]);
    assert.ok(invalidLowExec.fieldErrors["komari_decision.queue_timeout_seconds"]);

    // bot_aliases list validation
    const aliasField = catalogMod
      .getFieldsForCard("decision-basics")
      .find((entry) => entry.key === "komari_decision.bot_aliases");
    assert.equal(constraintsMod.validateFieldValue(aliasField, []), null);
    assert.equal(constraintsMod.validateFieldValue(aliasField, ["小鞠", "Komari"]), null);
    assert.ok(constraintsMod.validateFieldValue(aliasField, "小鞠"));
    assert.ok(constraintsMod.validateFieldValue(aliasField, null));
    assert.ok(constraintsMod.validateFieldValue(aliasField, ["小鞠", 123]));
    assert.ok(constraintsMod.validateFieldValue(aliasField, [""]));
    assert.ok(constraintsMod.validateFieldValue(aliasField, ["小鞠", "   \t  "]));
  });
});

describe("KBC-37 cross-field invariants & patch ordering", () => {
  beforeEach(() => {
    sectionMod.registerChatAndDecisionSection();
  });

  it("enforces all 4 komari_chat cross-field invariants in card validation", () => {
    const toolsFields = catalogMod.getFieldsForCard("tools");

    const perRoundExceedsTotal = constraintsMod.validateCardFields(toolsFields, {
      "komari_chat.agent_max_rounds": 4,
      "komari_chat.agent_max_tool_calls_per_round": 6,
      "komari_chat.agent_max_total_tool_calls": 4,
    });
    assert.equal(perRoundExceedsTotal.valid, false);
    assert.ok(perRoundExceedsTotal.fieldErrors["komari_chat.agent_max_total_tool_calls"]);

    const totalExceedsProduct = constraintsMod.validateCardFields(toolsFields, {
      "komari_chat.agent_max_rounds": 2,
      "komari_chat.agent_max_tool_calls_per_round": 3,
      "komari_chat.agent_max_total_tool_calls": 10,
    });
    assert.equal(totalExceedsProduct.valid, false);
    assert.ok(totalExceedsProduct.fieldErrors["komari_chat.agent_max_total_tool_calls"]);

    assert.equal(
      constraintsMod.validateCardFields(toolsFields, {
        "komari_chat.agent_max_rounds": 4,
        "komari_chat.agent_max_tool_calls_per_round": 4,
        "komari_chat.agent_max_total_tool_calls": 16,
      }).valid,
      true,
    );

    const imageFields = catalogMod.getFieldsForCard("images");
    const badTotalBytes = constraintsMod.validateCardFields(imageFields, {
      ...buildValidDraftForCard("images"),
      "komari_chat.vision_image_download_max_bytes": 4194304,
      "komari_chat.vision_image_download_total_max_bytes": 2097152,
    });
    assert.equal(badTotalBytes.valid, false);
    assert.ok(badTotalBytes.fieldErrors["komari_chat.vision_image_download_total_max_bytes"]);

    const badTotalTimeout = constraintsMod.validateCardFields(imageFields, {
      ...buildValidDraftForCard("images"),
      "komari_chat.vision_image_download_connect_timeout_seconds": 12.0,
      "komari_chat.vision_image_download_total_timeout_seconds": 8.0,
    });
    assert.equal(badTotalTimeout.valid, false);
    assert.ok(
      badTotalTimeout.fieldErrors["komari_chat.vision_image_download_total_timeout_seconds"],
    );
  });

  it("orders tools patches safely when both increasing and decreasing all 3 limits", async () => {
    const toolsFields = catalogMod.getFieldsForCard("tools");
    const chatInvariants =
      constraintsMod.getResourceConstraints("komari_chat").crossFieldInvariants;

    // Increasing: 3 * 2 = 6 -> 5 * 4 = 20
    let upDetail = makeKomariChatDetail({
      revision: 10,
      values: {
        agent_max_rounds: 3,
        agent_max_tool_calls_per_round: 2,
        agent_max_total_tool_calls: 6,
      },
    });
    const upCalls = [];
    const upResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.tools.title"],
      fields: toolsFields,
      detailsByResourceId: { komari_chat: upDetail },
      draftValues: {
        "komari_chat.agent_max_rounds": 5,
        "komari_chat.agent_max_tool_calls_per_round": 4,
        "komari_chat.agent_max_total_tool_calls": 20,
      },
      patchField: async (input) => {
        upCalls.push(input);
        upDetail = makeKomariChatDetail({
          revision: input.revision + 1,
          values: { ...upDetail.values, [input.fieldName]: input.data.value },
        });
        assertInvariantsHold(chatInvariants, upDetail.values);
        return upDetail;
      },
    });
    assert.equal(upResult.ok, true);
    assert.equal(upCalls.length, 3);
    assert.equal(upCalls[2].fieldName, "agent_max_total_tool_calls");

    // Decreasing: 5 * 4 = 20 -> 3 * 2 = 6 (must patch agent_max_total_tool_calls FIRST!)
    let downDetail = makeKomariChatDetail({
      revision: 20,
      values: {
        agent_max_rounds: 5,
        agent_max_tool_calls_per_round: 4,
        agent_max_total_tool_calls: 20,
      },
    });
    const downCalls = [];
    const downResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.tools.title"],
      fields: toolsFields,
      detailsByResourceId: { komari_chat: downDetail },
      draftValues: {
        "komari_chat.agent_max_rounds": 3,
        "komari_chat.agent_max_tool_calls_per_round": 2,
        "komari_chat.agent_max_total_tool_calls": 6,
      },
      patchField: async (input) => {
        downCalls.push(input);
        downDetail = makeKomariChatDetail({
          revision: input.revision + 1,
          values: { ...downDetail.values, [input.fieldName]: input.data.value },
        });
        assertInvariantsHold(chatInvariants, downDetail.values);
        return downDetail;
      },
    });
    assert.equal(downResult.ok, true);
    assert.equal(downCalls.length, 3);
    assert.equal(downCalls[0].fieldName, "agent_max_total_tool_calls");
  });

  it("orders images byte and timeout patches safely when both increasing and decreasing", async () => {
    const imageFields = catalogMod.getFieldsForCard("images");
    const chatInvariants =
      constraintsMod.getResourceConstraints("komari_chat").crossFieldInvariants;

    // Increasing both pairs: totals must precede per-image/connect limits
    let upDetail = makeKomariChatDetail({
      revision: 30,
      values: {
        vision_image_download_max_bytes: 1048576,
        vision_image_download_total_max_bytes: 2097152,
        vision_image_download_connect_timeout_seconds: 5.0,
        vision_image_download_total_timeout_seconds: 10.0,
      },
    });
    const upCalls = [];
    const upResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.images.title"],
      fields: imageFields,
      detailsByResourceId: { komari_chat: upDetail },
      draftValues: {
        ...buildValidDraftForCard("images"),
        "komari_chat.vision_image_download_max_bytes": 8388608,
        "komari_chat.vision_image_download_total_max_bytes": 16777216,
        "komari_chat.vision_image_download_connect_timeout_seconds": 15.0,
        "komari_chat.vision_image_download_total_timeout_seconds": 30.0,
      },
      patchField: async (input) => {
        upCalls.push(input.fieldName);
        upDetail = makeKomariChatDetail({
          revision: input.revision + 1,
          values: { ...upDetail.values, [input.fieldName]: input.data.value },
        });
        assertInvariantsHold(chatInvariants, upDetail.values);
        return upDetail;
      },
    });
    assert.equal(upResult.ok, true);
    assert.ok(
      upCalls.indexOf("vision_image_download_total_max_bytes") <
        upCalls.indexOf("vision_image_download_max_bytes"),
    );
    assert.ok(
      upCalls.indexOf("vision_image_download_total_timeout_seconds") <
        upCalls.indexOf("vision_image_download_connect_timeout_seconds"),
    );

    // Decreasing both pairs: per-image/connect limits must precede totals
    let downDetail = makeKomariChatDetail({
      revision: 40,
      values: {
        vision_image_download_max_bytes: 8388608,
        vision_image_download_total_max_bytes: 16777216,
        vision_image_download_connect_timeout_seconds: 15.0,
        vision_image_download_total_timeout_seconds: 30.0,
      },
    });
    const downCalls = [];
    const downResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.images.title"],
      fields: imageFields,
      detailsByResourceId: { komari_chat: downDetail },
      draftValues: {
        ...buildValidDraftForCard("images"),
        "komari_chat.vision_image_download_max_bytes": 1048576,
        "komari_chat.vision_image_download_total_max_bytes": 2097152,
        "komari_chat.vision_image_download_connect_timeout_seconds": 5.0,
        "komari_chat.vision_image_download_total_timeout_seconds": 10.0,
      },
      patchField: async (input) => {
        downCalls.push(input.fieldName);
        downDetail = makeKomariChatDetail({
          revision: input.revision + 1,
          values: { ...downDetail.values, [input.fieldName]: input.data.value },
        });
        assertInvariantsHold(chatInvariants, downDetail.values);
        return downDetail;
      },
    });
    assert.equal(downResult.ok, true);
    assert.ok(
      downCalls.indexOf("vision_image_download_max_bytes") <
        downCalls.indexOf("vision_image_download_total_max_bytes"),
    );
    assert.ok(
      downCalls.indexOf("vision_image_download_connect_timeout_seconds") <
        downCalls.indexOf("vision_image_download_total_timeout_seconds"),
    );
  });
});

describe("KBC-37 bot_aliases save, unknown field exclusion, and 409 conflict draft retention", () => {
  beforeEach(() => {
    sectionMod.registerChatAndDecisionSection();
  });

  it("saves bot_aliases list cleanly and blocks invalid list drafts before PATCH", async () => {
    const aliasFields = catalogMod.getFieldsForCard("decision-basics");
    let patchCount = 0;

    const invalidSave = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.decision-basics.title"],
      fields: aliasFields,
      detailsByResourceId: { komari_decision: makeKomariDecisionDetail() },
      draftValues: {
        "komari_decision.bot_aliases": ["小鞠", "   "],
      },
      patchField: async () => {
        patchCount += 1;
        return makeKomariDecisionDetail();
      },
    });
    assert.equal(invalidSave.overallStatus, "validation_error");
    assert.equal(patchCount, 0);
    assert.ok(invalidSave.fieldErrors["komari_decision.bot_aliases"]);

    const calls = [];
    const okSave = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.decision-basics.title"],
      fields: aliasFields,
      detailsByResourceId: { komari_decision: makeKomariDecisionDetail({ revision: 4 }) },
      draftValues: {
        "komari_decision.bot_aliases": ["小鞠", "Komari", "鞠"],
      },
      patchField: async (input) => {
        calls.push(input);
        return makeKomariDecisionDetail({
          revision: 5,
          values: { bot_aliases: input.data.value },
        });
      },
    });
    assert.equal(okSave.ok, true);
    assert.equal(okSave.overallStatus, "saved");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].resourceId, "komari_decision");
    assert.equal(calls[0].fieldName, "bot_aliases");
    assert.equal(calls[0].revision, 4);
    assert.deepEqual(calls[0].data, { value: ["小鞠", "Komari", "鞠"] });
    assert.match(calls[0].auditReason, /回复判定/);
    assert.match(calls[0].auditReason, /机器人称呼名单/);
    assert.doesNotMatch(calls[0].auditReason, /Komari/);
  });

  it("excludes unknown catalog fields from PATCH requests", async () => {
    const basicsFields = catalogMod.getFieldsForCard("chat-basics");
    const bogusField = {
      key: "komari_chat.unknown_ghost_field",
      cardId: "chat-basics",
      categoryId: "C02",
      kind: "text",
      source: "generic",
      wide: false,
      resourceId: "komari_chat",
      fieldName: "unknown_ghost_field",
      nestedPath: null,
      placeholderKey: null,
    };

    const calls = [];
    const result = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.chat-basics.title"],
      fields: [...basicsFields, bogusField],
      detailsByResourceId: { komari_chat: makeKomariChatDetail({ revision: 10 }) },
      draftValues: {
        "komari_chat.chat_enabled": false,
        "komari_chat.face_reaction_enabled": true,
        "komari_chat.face_reaction_id": "76",
        "komari_chat.unknown_ghost_field": "should-never-patch",
      },
      patchField: async (input) => {
        calls.push(input);
        return makeKomariChatDetail({
          revision: 11,
          values: { [input.fieldName]: input.data.value },
        });
      },
    });

    assert.equal(result.ok, true);
    assert.deepEqual(
      calls.map((c) => c.fieldName),
      ["chat_enabled"],
    );
  });

  it("preserves failed (409) and unsubmitted drafts across save result and background query refetch", async () => {
    const proactiveFields = catalogMod.getFieldsForCard("proactive");
    const initialDetail = makeKomariChatDetail({
      revision: 10,
      values: {
        proactive_enabled: false,
        proactive_cooldown: 60,
        proactive_max_per_hour: 10,
        proactive_reservation_ttl_seconds: 120,
      },
    });
    const details = { komari_chat: initialDetail };

    let cardState = genericCardMod.createInitialGenericCardState(proactiveFields, details);
    // Edit 3 of 4 fields; leave proactive_reservation_ttl_seconds clean
    cardState = genericCardMod.setFieldDraftValue(
      cardState,
      "komari_chat.proactive_enabled",
      true,
      proactiveFields.find((f) => f.fieldName === "proactive_enabled"),
    );
    cardState = genericCardMod.setFieldDraftValue(
      cardState,
      "komari_chat.proactive_cooldown",
      180,
      proactiveFields.find((f) => f.fieldName === "proactive_cooldown"),
    );
    cardState = genericCardMod.setFieldDraftValue(
      cardState,
      "komari_chat.proactive_max_per_hour",
      24,
      proactiveFields.find((f) => f.fieldName === "proactive_max_per_hour"),
    );

    const submittedDrafts = { ...cardState.draftValues };
    const saveResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.proactive.title"],
      fields: proactiveFields,
      detailsByResourceId: details,
      draftValues: submittedDrafts,
      patchField: async (input) => {
        if (input.fieldName === "proactive_enabled") {
          return makeKomariChatDetail({
            revision: 11,
            values: { proactive_enabled: true },
          });
        }
        throw new ApiError(409, {
          code: "revision_conflict",
          detail: "Revision mismatch",
        });
      },
    });

    assert.equal(saveResult.ok, false);
    assert.equal(saveResult.overallStatus, "partial");
    assert.equal(saveResult.fieldOutcomes["komari_chat.proactive_enabled"].status, "saved");
    assert.equal(saveResult.fieldOutcomes["komari_chat.proactive_cooldown"].status, "failed");
    assert.equal(saveResult.fieldOutcomes["komari_chat.proactive_max_per_hour"].status, "unsubmitted");
    assert.match(saveResult.bannerMessage, /配置已被其他操作修改/);

    cardState = genericCardMod.applySaveResultToState(
      cardState,
      proactiveFields,
      submittedDrafts,
      saveResult,
      details,
    );

    // Background refetch returns new remote values for all 4 fields
    const refetchedDetails = {
      komari_chat: makeKomariChatDetail({
        revision: 12,
        values: {
          proactive_enabled: true,
          proactive_cooldown: 90,
          proactive_max_per_hour: 15,
          proactive_reservation_ttl_seconds: 240,
        },
      }),
    };
    cardState = genericCardMod.reconcileGenericCardState(
      cardState,
      proactiveFields,
      refetchedDetails,
    );

    // Saved and clean fields reflect remote server state
    assert.equal(cardState.draftValues["komari_chat.proactive_enabled"], true);
    assert.equal(cardState.draftValues["komari_chat.proactive_reservation_ttl_seconds"], 240);
    // 409-failed and unsubmitted drafts are preserved, not overwritten by refetch
    assert.equal(cardState.draftValues["komari_chat.proactive_cooldown"], 180);
    assert.equal(cardState.baselineValues["komari_chat.proactive_cooldown"], 90);
    assert.equal(cardState.draftValues["komari_chat.proactive_max_per_hour"], 24);
    assert.equal(cardState.baselineValues["komari_chat.proactive_max_per_hour"], 15);
  });
});
