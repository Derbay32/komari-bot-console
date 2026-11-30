import { beforeEach, describe, it } from "node:test";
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
const summarySectionUrl = loadTypeScriptModule(
  "src/lib/settings/sections/summary.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": cardRegistryUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
  },
);

const { ApiError } = await import(clientUrl);
const catalogMod = await import(catalogUrl);
const copyMod = await import(copyUrl);
const constraintsMod = await import(constraintsUrl);
const saveMod = await import(saveCoordinatorUrl);
const registryMod = await import(cardRegistryUrl);
const colorMod = await import(colorFieldControlUrl);
const genericCardMod = await import(genericCardUrl);
const summaryMod = await import(summarySectionUrl);
const React = await import(reactUrl);
const { renderToStaticMarkup } = await import(
  new URL("../../node_modules/react-dom/server.js", import.meta.url).href
);

function makeValidLayoutParams(overrides = {}) {
  return {
    char_enabled: true,
    bg_color: "#f8f4f2",
    title_color: "#943a4d",
    body_color: "#3a2426",
    canvas_width: 1200,
    canvas_height: 800,
    title_x: 60,
    title_y: 48,
    title_size: 42,
    body_x: 60,
    body_y: 120,
    body_size: 26,
    body_line_gap: 12,
    body_max_width: 720,
    char_scale: 0.85,
    char_max_height_ratio: 0.75,
    char_x_offset: -40,
    char_y_offset: 20,
    ...overrides,
  };
}

function makeSummaryDetail(overrides = {}) {
  const layoutParams = makeValidLayoutParams(overrides.layout_params);
  const values = {
    summary_enabled: true,
    redis_db: 2,
    summary_lock_ttl_seconds: 120,
    summary_planning_round_limit: 3,
    summary_default_count: 50,
    min_summary_count: 20,
    max_summary_count: 200,
    fetch_batch_size: 50,
    history_min_coverage_ratio: 0.7,
    summary_tool_scan_limit: 300,
    layout_params: layoutParams,
    ...(overrides.values ?? {}),
  };

  return {
    resource_id: "group_history_summary",
    display_name: "群聊总结",
    config_source: "sqlite",
    fields: Object.keys(values),
    field_descriptions: {},
    field_metadata: {},
    sections: [],
    revision: overrides.revision ?? 10,
    updated_at: "2026-11-29T12:00:00Z",
    values,
    field_states: {},
    ...overrides,
    ...(overrides.values ? { values } : {}),
  };
}

function makeFieldMap(cardId) {
  return new Map(
    catalogMod.getFieldsForCard(cardId).map((field) => [field.key, field]),
  );
}

beforeEach(() => {
  resetCapturedHooks();
  configureQueryClient({
    invalidateQueries: () => Promise.resolve(),
    setQueryData: () => {},
  });
  summaryMod.registerSummarySection();
});

describe("KBC-39 C06 summary registration and ordering", () => {
  it("keeps summary-runtime first in SUMMARY_CARD_IDS and C06 catalog order", () => {
    assert.deepEqual(summaryMod.SUMMARY_CARD_IDS, [
      "summary-runtime",
      "summary-range",
      "summary-history",
      "summary-layout",
    ]);
    assert.equal(summaryMod.SUMMARY_CARD_IDS[0], "summary-runtime");

    const catalogCardIds = catalogMod
      .getCardsForCategory("C06")
      .map((card) => card.id);
    assert.deepEqual(catalogCardIds, [...summaryMod.SUMMARY_CARD_IDS]);
  });

  it("registers all 4 C06 cards and group_history_summary constraints idempotently", () => {
    const registered = new Map();
    summaryMod.registerSummarySection((cardId, renderer) => {
      registered.set(cardId, renderer);
    });

    assert.deepEqual([...registered.keys()], [...summaryMod.SUMMARY_CARD_IDS]);
    for (const cardId of summaryMod.SUMMARY_CARD_IDS) {
      assert.equal(typeof registered.get(cardId), "function");
      assert.equal(typeof registryMod.getRegisteredSettingsCard(cardId), "function");
    }

    const constraints = constraintsMod.getResourceConstraints(
      "group_history_summary",
    );
    assert.ok(constraints);
    assert.equal(constraints.fields.layout_params?.kind, "custom");
  });
});

describe("KBC-39 numeric, boolean, and color boundaries", () => {
  it("enforces exact bounds across summary-runtime, summary-range, and summary-history", () => {
    const runtimeFields = makeFieldMap("summary-runtime");
    assert.equal(
      constraintsMod.validateFieldValue(
        runtimeFields.get("group_history_summary.summary_enabled"),
        true,
      ),
      null,
    );
    assert.notEqual(
      constraintsMod.validateFieldValue(
        runtimeFields.get("group_history_summary.summary_enabled"),
        "true",
      ),
      null,
    );

    const scalarBounds = [
      [runtimeFields.get("group_history_summary.redis_db"), [0, 15], [-1, 16, 1.5]],
      [
        runtimeFields.get("group_history_summary.summary_lock_ttl_seconds"),
        [30, 3600],
        [29, 3601, 45.2],
      ],
      [
        runtimeFields.get("group_history_summary.summary_planning_round_limit"),
        [1, 6],
        [0, 7, 2.5],
      ],
      [
        makeFieldMap("summary-range").get(
          "group_history_summary.summary_default_count",
        ),
        [1, 200],
        [0, 201, 10.5],
      ],
      [
        makeFieldMap("summary-range").get(
          "group_history_summary.min_summary_count",
        ),
        [1, 1000],
        [0, 1001, 2.1],
      ],
      [
        makeFieldMap("summary-range").get(
          "group_history_summary.max_summary_count",
        ),
        [1, 1000],
        [0, 1001, 99.9],
      ],
      [
        makeFieldMap("summary-history").get(
          "group_history_summary.fetch_batch_size",
        ),
        [1, 200],
        [0, 201, 12.4],
      ],
      [
        makeFieldMap("summary-history").get(
          "group_history_summary.history_min_coverage_ratio",
        ),
        [0.1, 0.5, 1.0],
        [0.09, 1.01, Number.NaN, "0.5"],
      ],
      [
        makeFieldMap("summary-history").get(
          "group_history_summary.summary_tool_scan_limit",
        ),
        [10, 500],
        [9, 501, 50.5],
      ],
    ];

    for (const [field, validValues, invalidValues] of scalarBounds) {
      assert.ok(field, "field spec must exist");
      for (const value of validValues) {
        assert.equal(
          constraintsMod.validateFieldValue(field, value),
          null,
          `${field.key} should accept ${String(value)}`,
        );
      }
      for (const value of invalidValues) {
        assert.notEqual(
          constraintsMod.validateFieldValue(field, value),
          null,
          `${field.key} should reject ${String(value)}`,
        );
      }
    }
  });

  it("enforces all 18 nested layout_params field ranges and hex color formats", () => {
    const layoutFields = makeFieldMap("summary-layout");

    assert.equal(
      constraintsMod.validateFieldValue(
        layoutFields.get("group_history_summary.layout_params.char_enabled"),
        false,
      ),
      null,
    );
    assert.notEqual(
      constraintsMod.validateFieldValue(
        layoutFields.get("group_history_summary.layout_params.char_enabled"),
        1,
      ),
      null,
    );

    for (const colorKey of ["bg_color", "title_color", "body_color"]) {
      const field = layoutFields.get(
        `group_history_summary.layout_params.${colorKey}`,
      );
      assert.equal(constraintsMod.validateFieldValue(field, "#000000"), null);
      assert.equal(constraintsMod.validateFieldValue(field, "#A1b2C3"), null);
      for (const bad of ["#fff", "123456", "#12345g", "red", "", 123]) {
        assert.notEqual(
          constraintsMod.validateFieldValue(field, bad),
          null,
          `${colorKey} should reject ${String(bad)}`,
        );
      }
    }

    const nestedBounds = [
      ["canvas_width", [600, 3000], [599, 3001, 800.5]],
      ["canvas_height", [300, 2000], [299, 2001, 600.2]],
      ["title_x", [0, 5000], [-1, 5001, 1.5]],
      ["title_y", [0, 5000], [-1, 5001, 1.5]],
      ["title_size", [10, 300], [9, 301, 20.5]],
      ["body_x", [0, 5000], [-1, 5001, 1.5]],
      ["body_y", [0, 5000], [-1, 5001, 1.5]],
      ["body_size", [10, 300], [9, 301, 15.5]],
      ["body_line_gap", [0, 100], [-1, 101, 2.5]],
      ["body_max_width", [100, 5000], [99, 5001, 200.5]],
      ["char_scale", [0.01, 0.5, 1.0], [0, 0.009, 1.01, "0.5"]],
      ["char_max_height_ratio", [0.01, 0.75, 1.0], [0, 0.009, 1.01]],
      ["char_x_offset", [-5000, 0, 5000], [-5001, 5001, 10.5]],
      ["char_y_offset", [-5000, 0, 5000], [-5001, 5001, -10.5]],
    ];

    for (const [name, validValues, invalidValues] of nestedBounds) {
      const field = layoutFields.get(
        `group_history_summary.layout_params.${name}`,
      );
      assert.ok(field, `nested field ${name} must exist`);
      for (const value of validValues) {
        assert.equal(
          constraintsMod.validateFieldValue(field, value),
          null,
          `layout_params.${name} should accept ${String(value)}`,
        );
      }
      for (const value of invalidValues) {
        assert.notEqual(
          constraintsMod.validateFieldValue(field, value),
          null,
          `layout_params.${name} should reject ${String(value)}`,
        );
      }
    }
  });
});

describe("KBC-39 cross-field invariants (min <= default <= max <= scan_limit)", () => {
  it("rejects summary-range violations and orders multi-field PATCHes safely", async () => {
    const rangeFields = catalogMod.getFieldsForCard("summary-range");

    const minGtDefault = constraintsMod.validateCardFields(rangeFields, {
      "group_history_summary.min_summary_count": 60,
      "group_history_summary.summary_default_count": 40,
      "group_history_summary.max_summary_count": 100,
    });
    assert.equal(minGtDefault.valid, false);
    assert.ok(
      minGtDefault.fieldErrors["group_history_summary.summary_default_count"],
    );

    const defaultGtMax = constraintsMod.validateCardFields(rangeFields, {
      "group_history_summary.min_summary_count": 10,
      "group_history_summary.summary_default_count": 120,
      "group_history_summary.max_summary_count": 100,
    });
    assert.equal(defaultGtMax.valid, false);
    assert.ok(
      defaultGtMax.fieldErrors["group_history_summary.summary_default_count"],
    );

    const scanLtMax = constraintsMod.validateCardFields(
      [...rangeFields, ...catalogMod.getFieldsForCard("summary-history")],
      {
        "group_history_summary.min_summary_count": 10,
        "group_history_summary.summary_default_count": 50,
        "group_history_summary.max_summary_count": 350,
        "group_history_summary.fetch_batch_size": 50,
        "group_history_summary.history_min_coverage_ratio": 0.7,
        "group_history_summary.summary_tool_scan_limit": 300,
      },
    );
    assert.equal(scanLtMax.valid, false);
    assert.ok(
      scanLtMax.fieldErrors["group_history_summary.summary_tool_scan_limit"],
    );

    // Increasing all three range fields must patch max -> default -> min so
    // intermediate states never violate min <= default <= max.
    let detail = makeSummaryDetail({
      revision: 20,
      values: {
        min_summary_count: 10,
        summary_default_count: 20,
        max_summary_count: 30,
        summary_tool_scan_limit: 200,
      },
    });
    const patchedOrder = [];
    const saveResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.summary-range.title"],
      fields: rangeFields,
      detailsByResourceId: { group_history_summary: detail },
      draftValues: {
        "group_history_summary.min_summary_count": 80,
        "group_history_summary.summary_default_count": 100,
        "group_history_summary.max_summary_count": 150,
      },
      patchField: async (input) => {
        patchedOrder.push(input.fieldName);
        detail = {
          ...detail,
          revision: input.revision + 1,
          values: { ...detail.values, [input.fieldName]: input.data.value },
        };
        assert.ok(
          detail.values.min_summary_count <=
            detail.values.summary_default_count &&
            detail.values.summary_default_count <=
              detail.values.max_summary_count,
          `intermediate state violated invariant after ${input.fieldName}`,
        );
        return detail;
      },
    });

    assert.equal(saveResult.ok, true);
    assert.deepEqual(patchedOrder, [
      "max_summary_count",
      "summary_default_count",
      "min_summary_count",
    ]);

    const scanOrder = constraintsMod.planResourcePatchOrder(
      "group_history_summary",
      ["max_summary_count", "summary_tool_scan_limit"],
      { max_summary_count: 100, summary_tool_scan_limit: 100 },
      { max_summary_count: 250, summary_tool_scan_limit: 300 },
    );
    assert.deepEqual(scanOrder, [
      "summary_tool_scan_limit",
      "max_summary_count",
    ]);
  });
});

describe("KBC-39 layout_params synthesis, unknown key preservation, and canvas bounds", () => {
  it("synthesizes 18 nested fields into layout_params while preserving unknown members", async () => {
    const layoutFields = catalogMod.getFieldsForCard("summary-layout");
    let detail = makeSummaryDetail({
      revision: 30,
      layout_params: {
        unknown_extra: { keep: true },
        legacy_font_name: "NotoSansSC",
      },
    });

    const patchCalls = [];
    const result = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.summary-layout.title"],
      fields: layoutFields,
      detailsByResourceId: { group_history_summary: detail },
      draftValues: {
        "group_history_summary.layout_params.char_enabled": false,
        "group_history_summary.layout_params.bg_color": "#112233",
        "group_history_summary.layout_params.title_x": 80,
        "group_history_summary.layout_params.char_scale": 0.65,
      },
      patchField: async (input) => {
        patchCalls.push(input);
        detail = {
          ...detail,
          revision: input.revision + 1,
          values: { ...detail.values, [input.fieldName]: input.data.value },
        };
        return detail;
      },
    });

    assert.equal(result.ok, true);
    assert.equal(result.overallStatus, "saved");
    assert.equal(patchCalls.length, 1);
    assert.equal(patchCalls[0].fieldName, "layout_params");
    assert.equal(patchCalls[0].revision, 30);
    assert.deepEqual(patchCalls[0].data.value, {
      ...makeValidLayoutParams({
        char_enabled: false,
        bg_color: "#112233",
        title_x: 80,
        char_scale: 0.65,
      }),
      unknown_extra: { keep: true },
      legacy_font_name: "NotoSansSC",
    });
  });

  it("refuses malformed non-object layout_params in both validateLayoutParamsObject and save", async () => {
    for (const malformed of [null, undefined, "not-an-object", 42, ["a"], new Date()]) {
      assert.notEqual(
        summaryMod.validateLayoutParamsObject(malformed),
        null,
        `should reject malformed value ${String(malformed)}`,
      );
    }

    assert.equal(
      summaryMod.validateLayoutParamsObject({
        ...makeValidLayoutParams(),
        unknown_extra: { keep: true },
      }),
      null,
    );

    const layoutFields = catalogMod.getFieldsForCard("summary-layout");
    const allNestedDraft = {};
    for (const [key, value] of Object.entries(makeValidLayoutParams())) {
      allNestedDraft[`group_history_summary.layout_params.${key}`] = value;
    }

    let patchCalls = 0;
    const saveResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.summary-layout.title"],
      fields: layoutFields,
      detailsByResourceId: {
        group_history_summary: makeSummaryDetail({
          values: { layout_params: "not-an-object" },
        }),
      },
      draftValues: allNestedDraft,
      patchField: async () => {
        patchCalls += 1;
        return makeSummaryDetail();
      },
    });

    assert.equal(patchCalls, 0);
    assert.equal(saveResult.ok, false);
    assert.equal(saveResult.overallStatus, "failed");
    assert.equal(
      saveResult.fieldOutcomes["group_history_summary.layout_params.char_enabled"]
        .status,
      "failed",
    );
  });

  it("rejects all canvas bounds violations via validateLayoutParamsObject and executeGenericCardSave", async () => {
    const layoutFields = catalogMod.getFieldsForCard("summary-layout");

    // Exact passing boundary cases for body_x + body_max_width <= canvas_width
    // and body_y + body_size <= canvas_height and |char_offset| < canvas
    assert.equal(
      summaryMod.validateLayoutParamsObject(
        makeValidLayoutParams({
          canvas_width: 1000,
          canvas_height: 600,
          title_x: 999,
          title_y: 599,
          body_x: 200,
          body_max_width: 800,
          body_y: 500,
          body_size: 100,
          char_x_offset: -999,
          char_y_offset: 599,
        }),
      ),
      null,
    );

    const badBoundPatches = [
      {
        label: "title_x >= canvas_width",
        patch: { canvas_width: 1200, title_x: 1200 },
        draftKey: "group_history_summary.layout_params.title_x",
      },
      {
        label: "title_y >= canvas_height",
        patch: { canvas_height: 800, title_y: 800 },
        draftKey: "group_history_summary.layout_params.title_y",
      },
      {
        label: "body_x + body_max_width > canvas_width",
        patch: { canvas_width: 1000, body_x: 300, body_max_width: 701 },
        draftKey: "group_history_summary.layout_params.body_max_width",
      },
      {
        label: "body_y + body_size > canvas_height",
        patch: { canvas_height: 600, body_y: 550, body_size: 51 },
        draftKey: "group_history_summary.layout_params.body_y",
      },
      {
        label: "abs(char_x_offset) >= canvas_width (negative)",
        patch: { canvas_width: 1000, char_x_offset: -1000 },
        draftKey: "group_history_summary.layout_params.char_x_offset",
      },
      {
        label: "abs(char_y_offset) >= canvas_height",
        patch: { canvas_height: 600, char_y_offset: 600 },
        draftKey: "group_history_summary.layout_params.char_y_offset",
      },
    ];

    for (const { label, patch, draftKey } of badBoundPatches) {
      assert.notEqual(
        summaryMod.validateLayoutParamsObject(makeValidLayoutParams(patch)),
        null,
        `validateLayoutParamsObject should reject ${label}`,
      );

      let patchCalls = 0;
      const draftValues = {};
      for (const [k, v] of Object.entries(patch)) {
        draftValues[`group_history_summary.layout_params.${k}`] = v;
      }

      const saveResult = await saveMod.executeGenericCardSave({
        cardTitle: copyMod.SETTINGS_TEXT_COPY["card.summary-layout.title"],
        fields: layoutFields,
        detailsByResourceId: { group_history_summary: makeSummaryDetail() },
        draftValues,
        patchField: async () => {
          patchCalls += 1;
          return makeSummaryDetail();
        },
      });

      assert.equal(patchCalls, 0, `${label} must not dispatch PATCH`);
      assert.equal(saveResult.ok, false, `${label} must fail`);
      assert.equal(saveResult.overallStatus, "validation_error");
      assert.ok(
        saveResult.fieldErrors[draftKey],
        `${label} should report error on ${draftKey}`,
      );
    }

    // Also verify post-synthesis constraint validation rejects invalid synthesized root
    const synthesizedError = constraintsMod.validateResourceFieldConstraint(
      "group_history_summary",
      "layout_params",
      makeValidLayoutParams({ canvas_width: 1000, title_x: 1000 }),
      {},
    );
    assert.notEqual(synthesizedError, null);
  });
});

describe("KBC-39 ColorFieldControl rendering and summary-layout group UI", () => {
  it("normalizes hex values and renders ColorFieldControl inputs inside summary-layout group", () => {
    assert.equal(colorMod.normalizeHexColorValue("#AABBCC"), "#aabbcc");
    assert.equal(colorMod.normalizeHexColorValue("invalid"), "#000000");

    const colorMarkup = renderToStaticMarkup(
      React.createElement(colorMod.ColorFieldControl, {
        id: "field-bg-color",
        label: "背景颜色",
        value: "#ABCDEF",
        onChange: () => {},
      }),
    );
    assert.match(colorMarkup, /type="color"/);
    assert.match(colorMarkup, /value="#abcdef"/);
    assert.match(colorMarkup, /aria-label="背景颜色"/);

    const card = catalogMod.SETTINGS_CARDS.find(
      (item) => item.id === "summary-layout",
    );
    const fields = catalogMod.getFieldsForCard("summary-layout");
    const detail = makeSummaryDetail({
      layout_params: {
        bg_color: "#ABCDEF",
        title_color: "#112233",
        body_color: "#445566",
      },
    });
    const state = genericCardMod.createInitialGenericCardState(fields, {
      group_history_summary: detail,
    });

    const cardMarkup = renderToStaticMarkup(
      React.createElement(genericCardMod.GenericSettingsCardView, {
        card,
        fields,
        detailsByResourceId: { group_history_summary: detail },
        state,
        onFieldChange: () => {},
        onSave: () => {},
      }),
    );

    assert.match(cardMarkup, /data-card-id="summary-layout"/);
    assert.match(
      cardMarkup,
      /data-field-key="group_history_summary\.layout_params"[^>]*data-field-kind="object"/,
    );
    assert.match(cardMarkup, /value="#abcdef"/);
    assert.match(cardMarkup, /value="#112233"/);
    assert.match(cardMarkup, /value="#445566"/);
  });
});

describe("KBC-39 409 revision conflict handling and readback reconciliation", () => {
  it("stops on 409 conflict during multi-field summary-runtime save and reconciles readback", async () => {
    const runtimeFields = catalogMod.getFieldsForCard("summary-runtime");
    const initialDetail = makeSummaryDetail({ revision: 12 });
    const calls = [];

    const draftValues = {
      "group_history_summary.summary_enabled": false,
      "group_history_summary.redis_db": 5,
      "group_history_summary.summary_lock_ttl_seconds": 300,
      "group_history_summary.summary_planning_round_limit": 3,
    };

    const result = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.summary-runtime.title"],
      fields: runtimeFields,
      detailsByResourceId: { group_history_summary: initialDetail },
      draftValues,
      patchField: async (input) => {
        calls.push(input);
        if (calls.length === 1) {
          return makeSummaryDetail({
            revision: 13,
            values: { summary_enabled: false },
          });
        }
        throw new ApiError(409, {
          detail: { code: "revision_conflict", message: "版本冲突" },
        });
      },
    });

    assert.equal(calls.length, 2);
    assert.equal(result.ok, false);
    assert.equal(result.overallStatus, "partial");
    assert.equal(
      result.fieldOutcomes["group_history_summary.summary_enabled"].status,
      "saved",
    );
    assert.equal(
      result.fieldOutcomes["group_history_summary.redis_db"].status,
      "failed",
    );
    assert.equal(
      result.fieldOutcomes["group_history_summary.redis_db"].message,
      copyMod.SETTINGS_TEXT_COPY["save.revision-conflict"],
    );
    assert.equal(
      result.fieldOutcomes["group_history_summary.summary_lock_ttl_seconds"]
        .status,
      "unsubmitted",
    );

    const initialState = genericCardMod.createInitialGenericCardState(
      runtimeFields,
      { group_history_summary: initialDetail },
    );
    const withDrafts = {
      ...initialState,
      draftValues: { ...initialState.draftValues, ...draftValues },
    };
    const afterSaveState = genericCardMod.applySaveResultToState(
      withDrafts,
      runtimeFields,
      draftValues,
      result,
      { group_history_summary: initialDetail },
    );

    assert.equal(
      afterSaveState.baselineValues["group_history_summary.summary_enabled"],
      false,
    );
    assert.equal(
      afterSaveState.draftValues["group_history_summary.redis_db"],
      5,
    );
    assert.equal(
      afterSaveState.draftValues["group_history_summary.summary_lock_ttl_seconds"],
      300,
    );

    // Server refetch readback updates clean fields without clobbering failed/unsubmitted drafts
    const refetchedDetail = makeSummaryDetail({
      revision: 14,
      values: {
        summary_enabled: false,
        redis_db: 9,
        summary_lock_ttl_seconds: 180,
        summary_planning_round_limit: 5,
      },
    });
    const reconciled = genericCardMod.reconcileGenericCardState(
      afterSaveState,
      runtimeFields,
      { group_history_summary: refetchedDetail },
    );

    assert.equal(
      reconciled.draftValues["group_history_summary.summary_planning_round_limit"],
      5,
    );
    assert.equal(
      reconciled.draftValues["group_history_summary.redis_db"],
      5,
    );
    assert.equal(
      reconciled.draftValues["group_history_summary.summary_lock_ttl_seconds"],
      300,
    );
  });

  it("handles 409 conflict on summary-layout without auto-retry and reconciles readback", async () => {
    const layoutFields = catalogMod.getFieldsForCard("summary-layout");
    const initialDetail = makeSummaryDetail({ revision: 15 });
    let calls = 0;

    const result = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.summary-layout.title"],
      fields: layoutFields,
      detailsByResourceId: { group_history_summary: initialDetail },
      draftValues: {
        "group_history_summary.layout_params.bg_color": "#223344",
      },
      patchField: async () => {
        calls += 1;
        throw new ApiError(409, {
          detail: { code: "revision_conflict", message: "版本冲突" },
        });
      },
    });

    assert.equal(calls, 1);
    assert.equal(result.ok, false);
    assert.equal(result.overallStatus, "failed");
    assert.equal(
      result.fieldOutcomes["group_history_summary.layout_params.bg_color"].status,
      "failed",
    );
    assert.equal(
      result.fieldOutcomes["group_history_summary.layout_params.bg_color"].message,
      copyMod.SETTINGS_TEXT_COPY["save.revision-conflict"],
    );
  });
});
