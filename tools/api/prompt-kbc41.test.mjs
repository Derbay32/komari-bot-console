import { after, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { setImmediate as flushMacrotask } from "node:timers/promises";

import {
  capturedMutations,
  capturedQueries,
  configureQueryClient,
  resetCapturedHooks,
} from "./react-query-stub.mjs";
import { loadTypeScriptModule, toDataUrl } from "./typescript-modules.mjs";

const reactUrl = new URL("../../node_modules/react/index.js", import.meta.url).href;
const jsxRuntimeUrl = import.meta.resolve("react/jsx-runtime");
const queryStubUrl = new URL("./react-query-stub.mjs", import.meta.url).href;
const asyncUrl = loadTypeScriptModule("src/lib/async.ts");
const clientUrl = loadTypeScriptModule("src/lib/http/client.ts");
const errorUrl = loadTypeScriptModule("src/lib/http/error.ts", {
  "./client": clientUrl,
});
const auditUrl = loadTypeScriptModule("src/lib/http/audit.ts");
const copyUrl = loadTypeScriptModule("src/lib/settings/copy.ts");

const cssStubUrl = toDataUrl(
  "export default new Proxy({}, { get: (_t, k) => String(k) });",
);
const antdStubUrl = toDataUrl(`
  import React from ${JSON.stringify(reactUrl)};
  export const App = {
    useApp: () => ({
      notification: {
        success: (args) => { globalThis.__kbc41Notifications?.push({ type: "success", ...args }); },
        info: (args) => { globalThis.__kbc41Notifications?.push({ type: "info", ...args }); },
      },
      message: {
        success: () => {},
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

const catalogUrl = loadTypeScriptModule("src/lib/prompt/catalog.ts");
const validationUrl = loadTypeScriptModule("src/lib/prompt/validation.ts", {
  "@/lib/prompt/catalog": catalogUrl,
});
const usePromptsUrl = loadTypeScriptModule("src/lib/hooks/use-prompts.ts", {
  "@tanstack/react-query": queryStubUrl,
  "@/lib/async": asyncUrl,
  "@/lib/http/audit": auditUrl,
  "@/lib/http/client": clientUrl,
  "@/lib/prompt/catalog": catalogUrl,
});
const saveCoordinatorUrl = loadTypeScriptModule(
  "src/lib/prompt/save-coordinator.ts",
  {
    "@/lib/hooks/use-prompts": usePromptsUrl,
    "@/lib/http/client": clientUrl,
    "@/lib/prompt/catalog": catalogUrl,
    "@/lib/prompt/validation": validationUrl,
  },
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
const promptEditorFieldUrl = loadTypeScriptModule(
  "src/components/prompt/prompt-editor-field.tsx",
  {
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/prompt/validation": validationUrl,
    "@/components/prompt/prompt.module.css": cssStubUrl,
  },
);
const systemOnePreviewCardUrl = loadTypeScriptModule(
  "src/components/prompt/system-one-preview-card.tsx",
  {
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/components/prompt/prompt.module.css": cssStubUrl,
  },
);
const promptStatusControlsUrl = loadTypeScriptModule(
  "src/components/prompt/prompt-status-controls.tsx",
  {
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/prompt/save-coordinator": saveCoordinatorUrl,
    "@/components/prompt/prompt.module.css": cssStubUrl,
  },
);
const systemOneEditorUrl = loadTypeScriptModule(
  "src/components/prompt/system-one-editor.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    "@/lib/prompt/catalog": catalogUrl,
    "@/lib/prompt/save-coordinator": saveCoordinatorUrl,
    "@/lib/prompt/validation": validationUrl,
    "@/components/prompt/prompt-editor-field": promptEditorFieldUrl,
    "@/components/prompt/prompt-status-controls": promptStatusControlsUrl,
    "@/components/prompt/system-one-preview-card": systemOnePreviewCardUrl,
    "@/components/prompt/prompt.module.css": cssStubUrl,
  },
);
const promptPageUrl = loadTypeScriptModule(
  "src/components/prompt/prompt-page.tsx",
  {
    react: reactUrl,
    "react/jsx-runtime": jsxRuntimeUrl,
    antd: antdStubUrl,
    "@/lib/async": asyncUrl,
    "@/lib/hooks/use-prompts": usePromptsUrl,
    "@/lib/http/error": errorUrl,
    "@/lib/prompt/catalog": catalogUrl,
    "@/lib/prompt/save-coordinator": saveCoordinatorUrl,
    "@/lib/prompt/validation": validationUrl,
    "@/components/config/category-switch-modal": categorySwitchModalUrl,
    "@/components/prompt/prompt-editor-field": promptEditorFieldUrl,
    "@/components/prompt/prompt-status-controls": promptStatusControlsUrl,
    "@/components/prompt/system-one-editor": systemOneEditorUrl,
    "@/components/prompt/prompt.module.css": cssStubUrl,
  },
);

const catalogMod = await import(catalogUrl);
const validationMod = await import(validationUrl);
const promptHooks = await import(usePromptsUrl);
const saveMod = await import(saveCoordinatorUrl);
const previewMod = await import(systemOnePreviewCardUrl);
const systemOneEditorMod = await import(systemOneEditorUrl);
const promptEditorFieldMod = await import(promptEditorFieldUrl);
const promptPageMod = await import(promptPageUrl);
const { ApiError } = await import(clientUrl);
const React = await import(reactUrl);
const { renderToStaticMarkup } = await import(
  new URL("../../node_modules/react-dom/server.js", import.meta.url).href
);

const originalFetch = globalThis.fetch;
const invalidations = [];
const cacheWrites = [];
const queryClient = {
  invalidateQueries({ queryKey }) {
    invalidations.push(queryKey);
    return Promise.resolve();
  },
  setQueryData(queryKey, data) {
    cacheWrites.push({ queryKey, data });
  },
};

let fetchHandler = () => jsonResponse({});
let requests = [];

beforeEach(() => {
  requests = [];
  invalidations.length = 0;
  cacheWrites.length = 0;
  resetCapturedHooks();
  configureQueryClient(queryClient);
  fetchHandler = () => jsonResponse({});
  globalThis.fetch = async (input, init = {}) => {
    const request = {
      body: init.body,
      cache: init.cache,
      headers: new Headers(init.headers),
      method: init.method,
      url: String(input),
    };
    requests.push(request);
    return fetchHandler(request);
  };
});

after(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    headers: { "content-type": "application/json" },
    status,
  });
}

function decodeAuditReason(request) {
  const header = request.headers.get("x-komari-change-reason");
  assert.equal(typeof header, "string");
  return new TextDecoder().decode(
    Uint8Array.from(header, (ch) => ch.charCodeAt(0)),
  );
}

function makeSystemOneValues(overrides = {}) {
  return {
    role_description: "角色描述正文",
    reply_eligibility_instruction: "回应资格指令",
    reply_eligibility_criteria_required: "必须回应标准",
    reply_eligibility_criteria_optional: "可选参与标准",
    reply_eligibility_criteria_silent: "保持静默标准",
    retention_purpose_instruction: "保留用途指令",
    retention_purpose_criteria_candidate: "记忆候选标准",
    retention_purpose_criteria_noise: "普通噪声标准",
    summary_request_instruction: "群总结识别指令",
    summary_request_criteria_true: "触发总结标准",
    summary_request_criteria_false: "非总结请求标准",
    ...overrides,
  };
}

function makeSystemOneDetail(overrides = {}) {
  return {
    resource_id: "komari_decision",
    display_name: "System One 判定提示词",
    config_source: "sqlite",
    storage_key: "komari_prompt_komari_decision",
    file_path: null,
    fields: [...catalogMod.SYSTEM_ONE_FIELD_NAMES],
    values: makeSystemOneValues(),
    revision: 7,
    ...overrides,
  };
}

describe("KBC-41/KBC-43 Slice 1: prompt catalog, blank-only validation & v2 hooks", () => {
  it("reads DSH chat and summary prompts through v2 endpoints with isolated keys", async () => {
    fetchHandler = (req) => {
      if (req.url.endsWith("/api/v2/komari-agent/prompts/chat")) {
        return jsonResponse({ kind: "chat", value: "聊天提示词", etag: "etag-chat-1" });
      }
      return jsonResponse({ kind: "summary", value: "总结提示词", etag: '"etag-sum-2"' });
    };

    promptHooks.useDshPrompt("chat", true);
    promptHooks.useDshPrompt("summary", false);

    assert.equal(capturedQueries.length, 2);
    assert.deepEqual(capturedQueries[0].queryKey, ["prompt", "v2", "dsh", "chat"]);
    assert.equal(capturedQueries[0].enabled, true);
    assert.deepEqual(capturedQueries[1].queryKey, ["prompt", "v2", "dsh", "summary"]);
    assert.equal(capturedQueries[1].enabled, false);

    const chatData = await capturedQueries[0].queryFn();
    const summaryData = await capturedQueries[1].queryFn();

    assert.equal(requests.length, 2);
    assert.equal(requests[0].url, "/api/proxy/api/v2/komari-agent/prompts/chat");
    assert.equal(requests[0].cache, "no-store");
    assert.equal(requests[1].url, "/api/proxy/api/v2/komari-agent/prompts/summary");
    assert.equal(requests[1].cache, "no-store");
    assert.deepEqual(chatData, { kind: "chat", value: "聊天提示词", etag: "etag-chat-1" });
    assert.deepEqual(summaryData, { kind: "summary", value: "总结提示词", etag: '"etag-sum-2"' });
  });

  it("writes DSH prompts via PUT with strong If-Match, fixed audit reason, and no retry", async () => {
    fetchHandler = () =>
      jsonResponse({ kind: "chat", value: "新聊天提示词", etag: "etag-chat-2" });

    promptHooks.useUpdateDshPrompt();
    assert.equal(capturedMutations.length, 1);
    const mutation = capturedMutations[0];
    assert.equal(mutation.retry, false);

    const updated = await mutation.mutationFn({
      kind: "chat",
      etag: "etag-chat-1",
      value: "新聊天提示词",
    });
    mutation.onSuccess?.(updated, { kind: "chat", etag: "etag-chat-1", value: "新聊天提示词" });
    await flushMacrotask();

    assert.equal(requests.length, 1);
    const req = requests[0];
    assert.equal(req.method, "PUT");
    assert.equal(req.cache, "no-store");
    assert.equal(req.url, "/api/proxy/api/v2/komari-agent/prompts/chat");
    assert.deepEqual(JSON.parse(req.body), { value: "新聊天提示词" });
    assert.equal(req.headers.get("if-match"), '"etag-chat-1"');
    assert.equal(decodeAuditReason(req), "Console 手动改动");
    assert.match(req.headers.get("x-request-id") ?? "", /^web-prompt-/);
    assert.deepEqual(cacheWrites, [
      { queryKey: ["prompt", "v2", "dsh", "chat"], data: updated },
    ]);
    assert.deepEqual(invalidations, [["prompt", "v2", "dsh", "chat"]]);

    // Also normalize already-quoted etag cleanly and reject empty etag without calling fetch
    requests = [];
    await mutation.mutationFn({
      kind: "summary",
      etag: '"etag-sum-2"',
      value: "新总结提示词",
    });
    assert.equal(requests[0].headers.get("if-match"), '"etag-sum-2"');

    requests = [];
    await assert.rejects(
      () => mutation.mutationFn({ kind: "chat", etag: "   ", value: "x" }),
      /版本/,
    );
    assert.equal(requests.length, 0);
  });

  it("reads and atomically replaces all 11 System One columns via PUT (never PATCH)", async () => {
    const detail = makeSystemOneDetail();
    fetchHandler = () => jsonResponse(detail);

    promptHooks.useSystemOnePrompt(true);
    assert.equal(capturedQueries.length, 1);
    assert.deepEqual(capturedQueries[0].queryKey, [
      "prompt",
      "v2",
      "resource",
      "komari_decision",
    ]);
    const loaded = await capturedQueries[0].queryFn();
    assert.equal(
      requests[0].url,
      "/api/proxy/api/v2/komari-management-prompt/resources/komari_decision",
    );
    assert.equal(loaded.revision, 7);

    requests = [];
    cacheWrites.length = 0;
    invalidations.length = 0;

    const nextValues = makeSystemOneValues({
      role_description: "更新后的角色描述",
      retention_purpose_criteria_candidate: "更新后的记忆候选标准",
    });
    const savedDetail = makeSystemOneDetail({ values: nextValues, revision: 8 });
    fetchHandler = () => jsonResponse(savedDetail);

    promptHooks.useUpdateSystemOnePrompt();
    const mutation = capturedMutations[0];
    assert.equal(mutation.retry, false);

    const updated = await mutation.mutationFn({
      revision: 7,
      values: nextValues,
    });
    mutation.onSuccess?.(updated, { revision: 7, values: nextValues });
    await flushMacrotask();

    assert.equal(requests.length, 1);
    const req = requests[0];
    assert.equal(req.method, "PUT");
    assert.notEqual(req.method, "PATCH");
    assert.equal(
      req.url,
      "/api/proxy/api/v2/komari-management-prompt/resources/komari_decision",
    );
    assert.equal(req.headers.get("if-match"), '"7"');
    assert.equal(decodeAuditReason(req), "Console 手动改动");
    assert.match(req.headers.get("x-request-id") ?? "", /^web-prompt-/);

    const sentPayload = JSON.parse(req.body);
    assert.deepEqual(Object.keys(sentPayload).sort(), [
      "reply_eligibility_criteria_optional",
      "reply_eligibility_criteria_required",
      "reply_eligibility_criteria_silent",
      "reply_eligibility_instruction",
      "retention_purpose_criteria_candidate",
      "retention_purpose_criteria_noise",
      "retention_purpose_instruction",
      "role_description",
      "summary_request_criteria_false",
      "summary_request_criteria_true",
      "summary_request_instruction",
    ]);
    assert.deepEqual(sentPayload, nextValues);
    assert.deepEqual(cacheWrites, [
      {
        queryKey: ["prompt", "v2", "resource", "komari_decision"],
        data: savedDetail,
      },
    ]);
    assert.deepEqual(invalidations, [
      ["prompt", "v2", "resource", "komari_decision"],
    ]);

    requests = [];
    await assert.rejects(
      () => mutation.mutationFn({ revision: 0, values: nextValues }),
      /版本/,
    );
    assert.equal(requests.length, 0);
  });

  it("rejects only blank prompt text and accepts any length without the retired 3D budget (KBC-43)", () => {
    assert.equal(validationMod.validatePromptText("").error, "请输入提示词内容");
    assert.equal(validationMod.validatePromptText("  \n\t ").error, "请输入提示词内容");

    const longAscii = validationMod.validatePromptText("a".repeat(12001));
    assert.equal(longAscii.chars, 12001);
    assert.equal(longAscii.error, null);

    const longEmoji = validationMod.validatePromptText("😀".repeat(9001));
    assert.equal(longEmoji.chars, 9001);
    assert.equal(longEmoji.error, null);

    const longChinese = validationMod.validatePromptText("小".repeat(6001));
    assert.equal(longChinese.chars, 6001);
    assert.equal(longChinese.error, null);

    // Code-point counting stays exact for astral-plane characters.
    assert.equal(validationMod.countUnicodeCodePoints("😀a小"), 3);
    assert.equal(validationMod.countUnicodeCodePoints("😀".repeat(9001)), 9001);

    // The validation result exposes only `chars` and `error`; budget fields and constants are gone.
    const result = validationMod.validatePromptText("正文");
    assert.deepEqual(Object.keys(result).sort(), ["chars", "error"]);
    assert.equal("utf8Bytes" in result, false);
    assert.equal("estimatedTokens" in result, false);
    assert.equal("CONTENT_TEXT_BUDGET" in validationMod, false);
  });

  it("tracks System One dirty state and pinpoints hidden-tab validation errors", () => {
    const baseline = makeSystemOneValues();
    assert.equal(validationMod.isSystemOneDirty(baseline, { ...baseline }), false);
    assert.equal(
      validationMod.isSystemOneQuestionDirty("retention_purpose", baseline, {
        ...baseline,
        retention_purpose_criteria_noise: "改写后的噪声规则",
      }),
      true,
    );
    assert.equal(
      validationMod.isSystemOneQuestionDirty("reply_eligibility", baseline, {
        ...baseline,
        retention_purpose_criteria_noise: "改写后的噪声规则",
      }),
      false,
    );

    assert.equal(
      validationMod.getFirstSystemOneErrorLocation({
        ...baseline,
        role_description: "   ",
      }),
      "判定角色描述",
    );
    assert.equal(
      validationMod.getFirstSystemOneErrorLocation({
        ...baseline,
        retention_purpose_criteria_candidate: "",
      }),
      "保留用途说明",
    );
    assert.equal(
      validationMod.getFirstSystemOneErrorLocation({
        ...baseline,
        summary_request_instruction: "",
      }),
      "群总结识别说明",
    );
    assert.equal(validationMod.getFirstSystemOneErrorLocation(baseline), null);
  });
});

describe("KBC-41 Slice 2: save coordinator & category switch guard", () => {
  it("handles DSH prompt noop, validation block, success, 409 conflict, unknown, 401, and 422 without retries", async () => {
    let calls = 0;
    const noopResult = await saveMod.executeDshPromptSave({
      kind: "chat",
      baselineValue: "原始提示词",
      baselineEtag: "etag-1",
      draftValue: "原始提示词",
      putPrompt: async () => {
        calls += 1;
        return { kind: "chat", value: "原始提示词", etag: "etag-1" };
      },
    });
    assert.equal(noopResult.overallStatus, "noop");
    assert.equal(noopResult.ok, true);
    assert.equal(calls, 0);

    const invalidResult = await saveMod.executeDshPromptSave({
      kind: "summary",
      baselineValue: "原始总结",
      baselineEtag: "etag-s1",
      draftValue: "   ",
      putPrompt: async () => {
        calls += 1;
        return { kind: "summary", value: "x", etag: "etag-s2" };
      },
    });
    assert.equal(invalidResult.overallStatus, "validation_error");
    assert.equal(invalidResult.ok, false);
    assert.equal(invalidResult.footerFeedback?.text, "请输入提示词内容");
    assert.equal(calls, 0);

    const okResult = await saveMod.executeDshPromptSave({
      kind: "chat",
      baselineValue: "原始提示词",
      baselineEtag: "etag-1",
      draftValue: "更新后聊天提示词",
      putPrompt: async () => {
        calls += 1;
        return { kind: "chat", value: "更新后聊天提示词", etag: "etag-2" };
      },
    });
    assert.equal(calls, 1);
    assert.equal(okResult.overallStatus, "saved");
    assert.equal(okResult.ok, true);
    assert.deepEqual(okResult.footerFeedback, {
      kind: "saved",
      text: "已保存 · Console 手动改动",
      canPullLatest: false,
    });
    assert.equal(
      okResult.toastMessage,
      "已保存聊天系统提示词 · 变更原因：Console 手动改动",
    );

    // 409 revision_conflict: single attempt, preserve draft, allow pull latest
    for (const conflictPayload of [{ code: "revision_conflict" }, {}]) {
      let attempts = 0;
      const conflictResult = await saveMod.executeDshPromptSave({
        kind: "summary",
        baselineValue: "旧总结",
        baselineEtag: "etag-s1",
        draftValue: "我的新总结草稿",
        putPrompt: async () => {
          attempts += 1;
          throw new ApiError(409, conflictPayload, "Conflict");
        },
      });
      assert.equal(attempts, 1);
      assert.equal(conflictResult.overallStatus, "revision_conflict");
      assert.equal(conflictResult.ok, false);
      assert.equal(conflictResult.footerFeedback?.canPullLatest, true);
      assert.match(conflictResult.footerFeedback?.text ?? "", /拉取最新内容/);
    }

    // Unknown outcomes: network TypeError, 408, 502, 504
    for (const err of [
      new TypeError("Failed to fetch"),
      new ApiError(408, null, "Timeout"),
      new ApiError(502, null, "Bad Gateway"),
      new ApiError(504, null, "Gateway Timeout"),
    ]) {
      let attempts = 0;
      const unknownResult = await saveMod.executeDshPromptSave({
        kind: "chat",
        baselineValue: "旧聊天",
        baselineEtag: "etag-1",
        draftValue: "本地草稿",
        putPrompt: async () => {
          attempts += 1;
          throw err;
        },
      });
      assert.equal(attempts, 1);
      assert.equal(unknownResult.overallStatus, "unknown");
      assert.equal(unknownResult.ok, false);
      assert.equal(unknownResult.footerFeedback?.canPullLatest, true);
      assert.match(unknownResult.footerFeedback?.text ?? "", /保存结果未知/);
    }

    // 401 session expired
    const expiredResult = await saveMod.executeDshPromptSave({
      kind: "chat",
      baselineValue: "旧聊天",
      baselineEtag: "etag-1",
      draftValue: "本地草稿",
      putPrompt: async () => {
        throw new ApiError(401, { code: "CONSOLE_UNAUTHENTICATED" }, "Unauthorized");
      },
    });
    assert.equal(expiredResult.overallStatus, "session_expired");
    assert.equal(expiredResult.ok, false);
    assert.equal(expiredResult.footerFeedback?.canPullLatest, false);

    // 422 validation error from server
    const failedResult = await saveMod.executeDshPromptSave({
      kind: "chat",
      baselineValue: "旧聊天",
      baselineEtag: "etag-1",
      draftValue: "本地草稿",
      putPrompt: async () => {
        throw new ApiError(422, { detail: "内容不合法" }, "内容不合法");
      },
    });
    assert.equal(failedResult.overallStatus, "failed");
    assert.equal(failedResult.ok, false);
    assert.equal(failedResult.footerFeedback?.canPullLatest, false);
    assert.equal(failedResult.footerFeedback?.text, "内容不合法");
  });

  it("saves prompt content far beyond the retired 3D budget through one real PUT per save (KBC-43)", async () => {
    const longValue = `${"a".repeat(12001)}${"😀".repeat(9001)}${"小".repeat(6001)}`;
    const longValidation = validationMod.validatePromptText(longValue);
    assert.equal(longValidation.chars, 27003);
    assert.equal(longValidation.error, null);

    for (const kind of ["chat", "summary"]) {
      requests = [];
      fetchHandler = () =>
        jsonResponse({ kind, value: longValue, etag: `${kind}-etag-2` });

      const result = await saveMod.executeDshPromptSave({
        kind,
        baselineValue: "旧提示词",
        baselineEtag: `${kind}-etag-1`,
        draftValue: longValue,
      });

      assert.equal(requests.length, 1, `${kind}: expected exactly one HTTP PUT`);
      const [request] = requests;
      assert.equal(request.method, "PUT", kind);
      assert.equal(request.cache, "no-store", kind);
      assert.equal(
        request.url,
        `/api/proxy/api/v2/komari-agent/prompts/${kind}`,
        kind,
      );
      assert.equal(request.headers.get("if-match"), `"${kind}-etag-1"`, kind);
      assert.equal(decodeAuditReason(request), "Console 手动改动", kind);
      assert.match(request.headers.get("x-request-id") ?? "", /^web-prompt-/);
      assert.deepEqual(JSON.parse(request.body), { value: longValue }, kind);

      assert.equal(result.overallStatus, "saved", kind);
      assert.equal(result.ok, true, kind);
      assert.equal(result.updatedPrompt?.etag, `${kind}-etag-2`, kind);
    }

    const baseline = makeSystemOneValues();
    const longDraft = { ...baseline, role_description: longValue };
    requests = [];
    fetchHandler = () =>
      jsonResponse(makeSystemOneDetail({ values: longDraft, revision: 8 }));

    const decisionResult = await saveMod.executeSystemOnePromptSave({
      baselineValues: baseline,
      baselineRevision: 7,
      draftValues: longDraft,
    });

    assert.equal(requests.length, 1);
    const [decisionRequest] = requests;
    assert.equal(decisionRequest.method, "PUT");
    assert.equal(decisionRequest.cache, "no-store");
    assert.equal(
      decisionRequest.url,
      "/api/proxy/api/v2/komari-management-prompt/resources/komari_decision",
    );
    assert.equal(decisionRequest.headers.get("if-match"), '"7"');
    assert.equal(decodeAuditReason(decisionRequest), "Console 手动改动");
    const decisionPayload = JSON.parse(decisionRequest.body);
    assert.equal(decisionPayload.role_description, longValue);
    assert.deepEqual(decisionPayload, longDraft);

    assert.equal(decisionResult.overallStatus, "saved");
    assert.equal(decisionResult.ok, true);
    assert.equal(decisionResult.updatedDetail?.revision, 8);
  });

  it("maps 413 payload_too_large and 422 invalid_prompt HTTP failures to fixed Chinese copy without retry (KBC-43)", async () => {
    const payloadTooLargeText =
      "提示词内容超出服务端单次传输上限（512 KiB），请精简后再保存。";
    const invalidPromptText =
      "提示词内容无效（不可为空白或包含非法 Unicode 字符），请检查后再保存。";
    const payloadTooLargeBody = {
      detail: {
        code: "payload_too_large",
        message: "Prompt payload exceeds 512 KiB limit",
      },
    };

    const errorCases = [
      {
        label: "413 with detail.code payload_too_large",
        status: 413,
        payload: payloadTooLargeBody,
        expectedText: payloadTooLargeText,
      },
      {
        label: "413 without an error code",
        status: 413,
        payload: { detail: { message: "Prompt payload exceeds 512 KiB limit" } },
        expectedText: payloadTooLargeText,
      },
      {
        label: "413 with an empty body",
        status: 413,
        payload: {},
        expectedText: payloadTooLargeText,
      },
      {
        label: "400 carrying only the payload_too_large code",
        status: 400,
        payload: payloadTooLargeBody,
        expectedText: payloadTooLargeText,
      },
      {
        label: "422 with detail.code invalid_prompt",
        status: 422,
        payload: {
          detail: {
            code: "invalid_prompt",
            message: "Prompt must not be blank or contain invalid Unicode",
          },
        },
        expectedText: invalidPromptText,
      },
    ];

    for (const { label, status, payload, expectedText } of errorCases) {
      requests = [];
      fetchHandler = () => jsonResponse(payload, status);

      const result = await saveMod.executeDshPromptSave({
        kind: "summary",
        baselineValue: "旧总结",
        baselineEtag: "etag-s1",
        draftValue: "本地总结草稿",
      });

      assert.equal(requests.length, 1, `${label}: expected exactly one HTTP PUT`);
      const [request] = requests;
      assert.equal(request.method, "PUT", label);
      assert.equal(
        request.url,
        "/api/proxy/api/v2/komari-agent/prompts/summary",
        label,
      );
      assert.equal(request.headers.get("if-match"), '"etag-s1"', label);
      assert.equal(decodeAuditReason(request), "Console 手动改动", label);
      assert.equal(result.overallStatus, "failed", label);
      assert.equal(result.ok, false, label);
      assert.equal(result.toastMessage, null, label);
      assert.deepEqual(
        result.footerFeedback,
        { kind: "error", text: expectedText, canPullLatest: false },
        label,
      );
    }

    // System One 422 responses carry a Chinese `detail` without `invalid_prompt`; pass it through.
    const baseline = makeSystemOneValues();
    requests = [];
    fetchHandler = () => jsonResponse({ detail: "提示词字段内容格式不合法" }, 422);

    const decisionResult = await saveMod.executeSystemOnePromptSave({
      baselineValues: baseline,
      baselineRevision: 7,
      draftValues: { ...baseline, role_description: "更新后的角色描述" },
    });

    assert.equal(requests.length, 1);
    const [decisionRequest] = requests;
    assert.equal(decisionRequest.method, "PUT");
    assert.equal(
      decisionRequest.url,
      "/api/proxy/api/v2/komari-management-prompt/resources/komari_decision",
    );
    assert.equal(decisionRequest.headers.get("if-match"), '"7"');
    assert.equal(decodeAuditReason(decisionRequest), "Console 手动改动");
    assert.equal(decisionResult.overallStatus, "failed");
    assert.equal(decisionResult.ok, false);
    assert.equal(decisionResult.toastMessage, null);
    assert.deepEqual(decisionResult.footerFeedback, {
      kind: "error",
      text: "提示词字段内容格式不合法",
      canPullLatest: false,
    });
  });

  it("handles System One atomic save matrix including hidden-tab error localization", async () => {
    const baseline = makeSystemOneValues();
    let calls = 0;

    const noopRes = await saveMod.executeSystemOnePromptSave({
      baselineValues: baseline,
      baselineRevision: 7,
      draftValues: { ...baseline },
      putPrompt: async () => {
        calls += 1;
        return makeSystemOneDetail();
      },
    });
    assert.equal(noopRes.overallStatus, "noop");
    assert.equal(calls, 0);

    const hiddenErrRes = await saveMod.executeSystemOnePromptSave({
      baselineValues: baseline,
      baselineRevision: 7,
      draftValues: { ...baseline, retention_purpose_criteria_noise: "  " },
      putPrompt: async () => {
        calls += 1;
        return makeSystemOneDetail();
      },
    });
    assert.equal(hiddenErrRes.overallStatus, "validation_error");
    assert.equal(hiddenErrRes.ok, false);
    assert.equal(
      hiddenErrRes.footerFeedback?.text,
      "「保留用途说明」存在未完成内容，请检查后再保存",
    );
    assert.equal(calls, 0);

    const nextDraft = { ...baseline, summary_request_criteria_true: "新总结触发条件" };
    const savedDetail = makeSystemOneDetail({ values: nextDraft, revision: 8 });
    const savedRes = await saveMod.executeSystemOnePromptSave({
      baselineValues: baseline,
      baselineRevision: 7,
      draftValues: nextDraft,
      putPrompt: async () => {
        calls += 1;
        return savedDetail;
      },
    });
    assert.equal(calls, 1);
    assert.equal(savedRes.overallStatus, "saved");
    assert.equal(savedRes.ok, true);
    assert.equal(savedRes.updatedDetail?.revision, 8);
    assert.equal(
      savedRes.toastMessage,
      "已保存 System One 判定提示词 · 变更原因：Console 手动改动",
    );
    assert.deepEqual(savedRes.footerFeedback, {
      kind: "saved",
      text: "已保存 · Console 手动改动",
      canPullLatest: false,
    });

    const conflictRes = await saveMod.executeSystemOnePromptSave({
      baselineValues: baseline,
      baselineRevision: 7,
      draftValues: nextDraft,
      putPrompt: async () => {
        throw new ApiError(409, { code: "revision_conflict" }, "Conflict");
      },
    });
    assert.equal(conflictRes.overallStatus, "revision_conflict");
    assert.equal(conflictRes.footerFeedback?.canPullLatest, true);

    const unknownRes = await saveMod.executeSystemOnePromptSave({
      baselineValues: baseline,
      baselineRevision: 7,
      draftValues: nextDraft,
      putPrompt: async () => {
        throw new ApiError(504, null, "Timeout");
      },
    });
    assert.equal(unknownRes.overallStatus, "unknown");
    assert.equal(unknownRes.footerFeedback?.canPullLatest, true);
  });

  it("evaluates category switching and resolves footer status priority", async () => {
    assert.deepEqual(
      saveMod.evaluatePromptCategorySwitch("chat", "summary", false),
      { shouldPrompt: false, nextCategoryId: "summary", pendingCategoryId: null },
    );
    assert.deepEqual(
      saveMod.evaluatePromptCategorySwitch("chat", "chat", true),
      { shouldPrompt: false, nextCategoryId: "chat", pendingCategoryId: null },
    );
    assert.deepEqual(
      saveMod.evaluatePromptCategorySwitch("chat", "decision", true),
      { shouldPrompt: true, nextCategoryId: "chat", pendingCategoryId: "decision" },
    );

    assert.deepEqual(
      await saveMod.executePromptCategorySwitchSave("chat", "decision", async () => true),
      { switched: true, nextCategoryId: "decision" },
    );
    assert.deepEqual(
      await saveMod.executePromptCategorySwitchSave("chat", "decision", async () => false),
      { switched: false, nextCategoryId: "chat" },
    );

    assert.deepEqual(
      saveMod.resolvePromptFooterStatus({
        validationError: "请输入提示词内容",
        saveFeedback: { kind: "error", text: "旧错误", canPullLatest: true },
        isDirty: true,
      }),
      { text: "请输入提示词内容", tone: "error", canPullLatest: true },
    );
    assert.deepEqual(
      saveMod.resolvePromptFooterStatus({
        validationError: null,
        saveFeedback: { kind: "error", text: "远端冲突", canPullLatest: true },
        isDirty: true,
      }),
      { text: "远端冲突", tone: "error", canPullLatest: true },
    );
    assert.deepEqual(
      saveMod.resolvePromptFooterStatus({
        validationError: null,
        saveFeedback: { kind: "saved", text: "已保存 · Console 手动改动", canPullLatest: false },
        isDirty: true,
      }),
      { text: "有未保存更改", tone: "default", canPullLatest: false },
    );
    assert.deepEqual(
      saveMod.resolvePromptFooterStatus({
        validationError: null,
        saveFeedback: { kind: "reverted", text: "已还原更改", canPullLatest: false },
        isDirty: false,
      }),
      { text: "已还原更改", tone: "saved", canPullLatest: false },
    );
  });
});

function collectSourceFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx|css)$/.test(entry)) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("KBC-41 Slice 3: UI rendering, routing, navigation & v1 removal", () => {
  it("retires /prompt/main and v1 prompt calls while promoting /prompt to top-level nav", () => {
    const repoRoot = new URL("../..", import.meta.url).pathname;
    assert.equal(existsSync(join(repoRoot, "src/app/(console)/prompt/page.tsx")), true);
    assert.equal(existsSync(join(repoRoot, "src/app/(console)/prompt/main/page.tsx")), false);
    assert.equal(existsSync(join(repoRoot, "src/components/prompt/main-prompt-page.tsx")), false);
    assert.equal(existsSync(join(repoRoot, "src/components/prompt/prompt-field-editor-modal.tsx")), false);

    const srcFiles = collectSourceFiles(join(repoRoot, "src"));
    for (const filePath of srcFiles) {
      const content = readFileSync(filePath, "utf8");
      assert.equal(
        content.includes("/api/komari-management-prompt/v1"),
        false,
        `Residual v1 prompt endpoint in ${filePath}`,
      );
      assert.equal(
        content.includes("/prompt/main"),
        false,
        `Residual /prompt/main route reference in ${filePath}`,
      );
    }

    const appShellSource = readFileSync(
      join(repoRoot, "src/components/app-shell.tsx"),
      "utf8",
    );
    assert.match(appShellSource, /"\/prompt":\s*"prompt"/);
    assert.match(appShellSource, /href=\{PROMPT_ROUTE\}>提示词管理/);
    assert.equal(appShellSource.includes("prompt-main"), false);
    assert.equal(appShellSource.includes("defaultOpenKeys"), false);

    const promptFiles = [
      ...collectSourceFiles(join(repoRoot, "src/components/prompt")),
      ...collectSourceFiles(join(repoRoot, "src/lib/prompt")),
    ];
    for (const filePath of promptFiles) {
      const content = readFileSync(filePath, "utf8");
      for (const legacyTerm of [
        "Jev 判定提示词",
        "Jev 模型",
        "主提示词",
        "判定模型",
        "决策模型",
      ]) {
        assert.equal(
          content.includes(legacyTerm),
          false,
          `Legacy term "${legacyTerm}" found in ${filePath}`,
        );
      }
    }
  });

  it("renders single-editor view with label focus binding, plain char count, status bar, pull-latest, and load error isolation", () => {
    const cleanHtml = renderToStaticMarkup(
      React.createElement(promptPageMod.PromptPageView, {
        activeCategoryId: "chat",
        activeQuestionId: "reply_eligibility",
        categoryStates: {
          chat: {
            isPending: false,
            errorMessage: null,
            baselineLoaded: true,
            draftValue: "你是小鞠知花",
            isDirty: false,
            validation: validationMod.validatePromptText("你是小鞠知花"),
            footerStatus: {
              text: "已保存 · Console 手动改动",
              tone: "saved",
              canPullLatest: false,
            },
            isSaving: false,
            isPullingLatest: false,
          },
          summary: {
            isPending: false,
            errorMessage: null,
            baselineLoaded: false,
            draftValue: "",
            isDirty: false,
            validation: validationMod.validatePromptText(""),
            footerStatus: { text: "", tone: "default", canPullLatest: false },
            isSaving: false,
            isPullingLatest: false,
          },
          decision: {
            isPending: false,
            errorMessage: null,
            baselineLoaded: false,
            baselineValues: makeSystemOneValues(),
            draftValues: makeSystemOneValues(),
            isDirty: false,
            footerStatus: { text: "", tone: "default", canPullLatest: false },
            isSaving: false,
            isPullingLatest: false,
          },
        },
        pendingCategoryId: null,
        isSwitchSaving: false,
        onSelectCategory: () => {},
        onSelectQuestion: () => {},
        onDshDraftChange: () => {},
        onSystemOneFieldChange: () => {},
        onSave: () => {},
        onCancel: () => {},
        onPullLatest: () => {},
        onReloadCategory: () => {},
        onCancelSwitch: () => {},
        onDiscardAndSwitch: () => {},
        onSaveAndSwitch: async () => {},
      }),
    );

    assert.match(cleanHtml, /<h1[^>]*>提示词管理<\/h1>/);
    assert.match(cleanHtml, /<label[^>]*for="prompt-dsh-chat"[^>]*>聊天系统提示词<\/label>/);
    assert.match(cleanHtml, /id="prompt-dsh-chat"/);
    assert.match(cleanHtml, />6 字</);
    assert.doesNotMatch(cleanHtml, /12,000/);
    assert.match(cleanHtml, /已保存 · Console 手动改动/);
    assert.match(cleanHtml, /<button[^>]*disabled=""[^>]*>保存<\/button>/);
    assert.match(cleanHtml, /<button[^>]*disabled=""[^>]*>取消<\/button>/);

    // Long drafts keep a thousands-separated plain count with no retired denominator (KBC-43).
    const longDraft = "a".repeat(12005);
    const longFieldHtml = renderToStaticMarkup(
      React.createElement(promptEditorFieldMod.PromptEditorField, {
        id: "prompt-dsh-chat",
        value: longDraft,
        rows: 8,
        ariaLabel: "聊天系统提示词",
        disabled: false,
        validation: validationMod.validatePromptText(longDraft),
        onChange: () => {},
        dataFieldKey: "chat",
      }),
    );
    assert.match(longFieldHtml, />12,005 字</);
    assert.equal(longFieldHtml.includes("12,000"), false);
    assert.equal(/\/\s*[\d,]+ 字/.test(longFieldHtml), false);
    assert.match(
      longFieldHtml,
      /aria-describedby="prompt-dsh-chat-err prompt-dsh-chat-count"/,
    );
    assert.match(longFieldHtml, /data-field-key="chat"/);
    assert.match(longFieldHtml, /aria-invalid="false"/);

    const conflictHtml = renderToStaticMarkup(
      React.createElement(promptPageMod.PromptPageView, {
        activeCategoryId: "summary",
        activeQuestionId: "reply_eligibility",
        categoryStates: {
          chat: {
            isPending: false,
            errorMessage: "读取聊天失败",
            baselineLoaded: false,
            draftValue: "",
            isDirty: false,
            validation: validationMod.validatePromptText(""),
            footerStatus: { text: "", tone: "default", canPullLatest: false },
            isSaving: false,
            isPullingLatest: false,
          },
          summary: {
            isPending: false,
            errorMessage: null,
            baselineLoaded: true,
            draftValue: "",
            isDirty: true,
            validation: validationMod.validatePromptText(""),
            footerStatus: {
              text: "请输入提示词内容",
              tone: "error",
              canPullLatest: true,
            },
            isSaving: false,
            isPullingLatest: false,
          },
          decision: {
            isPending: false,
            errorMessage: null,
            baselineLoaded: false,
            baselineValues: makeSystemOneValues(),
            draftValues: makeSystemOneValues(),
            isDirty: false,
            footerStatus: { text: "", tone: "default", canPullLatest: false },
            isSaving: false,
            isPullingLatest: false,
          },
        },
        pendingCategoryId: "chat",
        isSwitchSaving: false,
        onSelectCategory: () => {},
        onSelectQuestion: () => {},
        onDshDraftChange: () => {},
        onSystemOneFieldChange: () => {},
        onSave: () => {},
        onCancel: () => {},
        onPullLatest: () => {},
        onReloadCategory: () => {},
        onCancelSwitch: () => {},
        onDiscardAndSwitch: () => {},
        onSaveAndSwitch: async () => {},
      }),
    );

    assert.match(conflictHtml, /aria-invalid="true"/);
    assert.match(conflictHtml, /请输入提示词内容/);
    assert.match(conflictHtml, />拉取最新内容<\/button>/);
    assert.match(conflictHtml, /role="dialog"/);
    assert.match(conflictHtml, /切换提示词分类/);
    assert.match(conflictHtml, /放弃修改并切换/);
    assert.match(conflictHtml, /保存并切换/);

    const errorCategoryHtml = renderToStaticMarkup(
      React.createElement(promptPageMod.PromptPageView, {
        activeCategoryId: "chat",
        activeQuestionId: "reply_eligibility",
        categoryStates: {
          chat: {
            isPending: false,
            errorMessage: "后端接口暂不可用",
            baselineLoaded: false,
            draftValue: "",
            isDirty: false,
            validation: validationMod.validatePromptText(""),
            footerStatus: { text: "", tone: "default", canPullLatest: false },
            isSaving: false,
            isPullingLatest: false,
          },
          summary: {
            isPending: false,
            errorMessage: null,
            baselineLoaded: true,
            draftValue: "总结正常",
            isDirty: false,
            validation: validationMod.validatePromptText("总结正常"),
            footerStatus: { text: "", tone: "default", canPullLatest: false },
            isSaving: false,
            isPullingLatest: false,
          },
          decision: {
            isPending: false,
            errorMessage: null,
            baselineLoaded: false,
            baselineValues: makeSystemOneValues(),
            draftValues: makeSystemOneValues(),
            isDirty: false,
            footerStatus: { text: "", tone: "default", canPullLatest: false },
            isSaving: false,
            isPullingLatest: false,
          },
        },
        pendingCategoryId: null,
        isSwitchSaving: false,
        onSelectCategory: () => {},
        onSelectQuestion: () => {},
        onDshDraftChange: () => {},
        onSystemOneFieldChange: () => {},
        onSave: () => {},
        onCancel: () => {},
        onPullLatest: () => {},
        onReloadCategory: () => {},
        onCancelSwitch: () => {},
        onDiscardAndSwitch: () => {},
        onSaveAndSwitch: async () => {},
      }),
    );

    assert.match(errorCategoryHtml, /后端接口暂不可用/);
    assert.match(errorCategoryHtml, />重新加载<\/button>/);
    assert.match(errorCategoryHtml, /data-category-id="summary"/);
  });

  it("renders SystemOneEditor with WAI-ARIA tabs, hidden-tab error localization, and disabled preview card", () => {
    const baseline = makeSystemOneValues();
    const draftWithHiddenError = {
      ...baseline,
      retention_purpose_criteria_candidate: "   ",
    };
    const footerStatus = saveMod.resolvePromptFooterStatus({
      validationError: "「保留用途说明」存在未完成内容，请检查后再保存",
      saveFeedback: null,
      isDirty: true,
    });

    const html = renderToStaticMarkup(
      React.createElement(systemOneEditorMod.SystemOneEditor, {
        baselineValues: baseline,
        draftValues: draftWithHiddenError,
        activeQuestionId: "reply_eligibility",
        isDirty: true,
        isSaving: false,
        isPullingLatest: false,
        footerStatus,
        onSelectQuestion: () => {},
        onFieldChange: () => {},
        onSave: () => {},
        onCancel: () => {},
        onPullLatest: () => {},
      }),
    );

    assert.match(html, /<label[^>]*for="prompt-system-one-role_description"[^>]*>判定角色描述<\/label>/);
    assert.match(html, /<hr[^>]*aria-hidden="true"/);
    assert.match(html, /role="tablist"/);
    assert.match(html, /id="system-one-tab-reply_eligibility"[^>]*role="tab"[^>]*tabindex="0"[^>]*aria-selected="true"/);
    assert.match(html, /id="system-one-tab-retention_purpose"[^>]*role="tab"[^>]*tabindex="-1"[^>]*aria-selected="false"/);
    assert.match(html, /role="tabpanel"[^>]*aria-labelledby="system-one-tab-reply_eligibility"/);
    assert.match(html, /判定指令/);
    assert.match(html, /分类标准/);
    assert.match(html, /必须回应/);
    assert.match(html, /required/);
    assert.match(html, /optional/);
    assert.match(html, /silent/);
    assert.match(html, /，存在未完成内容/);
    assert.match(html, /「保留用途说明」存在未完成内容，请检查后再保存/);
    assert.match(html, /<button[^>]*disabled=""[^>]*>保存<\/button>/);

    // Also inspect summary_request tab ("正反标准" + true/false)
    const summaryTabHtml = renderToStaticMarkup(
      React.createElement(systemOneEditorMod.SystemOneEditor, {
        baselineValues: baseline,
        draftValues: baseline,
        activeQuestionId: "summary_request",
        isDirty: false,
        isSaving: false,
        isPullingLatest: false,
        footerStatus: { text: "", tone: "default", canPullLatest: false },
        onSelectQuestion: () => {},
        onFieldChange: () => {},
        onSave: () => {},
        onCancel: () => {},
        onPullLatest: () => {},
      }),
    );
    assert.match(summaryTabHtml, /正反标准/);
    assert.match(summaryTabHtml, /触发群聊总结/);
    assert.match(summaryTabHtml, /非本群总结请求/);
    assert.match(summaryTabHtml, /true/);
    assert.match(summaryTabHtml, /false/);

    // Preview card must be disabled with "后续支持"
    const previewHtml = renderToStaticMarkup(
      React.createElement(previewMod.SystemOnePreviewCard),
    );
    assert.match(previewHtml, /判定效果预览/);
    assert.match(previewHtml, /<input[^>]*disabled=""/);
    assert.match(previewHtml, /<input[^>]*placeholder="输入测试群消息，后端开放模拟接口后启用"/);
    assert.match(previewHtml, /<button[^>]*disabled=""[^>]*>模拟判定<\/button>/);
    assert.equal(
      (previewHtml.match(/<span class="resultBadge">后续支持<\/span>/g) ?? [])
        .length,
      3,
    );
  });
});
