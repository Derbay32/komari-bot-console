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
        success: () => {},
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
const modelMemorySectionUrl = loadTypeScriptModule(
  "src/lib/settings/sections/model-and-memory.ts",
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
const badgesMod = await import(fieldStatusBadgesUrl);
const secretMod = await import(secretFieldControlUrl);
const registryMod = await import(cardRegistryUrl);
const sectionMod = await import(modelMemorySectionUrl);
const React = await import(reactUrl);
const { renderToStaticMarkup } = await import(
  new URL("../../node_modules/react-dom/server.js", import.meta.url).href
);

function getFieldSpec(key) {
  const spec = catalogMod.SETTINGS_FIELD_SPECS.find((item) => item.key === key);
  assert.ok(spec, `Expected field spec for ${key}`);
  return spec;
}

function getCardMeta(cardId) {
  const card = catalogMod.SETTINGS_CARDS.find((item) => item.id === cardId);
  assert.ok(card, `Expected card meta for ${cardId}`);
  return card;
}

function makeKomariDecisionDetail(overrides = {}) {
  return {
    resource_id: "komari_decision",
    display_name: "Komari Decision",
    config_source: "sqlite",
    fields: [
      "bot_aliases",
      "max_concurrent_decisions",
      "max_queued_messages_per_group",
      "optional_reply_probability",
      "queue_timeout_seconds",
      "reference_timeout_seconds",
      "decision_log_retention_days",
      "jev_base_url",
      "jev_api_key",
      "jev_model",
      "jev_http_timeout_seconds",
      "jev_request_timeout_seconds",
    ],
    field_descriptions: {},
    field_metadata: {
      jev_base_url: { secret: false, apply_mode: "immediate", section_id: null },
      jev_api_key: { secret: true, apply_mode: "immediate", section_id: null },
      jev_model: { secret: false, apply_mode: "immediate", section_id: null },
      jev_http_timeout_seconds: { secret: false, apply_mode: "immediate", section_id: null },
      jev_request_timeout_seconds: { secret: false, apply_mode: "immediate", section_id: null },
    },
    sections: [],
    revision: 5,
    updated_at: "2026-11-29T10:00:00Z",
    values: {
      jev_base_url: "https://api.example.com/v1/systemone",
      jev_api_key: "******",
      jev_model: "gpt-4o-mini",
      jev_http_timeout_seconds: 15,
      jev_request_timeout_seconds: 30,
      ...(overrides.values ?? {}),
    },
    field_states: {
      jev_base_url: {
        secret: false,
        apply_mode: "immediate",
        configured_value: "https://api.example.com/v1/systemone",
        effective_value: "https://api.example.com/v1/systemone",
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      jev_api_key: {
        secret: true,
        apply_mode: "immediate",
        configured_value: "******",
        effective_value: "******",
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      jev_model: {
        secret: false,
        apply_mode: "immediate",
        configured_value: "gpt-4o-mini",
        effective_value: "gpt-4o-mini",
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      jev_http_timeout_seconds: {
        secret: false,
        apply_mode: "immediate",
        configured_value: 15,
        effective_value: 15,
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      jev_request_timeout_seconds: {
        secret: false,
        apply_mode: "immediate",
        configured_value: 30,
        effective_value: 30,
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      ...(overrides.field_states ?? {}),
    },
    ...overrides,
    values: {
      jev_base_url: "https://api.example.com/v1/systemone",
      jev_api_key: "******",
      jev_model: "gpt-4o-mini",
      jev_http_timeout_seconds: 15,
      jev_request_timeout_seconds: 30,
      ...(overrides.values ?? {}),
    },
    field_states: {
      jev_base_url: {
        secret: false,
        apply_mode: "immediate",
        configured_value: "https://api.example.com/v1/systemone",
        effective_value: "https://api.example.com/v1/systemone",
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      jev_api_key: {
        secret: true,
        apply_mode: "immediate",
        configured_value: "******",
        effective_value: "******",
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      jev_model: {
        secret: false,
        apply_mode: "immediate",
        configured_value: "gpt-4o-mini",
        effective_value: "gpt-4o-mini",
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      jev_http_timeout_seconds: {
        secret: false,
        apply_mode: "immediate",
        configured_value: 15,
        effective_value: 15,
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      jev_request_timeout_seconds: {
        secret: false,
        apply_mode: "immediate",
        configured_value: 30,
        effective_value: 30,
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      ...(overrides.field_states ?? {}),
    },
  };
}

function makeEmbeddingProviderDetail(overrides = {}) {
  return {
    resource_id: "embedding_provider",
    display_name: "Embedding Provider",
    config_source: "sqlite",
    fields: [
      "embedding_api_url",
      "embedding_model",
      "embedding_api_key",
      "embedding_dimension",
      "rerank_enabled",
      "rerank_api_url",
      "rerank_api_key",
      "rerank_model",
      "rerank_top_n",
      "request_connect_timeout_seconds",
      "request_read_timeout_seconds",
      "request_total_timeout_seconds",
      "request_retry_attempts",
      "request_retry_backoff_seconds",
      "response_max_bytes",
    ],
    field_descriptions: {},
    field_metadata: {
      embedding_api_url: { secret: false, apply_mode: "rebuild", section_id: null },
      embedding_model: { secret: false, apply_mode: "rebuild", section_id: null },
      embedding_api_key: { secret: true, apply_mode: "rebuild", section_id: null },
      embedding_dimension: { secret: false, apply_mode: "rebuild", section_id: null },
      rerank_enabled: { secret: false, apply_mode: "rebuild", section_id: null },
      rerank_api_url: { secret: false, apply_mode: "rebuild", section_id: null },
      rerank_api_key: { secret: true, apply_mode: "rebuild", section_id: null },
      rerank_model: { secret: false, apply_mode: "rebuild", section_id: null },
      rerank_top_n: { secret: false, apply_mode: "rebuild", section_id: null },
      request_connect_timeout_seconds: { secret: false, apply_mode: "rebuild", section_id: null },
      request_read_timeout_seconds: { secret: false, apply_mode: "rebuild", section_id: null },
      request_total_timeout_seconds: { secret: false, apply_mode: "rebuild", section_id: null },
      request_retry_attempts: { secret: false, apply_mode: "rebuild", section_id: null },
      request_retry_backoff_seconds: { secret: false, apply_mode: "rebuild", section_id: null },
      response_max_bytes: { secret: false, apply_mode: "rebuild", section_id: null },
    },
    sections: [],
    revision: 8,
    updated_at: "2026-11-29T10:00:00Z",
    ...overrides,
    values: {
      embedding_api_url: "https://api.example.com/v1/embeddings",
      embedding_model: "text-embedding-3-small",
      embedding_api_key: "",
      embedding_dimension: 1536,
      rerank_enabled: false,
      rerank_api_url: "",
      rerank_api_key: "******",
      rerank_model: "",
      rerank_top_n: 5,
      request_connect_timeout_seconds: 5,
      request_read_timeout_seconds: 30,
      request_total_timeout_seconds: 60,
      request_retry_attempts: 2,
      request_retry_backoff_seconds: 1,
      response_max_bytes: 1048576,
      ...(overrides.values ?? {}),
    },
    field_states: {
      embedding_api_key: {
        secret: true,
        apply_mode: "rebuild",
        configured_value: "",
        effective_value: "",
        source: "sqlite",
        effective_source: "service_snapshot",
        restart_required: false,
      },
      rerank_api_key: {
        secret: true,
        apply_mode: "rebuild",
        configured_value: "******",
        effective_value: "******",
        source: "sqlite",
        effective_source: "service_snapshot",
        restart_required: false,
      },
      ...(overrides.field_states ?? {}),
    },
  };
}

function makeKomariMemoryDetail(overrides = {}) {
  return {
    resource_id: "komari_memory",
    display_name: "Komari Memory",
    config_source: "sqlite",
    fields: [
      "hindsight_base_url",
      "hindsight_bank_id",
      "hindsight_api_key",
      "hindsight_request_timeout_seconds",
      "hindsight_recovery_interval_seconds",
    ],
    field_descriptions: {},
    field_metadata: {
      hindsight_base_url: { secret: false, apply_mode: "restart", section_id: null },
      hindsight_bank_id: { secret: false, apply_mode: "restart", section_id: null },
      hindsight_api_key: { secret: true, apply_mode: "restart", section_id: null },
      hindsight_request_timeout_seconds: { secret: false, apply_mode: "restart", section_id: null },
      hindsight_recovery_interval_seconds: { secret: false, apply_mode: "restart", section_id: null },
    },
    sections: [],
    revision: 3,
    updated_at: "2026-11-29T10:00:00Z",
    ...overrides,
    values: {
      hindsight_base_url: "http://127.0.0.1:8888",
      hindsight_bank_id: "komari-main",
      hindsight_api_key: "******",
      hindsight_request_timeout_seconds: 10,
      hindsight_recovery_interval_seconds: 60,
      ...(overrides.values ?? {}),
    },
    field_states: {
      hindsight_base_url: {
        secret: false,
        apply_mode: "restart",
        configured_value: "http://127.0.0.1:8888",
        effective_value: "http://127.0.0.1:8888",
        source: "sqlite",
        effective_source: "process_startup_snapshot",
        restart_required: false,
      },
      hindsight_api_key: {
        secret: true,
        apply_mode: "restart",
        configured_value: "******",
        effective_value: "******",
        source: "sqlite",
        effective_source: "process_startup_snapshot",
        restart_required: false,
      },
      hindsight_request_timeout_seconds: {
        secret: false,
        apply_mode: "restart",
        configured_value: 10,
        effective_value: 10,
        source: "sqlite",
        effective_source: "process_startup_snapshot",
        restart_required: false,
      },
      hindsight_recovery_interval_seconds: {
        secret: false,
        apply_mode: "restart",
        configured_value: 60,
        effective_value: 60,
        source: "sqlite",
        effective_source: "process_startup_snapshot",
        restart_required: false,
      },
      ...(overrides.field_states ?? {}),
    },
  };
}

beforeEach(() => {
  resetCapturedHooks();
  configureQueryClient({
    invalidateQueries: async () => {},
    setQueryData: () => {},
  });
});

after(() => {
  resetCapturedHooks();
});

describe("KBC-30 SecretFieldControl & secret helpers", () => {
  it("detects configured vs unconfigured state from field_states/values without prototype defaults", () => {
    assert.equal(secretMod.isSecretFieldConfigured(undefined, "jev_api_key"), false);
    assert.equal(
      secretMod.isSecretFieldConfigured(makeKomariDecisionDetail(), null),
      false,
    );
    assert.equal(
      secretMod.isSecretFieldConfigured(
        makeKomariDecisionDetail({
          field_states: {
            jev_api_key: {
              secret: true,
              apply_mode: "immediate",
              configured_value: "******",
              effective_value: "******",
              source: "sqlite",
              effective_source: "dynamic_config",
              restart_required: false,
            },
          },
        }),
        "jev_api_key",
      ),
      true,
    );
    assert.equal(
      secretMod.isSecretFieldConfigured(
        makeKomariDecisionDetail({
          values: { jev_api_key: "" },
          field_states: {
            jev_api_key: {
              secret: true,
              apply_mode: "immediate",
              configured_value: "",
              effective_value: "",
              source: "sqlite",
              effective_source: "dynamic_config",
              restart_required: false,
            },
          },
        }),
        "jev_api_key",
      ),
      false,
    );
    assert.equal(
      secretMod.isSecretFieldConfigured(
        makeKomariDecisionDetail({
          values: { jev_api_key: null },
          field_states: {
            jev_api_key: {
              secret: true,
              apply_mode: "immediate",
              configured_value: null,
              effective_value: null,
              source: "sqlite",
              effective_source: "dynamic_config",
              restart_required: false,
            },
          },
        }),
        "jev_api_key",
      ),
      false,
    );
    assert.equal(
      secretMod.isSecretFieldConfigured(
        {
          values: { embedding_api_key: "******" },
          field_states: {},
        },
        "embedding_api_key",
      ),
      true,
    );
  });

  it("evaluates isSecretValueBlank and sanitizeSecretDraftValue safely", () => {
    assert.equal(secretMod.isSecretValueBlank(undefined), true);
    assert.equal(secretMod.isSecretValueBlank(null), true);
    assert.equal(secretMod.isSecretValueBlank(""), true);
    assert.equal(secretMod.isSecretValueBlank("   \t\n "), true);
    assert.equal(secretMod.isSecretValueBlank(123), true);
    assert.equal(secretMod.isSecretValueBlank("sk-abc"), false);

    assert.equal(secretMod.sanitizeSecretDraftValue(undefined), "");
    assert.equal(secretMod.sanitizeSecretDraftValue(null), "");
    assert.equal(secretMod.sanitizeSecretDraftValue(123), "");
    assert.equal(secretMod.sanitizeSecretDraftValue("******"), "");
    assert.equal(secretMod.sanitizeSecretDraftValue("  ******  "), "");
    assert.equal(secretMod.sanitizeSecretDraftValue(""), "");
    assert.equal(secretMod.sanitizeSecretDraftValue("sk-new-key"), "sk-new-key");
  });

  it("renders blank password input with placeholder, configured badge, no masked echo, and no clear button", () => {
    const field = getFieldSpec("komari_decision.jev_api_key");
    const configuredDetail = makeKomariDecisionDetail();

    const configuredHtml = renderToStaticMarkup(
      React.createElement(secretMod.SecretFieldControl, {
        field,
        detail: configuredDetail,
        value: "******",
        onChange: () => {},
      }),
    );

    assert.ok(configuredHtml.includes('type="password"'));
    assert.ok(configuredHtml.includes('autoComplete="off"') || configuredHtml.includes('autocomplete="off"'));
    assert.ok(configuredHtml.includes(`placeholder="${copyMod.SETTINGS_TEXT_COPY["secret.placeholder"]}"`));
    assert.ok(configuredHtml.includes('value=""'));
    assert.equal(configuredHtml.includes("******"), false);
    assert.ok(configuredHtml.includes(copyMod.SETTINGS_TEXT_COPY["credential.configured"]));
    assert.ok(configuredHtml.includes("secretHeading"));
    assert.ok(configuredHtml.includes("secretState"));
    assert.ok(configuredHtml.includes(copyMod.SETTINGS_FIELD_COPY["komari_decision.jev_api_key"].label));
    assert.ok(configuredHtml.includes(copyMod.SETTINGS_FIELD_COPY["komari_decision.jev_api_key"].description));
    assert.ok(configuredHtml.includes(copyMod.SETTINGS_TEXT_COPY["config.apply-immediate"]));
    assert.equal(configuredHtml.includes("<button"), false);

    const unconfiguredHtml = renderToStaticMarkup(
      React.createElement(secretMod.SecretFieldControl, {
        field: getFieldSpec("embedding_provider.embedding_api_key"),
        detail: makeEmbeddingProviderDetail(),
        value: "",
        onChange: () => {},
      }),
    );

    assert.ok(unconfiguredHtml.includes(copyMod.SETTINGS_TEXT_COPY["credential.empty"]));
    assert.ok(unconfiguredHtml.includes('value=""'));
    assert.equal(unconfiguredHtml.includes("<button"), false);

    const restartPendingHtml = renderToStaticMarkup(
      React.createElement(secretMod.SecretFieldControl, {
        field: getFieldSpec("komari_memory.hindsight_api_key"),
        detail: makeKomariMemoryDetail({
          field_states: {
            hindsight_api_key: {
              secret: true,
              apply_mode: "restart",
              configured_value: "******",
              effective_value: null,
              source: "sqlite",
              effective_source: "process_startup_snapshot",
              restart_required: true,
            },
          },
        }),
        value: undefined,
        validationError: "密钥格式错误",
        onChange: () => {},
      }),
    );

    assert.ok(restartPendingHtml.includes(copyMod.SETTINGS_TEXT_COPY["config.apply-restart"]));
    assert.ok(restartPendingHtml.includes(copyMod.SETTINGS_TEXT_COPY["config.unknown-apply"]));
    assert.ok(restartPendingHtml.includes("密钥格式错误"));
    assert.equal(restartPendingHtml.includes("******"), false);
  });
});

describe("KBC-30 section registration & constraints", () => {
  it("registers all 6 cards and merges komari_decision constraints without overwriting KBC-37 fields", () => {
    assert.deepEqual(sectionMod.MODEL_AND_MEMORY_CARD_IDS, [
      "jev-request",
      "embedding",
      "rerank",
      "model-requests",
      "memory-connection",
      "memory-recovery",
    ]);

    constraintsMod.registerResourceConstraints("komari_decision", {
      fields: {
        bot_aliases: { kind: "string" },
        max_concurrent_decisions: { kind: "integer", min: 1, max: 64 },
      },
      crossFieldInvariants: [
        {
          id: "kbc37-test-invariant",
          fields: ["max_concurrent_decisions"],
          message: "must be positive",
          predicate: (vals) => Number(vals.max_concurrent_decisions) > 0,
        },
      ],
    });

    sectionMod.registerModelAndMemorySection();
    // Idempotent second call must not duplicate invariants or lose fields
    sectionMod.registerModelAndMemorySection();

    for (const cardId of sectionMod.MODEL_AND_MEMORY_CARD_IDS) {
      const renderer = registryMod.getRegisteredSettingsCard(cardId);
      assert.equal(typeof renderer, "function", `Card ${cardId} should be registered`);
      const html = renderToStaticMarkup(
        renderer({
          card: getCardMeta(cardId),
          detailsByResourceId: {
            komari_decision: makeKomariDecisionDetail(),
            embedding_provider: makeEmbeddingProviderDetail(),
            komari_memory: makeKomariMemoryDetail(),
          },
          registerDraftController: () => () => {},
        }),
      );
      assert.ok(html.includes(`data-card-id="${cardId}"`));
    }

    const decisionConstraints = constraintsMod.getResourceConstraints("komari_decision");
    assert.ok(decisionConstraints?.fields.bot_aliases);
    assert.ok(decisionConstraints?.fields.max_concurrent_decisions);
    assert.ok(decisionConstraints?.fields.jev_base_url);
    assert.ok(decisionConstraints?.fields.jev_api_key);
    assert.equal(decisionConstraints?.crossFieldInvariants?.length, 1);
  });

  it("validates jev-request constraints strictly", () => {
    sectionMod.registerModelAndMemorySection();
    const fields = catalogMod.getFieldsForCard("jev-request");

    assert.equal(
      constraintsMod.validateCardFields(fields, {
        "komari_decision.jev_base_url": "",
        "komari_decision.jev_api_key": "",
        "komari_decision.jev_model": "gpt-4o-mini",
        "komari_decision.jev_http_timeout_seconds": 0.1,
        "komari_decision.jev_request_timeout_seconds": 30,
      }).valid,
      true,
    );

    assert.equal(
      constraintsMod.validateCardFields(fields, {
        "komari_decision.jev_base_url": "https://api.example.com/v1/systemone",
        "komari_decision.jev_api_key": "sk-valid_key!~123",
        "komari_decision.jev_model": "deepseek-chat",
        "komari_decision.jev_http_timeout_seconds": 15,
        "komari_decision.jev_request_timeout_seconds": 45.5,
      }).valid,
      true,
    );

    const jevBaseUrlField = getFieldSpec("komari_decision.jev_base_url");
    for (const badUrl of [
      "ftp://api.example.com",
      "/v1/systemone",
      "https://",
      " https://api.example.com",
      "https://api.example.com ",
      "https://api.example.com/v1\n",
      "https://user:pass@api.example.com",
      "https://@api.example.com",
      "https://api.example.com?foo=bar",
      "https://api.example.com#section",
      "https://api.example.com?",
      "https://api.example.com#",
      "   ",
      123,
    ]) {
      assert.ok(
        constraintsMod.validateFieldValue(jevBaseUrlField, badUrl),
        `Expected jev_base_url ${JSON.stringify(badUrl)} to fail`,
      );
    }

    const jevApiKeyField = getFieldSpec("komari_decision.jev_api_key");
    assert.equal(constraintsMod.validateFieldValue(jevApiKeyField, ""), null);
    assert.equal(constraintsMod.validateFieldValue(jevApiKeyField, null), null);
    assert.equal(constraintsMod.validateFieldValue(jevApiKeyField, "******"), null);
    for (const badKey of ["sk with space", "sk\tkey", "sk\nkey", "sk-中文", " ", 123]) {
      assert.ok(
        constraintsMod.validateFieldValue(jevApiKeyField, badKey),
        `Expected jev_api_key ${JSON.stringify(badKey)} to fail`,
      );
    }

    const jevModelField = getFieldSpec("komari_decision.jev_model");
    assert.ok(constraintsMod.validateFieldValue(jevModelField, ""));
    assert.ok(constraintsMod.validateFieldValue(jevModelField, "   "));
    assert.ok(constraintsMod.validateFieldValue(jevModelField, 42));

    for (const key of [
      "komari_decision.jev_http_timeout_seconds",
      "komari_decision.jev_request_timeout_seconds",
    ]) {
      const f = getFieldSpec(key);
      assert.equal(constraintsMod.validateFieldValue(f, 0.01), null);
      assert.ok(constraintsMod.validateFieldValue(f, 0));
      assert.ok(constraintsMod.validateFieldValue(f, -1));
      assert.ok(constraintsMod.validateFieldValue(f, Number.NaN));
      assert.ok(constraintsMod.validateFieldValue(f, Number.POSITIVE_INFINITY));
      assert.ok(constraintsMod.validateFieldValue(f, "10"));
    }
  });

  it("validates embedding, rerank, model-requests, memory-connection, and memory-recovery constraints", () => {
    sectionMod.registerModelAndMemorySection();

    // embedding
    const embeddingFields = catalogMod.getFieldsForCard("embedding");
    assert.equal(
      constraintsMod.validateCardFields(embeddingFields, {
        "embedding_provider.embedding_api_url": "https://api.example.com/v1/embeddings",
        "embedding_provider.embedding_model": "text-embedding-3-small",
        "embedding_provider.embedding_api_key": "",
        "embedding_provider.embedding_dimension": 1,
      }).valid,
      true,
    );
    assert.equal(
      constraintsMod.validateCardFields(embeddingFields, {
        "embedding_provider.embedding_api_url": "",
        "embedding_provider.embedding_model": "",
        "embedding_provider.embedding_api_key": "******",
        "embedding_provider.embedding_dimension": 65536,
      }).valid,
      true,
    );
    const dimField = getFieldSpec("embedding_provider.embedding_dimension");
    assert.ok(constraintsMod.validateFieldValue(dimField, 0));
    assert.ok(constraintsMod.validateFieldValue(dimField, 65537));
    assert.ok(constraintsMod.validateFieldValue(dimField, 1536.5));

    // rerank
    const rerankFields = catalogMod.getFieldsForCard("rerank");
    assert.equal(
      constraintsMod.validateCardFields(rerankFields, {
        "embedding_provider.rerank_enabled": true,
        "embedding_provider.rerank_api_url": "https://api.example.com/v1/rerank",
        "embedding_provider.rerank_api_key": "sk-rerank",
        "embedding_provider.rerank_model": "rerank-v3",
        "embedding_provider.rerank_top_n": 50,
      }).valid,
      true,
    );
    assert.ok(
      constraintsMod.validateFieldValue(getFieldSpec("embedding_provider.rerank_enabled"), "true"),
    );
    const topNField = getFieldSpec("embedding_provider.rerank_top_n");
    assert.ok(constraintsMod.validateFieldValue(topNField, 0));
    assert.ok(constraintsMod.validateFieldValue(topNField, 51));
    assert.ok(constraintsMod.validateFieldValue(topNField, 2.5));

    // model-requests
    const modelReqFields = catalogMod.getFieldsForCard("model-requests");
    assert.equal(
      constraintsMod.validateCardFields(modelReqFields, {
        "embedding_provider.request_connect_timeout_seconds": 0.1,
        "embedding_provider.request_read_timeout_seconds": 300,
        "embedding_provider.request_total_timeout_seconds": 600,
        "embedding_provider.request_retry_attempts": 1,
        "embedding_provider.request_retry_backoff_seconds": 0,
        "embedding_provider.response_max_bytes": 1024,
      }).valid,
      true,
    );
    assert.equal(
      constraintsMod.validateCardFields(modelReqFields, {
        "embedding_provider.request_connect_timeout_seconds": 60,
        "embedding_provider.request_read_timeout_seconds": 0.1,
        "embedding_provider.request_total_timeout_seconds": 0.1,
        "embedding_provider.request_retry_attempts": 3,
        "embedding_provider.request_retry_backoff_seconds": 5,
        "embedding_provider.response_max_bytes": 67108864,
      }).valid,
      true,
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.request_connect_timeout_seconds"),
        0.05,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.request_connect_timeout_seconds"),
        60.1,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.request_read_timeout_seconds"),
        300.1,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.request_total_timeout_seconds"),
        600.1,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.request_retry_attempts"),
        4,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.request_retry_attempts"),
        1.5,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.request_retry_backoff_seconds"),
        -0.1,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.request_retry_backoff_seconds"),
        5.1,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.response_max_bytes"),
        1023,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("embedding_provider.response_max_bytes"),
        67108865,
      ),
    );

    // memory-connection
    const memConnFields = catalogMod.getFieldsForCard("memory-connection");
    assert.equal(
      constraintsMod.validateCardFields(memConnFields, {
        "komari_memory.hindsight_base_url": "http://localhost:8888",
        "komari_memory.hindsight_bank_id": "bank-1",
        "komari_memory.hindsight_api_key": "",
      }).valid,
      true,
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_memory.hindsight_base_url"),
        123,
      ),
    );

    // memory-recovery
    const memRecFields = catalogMod.getFieldsForCard("memory-recovery");
    assert.equal(
      constraintsMod.validateCardFields(memRecFields, {
        "komari_memory.hindsight_request_timeout_seconds": 120,
        "komari_memory.hindsight_recovery_interval_seconds": 3600,
      }).valid,
      true,
    );
    for (const [key, maxVal] of [
      ["komari_memory.hindsight_request_timeout_seconds", 120],
      ["komari_memory.hindsight_recovery_interval_seconds", 3600],
    ]) {
      const f = getFieldSpec(key);
      assert.ok(constraintsMod.validateFieldValue(f, 0));
      assert.ok(constraintsMod.validateFieldValue(f, -1));
      assert.ok(constraintsMod.validateFieldValue(f, maxVal + 0.1));
      assert.ok(constraintsMod.validateFieldValue(f, Number.NaN));
    }
  });
});

describe("KBC-30 executeGenericCardSave v2 integration", () => {
  it("replaces secret without leaking it in auditReason and skips blank/unchanged secrets", async () => {
    sectionMod.registerModelAndMemorySection();
    const fields = catalogMod.getFieldsForCard("jev-request");
    const detail = makeKomariDecisionDetail();
    const calls = [];

    const replaceResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.jev-request.title"],
      fields,
      detailsByResourceId: { komari_decision: detail },
      draftValues: {
        "komari_decision.jev_api_key": "sk-new-secret-999",
        "komari_decision.jev_model": "gpt-4.1-mini",
      },
      patchField: async (input) => {
        calls.push(input);
        return makeKomariDecisionDetail({
          revision: input.revision + 1,
          values: {
            ...detail.values,
            [input.fieldName]:
              input.fieldName === "jev_api_key" ? "******" : input.data.value,
          },
        });
      },
    });

    assert.equal(replaceResult.overallStatus, "saved");
    assert.equal(replaceResult.ok, true);
    assert.equal(replaceResult.patchedFieldCount, 2);
    assert.equal(calls[0].revision, 5);
    assert.equal(calls[1].revision, 6);
    for (const call of calls) {
      assert.equal(call.auditReason.includes("sk-new-secret-999"), false);
    }

    // Blank / omitted secret must be skipped while non-secret change patches
    const blankSkipCalls = [];
    const blankSkipResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.jev-request.title"],
      fields,
      detailsByResourceId: { komari_decision: detail },
      draftValues: {
        "komari_decision.jev_model": "deepseek-chat",
      },
      patchField: async (input) => {
        blankSkipCalls.push(input);
        return makeKomariDecisionDetail({
          revision: input.revision + 1,
          values: { ...detail.values, jev_model: input.data.value },
        });
      },
    });

    assert.equal(blankSkipResult.overallStatus, "saved");
    assert.equal(blankSkipCalls.length, 1);
    assert.equal(blankSkipCalls[0].fieldName, "jev_model");
  });

  it("handles secret validation error, server 422 failure, and 409 revision conflict", async () => {
    sectionMod.registerModelAndMemorySection();
    const fields = catalogMod.getFieldsForCard("jev-request");
    const detail = makeKomariDecisionDetail();

    // Client validation fail
    let called = false;
    const validationResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.jev-request.title"],
      fields,
      detailsByResourceId: { komari_decision: detail },
      draftValues: {
        "komari_decision.jev_api_key": "invalid secret with spaces",
      },
      patchField: async () => {
        called = true;
        return detail;
      },
    });
    assert.equal(called, false);
    assert.equal(validationResult.overallStatus, "validation_error");
    assert.ok(validationResult.fieldErrors["komari_decision.jev_api_key"]);

    // Server 422 failure
    const serverFailResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.jev-request.title"],
      fields,
      detailsByResourceId: { komari_decision: detail },
      draftValues: {
        "komari_decision.jev_api_key": "sk-rejected-by-backend",
      },
      patchField: async () => {
        throw new ApiError(422, { detail: "invalid key" }, "后端拒绝该密钥");
      },
    });
    assert.equal(serverFailResult.overallStatus, "failed");
    assert.equal(
      serverFailResult.fieldOutcomes["komari_decision.jev_api_key"].status,
      "failed",
    );

    // 409 revision conflict on second field produces partial + unsubmitted
    const conflictResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.memory-recovery.title"],
      fields: catalogMod.getFieldsForCard("memory-recovery"),
      detailsByResourceId: { komari_memory: makeKomariMemoryDetail() },
      draftValues: {
        "komari_memory.hindsight_request_timeout_seconds": 25,
        "komari_memory.hindsight_recovery_interval_seconds": 120,
      },
      patchField: async (input) => {
        if (input.fieldName === "hindsight_request_timeout_seconds") {
          return makeKomariMemoryDetail({ revision: 4 });
        }
        throw new ApiError(409, { code: "revision_conflict" }, "conflict");
      },
    });
    assert.equal(conflictResult.overallStatus, "partial");
    assert.ok(
      conflictResult.bannerMessage?.includes(
        copyMod.SETTINGS_TEXT_COPY["save.revision-conflict"],
      ),
    );
    assert.equal(
      conflictResult.fieldOutcomes["komari_memory.hindsight_request_timeout_seconds"].status,
      "saved",
    );
    assert.equal(
      conflictResult.fieldOutcomes["komari_memory.hindsight_recovery_interval_seconds"].status,
      "failed",
    );
  });

  it("renders effective-vs-saved badges accurately for restart vs immediate fields", () => {
    const immediateHtml = renderToStaticMarkup(
      React.createElement(badgesMod.FieldStatusBadges, {
        field: getFieldSpec("komari_decision.jev_model"),
        detail: makeKomariDecisionDetail(),
      }),
    );
    assert.ok(immediateHtml.includes(copyMod.SETTINGS_TEXT_COPY["config.apply-immediate"]));
    assert.equal(immediateHtml.includes(copyMod.SETTINGS_TEXT_COPY["config.pending-apply"]), false);

    const restartPendingHtml = renderToStaticMarkup(
      React.createElement(badgesMod.FieldStatusBadges, {
        field: getFieldSpec("komari_memory.hindsight_request_timeout_seconds"),
        detail: makeKomariMemoryDetail({
          values: { hindsight_request_timeout_seconds: 25 },
          field_states: {
            hindsight_request_timeout_seconds: {
              secret: false,
              apply_mode: "restart",
              configured_value: 25,
              effective_value: 10,
              source: "sqlite",
              effective_source: "process_startup_snapshot",
              restart_required: true,
            },
          },
        }),
      }),
    );
    assert.ok(restartPendingHtml.includes(copyMod.SETTINGS_TEXT_COPY["config.apply-restart"]));
    assert.ok(restartPendingHtml.includes(copyMod.SETTINGS_TEXT_COPY["config.pending-apply"]));
    assert.ok(restartPendingHtml.includes("25"));
    assert.ok(restartPendingHtml.includes("10"));
  });
});
