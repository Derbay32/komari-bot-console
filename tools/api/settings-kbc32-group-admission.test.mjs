import { after, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  capturedMutations,
  capturedQueries,
  configureQueryClient,
  resetCapturedHooks,
} from "./react-query-stub.mjs";
import { loadTypeScriptModule } from "./typescript-modules.mjs";

const queryStubUrl = new URL("./react-query-stub.mjs", import.meta.url).href;
const asyncUrl = loadTypeScriptModule("src/lib/async.ts");
const clientUrl = loadTypeScriptModule("src/lib/http/client.ts");
const auditUrl = loadTypeScriptModule("src/lib/http/audit.ts");
const copyUrl = loadTypeScriptModule("src/lib/settings/copy.ts");

const originalFetch = globalThis.fetch;
let fetchHandler = () =>
  new Response(JSON.stringify({}), {
    headers: { "content-type": "application/json" },
    status: 200,
  });
let requests = [];
let invalidatedKeys = [];
let setQueryDataCalls = [];

beforeEach(() => {
  requests = [];
  invalidatedKeys = [];
  setQueryDataCalls = [];
  resetCapturedHooks();
  configureQueryClient({
    invalidateQueries: (arg) => {
      invalidatedKeys.push(arg.queryKey);
      return Promise.resolve();
    },
    setQueryData: (key, value) => {
      setQueryDataCalls.push({ key, value });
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

function loadHookModule() {
  const hookUrl = loadTypeScriptModule("src/lib/hooks/use-group-admission.ts", {
    "@tanstack/react-query": queryStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/http/audit": auditUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/settings/copy": copyUrl,
  });
  return import(hookUrl);
}

describe("KBC-32 group admission hooks and API contract", () => {
  it("fetches GET /api/v2/group-admission/policy and /status with no-store", async () => {
    const mod = await loadHookModule();

    fetchHandler = (req) => {
      if (req.url.endsWith("/api/v2/group-admission/policy")) {
        return new Response(
          JSON.stringify({
            policy: { mode: "whitelist", group_ids: [10001, 20002] },
            revision: 7,
            updated_at: "2026-11-29T11:00:00Z",
          }),
          {
            headers: {
              "content-type": "application/json",
              etag: '"7"',
            },
            status: 200,
          },
        );
      }

      return new Response(
        JSON.stringify({
          status: "degraded",
          effective_revision: 6,
          configured_revision: 7,
          problem_code: "snapshot_publish_failed",
        }),
        { headers: { "content-type": "application/json" }, status: 200 },
      );
    };

    mod.useGroupAdmissionPolicy();
    mod.useGroupAdmissionStatus();
    assert.equal(capturedQueries.length, 2);

    const policy = await capturedQueries[0].queryFn();
    const status = await capturedQueries[1].queryFn();

    assert.equal(requests.length, 2);
    assert.equal(requests[0].url, "/api/proxy/api/v2/group-admission/policy");
    assert.equal(requests[0].cache, "no-store");
    assert.equal(requests[1].url, "/api/proxy/api/v2/group-admission/status");
    assert.equal(requests[1].cache, "no-store");

    assert.deepEqual(policy.policy, {
      mode: "whitelist",
      group_ids: [10001, 20002],
    });
    assert.equal(policy.revision, 7);
    assert.equal(policy.etag, '"7"');
    assert.equal(status.status, "degraded");
    assert.equal(status.effective_revision, 6);
    assert.equal(status.configured_revision, 7);
    assert.equal(status.problem_code, "snapshot_publish_failed");
  });

  it("validates positive integer group IDs and rejects invalid values before PUT", async () => {
    const mod = await loadHookModule();

    const valid = mod.parseGroupIdsDraft([" 12345 ", "", "67890", "12345", "   "]);
    assert.equal(valid.ok, true);
    assert.deepEqual(valid.groupIds, [12345, 67890]);

    for (const bad of ["0", "-100", "12.5", "abc", "0123", "9007199254740992"]) {
      const result = mod.parseGroupIdsDraft(["12345", bad]);
      assert.equal(result.ok, false, `Expected "${bad}" to fail validation`);
      assert.equal(typeof result.errors[1], "string");
    }

    await assert.rejects(
      mod.putGroupAdmissionPolicy({
        mode: "blacklist",
        group_ids: [0, -1],
        revision: 3,
      }),
    );
    assert.equal(requests.length, 0);
  });

  it("sends full-object PUT with strong If-Match, retry: false, and safe audit headers", async () => {
    const mod = await loadHookModule();

    fetchHandler = () =>
      new Response(
        JSON.stringify({
          policy: { mode: "blacklist", group_ids: [555666, 777888] },
          revision: 8,
          updated_at: "2026-11-29T11:10:00Z",
        }),
        {
          headers: {
            "content-type": "application/json",
            etag: '"8"',
          },
          status: 200,
        },
      );

    mod.useUpdateGroupAdmissionPolicy();
    assert.equal(capturedMutations.length, 1);
    assert.equal(capturedMutations[0].retry, false);

    const updated = await capturedMutations[0].mutationFn({
      mode: "blacklist",
      group_ids: [555666, 777888, 555666],
      revision: 7,
      changedFields: ["mode", "group_ids"],
    });

    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, "PUT");
    assert.equal(requests[0].url, "/api/proxy/api/v2/group-admission/policy");
    assert.equal(requests[0].cache, "no-store");
    assert.equal(requests[0].headers.get("if-match"), '"7"');
    assert.ok(requests[0].headers.get("x-request-id")?.startsWith("web-admission-"));

    const rawReason = requests[0].headers.get("x-komari-change-reason") ?? "";
    const decodedReason = Buffer.from(rawReason, "latin1").toString("utf8");
    assert.match(decodedReason, /群聊放行/);
    assert.match(decodedReason, /名单模式/);
    assert.match(decodedReason, /群聊名单/);
    assert.doesNotMatch(decodedReason, /555666|777888|blacklist|whitelist|黑名单|白名单/);

    assert.deepEqual(JSON.parse(requests[0].body), {
      mode: "blacklist",
      group_ids: [555666, 777888],
    });
    assert.equal(updated.revision, 8);

    capturedMutations[0].onSuccess(updated);
    assert.equal(setQueryDataCalls.length, 1);
    assert.deepEqual(invalidatedKeys, [mod.GROUP_ADMISSION_STATUS_QUERY_KEY]);

    invalidatedKeys = [];
    const { ApiError } = await import(clientUrl);
    capturedMutations[0].onError(
      new ApiError(503, { detail: { code: "snapshot_publish_failed" } }),
    );
    assert.deepEqual(invalidatedKeys, [
      mod.GROUP_ADMISSION_POLICY_QUERY_KEY,
      mod.GROUP_ADMISSION_STATUS_QUERY_KEY,
    ]);
  });

  it("classifies 409 conflict, 503 snapshot_publish_failed, 401 session expired, and unknown outcome", async () => {
    const mod = await loadHookModule();
    const { ApiError } = await import(clientUrl);
    const { SETTINGS_TEXT_COPY } = await import(copyUrl);

    const conflict = mod.classifyGroupAdmissionSaveError(
      new ApiError(409, { detail: { code: "revision_conflict" } }),
    );
    assert.equal(conflict.kind, "revision_conflict");
    assert.equal(conflict.message, SETTINGS_TEXT_COPY["save.revision-conflict"]);

    const publishFailed = mod.classifyGroupAdmissionSaveError(
      new ApiError(503, {
        detail: {
          code: "snapshot_publish_failed",
          configured_revision: 9,
          effective_revision: 8,
        },
      }),
    );
    assert.equal(publishFailed.kind, "snapshot_publish_failed");
    assert.equal(publishFailed.persisted, true);
    assert.equal(publishFailed.configuredRevision, 9);
    assert.equal(publishFailed.message, SETTINGS_TEXT_COPY["group-admission.publish-failed"]);

    const expired = mod.classifyGroupAdmissionSaveError(
      new ApiError(401, { code: "CONSOLE_UNAUTHENTICATED" }),
    );
    assert.equal(expired.kind, "session_expired");
    assert.equal(expired.message, SETTINGS_TEXT_COPY["save.session-expired"]);

    const unknown = mod.classifyGroupAdmissionSaveError(new TypeError("network failed"));
    assert.equal(unknown.kind, "unknown");
    assert.equal(unknown.title, SETTINGS_TEXT_COPY["save.unknown"]);
    assert.equal(unknown.message, SETTINGS_TEXT_COPY["save.unknown-message"]);

    const generic = mod.classifyGroupAdmissionSaveError(
      new ApiError(422, { detail: "bad input" }),
    );
    assert.equal(generic.kind, "failed");
    assert.equal(generic.message, SETTINGS_TEXT_COPY["save.failed"]);
  });
});

describe("KBC-32 reusable controls", () => {
  it("renders SegmentedControl with role=radiogroup, aria attributes, and keyboard arrow navigation", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(
      new URL("../../node_modules/react/index.js", import.meta.url).href
    );
    const cssStubUrl =
      "data:text/javascript;base64," +
      Buffer.from("export default new Proxy({}, { get: (_t, k) => String(k) });").toString(
        "base64",
      );

    const segmentedUrl = loadTypeScriptModule(
      "src/components/config/controls/segmented-control.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const { SegmentedControl, getNextSegmentedOptionIndex } = await import(segmentedUrl);

    const options = [
      { value: "blacklist", label: "黑名单" },
      { value: "whitelist", label: "白名单" },
    ];

    const html = renderToStaticMarkup(
      React.createElement(SegmentedControl, {
        name: "mode",
        value: "whitelist",
        options,
        ariaLabelledBy: "mode-label",
        ariaDescribedBy: "mode-help",
        onChange: () => {},
      }),
    );

    assert.match(html, /role="radiogroup"/);
    assert.match(html, /aria-labelledby="mode-label"/);
    assert.match(html, /aria-describedby="mode-help"/);
    assert.match(html, /class="segmented"/);
    assert.match(html, /class="segment"/);
    assert.match(html, /class="segmentLabel"/);
    assert.match(html, /value="blacklist"/);
    assert.match(html, /<input[^>]*checked[^>]*value="whitelist"/);

    assert.equal(getNextSegmentedOptionIndex(options, 0, "ArrowRight"), 1);
    assert.equal(getNextSegmentedOptionIndex(options, 1, "ArrowRight"), 0);
    assert.equal(getNextSegmentedOptionIndex(options, 0, "ArrowLeft"), 1);
    assert.equal(getNextSegmentedOptionIndex(options, 1, "ArrowUp"), 0);
    assert.equal(getNextSegmentedOptionIndex(options, 0, "ArrowDown"), 1);
    assert.equal(getNextSegmentedOptionIndex(options, 0, "Tab"), null);
  });

  it("renders StringListControl with stable unique row IDs, ARIA labels, and add/remove/error support", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(
      new URL("../../node_modules/react/index.js", import.meta.url).href
    );
    const cssStubUrl =
      "data:text/javascript;base64," +
      Buffer.from("export default new Proxy({}, { get: (_t, k) => String(k) });").toString(
        "base64",
      );

    const listUrl = loadTypeScriptModule(
      "src/components/config/controls/string-list-control.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/lib/settings/copy": copyUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const {
      StringListControl,
      toStringListItems,
      createStringListItem,
      appendStringListItem,
      removeStringListItem,
      updateStringListItem,
    } = await import(listUrl);

    const items = toStringListItems(["10001", "20002"]);
    assert.equal(items.length, 2);
    assert.notEqual(items[0].id, items[1].id);
    assert.notEqual(items[0].id, "0");
    assert.notEqual(items[1].id, "1");

    const updated = updateStringListItem(items, items[1].id, "30003");
    assert.equal(updated[0].id, items[0].id);
    assert.equal(updated[1].id, items[1].id);
    assert.equal(updated[1].value, "30003");

    const afterRemove = removeStringListItem(updated, items[0].id);
    assert.equal(afterRemove.length, 1);
    assert.equal(afterRemove[0].id, items[1].id);

    const afterAdd = appendStringListItem(afterRemove, "");
    assert.equal(afterAdd.length, 2);
    assert.equal(afterAdd[0].id, items[1].id);
    assert.notEqual(afterAdd[1].id, items[1].id);
    assert.notEqual(createStringListItem().id, createStringListItem().id);

    const htmlDefaultAdd = renderToStaticMarkup(
      React.createElement(StringListControl, {
        fieldLabel: "群聊名单",
        items: afterAdd,
        ariaLabelledBy: "groups-label",
        ariaDescribedBy: "groups-help",
        rowErrors: { [afterAdd[1].id]: "群号必须为正整数。" },
        onChange: () => {},
      }),
    );

    assert.match(htmlDefaultAdd, /aria-label="群聊名单第1行"/);
    assert.match(htmlDefaultAdd, /aria-label="移除第1行"/);
    assert.match(htmlDefaultAdd, /aria-label="群聊名单第2行"/);
    assert.match(htmlDefaultAdd, /aria-label="移除第2行"/);
    assert.match(htmlDefaultAdd, /aria-invalid="true"/);
    assert.match(htmlDefaultAdd, /群号必须为正整数。/);
    assert.match(htmlDefaultAdd, />添加条目</);

    const htmlG07Add = renderToStaticMarkup(
      React.createElement(StringListControl, {
        fieldLabel: "轮盘文案",
        items: [],
        addLabel: "＋ 添加文案",
        onChange: () => {},
      }),
    );
    assert.match(htmlG07Add, />＋ 添加文案</);
  });
});

describe("KBC-32 group admission card rendering and state transitions", () => {
  it("registers group-admission card and renders loading, error, empty-list warning in both modes, and runtime status", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(
      new URL("../../node_modules/react/index.js", import.meta.url).href
    );
    const cssStubUrl =
      "data:text/javascript;base64," +
      Buffer.from("export default new Proxy({}, { get: (_t, k) => String(k) });").toString(
        "base64",
      );

    const registryUrl = loadTypeScriptModule(
      "src/components/config/card-registry.tsx",
      {},
    );
    const catalogUrl = loadTypeScriptModule("src/lib/settings/catalog.ts", {
      "./copy": copyUrl,
    });
    const segmentedUrl = loadTypeScriptModule(
      "src/components/config/controls/segmented-control.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const listUrl = loadTypeScriptModule(
      "src/components/config/controls/string-list-control.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/lib/settings/copy": copyUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );

    const mockUseGroupAdmissionUrl =
      "data:text/javascript;base64," +
      Buffer.from(
        `
        import { parseGroupIdsDraft, classifyGroupAdmissionSaveError } from ${JSON.stringify(
          loadTypeScriptModule("src/lib/hooks/use-group-admission.ts", {
            "@tanstack/react-query": queryStubUrl,
            "@/lib/async": asyncUrl,
            "@/lib/http/audit": auditUrl,
            "@/lib/http/client": clientUrl,
            "@/lib/settings/copy": copyUrl,
          }),
        )};
        export { parseGroupIdsDraft, classifyGroupAdmissionSaveError };
        export function useGroupAdmissionPolicy() {
          return globalThis.__kbc32PolicyState;
        }
        export function useGroupAdmissionStatus() {
          return globalThis.__kbc32StatusState;
        }
        export function useUpdateGroupAdmissionPolicy() {
          return {
            isPending: false,
            mutateAsync: async () => {
              throw new Error("not used in static render");
            },
          };
        }
        `,
      ).toString("base64");

    const cardUrl = loadTypeScriptModule(
      "src/components/config/cards/group-admission-card.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/lib/async": asyncUrl,
        "@/lib/hooks/use-group-admission": mockUseGroupAdmissionUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/lib/settings/copy": copyUrl,
        "@/components/config/card-registry": registryUrl,
        "@/components/config/controls/segmented-control": segmentedUrl,
        "@/components/config/controls/string-list-control": listUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );

    const { registerGroupAdmissionCard, GroupAdmissionCard } = await import(cardUrl);
    const { getRegisteredSettingsCard } = await import(registryUrl);
    const { getCardsForCategory } = await import(catalogUrl);
    const cardMeta = getCardsForCategory("C01").find((c) => c.id === "group-admission");
    assert.ok(cardMeta);

    registerGroupAdmissionCard();
    const renderer = getRegisteredSettingsCard("group-admission");
    assert.equal(typeof renderer, "function");

    // 1. Loading state
    globalThis.__kbc32PolicyState = {
      isPending: true,
      isError: false,
      data: undefined,
      refetch: () => Promise.resolve(),
    };
    globalThis.__kbc32StatusState = {
      isPending: true,
      isError: false,
      data: undefined,
      refetch: () => Promise.resolve(),
    };
    const loadingHtml = renderToStaticMarkup(
      React.createElement(GroupAdmissionCard, { card: cardMeta }),
    );
    assert.match(loadingHtml, /群聊放行/);
    assert.match(loadingHtml, /正在加载配置…/);

    // 2. Error state
    globalThis.__kbc32PolicyState = {
      isPending: false,
      isError: true,
      data: undefined,
      refetch: () => Promise.resolve(),
    };
    const errorHtml = renderToStaticMarkup(
      React.createElement(GroupAdmissionCard, { card: cardMeta }),
    );
    assert.match(errorHtml, /配置加载失败。/);
    assert.match(errorHtml, /重新加载/);

    // 3. Empty list warning in blacklist mode, no fake enable switch
    globalThis.__kbc32PolicyState = {
      isPending: false,
      isError: false,
      data: {
        policy: { mode: "blacklist", group_ids: [] },
        revision: 3,
        updated_at: "2026-11-29T11:00:00Z",
      },
      refetch: () => Promise.resolve(),
    };
    globalThis.__kbc32StatusState = {
      isPending: false,
      isError: false,
      data: {
        status: "ready",
        effective_revision: 3,
        configured_revision: 3,
        problem_code: null,
      },
      refetch: () => Promise.resolve(),
    };
    const emptyBlacklistHtml = renderToStaticMarkup(
      renderer({
        card: cardMeta,
        detailsByResourceId: {},
        registerDraftController: () => () => {},
      }),
    );
    assert.match(emptyBlacklistHtml, /名单为空时，两种模式都允许所有群聊。/);
    assert.match(emptyBlacklistHtml, /role="radiogroup"/);
    assert.doesNotMatch(emptyBlacklistHtml, /role="switch"/);

    // 4. Empty list warning in whitelist mode too
    globalThis.__kbc32PolicyState = {
      ...globalThis.__kbc32PolicyState,
      data: {
        policy: { mode: "whitelist", group_ids: [] },
        revision: 4,
        updated_at: "2026-11-29T11:05:00Z",
      },
    };
    const emptyWhitelistHtml = renderToStaticMarkup(
      React.createElement(GroupAdmissionCard, { card: cardMeta }),
    );
    assert.match(emptyWhitelistHtml, /名单为空时，两种模式都允许所有群聊。/);

    // 5. Populated list + degraded runtime status hides empty-list notice and distinguishes persisted vs effective
    globalThis.__kbc32PolicyState = {
      ...globalThis.__kbc32PolicyState,
      data: {
        policy: { mode: "whitelist", group_ids: [123456, 789012] },
        revision: 5,
        updated_at: "2026-11-29T11:10:00Z",
      },
    };
    globalThis.__kbc32StatusState = {
      isPending: false,
      isError: false,
      data: {
        status: "degraded",
        effective_revision: 4,
        configured_revision: 5,
        problem_code: "snapshot_publish_failed",
      },
      refetch: () => Promise.resolve(),
    };
    const degradedHtml = renderToStaticMarkup(
      React.createElement(GroupAdmissionCard, { card: cardMeta }),
    );
    assert.match(degradedHtml, /value="123456"/);
    assert.match(degradedHtml, /value="789012"/);
    assert.match(degradedHtml, /尚未生效/);
    assert.match(degradedHtml, /v5/);
    assert.match(degradedHtml, /v4/);
    assert.doesNotMatch(degradedHtml, /data-copy-id="group-admission\.empty-list"/);
  });

  it("isolates dirty draft from query refetches and handles validation, 200, 409, 503, 401, and unknown outcomes", async () => {
    const cssStubUrl =
      "data:text/javascript;base64," +
      Buffer.from("export default new Proxy({}, { get: (_t, k) => String(k) });").toString(
        "base64",
      );
    const registryUrl = loadTypeScriptModule(
      "src/components/config/card-registry.tsx",
      {},
    );
    const catalogUrl = loadTypeScriptModule("src/lib/settings/catalog.ts", {
      "./copy": copyUrl,
    });
    const segmentedUrl = loadTypeScriptModule(
      "src/components/config/controls/segmented-control.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const listUrl = loadTypeScriptModule(
      "src/components/config/controls/string-list-control.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/lib/settings/copy": copyUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );
    const hookUrl = loadTypeScriptModule("src/lib/hooks/use-group-admission.ts", {
      "@tanstack/react-query": queryStubUrl,
      "@/lib/async": asyncUrl,
      "@/lib/http/audit": auditUrl,
      "@/lib/http/client": clientUrl,
      "@/lib/settings/copy": copyUrl,
    });
    const cardUrl = loadTypeScriptModule(
      "src/components/config/cards/group-admission-card.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/lib/async": asyncUrl,
        "@/lib/hooks/use-group-admission": hookUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/lib/settings/copy": copyUrl,
        "@/components/config/card-registry": registryUrl,
        "@/components/config/controls/segmented-control": segmentedUrl,
        "@/components/config/controls/string-list-control": listUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );

    const cardMod = await import(cardUrl);
    const listMod = await import(listUrl);
    const { ApiError } = await import(clientUrl);
    const { SETTINGS_TEXT_COPY } = await import(copyUrl);

    const serverV7 = {
      policy: { mode: "blacklist", group_ids: [10001] },
      revision: 7,
      updated_at: "2026-11-29T11:00:00Z",
    };
    const serverV9 = {
      policy: { mode: "whitelist", group_ids: [99999] },
      revision: 9,
      updated_at: "2026-11-29T11:20:00Z",
    };

    // Dirty draft stays isolated when server refetches v9
    const dirtyDraft = {
      baseRevision: 7,
      basePolicy: serverV7.policy,
      mode: "whitelist",
      items: listMod.toStringListItems(["10001", "20002"]),
    };
    const resolvedDirty = cardMod.resolveEffectiveGroupAdmissionDraft(
      serverV9,
      dirtyDraft,
    );
    assert.equal(resolvedDirty.isDirty, true);
    assert.equal(resolvedDirty.revision, 7);
    assert.equal(resolvedDirty.mode, "whitelist");
    assert.deepEqual(
      resolvedDirty.items.map((i) => i.value),
      ["10001", "20002"],
    );

    // Invalid group ID blocks PUT and reports row error
    const invalidDraft = {
      baseRevision: 7,
      basePolicy: serverV7.policy,
      mode: "blacklist",
      items: listMod.toStringListItems(["10001", "not-a-number"]),
    };
    let putCalls = 0;
    let lastFeedback = null;
    let currentOverride = invalidDraft;

    const invalidOk = await cardMod.executeGroupAdmissionSave({
      snapshot: serverV7,
      draftOverride: currentOverride,
      setDraftOverride: (next) => {
        currentOverride = next;
      },
      setFeedback: (next) => {
        lastFeedback = next;
      },
      mutateAsync: async () => {
        putCalls += 1;
        return serverV9;
      },
    });
    assert.equal(invalidOk, false);
    assert.equal(putCalls, 0);
    assert.equal(lastFeedback.kind, "validation_error");
    assert.equal(typeof lastFeedback.rowErrors[invalidDraft.items[1].id], "string");

    // 409 revision_conflict preserves draft and baseline revision
    currentOverride = dirtyDraft;
    const conflictOk = await cardMod.executeGroupAdmissionSave({
      snapshot: serverV7,
      draftOverride: currentOverride,
      setDraftOverride: (next) => {
        currentOverride = next;
      },
      setFeedback: (next) => {
        lastFeedback = next;
      },
      mutateAsync: async () => {
        throw new ApiError(409, { detail: { code: "revision_conflict" } });
      },
    });
    assert.equal(conflictOk, false);
    assert.equal(lastFeedback.kind, "revision_conflict");
    assert.equal(lastFeedback.message, SETTINGS_TEXT_COPY["save.revision-conflict"]);
    assert.equal(currentOverride.baseRevision, 7);
    assert.deepEqual(
      currentOverride.items.map((i) => i.value),
      ["10001", "20002"],
    );

    // 503 snapshot_publish_failed treats as persisted and updates baseline/revision when configured_revision is known
    const publishFailedOk = await cardMod.executeGroupAdmissionSave({
      snapshot: serverV7,
      draftOverride: currentOverride,
      setDraftOverride: (next) => {
        currentOverride = next;
      },
      setFeedback: (next) => {
        lastFeedback = next;
      },
      mutateAsync: async () => {
        throw new ApiError(503, {
          detail: {
            code: "snapshot_publish_failed",
            configured_revision: 8,
            effective_revision: 7,
          },
        });
      },
    });
    assert.equal(publishFailedOk, false);
    assert.equal(lastFeedback.kind, "snapshot_publish_failed");
    assert.equal(lastFeedback.persisted, true);
    assert.equal(
      lastFeedback.message,
      SETTINGS_TEXT_COPY["group-admission.publish-failed"],
    );
    assert.equal(currentOverride.baseRevision, 8);
    assert.deepEqual(currentOverride.basePolicy, {
      mode: "whitelist",
      group_ids: [10001, 20002],
    });
    assert.equal(
      cardMod.resolveEffectiveGroupAdmissionDraft(serverV7, currentOverride).isDirty,
      false,
    );

    // 503 snapshot_publish_failed without configured_revision keeps honest baseline revision
    currentOverride = dirtyDraft;
    const publishFailedNoRevOk = await cardMod.executeGroupAdmissionSave({
      snapshot: serverV7,
      draftOverride: currentOverride,
      setDraftOverride: (next) => {
        currentOverride = next;
      },
      setFeedback: (next) => {
        lastFeedback = next;
      },
      mutateAsync: async () => {
        throw new ApiError(503, {
          detail: { code: "snapshot_publish_failed" },
        });
      },
    });
    assert.equal(publishFailedNoRevOk, false);
    assert.equal(lastFeedback.kind, "snapshot_publish_failed");
    assert.equal(lastFeedback.persisted, true);
    assert.equal(currentOverride.baseRevision, 7);
    assert.deepEqual(currentOverride.basePolicy, serverV7.policy);

    // 401 session expired & unknown outcome preserve draft
    currentOverride = dirtyDraft;
    const expiredOk = await cardMod.executeGroupAdmissionSave({
      snapshot: serverV7,
      draftOverride: currentOverride,
      setDraftOverride: (next) => {
        currentOverride = next;
      },
      setFeedback: (next) => {
        lastFeedback = next;
      },
      mutateAsync: async () => {
        throw new ApiError(401, { code: "CONSOLE_UNAUTHENTICATED" });
      },
    });
    assert.equal(expiredOk, false);
    assert.equal(lastFeedback.kind, "session_expired");
    assert.equal(lastFeedback.message, SETTINGS_TEXT_COPY["save.session-expired"]);
    assert.equal(currentOverride, dirtyDraft);

    const unknownOk = await cardMod.executeGroupAdmissionSave({
      snapshot: serverV7,
      draftOverride: currentOverride,
      setDraftOverride: (next) => {
        currentOverride = next;
      },
      setFeedback: (next) => {
        lastFeedback = next;
      },
      mutateAsync: async () => {
        throw new ApiError(504, { detail: "timeout" });
      },
    });
    assert.equal(unknownOk, false);
    assert.equal(lastFeedback.kind, "unknown");
    assert.equal(lastFeedback.title, SETTINGS_TEXT_COPY["save.unknown"]);
    assert.equal(lastFeedback.message, SETTINGS_TEXT_COPY["save.unknown-message"]);
    assert.equal(currentOverride, dirtyDraft);

    // 200 success clears override & shows G17/G18
    const successOk = await cardMod.executeGroupAdmissionSave({
      snapshot: serverV7,
      draftOverride: currentOverride,
      setDraftOverride: (next) => {
        currentOverride = next;
      },
      setFeedback: (next) => {
        lastFeedback = next;
      },
      mutateAsync: async (payload) => {
        assert.equal(payload.revision, 7);
        assert.equal(payload.mode, "whitelist");
        assert.deepEqual(payload.group_ids, [10001, 20002]);
        return {
          policy: { mode: "whitelist", group_ids: [10001, 20002] },
          revision: 8,
          updated_at: "2026-11-29T11:30:00Z",
        };
      },
    });
    assert.equal(successOk, true);
    assert.equal(currentOverride, null);
    assert.equal(lastFeedback.kind, "saved");
    assert.equal(lastFeedback.title, SETTINGS_TEXT_COPY.G17);
    assert.equal(lastFeedback.message, SETTINGS_TEXT_COPY.G18);
  });
});
