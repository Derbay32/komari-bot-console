import { after, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

import {
  capturedMutations,
  capturedQueries,
  configureQueryClient,
  resetCapturedHooks,
} from "./react-query-stub.mjs";
import { loadTypeScriptModule, toDataUrl } from "./typescript-modules.mjs";

const HOOKS_RELATIVE_PATH = "src/lib/hooks/use-agent-bindings.ts";
const CARD_RELATIVE_PATH = "src/components/config/cards/agent-bindings-card.tsx";

const queryStubUrl = new URL("./react-query-stub.mjs", import.meta.url).href;
const asyncUrl = loadTypeScriptModule("src/lib/async.ts");
const clientUrl = loadTypeScriptModule("src/lib/http/client.ts");
const auditUrl = loadTypeScriptModule("src/lib/http/audit.ts");
const copyUrl = loadTypeScriptModule("src/lib/settings/copy.ts");
const catalogUrl = loadTypeScriptModule("src/lib/settings/catalog.ts", {
  "./copy": copyUrl,
});
const registryUrl = loadTypeScriptModule(
  "src/components/config/card-registry.tsx",
  {},
);
const cssStubUrl = toDataUrl(
  "export default new Proxy({}, { get: (_t, k) => String(k) });",
);
const reactUrl = new URL("../../node_modules/react/index.js", import.meta.url)
  .href;
const jsxRuntimeUrl = import.meta.resolve("react/jsx-runtime");

const originalFetch = globalThis.fetch;
let fetchHandler = () =>
  new Response(JSON.stringify({}), {
    headers: { "content-type": "application/json" },
    status: 200,
  });
let requests = [];
let cacheStore = new Map();
let invalidatedKeys = [];

function keySignature(queryKey) {
  return JSON.stringify(queryKey);
}

beforeEach(() => {
  requests = [];
  cacheStore = new Map();
  invalidatedKeys = [];
  resetCapturedHooks();
  configureQueryClient({
    setQueryData: (queryKey, data) => {
      cacheStore.set(keySignature(queryKey), data);
    },
    invalidateQueries: ({ queryKey }) => {
      invalidatedKeys.push(queryKey);
      return Promise.resolve();
    },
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

function loadHooksModule() {
  assert.equal(
    existsSync(new URL(`../../${HOOKS_RELATIVE_PATH}`, import.meta.url)),
    true,
    `${HOOKS_RELATIVE_PATH} must exist`,
  );
  const hooksUrl = loadTypeScriptModule(HOOKS_RELATIVE_PATH, {
    "@tanstack/react-query": queryStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/http/audit": auditUrl,
    "@/lib/http/client": clientUrl,
  });
  return import(hooksUrl);
}

function loadCardModule({ hooksModuleUrl, customReactUrl, customJsxUrl } = {}) {
  assert.equal(
    existsSync(new URL(`../../${CARD_RELATIVE_PATH}`, import.meta.url)),
    true,
    `${CARD_RELATIVE_PATH} must exist`,
  );
  const resolvedHooksUrl =
    hooksModuleUrl ??
    loadTypeScriptModule(HOOKS_RELATIVE_PATH, {
      "@tanstack/react-query": queryStubUrl,
      "@/lib/async": asyncUrl,
      "@/lib/http/audit": auditUrl,
      "@/lib/http/client": clientUrl,
    });

  const cardUrl = loadTypeScriptModule(CARD_RELATIVE_PATH, {
    react: customReactUrl ?? reactUrl,
    "react/jsx-runtime": customJsxUrl ?? jsxRuntimeUrl,
    "@/lib/async": asyncUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/hooks/use-agent-bindings": resolvedHooksUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/lib/settings/copy": copyUrl,
    "@/components/config/card-registry": registryUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  });
  return import(cardUrl);
}

describe("KBC-34 agent binding API hooks", () => {
  it("reads chat and summary bindings independently via v2 endpoints with no-store", async () => {
    const hooksMod = await loadHooksModule();

    fetchHandler = (req) => {
      if (req.url.endsWith("/api/v2/komari-agent/bindings/chat")) {
        return new Response(
          JSON.stringify({
            kind: "chat",
            provider: "openai",
            model: "gpt-4.1",
            reasoningEffort: "medium",
            etag: "chat-etag-1",
          }),
          { headers: { "content-type": "application/json" }, status: 200 },
        );
      }
      if (req.url.endsWith("/api/v2/komari-agent/bindings/summary")) {
        return new Response(
          JSON.stringify({
            kind: "summary",
            provider: "anthropic",
            model: "claude-sonnet-4-5",
            reasoningEffort: null,
            etag: "summary-etag-1",
          }),
          { headers: { "content-type": "application/json" }, status: 200 },
        );
      }
      return new Response(JSON.stringify({ detail: "not found" }), {
        headers: { "content-type": "application/json" },
        status: 404,
      });
    };

    hooksMod.useAgentBinding("chat");
    hooksMod.useAgentBinding("summary");
    assert.equal(capturedQueries.length, 2);
    assert.notEqual(
      keySignature(capturedQueries[0].queryKey),
      keySignature(capturedQueries[1].queryKey),
    );

    const chatData = await capturedQueries[0].queryFn();
    const summaryData = await capturedQueries[1].queryFn();

    assert.equal(requests.length, 2);
    assert.equal(
      requests[0].url,
      "/api/proxy/api/v2/komari-agent/bindings/chat",
    );
    assert.equal(requests[0].cache, "no-store");
    assert.equal(
      requests[1].url,
      "/api/proxy/api/v2/komari-agent/bindings/summary",
    );
    assert.equal(requests[1].cache, "no-store");

    assert.deepEqual(chatData, {
      kind: "chat",
      provider: "openai",
      model: "gpt-4.1",
      reasoningEffort: "medium",
      etag: "chat-etag-1",
    });
    assert.deepEqual(summaryData, {
      kind: "summary",
      provider: "anthropic",
      model: "claude-sonnet-4-5",
      reasoningEffort: null,
      etag: "summary-etag-1",
    });
  });

  it("puts full binding payload with strong If-Match, audit headers without config values, retry: false, and isolated cache update", async () => {
    const hooksMod = await loadHooksModule();

    const initialSummary = {
      kind: "summary",
      provider: "anthropic",
      model: "claude-sonnet-4-5",
      reasoningEffort: null,
      etag: "summary-etag-1",
    };
    const summaryKey = hooksMod.agentBindingQueryKey("summary");
    const chatKey = hooksMod.agentBindingQueryKey("chat");
    cacheStore.set(keySignature(summaryKey), initialSummary);

    fetchHandler = (req) => {
      if (
        req.method === "PUT" &&
        req.url.endsWith("/api/v2/komari-agent/bindings/chat")
      ) {
        return new Response(
          JSON.stringify({
            kind: "chat",
            provider: "deepseek-main",
            model: "deepseek-reasoner",
            reasoningEffort: null,
            etag: "chat-etag-2",
          }),
          { headers: { "content-type": "application/json" }, status: 200 },
        );
      }
      return new Response(JSON.stringify({}), {
        headers: { "content-type": "application/json" },
        status: 500,
      });
    };

    const mutation = hooksMod.useUpdateAgentBinding();
    assert.equal(capturedMutations.length, 1);
    assert.equal(capturedMutations[0].retry, false);

    const variables = {
      kind: "chat",
      etag: "chat-etag-1",
      auditReason: "更新聊天模型绑定",
      data: {
        provider: "deepseek-main",
        model: "deepseek-reasoner",
        reasoningEffort: null,
      },
    };
    const updated = await mutation.mutateAsync(variables);
    capturedMutations[0].onSuccess?.(updated, variables);

    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, "PUT");
    assert.equal(
      requests[0].url,
      "/api/proxy/api/v2/komari-agent/bindings/chat",
    );
    assert.equal(requests[0].cache, "no-store");
    assert.equal(requests[0].headers.get("if-match"), '"chat-etag-1"');

    const rawReason = requests[0].headers.get("x-komari-change-reason");
    assert.ok(rawReason && rawReason.length > 0);
    const decodedReason = Buffer.from(rawReason, "latin1").toString("utf8");
    assert.doesNotMatch(decodedReason, /deepseek-main/);
    assert.doesNotMatch(decodedReason, /deepseek-reasoner/);
    assert.ok(requests[0].headers.get("x-request-id"));

    assert.deepEqual(JSON.parse(requests[0].body), {
      provider: "deepseek-main",
      model: "deepseek-reasoner",
      reasoningEffort: null,
    });

    assert.deepEqual(cacheStore.get(keySignature(chatKey)), updated);
    assert.deepEqual(cacheStore.get(keySignature(summaryKey)), initialSummary);
    assert.deepEqual(invalidatedKeys, [chatKey]);
  });
});

describe("KBC-34 agent binding validation", () => {
  it("validates provider, model, and reasoningEffort according to contract", async () => {
    const cardMod = await loadCardModule();

    const validNoEffort = cardMod.validateAgentBindingDraft({
      provider: "openai-main-1",
      model: "gpt-4.1-mini",
      reasoningEffort: "   ",
    });
    assert.deepEqual(validNoEffort, {
      ok: true,
      value: {
        provider: "openai-main-1",
        model: "gpt-4.1-mini",
        reasoningEffort: null,
      },
    });

    const validWithEffort = cardMod.validateAgentBindingDraft({
      provider: "a",
      model: "claude-sonnet-4-5",
      reasoningEffort: "  high  ",
    });
    assert.deepEqual(validWithEffort, {
      ok: true,
      value: {
        provider: "a",
        model: "claude-sonnet-4-5",
        reasoningEffort: "high",
      },
    });

    const validMaxEffort = cardMod.validateAgentBindingDraft({
      provider: "a".repeat(64),
      model: "m".repeat(128),
      reasoningEffort: "e".repeat(32),
    });
    assert.equal(validMaxEffort.ok, true);

    for (const badProvider of [
      "",
      "   ",
      "OpenAI",
      "1openai",
      "-openai",
      "open_ai",
      "open ai",
      "a".repeat(65),
    ]) {
      const result = cardMod.validateAgentBindingDraft({
        provider: badProvider,
        model: "gpt-4o",
        reasoningEffort: "",
      });
      assert.equal(
        result.ok,
        false,
        `provider "${badProvider}" should be rejected`,
      );
      assert.ok(result.errors.provider);
    }

    for (const badModel of [
      "",
      "   ",
      "gpt 4o",
      "gpt\n4o",
      "gpt\u00004o",
      "m".repeat(129),
    ]) {
      const result = cardMod.validateAgentBindingDraft({
        provider: "openai",
        model: badModel,
        reasoningEffort: "",
      });
      assert.equal(result.ok, false, `model "${badModel}" should be rejected`);
      assert.ok(result.errors.model);
    }

    const badEffort = cardMod.validateAgentBindingDraft({
      provider: "openai",
      model: "gpt-4o",
      reasoningEffort: "e".repeat(33),
    });
    assert.equal(badEffort.ok, false);
    assert.ok(badEffort.errors.reasoningEffort);
  });
});

describe("KBC-34 agent binding cards rendering and isolated stateful behavior", () => {
  it("registers both cards and renders chat and summary with HindSight notice", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(reactUrl);
    const catalogMod = await import(catalogUrl);
    const registryMod = await import(registryUrl);

    const mockHooksUrl = toDataUrl(`
      export function useAgentBinding(kind) {
        if (kind === "chat") {
          return {
            isPending: false,
            isError: false,
            isFetching: false,
            data: {
              kind: "chat",
              provider: "openai",
              model: "gpt-4.1",
              reasoningEffort: "medium",
              etag: "etag-chat-1",
            },
            refetch: () => Promise.resolve({ isError: false }),
          };
        }
        return {
          isPending: false,
          isError: false,
          isFetching: false,
          data: {
            kind: "summary",
            provider: "anthropic",
            model: "claude-sonnet-4-5",
            reasoningEffort: null,
            etag: "etag-summary-1",
          },
          refetch: () => Promise.resolve({ isError: false }),
        };
      }
      export function useUpdateAgentBinding() {
        return { isPending: false, mutateAsync: () => Promise.resolve({}) };
      }
    `);

    const cardMod = await loadCardModule({ hooksModuleUrl: mockHooksUrl });
    cardMod.registerAgentBindingCards();

    const chatRenderer = registryMod.getRegisteredSettingsCard(
      "agent-binding-chat",
    );
    const summaryRenderer = registryMod.getRegisteredSettingsCard(
      "agent-binding-summary",
    );
    assert.ok(chatRenderer);
    assert.ok(summaryRenderer);

    const chatMeta = catalogMod.SETTINGS_CARDS.find(
      (c) => c.id === "agent-binding-chat",
    );
    const summaryMeta = catalogMod.SETTINGS_CARDS.find(
      (c) => c.id === "agent-binding-summary",
    );

    const chatHtml = renderToStaticMarkup(
      React.createElement(() =>
        chatRenderer({
          card: chatMeta,
          detailsByResourceId: {},
          registerDraftController: () => () => {},
        }),
      ),
    );
    assert.match(chatHtml, /data-card-id="agent-binding-chat"/);
    assert.match(chatHtml, /聊天模型/);
    assert.match(chatHtml, /为聊天回复指定模型。/);
    assert.match(chatHtml, /data-field-key="agent\.bindings\.chat\.provider"/);
    assert.match(chatHtml, /value="openai"/);
    assert.match(chatHtml, /value="gpt-4\.1"/);
    assert.match(chatHtml, /value="medium"/);
    assert.match(chatHtml, /data-save-card-id="agent-binding-chat"/);
    assert.match(chatHtml, /保存/);

    const summaryHtml = renderToStaticMarkup(
      React.createElement(() =>
        summaryRenderer({
          card: summaryMeta,
          detailsByResourceId: {},
          registerDraftController: () => () => {},
        }),
      ),
    );
    assert.match(summaryHtml, /data-card-id="agent-binding-summary"/);
    assert.match(summaryHtml, /总结模型/);
    assert.match(summaryHtml, /为群聊总结指定模型。/);
    assert.match(
      summaryHtml,
      /该功能与记忆功能无关。如果你要配置记忆功能的模型与思考强度，请到你部署的 HindSight 中进行配置。/,
    );
    assert.match(
      summaryHtml,
      /data-field-key="agent\.bindings\.summary\.provider"/,
    );
    assert.match(summaryHtml, /value="anthropic"/);
    assert.match(summaryHtml, /value="claude-sonnet-4-5"/);
    assert.match(summaryHtml, /data-save-card-id="agent-binding-summary"/);

    // Loading and load-error rendering states
    const stateMockHooksUrl = toDataUrl(`
      export function useAgentBinding(kind) {
        if (kind === "chat") {
          return {
            isPending: true,
            isError: false,
            isFetching: true,
            data: undefined,
            refetch: () => Promise.resolve({ isError: false }),
          };
        }
        return {
          isPending: false,
          isError: true,
          isFetching: false,
          error: new Error("load error"),
          data: undefined,
          refetch: () => Promise.resolve({ isError: true }),
        };
      }
      export function useUpdateAgentBinding() {
        return { isPending: true, mutateAsync: () => Promise.resolve({}) };
      }
    `);

    const stateCardMod = await loadCardModule({
      hooksModuleUrl: stateMockHooksUrl,
    });
    const chatLoadingHtml = renderToStaticMarkup(
      React.createElement(stateCardMod.AgentBindingCard, {
        kind: "chat",
        registerDraftController: () => () => {},
      }),
    );
    assert.match(chatLoadingHtml, /正在加载配置…/);

    const summaryErrorHtml = renderToStaticMarkup(
      React.createElement(stateCardMod.AgentBindingCard, {
        kind: "summary",
        registerDraftController: () => () => {},
      }),
    );
    assert.match(summaryErrorHtml, /配置加载失败。/);
    assert.match(summaryErrorHtml, /重新加载/);
  });

  it("handles independent drafts, 409 conflict, 422 validation, 401 expiry, unknown outcome, and explicit failure without cross-overwrite", async () => {
    const clientMod = await import(clientUrl);

    const harnessCode = `
      let activeInstance = null;
      export function __setActiveInstance(instance) {
        activeInstance = instance;
      }
      export function createHookInstance() {
        return {
          states: [],
          cursor: 0,
          cleanups: [],
          effects: [],
        };
      }
      export function runWithInstance(instance, fn) {
        const prev = activeInstance;
        activeInstance = instance;
        instance.cursor = 0;
        try {
          const result = fn();
          for (const effect of instance.effects.splice(0)) {
            const cleanup = effect();
            if (typeof cleanup === "function") {
              instance.cleanups.push(cleanup);
            }
          }
          return result;
        } finally {
          activeInstance = prev;
        }
      }
      export function useState(initial) {
        const inst = activeInstance;
        const idx = inst.cursor++;
        if (!(idx in inst.states)) {
          inst.states[idx] = typeof initial === "function" ? initial() : initial;
        }
        const setState = (updater) => {
          inst.states[idx] =
            typeof updater === "function" ? updater(inst.states[idx]) : updater;
        };
        return [inst.states[idx], setState];
      }
      export function useCallback(fn) {
        return fn;
      }
      export function useMemo(fn) {
        return fn();
      }
      export function useEffect(fn) {
        const inst = activeInstance;
        inst.effects.push(fn);
      }
      export function Fragment({ children }) {
        return children;
      }
    `;
    const customReactUrl = toDataUrl(harnessCode);
    const customJsxUrl = toDataUrl(`
      export const Fragment = Symbol.for("react.fragment");
      export function jsx(type, props) {
        return { type, props };
      }
      export const jsxs = jsx;
    `);

    const serverState = {
      chat: {
        kind: "chat",
        provider: "openai",
        model: "gpt-4.1",
        reasoningEffort: "medium",
        etag: "chat-v1",
      },
      summary: {
        kind: "summary",
        provider: "anthropic",
        model: "claude-sonnet-4-5",
        reasoningEffort: null,
        etag: "summary-v1",
      },
    };
    let nextMutationBehavior = null;
    const putCalls = [];

    globalThis.__kbc34TestState = {
      serverState,
      putCalls,
      setMutationBehavior(fn) {
        nextMutationBehavior = fn;
      },
      getMutationBehavior() {
        return nextMutationBehavior;
      },
    };

    const mockHooksUrl = toDataUrl(`
      export function useAgentBinding(kind) {
        return {
          isPending: false,
          isError: false,
          isFetching: false,
          data: globalThis.__kbc34TestState.serverState[kind],
          refetch: async () => ({
            isError: false,
            data: globalThis.__kbc34TestState.serverState[kind],
          }),
        };
      }
      export function useUpdateAgentBinding() {
        return {
          isPending: false,
          mutateAsync: async (vars) => {
            globalThis.__kbc34TestState.putCalls.push(vars);
            const behavior = globalThis.__kbc34TestState.getMutationBehavior();
            if (behavior) {
              return behavior(vars);
            }
            const next = {
              kind: vars.kind,
              provider: vars.data.provider,
              model: vars.data.model,
              reasoningEffort: vars.data.reasoningEffort ?? null,
              etag: vars.kind + "-v2",
            };
            globalThis.__kbc34TestState.serverState[vars.kind] = next;
            return next;
          },
        };
      }
    `);

    const customReactMod = await import(customReactUrl);
    const catalogMod = await import(catalogUrl);
    const cardMod = await loadCardModule({
      hooksModuleUrl: mockHooksUrl,
      customReactUrl,
      customJsxUrl,
    });

    const controllers = new Map();
    const registerDraftController = (controller) => {
      controllers.set(controller.cardId, controller);
      return () => {};
    };

    const chatMeta = catalogMod.SETTINGS_CARDS.find(
      (c) => c.id === "agent-binding-chat",
    );
    const summaryMeta = catalogMod.SETTINGS_CARDS.find(
      (c) => c.id === "agent-binding-summary",
    );

    const chatInst = customReactMod.createHookInstance();
    const summaryInst = customReactMod.createHookInstance();

    const renderChat = () =>
      customReactMod.runWithInstance(chatInst, () =>
        cardMod.AgentBindingCard({
          kind: "chat",
          card: chatMeta,
          detailsByResourceId: {},
          registerDraftController,
        }),
      );
    const renderSummary = () =>
      customReactMod.runWithInstance(summaryInst, () =>
        cardMod.AgentBindingCard({
          kind: "summary",
          card: summaryMeta,
          detailsByResourceId: {},
          registerDraftController,
        }),
      );

    function findInputs(node, out = []) {
      if (!node || typeof node !== "object") return out;
      if (Array.isArray(node)) {
        for (const item of node) findInputs(item, out);
        return out;
      }
      if (node.type === "input" && node.props) {
        out.push(node.props);
      }
      if (node.props?.children) {
        findInputs(node.props.children, out);
      }
      return out;
    }

    function extractText(node) {
      if (node === null || node === undefined || typeof node === "boolean") {
        return "";
      }
      if (typeof node === "string" || typeof node === "number") {
        return String(node);
      }
      if (Array.isArray(node)) {
        return node.map(extractText).join("");
      }
      if (typeof node === "object") {
        if (typeof node.type === "function") {
          return extractText(node.type(node.props ?? {}));
        }
        return extractText(node.props?.children);
      }
      return "";
    }

    let chatTree = renderChat();
    let summaryTree = renderSummary();

    assert.equal(controllers.get("agent-binding-chat").isDirty, false);
    assert.equal(controllers.get("agent-binding-summary").isDirty, false);

    // Edit summary draft independently
    let summaryInputs = findInputs(summaryTree);
    summaryInputs[0].onChange({ target: { value: "openrouter" } });
    summaryInputs[1].onChange({ target: { value: "qwen-plus" } });
    summaryTree = renderSummary();

    // Edit chat draft independently
    let chatInputs = findInputs(chatTree);
    chatInputs[1].onChange({ target: { value: "gpt-4.1-mini" } });
    chatInputs[2].onChange({ target: { value: "   " } });
    chatTree = renderChat();

    assert.equal(controllers.get("agent-binding-chat").isDirty, true);
    assert.equal(controllers.get("agent-binding-summary").isDirty, true);

    // Save chat only; summary draft must remain untouched!
    const chatSaved = await controllers.get("agent-binding-chat").save();
    assert.equal(chatSaved, true);
    chatTree = renderChat();
    summaryTree = renderSummary();

    assert.equal(putCalls.length, 1);
    assert.equal(putCalls[0].kind, "chat");
    assert.equal(putCalls[0].etag, "chat-v1");
    assert.deepEqual(putCalls[0].data, {
      provider: "openai",
      model: "gpt-4.1-mini",
      reasoningEffort: null,
    });
    assert.equal(controllers.get("agent-binding-chat").isDirty, false);
    assert.equal(controllers.get("agent-binding-summary").isDirty, true);
    assert.equal(findInputs(summaryTree)[0].value, "openrouter");
    assert.equal(findInputs(summaryTree)[1].value, "qwen-plus");
    assert.match(extractText(chatTree), /已保存当前配置/);

    // Save summary independently using its own ETag and non-empty reasoningEffort
    summaryInputs = findInputs(summaryTree);
    summaryInputs[2].onChange({ target: { value: "  high  " } });
    summaryTree = renderSummary();
    const summarySaved = await controllers.get("agent-binding-summary").save();
    assert.equal(summarySaved, true);
    summaryTree = renderSummary();
    assert.equal(putCalls.length, 2);
    assert.equal(putCalls[1].kind, "summary");
    assert.equal(putCalls[1].etag, "summary-v1");
    assert.deepEqual(putCalls[1].data, {
      provider: "openrouter",
      model: "qwen-plus",
      reasoningEffort: "high",
    });
    assert.equal(controllers.get("agent-binding-summary").isDirty, false);
    assert.match(extractText(summaryTree), /已保存当前配置/);

    // Invalid input rejection: should not call PUT and should preserve draft
    chatInputs = findInputs(chatTree);
    chatInputs[0].onChange({ target: { value: "INVALID_PROVIDER" } });
    chatTree = renderChat();
    const invalidOk = await controllers.get("agent-binding-chat").save();
    assert.equal(invalidOk, false);
    assert.equal(putCalls.length, 2);
    chatTree = renderChat();
    assert.equal(findInputs(chatTree)[0].value, "INVALID_PROVIDER");
    assert.match(extractText(chatTree), /提供者标识/);

    // Fix provider and test 409 revision_conflict preserving draft
    chatInputs = findInputs(chatTree);
    chatInputs[0].onChange({ target: { value: "openai" } });
    chatTree = renderChat();
    globalThis.__kbc34TestState.setMutationBehavior(() => {
      throw new clientMod.ApiError(409, {
        detail: { code: "revision_conflict", message: "conflict" },
      });
    });
    const conflictOk = await controllers.get("agent-binding-chat").save();
    assert.equal(conflictOk, false);
    chatTree = renderChat();
    assert.equal(findInputs(chatTree)[0].value, "openai");
    assert.equal(findInputs(chatTree)[1].value, "gpt-4.1-mini");
    assert.match(extractText(chatTree), /配置已被其他操作修改。/);

    // 422 invalid binding preserves draft
    globalThis.__kbc34TestState.setMutationBehavior(() => {
      throw new clientMod.ApiError(422, {
        detail: [{ loc: ["body", "model"], msg: "模型未在提供方目录中注册" }],
      });
    });
    const unprocessableOk = await controllers.get("agent-binding-chat").save();
    assert.equal(unprocessableOk, false);
    chatTree = renderChat();
    assert.equal(findInputs(chatTree)[1].value, "gpt-4.1-mini");
    assert.match(extractText(chatTree), /模型未在提供方目录中注册/);
    assert.match(extractText(chatTree), /保存失败。/);

    // Unknown outcome (504) preserves draft
    globalThis.__kbc34TestState.setMutationBehavior(() => {
      throw new clientMod.ApiError(504, { detail: "timeout" });
    });
    const unknownOk = await controllers.get("agent-binding-chat").save();
    assert.equal(unknownOk, false);
    chatTree = renderChat();
    assert.equal(findInputs(chatTree)[1].value, "gpt-4.1-mini");
    assert.match(extractText(chatTree), /保存结果未知/);
    assert.match(extractText(chatTree), /无法确认保存结果。/);

    // 401 session expired preserves draft
    globalThis.__kbc34TestState.setMutationBehavior(() => {
      throw new clientMod.ApiError(401, { code: "CONSOLE_UNAUTHENTICATED" });
    });
    const expiredOk = await controllers.get("agent-binding-chat").save();
    assert.equal(expiredOk, false);
    chatTree = renderChat();
    assert.equal(findInputs(chatTree)[1].value, "gpt-4.1-mini");
    assert.match(extractText(chatTree), /登录已失效。/);

    // Explicit failure (500) preserves draft
    globalThis.__kbc34TestState.setMutationBehavior(() => {
      throw new clientMod.ApiError(500, { detail: "internal error" });
    });
    const failedOk = await controllers.get("agent-binding-chat").save();
    assert.equal(failedOk, false);
    chatTree = renderChat();
    assert.equal(findInputs(chatTree)[1].value, "gpt-4.1-mini");
    assert.match(extractText(chatTree), /保存失败。/);

    // Discard restores summary draft back to server baseline
    summaryInputs = findInputs(summaryTree);
    summaryInputs[0].onChange({ target: { value: "temporary-provider" } });
    summaryTree = renderSummary();
    assert.equal(controllers.get("agent-binding-summary").isDirty, true);
    controllers.get("agent-binding-summary").discard();
    summaryTree = renderSummary();
    assert.equal(controllers.get("agent-binding-summary").isDirty, false);
    assert.equal(findInputs(summaryTree)[0].value, "openrouter");
    assert.equal(findInputs(summaryTree)[1].value, "qwen-plus");
    assert.equal(findInputs(summaryTree)[2].value, "high");

    delete globalThis.__kbc34TestState;
  });
});
