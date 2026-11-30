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
const registryStubUrl = toDataUrl(`
  export function registerSettingsCard() {}
  export function getRegisteredSettingsCard() { return null; }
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
    "@/components/config/card-registry": registryStubUrl,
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

const React = await import(reactUrl);
const { renderToStaticMarkup } = await import(
  new URL("../../node_modules/react-dom/server.js", import.meta.url).href
);
const { ApiError } = await import(clientUrl);
const catalogMod = await import(catalogUrl);
const copyMod = await import(copyUrl);
const constraintsMod = await import(constraintsUrl);
const saveMod = await import(saveCoordinatorUrl);
const genericCardMod = await import(genericCardUrl);

function loadRewriteRulesControlModule() {
  const url = loadTypeScriptModule(
    "src/components/config/controls/rewrite-rules-control.tsx",
    {
      react: reactUrl,
      "react/jsx-runtime": jsxRuntimeUrl,
      "@/lib/settings/copy": copyUrl,
      "@/components/config/settings.module.css": cssStubUrl,
    },
  );
  return import(url);
}

function loadKnowledgeAndHelpSectionModule() {
  const url = loadTypeScriptModule(
    "src/lib/settings/sections/knowledge-and-help.ts",
    {
      react: reactUrl,
      "@/components/config/card-registry": registryStubUrl,
      "@/components/config/generic-settings-card": genericCardUrl,
      "@/lib/settings/constraints": constraintsUrl,
      "@/lib/settings/save-coordinator": saveCoordinatorUrl,
    },
  );
  return import(url);
}

function makeResourceDetail(resourceId, values, revision = 4) {
  const fieldMetadata = {};
  const fieldStates = {};
  for (const [key, val] of Object.entries(values)) {
    fieldMetadata[key] = { secret: false, apply_mode: "immediate", section_id: null };
    fieldStates[key] = {
      secret: false,
      apply_mode: "immediate",
      configured_value: val,
      effective_value: val,
      source: "sqlite",
      effective_source: "dynamic_config",
      restart_required: false,
    };
  }
  return {
    resource_id: resourceId,
    display_name: resourceId,
    config_source: "sqlite",
    fields: Object.keys(values),
    field_descriptions: {},
    field_metadata: fieldMetadata,
    sections: [],
    revision,
    updated_at: "2026-11-29T12:00:00Z",
    values,
    field_states: fieldStates,
  };
}

function collectReactNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") {
    return out;
  }
  if (Array.isArray(node)) {
    for (const child of node) {
      collectReactNodes(child, predicate, out);
    }
    return out;
  }
  if (predicate(node)) {
    out.push(node);
  }
  if (node.props && node.props.children !== undefined) {
    collectReactNodes(node.props.children, predicate, out);
  }
  return out;
}

beforeEach(() => {
  resetCapturedHooks();
  configureQueryClient({
    setQueryData: () => {},
    invalidateQueries: () => Promise.resolve(),
  });
});

describe("KBC-38 RewriteRulesControl", () => {
  it("renders G06, G08, G10, G11, placeholders, arrow, and row errors accurately", async () => {
    const mod = await loadRewriteRulesControlModule();
    const {
      RewriteRulesControl,
      toRewriteRuleItems,
    } = mod;

    const items = toRewriteRuleItems({
      "ai": "人工智能",
      "help": "帮助",
    });
    assert.equal(items.length, 2);

    const html = renderToStaticMarkup(
      React.createElement(RewriteRulesControl, {
        fieldLabel: "替换规则",
        items,
        onChange: () => {},
        ariaLabelledBy: "rules-label",
        ariaDescribedBy: "rules-help",
        rowErrors: {
          [items[1].id]: "查询词不能为空",
        },
      }),
    );

    assert.match(html, /role="group"/);
    assert.match(html, /aria-labelledby="rules-label"/);
    assert.match(html, /aria-describedby="rules-help"/);
    assert.match(html, /＋ 添加规则/);
    assert.match(html, /aria-label="替换规则第1行查询词"/);
    assert.match(html, /aria-label="替换规则第1行替换词"/);
    assert.match(html, /aria-label="移除第1行"/);
    assert.match(html, /aria-label="替换规则第2行查询词"/);
    assert.match(html, /aria-label="替换规则第2行替换词"/);
    assert.match(html, /aria-label="移除第2行"/);
    assert.match(html, /placeholder="查询词"/);
    assert.match(html, /placeholder="替换词"/);
    assert.match(html, /class="rewriteArrow"[^>]*>→</);
    assert.match(html, /value="ai"/);
    assert.match(html, /value="人工智能"/);
    assert.match(html, /value="help"/);
    assert.match(html, /value="帮助"/);
    assert.match(html, /aria-invalid="true"/);
    assert.match(html, /role="alert">查询词不能为空</);
  });

  it("maintains monotonic unique row.id as React keys across add and remove without cross-wiring", async () => {
    const mod = await loadRewriteRulesControlModule();
    const {
      RewriteRulesControl,
      toRewriteRuleItems,
      appendRewriteRuleItem,
      removeRewriteRuleItem,
      updateRewriteRuleItem,
    } = mod;

    const initial = toRewriteRuleItems({
      "词一": "替一",
      "词二": "替二",
      "词三": "替三",
    });
    const [id1, id2, id3] = initial.map((r) => r.id);
    assert.equal(new Set([id1, id2, id3]).size, 3);

    // Remove the middle row; remaining rows keep original IDs
    const afterRemove = removeRewriteRuleItem(initial, id2);
    assert.deepEqual(
      afterRemove.map((r) => r.id),
      [id1, id3],
    );

    // Append a new row; receives a strictly new monotonic ID never reusing id2
    const afterAppend = appendRewriteRuleItem(afterRemove, "词四", "替四");
    assert.equal(afterAppend.length, 3);
    const id4 = afterAppend[2].id;
    assert.equal(new Set([id1, id2, id3, id4]).size, 4);

    // Update row 3 replacement; row 1 stays intact and key remains id3
    const afterUpdate = updateRewriteRuleItem(afterAppend, id3, {
      replacement: "新替三",
    });
    assert.equal(afterUpdate[0].replacement, "替一");
    assert.equal(afterUpdate[1].id, id3);
    assert.equal(afterUpdate[1].replacement, "新替三");

    // Verify React element keys on rendered tree match row.id
    const tree = RewriteRulesControl({
      fieldLabel: "查询替换规则",
      items: afterUpdate,
      onChange: () => {},
    });
    const listRowsContainer = collectReactNodes(
      tree,
      (el) => el.props?.className === "listRows",
    )[0];
    assert.ok(listRowsContainer);
    const rowChildren = Array.isArray(listRowsContainer.props.children)
      ? listRowsContainer.props.children
      : [listRowsContainer.props.children];
    assert.deepEqual(
      rowChildren.map((child) => child.key),
      [id1, id3, id4],
    );

    // Verify interactive callbacks pass updated items with stable IDs
    let latestItems = afterUpdate;
    const interactiveTree = RewriteRulesControl({
      fieldLabel: "查询替换规则",
      items: latestItems,
      onChange: (next) => {
        latestItems = next;
      },
    });
    const addButton = collectReactNodes(
      interactiveTree,
      (el) => el.type === "button" && el.props?.["data-add"] === true,
    )[0];
    assert.ok(addButton);
    addButton.props.onClick();
    assert.equal(latestItems.length, 4);
    assert.equal(latestItems[0].id, id1);
    assert.equal(latestItems[1].id, id3);
    assert.equal(latestItems[2].id, id4);
    assert.notEqual(latestItems[3].id, id2);
    assert.equal(latestItems[3].query, "");
    assert.equal(latestItems[3].replacement, "");

    // Verify query/replacement input onChange and remove button onClick preserve other row IDs
    const afterAddTree = RewriteRulesControl({
      fieldLabel: "查询替换规则",
      items: latestItems,
      onChange: (next) => {
        latestItems = next;
      },
    });
    const textInputs = collectReactNodes(
      afterAddTree,
      (el) => el.type === "input" && el.props?.type === "text",
    );
    assert.equal(textInputs.length, 8);
    textInputs[6].props.onChange({ target: { value: "新词4" } });
    assert.equal(latestItems[3].query, "新词4");
    assert.equal(latestItems[0].id, id1);

    const treeAfterQueryEdit = RewriteRulesControl({
      fieldLabel: "查询替换规则",
      items: latestItems,
      onChange: (next) => {
        latestItems = next;
      },
    });
    const editedInputs = collectReactNodes(
      treeAfterQueryEdit,
      (el) => el.type === "input" && el.props?.type === "text",
    );
    editedInputs[7].props.onChange({ target: { value: "新替4" } });
    assert.equal(latestItems[3].replacement, "新替4");

    const treeBeforeRemove = RewriteRulesControl({
      fieldLabel: "查询替换规则",
      items: latestItems,
      onChange: (next) => {
        latestItems = next;
      },
    });
    const removeButtons = collectReactNodes(
      treeBeforeRemove,
      (el) => el.type === "button" && el.props?.["data-remove"] === true,
    );
    assert.equal(removeButtons.length, 4);
    removeButtons[0].props.onClick();
    assert.deepEqual(
      latestItems.map((r) => r.id),
      [id3, id4, latestItems[2].id],
    );
    assert.equal(latestItems[2].query, "新词4");
    assert.equal(latestItems[2].replacement, "新替4");
  });

  it("validates empty and duplicate query words and preserves unmodified entries in full Record", async () => {
    const mod = await loadRewriteRulesControlModule();
    const {
      toRewriteRuleItems,
      fromRewriteRuleItems,
      validateRewriteRuleItems,
      appendRewriteRuleItem,
      updateRewriteRuleItem,
    } = mod;

    const emptyRowItems = toRewriteRuleItems({ "保留": "原值" });
    const withBlank = appendRewriteRuleItem(emptyRowItems, "   ", "无效");
    const emptyCheck = validateRewriteRuleItems(withBlank);
    assert.equal(emptyCheck.valid, false);
    assert.ok(emptyCheck.rowErrors[withBlank[1].id]);
    assert.equal(emptyCheck.rowErrors[withBlank[0].id], undefined);

    const withDup = updateRewriteRuleItem(withBlank, withBlank[1].id, {
      query: " 保留 ",
      replacement: "冲突值",
    });
    const dupCheck = validateRewriteRuleItems(withDup);
    assert.equal(dupCheck.valid, false);
    assert.ok(dupCheck.rowErrors[withDup[1].id]);

    // Valid edit: add new rule and edit one while preserving unmodified entry
    const baseItems = toRewriteRuleItems({
      "保持不变": "原替换",
      "旧词": "旧替换",
    });
    const edited = updateRewriteRuleItem(
      appendRewriteRuleItem(baseItems, "允许空替换", ""),
      baseItems[1].id,
      { replacement: "新替换" },
    );
    const validCheck = validateRewriteRuleItems(edited);
    assert.equal(validCheck.valid, true);
    assert.deepEqual(validCheck.rowErrors, {});
    assert.deepEqual(fromRewriteRuleItems(edited), {
      "保持不变": "原替换",
      "旧词": "新替换",
      "允许空替换": "",
    });
  });
});

describe("KBC-38 knowledge-and-help section constraints", () => {
  it("exports all 8 C05 card IDs and safely merges komari_chat constraints without overwriting existing rules", async () => {
    const sectionMod = await loadKnowledgeAndHelpSectionModule();
    const expectedCards = catalogMod
      .getCardsForCategory("C05")
      .map((card) => card.id);
    assert.deepEqual([...sectionMod.KNOWLEDGE_AND_HELP_CARD_IDS], expectedCards);
    assert.equal(sectionMod.KNOWLEDGE_AND_HELP_CARD_IDS.length, 8);

    // Pre-register komari_chat constraints (simulating C02) before registering C05
    constraintsMod.registerResourceConstraints("komari_chat", {
      fields: {
        chat_enabled: { kind: "boolean" },
        context_messages_limit: { kind: "integer", min: 1, max: 200 },
      },
      preferredOrder: ["chat_enabled", "context_messages_limit"],
      crossFieldInvariants: [
        {
          id: "test-chat-invariant",
          fields: ["chat_enabled", "context_messages_limit"],
          targetField: "context_messages_limit",
          message: "测试约束",
          predicate: (vals) => Number(vals.context_messages_limit) >= 1,
        },
      ],
    });

    sectionMod.registerKnowledgeAndHelpSection();

    const chatConstraints = constraintsMod.getResourceConstraints("komari_chat");
    assert.ok(chatConstraints);
    assert.deepEqual(chatConstraints.fields.chat_enabled, { kind: "boolean" });
    assert.deepEqual(chatConstraints.fields.context_messages_limit, {
      kind: "integer",
      min: 1,
      max: 200,
    });
    assert.deepEqual(chatConstraints.fields.knowledge_enabled, { kind: "boolean" });
    assert.deepEqual(chatConstraints.fields.knowledge_limit, {
      kind: "integer",
      min: 1,
      max: 10,
    });
    assert.deepEqual(chatConstraints.preferredOrder, [
      "chat_enabled",
      "context_messages_limit",
    ]);
    assert.equal(chatConstraints.crossFieldInvariants?.length, 1);
  });

  it("validates all 8 C05 cards including komari_custom, disabled_auto_help_plugins, and query_rewrite_rules", async () => {
    const sectionMod = await loadKnowledgeAndHelpSectionModule();
    sectionMod.registerKnowledgeAndHelpSection();

    // 1. knowledge-search
    const ksFields = catalogMod.getFieldsForCard("knowledge-search");
    assert.equal(
      constraintsMod.validateCardFields(ksFields, {
        "komari_knowledge.knowledge_enabled": true,
        "komari_knowledge.layer1_limit": 0,
        "komari_knowledge.layer2_limit": 10,
        "komari_knowledge.similarity_threshold": 0.75,
        "komari_knowledge.total_limit": 20,
      }).valid,
      true,
    );
    const ksInvalid = constraintsMod.validateCardFields(ksFields, {
      "komari_knowledge.knowledge_enabled": "true",
      "komari_knowledge.layer1_limit": -1,
      "komari_knowledge.layer2_limit": 1.5,
      "komari_knowledge.similarity_threshold": 1.01,
      "komari_knowledge.total_limit": 0,
    });
    assert.equal(ksInvalid.valid, false);
    assert.equal(Object.keys(ksInvalid.fieldErrors).length, 5);

    // 2. knowledge-chat
    const kcFields = catalogMod.getFieldsForCard("knowledge-chat");
    assert.equal(
      constraintsMod.validateCardFields(kcFields, {
        "komari_chat.knowledge_enabled": false,
        "komari_chat.knowledge_limit": 1,
      }).valid,
      true,
    );
    const kcInvalid = constraintsMod.validateCardFields(kcFields, {
      "komari_chat.knowledge_enabled": 1,
      "komari_chat.knowledge_limit": 11,
    });
    assert.equal(kcInvalid.valid, false);
    assert.ok(kcInvalid.fieldErrors["komari_chat.knowledge_enabled"]);
    assert.ok(kcInvalid.fieldErrors["komari_chat.knowledge_limit"]);

    // 3. knowledge-rules
    const krFields = catalogMod.getFieldsForCard("knowledge-rules");
    assert.equal(
      constraintsMod.validateCardFields(krFields, {
        "komari_knowledge.query_rewrite_rules": { "k": "v", "empty_val": "" },
      }).valid,
      true,
    );
    for (const badRules of [
      null,
      ["not-an-object"],
      "string",
      { "": "v" },
      { "   ": "v" },
      { k: 123 },
    ]) {
      const res = constraintsMod.validateCardFields(krFields, {
        "komari_knowledge.query_rewrite_rules": badRules,
      });
      assert.equal(res.valid, false);
      assert.ok(res.fieldErrors["komari_knowledge.query_rewrite_rules"]);
    }

    // 4. help-generation (disabled_auto_help_plugins)
    const hgFields = catalogMod.getFieldsForCard("help-generation");
    assert.equal(
      constraintsMod.validateCardFields(hgFields, {
        "komari_help.help_enabled": true,
        "komari_help.auto_scan_on_startup": false,
        "komari_help.disabled_auto_help_plugins": ["plugin_a", "plugin_b"],
      }).valid,
      true,
    );
    for (const badPlugins of ["not-array", null, ["ok", 42], { a: "b" }]) {
      const res = constraintsMod.validateCardFields(hgFields, {
        "komari_help.help_enabled": true,
        "komari_help.auto_scan_on_startup": true,
        "komari_help.disabled_auto_help_plugins": badPlugins,
      });
      assert.equal(res.valid, false);
      assert.ok(res.fieldErrors["komari_help.disabled_auto_help_plugins"]);
    }

    // 5. help-search
    const hsFields = catalogMod.getFieldsForCard("help-search");
    assert.equal(
      constraintsMod.validateCardFields(hsFields, {
        "komari_help.default_result_limit": 10,
        "komari_help.layer1_limit": 0,
        "komari_help.layer2_limit": 10,
        "komari_help.similarity_threshold": 0,
        "komari_help.total_limit": 1,
      }).valid,
      true,
    );
    const hsInvalid = constraintsMod.validateCardFields(hsFields, {
      "komari_help.default_result_limit": 0,
      "komari_help.layer1_limit": 11,
      "komari_help.layer2_limit": -1,
      "komari_help.similarity_threshold": -0.1,
      "komari_help.total_limit": 21,
    });
    assert.equal(hsInvalid.valid, false);
    assert.equal(Object.keys(hsInvalid.fieldErrors).length, 5);

    // 6. help-display
    const hdFields = catalogMod.getFieldsForCard("help-display");
    assert.equal(
      constraintsMod.validateCardFields(hdFields, {
        "komari_help.show_category_emoji": true,
        "komari_help.max_content_preview_length": 20,
        "komari_help.max_reply_result_count": 10,
      }).valid,
      true,
    );
    const hdInvalid = constraintsMod.validateCardFields(hdFields, {
      "komari_help.show_category_emoji": "no",
      "komari_help.max_content_preview_length": 501,
      "komari_help.max_reply_result_count": 0,
    });
    assert.equal(hdInvalid.valid, false);
    assert.equal(Object.keys(hdInvalid.fieldErrors).length, 3);

    // 7. help-rules
    const hrFields = catalogMod.getFieldsForCard("help-rules");
    assert.equal(
      constraintsMod.validateCardFields(hrFields, {
        "komari_help.query_rewrite_rules": {},
      }).valid,
      true,
    );
    assert.equal(
      constraintsMod.validateCardFields(hrFields, {
        "komari_help.query_rewrite_rules": { "": "bad" },
      }).valid,
      false,
    );

    // 8. knowledge-proposals (komari_custom)
    const kpFields = catalogMod.getFieldsForCard("knowledge-proposals");
    assert.equal(
      constraintsMod.validateCardFields(kpFields, {
        "komari_custom.knowledge_proposals_enabled": true,
        "komari_custom.required_votes": 2,
        "komari_custom.vote_emoji_id": "76",
        "komari_custom.proposal_expire_hours": 720,
        "komari_custom.list_chunk_size": 5,
        "komari_custom.max_proposals_per_user": 20,
        "komari_custom.redis_db": 0,
      }).valid,
      true,
    );
    const kpInvalid = constraintsMod.validateCardFields(kpFields, {
      "komari_custom.knowledge_proposals_enabled": "yes",
      "komari_custom.required_votes": 1,
      "komari_custom.vote_emoji_id": 76,
      "komari_custom.proposal_expire_hours": 721,
      "komari_custom.list_chunk_size": 51,
      "komari_custom.max_proposals_per_user": 0,
      "komari_custom.redis_db": 16,
    });
    assert.equal(kpInvalid.valid, false);
    assert.equal(Object.keys(kpInvalid.fieldErrors).length, 7);
  });
});

describe("KBC-38 save coordinator, conflict handling, and readback", () => {
  it("saves full query_rewrite_rules object preserving unmodified entries and supports readback reconciliation", async () => {
    const sectionMod = await loadKnowledgeAndHelpSectionModule();
    sectionMod.registerKnowledgeAndHelpSection();
    const rewriteMod = await loadRewriteRulesControlModule();

    const knowledgeFields = catalogMod.getFieldsForCard("knowledge-rules");
    const initialRules = {
      "未改规则": "原目标",
      "待改规则": "旧目标",
    };
    const knowledgeDetail = makeResourceDetail(
      "komari_knowledge",
      { query_rewrite_rules: initialRules },
      9,
    );

    const items = rewriteMod.toRewriteRuleItems(initialRules);
    const editedItems = rewriteMod.appendRewriteRuleItem(
      rewriteMod.updateRewriteRuleItem(items, items[1].id, {
        replacement: "新目标",
      }),
      "新增词",
      "新值",
    );
    const validation = rewriteMod.validateRewriteRuleItems(editedItems);
    assert.equal(validation.valid, true);
    const nextRulesObject = rewriteMod.fromRewriteRuleItems(editedItems);

    const patchCalls = [];
    const saveResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.knowledge-rules.title"],
      fields: knowledgeFields,
      detailsByResourceId: { komari_knowledge: knowledgeDetail },
      draftValues: {
        "komari_knowledge.query_rewrite_rules": nextRulesObject,
      },
      patchField: async (input) => {
        patchCalls.push(input);
        return makeResourceDetail(
          "komari_knowledge",
          { query_rewrite_rules: input.data.value },
          10,
        );
      },
    });

    assert.equal(saveResult.ok, true);
    assert.equal(saveResult.overallStatus, "saved");
    assert.equal(patchCalls.length, 1);
    assert.equal(patchCalls[0].resourceId, "komari_knowledge");
    assert.equal(patchCalls[0].fieldName, "query_rewrite_rules");
    assert.equal(patchCalls[0].revision, 9);
    assert.deepEqual(patchCalls[0].data.value, {
      "未改规则": "原目标",
      "待改规则": "新目标",
      "新增词": "新值",
    });

    // Apply save result and verify readback updates baseline cleanly
    const initialState = genericCardMod.createInitialGenericCardState(
      knowledgeFields,
      { komari_knowledge: knowledgeDetail },
    );
    const dirtyState = genericCardMod.setFieldDraftValue(
      initialState,
      "komari_knowledge.query_rewrite_rules",
      nextRulesObject,
      knowledgeFields[0],
    );
    assert.equal(
      genericCardMod.isGenericCardDirty(knowledgeFields, dirtyState),
      true,
    );

    const savedState = genericCardMod.applySaveResultToState(
      dirtyState,
      knowledgeFields,
      dirtyState.draftValues,
      saveResult,
      { komari_knowledge: knowledgeDetail },
    );
    assert.equal(
      genericCardMod.isGenericCardDirty(knowledgeFields, savedState),
      false,
    );
    assert.deepEqual(
      savedState.baselineValues["komari_knowledge.query_rewrite_rules"],
      {
        "未改规则": "原目标",
        "待改规则": "新目标",
        "新增词": "新值",
      },
    );
  });

  it("blocks invalid query_rewrite_rules before PATCH and preserves drafts on 409 revision conflict", async () => {
    const sectionMod = await loadKnowledgeAndHelpSectionModule();
    sectionMod.registerKnowledgeAndHelpSection();

    const helpRulesFields = catalogMod.getFieldsForCard("help-rules");
    const helpDetail = makeResourceDetail(
      "komari_help",
      { query_rewrite_rules: { "原词": "原替" } },
      6,
    );

    let patchCalls = 0;
    const validationFailure = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.help-rules.title"],
      fields: helpRulesFields,
      detailsByResourceId: { komari_help: helpDetail },
      draftValues: {
        "komari_help.query_rewrite_rules": { "": "空键" },
      },
      patchField: async () => {
        patchCalls += 1;
        return helpDetail;
      },
    });
    assert.equal(validationFailure.overallStatus, "validation_error");
    assert.equal(validationFailure.ok, false);
    assert.equal(patchCalls, 0);
    assert.ok(validationFailure.fieldErrors["komari_help.query_rewrite_rules"]);

    // 409 conflict preserves draft and avoids overwriting on refetch
    const nextHelpRules = { "原词": "原替", "帮助": "help" };
    const conflictResult = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.help-rules.title"],
      fields: helpRulesFields,
      detailsByResourceId: { komari_help: helpDetail },
      draftValues: {
        "komari_help.query_rewrite_rules": nextHelpRules,
      },
      patchField: async () => {
        throw new ApiError(409, { detail: { code: "revision_conflict" } });
      },
    });
    assert.equal(conflictResult.overallStatus, "failed");
    assert.equal(conflictResult.ok, false);
    assert.equal(
      conflictResult.bannerMessage,
      copyMod.SETTINGS_TEXT_COPY["save.revision-conflict"],
    );

    const state = genericCardMod.setFieldDraftValue(
      genericCardMod.createInitialGenericCardState(helpRulesFields, {
        komari_help: helpDetail,
      }),
      "komari_help.query_rewrite_rules",
      nextHelpRules,
      helpRulesFields[0],
    );
    const afterConflict = genericCardMod.applySaveResultToState(
      state,
      helpRulesFields,
      state.draftValues,
      conflictResult,
      { komari_help: helpDetail },
    );
    const refetched = genericCardMod.reconcileGenericCardState(
      afterConflict,
      helpRulesFields,
      {
        komari_help: makeResourceDetail(
          "komari_help",
          { query_rewrite_rules: { "其他": "远程值" } },
          8,
        ),
      },
    );
    assert.deepEqual(
      refetched.draftValues["komari_help.query_rewrite_rules"],
      nextHelpRules,
    );
    assert.deepEqual(
      refetched.baselineValues["komari_help.query_rewrite_rules"],
      { "其他": "远程值" },
    );
  });

  it("saves komari_custom and disabled_auto_help_plugins via executeGenericCardSave and rejects invalid values", async () => {
    const sectionMod = await loadKnowledgeAndHelpSectionModule();
    sectionMod.registerKnowledgeAndHelpSection();

    const proposalFields = catalogMod.getFieldsForCard("knowledge-proposals");
    const customDetail = makeResourceDetail(
      "komari_custom",
      {
        knowledge_proposals_enabled: false,
        required_votes: 5,
        vote_emoji_id: "76",
        proposal_expire_hours: 48,
        list_chunk_size: 10,
        max_proposals_per_user: 3,
        redis_db: 2,
      },
      12,
    );

    const proposalPatches = [];
    const proposalSave = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.knowledge-proposals.title"],
      fields: proposalFields,
      detailsByResourceId: { komari_custom: customDetail },
      draftValues: {
        "komari_custom.knowledge_proposals_enabled": true,
        "komari_custom.required_votes": 10,
      },
      patchField: async (input) => {
        proposalPatches.push(input);
        return makeResourceDetail(
          "komari_custom",
          {
            ...customDetail.values,
            [input.fieldName]: input.data.value,
          },
          input.revision + 1,
        );
      },
    });
    assert.equal(proposalSave.ok, true);
    assert.equal(proposalPatches.length, 2);
    assert.equal(proposalPatches[0].revision, 12);
    assert.equal(proposalPatches[1].revision, 13);

    const helpGenFields = catalogMod.getFieldsForCard("help-generation");
    const helpGenDetail = makeResourceDetail(
      "komari_help",
      {
        help_enabled: true,
        auto_scan_on_startup: true,
        disabled_auto_help_plugins: ["plugin_a"],
      },
      3,
    );
    const helpPatches = [];
    const helpSave = await saveMod.executeGenericCardSave({
      cardTitle: copyMod.SETTINGS_TEXT_COPY["card.help-generation.title"],
      fields: helpGenFields,
      detailsByResourceId: { komari_help: helpGenDetail },
      draftValues: {
        "komari_help.disabled_auto_help_plugins": ["plugin_a", "plugin_b"],
      },
      patchField: async (input) => {
        helpPatches.push(input);
        return makeResourceDetail(
          "komari_help",
          {
            ...helpGenDetail.values,
            disabled_auto_help_plugins: input.data.value,
          },
          4,
        );
      },
    });
    assert.equal(helpSave.ok, true);
    assert.equal(helpPatches.length, 1);
    assert.deepEqual(helpPatches[0].data.value, ["plugin_a", "plugin_b"]);
  });
});
