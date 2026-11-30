import { after, afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { Worker } from "node:worker_threads";

import {
  capturedMutations,
  capturedQueries,
  configureQueryClient,
  resetCapturedHooks,
} from "./react-query-stub.mjs";
import {
  NextRequest,
  TEST_ORIGIN,
  TEST_PASSWORD,
  TEST_PASSWORD_HASH,
  TEST_SECURE_ORIGIN,
  clearAuthEnv,
  configureAuthEnv,
  createPasswordHash,
  createTestDatabasePath,
  loadAuthRoutes,
  loginRequest,
  sessionCookie,
  sessionGet,
  writeConsoleAdminAccount,
} from "./auth-fixtures.mjs";
import { loadTypeScriptModule, toDataUrl } from "./typescript-modules.mjs";

const nextServerUrl = new URL("../../node_modules/next/server.js", import.meta.url).href;
const builtinImports = {
  "node:crypto": "node:crypto",
  "node:fs": "node:fs",
  "node:path": "node:path",
  "node:sqlite": "node:sqlite",
};
const passwordUrl = loadTypeScriptModule("src/lib/server/password.ts", builtinImports);
const maintenanceSchemaUrl = loadTypeScriptModule("src/lib/server/maintenance/schema.ts");
const passwordMod = await import(passwordUrl);
const maintenanceSchemaMod = await import(maintenanceSchemaUrl);

const UNAUTHENTICATED_BODY = {
  code: "CONSOLE_UNAUTHENTICATED",
  message: "未登录或会话已过期。",
};

const originalDateNow = Date.now;
const originalFetch = globalThis.fetch;
let authRoutes;
let changePasswordRoute;
let databasePath;

function loadChangePasswordRoute(urls) {
  const routeUrl = loadTypeScriptModule(
    "src/app/api/auth/change-password/route.ts",
    {
      "@/lib/server/auth": urls.authUrl,
      "next/server": nextServerUrl,
    },
  );
  return import(routeUrl);
}

function changePasswordRequest(
  route,
  cookie,
  { body, currentPassword, newPassword, confirmPassword, origin = TEST_ORIGIN } = {},
) {
  const headers = { "content-type": "application/json" };
  if (cookie) {
    headers.cookie = cookie;
  }
  if (origin !== null) {
    headers.origin = origin;
  }

  return route.POST(
    new NextRequest(`${TEST_ORIGIN}/api/auth/change-password`, {
      body:
        body ??
        JSON.stringify({
          confirmPassword,
          currentPassword,
          newPassword,
        }),
      headers,
      method: "POST",
    }),
  );
}

async function loginFor(options) {
  const response = await loginRequest(authRoutes.loginRoute, options);
  assert.equal(response.status, 200);
  return sessionCookie(response);
}

beforeEach(async () => {
  globalThis.fetch = async () => {
    throw new Error("Change-password tests must not call upstream fetch");
  };

  const temp = await createTestDatabasePath();
  databasePath = temp.databasePath;
  await configureAuthEnv({ databasePath });
  authRoutes = await loadAuthRoutes();
  changePasswordRoute = await loadChangePasswordRoute(authRoutes.urls);
});

afterEach(() => {
  clearAuthEnv();
  Date.now = originalDateNow;
  globalThis.fetch = originalFetch;
});

after(() => {
  clearAuthEnv();
  Date.now = originalDateNow;
  globalThis.fetch = originalFetch;
});

describe("KBC-31 server password change", () => {
  it("rejects anonymous, invalid-cookie, expired, and cross-origin requests", async () => {
    let now = 1_700_000_000_000;
    Date.now = () => now;
    const cookie = await loginFor();

    const anonymous = await changePasswordRequest(changePasswordRoute, null, {
      confirmPassword: "new-valid-password-15",
      currentPassword: TEST_PASSWORD,
      newPassword: "new-valid-password-15",
    });
    const fakeCookie = await changePasswordRequest(
      changePasswordRoute,
      `komari_console_session=${"B".repeat(43)}`,
      {
        confirmPassword: "new-valid-password-15",
        currentPassword: TEST_PASSWORD,
        newPassword: "new-valid-password-15",
      },
    );

    for (const res of [anonymous, fakeCookie]) {
      assert.equal(res.status, 401);
      assert.equal(res.headers.get("cache-control"), "no-store");
      assert.deepEqual(await res.json(), UNAUTHENTICATED_BODY);
    }

    for (const origin of [null, "https://attacker.example", `${TEST_ORIGIN}/`]) {
      const rejected = await changePasswordRequest(changePasswordRoute, cookie, {
        confirmPassword: "new-valid-password-15",
        currentPassword: TEST_PASSWORD,
        newPassword: "new-valid-password-15",
        origin,
      });
      assert.equal(rejected.status, 403);
      assert.equal(rejected.headers.get("cache-control"), "no-store");
      assert.deepEqual(await rejected.json(), { message: "请求来源校验失败。" });
    }

    now += 8 * 60 * 60 * 1000 + 1;
    const expired = await changePasswordRequest(changePasswordRoute, cookie, {
      confirmPassword: "new-valid-password-15",
      currentPassword: TEST_PASSWORD,
      newPassword: "new-valid-password-15",
    });
    assert.equal(expired.status, 401);
    assert.deepEqual(await expired.json(), UNAUTHENTICATED_BODY);
  });

  it("validates required fields, length boundaries (14/15/128/129), mismatch, and same-as-current", async () => {
    const cookie = await loginFor();
    const cases = [
      {
        label: "empty current",
        payload: {
          confirmPassword: "valid-new-password-15",
          currentPassword: "",
          newPassword: "valid-new-password-15",
        },
        message: "输入当前密码。",
      },
      {
        label: "empty new",
        payload: {
          confirmPassword: "valid-new-password-15",
          currentPassword: TEST_PASSWORD,
          newPassword: "",
        },
        message: "输入新密码。",
      },
      {
        label: "empty confirm",
        payload: {
          confirmPassword: "",
          currentPassword: TEST_PASSWORD,
          newPassword: "valid-new-password-15",
        },
        message: "再次输入新密码。",
      },
      {
        label: "length 14",
        payload: {
          confirmPassword: "a".repeat(14),
          currentPassword: TEST_PASSWORD,
          newPassword: "a".repeat(14),
        },
        message: "新密码长度必须为 15 至 128 个字符。",
      },
      {
        label: "length 129",
        payload: {
          confirmPassword: "a".repeat(129),
          currentPassword: TEST_PASSWORD,
          newPassword: "a".repeat(129),
        },
        message: "新密码长度必须为 15 至 128 个字符。",
      },
      {
        label: "mismatch",
        payload: {
          confirmPassword: "different-new-password-15",
          currentPassword: TEST_PASSWORD,
          newPassword: "valid-new-password-15",
        },
        message: "两次输入的新密码不一致。",
      },
      {
        label: "same as current",
        payload: {
          confirmPassword: TEST_PASSWORD,
          currentPassword: TEST_PASSWORD,
          newPassword: TEST_PASSWORD,
        },
        message: "新密码必须与当前密码不同。",
      },
    ];

    for (const item of cases) {
      const response = await changePasswordRequest(
        changePasswordRoute,
        cookie,
        item.payload,
      );
      assert.equal(response.status, 400, item.label);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), { message: item.message }, item.label);
    }

    const malformed = await changePasswordRequest(changePasswordRoute, cookie, {
      body: "{not-json",
    });
    assert.equal(malformed.status, 400);
    assert.deepEqual(await malformed.json(), { message: "密码修改失败。" });
    assert.equal((await sessionGet(authRoutes.sessionRoute, cookie)).status, 200);
  });

  it("rejects wrong current password with 401 without CONSOLE_UNAUTHENTICATED and preserves session", async () => {
    const cookie = await loginFor();
    const before = readAdminRow();

    const response = await changePasswordRequest(changePasswordRoute, cookie, {
      confirmPassword: "valid-new-password-15",
      currentPassword: "wrong-current-password",
      newPassword: "valid-new-password-15",
    });
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(body, { message: "当前密码不正确。" });
    assert.equal("code" in body, false);
    assert.deepEqual(readAdminRow(), before);
    assert.equal((await sessionGet(authRoutes.sessionRoute, cookie)).status, 200);
  });

  it("supports 15/128 boundaries and arbitrary characters, revokes all sessions, clears random flag, and prevents secret leakage", async () => {
    await writeConsoleAdminAccount({
      databasePath,
      isRandomInitialPassword: 1,
      passwordHash: TEST_PASSWORD_HASH,
      reminderDismissed: 1,
      username: "custom-owner",
    });

    const cookieDeviceA = await loginFor({ username: "custom-owner" });
    const cookieDeviceB = await loginFor({ username: "custom-owner" });
    assert.equal(countSessionRows(), 2);

    const password15 = "  all-lower-15 ";
    assert.equal(password15.length, 15);
    await configureAuthEnv({ databasePath, origin: TEST_SECURE_ORIGIN });

    const firstSuccess = await changePasswordRequest(
      changePasswordRoute,
      cookieDeviceA,
      {
        confirmPassword: password15,
        currentPassword: TEST_PASSWORD,
        newPassword: password15,
        origin: TEST_SECURE_ORIGIN,
      },
    );
    assert.equal(firstSuccess.status, 200);
    assert.equal(firstSuccess.headers.get("cache-control"), "no-store");
    const firstPayload = await firstSuccess.json();
    assert.deepEqual(firstPayload, { ok: true });
    const clearedCookie = firstSuccess.headers.getSetCookie()[0];
    assert.match(clearedCookie, /^komari_console_session=;/);
    assert.match(clearedCookie, /Max-Age=0/);
    assert.match(clearedCookie, /Secure/);
    assert.equal(JSON.stringify(firstPayload).includes(password15), false);

    assert.equal(countSessionRows(), 0);
    assert.equal((await sessionGet(authRoutes.sessionRoute, cookieDeviceA)).status, 401);
    assert.equal((await sessionGet(authRoutes.sessionRoute, cookieDeviceB)).status, 401);

    const oldLogin = await loginRequest(authRoutes.loginRoute, {
      origin: TEST_SECURE_ORIGIN,
      password: TEST_PASSWORD,
      username: "custom-owner",
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await loginRequest(authRoutes.loginRoute, {
      origin: TEST_SECURE_ORIGIN,
      password: password15,
      username: "custom-owner",
    });
    assert.equal(newLogin.status, 200);
    const newCookie = sessionCookie(newLogin);
    const sessionRes = await sessionGet(authRoutes.sessionRoute, newCookie);
    assert.deepEqual(await sessionRes.json(), {
      isRandomInitialPassword: false,
      reminderDismissed: false,
      username: "custom-owner",
    });

    const password128 = `${"密码!@# 123".repeat(14)}ab`;
    assert.equal(password128.length, 128);
    const secondSuccess = await changePasswordRequest(
      changePasswordRoute,
      newCookie,
      {
        confirmPassword: password128,
        currentPassword: password15,
        newPassword: password128,
        origin: TEST_SECURE_ORIGIN,
      },
    );
    assert.equal(secondSuccess.status, 200);

    const row = readAdminRow();
    assert.equal(row.username, "custom-owner");
    assert.equal(row.is_random_initial_password, 0);
    assert.equal(row.reminder_dismissed, 0);
    assert.equal(
      await passwordMod.verifyConsolePassword(password128, row.password_hash),
      true,
    );

    const finalLogin = await loginRequest(authRoutes.loginRoute, {
      origin: TEST_SECURE_ORIGIN,
      password: password128,
      username: "custom-owner",
    });
    assert.equal(finalLogin.status, 200);

    for (const candidate of [
      databasePath,
      `${databasePath}-wal`,
      `${databasePath}-shm`,
    ].filter((file) => existsSync(file))) {
      const bytes = await readFile(candidate);
      assert.equal(bytes.includes(Buffer.from(password15, "utf8")), false);
      assert.equal(bytes.includes(Buffer.from(password128, "utf8")), false);
    }
  });

  it("preserves maintenance history and shared login attempts across password changes", async () => {
    seedMaintenanceData();
    const before = readMaintenanceSnapshot();
    const cookie = await loginFor();

    withDatabase((database) => {
      database
        .prepare(
          `INSERT INTO console_login_attempts (scope, failures, window_started_at)
           VALUES (?, ?, ?)
           ON CONFLICT(scope) DO UPDATE SET
             failures = excluded.failures,
             window_started_at = excluded.window_started_at`,
        )
        .run("admin", 10, Date.now());
    });
    const beforeWithAttempts = readMaintenanceSnapshot();

    const response = await changePasswordRequest(changePasswordRoute, cookie, {
      confirmPassword: "preserved-data-new-password",
      currentPassword: TEST_PASSWORD,
      newPassword: "preserved-data-new-password",
    });
    assert.equal(response.status, 200);
    assert.deepEqual(readMaintenanceSnapshot(), beforeWithAttempts);
    assert.equal(before.notices.length, 1);

    const throttled = await loginRequest(authRoutes.loginRoute, {
      password: "preserved-data-new-password",
    });
    assert.equal(throttled.status, 429);
  });

  it("rolls back account and sessions on DB write failures without leaking secrets", async () => {
    const cookie = await loginFor();
    const beforeRow = readAdminRow();

    for (const triggerSql of [
      `CREATE TRIGGER fail_account_update
       BEFORE UPDATE ON console_admin_account
       BEGIN
         SELECT RAISE(ABORT, 'synthetic-account-error');
       END`,
      `CREATE TRIGGER fail_session_delete
       BEFORE DELETE ON console_sessions
       BEGIN
         SELECT RAISE(ABORT, 'synthetic-session-error');
       END`,
    ]) {
      withDatabase((database) => {
        database.exec(triggerSql);
      });

      const failed = await changePasswordRequest(changePasswordRoute, cookie, {
        confirmPassword: "should-rollback-new-pass",
        currentPassword: TEST_PASSWORD,
        newPassword: "should-rollback-new-pass",
      });
      const body = await failed.json();

      assert.equal(failed.status, 500);
      assert.equal(failed.headers.get("cache-control"), "no-store");
      assert.deepEqual(body, { message: "密码修改失败。" });
      const serialized = JSON.stringify(body);
      assert.equal(serialized.includes("synthetic-"), false);
      assert.equal(serialized.includes(TEST_PASSWORD), false);
      assert.equal(serialized.includes(TEST_PASSWORD_HASH), false);
      assert.equal(serialized.includes("should-rollback-new-pass"), false);

      assert.deepEqual(readAdminRow(), beforeRow);
      assert.equal(countSessionRows(), 1);
      assert.equal((await sessionGet(authRoutes.sessionRoute, cookie)).status, 200);

      withDatabase((database) => {
        database.exec("DROP TRIGGER IF EXISTS fail_account_update");
        database.exec("DROP TRIGGER IF EXISTS fail_session_delete");
      });
    }
  });

  it("rejects stale credential fingerprint when a concurrent reset/change commits while waiting for lock", async () => {
    const cookie = await loginFor();
    const replacementPassword = "concurrent-reset-password-15";
    const replacementHash = createPasswordHash(replacementPassword);

    const worker = new Worker(CONCURRENT_REPLACEMENT_WORKER, {
      eval: true,
      workerData: { databasePath, replacementHash },
    });

    try {
      await waitForWorkerMessage(worker, "locked");

      const response = await changePasswordRequest(changePasswordRoute, cookie, {
        confirmPassword: "losing-web-password-15",
        currentPassword: TEST_PASSWORD,
        newPassword: "losing-web-password-15",
      });

      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), UNAUTHENTICATED_BODY);
    } finally {
      await worker.terminate();
    }

    const row = readAdminRow();
    assert.equal(row.password_hash, replacementHash);
    assert.equal(
      await passwordMod.verifyConsolePassword(replacementPassword, row.password_hash),
      true,
    );
    assert.equal(
      await passwordMod.verifyConsolePassword("losing-web-password-15", row.password_hash),
      false,
    );

    const loginNew = await loginRequest(authRoutes.loginRoute, {
      password: replacementPassword,
    });
    assert.equal(loginNew.status, 200);
  });
});

describe("KBC-31 client hook and account security card", () => {
  it("reads session username from /api/auth/session and submits password changes directly without /api/proxy", async () => {
    const queryStubUrl = new URL("./react-query-stub.mjs", import.meta.url).href;
    const copyUrl = loadTypeScriptModule("src/lib/settings/copy.ts");
    const hookUrl = loadTypeScriptModule("src/lib/hooks/use-account-password.ts", {
      "@tanstack/react-query": queryStubUrl,
      "@/lib/settings/copy": copyUrl,
    });
    const hookMod = await import(hookUrl);
    const copyMod = await import(copyUrl);

    const navigations = [];
    const requests = [];
    let clearedCount = 0;
    let nextResponse = () =>
      new Response(
        JSON.stringify({
          isRandomInitialPassword: false,
          reminderDismissed: true,
          username: "custom-operator",
        }),
        { headers: { "content-type": "application/json" }, status: 200 },
      );

    globalThis.window = {
      location: {
        pathname: "/config",
        replace(url) {
          navigations.push(url);
        },
      },
    };
    globalThis.fetch = async (input, init = {}) => {
      const req = {
        body: init.body,
        cache: init.cache,
        credentials: init.credentials,
        headers: new Headers(init.headers),
        method: init.method ?? "GET",
        url: String(input),
      };
      requests.push(req);
      return nextResponse(req);
    };

    try {
      resetCapturedHooks();
      configureQueryClient({
        clear: () => {
          clearedCount += 1;
        },
      });

      hookMod.useConsoleSession();
      assert.equal(capturedQueries.length, 1);
      const session = await capturedQueries[0].queryFn();
      assert.equal(session.username, "custom-operator");
      assert.equal(requests[0].url, "/api/auth/session");
      assert.equal(requests[0].cache, "no-store");
      assert.equal(requests[0].credentials, "same-origin");
      assert.doesNotMatch(requests[0].url, /\/api\/proxy/);

      assert.equal(
        hookMod.validatePasswordChangeInput({
          confirmPassword: "a".repeat(15),
          currentPassword: "",
          newPassword: "a".repeat(15),
        }),
        copyMod.SETTINGS_TEXT_COPY["account.current-password-required"],
      );
      assert.equal(
        hookMod.validatePasswordChangeInput({
          confirmPassword: "a".repeat(15),
          currentPassword: "old-password-15",
          newPassword: "",
        }),
        copyMod.SETTINGS_TEXT_COPY["account.new-password-required"],
      );
      assert.equal(
        hookMod.validatePasswordChangeInput({
          confirmPassword: "",
          currentPassword: "old-password-15",
          newPassword: "a".repeat(15),
        }),
        copyMod.SETTINGS_TEXT_COPY["account.confirm-password-required"],
      );
      assert.equal(
        hookMod.validatePasswordChangeInput({
          confirmPassword: "a".repeat(14),
          currentPassword: "old-password-15",
          newPassword: "a".repeat(14),
        }),
        copyMod.SETTINGS_TEXT_COPY["account.password-length"],
      );
      assert.equal(
        hookMod.validatePasswordChangeInput({
          confirmPassword: "a".repeat(129),
          currentPassword: "old-password-15",
          newPassword: "a".repeat(129),
        }),
        copyMod.SETTINGS_TEXT_COPY["account.password-length"],
      );
      assert.equal(
        hookMod.validatePasswordChangeInput({
          confirmPassword: "different-password-15",
          currentPassword: "old-password-15",
          newPassword: "valid-new-password-15",
        }),
        copyMod.SETTINGS_TEXT_COPY["account.password-mismatch"],
      );
      assert.equal(
        hookMod.validatePasswordChangeInput({
          confirmPassword: "same-password-15",
          currentPassword: "same-password-15",
          newPassword: "same-password-15",
        }),
        copyMod.SETTINGS_TEXT_COPY["account.password-same"],
      );
      assert.equal(
        hookMod.validatePasswordChangeInput({
          confirmPassword: "  密码!@# 123456 ",
          currentPassword: "old-password-15",
          newPassword: "  密码!@# 123456 ",
        }),
        null,
      );

      hookMod.useChangeAccountPassword();
      assert.equal(capturedMutations.length, 1);

      nextResponse = () =>
        new Response(JSON.stringify({ message: "当前密码不正确。" }), {
          headers: { "content-type": "application/json" },
          status: 401,
        });
      await assert.rejects(
        capturedMutations[0].mutationFn({
          confirmPassword: "new-valid-password-15",
          currentPassword: "wrong-password",
          newPassword: "new-valid-password-15",
        }),
        (err) => err.message === "当前密码不正确。",
      );
      assert.deepEqual(navigations, []);

      nextResponse = () =>
        new Response(JSON.stringify(UNAUTHENTICATED_BODY), {
          headers: { "content-type": "application/json" },
          status: 401,
        });
      await assert.rejects(
        capturedMutations[0].mutationFn({
          confirmPassword: "new-valid-password-15",
          currentPassword: "old-password",
          newPassword: "new-valid-password-15",
        }),
      );
      assert.deepEqual(navigations, ["/login"]);

      nextResponse = () =>
        new Response(JSON.stringify({ ok: true }), {
          headers: { "content-type": "application/json" },
          status: 200,
        });
      await capturedMutations[0].mutationFn({
        confirmPassword: "new-valid-password-15",
        currentPassword: "old-password",
        newPassword: "new-valid-password-15",
      });
      capturedMutations[0].onSuccess?.();
      assert.equal(clearedCount, 1);
      assert.equal(requests[1].url, "/api/auth/change-password");
      assert.equal(requests[1].method, "POST");
      assert.equal(requests[1].cache, "no-store");
      assert.doesNotMatch(requests[1].url, /\/api\/proxy/);
    } finally {
      delete globalThis.window;
    }
  });

  it("registers the account card and renders real username, notices, autocomplete attributes, and saving copy", async () => {
    const { renderToStaticMarkup } = await import(
      new URL("../../node_modules/react-dom/server.js", import.meta.url).href
    );
    const React = await import(
      new URL("../../node_modules/react/index.js", import.meta.url).href
    );

    const copyUrl = loadTypeScriptModule("src/lib/settings/copy.ts");
    const catalogUrl = loadTypeScriptModule("src/lib/settings/catalog.ts", {
      "./copy": copyUrl,
    });
    const asyncUrl = loadTypeScriptModule("src/lib/async.ts");
    const registryUrl = loadTypeScriptModule(
      "src/components/config/card-registry.tsx",
      {},
    );
    const cssStubUrl = toDataUrl(
      "export default new Proxy({}, { get: (_t, k) => String(k) });",
    );
    const mockHookUrl = toDataUrl(`
      export function useConsoleSession() {
        return {
          data: {
            isRandomInitialPassword: true,
            reminderDismissed: false,
            username: globalThis.__kbc31Username ?? "operator-real",
          },
          isPending: false,
          isError: false,
        };
      }
      export function useChangeAccountPassword() {
        return {
          isPending: Boolean(globalThis.__kbc31Saving),
          mutateAsync: async () => {},
        };
      }
      export function validatePasswordChangeInput() {
        return null;
      }
    `);

    const cardUrl = loadTypeScriptModule(
      "src/components/config/cards/account-security-card.tsx",
      {
        react: new URL("../../node_modules/react/index.js", import.meta.url).href,
        "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
        "@/lib/async": asyncUrl,
        "@/lib/hooks/use-account-password": mockHookUrl,
        "@/lib/settings/catalog": catalogUrl,
        "@/lib/settings/copy": copyUrl,
        "@/components/config/card-registry": registryUrl,
        "@/components/config/settings.module.css": cssStubUrl,
      },
    );

    const registryMod = await import(registryUrl);
    const catalogMod = await import(catalogUrl);
    const cardMod = await import(cardUrl);

    cardMod.registerAccountSecurityCard();
    const renderer = registryMod.getRegisteredSettingsCard("account");
    assert.equal(typeof renderer, "function");

    const accountCardMeta = catalogMod.SETTINGS_CARDS.find(
      (c) => c.id === "account",
    );
    assert.ok(accountCardMeta);

    globalThis.__kbc31Username = "operator-real";
    globalThis.__kbc31Saving = false;
    const html = renderToStaticMarkup(
      React.createElement(() =>
        renderer({
          card: accountCardMeta,
          detailsByResourceId: {},
          registerDraftController: () => () => {},
        }),
      ),
    );

    assert.match(html, /data-card-id="account"/);
    assert.match(html, /管理账户/);
    assert.match(html, /修改控制台管理员的登录密码。/);
    assert.match(html, /修改密码后，所有已登录设备都需要重新登录。/);
    assert.match(html, /不要求特定的字符组合。/);
    assert.match(html, /支持粘贴密码。/);
    assert.match(html, /支持密码管理器填充。/);
    assert.match(html, /value="operator-real"/);
    assert.doesNotMatch(html, /value="admin"/);
    assert.match(html, /autoComplete="username"/i);
    assert.match(html, /autoComplete="current-password"/i);
    assert.match(html, /autoComplete="new-password"/i);
    assert.match(html, /placeholder="输入当前密码"/);
    assert.match(html, /placeholder="输入新密码"/);
    assert.match(html, /placeholder="再次输入新密码"/);
    assert.match(html, />保存</);

    globalThis.__kbc31Saving = true;
    const savingHtml = renderToStaticMarkup(
      React.createElement(() =>
        renderer({
          card: accountCardMeta,
          detailsByResourceId: {},
          registerDraftController: () => () => {},
        }),
      ),
    );
    assert.match(savingHtml, />正在修改密码…</);

    delete globalThis.__kbc31Username;
    delete globalThis.__kbc31Saving;
  });
});

function withDatabase(operation) {
  const database = new DatabaseSync(databasePath);
  try {
    database.exec("PRAGMA busy_timeout = 5000;");
    return operation(database);
  } finally {
    database.close();
  }
}

function readAdminRow() {
  return withDatabase((database) => ({
    ...database
      .prepare(
        `SELECT username, password_hash, is_random_initial_password,
                reminder_dismissed, created_at, updated_at
         FROM console_admin_account
         WHERE id = 1`,
      )
      .get(),
  }));
}

function countSessionRows() {
  return withDatabase((database) =>
    Number(
      database.prepare("SELECT COUNT(*) AS count FROM console_sessions").get()
        .count,
    ),
  );
}

function seedMaintenanceData() {
  withDatabase((database) => {
    maintenanceSchemaMod.ensureMaintenanceSchema(database);
    database
      .prepare(
        `INSERT INTO maintenance_notices
          (id, submission_id, input_fingerprint, title, content,
           maintenance_time, target_group_ids, mode, planned_at, status,
           version, created_at, updated_at, started_at, ended_at,
           last_executed_attempt_ended_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        "notice-1",
        "sub-1",
        "fp-1",
        "维护通知",
        "内容",
        "2026-11-29 20:00",
        "[101]",
        "immediate",
        null,
        "sent",
        1,
        1_700_000_000_000,
        1_700_000_000_000,
        1_700_000_000_000,
        1_700_000_001_000,
        1_700_000_001_000,
      );
  });
}

function readMaintenanceSnapshot() {
  return withDatabase((database) => {
    const rows = (sql) =>
      database
        .prepare(sql)
        .all()
        .map((row) => ({ ...row }));
    return {
      attempts: rows("SELECT * FROM maintenance_attempts ORDER BY id"),
      loginAttempts: rows("SELECT * FROM console_login_attempts ORDER BY scope"),
      notices: rows("SELECT * FROM maintenance_notices ORDER BY id"),
      results: rows("SELECT * FROM maintenance_attempt_results ORDER BY attempt_id"),
      retrySubmissions: rows(
        "SELECT * FROM maintenance_retry_submissions ORDER BY submission_key",
      ),
    };
  });
}

const CONCURRENT_REPLACEMENT_WORKER = `
  const { DatabaseSync } = require("node:sqlite");
  const { parentPort, workerData } = require("node:worker_threads");

  const database = new DatabaseSync(workerData.databasePath);
  database.exec("PRAGMA busy_timeout = 5000;");
  database.exec("BEGIN IMMEDIATE");
  database
    .prepare(
      "UPDATE console_admin_account SET password_hash = ?, " +
        "is_random_initial_password = 1, reminder_dismissed = 0, " +
        "updated_at = ? WHERE id = 1",
    )
    .run(workerData.replacementHash, Date.now());
  parentPort.postMessage("locked");
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
  database.exec("COMMIT");
  database.close();
`;

function waitForWorkerMessage(worker, expected) {
  return new Promise((resolve, reject) => {
    function handleMessage(message) {
      if (message !== expected) {
        return;
      }
      worker.off("error", handleError);
      worker.off("message", handleMessage);
      resolve();
    }
    function handleError(error) {
      worker.off("error", handleError);
      worker.off("message", handleMessage);
      reject(error);
    }
    worker.on("error", handleError);
    worker.on("message", handleMessage);
  });
}
