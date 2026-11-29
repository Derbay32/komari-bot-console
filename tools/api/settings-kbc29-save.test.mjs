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
        success: (msg) => { globalThis.__kbc29Toasts?.push(msg); },
        error: () => {},
      },
    }),
  };
  export const Button = ({ children, onClick, disabled, loading, danger: _danger, ...rest }) =>
    React.createElement("button", { type: "button", disabled: Boolean(disabled || loading), onClick, ...rest }, children);
  export const Modal = ({ open, title, children, footer }) =>
    open
      ? React.createElement(
          "div",
          { role: "dialog", "aria-label": String(title ?? "") },
          React.createElement("h2", null, title),
          React.createElement("div", null, children),
          React.createElement("div", null, ...(Array.isArray(footer) ? footer : [footer])),
        )
      : null;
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
const registryStubForCardUrl = toDataUrl(`
  const reg = new Map();
  export function registerSettingsCard(id, renderer) { reg.set(id, renderer); }
  export function getRegisteredSettingsCard(id) { return reg.get(id) ?? null; }
`);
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
    "@/components/config/card-registry": registryStubForCardUrl,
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
const botBasicsCardsUrl = loadTypeScriptModule(
  "src/components/config/cards/bot-basics-cards.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/components/config/card-registry": registryStubForCardUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
  },
);
const registerAllStubUrl = toDataUrl(`
  import { registerBotBasicsCards } from ${JSON.stringify(botBasicsCardsUrl)};
  export function registerAllImplementedCards(register) {
    registerBotBasicsCards(register);
  }
`);
const cardRegistryUrl = loadTypeScriptModule(
  "src/components/config/card-registry.tsx",
  {},
);
const categorySwitchModalUrl = loadTypeScriptModule(
  "src/components/config/category-switch-modal.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/settings/copy": copyUrl,
  },
);

const { ApiError } = await import(clientUrl);
const catalogMod = await import(catalogUrl);
const copyMod = await import(copyUrl);
const constraintsMod = await import(constraintsUrl);
const saveMod = await import(saveCoordinatorUrl);
const badgesMod = await import(fieldStatusBadgesUrl);
const genericCardMod = await import(genericCardUrl);
const modalMod = await import(categorySwitchModalUrl);
const registryMod = await import(cardRegistryUrl);
const botBasicsCardsMod = await import(botBasicsCardsUrl);
const React = await import(reactUrl);
const { renderToStaticMarkup } = await import(
  new URL("../../node_modules/react-dom/server.js", import.meta.url).href
);

function makeKomariContextDetail(overrides = {}) {
  return {
    resource_id: "komari_context",
    display_name: "Komari Context",
    config_source: "sqlite",
    fields: ["error_notify_enabled", "bot_nickname", "redis_db"],
    field_descriptions: {},
    field_metadata: {
      error_notify_enabled: { secret: false, apply_mode: "immediate", section_id: null },
      bot_nickname: { secret: false, apply_mode: "immediate", section_id: null },
      redis_db: { secret: false, apply_mode: "rebuild", section_id: null },
    },
    sections: [],
    revision: 5,
    updated_at: "2026-11-29T10:00:00Z",
    values: {
      error_notify_enabled: true,
      bot_nickname: "小鞠",
      redis_db: 3,
    },
    field_states: {
      error_notify_enabled: {
        secret: false,
        apply_mode: "immediate",
        configured_value: true,
        effective_value: true,
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      bot_nickname: {
        secret: false,
        apply_mode: "immediate",
        configured_value: "小鞠",
        effective_value: "小鞠",
        source: "sqlite",
        effective_source: "dynamic_config",
        restart_required: false,
      },
      redis_db: {
        secret: false,
        apply_mode: "rebuild",
        configured_value: 3,
        effective_value: 3,
        source: "sqlite",
        effective_source: "service_snapshot",
        restart_required: false,
      },
    },
    ...overrides,
  };
}

function makeUserDataDetail(overrides = {}) {
  return {
    resource_id: "user_data",
    display_name: "User Data",
    config_source: "sqlite",
    fields: ["initial_favorability", "max_favorability_delta_per_reply"],
    field_descriptions: {},
    field_metadata: {
      initial_favorability: { secret: false, apply_mode: "immediate", section_id: null },
      max_favorability_delta_per_reply: {
        secret: false,
        apply_mode: "immediate",
        section_id: null,
      },
    },
    sections: [],
    revision: 2,
    updated_at: "2026-11-29T10:00:00Z",
    values: {
      initial_favorability: 50,
      max_favorability_delta_per_reply: 5,
    },
    field_states: {},
    ...overrides,
  };
}

const originalFetch = globalThis.fetch;

beforeEach(() => {
  resetCapturedHooks();
  globalThis.__kbc29Toasts = [];
  configureQueryClient({
    setQueryData: () => {},
    invalidateQueries: () => Promise.resolve(),
  });
});

after(() => {
  globalThis.fetch = originalFetch;
});

describe("KBC-29 constraints and ordering", () => {
  it("validates komari_context and user_data constraints strictly", () => {
    const botFields = catalogMod.getFieldsForCard("bot-info");
    const validBot = constraintsMod.validateCardFields(botFields, {
      "komari_context.error_notify_enabled": false,
      "komari_context.bot_nickname": "新小鞠",
      "komari_context.redis_db": 15,
    });
    assert.equal(validBot.valid, true);
    assert.deepEqual(validBot.fieldErrors, {});

    const invalidBot = constraintsMod.validateCardFields(botFields, {
      "komari_context.error_notify_enabled": "yes",
      "komari_context.bot_nickname": 123,
      "komari_context.redis_db": 16,
    });
    assert.equal(invalidBot.valid, false);
    assert.ok(invalidBot.fieldErrors["komari_context.error_notify_enabled"]);
    assert.ok(invalidBot.fieldErrors["komari_context.bot_nickname"]);
    assert.ok(invalidBot.fieldErrors["komari_context.redis_db"]);

    const floatRedis = constraintsMod.validateCardFields(botFields, {
      "komari_context.error_notify_enabled": true,
      "komari_context.bot_nickname": "小鞠",
      "komari_context.redis_db": 3.5,
    });
    assert.equal(floatRedis.valid, false);
    assert.ok(floatRedis.fieldErrors["komari_context.redis_db"]);

    const favFields = catalogMod.getFieldsForCard("favorability");
    assert.equal(
      constraintsMod.validateCardFields(favFields, {
        "user_data.initial_favorability": 0,
        "user_data.max_favorability_delta_per_reply": 1,
      }).valid,
      true,
    );
    assert.equal(
      constraintsMod.validateCardFields(favFields, {
        "user_data.initial_favorability": 400,
        "user_data.max_favorability_delta_per_reply": 20,
      }).valid,
      true,
    );
    const invalidFav = constraintsMod.validateCardFields(favFields, {
      "user_data.initial_favorability": 401,
      "user_data.max_favorability_delta_per_reply": 0,
    });
    assert.equal(invalidFav.valid, false);
    assert.ok(invalidFav.fieldErrors["user_data.initial_favorability"]);
    assert.ok(invalidFav.fieldErrors["user_data.max_favorability_delta_per_reply"]);
  });

  it("plans patch order respecting cross-field invariant predicates", () => {
    constraintsMod.registerResourceConstraints("test_range_resource", {
      fields: {
        min_val: { kind: "integer", min: 0, max: 100 },
        max_val: { kind: "integer", min: 0, max: 100 },
      },
      crossFieldInvariants: [
        {
          id: "min-le-max",
          fields: ["min_val", "max_val"],
          targetField: "min_val",
          message: "最小值不能大于最大值",
          predicate: (vals) => Number(vals.min_val) <= Number(vals.max_val),
        },
      ],
    });

    // Raising [10, 20] -> [30, 50]: must patch max_val first so intermediate [10, 50] holds
    const raisingOrder = constraintsMod.planResourcePatchOrder(
      "test_range_resource",
      ["min_val", "max_val"],
      { min_val: 10, max_val: 20 },
      { min_val: 30, max_val: 50 },
    );
    assert.deepEqual(raisingOrder, ["max_val", "min_val"]);

    // Lowering [30, 50] -> [10, 20]: must patch min_val first so intermediate [10, 50] holds
    const loweringOrder = constraintsMod.planResourcePatchOrder(
      "test_range_resource",
      ["max_val", "min_val"],
      { min_val: 30, max_val: 50 },
      { min_val: 10, max_val: 20 },
    );
    assert.deepEqual(loweringOrder, ["min_val", "max_val"]);
  });
});

describe("KBC-29 save coordinator", () => {
  it("excludes unknown catalog fields, diffs only modified fields, chains revisions, and strips values from audit reason", async () => {
    const botFields = catalogMod.getFieldsForCard("bot-info");
    const bogusField = {
      key: "komari_context.unknown_field",
      cardId: "bot-info",
      categoryId: "C01",
      kind: "text",
      source: "generic",
      wide: false,
      resourceId: "komari_context",
      fieldName: "unknown_field",
      nestedPath: null,
      placeholderKey: null,
    };

    const calls = [];
    let currentDetail = makeKomariContextDetail({ revision: 5 });

    const result = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.bot-info.title"],
      fields: [...botFields, bogusField],
      detailsByResourceId: { komari_context: currentDetail },
      draftValues: {
        "komari_context.error_notify_enabled": false,
        "komari_context.bot_nickname": "SENTINEL_SECRET_NAME_999",
        "komari_context.redis_db": 3, // unchanged!
        "komari_context.unknown_field": "should-never-send",
      },
      patchField: async (input) => {
        calls.push(input);
        const nextRev = input.revision + 1;
        currentDetail = {
          ...currentDetail,
          revision: nextRev,
          values: { ...currentDetail.values, [input.fieldName]: input.data.value },
        };
        return currentDetail;
      },
    });

    assert.equal(result.overallStatus, "saved");
    assert.equal(result.ok, true);
    assert.equal(result.toastMessage, copyMod.SETTINGS_TEXT_COPY.G18);
    assert.equal(result.bannerTitle, copyMod.SETTINGS_TEXT_COPY.G17);
    assert.equal(calls.length, 2);

    // Unchanged redis_db and unknown_field must never be sent
    assert.deepEqual(
      calls.map((c) => c.fieldName),
      ["error_notify_enabled", "bot_nickname"],
    );
    // Revision chaining: first call uses 5, second uses 6
    assert.equal(calls[0].revision, 5);
    assert.equal(calls[1].revision, 6);
    // Audit reasons contain card title + field label ONLY, never config values
    assert.match(calls[0].auditReason, /机器人信息/);
    assert.match(calls[0].auditReason, /错误通知/);
    assert.match(calls[1].auditReason, /机器人昵称/);
    assert.doesNotMatch(calls[1].auditReason, /SENTINEL_SECRET_NAME_999/);
    assert.doesNotMatch(calls[0].auditReason, /false/);
  });

  it("refuses write when detail revision is missing or invalid", async () => {
    const botFields = catalogMod.getFieldsForCard("bot-info");
    let patchCalls = 0;

    const result = await saveMod.executeGenericCardSave({
      cardTitle: "机器人信息",
      fields: botFields,
      detailsByResourceId: {
        komari_context: makeKomariContextDetail({ revision: 0 }),
      },
      draftValues: {
        "komari_context.error_notify_enabled": true,
        "komari_context.bot_nickname": "新名字",
        "komari_context.redis_db": 3,
      },
      patchField: async () => {
        patchCalls += 1;
        return makeKomariContextDetail();
      },
    });

    assert.equal(patchCalls, 0);
    assert.equal(result.ok, false);
    assert.equal(result.overallStatus, "failed");
    assert.equal(result.fieldOutcomes["komari_context.bot_nickname"].status, "failed");
  });

  it("synthesizes nestedPath edits on plain objects and fails cleanly on non-object base", async () => {
    const nestedFields = [
      catalogMod.SETTINGS_FIELD_SPECS.find(
        (f) => f.key === "group_history_summary.layout_params.char_enabled",
      ),
    ];

    const calls = [];
    const okResult = await saveMod.executeGenericCardSave({
      cardTitle: "图片布局",
      fields: nestedFields,
      detailsByResourceId: {
        group_history_summary: {
          resource_id: "group_history_summary",
          display_name: "Summary",
          config_source: "sqlite",
          fields: ["layout_params"],
          field_descriptions: {},
          field_metadata: {},
          sections: [],
          revision: 9,
          updated_at: "2026-11-29T10:00:00Z",
          values: {
            layout_params: {
              char_enabled: false,
              bg_color: "#ffffff",
              unknown_extra: { keep: true },
            },
          },
          field_states: {},
        },
      },
      draftValues: {
        "group_history_summary.layout_params.char_enabled": true,
      },
      patchField: async (input) => {
        calls.push(input);
        return makeKomariContextDetail({ revision: 10 });
      },
    });

    assert.equal(okResult.ok, true);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].data.value, {
      char_enabled: true,
      bg_color: "#ffffff",
      unknown_extra: { keep: true },
    });

    // Non-plain object base stops cleanly without patching or deleting members
    let badCalls = 0;
    const badResult = await saveMod.executeGenericCardSave({
      cardTitle: "图片布局",
      fields: nestedFields,
      detailsByResourceId: {
        group_history_summary: {
          resource_id: "group_history_summary",
          display_name: "Summary",
          config_source: "sqlite",
          fields: ["layout_params"],
          field_descriptions: {},
          field_metadata: {},
          sections: [],
          revision: 9,
          updated_at: "2026-11-29T10:00:00Z",
          values: {
            layout_params: "not-an-object",
          },
          field_states: {},
        },
      },
      draftValues: {
        "group_history_summary.layout_params.char_enabled": true,
      },
      patchField: async () => {
        badCalls += 1;
        return makeKomariContextDetail();
      },
    });

    assert.equal(badCalls, 0);
    assert.equal(badResult.ok, false);
    assert.equal(
      badResult.fieldOutcomes["group_history_summary.layout_params.char_enabled"].status,
      "failed",
    );
  });

  it("handles 2-client 409 revision conflict by stopping resource, marking remaining unsubmitted, and never retrying", async () => {
    const botFields = catalogMod.getFieldsForCard("bot-info");
    const calls = [];

    const result = await saveMod.executeGenericCardSave({
      cardTitle: "机器人信息",
      fields: botFields,
      detailsByResourceId: {
        komari_context: makeKomariContextDetail({ revision: 5 }),
      },
      draftValues: {
        "komari_context.error_notify_enabled": false,
        "komari_context.bot_nickname": "客户端A昵称",
        "komari_context.redis_db": 8,
      },
      patchField: async (input) => {
        calls.push(input);
        throw new ApiError(409, { detail: { code: "revision_conflict", message: "冲突" } });
      },
    });

    // Must stop on first 409 and never auto-retry
    assert.equal(calls.length, 1);
    assert.equal(result.ok, false);
    assert.equal(result.overallStatus, "failed");
    assert.equal(result.fieldOutcomes["komari_context.error_notify_enabled"].status, "failed");
    assert.equal(
      result.fieldOutcomes["komari_context.error_notify_enabled"].message,
      copyMod.SETTINGS_TEXT_COPY["save.revision-conflict"],
    );
    assert.equal(result.fieldOutcomes["komari_context.bot_nickname"].status, "unsubmitted");
    assert.equal(
      result.fieldOutcomes["komari_context.bot_nickname"].message,
      copyMod.SETTINGS_TEXT_COPY["save.field-unsubmitted"],
    );
    assert.equal(result.fieldOutcomes["komari_context.redis_db"].status, "unsubmitted");
  });

  it("handles partial success when first field succeeds and second hits 422, and continues independent fields after explicit failure", async () => {
    const botFields = catalogMod.getFieldsForCard("bot-info");
    const calls = [];

    const result = await saveMod.executeGenericCardSave({
      cardTitle: "机器人信息",
      fields: botFields,
      detailsByResourceId: {
        komari_context: makeKomariContextDetail({ revision: 5 }),
      },
      draftValues: {
        "komari_context.error_notify_enabled": false,
        "komari_context.bot_nickname": "非法昵称",
        "komari_context.redis_db": 7,
      },
      patchField: async (input) => {
        calls.push(input);
        if (input.fieldName === "error_notify_enabled") {
          return makeKomariContextDetail({
            revision: 6,
            values: { error_notify_enabled: false, bot_nickname: "小鞠", redis_db: 3 },
          });
        }
        if (input.fieldName === "bot_nickname") {
          throw new ApiError(422, { detail: "昵称格式不受支持" }, "昵称格式不受支持");
        }
        // Independent field redis_db MUST continue and use currentRevision 6!
        return makeKomariContextDetail({
          revision: 7,
          values: { error_notify_enabled: false, bot_nickname: "小鞠", redis_db: 7 },
        });
      },
    });

    assert.equal(calls.length, 3);
    assert.equal(calls[0].revision, 5);
    assert.equal(calls[1].revision, 6);
    assert.equal(calls[2].revision, 6);

    assert.equal(result.ok, false);
    assert.equal(result.overallStatus, "partial");
    assert.equal(result.bannerTitle, copyMod.SETTINGS_TEXT_COPY["save.partial"]);
    assert.equal(result.fieldOutcomes["komari_context.error_notify_enabled"].status, "saved");
    assert.equal(result.fieldOutcomes["komari_context.bot_nickname"].status, "failed");
    assert.equal(result.fieldOutcomes["komari_context.bot_nickname"].message, "昵称格式不受支持");
    assert.equal(result.fieldOutcomes["komari_context.redis_db"].status, "saved");
  });

  it("stops remaining fields as 尚未提交 on unknown outcome (504 / network error)", async () => {
    const botFields = catalogMod.getFieldsForCard("bot-info");
    const calls = [];

    const result = await saveMod.executeGenericCardSave({
      cardTitle: "机器人信息",
      fields: botFields,
      detailsByResourceId: {
        komari_context: makeKomariContextDetail({ revision: 5 }),
      },
      draftValues: {
        "komari_context.error_notify_enabled": false,
        "komari_context.bot_nickname": "新小鞠",
        "komari_context.redis_db": 8,
      },
      patchField: async (input) => {
        calls.push(input);
        if (input.fieldName === "error_notify_enabled") {
          return makeKomariContextDetail({ revision: 6 });
        }
        throw new ApiError(504, { detail: "Gateway Timeout" });
      },
    });

    assert.equal(calls.length, 2);
    assert.equal(result.ok, false);
    assert.equal(result.overallStatus, "unknown");
    assert.equal(result.bannerTitle, copyMod.SETTINGS_TEXT_COPY["save.unknown"]);
    assert.equal(result.bannerMessage, copyMod.SETTINGS_TEXT_COPY["save.unknown-message"]);
    assert.equal(result.fieldOutcomes["komari_context.error_notify_enabled"].status, "saved");
    assert.equal(result.fieldOutcomes["komari_context.bot_nickname"].status, "unknown");
    assert.equal(result.fieldOutcomes["komari_context.redis_db"].status, "unsubmitted");
    assert.equal(
      result.fieldOutcomes["komari_context.redis_db"].message,
      copyMod.SETTINGS_TEXT_COPY["save.field-unsubmitted"],
    );

    // Network error (TypeError) also classifies as unknown outcome and stops immediately
    let netCalls = 0;
    const netResult = await saveMod.executeGenericCardSave({
      cardTitle: "机器人信息",
      fields: botFields,
      detailsByResourceId: {
        komari_context: makeKomariContextDetail({ revision: 5 }),
      },
      draftValues: {
        "komari_context.error_notify_enabled": false,
        "komari_context.bot_nickname": "新小鞠",
        "komari_context.redis_db": 8,
      },
      patchField: async () => {
        netCalls += 1;
        throw new TypeError("Failed to fetch");
      },
    });

    assert.equal(netCalls, 1);
    assert.equal(netResult.overallStatus, "unknown");
    assert.equal(netResult.fieldOutcomes["komari_context.bot_nickname"].status, "unsubmitted");
    assert.equal(netResult.fieldOutcomes["komari_context.redis_db"].status, "unsubmitted");
  });

  it("stops remaining fields as 尚未提交 on 401 session expiry", async () => {
    const botFields = catalogMod.getFieldsForCard("bot-info");
    const calls = [];

    const result = await saveMod.executeGenericCardSave({
      cardTitle: "机器人信息",
      fields: botFields,
      detailsByResourceId: {
        komari_context: makeKomariContextDetail({ revision: 5 }),
      },
      draftValues: {
        "komari_context.error_notify_enabled": false,
        "komari_context.bot_nickname": "新小鞠",
        "komari_context.redis_db": 8,
      },
      patchField: async (input) => {
        calls.push(input);
        throw new ApiError(401, { code: "CONSOLE_UNAUTHENTICATED" });
      },
    });

    assert.equal(calls.length, 1);
    assert.equal(result.ok, false);
    assert.equal(result.overallStatus, "session_expired");
    assert.equal(result.bannerTitle, copyMod.SETTINGS_TEXT_COPY["save.session-expired"]);
    assert.equal(result.fieldOutcomes["komari_context.bot_nickname"].status, "unsubmitted");
    assert.equal(result.fieldOutcomes["komari_context.redis_db"].status, "unsubmitted");
  });

  it("saves user_data favorability fields with revision chaining", async () => {
    const favFields = catalogMod.getFieldsForCard("favorability");
    const calls = [];
    let currentDetail = makeUserDataDetail({ revision: 2 });

    const result = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.favorability.title"],
      fields: favFields,
      detailsByResourceId: { user_data: currentDetail },
      draftValues: {
        "user_data.initial_favorability": 100,
        "user_data.max_favorability_delta_per_reply": 15,
      },
      patchField: async (input) => {
        calls.push(input);
        currentDetail = makeUserDataDetail({
          revision: input.revision + 1,
          values: { ...currentDetail.values, [input.fieldName]: input.data.value },
        });
        return currentDetail;
      },
    });

    assert.equal(result.ok, true);
    assert.equal(result.overallStatus, "saved");
    assert.deepEqual(
      calls.map((c) => [c.fieldName, c.revision]),
      [
        ["initial_favorability", 2],
        ["max_favorability_delta_per_reply", 3],
      ],
    );
  });
});

describe("KBC-29 field status badges", () => {
  it("shows 生效状态未知 when effective_value is null or missing and never treats rebuild/restart as applied", () => {
    const missingStateDetail = makeKomariContextDetail({
      field_states: {},
    });
    const redisField = catalogMod
      .getFieldsForCard("bot-info")
      .find((f) => f.fieldName === "redis_db");

    const unknownHtml = renderToStaticMarkup(
      React.createElement(badgesMod.FieldStatusBadges, {
        field: redisField,
        detail: missingStateDetail,
      }),
    );
    assert.match(unknownHtml, /生效状态未知/);
    assert.match(unknownHtml, /重建后生效/);
    assert.doesNotMatch(unknownHtml, /当前生效值/);

    const nullEffectiveDetail = makeKomariContextDetail({
      field_states: {
        redis_db: {
          secret: false,
          apply_mode: "rebuild",
          configured_value: 7,
          effective_value: null,
          source: "sqlite",
          effective_source: "service_snapshot",
          restart_required: true,
        },
      },
    });
    const nullEffectiveHtml = renderToStaticMarkup(
      React.createElement(badgesMod.FieldStatusBadges, {
        field: redisField,
        detail: nullEffectiveDetail,
      }),
    );
    assert.match(nullEffectiveHtml, /生效状态未知/);

    const pendingRebuildDetail = makeKomariContextDetail({
      field_states: {
        redis_db: {
          secret: false,
          apply_mode: "rebuild",
          configured_value: 7,
          effective_value: 3,
          source: "sqlite",
          effective_source: "service_snapshot",
          restart_required: true,
        },
      },
    });
    const pendingHtml = renderToStaticMarkup(
      React.createElement(badgesMod.FieldStatusBadges, {
        field: redisField,
        detail: pendingRebuildDetail,
      }),
    );
    assert.match(pendingHtml, /尚未生效/);
    assert.match(pendingHtml, /已保存值/);
    assert.match(pendingHtml, /当前生效值/);
    assert.match(pendingHtml, /重建后生效/);

    const nicknameField = catalogMod
      .getFieldsForCard("bot-info")
      .find((f) => f.fieldName === "bot_nickname");
    const immediateHtml = renderToStaticMarkup(
      React.createElement(badgesMod.FieldStatusBadges, {
        field: nicknameField,
        detail: makeKomariContextDetail(),
      }),
    );
    assert.match(immediateHtml, /即时生效/);
    assert.match(immediateHtml, /已保存值：小鞠/);
    assert.match(immediateHtml, /当前生效值：小鞠/);

    const restartHtml = renderToStaticMarkup(
      React.createElement(badgesMod.FieldStatusBadges, {
        field: redisField,
        detail: makeKomariContextDetail({
          field_states: {
            redis_db: {
              secret: false,
              apply_mode: "restart",
              configured_value: 9,
              effective_value: 3,
              source: "sqlite",
              effective_source: "process_startup_snapshot",
              restart_required: true,
            },
          },
        }),
      }),
    );
    assert.match(restartHtml, /重启后生效/);
    assert.match(restartHtml, /尚未生效/);
  });
});

describe("KBC-29 generic settings card draft isolation & rendering", () => {
  it("preserves dirty and failed/unsubmitted drafts across query refetches while syncing clean fields", () => {
    const botFields = catalogMod.getFieldsForCard("bot-info");
    const initialDetail = makeKomariContextDetail({
      revision: 5,
      values: {
        error_notify_enabled: true,
        bot_nickname: "小鞠",
        redis_db: 3,
      },
    });

    let state = genericCardMod.createInitialGenericCardState(botFields, {
      komari_context: initialDetail,
    });

    // User edits bot_nickname (dirty) and leaves error_notify_enabled clean
    state = genericCardMod.setFieldDraftValue(
      state,
      "komari_context.bot_nickname",
      "用户正在编辑的昵称",
    );
    // Simulate redis_db having failed outcome even if baseline matches
    state = {
      ...state,
      fieldOutcomes: {
        "komari_context.redis_db": {
          status: "failed",
          message: "保存失败",
        },
      },
      draftValues: {
        ...state.draftValues,
        "komari_context.redis_db": 9,
      },
    };

    // Background query refetch brings updated server values for all 3 fields
    const refetchedDetail = makeKomariContextDetail({
      revision: 6,
      values: {
        error_notify_enabled: false,
        bot_nickname: "远端新昵称",
        redis_db: 1,
      },
    });

    state = genericCardMod.reconcileGenericCardState(state, botFields, {
      komari_context: refetchedDetail,
    });

    // Clean field synced to new server baseline
    assert.equal(state.draftValues["komari_context.error_notify_enabled"], false);
    assert.equal(state.baselineValues["komari_context.error_notify_enabled"], false);
    // Dirty field preserved!
    assert.equal(state.draftValues["komari_context.bot_nickname"], "用户正在编辑的昵称");
    assert.equal(state.baselineValues["komari_context.bot_nickname"], "远端新昵称");
    // Failed field preserved!
    assert.equal(state.draftValues["komari_context.redis_db"], 9);
  });

  it("renders dirty badge G04, save button, and field-failed vs field-unsubmitted badges", () => {
    const card = catalogMod.SETTINGS_CARDS.find((c) => c.id === "bot-info");
    const html = renderToStaticMarkup(
      React.createElement(genericCardMod.GenericSettingsCardView, {
        card,
        fields: catalogMod.getFieldsForCard("bot-info"),
        detailsByResourceId: { komari_context: makeKomariContextDetail() },
        state: {
          draftValues: {
            "komari_context.error_notify_enabled": false,
            "komari_context.bot_nickname": "新小鞠",
            "komari_context.redis_db": 8,
          },
          baselineValues: {
            "komari_context.error_notify_enabled": true,
            "komari_context.bot_nickname": "小鞠",
            "komari_context.redis_db": 3,
          },
          fieldOutcomes: {
            "komari_context.error_notify_enabled": { status: "saved" },
            "komari_context.bot_nickname": {
              status: "failed",
              message: "配置校验错误",
            },
            "komari_context.redis_db": {
              status: "unsubmitted",
              message: copyMod.SETTINGS_TEXT_COPY["save.field-unsubmitted"],
            },
          },
          validationErrors: {},
          saveBanner: {
            status: "partial",
            title: copyMod.SETTINGS_TEXT_COPY["save.partial"],
            message: copyMod.SETTINGS_TEXT_COPY["save.partial-message"],
          },
          isSaving: false,
        },
        onFieldChange: () => {},
        onSave: () => {},
      }),
    );

    assert.match(html, /未保存/);
    assert.match(html, /保存/);
    assert.match(html, /部分保存成功/);
    assert.match(html, /保存失败/);
    assert.match(html, /尚未提交/);

    const savingHtml = renderToStaticMarkup(
      React.createElement(genericCardMod.GenericSettingsCardView, {
        card,
        fields: catalogMod.getFieldsForCard("bot-info"),
        detailsByResourceId: { komari_context: makeKomariContextDetail() },
        state: {
          draftValues: {
            "komari_context.error_notify_enabled": true,
            "komari_context.bot_nickname": "新小鞠",
            "komari_context.redis_db": 99,
          },
          baselineValues: {
            "komari_context.error_notify_enabled": true,
            "komari_context.bot_nickname": "小鞠",
            "komari_context.redis_db": 3,
          },
          fieldOutcomes: {},
          validationErrors: {
            "komari_context.redis_db": "请输入 0 至 15 之间的整数",
          },
          saveBanner: null,
          isSaving: true,
        },
        onFieldChange: () => {},
        onSave: () => {},
      }),
    );
    assert.match(savingHtml, /正在保存…/);
    assert.match(savingHtml, /请输入 0 至 15 之间的整数/);
  });
});

describe("KBC-29 category switch modal & card registration", () => {
  it("registers bot-info and favorability via ensureAllCardsRegistered()", () => {
    registryMod.setCardRegistryInitializer(botBasicsCardsMod.registerBotBasicsCards);
    registryMod.ensureAllCardsRegistered();
    assert.equal(typeof registryMod.getRegisteredSettingsCard("bot-info"), "function");
    assert.equal(typeof registryMod.getRegisteredSettingsCard("favorability"), "function");
  });

  it("renders CategorySwitchModal with G12..G16 copy", () => {
    const html = renderToStaticMarkup(
      React.createElement(modalMod.CategorySwitchModal, {
        open: true,
        isSaving: false,
        onCancel: () => {},
        onDiscardAndSwitch: () => {},
        onSaveAndSwitch: async () => {},
      }),
    );

    assert.match(html, /切换设置大类/);
    assert.match(html, /当前有未保存的修改。/);
    assert.match(html, /取消/);
    assert.match(html, /放弃修改并切换/);
    assert.match(html, /保存并切换/);
  });

  it("handles category switch cancel, discard, save-success, and save-failure transitions", async () => {
    const configPageUrl = loadTypeScriptModule(
      "src/components/config/config-page.tsx",
      {
        react: reactUrl,
        "react/jsx-runtime": jsxRuntimeUrl,
        "@/lib/async": asyncUrl,
        "@/lib/hooks/use-config": toDataUrl(`
          export function useConfigResources() {
            return { isPending: false, isError: false, data: { items: [], total: 0 }, refetch: () => Promise.resolve() };
          }
          export function useConfigDetail() {
            return { isPending: false, isError: false, data: undefined, refetch: () => Promise.resolve() };
          }
        `),
        "@/lib/settings/catalog": catalogUrl,
        "@/lib/settings/copy": copyUrl,
        "@/components/config/card-registry": cardRegistryUrl,
        "@/components/config/category-switch-modal": categorySwitchModalUrl,
        "@/components/config/cards/bot-basics-read-cards": readCardsUrl,
        "@/components/config/cards/register-all": registerAllStubUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const configPageMod = await import(configPageUrl);

    let discarded = false;
    let saveOutcome = false;
    const dirtyController = {
      cardId: "bot-info",
      isDirty: true,
      save: async () => saveOutcome,
      discard: () => {
        discarded = true;
      },
    };

    // Request switch while dirty -> opens modal instead of switching
    const req = configPageMod.evaluateCategorySwitchRequest(
      "C01",
      "C02",
      [dirtyController],
    );
    assert.equal(req.shouldPrompt, true);
    assert.equal(req.nextCategoryId, "C01");
    assert.equal(req.pendingCategoryId, "C02");

    // Save & switch when save returns false -> stays on C01
    saveOutcome = false;
    const failedSwitch = await configPageMod.executeCategorySwitchSave(
      "C01",
      "C02",
      [dirtyController],
    );
    assert.equal(failedSwitch.switched, false);
    assert.equal(failedSwitch.nextCategoryId, "C01");

    // Save & switch when save returns true -> switches to C02
    saveOutcome = true;
    const okSwitch = await configPageMod.executeCategorySwitchSave(
      "C01",
      "C02",
      [dirtyController],
    );
    assert.equal(okSwitch.switched, true);
    assert.equal(okSwitch.nextCategoryId, "C02");

    // Discard & switch -> calls discard() and switches to C02
    const discardSwitch = configPageMod.executeCategorySwitchDiscard(
      "C02",
      [dirtyController],
    );
    assert.equal(discarded, true);
    assert.equal(discardSwitch.nextCategoryId, "C02");
  });
});
