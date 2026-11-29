import { describe, it } from "node:test";
import assert from "node:assert/strict";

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
const entertainmentUrl = loadTypeScriptModule(
  "src/lib/settings/sections/entertainment.ts",
  {
    react: reactUrl,
    "@/components/config/card-registry": registryStubUrl,
    "@/components/config/generic-settings-card": genericCardUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/constraints": constraintsUrl,
    "@/lib/settings/save-coordinator": saveCoordinatorUrl,
  },
);

const catalogMod = await import(catalogUrl);
const constraintsMod = await import(constraintsUrl);
const saveMod = await import(saveCoordinatorUrl);
const registryStubMod = await import(registryStubUrl);
const entertainmentMod = await import(entertainmentUrl);
const { renderToStaticMarkup } = await import(
  new URL("../../node_modules/react-dom/server.js", import.meta.url).href
);

function makeValidActionCopyPool() {
  return {
    created: ["{name} 开了新局"],
    joined: ["{name} 加入了游戏"],
    left: ["{name} 离开了游戏"],
    host_transferred: ["局主已移交给 {name}"],
    started: ["{name} 宣布游戏开始"],
    shoot: ["{name} 开了一枪（{kind}）"],
    reloaded: ["{name} 装填了子弹（{kind}）"],
    turn_ended: ["{name} 回合结束（{kind}）"],
    forfeited: ["{name} 选择了弃权"],
    item_used: ["{name} 使用了道具"],
    item_discarded: ["{name} 丢弃了道具"],
    item_choice_pending: ["{name} 正在选择 {kind}"],
    item_choice_updated: ["{name} 更新了选择 {kind}"],
    lock_used: ["{actor} 对 {target} 使用了锁：{tag}"],
  };
}

function makeValidFinalCopyPool() {
  return {
    shot: ["{winner} 在 {event} 中获胜，累计 {wins} 胜"],
    forfeit: ["{winner} 因 {event} 获胜，累计 {wins} 胜"],
    timeout: ["{winner} 在 {event} 超时后获胜，累计 {wins} 胜"],
  };
}

function makeRouletteDetail(valueOverrides = {}, revision = 3) {
  return {
    resource_id: "komari_roulette",
    display_name: "Komari Roulette",
    config_source: "sqlite",
    fields: [
      "roulette_enabled",
      "action_copy_pool",
      "final_copy_pool",
      "item_weight_beer",
      "item_weight_burst",
      "item_weight_lock",
      "item_weight_magnifier",
    ],
    field_descriptions: {},
    field_metadata: {},
    sections: [],
    revision,
    updated_at: "2026-11-29T10:00:00Z",
    values: {
      roulette_enabled: true,
      action_copy_pool: makeValidActionCopyPool(),
      final_copy_pool: makeValidFinalCopyPool(),
      item_weight_beer: 2,
      item_weight_burst: 1,
      item_weight_lock: 1,
      item_weight_magnifier: 2,
      ...valueOverrides,
    },
    field_states: {},
  };
}

function makeSrDetail(valueOverrides = {}, revision = 4) {
  return {
    resource_id: "sr",
    display_name: "SR",
    config_source: "sqlite",
    fields: ["sr_enabled", "list_chunk_size", "redis_db", "sr_list"],
    field_descriptions: {},
    field_metadata: {},
    sections: [],
    revision,
    updated_at: "2026-11-29T10:00:00Z",
    values: {
      sr_enabled: true,
      list_chunk_size: 10,
      redis_db: 2,
      sr_list: ["小鞠", "八奈见"],
      ...valueOverrides,
    },
    field_states: {},
  };
}

describe("KBC-40 entertainment card registration and catalog coverage", () => {
  it("registers every C07 card from catalog.ts using GenericSettingsCard", () => {
    const c07Cards = catalogMod.getCardsForCategory("C07");
    assert.deepEqual(
      c07Cards.map((card) => card.id),
      ["sr", "roulette-copy", "roulette-weights"],
    );

    const customRegistry = new Map();
    entertainmentMod.registerEntertainmentCards((cardId, renderer) => {
      customRegistry.set(cardId, renderer);
    });

    assert.deepEqual([...customRegistry.keys()], [
      "sr",
      "roulette-copy",
      "roulette-weights",
    ]);

    const detailsByResourceId = {
      sr: makeSrDetail(),
      komari_roulette: makeRouletteDetail(),
    };

    for (const card of c07Cards) {
      const renderer = customRegistry.get(card.id);
      assert.equal(typeof renderer, "function");
      const html = renderToStaticMarkup(
        renderer({
          card,
          detailsByResourceId,
          registerDraftController: () => () => {},
        }),
      );
      assert.ok(html.includes(`data-card-id="${card.id}"`));
    }

    entertainmentMod.registerEntertainmentCards();
    for (const card of c07Cards) {
      assert.equal(
        typeof registryStubMod.getRegisteredSettingsCard(card.id),
        "function",
      );
    }
  });

  it("registers sr and komari_roulette resource constraints", () => {
    entertainmentMod.registerEntertainmentConstraints();
    assert.ok(constraintsMod.getResourceConstraints("sr"));
    assert.ok(constraintsMod.getResourceConstraints("komari_roulette"));
  });
});

describe("KBC-40 komari_roulette weights and cross-field validation", () => {
  it("validates individual item weights as integers >= 0", () => {
    assert.equal(entertainmentMod.validateRouletteWeight(0), null);
    assert.equal(entertainmentMod.validateRouletteWeight(5), null);
    assert.ok(entertainmentMod.validateRouletteWeight(-1));
    assert.ok(entertainmentMod.validateRouletteWeight(1.5));
    assert.ok(entertainmentMod.validateRouletteWeight(Number.NaN));
    assert.ok(entertainmentMod.validateRouletteWeight("2"));
  });

  it("requires the 4 item weights sum to be strictly greater than 0", () => {
    assert.equal(
      entertainmentMod.hasPositiveRouletteWeightSum({
        item_weight_magnifier: 0,
        item_weight_beer: 0,
        item_weight_burst: 0,
        item_weight_lock: 1,
      }),
      true,
    );
    assert.equal(
      entertainmentMod.hasPositiveRouletteWeightSum({
        item_weight_magnifier: 0,
        item_weight_beer: 0,
        item_weight_burst: 0,
        item_weight_lock: 0,
      }),
      false,
    );

    const sumError = entertainmentMod.validateRouletteWeightsSum({
      "komari_roulette.item_weight_magnifier": 0,
      "komari_roulette.item_weight_beer": 0,
      "komari_roulette.item_weight_burst": 0,
      "komari_roulette.item_weight_lock": 0,
    });
    assert.ok(sumError);
    assert.match(sumError, /大于 0/);
  });

  it("blocks roulette-weights save when all 4 weights become 0 and orders safe weight swaps", async () => {
    entertainmentMod.registerEntertainmentConstraints();
    const weightFields = catalogMod.getFieldsForCard("roulette-weights");

    const patchCalls = [];
    const zeroSave = await saveMod.executeGenericCardSave({
      cardTitle: "道具权重",
      fields: weightFields,
      detailsByResourceId: { komari_roulette: makeRouletteDetail() },
      draftValues: {
        "komari_roulette.item_weight_magnifier": 0,
        "komari_roulette.item_weight_beer": 0,
        "komari_roulette.item_weight_burst": 0,
        "komari_roulette.item_weight_lock": 0,
      },
      patchField: async (input) => {
        patchCalls.push(input);
        return makeRouletteDetail();
      },
    });

    assert.equal(zeroSave.ok, false);
    assert.equal(zeroSave.overallStatus, "validation_error");
    assert.equal(patchCalls.length, 0);
    assert.ok(zeroSave.fieldErrors["komari_roulette.item_weight_magnifier"]);

    // Swap active weight from magnifier (1 -> 0) to beer (0 -> 1); beer must patch before magnifier.
    let current = makeRouletteDetail(
      {
        item_weight_magnifier: 1,
        item_weight_beer: 0,
        item_weight_burst: 0,
        item_weight_lock: 0,
      },
      10,
    );
    const orderedFields = [];
    const swapSave = await saveMod.executeGenericCardSave({
      cardTitle: "道具权重",
      fields: weightFields,
      detailsByResourceId: { komari_roulette: current },
      draftValues: {
        "komari_roulette.item_weight_magnifier": 0,
        "komari_roulette.item_weight_beer": 1,
      },
      patchField: async (input) => {
        orderedFields.push(input.fieldName);
        current = makeRouletteDetail(
          {
            ...current.values,
            [input.fieldName]: input.data.value,
          },
          current.revision + 1,
        );
        return current;
      },
    });

    assert.equal(swapSave.ok, true);
    assert.deepEqual(orderedFields, [
      "item_weight_beer",
      "item_weight_magnifier",
    ]);
  });
});

describe("KBC-40 komari_roulette.action_copy_pool validation", () => {
  it("accepts valid templates for all 14 action_copy_pool keys", () => {
    const validPool = makeValidActionCopyPool();
    assert.equal(entertainmentMod.validateActionCopyPool(validPool), null);

    // Optional placeholders in action_copy_pool may be omitted.
    assert.equal(
      entertainmentMod.validateActionCopyPoolEntry("created", ["新对局已创建"]),
      null,
    );
    assert.equal(
      entertainmentMod.validateActionCopyPoolEntry("shoot", [
        "{name} 开枪了",
        "{name} 射出了 {kind}",
      ]),
      null,
    );
    assert.equal(
      entertainmentMod.validateActionCopyPoolEntry("lock_used", [
        "{actor} 锁住了 {target}（{tag}）",
      ]),
      null,
    );
  });

  it("enforces exact per-key placeholder allowlists across all 14 action_copy_pool keys", () => {
    const nameOnlyKeys = [
      "created",
      "joined",
      "left",
      "host_transferred",
      "started",
      "forfeited",
      "item_used",
      "item_discarded",
    ];
    for (const key of nameOnlyKeys) {
      assert.equal(
        entertainmentMod.validateActionCopyPoolEntry(key, [`${key}: {name}`]),
        null,
      );
      assert.ok(
        entertainmentMod.validateActionCopyPoolEntry(key, [`${key}: {kind}`]),
        `expected ${key} to reject {kind}`,
      );
      assert.ok(
        entertainmentMod.validateActionCopyPoolEntry(key, [`${key}: {actor}`]),
        `expected ${key} to reject {actor}`,
      );
    }

    const nameKindKeys = [
      "shoot",
      "reloaded",
      "turn_ended",
      "item_choice_pending",
      "item_choice_updated",
    ];
    for (const key of nameKindKeys) {
      assert.equal(
        entertainmentMod.validateActionCopyPoolEntry(key, [
          `${key}: {name} {kind}`,
        ]),
        null,
      );
      assert.ok(
        entertainmentMod.validateActionCopyPoolEntry(key, [`${key}: {target}`]),
        `expected ${key} to reject {target}`,
      );
    }

    assert.ok(
      entertainmentMod.validateActionCopyPoolEntry("lock_used", [
        "{name} 使用了锁",
      ]),
    );
  });

  it("rejects empty arrays, blank strings, HTML angle brackets, and unsafe format syntax", () => {
    const badInputs = [
      "not-an-array",
      [],
      [""],
      ["   "],
      [123],
      ["<b>{name}</b>"],
      ["{name} < 1"],
      ["{name} > 0"],
      ["{} 加入了"],
      ["{0} 加入了"],
      ["{name!r} 加入了"],
      ["{name!s} 加入了"],
      ["{name!a} 加入了"],
      ["{name:>10} 加入了"],
      ["{name:} 加入了"],
      ["{name.attr} 加入了"],
      ["{name[0]} 加入了"],
      ["{name 加入了"],
      ["name} 加入了"],
      ["{unknown} 加入了"],
    ];

    for (const bad of badInputs) {
      assert.ok(
        entertainmentMod.validateActionCopyPoolEntry("created", bad),
        `expected rejection for ${JSON.stringify(bad)}`,
      );
    }

    const copyFields = catalogMod.getFieldsForCard("roulette-copy");
    const createdField = copyFields.find(
      (f) => f.key === "komari_roulette.action_copy_pool.created",
    );
    assert.ok(createdField);
    assert.ok(
      entertainmentMod.validateEntertainmentField(createdField, ["{kind}"]),
    );
    assert.equal(
      entertainmentMod.validateEntertainmentField(createdField, ["{name}"]),
      null,
    );

    const validAction = makeValidActionCopyPool();
    const validFinal = makeValidFinalCopyPool();
    const nestedOnlyDraft = {
      "komari_roulette.roulette_enabled": true,
      ...Object.fromEntries(
        Object.entries(validAction).map(([k, v]) => [
          `komari_roulette.action_copy_pool.${k}`,
          v,
        ]),
      ),
      ...Object.fromEntries(
        Object.entries(validFinal).map(([k, v]) => [
          `komari_roulette.final_copy_pool.${k}`,
          v,
        ]),
      ),
    };
    const validCardResult = entertainmentMod.validateEntertainmentCardFields(
      copyFields,
      nestedOnlyDraft,
    );
    assert.equal(validCardResult.valid, true);

    const invalidNestedResult = entertainmentMod.validateEntertainmentCardFields(
      copyFields,
      {
        ...nestedOnlyDraft,
        "komari_roulette.action_copy_pool.created": ["{kind}"],
      },
    );
    assert.equal(invalidNestedResult.valid, false);
    assert.ok(
      invalidNestedResult.fieldErrors["komari_roulette.action_copy_pool.created"],
    );
  });
});

describe("KBC-40 komari_roulette.final_copy_pool validation", () => {
  it("requires {winner}, {event}, {wins} each appearing exactly once", () => {
    const valid = makeValidFinalCopyPool();
    assert.equal(entertainmentMod.validateFinalCopyPool(valid), null);
    assert.equal(
      entertainmentMod.validateFinalCopyPoolEntry("shot", [
        "{wins} 胜：{winner} 凭借 {event} 取胜",
      ]),
      null,
    );

    const invalidCases = [
      [],
      ["   "],
      ["{winner} 凭借 {event} 取胜"],
      ["{winner} 和 {winner} 凭借 {event} 取胜，共 {wins} 胜"],
      ["{winner} 凭借 {event} 取胜，共 {wins} 和 {wins} 胜"],
      ["{{winner}} 凭借 {event} 取胜，共 {wins} 胜"],
      ["{winner} 凭借 {event} 取胜，共 {wins} 胜，{name}"],
      ["<span>{winner}</span> {event} {wins}"],
      ["{} {winner} {event} {wins}"],
      ["{0} {winner} {event} {wins}"],
      ["{winner!r} {event} {wins}"],
      ["{winner!s} {event} {wins}"],
      ["{winner!a} {event} {wins}"],
      ["{winner:>8} {event} {wins}"],
      ["{wins:d} {winner} {event}"],
    ];

    for (const bad of invalidCases) {
      assert.ok(
        entertainmentMod.validateFinalCopyPoolEntry("shot", bad),
        `expected final_copy_pool rejection for ${JSON.stringify(bad)}`,
      );
    }
  });

  it("blocks saving roulette-copy when final_copy_pool violates exact-once placeholder rule", async () => {
    entertainmentMod.registerEntertainmentConstraints();
    const copyFields = catalogMod.getFieldsForCard("roulette-copy");

    let patched = false;
    const result = await saveMod.executeGenericCardSave({
      cardTitle: "轮盘文案",
      fields: copyFields,
      detailsByResourceId: { komari_roulette: makeRouletteDetail() },
      draftValues: {
        "komari_roulette.final_copy_pool.shot": ["{winner} 获胜了 {event}"],
      },
      patchField: async () => {
        patched = true;
        return makeRouletteDetail();
      },
    });

    assert.equal(result.ok, false);
    assert.equal(result.overallStatus, "validation_error");
    assert.equal(patched, false);
    assert.ok(result.fieldErrors["komari_roulette.final_copy_pool.shot"]);
  });
});

describe("KBC-40 sr validation", () => {
  it("validates list_chunk_size (5..50), redis_db (0..15), sr_enabled, and sr_list rules", () => {
    entertainmentMod.registerEntertainmentConstraints();
    const srFields = catalogMod.getFieldsForCard("sr");

    const invalidCheck = entertainmentMod.validateEntertainmentCardFields(
      srFields,
      {
        "sr.sr_enabled": "yes",
        "sr.list_chunk_size": 4,
        "sr.redis_db": 16,
        "sr.sr_list": ["Alice", " alice "],
      },
    );
    assert.equal(invalidCheck.valid, false);
    assert.ok(invalidCheck.fieldErrors["sr.sr_enabled"]);
    assert.ok(invalidCheck.fieldErrors["sr.list_chunk_size"]);
    assert.ok(invalidCheck.fieldErrors["sr.redis_db"]);
    assert.ok(invalidCheck.fieldErrors["sr.sr_list"]);

    assert.equal(entertainmentMod.validateSrList([]), null);
    assert.equal(entertainmentMod.validateSrList(["A", "B"]), null);
    assert.ok(entertainmentMod.validateSrList(["  "]));
    assert.ok(entertainmentMod.validateSrList(["Bob", "bob"]));

    const tooMany = Array.from({ length: 501 }, (_, idx) => `item-${idx}`);
    const maxErr = entertainmentMod.validateSrList(tooMany);
    assert.ok(maxErr);
    assert.match(maxErr, /500/);

    const exactly500 = Array.from({ length: 500 }, (_, idx) => `item-${idx}`);
    assert.equal(entertainmentMod.validateSrList(exactly500), null);
  });

  it("blocks invalid sr save and commits valid sr updates", async () => {
    entertainmentMod.registerEntertainmentConstraints();
    const srFields = catalogMod.getFieldsForCard("sr");

    let patchCount = 0;
    const failedSave = await saveMod.executeGenericCardSave({
      cardTitle: "神人榜",
      fields: srFields,
      detailsByResourceId: { sr: makeSrDetail() },
      draftValues: {
        "sr.list_chunk_size": 51,
        "sr.sr_list": ["Komari", "  komari "],
      },
      patchField: async () => {
        patchCount += 1;
        return makeSrDetail();
      },
    });

    assert.equal(failedSave.ok, false);
    assert.equal(failedSave.overallStatus, "validation_error");
    assert.equal(patchCount, 0);
    assert.ok(failedSave.fieldErrors["sr.list_chunk_size"]);
    assert.ok(failedSave.fieldErrors["sr.sr_list"]);

    let latestDetail = makeSrDetail();
    const okSave = await saveMod.executeGenericCardSave({
      cardTitle: "神人榜",
      fields: srFields,
      detailsByResourceId: { sr: latestDetail },
      draftValues: {
        "sr.list_chunk_size": 50,
        "sr.redis_db": 0,
        "sr.sr_list": ["小鞠", "八奈见", "烧盐"],
      },
      patchField: async (input) => {
        patchCount += 1;
        latestDetail = makeSrDetail(
          {
            ...latestDetail.values,
            [input.fieldName]: input.data.value,
          },
          latestDetail.revision + 1,
        );
        return latestDetail;
      },
    });

    assert.equal(okSave.ok, true);
    assert.equal(okSave.overallStatus, "saved");
    assert.equal(patchCount, 3);
  });
});
