import { after, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

import {
  capturedMutations,
  capturedQueries,
  configureQueryClient,
  resetCapturedHooks,
} from "./react-query-stub.mjs";
import { loadTypeScriptModule, toDataUrl } from "./typescript-modules.mjs";

const COPY_DOC_URL = new URL(
  "../../docs/acceptance/settings-ui-copy-production.md",
  import.meta.url,
);
const EXPECTED_COPY_SHA256 =
  "de56e0f0df3dad6676eeaad6a0b5f5ba75c444710df9bae7ed05fb377fdb4529";
const EXPECTED_PROTOTYPE_SHA256 =
  "0078da0ef88e469fad0547b996f43a9c675e6644a549afb06a2a5ef58d75a216";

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

const copyMod = await import(copyUrl);
const catalogMod = await import(catalogUrl);
const useConfigMod = await import(useConfigUrl);

const originalFetch = globalThis.fetch;
let fetchHandler = () =>
  new Response(JSON.stringify({}), {
    headers: { "content-type": "application/json" },
    status: 200,
  });
let requests = [];

beforeEach(() => {
  requests = [];
  resetCapturedHooks();
  configureQueryClient({
    invalidateQueries: () => Promise.resolve(),
  });
  fetchHandler = () =>
    new Response(JSON.stringify({}), {
      headers: { "content-type": "application/json" },
      status: 200,
    });
  globalThis.fetch = async (input, init = {}) => {
    const req = {
      body: init.body,
      cache: init.cache,
      headers: new Headers(init.headers),
      method: init.method ?? "GET",
      url: String(input),
    };
    requests.push(req);
    return fetchHandler(req);
  };
});

after(() => {
  globalThis.fetch = originalFetch;
});

describe("KBC-28 copy and catalog baseline", () => {
  it("matches the approved copy and prototype SHA-256 fingerprints", () => {
    if (existsSync(COPY_DOC_URL)) {
      const copyDoc = readFileSync(COPY_DOC_URL, "utf8");
      const actualCopySha = createHash("sha256").update(copyDoc).digest("hex");
      assert.equal(actualCopySha, EXPECTED_COPY_SHA256);
    }
    assert.equal(copyMod.COPY_SOURCE_SHA256, EXPECTED_COPY_SHA256);
    assert.equal(copyMod.PROTOTYPE_SOURCE_SHA256, EXPECTED_PROTOTYPE_SHA256);
  });

  it("covers all 439 copy records, 10 categories in exact order, 42 cards, and 211 field IDs", () => {
    assert.equal(Object.keys(copyMod.SETTINGS_TEXT_COPY).length, 228);
    assert.equal(Object.keys(copyMod.SETTINGS_FIELD_COPY).length, 211);
    assert.deepEqual(
      catalogMod.SETTINGS_CATEGORIES.map((c) => c.id),
      ["C01", "C02", "C03", "C10", "C04", "C05", "C06", "C07", "C08", "C09"],
    );
    assert.equal(catalogMod.SETTINGS_CARDS.length, 42);
    assert.equal(catalogMod.SETTINGS_FIELD_SPECS.length, 211);
    assert.deepEqual(
      catalogMod.SETTINGS_CARDS.filter((c) => c.categoryId === "C06").map(
        (c) => c.id,
      ),
      ["summary-runtime", "summary-range", "summary-history", "summary-layout"],
    );
  });
});

describe("KBC-28 v2 config read hooks", () => {
  it("reads v2 config resources and details without v1 or reload calls", async () => {
    fetchHandler = (req) => {
      if (req.url.endsWith("/api/v2/komari-management-config/resources")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                resource_id: "komari_context",
                display_name: "Komari Context",
                config_source: "sqlite",
                fields: ["error_notify_enabled", "bot_nickname", "redis_db"],
                field_descriptions: {},
                field_metadata: {},
                sections: [],
              },
            ],
            total: 1,
          }),
          { headers: { "content-type": "application/json" }, status: 200 },
        );
      }

      return new Response(
        JSON.stringify({
          resource_id: "komari_context",
          display_name: "Komari Context",
          config_source: "sqlite",
          fields: ["error_notify_enabled", "bot_nickname", "redis_db"],
          field_descriptions: {},
          field_metadata: {},
          sections: [],
          revision: 7,
          updated_at: "2026-11-29T10:00:00Z",
          values: {
            error_notify_enabled: true,
            bot_nickname: "小鞠测试",
            redis_db: 3,
          },
          field_states: {},
        }),
        {
          headers: {
            "content-type": "application/json",
            etag: '"7"',
          },
          status: 200,
        },
      );
    };

    useConfigMod.useConfigResources();
    useConfigMod.useConfigDetail("komari_context");
    assert.equal(capturedQueries.length, 2);

    await capturedQueries[0].queryFn();
    const detail = await capturedQueries[1].queryFn();

    assert.equal(requests.length, 2);
    assert.equal(
      requests[0].url,
      "/api/proxy/api/v2/komari-management-config/resources",
    );
    assert.equal(requests[0].cache, "no-store");
    assert.equal(
      requests[1].url,
      "/api/proxy/api/v2/komari-management-config/resources/komari_context",
    );
    assert.equal(requests[1].cache, "no-store");
    assert.equal(detail.revision, 7);
    assert.equal(detail.values.bot_nickname, "小鞠测试");
    assert.equal("useReloadConfig" in useConfigMod, false);
    assert.equal(capturedMutations.length, 0);
  });

  it("propagates read errors without falling back to v1", async () => {
    fetchHandler = () =>
      new Response(
        JSON.stringify({
          detail: { code: "storage_unavailable", message: "存储不可用" },
        }),
        { headers: { "content-type": "application/json" }, status: 503 },
      );

    useConfigMod.useConfigDetail("user_data");
    await assert.rejects(capturedQueries[0].queryFn(), (err) => {
      assert.equal(err.name, "ApiError");
      assert.equal(err.status, 503);
      return true;
    });
    assert.equal(requests.length, 1);
    assert.doesNotMatch(requests[0].url, /\/v1\//);
  });
});

describe("KBC-28 app shell and settings read view", () => {
  it("labels /config as 设置 in AppShell without removing the route", () => {
    const shellSource = readFileSync(
      new URL("../../src/components/app-shell.tsx", import.meta.url),
      "utf8",
    );
    assert.match(shellSource, /<Link href=\{CONFIG_ROUTE\}>设置<\/Link>/);
  });

  it("renders bot-info and favorability with real field types and no fake values", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(
      new URL("../../node_modules/react/index.js", import.meta.url).href
    );

    const antdStubUrl = toDataUrl(`
      export const Alert = ({ title, description, action }) => null;
      export const Button = ({ children }) => null;
      export const Empty = () => null;
      export const Input = () => null;
      export const InputNumber = () => null;
      export const Modal = () => null;
      export const Space = ({ children }) => children ?? null;
      export const Spin = () => null;
      export const Switch = () => null;
      export const Tag = ({ children }) => children ?? null;
      export const Typography = { Title: () => null, Text: () => null, Paragraph: () => null };
      export const App = { useApp: () => ({ message: { success: () => {}, error: () => {} } }) };
    `);

    const botBasicsUrl = loadTypeScriptModule(
      "src/components/config/cards/bot-basics-read-cards.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url)
          .href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/lib/settings/copy": copyUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/components/config/settings.module.css": toDataUrl(
          "export default new Proxy({}, { get: (_t, k) => String(k) });",
        ),
      },
    );

    const { BotInfoReadCard, FavorabilityReadCard } = await import(botBasicsUrl);

    const botInfoHtml = renderToStaticMarkup(
      React.createElement(BotInfoReadCard, {
        detail: {
          resource_id: "komari_context",
          display_name: "Komari Context",
          config_source: "sqlite",
          fields: ["error_notify_enabled", "bot_nickname", "redis_db"],
          field_descriptions: {},
          field_metadata: {
            error_notify_enabled: {
              secret: false,
              apply_mode: "immediate",
              section_id: null,
            },
            bot_nickname: {
              secret: false,
              apply_mode: "immediate",
              section_id: null,
            },
            redis_db: {
              secret: false,
              apply_mode: "rebuild",
              section_id: null,
            },
          },
          sections: [],
          revision: 4,
          updated_at: "2026-11-29T10:00:00Z",
          values: {
            error_notify_enabled: true,
            bot_nickname: "真实小鞠",
            redis_db: 9,
          },
          field_states: {},
        },
      }),
    );

    assert.match(botInfoHtml, /机器人信息/);
    assert.match(botInfoHtml, /错误通知/);
    assert.match(botInfoHtml, /aria-checked="true"/);
    assert.match(botInfoHtml, /真实小鞠/);
    assert.match(botInfoHtml, /value="9"/);
    assert.doesNotMatch(botInfoHtml, /\?/);

    const favHtml = renderToStaticMarkup(
      React.createElement(FavorabilityReadCard, {
        detail: {
          resource_id: "user_data",
          display_name: "User Data",
          config_source: "sqlite",
          fields: [
            "initial_favorability",
            "max_favorability_delta_per_reply",
          ],
          field_descriptions: {},
          field_metadata: {},
          sections: [],
          revision: 2,
          updated_at: "2026-11-29T10:00:00Z",
          values: {
            initial_favorability: 42,
            max_favorability_delta_per_reply: 12,
          },
          field_states: {},
        },
      }),
    );

    assert.match(favHtml, /好感度/);
    assert.match(favHtml, /value="42"/);
    assert.match(favHtml, /value="12"/);
    void antdStubUrl;
  });

  it("renders ConfigPage loading, error-reload, and 10 categories in order", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(
      new URL("../../node_modules/react/index.js", import.meta.url).href
    );

    const reactHref = new URL(
      "../../node_modules/react/index.js",
      import.meta.url,
    ).href;
    const jsxRuntimeHref = import.meta.resolve("react/jsx-runtime");
    const antdStubUrl = toDataUrl(`
      export const App = { useApp: () => ({ message: { success: () => {}, error: () => {} } }) };
      export const Button = () => null;
      export const Modal = () => null;
    `);
    const cssStubUrl = toDataUrl(
      "export default new Proxy({}, { get: (_t, k) => String(k) });",
    );
    const botBasicsUrl = loadTypeScriptModule(
      "src/components/config/cards/bot-basics-read-cards.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        "@/lib/settings/copy": copyUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );

    let mockMode = "loading";
    let refetchCalls = 0;
    const mockUseConfigUrl = toDataUrl(`
      export function useConfigResources() {
        if (globalThis.__kbc28Mode === "error") {
          return { isPending: false, isError: true, refetch: () => { globalThis.__kbc28Refetch(); return Promise.resolve(); } };
        }
        if (globalThis.__kbc28Mode === "ready") {
          return { isPending: false, isError: false, data: { items: [], total: 2 }, refetch: () => { globalThis.__kbc28Refetch(); return Promise.resolve(); } };
        }
        return { isPending: true, isError: false, refetch: () => Promise.resolve() };
      }
      export function useConfigDetail(resourceId) {
        if (globalThis.__kbc28Mode === "error") {
          return { isPending: false, isError: true, refetch: () => { globalThis.__kbc28Refetch(); return Promise.resolve(); } };
        }
        if (globalThis.__kbc28Mode === "ready") {
          return {
            isPending: false,
            isError: false,
            data: resourceId === "komari_context" ? {
              resource_id: "komari_context",
              display_name: "Komari Context",
              config_source: "sqlite",
              fields: ["error_notify_enabled", "bot_nickname", "redis_db"],
              field_descriptions: {},
              field_metadata: {},
              sections: [],
              revision: 3,
              updated_at: "2026-11-29T10:00:00Z",
              values: { error_notify_enabled: false, bot_nickname: "小鞠测试", redis_db: 4 },
              field_states: {},
            } : {
              resource_id: "user_data",
              display_name: "User Data",
              config_source: "sqlite",
              fields: ["initial_favorability", "max_favorability_delta_per_reply"],
              field_descriptions: {},
              field_metadata: {},
              sections: [],
              revision: 2,
              updated_at: "2026-11-29T10:00:00Z",
              values: { initial_favorability: 10, max_favorability_delta_per_reply: 6 },
              field_states: {},
            },
            refetch: () => { globalThis.__kbc28Refetch(); return Promise.resolve(); },
          };
        }
        return { isPending: true, isError: false, refetch: () => Promise.resolve() };
      }
      export function patchConfigField() {
        return Promise.resolve({});
      }
      export function useUpdateConfigField() {
        return { mutateAsync: patchConfigField, isPending: false };
      }
    `);

    const constraintsUrl = loadTypeScriptModule(
      "src/lib/settings/constraints.ts",
      {
        "@/lib/settings/catalog": catalogUrl,
      },
    );
    const saveCoordinatorUrl = loadTypeScriptModule(
      "src/lib/settings/save-coordinator.ts",
      {
        "@/lib/hooks/use-config": mockUseConfigUrl,
        "@/lib/http/client": clientUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/lib/settings/constraints": constraintsUrl,
        "@/lib/settings/copy": copyUrl,
      },
    );
    const fieldStatusBadgesUrl = loadTypeScriptModule(
      "src/components/config/controls/field-status-badges.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        "@/lib/settings/copy": copyUrl,
        "@/lib/settings/save-coordinator": saveCoordinatorUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const colorFieldControlUrl = loadTypeScriptModule(
      "src/components/config/controls/color-field-control.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const rewriteRulesControlUrl = loadTypeScriptModule(
      "src/components/config/controls/rewrite-rules-control.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        "@/lib/settings/copy": copyUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const secretFieldControlUrl = loadTypeScriptModule(
      "src/components/config/controls/secret-field-control.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        "@/lib/hooks/use-config": mockUseConfigUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/lib/settings/copy": copyUrl,
        "@/lib/settings/save-coordinator": saveCoordinatorUrl,
        "@/components/config/cards/bot-basics-read-cards": botBasicsUrl,
        "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const stringListControlUrl = loadTypeScriptModule(
      "src/components/config/controls/string-list-control.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        "@/lib/settings/copy": copyUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const genericCardUrl = loadTypeScriptModule(
      "src/components/config/generic-settings-card.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        antd: antdStubUrl,
        "@/lib/async": asyncUrl,
        "@/lib/hooks/use-config": mockUseConfigUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/lib/settings/constraints": constraintsUrl,
        "@/lib/settings/copy": copyUrl,
        "@/lib/settings/save-coordinator": saveCoordinatorUrl,
        "@/components/config/controls/color-field-control": colorFieldControlUrl,
        "@/components/config/controls/field-status-badges": fieldStatusBadgesUrl,
        "@/components/config/controls/rewrite-rules-control":
          rewriteRulesControlUrl,
        "@/components/config/controls/secret-field-control":
          secretFieldControlUrl,
        "@/components/config/controls/string-list-control": stringListControlUrl,
        "@/components/config/cards/bot-basics-read-cards": botBasicsUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const botBasicsEditableUrl = loadTypeScriptModule(
      "src/components/config/cards/bot-basics-cards.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        "@/components/config/card-registry": toDataUrl(
          "export function registerSettingsCard() {}",
        ),
        "@/components/config/generic-settings-card": genericCardUrl,
      },
    );
    const registerAllUrl = toDataUrl(`
      import { registerBotBasicsCards } from ${JSON.stringify(botBasicsEditableUrl)};
      export function registerAllImplementedCards(register) {
        registerBotBasicsCards(register);
      }
    `);
    const registryUrl = loadTypeScriptModule(
      "src/components/config/card-registry.tsx",
      {},
    );
    const categorySwitchModalUrl = loadTypeScriptModule(
      "src/components/config/category-switch-modal.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        antd: antdStubUrl,
        "@/lib/async": asyncUrl,
        "@/lib/settings/copy": copyUrl,
      },
    );

    const configPageUrl = loadTypeScriptModule(
      "src/components/config/config-page.tsx",
      {
        react: reactHref,
        "react/jsx-runtime": jsxRuntimeHref,
        "@/lib/async": asyncUrl,
        "@/lib/hooks/use-config": mockUseConfigUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/lib/settings/copy": copyUrl,
        "@/components/config/card-registry": registryUrl,
        "@/components/config/category-switch-modal": categorySwitchModalUrl,
        "@/components/config/cards/bot-basics-read-cards": botBasicsUrl,
        "@/components/config/cards/register-all": registerAllUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );

    const { ConfigPage } = await import(configPageUrl);
    globalThis.__kbc28Refetch = () => {
      refetchCalls += 1;
    };

    globalThis.__kbc28Mode = "loading";
    const loadingHtml = renderToStaticMarkup(React.createElement(ConfigPage));
    assert.match(loadingHtml, /正在加载配置…/);

    globalThis.__kbc28Mode = "error";
    const errorHtml = renderToStaticMarkup(React.createElement(ConfigPage));
    assert.match(errorHtml, /配置加载失败。/);
    assert.match(errorHtml, /重新加载/);

    globalThis.__kbc28Mode = "ready";
    const readyHtml = renderToStaticMarkup(React.createElement(ConfigPage));
    assert.match(readyHtml, /<h1[^>]*>设置<\/h1>/);
    assert.match(readyHtml, /设置分类/);
    assert.match(readyHtml, /aria-label="设置大类"/);
    assert.doesNotMatch(readyHtml, /全部设置/);
    assert.match(readyHtml, /小鞠测试/);
    assert.match(readyHtml, /value="4"/);
    assert.match(readyHtml, /value="10"/);
    assert.match(readyHtml, /value="6"/);
    assert.equal(refetchCalls, 0);
    void mockMode;
  });
});
