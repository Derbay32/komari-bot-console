import { after, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  capturedMutations,
  capturedQueries,
  configureQueryClient,
  resetCapturedHooks,
} from "./react-query-stub.mjs";
import { loadTypeScriptModule, toDataUrl } from "./typescript-modules.mjs";

const queryStubUrl = new URL("./react-query-stub.mjs", import.meta.url).href;
const reactUrl = new URL("../../node_modules/react/index.js", import.meta.url).href;
const jsxRuntimeUrl = import.meta.resolve("react/jsx-runtime");
const asyncUrl = loadTypeScriptModule("src/lib/async.ts");
const clientUrl = loadTypeScriptModule("src/lib/http/client.ts");
const auditUrl = loadTypeScriptModule("src/lib/http/audit.ts");
const copyUrl = loadTypeScriptModule("src/lib/settings/copy.ts");
const cssStubUrl = toDataUrl(
  "export default new Proxy({}, { get: (_t, k) => String(k) });",
);
const catalogUrl = loadTypeScriptModule("src/lib/settings/catalog.ts", {
  "./copy": copyUrl,
});
const registryUrl = loadTypeScriptModule("src/components/config/card-registry.tsx", {});
const botBasicsUrl = loadTypeScriptModule(
  "src/components/config/cards/bot-basics-read-cards.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/settings/copy": copyUrl,
    "@/lib/settings/catalog": catalogUrl,
    "@/components/config/settings.module.css": cssStubUrl,
  },
);

const originalFetch = globalThis.fetch;
const invalidations = [];
const setQueryDataCalls = [];
const queryClient = {
  invalidateQueries({ queryKey }) {
    invalidations.push(queryKey);
    return Promise.resolve();
  },
  setQueryData(queryKey, data) {
    setQueryDataCalls.push({ queryKey, data });
  },
};

let fetchHandler = () => jsonResponse({});
let requests = [];

function jsonResponse(payload, status = 200, headers = {}) {
  return new Response(JSON.stringify(payload), {
    headers: { "content-type": "application/json", ...headers },
    status,
  });
}

beforeEach(() => {
  requests = [];
  invalidations.length = 0;
  setQueryDataCalls.length = 0;
  resetCapturedHooks();
  configureQueryClient(queryClient);
  fetchHandler = () => jsonResponse({});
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

async function loadModules(hookOverrides = {}) {
  const hooksUrl = loadTypeScriptModule("src/lib/hooks/use-agent-providers.ts", {
    "@tanstack/react-query": queryStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/http/audit": auditUrl,
    "@/lib/http/client": clientUrl,
  });
  const cardUrl = loadTypeScriptModule(
    "src/components/config/cards/agent-provider-card.tsx",
    {
      react: reactUrl,
      "react/jsx-runtime": jsxRuntimeUrl,
      "@/lib/async": asyncUrl,
      "@/lib/http/client": clientUrl,
      "@/lib/hooks/use-agent-providers": hookOverrides.hooksUrl ?? hooksUrl,
      "@/lib/settings/copy": copyUrl,
      "@/components/config/card-registry": registryUrl,
      "@/components/config/cards/bot-basics-read-cards": botBasicsUrl,
      "@/components/config/settings.module.css": cssStubUrl,
    },
  );
  const [hooksMod, cardMod, copyMod, registryMod] = await Promise.all([
    import(hooksUrl),
    import(cardUrl),
    import(copyUrl),
    import(registryUrl),
  ]);
  return { hooksMod, cardMod, copyMod, registryMod };
}

describe("KBC-33 agent provider hooks", () => {
  it("reads providers list, provider detail, and credential with no-store", async () => {
    const { hooksMod } = await loadModules();
    fetchHandler = (req) => {
      if (req.url === "/api/proxy/api/v2/komari-agent/providers") {
        return jsonResponse({
          items: [
            {
              provider: "deepseek",
              api: "openai-completions",
              baseURL: "https://api.deepseek.com/v1",
              displayName: "DeepSeek",
              models: [{ id: "deepseek-chat", name: "DeepSeek Chat" }],
            },
          ],
          protocols: ["openai-completions", "openai-responses", "anthropic-messages"],
          etag: "prov-list-1",
        });
      }
      if (req.url === "/api/proxy/api/v2/komari-agent/providers/deepseek") {
        return jsonResponse({
          provider: "deepseek",
          api: "openai-completions",
          baseURL: "https://api.deepseek.com/v1",
          displayName: "DeepSeek",
          models: [{ id: "deepseek-chat", name: "DeepSeek Chat" }],
          etag: "prov-detail-1",
        });
      }
      if (req.url === "/api/proxy/api/v2/komari-agent/providers/deepseek/credential") {
        return jsonResponse({
          provider: "deepseek",
          configured: true,
          source: "sqlite",
          writable: true,
          etag: "cred-1",
        });
      }
      throw new Error(`Unexpected request: ${req.url}`);
    };

    hooksMod.useAgentProviders();
    hooksMod.useAgentProviderDetail("deepseek");
    hooksMod.useAgentProviderCredential("deepseek");
    hooksMod.useAgentProviderDetail(null);

    assert.equal(capturedQueries.length, 4);
    assert.equal(capturedQueries[3].enabled, false);

    const list = await capturedQueries[0].queryFn();
    const detail = await capturedQueries[1].queryFn();
    const cred = await capturedQueries[2].queryFn();

    assert.equal(list.items.length, 1);
    assert.deepEqual(list.protocols, [
      "openai-completions",
      "openai-responses",
      "anthropic-messages",
    ]);
    assert.equal(detail.etag, "prov-detail-1");
    assert.equal(cred.configured, true);
    assert.equal(cred.writable, true);
    assert.equal(requests[0].cache, "no-store");
    assert.equal(requests[1].cache, "no-store");
    assert.equal(requests[2].cache, "no-store");
  });

  it("sends PUT provider and PUT credential with If-Match, audit headers without secret leakage, and retry: false", async () => {
    const { hooksMod } = await loadModules();
    fetchHandler = (req) => {
      if (req.method === "PUT" && req.url.endsWith("/providers/my-provider")) {
        return jsonResponse({
          provider: "my-provider",
          api: "openai-completions",
          baseURL: "https://api.example.com/v1",
          displayName: "My Provider",
          models: [{ id: "m1" }],
          etag: "prov-etag-2",
        });
      }
      if (req.method === "PUT" && req.url.endsWith("/providers/my-provider/credential")) {
        return jsonResponse({
          provider: "my-provider",
          configured: true,
          source: "sqlite",
          writable: true,
          etag: "cred-etag-2",
        });
      }
      throw new Error(`Unexpected request: ${req.method} ${req.url}`);
    };

    const providerMutation = hooksMod.useUpdateAgentProvider();
    const credMutation = hooksMod.useUpdateAgentProviderCredential();

    assert.equal(capturedMutations[0].retry, false);
    assert.equal(capturedMutations[1].retry, false);

    const providerResult = await providerMutation.mutateAsync({
      provider: "my-provider",
      etag: "prov-etag-1",
      data: {
        api: "openai-completions",
        baseURL: "https://api.example.com/v1",
        displayName: "My Provider",
        models: [{ id: "m1" }],
      },
    });
    capturedMutations[0].onSuccess?.(providerResult, { provider: "my-provider" });

    const secretToken = "sk-super-secret-value-999";
    const credResult = await credMutation.mutateAsync({
      provider: "my-provider",
      etag: "cred-etag-1",
      value: secretToken,
    });
    capturedMutations[1].onSuccess?.(credResult, { provider: "my-provider" });

    assert.equal(requests[0].method, "PUT");
    assert.equal(requests[0].headers.get("if-match"), '"prov-etag-1"');
    assert.ok(requests[0].headers.get("x-komari-change-reason"));
    assert.ok(requests[0].headers.get("x-request-id"));

    assert.equal(requests[1].method, "PUT");
    assert.equal(requests[1].headers.get("if-match"), '"cred-etag-1"');
    const credAuditReason = requests[1].headers.get("x-komari-change-reason") ?? "";
    assert.ok(credAuditReason.length > 0);
    assert.equal(credAuditReason.includes(secretToken), false);
    assert.equal(JSON.parse(requests[1].body).value, secretToken);
    assert.ok(invalidations.length >= 1);
    assert.equal(setQueryDataCalls.length, 2);
  });
});

describe("KBC-33 agent provider card rendering & registration", () => {
  it("registers agent-provider card and renders provider, protocols, models, and credential status without ? or legacy note", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(reactUrl);

    const mockHookUrl = toDataUrl(`
      export function useAgentProviders() {
        return {
          isPending: false,
          isError: false,
          data: {
            items: [{
              provider: "openai-main",
              api: "openai-completions",
              baseURL: "https://api.example.com/v1",
              displayName: "主模型服务",
              models: [{
                id: "gpt-5",
                name: "GPT 5",
                contextWindow: 128000,
                maxTokens: 8192,
                input: ["text", "image"],
                reasoningEfforts: { off: null, low: "low", xhigh: "xhigh" },
              }],
            }],
            protocols: ["openai-completions", "openai-responses", "anthropic-messages"],
            etag: "list-1",
          },
          refetch: () => Promise.resolve(),
        };
      }
      export function useAgentProviderDetail() {
        return {
          isPending: false,
          isError: false,
          data: {
            provider: "openai-main",
            api: "openai-completions",
            baseURL: "https://api.example.com/v1",
            displayName: "主模型服务",
            models: [{
              id: "gpt-5",
              name: "GPT 5",
              contextWindow: 128000,
              maxTokens: 8192,
              input: ["text", "image"],
              reasoningEfforts: { off: null, low: "low", xhigh: "xhigh" },
            }],
            etag: "detail-1",
          },
          refetch: () => Promise.resolve(),
        };
      }
      export function useAgentProviderCredential() {
        return {
          isPending: false,
          isError: false,
          data: globalThis.__kbc33MockCredential ?? {
            provider: "openai-main",
            configured: true,
            source: "sqlite",
            writable: true,
            etag: "cred-1",
          },
          refetch: () => Promise.resolve(),
        };
      }
      export function useUpdateAgentProvider() {
        return { isPending: false, mutateAsync: async () => ({}) };
      }
      export function useUpdateAgentProviderCredential() {
        return { isPending: false, mutateAsync: async () => ({}) };
      }
    `);

    const { cardMod, registryMod } = await loadModules({ hooksUrl: mockHookUrl });
    cardMod.registerAgentProviderCard();
    const registered = registryMod.getRegisteredSettingsCard("agent-provider");
    assert.ok(registered);

    globalThis.__kbc33MockCredential = {
      provider: "openai-main",
      configured: true,
      source: "sqlite",
      writable: true,
      etag: "cred-1",
    };

    const html = renderToStaticMarkup(
      React.createElement(cardMod.AgentProviderCard, {
        registerDraftController: () => () => {},
      }),
    );

    assert.match(html, /LLM 模型提供方/);
    assert.match(html, /openai-main/);
    assert.match(html, /主模型服务/);
    assert.match(html, /https:\/\/api\.example\.com\/v1/);
    assert.match(html, /OpenAI Chat Completions/);
    assert.match(html, /OpenAI Responses/);
    assert.match(html, /Anthropic Messages/);
    assert.match(html, /已配置/);
    assert.match(html, /gpt-5/);
    assert.match(html, /GPT 5/);
    assert.match(html, /xhigh/);
    assert.match(html, /关闭思考/);
    assert.match(html, /data-model-row-id="model-row-/);
    assert.match(html, /data-reasoning-row-id="reasoning-row-/);
    assert.match(html, /name="model-row-\d+-reasoning-row-\d+-level"/);
    assert.doesNotMatch(html, /自动使用本卡片的提供者标识/);
    assert.doesNotMatch(html, />\s*\?\s*</);

    // Readonly credential state
    globalThis.__kbc33MockCredential = {
      provider: "openai-main",
      configured: true,
      source: "env",
      writable: false,
      etag: "cred-readonly",
    };
    const readonlyHtml = renderToStaticMarkup(
      React.createElement(cardMod.AgentProviderCard, {
        registerDraftController: () => () => {},
      }),
    );
    assert.match(readonlyHtml, /当前凭据来源不允许修改。/);
    assert.match(readonlyHtml, /type="password"[^>]*disabled|disabled[^>]*type="password"/);
  });

  it("renders provider.credential-unbound when no provider ID is configured", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(reactUrl);

    const emptyHookUrl = toDataUrl(`
      export function useAgentProviders() {
        return {
          isPending: false,
          isError: false,
          data: {
            items: [],
            protocols: ["openai-completions"],
            etag: "empty-list",
          },
          refetch: () => Promise.resolve(),
        };
      }
      export function useAgentProviderDetail() {
        return { isPending: false, isError: false, data: undefined, refetch: () => Promise.resolve() };
      }
      export function useAgentProviderCredential() {
        return { isPending: false, isError: false, data: undefined, refetch: () => Promise.resolve() };
      }
      export function useUpdateAgentProvider() {
        return { isPending: false, mutateAsync: async () => ({}) };
      }
      export function useUpdateAgentProviderCredential() {
        return { isPending: false, mutateAsync: async () => ({}) };
      }
    `);

    const { cardMod } = await loadModules({ hooksUrl: emptyHookUrl });
    const html = renderToStaticMarkup(
      React.createElement(cardMod.AgentProviderCard, {
        registerDraftController: () => () => {},
      }),
    );
    assert.match(html, /未填写提供者标识/);
    assert.match(html, /尚未添加模型/);
  });
});

describe("KBC-33 model identity, reasoningEfforts, validation, save & cancel semantics", () => {
  it("preserves stable unique model row IDs across add/expand/remove without cross-wiring", async () => {
    const { cardMod } = await loadModules();
    let draft = cardMod.providerDetailToDraft({
      provider: "p1",
      api: "openai-completions",
      baseURL: "https://api.example.com/v1",
      models: [
        { id: "m-first", name: "First", reasoningEfforts: { low: "low" } },
        { id: "m-second", name: "Second", reasoningEfforts: { high: "high" } },
      ],
    });

    const firstRowId = draft.models[0].rowId;
    const secondRowId = draft.models[1].rowId;
    assert.notEqual(firstRowId, secondRowId);

    // Expand second model
    draft = cardMod.toggleModelExpanded(draft, secondRowId);
    assert.equal(draft.models[1].expanded, true);

    // Remove first model -> second model moves to index 0 but keeps exact rowId & expanded state
    draft = cardMod.removeModelRow(draft, firstRowId);
    assert.equal(draft.models.length, 1);
    assert.equal(draft.models[0].rowId, secondRowId);
    assert.equal(draft.models[0].id, "m-second");
    assert.equal(draft.models[0].expanded, true);

    // Add a new model -> gets a brand new rowId distinct from removed firstRowId and secondRowId
    draft = cardMod.addModelRow(draft);
    assert.equal(draft.models.length, 2);
    const thirdRowId = draft.models[1].rowId;
    assert.notEqual(thirdRowId, firstRowId);
    assert.notEqual(thirdRowId, secondRowId);
  });

  it("faithfully distinguishes reasoningEfforts undefined, false, and non-empty ThinkingLevel map with off->null", async () => {
    const { cardMod } = await loadModules();
    const draft = cardMod.providerDetailToDraft({
      provider: "p1",
      api: "openai-completions",
      baseURL: "https://api.example.com/v1",
      models: [
        { id: "m-unset" },
        { id: "m-disabled", reasoningEfforts: false },
        {
          id: "m-map",
          reasoningEfforts: {
            off: null,
            minimal: "minimal",
            low: "low",
            medium: "medium",
            high: "high",
            xhigh: "xhigh",
            max: "max",
          },
        },
      ],
    });

    assert.equal(draft.models[0].reasoningMode, "unset");
    assert.equal(draft.models[1].reasoningMode, "disabled");
    assert.equal(draft.models[2].reasoningMode, "enabled");

    const built = cardMod.validateAndBuildProviderPutRequest(draft);
    assert.equal(built.ok, true);
    if (!built.ok) return;

    assert.equal("reasoningEfforts" in built.payload.models[0], false);
    assert.equal(built.payload.models[1].reasoningEfforts, false);
    assert.deepEqual(built.payload.models[2].reasoningEfforts, {
      off: null,
      minimal: "minimal",
      low: "low",
      medium: "medium",
      high: "high",
      xhigh: "xhigh",
      max: "max",
    });
  });

  it("validates provider ID, URL, models, integer bounds, and rejects invalid inputs", async () => {
    const { cardMod } = await loadModules();
    const invalidDraft = cardMod.providerDetailToDraft({
      provider: "1Invalid_ID",
      api: "openai-completions",
      baseURL: "https://user:pass@api.example.com/v1?foo=bar#hash",
      defaultContextWindow: 2147483648,
      models: [],
    });

    const res = cardMod.validateAndBuildProviderPutRequest(invalidDraft);
    assert.equal(res.ok, false);
    if (res.ok) return;
    assert.ok(res.errors.length >= 4);
  });

  it("skips credential PUT when secret is blank", async () => {
    const { cardMod } = await loadModules();
    const saved = cardMod.providerDetailToDraft({
      provider: "deepseek",
      api: "openai-completions",
      baseURL: "https://api.deepseek.com/v1",
      displayName: "DeepSeek",
      models: [{ id: "deepseek-chat" }],
    });
    const edited = { ...saved, displayName: "DeepSeek V2" };

    let providerCalls = 0;
    let credCalls = 0;
    const result = await cardMod.executeProviderCardSave({
      draft: edited,
      savedDraft: saved,
      isNewProvider: false,
      secretValue: "   ",
      credentialWritable: true,
      providerEtag: "etag-1",
      credentialEtag: "cred-1",
      saveProvider: async (input) => {
        providerCalls += 1;
        return { ...input.data, provider: input.provider, etag: "etag-2" };
      },
      saveCredential: async () => {
        credCalls += 1;
        return {
          provider: "deepseek",
          configured: true,
          writable: true,
          etag: "cred-2",
        };
      },
    });

    assert.equal(result.ok, true);
    assert.equal(providerCalls, 1);
    assert.equal(credCalls, 0);
    assert.equal(result.providerOutcome, "saved");
    assert.equal(result.credentialOutcome, "skipped");
  });

  it("handles cross-endpoint partial failure: keeps saved provider & preserves credential input", async () => {
    const { cardMod, copyMod } = await loadModules();
    const { ApiError } = await import(clientUrl);

    const saved = cardMod.providerDetailToDraft({
      provider: "deepseek",
      api: "openai-completions",
      baseURL: "https://api.deepseek.com/v1",
      displayName: "DeepSeek",
      models: [{ id: "deepseek-chat" }],
    });
    const edited = { ...saved, displayName: "DeepSeek Updated" };

    const result = await cardMod.executeProviderCardSave({
      draft: edited,
      savedDraft: saved,
      isNewProvider: false,
      secretValue: "sk-new-secret",
      credentialWritable: true,
      providerEtag: "etag-1",
      credentialEtag: "cred-1",
      saveProvider: async (input) => ({
        ...input.data,
        provider: input.provider,
        etag: "etag-2",
      }),
      saveCredential: async () => {
        throw new ApiError(500, { detail: "kms unavailable" }, "kms unavailable");
      },
    });

    assert.equal(result.ok, false);
    assert.equal(result.overallKind, "partial");
    assert.equal(result.providerOutcome, "saved");
    assert.equal(result.credentialOutcome, "failed");
    assert.equal(result.clearSecret, false);
    assert.equal(result.nextProviderEtag, "etag-2");
    assert.match(result.message, new RegExp(copyMod.SETTINGS_TEXT_COPY["save.partial"]));
  });

  it("clears secret input when credential PUT succeeds and blocks credential PUT when readonly", async () => {
    const { cardMod } = await loadModules();
    const saved = cardMod.providerDetailToDraft({
      provider: "deepseek",
      api: "openai-completions",
      baseURL: "https://api.deepseek.com/v1",
      models: [{ id: "deepseek-chat" }],
    });

    const successResult = await cardMod.executeProviderCardSave({
      draft: saved,
      savedDraft: saved,
      isNewProvider: false,
      secretValue: "sk-valid-secret",
      credentialWritable: true,
      providerEtag: "etag-1",
      credentialEtag: "cred-1",
      saveProvider: async () => {
        throw new Error("should not call provider PUT when provider unchanged");
      },
      saveCredential: async () => ({
        provider: "deepseek",
        configured: true,
        writable: true,
        etag: "cred-2",
      }),
    });

    assert.equal(successResult.ok, true);
    assert.equal(successResult.clearSecret, true);
    assert.equal(successResult.credentialOutcome, "saved");

    let credCalled = false;
    const readonlyResult = await cardMod.executeProviderCardSave({
      draft: saved,
      savedDraft: saved,
      isNewProvider: false,
      secretValue: "sk-should-not-send",
      credentialWritable: false,
      providerEtag: "etag-1",
      credentialEtag: "cred-1",
      saveProvider: async () => ({ ...saved, etag: "etag-1" }),
      saveCredential: async () => {
        credCalled = true;
        return { provider: "deepseek", configured: true, writable: false, etag: "cred-1" };
      },
    });

    assert.equal(credCalled, false);
    assert.equal(readonlyResult.ok, false);
    assert.equal(readonlyResult.clearSecret, false);
  });

  it("handles 409 conflict preserving drafts and supports cancel restoring fields & clearing secret", async () => {
    const { cardMod, copyMod } = await loadModules();
    const { ApiError } = await import(clientUrl);

    const saved = cardMod.providerDetailToDraft({
      provider: "deepseek",
      api: "openai-completions",
      baseURL: "https://api.deepseek.com/v1",
      displayName: "Saved Name",
      models: [{ id: "deepseek-chat" }],
    });
    const edited = { ...saved, displayName: "Edited Name" };

    let credCalled = false;
    const conflictResult = await cardMod.executeProviderCardSave({
      draft: edited,
      savedDraft: saved,
      isNewProvider: false,
      secretValue: "sk-unsaved",
      credentialWritable: true,
      providerEtag: "stale-etag",
      credentialEtag: "cred-1",
      saveProvider: async () => {
        throw new ApiError(409, { code: "revision_conflict" }, "conflict");
      },
      saveCredential: async () => {
        credCalled = true;
        return { provider: "deepseek", configured: true, writable: true, etag: "cred-2" };
      },
    });

    assert.equal(conflictResult.ok, false);
    assert.equal(conflictResult.overallKind, "conflict");
    assert.equal(conflictResult.clearSecret, false);
    assert.equal(conflictResult.credentialOutcome, "unsubmitted");
    assert.equal(credCalled, false);
    assert.match(conflictResult.message, /重新加载后再保存/);

    // Cancel helper restores saved normal fields & clears secret
    const cancelled = cardMod.createCancelState(saved);
    assert.equal(cancelled.draft.displayName, "Saved Name");
    assert.equal(cancelled.secretValue, "");
    assert.equal(cancelled.isEditing, false);
    assert.ok(copyMod.SETTINGS_TEXT_COPY["provider.cancel"]);
  });

  it("handles 401 session expiry, unknown outcome, and reasoningEfforts validation errors", async () => {
    const { cardMod, copyMod } = await loadModules();
    const { ApiError } = await import(clientUrl);

    const saved = cardMod.providerDetailToDraft({
      provider: "deepseek",
      api: "openai-completions",
      baseURL: "https://api.deepseek.com/v1",
      models: [{ id: "deepseek-chat" }],
    });
    const edited = { ...saved, displayName: "Next" };

    const expiredResult = await cardMod.executeProviderCardSave({
      draft: edited,
      savedDraft: saved,
      isNewProvider: false,
      secretValue: "sk-keep",
      credentialWritable: true,
      providerEtag: "etag-1",
      credentialEtag: "cred-1",
      saveProvider: async () => {
        throw new ApiError(401, { code: "CONSOLE_UNAUTHENTICATED" }, "unauthenticated");
      },
      saveCredential: async () => ({
        provider: "deepseek",
        configured: true,
        writable: true,
        etag: "cred-2",
      }),
    });
    assert.equal(expiredResult.ok, false);
    assert.equal(expiredResult.overallKind, "session-expired");
    assert.equal(expiredResult.clearSecret, false);
    assert.match(expiredResult.message, /登录已失效/);

    const unknownResult = await cardMod.executeProviderCardSave({
      draft: edited,
      savedDraft: saved,
      isNewProvider: false,
      secretValue: "",
      credentialWritable: true,
      providerEtag: "etag-1",
      credentialEtag: "cred-1",
      saveProvider: async () => {
        throw new ApiError(502, { detail: "bad gateway" }, "bad gateway");
      },
      saveCredential: async () => ({
        provider: "deepseek",
        configured: true,
        writable: true,
        etag: "cred-2",
      }),
    });
    assert.equal(unknownResult.ok, false);
    assert.equal(unknownResult.overallKind, "unknown");
    assert.match(unknownResult.message, new RegExp(copyMod.SETTINGS_TEXT_COPY["save.unknown"]));

    // Duplicate reasoning level & empty non-off value validation
    const dupReasoningDraft = {
      ...saved,
      models: [
        {
          ...saved.models[0],
          reasoningMode: "enabled",
          reasoningRows: [
            cardMod.createReasoningRowDraft("low", "low"),
            cardMod.createReasoningRowDraft("low", ""),
          ],
        },
      ],
    };
    const invalidReasoning = cardMod.validateAndBuildProviderPutRequest(dupReasoningDraft);
    assert.equal(invalidReasoning.ok, false);
  });
});
