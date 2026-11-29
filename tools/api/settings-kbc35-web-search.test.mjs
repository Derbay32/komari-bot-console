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
const segmentedControlUrl = loadTypeScriptModule(
  "src/components/config/controls/segmented-control.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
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
const webSearchCardUrl = loadTypeScriptModule(
  "src/components/config/cards/web-search-card.tsx",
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
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
    "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
    "@/components/config/controls/secret-field-control": secretFieldControlUrl,
    "@/components/config/controls/segmented-control": segmentedControlUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const webSearchSectionUrl = loadTypeScriptModule(
  "src/lib/settings/sections/web-search.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/cards/web-search-card": webSearchCardUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
  },
);

const { ApiError } = await import(clientUrl);
const copyMod = await import(copyUrl);
const catalogMod = await import(catalogUrl);
const constraintsMod = await import(constraintsUrl);
const saveMod = await import(saveCoordinatorUrl);
const genericCardMod = await import(genericCardUrl);
const registryMod = await import(cardRegistryUrl);
const sectionMod = await import(webSearchSectionUrl);
const webSearchCardMod = await import(webSearchCardUrl);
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

function makeKomariSearchDetail(overrides = {}) {
  const baseValues = {
    search_enabled: true,
    search_provider: "tavily",
    search_api_key: "******",
    max_results: 5,
    result_content_limit: 300,
    search_timeout_seconds: 15,
    tavily_include_answer: true,
    tavily_search_depth: "basic",
    exa_search_type: "auto",
    exa_fetch_format: "text",
    fetch_enabled: true,
    fetch_max_urls: 3,
    fetch_content_limit: 2000,
    fetch_timeout_seconds: 20,
    circuit_breaker_failure_threshold: 5,
    circuit_breaker_recovery_seconds: 60,
  };
  const mergedValues = {
    ...baseValues,
    ...(overrides.values ?? {}),
  };
  const baseFieldStates = {
    search_enabled: {
      secret: false,
      apply_mode: "immediate",
      configured_value: mergedValues.search_enabled,
      effective_value: mergedValues.search_enabled,
      source: "sqlite",
      effective_source: "dynamic_config",
      restart_required: false,
    },
    search_provider: {
      secret: false,
      apply_mode: "immediate",
      configured_value: mergedValues.search_provider,
      effective_value: mergedValues.search_provider,
      source: "sqlite",
      effective_source: "dynamic_config",
      restart_required: false,
    },
    search_api_key: {
      secret: true,
      apply_mode: "immediate",
      configured_value: mergedValues.search_api_key,
      effective_value: mergedValues.search_api_key,
      source: "sqlite",
      effective_source: "dynamic_config",
      restart_required: false,
    },
    tavily_search_depth: {
      secret: false,
      apply_mode: "immediate",
      configured_value: mergedValues.tavily_search_depth,
      effective_value: mergedValues.tavily_search_depth,
      source: "sqlite",
      effective_source: "dynamic_config",
      restart_required: false,
    },
    exa_search_type: {
      secret: false,
      apply_mode: "immediate",
      configured_value: mergedValues.exa_search_type,
      effective_value: mergedValues.exa_search_type,
      source: "sqlite",
      effective_source: "dynamic_config",
      restart_required: false,
    },
  };

  return {
    resource_id: "komari_search",
    display_name: "Komari Search",
    config_source: "sqlite",
    fields: Object.keys(baseValues),
    field_descriptions: {},
    field_metadata: {
      search_api_key: { secret: true, apply_mode: "immediate", section_id: null },
    },
    sections: [],
    revision: 4,
    updated_at: "2026-11-29T12:00:00Z",
    ...overrides,
    values: mergedValues,
    field_states: {
      ...baseFieldStates,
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

describe("KBC-35 section registration & constraints", () => {
  it("registers all 3 C10 cards and validates all komari_search constraints and boundaries", () => {
    assert.deepEqual(sectionMod.WEB_SEARCH_CARD_IDS, [
      "web-search",
      "web-fetch",
      "search-resilience",
    ]);

    const registeredIds = [];
    sectionMod.registerWebSearchSection((cardId, renderer) => {
      registeredIds.push(cardId);
      registryMod.registerSettingsCard(cardId, renderer);
    });
    assert.deepEqual(registeredIds, [
      "web-search",
      "web-fetch",
      "search-resilience",
    ]);

    for (const cardId of sectionMod.WEB_SEARCH_CARD_IDS) {
      assert.equal(
        typeof registryMod.getRegisteredSettingsCard(cardId),
        "function",
        `Card ${cardId} should be registered`,
      );
    }

    // Valid boundary check (min & max)
    const webSearchFields = catalogMod.getFieldsForCard("web-search");
    assert.equal(
      constraintsMod.validateCardFields(webSearchFields, {
        "komari_search.search_enabled": true,
        "komari_search.search_provider": "tavily",
        "komari_search.search_api_key": "",
        "komari_search.max_results": 1,
        "komari_search.result_content_limit": 80,
        "komari_search.search_timeout_seconds": 1,
        "komari_search.tavily_include_answer": false,
        "komari_search.tavily_search_depth": "basic",
        "komari_search.exa_search_type": "neural",
        "komari_search.exa_fetch_format": "text",
      }).valid,
      true,
    );
    assert.equal(
      constraintsMod.validateCardFields(webSearchFields, {
        "komari_search.search_enabled": false,
        "komari_search.search_provider": "exa",
        "komari_search.search_api_key": "tvly-abc123_XYZ",
        "komari_search.max_results": 10,
        "komari_search.result_content_limit": 1000,
        "komari_search.search_timeout_seconds": 60,
        "komari_search.tavily_include_answer": true,
        "komari_search.tavily_search_depth": "advanced",
        "komari_search.exa_search_type": "auto",
        "komari_search.exa_fetch_format": "summary",
      }).valid,
      true,
    );

    // Invalid enum and boolean checks
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_search.search_enabled"),
        "true",
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_search.search_provider"),
        "bing",
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_search.tavily_include_answer"),
        1,
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_search.tavily_search_depth"),
        "deep",
      ),
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_search.exa_search_type"),
        "hybrid",
      ),
    );
    assert.equal(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_search.exa_search_type"),
        "keyword",
      ),
      null,
    );
    assert.ok(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_search.exa_fetch_format"),
        "markdown",
      ),
    );
    assert.equal(
      constraintsMod.validateFieldValue(
        getFieldSpec("komari_search.exa_fetch_format"),
        "highlights",
      ),
      null,
    );

    // Secret key validation
    const apiKeyField = getFieldSpec("komari_search.search_api_key");
    assert.equal(constraintsMod.validateFieldValue(apiKeyField, ""), null);
    assert.equal(constraintsMod.validateFieldValue(apiKeyField, null), null);
    assert.equal(constraintsMod.validateFieldValue(apiKeyField, "******"), null);
    for (const badKey of ["   ", "sk with space", "sk\tkey", "sk\nkey", "sk-中文", 123]) {
      assert.ok(
        constraintsMod.validateFieldValue(apiKeyField, badKey),
        `Expected search_api_key ${JSON.stringify(badKey)} to fail`,
      );
    }

    // Numeric boundaries across all 3 cards
    const invalidNumbers = [
      ["komari_search.max_results", [0, 11, 5.5, "3"]],
      ["komari_search.result_content_limit", [79, 1001, 100.5]],
      ["komari_search.search_timeout_seconds", [0.9, 60.1, Number.NaN, Number.POSITIVE_INFINITY]],
      ["komari_search.fetch_max_urls", [0, 6, 2.5]],
      ["komari_search.fetch_content_limit", [499, 10001, 500.5]],
      ["komari_search.fetch_timeout_seconds", [0.5, 60.5, Number.NaN]],
      ["komari_search.circuit_breaker_failure_threshold", [0, 11, 3.2]],
      ["komari_search.circuit_breaker_recovery_seconds", [0.9, 300.1, Number.POSITIVE_INFINITY]],
    ];
    for (const [key, badValues] of invalidNumbers) {
      const field = getFieldSpec(key);
      for (const bad of badValues) {
        assert.ok(
          constraintsMod.validateFieldValue(field, bad),
          `Expected ${key} = ${String(bad)} to fail`,
        );
      }
    }

    assert.equal(
      constraintsMod.validateCardFields(catalogMod.getFieldsForCard("web-fetch"), {
        "komari_search.fetch_enabled": true,
        "komari_search.fetch_max_urls": 5,
        "komari_search.fetch_content_limit": 10000,
        "komari_search.fetch_timeout_seconds": 1.5,
      }).valid,
      true,
    );
    assert.equal(
      constraintsMod.validateCardFields(
        catalogMod.getFieldsForCard("search-resilience"),
        {
          "komari_search.circuit_breaker_failure_threshold": 1,
          "komari_search.circuit_breaker_recovery_seconds": 300,
        },
      ).valid,
      true,
    );
  });
});

describe("KBC-35 WebSearchCard & C10 SSR rendering", () => {
  it("renders all 3 C10 cards and derives active provider from server detail without overwriting to tavily", () => {
    sectionMod.registerWebSearchSection();

    // Render web-fetch and search-resilience via registered GenericSettingsCard
    for (const cardId of ["web-fetch", "search-resilience"]) {
      const renderer = registryMod.getRegisteredSettingsCard(cardId);
      const html = renderToStaticMarkup(
        renderer({
          card: getCardMeta(cardId),
          detailsByResourceId: { komari_search: makeKomariSearchDetail() },
          registerDraftController: () => () => {},
        }),
      );
      assert.ok(html.includes(`data-card-id="${cardId}"`));
    }

    // 1. Server detail with search_provider = "tavily"
    const webSearchRenderer = registryMod.getRegisteredSettingsCard("web-search");
    const tavilyHtml = renderToStaticMarkup(
      webSearchRenderer({
        card: getCardMeta("web-search"),
        detailsByResourceId: {
          komari_search: makeKomariSearchDetail({
            values: { search_provider: "tavily" },
          }),
        },
        registerDraftController: () => () => {},
      }),
    );

    assert.ok(tavilyHtml.includes('data-card-id="web-search"'));
    assert.ok(tavilyHtml.includes('role="radiogroup"'));
    assert.match(tavilyHtml, /<input[^>]*checked=""[^>]*value="tavily"/);
    assert.doesNotMatch(tavilyHtml, /<input[^>]*checked=""[^>]*value="exa"/);
    assert.ok(tavilyHtml.includes(copyMod.SETTINGS_TEXT_COPY["card.search-tavily.title"]));
    assert.ok(tavilyHtml.includes('data-field-key="komari_search.tavily_include_answer"'));
    assert.ok(tavilyHtml.includes('data-field-key="komari_search.tavily_search_depth"'));
    assert.ok(tavilyHtml.includes(copyMod.SETTINGS_TEXT_COPY["option.komari_search.tavily_search_depth.basic"]));
    assert.ok(tavilyHtml.includes(copyMod.SETTINGS_TEXT_COPY["option.komari_search.tavily_search_depth.advanced"]));
    assert.equal(
      tavilyHtml.includes(copyMod.SETTINGS_TEXT_COPY["card.search-exa.title"]),
      false,
    );
    assert.equal(
      tavilyHtml.includes('data-field-key="komari_search.exa_search_type"'),
      false,
    );
    assert.equal(
      tavilyHtml.includes('data-field-key="komari_search.exa_fetch_format"'),
      false,
    );
    assert.ok(tavilyHtml.includes("fieldGroup"));
    assert.ok(tavilyHtml.includes("groupHead"));
    assert.ok(tavilyHtml.includes("groupTitle"));

    // Shared parameters & masked SecretFieldControl
    for (const sharedKey of [
      "komari_search.search_enabled",
      "komari_search.search_provider",
      "komari_search.search_api_key",
      "komari_search.max_results",
      "komari_search.result_content_limit",
      "komari_search.search_timeout_seconds",
    ]) {
      assert.ok(
        tavilyHtml.includes(`data-field-key="${sharedKey}"`),
        `Expected shared field ${sharedKey}`,
      );
    }
    assert.equal(tavilyHtml.includes("******"), false);
    assert.ok(tavilyHtml.includes(copyMod.SETTINGS_TEXT_COPY["credential.configured"]));
    assert.ok(
      tavilyHtml.includes(
        `placeholder="${copyMod.SETTINGS_TEXT_COPY["secret.placeholder"]}"`,
      ),
    );
    const secretBlockMatch = tavilyHtml.match(
      /<div[^>]*data-field-key="komari_search\.search_api_key"[\s\S]*?<div[^>]*data-field-key="komari_search\.max_results"/,
    );
    assert.ok(secretBlockMatch);
    assert.equal(secretBlockMatch[0].includes("<button"), false);

    // 2. Server detail with search_provider = "exa" must render Exa, NOT overwrite to tavily
    const exaHtml = renderToStaticMarkup(
      webSearchRenderer({
        card: getCardMeta("web-search"),
        detailsByResourceId: {
          komari_search: makeKomariSearchDetail({
            values: {
              search_provider: "exa",
              search_api_key: "",
              exa_search_type: "keyword",
              exa_fetch_format: "highlights",
            },
            field_states: {
              search_api_key: {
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
        },
        registerDraftController: () => () => {},
      }),
    );

    assert.match(exaHtml, /<input[^>]*checked=""[^>]*value="exa"/);
    assert.doesNotMatch(exaHtml, /<input[^>]*checked=""[^>]*value="tavily"/);
    assert.ok(exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["card.search-exa.title"]));
    assert.ok(exaHtml.includes('data-field-key="komari_search.exa_search_type"'));
    assert.ok(exaHtml.includes('data-field-key="komari_search.exa_fetch_format"'));
    assert.ok(exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["option.komari_search.exa_search_type.neural"]));
    assert.ok(exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["option.komari_search.exa_search_type.keyword"]));
    assert.ok(exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["option.komari_search.exa_search_type.auto"]));
    assert.ok(exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["option.komari_search.exa_fetch_format.text"]));
    assert.ok(exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["option.komari_search.exa_fetch_format.highlights"]));
    assert.ok(exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["option.komari_search.exa_fetch_format.summary"]));
    assert.match(exaHtml, /<input[^>]*checked=""[^>]*value="keyword"/);
    assert.match(exaHtml, /<input[^>]*checked=""[^>]*value="highlights"/);
    assert.equal(
      exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["card.search-tavily.title"]),
      false,
    );
    assert.equal(
      exaHtml.includes('data-field-key="komari_search.tavily_include_answer"'),
      false,
    );
    assert.equal(
      exaHtml.includes('data-field-key="komari_search.tavily_search_depth"'),
      false,
    );
    assert.ok(exaHtml.includes(copyMod.SETTINGS_TEXT_COPY["credential.empty"]));
    assert.equal(exaHtml.includes("******"), false);

    // 3. Missing search_provider must NOT default/overwrite to tavily
    const unsetHtml = renderToStaticMarkup(
      webSearchRenderer({
        card: getCardMeta("web-search"),
        detailsByResourceId: {
          komari_search: makeKomariSearchDetail({
            values: { search_provider: undefined },
          }),
        },
        registerDraftController: () => () => {},
      }),
    );
    assert.doesNotMatch(unsetHtml, /<input[^>]*checked=""[^>]*value="tavily"/);
    assert.doesNotMatch(unsetHtml, /<input[^>]*checked=""[^>]*value="exa"/);
    assert.equal(
      unsetHtml.includes(copyMod.SETTINGS_TEXT_COPY["card.search-tavily.title"]),
      false,
    );
    assert.equal(
      unsetHtml.includes(copyMod.SETTINGS_TEXT_COPY["card.search-exa.title"]),
      false,
    );
  });

  it("preserves hidden provider draftOverrides across tavily <-> exa switches without auto-clearing", () => {
    const fields = catalogMod.getFieldsForCard("web-search");
    const detail = makeKomariSearchDetail({
      values: {
        search_provider: "tavily",
        tavily_include_answer: true,
        tavily_search_depth: "basic",
        exa_search_type: "auto",
        exa_fetch_format: "text",
      },
    });
    const detailsByResourceId = { komari_search: detail };
    const baselineValues = genericCardMod.computeBaselineValues(
      fields,
      detailsByResourceId,
    );

    let draftState = {
      draftOverrides: {},
      fieldOutcomes: {},
      validationErrors: {},
      saveBanner: null,
    };

    // 1. Edit Tavily fields while Tavily is active
    draftState = webSearchCardMod.applyWebSearchDraftChange(
      draftState,
      getFieldSpec("komari_search.tavily_include_answer"),
      false,
    );
    draftState = webSearchCardMod.applyWebSearchDraftChange(
      draftState,
      getFieldSpec("komari_search.tavily_search_depth"),
      "advanced",
    );

    // 2. Switch provider to Exa -> Tavily overrides MUST stay in draftOverrides
    draftState = webSearchCardMod.applyWebSearchDraftChange(
      draftState,
      getFieldSpec("komari_search.search_provider"),
      "exa",
    );
    assert.equal(
      draftState.draftOverrides["komari_search.tavily_include_answer"],
      false,
    );
    assert.equal(
      draftState.draftOverrides["komari_search.tavily_search_depth"],
      "advanced",
    );

    // 3. Edit Exa fields while Exa is active
    draftState = webSearchCardMod.applyWebSearchDraftChange(
      draftState,
      getFieldSpec("komari_search.exa_search_type"),
      "neural",
    );
    draftState = webSearchCardMod.applyWebSearchDraftChange(
      draftState,
      getFieldSpec("komari_search.exa_fetch_format"),
      "summary",
    );

    // Verify rendered Exa view uses draft overrides & shows dirty indicator
    const exaState = webSearchCardMod.buildWebSearchCardState({
      fields,
      baselineValues,
      draftState,
    });
    assert.equal(webSearchCardMod.resolveActiveSearchProvider(exaState.draftValues), "exa");
    const exaViewHtml = renderToStaticMarkup(
      React.createElement(webSearchCardMod.WebSearchCardView, {
        card: getCardMeta("web-search"),
        fields,
        detailsByResourceId,
        state: exaState,
        onFieldChange: () => {},
        onSave: () => {},
      }),
    );
    assert.ok(exaViewHtml.includes('data-card-dirty="true"'));
    assert.match(exaViewHtml, /<input[^>]*checked=""[^>]*value="neural"/);
    assert.match(exaViewHtml, /<input[^>]*checked=""[^>]*value="summary"/);

    // 4. Switch provider back to Tavily -> Exa overrides MUST stay in draftOverrides AND Tavily draft edits render!
    draftState = webSearchCardMod.applyWebSearchDraftChange(
      draftState,
      getFieldSpec("komari_search.search_provider"),
      "tavily",
    );
    assert.equal(
      draftState.draftOverrides["komari_search.exa_search_type"],
      "neural",
    );
    assert.equal(
      draftState.draftOverrides["komari_search.exa_fetch_format"],
      "summary",
    );
    assert.equal(
      draftState.draftOverrides["komari_search.tavily_include_answer"],
      false,
    );
    assert.equal(
      draftState.draftOverrides["komari_search.tavily_search_depth"],
      "advanced",
    );

    const tavilyRestoredState = webSearchCardMod.buildWebSearchCardState({
      fields,
      baselineValues,
      draftState,
    });
    assert.equal(
      webSearchCardMod.resolveActiveSearchProvider(tavilyRestoredState.draftValues),
      "tavily",
    );
    const tavilyViewHtml = renderToStaticMarkup(
      React.createElement(webSearchCardMod.WebSearchCardView, {
        card: getCardMeta("web-search"),
        fields,
        detailsByResourceId,
        state: tavilyRestoredState,
        onFieldChange: () => {},
        onSave: () => {},
      }),
    );
    assert.match(tavilyViewHtml, /<input[^>]*checked=""[^>]*value="advanced"/);
    assert.match(
      tavilyViewHtml,
      /id="field-komari_search-tavily_include_answer"[^>]*aria-checked="false"/,
    );
  });
});

describe("KBC-35 executeGenericCardSave end-to-end integration", () => {
  it("saves shared + provider fields with If-Match revision, replaces secret safely without leaking in auditReason, and skips blank secret", async () => {
    sectionMod.registerWebSearchSection();
    const fields = catalogMod.getFieldsForCard("web-search");
    const detail = makeKomariSearchDetail({ revision: 4 });
    const calls = [];

    const originalFetch = globalThis.fetch;
    let unexpectedFetchCalled = false;
    globalThis.fetch = async () => {
      unexpectedFetchCalled = true;
      throw new Error("Unexpected live fetch during card save");
    };

    try {
      const replaceResult = await saveMod.executeGenericCardSave({
        cardTitle: copyMod.SETTINGS_TEXT_COPY["card.web-search.title"],
        fields,
        detailsByResourceId: { komari_search: detail },
        draftValues: {
          "komari_search.search_enabled": false,
          "komari_search.search_provider": "exa",
          "komari_search.search_api_key": "exa-secret-token-999",
          "komari_search.max_results": 8,
          "komari_search.result_content_limit": 500,
          "komari_search.search_timeout_seconds": 25,
          "komari_search.exa_search_type": "neural",
        },
        patchField: async (input) => {
          calls.push(input);
          return makeKomariSearchDetail({
            revision: input.revision + 1,
            values: {
              ...detail.values,
              [input.fieldName]:
                input.fieldName === "search_api_key"
                  ? "******"
                  : input.data.value,
            },
          });
        },
      });

      assert.equal(unexpectedFetchCalled, false);
      assert.equal(replaceResult.overallStatus, "saved");
      assert.equal(replaceResult.ok, true);
      assert.equal(replaceResult.patchedFieldCount, 7);
      assert.deepEqual(
        calls.map((c) => c.fieldName),
        [
          "search_enabled",
          "search_provider",
          "exa_search_type",
          "search_api_key",
          "max_results",
          "result_content_limit",
          "search_timeout_seconds",
        ],
      );
      assert.deepEqual(
        calls.map((c) => c.revision),
        [4, 5, 6, 7, 8, 9, 10],
      );
      for (const call of calls) {
        assert.equal(call.resourceId, "komari_search");
        assert.equal(call.auditReason.includes("exa-secret-token-999"), false);
      }

      // Blank / masked secret must NOT be patched
      const skipCalls = [];
      const skipResult = await saveMod.executeGenericCardSave({
        cardTitle: copyMod.SETTINGS_TEXT_COPY["card.web-search.title"],
        fields,
        detailsByResourceId: { komari_search: detail },
        draftValues: {
          "komari_search.search_api_key": "******",
          "komari_search.max_results": 7,
        },
        patchField: async (input) => {
          skipCalls.push(input);
          return makeKomariSearchDetail({
            revision: input.revision + 1,
            values: { ...detail.values, max_results: input.data.value },
          });
        },
      });
      assert.equal(skipResult.overallStatus, "saved");
      assert.equal(skipCalls.length, 1);
      assert.equal(skipCalls[0].fieldName, "max_results");
      assert.equal(skipCalls[0].revision, 4);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("blocks invalid fields before PATCH, preserves failed/secret drafts on 409 conflict and unknown outcome", async () => {
    sectionMod.registerWebSearchSection();
    const fields = catalogMod.getFieldsForCard("web-search");
    const detail = makeKomariSearchDetail({ revision: 12 });

    // 1. Client validation error blocks PATCH
    let patchCount = 0;
    const validationResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.web-search.title"],
      fields,
      detailsByResourceId: { komari_search: detail },
      draftValues: {
        "komari_search.search_api_key": "bad secret with spaces",
        "komari_search.max_results": 99,
      },
      patchField: async () => {
        patchCount += 1;
        return detail;
      },
    });
    assert.equal(patchCount, 0);
    assert.equal(validationResult.overallStatus, "validation_error");
    assert.ok(validationResult.fieldErrors["komari_search.search_api_key"]);
    assert.ok(validationResult.fieldErrors["komari_search.max_results"]);

    // 2. 409 conflict on 2nd field (search_api_key) after 1st field (search_provider) succeeds:
    //    prunes saved field override while preserving failed secret override & unsubmitted max_results override!
    const submittedDrafts = {
      ...genericCardMod.computeBaselineValues(fields, { komari_search: detail }),
      "komari_search.search_provider": "exa",
      "komari_search.search_api_key": "sk-preserve-on-409",
      "komari_search.max_results": 9,
    };
    let draftState = {
      draftOverrides: {
        "komari_search.search_provider": "exa",
        "komari_search.search_api_key": "sk-preserve-on-409",
        "komari_search.max_results": 9,
      },
      fieldOutcomes: {},
      validationErrors: {},
      saveBanner: null,
    };

    const conflictResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.web-search.title"],
      fields,
      detailsByResourceId: { komari_search: detail },
      draftValues: submittedDrafts,
      patchField: async (input) => {
        if (input.fieldName === "search_provider") {
          return makeKomariSearchDetail({
            revision: 13,
            values: { search_provider: "exa" },
          });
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
      conflictResult.fieldOutcomes["komari_search.search_provider"].status,
      "saved",
    );
    assert.equal(
      conflictResult.fieldOutcomes["komari_search.search_api_key"].status,
      "failed",
    );
    assert.equal(
      conflictResult.fieldOutcomes["komari_search.max_results"].status,
      "unsubmitted",
    );

    draftState = webSearchCardMod.applyWebSearchSaveResultToDraftState(
      draftState,
      fields,
      submittedDrafts,
      conflictResult,
    );
    assert.equal(
      Object.prototype.hasOwnProperty.call(
        draftState.draftOverrides,
        "komari_search.search_provider",
      ),
      false,
    );
    assert.equal(
      draftState.draftOverrides["komari_search.search_api_key"],
      "sk-preserve-on-409",
    );
    assert.equal(draftState.draftOverrides["komari_search.max_results"], 9);

    // 3. Unknown outcome (network failure) preserves draft and marks unsubmitted
    const unknownResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.web-fetch.title"],
      fields: catalogMod.getFieldsForCard("web-fetch"),
      detailsByResourceId: { komari_search: detail },
      draftValues: {
        "komari_search.fetch_max_urls": 5,
        "komari_search.fetch_timeout_seconds": 30,
      },
      patchField: async () => {
        throw new TypeError("network failed");
      },
    });
    assert.equal(unknownResult.overallStatus, "unknown");
    assert.equal(
      unknownResult.fieldOutcomes["komari_search.fetch_max_urls"].status,
      "unknown",
    );
    assert.equal(
      unknownResult.fieldOutcomes["komari_search.fetch_timeout_seconds"].status,
      "unsubmitted",
    );
  });
});


