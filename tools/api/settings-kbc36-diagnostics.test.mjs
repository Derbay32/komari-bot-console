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
        success: () => Promise.resolve(),
        error: () => Promise.resolve(),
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
const sentryLogsCardUrl = loadTypeScriptModule(
  "src/components/config/cards/sentry-logs-card.tsx",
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
    "@/components/config/controls/segmented-control": segmentedControlUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);
const diagnosticsSectionUrl = loadTypeScriptModule(
  "src/lib/settings/sections/diagnostics.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/cards/sentry-logs-card": sentryLogsCardUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
  },
);

const { ApiError } = await import(clientUrl);
const catalogMod = await import(catalogUrl);
const copyMod = await import(copyUrl);
const constraintsMod = await import(constraintsUrl);
const saveMod = await import(saveCoordinatorUrl);
const registryMod = await import(cardRegistryUrl);
const genericCardMod = await import(genericCardUrl);
const sentryLogsCardMod = await import(sentryLogsCardUrl);
const sectionMod = await import(diagnosticsSectionUrl);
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

function makeKomariSentryDetail(overrides = {}) {
  const defaultValues = {
    sentry_enabled: true,
    dsn: "******",
    environment: "production",
    release: "komari@1.4.0",
    shutdown_timeout: 2.0,
    attach_stacktrace: true,
    debug: false,
    breadcrumb_level: "INFO",
    event_level: "ERROR",
    sentry_logs_level: "WARNING",
    max_breadcrumbs: 100,
    send_default_pii: false,
    error_sample_rate: 1.0,
    profiles_sample_rate: 0.1,
    traces_sample_rate: 0.2,
  };

  const defaultFieldStates = {
    sentry_enabled: {
      secret: false,
      apply_mode: "restart",
      configured_value: true,
      effective_value: true,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    dsn: {
      secret: true,
      apply_mode: "restart",
      configured_value: "******",
      effective_value: "******",
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    environment: {
      secret: false,
      apply_mode: "restart",
      configured_value: "production",
      effective_value: "production",
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    release: {
      secret: false,
      apply_mode: "restart",
      configured_value: "komari@1.4.0",
      effective_value: "komari@1.4.0",
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    shutdown_timeout: {
      secret: false,
      apply_mode: "restart",
      configured_value: 2.0,
      effective_value: 2.0,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    attach_stacktrace: {
      secret: false,
      apply_mode: "restart",
      configured_value: true,
      effective_value: true,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    debug: {
      secret: false,
      apply_mode: "restart",
      configured_value: false,
      effective_value: false,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    breadcrumb_level: {
      secret: false,
      apply_mode: "restart",
      configured_value: "INFO",
      effective_value: "INFO",
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    event_level: {
      secret: false,
      apply_mode: "restart",
      configured_value: "ERROR",
      effective_value: "ERROR",
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    sentry_logs_level: {
      secret: false,
      apply_mode: "restart",
      configured_value: "WARNING",
      effective_value: "WARNING",
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    max_breadcrumbs: {
      secret: false,
      apply_mode: "restart",
      configured_value: 100,
      effective_value: 100,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    send_default_pii: {
      secret: false,
      apply_mode: "restart",
      configured_value: false,
      effective_value: false,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    error_sample_rate: {
      secret: false,
      apply_mode: "restart",
      configured_value: 1.0,
      effective_value: 1.0,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    profiles_sample_rate: {
      secret: false,
      apply_mode: "restart",
      configured_value: 0.1,
      effective_value: 0.1,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
    traces_sample_rate: {
      secret: false,
      apply_mode: "restart",
      configured_value: 0.2,
      effective_value: 0.2,
      source: "sqlite",
      effective_source: "process_startup_snapshot",
      restart_required: false,
    },
  };

  const values = {
    ...defaultValues,
    ...(overrides.values ?? {}),
  };

  const field_states = {
    ...defaultFieldStates,
    ...(overrides.field_states ?? {}),
  };

  return {
    resource_id: "komari_sentry",
    display_name: "Komari Sentry",
    config_source: "sqlite",
    fields: Object.keys(defaultValues),
    field_descriptions: {},
    field_metadata: Object.fromEntries(
      Object.keys(defaultValues).map((fieldName) => [
        fieldName,
        {
          secret: fieldName === "dsn",
          apply_mode: "restart",
          section_id: null,
        },
      ]),
    ),
    sections: [],
    revision: overrides.revision ?? 7,
    updated_at: "2026-11-29T12:00:00Z",
    ...overrides,
    values,
    field_states,
  };
}

beforeEach(() => {
  resetCapturedHooks();
  configureQueryClient({
    invalidateQueries: async () => {},
    setQueryData: () => {},
  });
  sectionMod.registerDiagnosticsSection();
});

after(() => {
  resetCapturedHooks();
});

describe("KBC-36 C08 section registration & catalog alignment", () => {
  it("exports DIAGNOSTICS_CARD_IDS matching C08 catalog order and registers all 3 cards idempotently", () => {
    assert.deepEqual(sectionMod.DIAGNOSTICS_CARD_IDS, [
      "sentry-connection",
      "sentry-logs",
      "sentry-sampling",
    ]);

    const catalogCardIds = catalogMod
      .getCardsForCategory("C08")
      .map((card) => card.id);
    assert.deepEqual(catalogCardIds, [...sectionMod.DIAGNOSTICS_CARD_IDS]);

    const registered = new Map();
    sectionMod.registerDiagnosticsSection((cardId, renderer) => {
      registered.set(cardId, renderer);
    });
    // Idempotent second call
    sectionMod.registerDiagnosticsSection((cardId, renderer) => {
      registered.set(cardId, renderer);
    });

    assert.deepEqual([...registered.keys()], [...sectionMod.DIAGNOSTICS_CARD_IDS]);

    const detail = makeKomariSentryDetail();
    for (const cardId of sectionMod.DIAGNOSTICS_CARD_IDS) {
      const renderer = registryMod.getRegisteredSettingsCard(cardId);
      assert.equal(typeof renderer, "function", `${cardId} should be registered`);
      const html = renderToStaticMarkup(
        renderer({
          card: getCardMeta(cardId),
          detailsByResourceId: { komari_sentry: detail },
          registerDraftController: () => () => {},
        }),
      );
      assert.ok(html.includes(`data-card-id="${cardId}"`));
    }
  });
});

describe("KBC-36 komari_sentry field constraints across all 15 fields", () => {
  it("validates sentry-connection fields including dsn secret rules, optional environment/release, and shutdown_timeout 0..30", () => {
    const connFields = catalogMod.getFieldsForCard("sentry-connection");
    assert.equal(connFields.length, 5);

    assert.equal(
      constraintsMod.validateCardFields(connFields, {
        "komari_sentry.sentry_enabled": true,
        "komari_sentry.dsn": "https://publicKey@o123456.ingest.sentry.io/789012",
        "komari_sentry.environment": "staging",
        "komari_sentry.release": "v2.0.1",
        "komari_sentry.shutdown_timeout": 0,
      }).valid,
      true,
    );

    assert.equal(
      constraintsMod.validateCardFields(connFields, {
        "komari_sentry.sentry_enabled": false,
        "komari_sentry.dsn": "",
        "komari_sentry.environment": "",
        "komari_sentry.release": null,
        "komari_sentry.shutdown_timeout": 30,
      }).valid,
      true,
    );

    // sentry_enabled
    const enabledField = getFieldSpec("komari_sentry.sentry_enabled");
    assert.equal(constraintsMod.validateFieldValue(enabledField, true), null);
    assert.equal(constraintsMod.validateFieldValue(enabledField, false), null);
    assert.ok(constraintsMod.validateFieldValue(enabledField, "true"));
    assert.ok(constraintsMod.validateFieldValue(enabledField, 1));

    // dsn secret rules
    const dsnField = getFieldSpec("komari_sentry.dsn");
    for (const validDsn of [
      "",
      null,
      undefined,
      "******",
      "https://abc123@o0.ingest.sentry.io/123456",
      "http://pub:sec@sentry.internal:9000/1",
      "https://key@sentry.example.com/sub/42",
    ]) {
      assert.equal(
        constraintsMod.validateFieldValue(dsnField, validDsn),
        null,
        `dsn should accept ${JSON.stringify(validDsn)}`,
      );
    }

    for (const badDsn of [
      "   ",
      "not-a-url",
      "/123456",
      "ftp://key@sentry.io/123",
      "https://",
      " https://key@sentry.io/123",
      "https://key@sentry.io/123 ",
      "https://key@sentry.io/12 3",
      "https://key@sentry.io/123\n",
      "https://key@sentry.io/123\t",
      123,
    ]) {
      assert.ok(
        constraintsMod.validateFieldValue(dsnField, badDsn),
        `dsn should reject ${JSON.stringify(badDsn)}`,
      );
    }

    // environment & release
    for (const key of ["komari_sentry.environment", "komari_sentry.release"]) {
      const f = getFieldSpec(key);
      assert.equal(constraintsMod.validateFieldValue(f, ""), null);
      assert.equal(constraintsMod.validateFieldValue(f, null), null);
      assert.equal(constraintsMod.validateFieldValue(f, undefined), null);
      assert.equal(constraintsMod.validateFieldValue(f, "prod"), null);
      assert.ok(constraintsMod.validateFieldValue(f, 123));
      assert.ok(constraintsMod.validateFieldValue(f, true));
    }

    // shutdown_timeout 0..30 finite number
    const timeoutField = getFieldSpec("komari_sentry.shutdown_timeout");
    for (const validTimeout of [0, 2.5, 30]) {
      assert.equal(constraintsMod.validateFieldValue(timeoutField, validTimeout), null);
    }
    for (const badTimeout of [-0.1, 30.1, Number.NaN, Number.POSITIVE_INFINITY, "5", null]) {
      assert.ok(
        constraintsMod.validateFieldValue(timeoutField, badTimeout),
        `shutdown_timeout should reject ${String(badTimeout)}`,
      );
    }
  });

  it("validates sentry-logs fields including all 5 log levels (with CRITICAL) and max_breadcrumbs 0..2000", () => {
    const logsFields = catalogMod.getFieldsForCard("sentry-logs");
    assert.equal(logsFields.length, 6);

    for (const key of [
      "komari_sentry.attach_stacktrace",
      "komari_sentry.debug",
    ]) {
      const f = getFieldSpec(key);
      assert.equal(constraintsMod.validateFieldValue(f, true), null);
      assert.equal(constraintsMod.validateFieldValue(f, false), null);
      assert.ok(constraintsMod.validateFieldValue(f, "false"));
    }

    const expectedLevels = ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"];
    for (const key of [
      "komari_sentry.breadcrumb_level",
      "komari_sentry.event_level",
      "komari_sentry.sentry_logs_level",
    ]) {
      const f = getFieldSpec(key);
      assert.deepEqual(constraintsMod.getFieldEnumOptions(f), expectedLevels);
      for (const level of expectedLevels) {
        assert.equal(
          constraintsMod.validateFieldValue(f, level),
          null,
          `${key} should accept ${level}`,
        );
      }
      for (const badLevel of ["WARN", "FATAL", "debug", "", null, 42]) {
        assert.ok(
          constraintsMod.validateFieldValue(f, badLevel),
          `${key} should reject ${JSON.stringify(badLevel)}`,
        );
      }
    }

    const maxBreadcrumbsField = getFieldSpec("komari_sentry.max_breadcrumbs");
    for (const validVal of [0, 100, 2000]) {
      assert.equal(constraintsMod.validateFieldValue(maxBreadcrumbsField, validVal), null);
    }
    for (const badVal of [-1, 2001, 10.5, Number.NaN, "100", null]) {
      assert.ok(
        constraintsMod.validateFieldValue(maxBreadcrumbsField, badVal),
        `max_breadcrumbs should reject ${String(badVal)}`,
      );
    }
  });

  it("validates sentry-sampling fields including send_default_pii and sample rates 0..1", () => {
    const samplingFields = catalogMod.getFieldsForCard("sentry-sampling");
    assert.equal(samplingFields.length, 4);

    const piiField = getFieldSpec("komari_sentry.send_default_pii");
    assert.equal(constraintsMod.validateFieldValue(piiField, false), null);
    assert.ok(constraintsMod.validateFieldValue(piiField, 0));

    for (const key of [
      "komari_sentry.error_sample_rate",
      "komari_sentry.profiles_sample_rate",
      "komari_sentry.traces_sample_rate",
    ]) {
      const f = getFieldSpec(key);
      for (const validRate of [0, 0.25, 1]) {
        assert.equal(
          constraintsMod.validateFieldValue(f, validRate),
          null,
          `${key} should accept ${validRate}`,
        );
      }
      for (const badRate of [-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY, "0.5", null]) {
        assert.ok(
          constraintsMod.validateFieldValue(f, badRate),
          `${key} should reject ${String(badRate)}`,
        );
      }
    }
  });
});

describe("KBC-36 SSR rendering for sentry-connection, sentry-logs, and sentry-sampling", () => {
  it("renders sentry-connection dsn via SecretFieldControl without echoing masked value", () => {
    const renderer = registryMod.getRegisteredSettingsCard("sentry-connection");
    const configuredHtml = renderToStaticMarkup(
      renderer({
        card: getCardMeta("sentry-connection"),
        detailsByResourceId: {
          komari_sentry: makeKomariSentryDetail(),
        },
        registerDraftController: () => () => {},
      }),
    );

    assert.ok(configuredHtml.includes('data-card-id="sentry-connection"'));
    assert.ok(configuredHtml.includes('data-field-key="komari_sentry.dsn"'));
    assert.ok(configuredHtml.includes('type="password"'));
    assert.ok(configuredHtml.includes('value=""'));
    assert.equal(configuredHtml.includes("******"), false);
    assert.ok(
      configuredHtml.includes(copyMod.SETTINGS_TEXT_COPY["credential.configured"]),
    );
    assert.ok(
      configuredHtml.includes(
        `placeholder="${copyMod.SETTINGS_TEXT_COPY["secret.placeholder"]}"`,
      ),
    );
    assert.ok(
      configuredHtml.includes(copyMod.SETTINGS_TEXT_COPY["config.apply-restart"]),
    );

    // Ensure SecretFieldControl itself renders no clear button
    const dsnFieldBlockMatch = configuredHtml.match(
      /data-field-key="komari_sentry\.dsn"[\s\S]*?data-field-key="komari_sentry\.environment"/,
    );
    assert.ok(dsnFieldBlockMatch);
    assert.equal(dsnFieldBlockMatch[0].includes("<button"), false);

    // Unconfigured dsn state
    const unconfiguredHtml = renderToStaticMarkup(
      renderer({
        card: getCardMeta("sentry-connection"),
        detailsByResourceId: {
          komari_sentry: makeKomariSentryDetail({
            values: { dsn: "" },
            field_states: {
              dsn: {
                secret: true,
                apply_mode: "restart",
                configured_value: "",
                effective_value: "",
                source: "sqlite",
                effective_source: "process_startup_snapshot",
                restart_required: false,
              },
            },
          }),
        },
        registerDraftController: () => () => {},
      }),
    );
    assert.ok(
      unconfiguredHtml.includes(copyMod.SETTINGS_TEXT_COPY["credential.empty"]),
    );
  });

  it("renders sentry-logs with 3 independent SegmentedControl radiogroups containing all 5 log levels", () => {
    const renderer = registryMod.getRegisteredSettingsCard("sentry-logs");
    const detail = makeKomariSentryDetail({
      values: {
        attach_stacktrace: true,
        debug: false,
        breadcrumb_level: "DEBUG",
        event_level: "CRITICAL",
        sentry_logs_level: "WARNING",
        max_breadcrumbs: 250,
      },
      field_states: {
        event_level: {
          secret: false,
          apply_mode: "restart",
          configured_value: "CRITICAL",
          effective_value: "ERROR",
          source: "sqlite",
          effective_source: "process_startup_snapshot",
          restart_required: true,
        },
      },
    });

    const html = renderToStaticMarkup(
      renderer({
        card: getCardMeta("sentry-logs"),
        detailsByResourceId: { komari_sentry: detail },
        registerDraftController: () => () => {},
      }),
    );

    assert.ok(html.includes('data-card-id="sentry-logs"'));
    assert.ok(html.includes('data-field-key="komari_sentry.attach_stacktrace"'));
    assert.ok(html.includes('data-field-key="komari_sentry.debug"'));
    assert.ok(html.includes('data-field-key="komari_sentry.max_breadcrumbs"'));

    const radiogroupMatches = html.match(/role="radiogroup"/g) ?? [];
    assert.equal(radiogroupMatches.length, 3);

    const expectedNames = [
      "field-komari_sentry-breadcrumb_level",
      "field-komari_sentry-event_level",
      "field-komari_sentry-sentry_logs_level",
    ];
    for (const radioName of expectedNames) {
      const radiosForName =
        html.match(new RegExp(`name="${radioName}"`, "g")) ?? [];
      assert.equal(
        radiosForName.length,
        5,
        `${radioName} should render 5 radio options`,
      );
    }

    for (const level of ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]) {
      assert.equal(
        (html.match(new RegExp(`value="${level}"`, "g")) ?? []).length,
        3,
        `Each of the 3 radiogroups should have ${level}`,
      );
    }

    const assertRadioChecked = (radioName, expectedValue) => {
      const inputTags = html.match(/<input\b[^>]*>/g) ?? [];
      const matchingTag = inputTags.find(
        (tag) =>
          tag.includes(`name="${radioName}"`) &&
          tag.includes(`value="${expectedValue}"`),
      );
      assert.ok(matchingTag, `Expected input for ${radioName}=${expectedValue}`);
      assert.match(
        matchingTag,
        /\bchecked(?:="")?\b/,
        `Expected ${radioName}=${expectedValue} to be checked`,
      );
    };

    assertRadioChecked("field-komari_sentry-breadcrumb_level", "DEBUG");
    assertRadioChecked("field-komari_sentry-event_level", "CRITICAL");
    assertRadioChecked("field-komari_sentry-sentry_logs_level", "WARNING");

    // Status badges (restart + pending apply when configured !== effective)
    assert.ok(html.includes(copyMod.SETTINGS_TEXT_COPY["config.apply-restart"]));
    assert.ok(html.includes(copyMod.SETTINGS_TEXT_COPY["config.pending-apply"]));
    assert.ok(html.includes('data-field-status-badges="komari_sentry.event_level"'));

    // Also verify SentryLogsCardView displays validation errors and dirty state cleanly
    const logsFields = catalogMod.getFieldsForCard("sentry-logs");
    const baseState = genericCardMod.createInitialGenericCardState(logsFields, {
      komari_sentry: detail,
    });
    const dirtyErrorState = genericCardMod.setFieldDraftValue(
      baseState,
      "komari_sentry.max_breadcrumbs",
      5000,
      getFieldSpec("komari_sentry.max_breadcrumbs"),
    );
    const errorHtml = renderToStaticMarkup(
      React.createElement(sentryLogsCardMod.SentryLogsCardView, {
        card: getCardMeta("sentry-logs"),
        fields: logsFields,
        detailsByResourceId: { komari_sentry: detail },
        state: dirtyErrorState,
        onFieldChange: () => {},
        onSave: () => {},
      }),
    );
    assert.ok(errorHtml.includes('data-card-dirty="true"'));
    assert.ok(errorHtml.includes('data-field-validation-error="true"') || errorHtml.includes("data-field-validation-error"));
    assert.ok(errorHtml.includes("0 至 2000"));
  });

  it("renders sentry-sampling with send_default_pii toggle, 3 sample rate number inputs, and FieldStatusBadges", () => {
    const renderer = registryMod.getRegisteredSettingsCard("sentry-sampling");
    const html = renderToStaticMarkup(
      renderer({
        card: getCardMeta("sentry-sampling"),
        detailsByResourceId: { komari_sentry: makeKomariSentryDetail() },
        registerDraftController: () => () => {},
      }),
    );

    assert.ok(html.includes('data-card-id="sentry-sampling"'));
    assert.ok(html.includes('data-field-key="komari_sentry.send_default_pii"'));
    assert.ok(html.includes('data-field-key="komari_sentry.error_sample_rate"'));
    assert.ok(html.includes('data-field-key="komari_sentry.profiles_sample_rate"'));
    assert.ok(html.includes('data-field-key="komari_sentry.traces_sample_rate"'));
    assert.ok(html.includes(copyMod.SETTINGS_TEXT_COPY["config.apply-restart"]));
  });
});

describe("KBC-36 executeGenericCardSave integration, secret handling, and 409 conflict preservation", () => {
  it("handles dsn blank-skip, replacement without secret leak, invalid dsn rejection, and server 422 failure", async () => {
    const connFields = catalogMod.getFieldsForCard("sentry-connection");
    const detail = makeKomariSentryDetail({ revision: 11 });

    // 1. Blank / "******" dsn is skipped while other fields patch with If-Match revision
    const skipCalls = [];
    const skipResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.sentry-connection.title"],
      fields: connFields,
      detailsByResourceId: { komari_sentry: detail },
      draftValues: {
        "komari_sentry.dsn": "******",
        "komari_sentry.environment": "staging",
      },
      patchField: async (input) => {
        skipCalls.push(input);
        return makeKomariSentryDetail({
          revision: input.revision + 1,
          values: { [input.fieldName]: input.data.value },
        });
      },
    });
    assert.equal(skipResult.ok, true);
    assert.equal(skipResult.overallStatus, "saved");
    assert.equal(skipCalls.length, 1);
    assert.equal(skipCalls[0].fieldName, "environment");
    assert.equal(skipCalls[0].revision, 11);

    // 2. Replacing dsn patches securely without leaking DSN in auditReason
    const secretDsn = "https://supersecretkey@o999.ingest.sentry.io/42";
    const replaceCalls = [];
    const replaceResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.sentry-connection.title"],
      fields: connFields,
      detailsByResourceId: { komari_sentry: detail },
      draftValues: {
        "komari_sentry.dsn": secretDsn,
        "komari_sentry.shutdown_timeout": 5,
      },
      patchField: async (input) => {
        replaceCalls.push(input);
        return makeKomariSentryDetail({
          revision: input.revision + 1,
          values: {
            [input.fieldName]: input.fieldName === "dsn" ? "******" : input.data.value,
          },
        });
      },
    });
    assert.equal(replaceResult.ok, true);
    assert.equal(replaceResult.patchedFieldCount, 2);
    assert.equal(replaceCalls[0].revision, 11);
    assert.equal(replaceCalls[1].revision, 12);
    for (const call of replaceCalls) {
      assert.equal(call.auditReason.includes(secretDsn), false);
      assert.equal(call.auditReason.includes("supersecretkey"), false);
    }

    // 3. Invalid dsn fails client-side validation with 0 PATCH requests
    let invalidPatchCount = 0;
    const invalidResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.sentry-connection.title"],
      fields: connFields,
      detailsByResourceId: { komari_sentry: detail },
      draftValues: {
        "komari_sentry.dsn": "ftp://invalid dsn",
      },
      patchField: async () => {
        invalidPatchCount += 1;
        return detail;
      },
    });
    assert.equal(invalidPatchCount, 0);
    assert.equal(invalidResult.overallStatus, "validation_error");
    assert.ok(invalidResult.fieldErrors["komari_sentry.dsn"]);

    // 4. Server 422 failure on dsn sets failed outcome
    const serverFailResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.sentry-connection.title"],
      fields: connFields,
      detailsByResourceId: { komari_sentry: detail },
      draftValues: {
        "komari_sentry.dsn": "https://rejected@sentry.example.com/1",
      },
      patchField: async () => {
        throw new ApiError(422, { detail: "invalid dsn" }, "Sentry DSN 无效");
      },
    });
    assert.equal(serverFailResult.ok, false);
    assert.equal(serverFailResult.overallStatus, "failed");
    assert.equal(
      serverFailResult.fieldOutcomes["komari_sentry.dsn"].status,
      "failed",
    );
    assert.equal(
      serverFailResult.fieldOutcomes["komari_sentry.dsn"].message,
      "Sentry DSN 无效",
    );
  });

  it("saves sentry-logs level updates and sentry-sampling rates, emits no Sentry network calls, and preserves drafts on 409 conflict", async () => {
    const originalFetch = globalThis.fetch;
    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      throw new Error("Unexpected network request");
    };
    try {
      const logsFields = catalogMod.getFieldsForCard("sentry-logs");
      let detail = makeKomariSentryDetail({ revision: 20 });

      const logCalls = [];
      const logsSaveResult = await saveMod.executeGenericCardSave({
        cardTitle: copyMod.SETTINGS_TEXT_COPY["card.sentry-logs.title"],
        fields: logsFields,
        detailsByResourceId: { komari_sentry: detail },
        draftValues: {
          "komari_sentry.breadcrumb_level": "DEBUG",
          "komari_sentry.event_level": "CRITICAL",
          "komari_sentry.sentry_logs_level": "ERROR",
          "komari_sentry.max_breadcrumbs": 500,
        },
        patchField: async (input) => {
          logCalls.push(input);
          detail = makeKomariSentryDetail({
            revision: input.revision + 1,
            values: { ...detail.values, [input.fieldName]: input.data.value },
          });
          return detail;
        },
      });

      assert.equal(logsSaveResult.ok, true);
      assert.equal(logsSaveResult.overallStatus, "saved");
      assert.equal(logCalls.length, 4);
      assert.deepEqual(
        logCalls.map((c) => [c.fieldName, c.data.value, c.revision]),
        [
          ["breadcrumb_level", "DEBUG", 20],
          ["event_level", "CRITICAL", 21],
          ["sentry_logs_level", "ERROR", 22],
          ["max_breadcrumbs", 500, 23],
        ],
      );

      // Sample rate validation blocks invalid rates before any PATCH
      const samplingFields = catalogMod.getFieldsForCard("sentry-sampling");
      let samplingCalls = 0;
      const badSampleResult = await saveMod.executeGenericCardSave({
        cardTitle: copyMod.SETTINGS_TEXT_COPY["card.sentry-sampling.title"],
        fields: samplingFields,
        detailsByResourceId: { komari_sentry: detail },
        draftValues: {
          "komari_sentry.traces_sample_rate": 1.5,
        },
        patchField: async () => {
          samplingCalls += 1;
          return detail;
        },
      });
      assert.equal(samplingCalls, 0);
      assert.equal(badSampleResult.overallStatus, "validation_error");
      assert.ok(badSampleResult.fieldErrors["komari_sentry.traces_sample_rate"]);

      // Valid sampling update
      const samplingSaveCalls = [];
      const samplingSaveResult = await saveMod.executeGenericCardSave({
        cardTitle: copyMod.SETTINGS_TEXT_COPY["card.sentry-sampling.title"],
        fields: samplingFields,
        detailsByResourceId: { komari_sentry: detail },
        draftValues: {
          "komari_sentry.send_default_pii": true,
          "komari_sentry.error_sample_rate": 0.5,
          "komari_sentry.profiles_sample_rate": 0,
          "komari_sentry.traces_sample_rate": 1,
        },
        patchField: async (input) => {
          samplingSaveCalls.push(input);
          detail = makeKomariSentryDetail({
            revision: input.revision + 1,
            values: { ...detail.values, [input.fieldName]: input.data.value },
          });
          return detail;
        },
      });
      assert.equal(samplingSaveResult.ok, true);
      assert.equal(samplingSaveCalls.length, 4);

      // 409 revision conflict on second field marks partial + unsubmitted and preserves drafts
      const initialConflictDetail = makeKomariSentryDetail({ revision: 30 });
      const draftValues = {
        "komari_sentry.attach_stacktrace": false,
        "komari_sentry.breadcrumb_level": "CRITICAL",
        "komari_sentry.max_breadcrumbs": 1200,
      };
      const conflictResult = await saveMod.executeGenericCardSave({
        cardTitle: copyMod.SETTINGS_TEXT_COPY["card.sentry-logs.title"],
        fields: logsFields,
        detailsByResourceId: { komari_sentry: initialConflictDetail },
        draftValues,
        patchField: async (input) => {
          if (input.fieldName === "attach_stacktrace") {
            return makeKomariSentryDetail({
              revision: 31,
              values: { attach_stacktrace: false },
            });
          }
          throw new ApiError(409, { code: "revision_conflict" }, "版本冲突");
        },
      });

      assert.equal(conflictResult.ok, false);
      assert.equal(conflictResult.overallStatus, "partial");
      assert.equal(
        conflictResult.fieldOutcomes["komari_sentry.attach_stacktrace"].status,
        "saved",
      );
      assert.equal(
        conflictResult.fieldOutcomes["komari_sentry.breadcrumb_level"].status,
        "failed",
      );
      assert.equal(
        conflictResult.fieldOutcomes["komari_sentry.breadcrumb_level"].message,
        copyMod.SETTINGS_TEXT_COPY["save.revision-conflict"],
      );
      assert.equal(
        conflictResult.fieldOutcomes["komari_sentry.max_breadcrumbs"].status,
        "unsubmitted",
      );

      const initialState = genericCardMod.createInitialGenericCardState(logsFields, {
        komari_sentry: initialConflictDetail,
      });
      const withDrafts = {
        ...initialState,
        draftValues: { ...initialState.draftValues, ...draftValues },
      };
      const afterSaveState = genericCardMod.applySaveResultToState(
        withDrafts,
        logsFields,
        draftValues,
        conflictResult,
        { komari_sentry: initialConflictDetail },
      );

      assert.equal(
        afterSaveState.baselineValues["komari_sentry.attach_stacktrace"],
        false,
      );
      assert.equal(
        afterSaveState.draftValues["komari_sentry.breadcrumb_level"],
        "CRITICAL",
      );
      assert.equal(
        afterSaveState.draftValues["komari_sentry.max_breadcrumbs"],
        1200,
      );

      // Refetched detail updates clean fields without clobbering failed/unsubmitted drafts
      const refetchedDetail = makeKomariSentryDetail({
        revision: 32,
        values: {
          attach_stacktrace: false,
          debug: true,
          breadcrumb_level: "ERROR",
          max_breadcrumbs: 300,
        },
      });
      const reconciled = genericCardMod.reconcileGenericCardState(
        afterSaveState,
        logsFields,
        { komari_sentry: refetchedDetail },
      );
      assert.equal(reconciled.draftValues["komari_sentry.debug"], true);
      assert.equal(
        reconciled.draftValues["komari_sentry.breadcrumb_level"],
        "CRITICAL",
      );
      assert.equal(
        reconciled.draftValues["komari_sentry.max_breadcrumbs"],
        1200,
      );
      assert.equal(fetchCalls, 0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
