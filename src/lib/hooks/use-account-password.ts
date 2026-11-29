import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { SETTINGS_TEXT_COPY } from "@/lib/settings/copy";

const SESSION_PATH = "/api/auth/session";
const CHANGE_PASSWORD_PATH = "/api/auth/change-password";
// Wire marker mirrored by src/lib/server/auth.ts; do not import server auth here.
const CONSOLE_UNAUTHENTICATED_CODE = "CONSOLE_UNAUTHENTICATED";
const SESSION_LOAD_FAILED_MESSAGE = "读取当前账户信息失败。";

export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;
export const CONSOLE_SESSION_QUERY_KEY = ["auth", "session"] as const;

export type ConsoleSessionInfo = {
  readonly isRandomInitialPassword: boolean;
  readonly reminderDismissed: boolean;
  readonly username: string;
};

export type ChangePasswordInput = {
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly confirmPassword: string;
};

/**
 * Validate password-change inputs on the client with the same rules and Chinese
 * copy enforced by the server endpoint. Does not trim or restrict characters.
 */
export function validatePasswordChangeInput({
  currentPassword,
  newPassword,
  confirmPassword,
}: ChangePasswordInput): string | null {
  if (currentPassword.length === 0) {
    return SETTINGS_TEXT_COPY["account.current-password-required"];
  }

  if (newPassword.length === 0) {
    return SETTINGS_TEXT_COPY["account.new-password-required"];
  }

  if (confirmPassword.length === 0) {
    return SETTINGS_TEXT_COPY["account.confirm-password-required"];
  }

  if (
    newPassword.length < PASSWORD_MIN_LENGTH ||
    newPassword.length > PASSWORD_MAX_LENGTH
  ) {
    return SETTINGS_TEXT_COPY["account.password-length"];
  }

  if (newPassword !== confirmPassword) {
    return SETTINGS_TEXT_COPY["account.password-mismatch"];
  }

  if (newPassword === currentPassword) {
    return SETTINGS_TEXT_COPY["account.password-same"];
  }

  return null;
}

/** Read the authenticated console administrator session metadata. */
export function useConsoleSession() {
  return useQuery({
    queryKey: CONSOLE_SESSION_QUERY_KEY,
    queryFn: fetchConsoleSession,
  });
}

/**
 * Submit an atomic administrator password change directly to the console auth
 * endpoint and clear cached query data after the server revokes sessions.
 */
export function useChangeAccountPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: requestChangePassword,
    onSuccess: () => {
      queryClient?.clear();
    },
  });
}

async function fetchConsoleSession(): Promise<ConsoleSessionInfo> {
  let response: Response;

  try {
    response = await fetch(SESSION_PATH, {
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch {
    throw new Error(SESSION_LOAD_FAILED_MESSAGE);
  }

  const payload = await readJsonBody(response);

  if (response.status === 401 && isConsoleUnauthenticated(payload)) {
    redirectToLogin();
  }

  if (!response.ok) {
    throw new Error(readMessage(payload) ?? SESSION_LOAD_FAILED_MESSAGE);
  }

  if (!isSessionInfoPayload(payload)) {
    throw new Error(SESSION_LOAD_FAILED_MESSAGE);
  }

  return payload;
}

async function requestChangePassword(input: ChangePasswordInput): Promise<void> {
  let response: Response;

  try {
    response = await fetch(CHANGE_PASSWORD_PATH, {
      body: JSON.stringify(input),
      cache: "no-store",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      method: "POST",
    });
  } catch {
    throw new Error(SETTINGS_TEXT_COPY["account.failure"]);
  }

  const payload = await readJsonBody(response);

  if (response.status === 401 && isConsoleUnauthenticated(payload)) {
    redirectToLogin();
  }

  if (!response.ok) {
    throw new Error(
      readMessage(payload) ?? SETTINGS_TEXT_COPY["account.failure"],
    );
  }

  if (!isOkPayload(payload)) {
    throw new Error(SETTINGS_TEXT_COPY["account.failure"]);
  }
}

function isSessionInfoPayload(payload: unknown): payload is ConsoleSessionInfo {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const username = Reflect.get(payload, "username");
  const isRandom = Reflect.get(payload, "isRandomInitialPassword");
  const dismissed = Reflect.get(payload, "reminderDismissed");

  return (
    typeof username === "string" &&
    username.length > 0 &&
    typeof isRandom === "boolean" &&
    typeof dismissed === "boolean"
  );
}

function isOkPayload(payload: unknown) {
  return (
    !!payload &&
    typeof payload === "object" &&
    Reflect.get(payload, "ok") === true
  );
}

function isConsoleUnauthenticated(payload: unknown) {
  return (
    !!payload &&
    typeof payload === "object" &&
    Reflect.get(payload, "code") === CONSOLE_UNAUTHENTICATED_CODE
  );
}

function redirectToLogin() {
  if (typeof window === "undefined" || window.location.pathname === "/login") {
    return;
  }

  window.location.replace("/login");
}

async function readJsonBody(response: Response) {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

function readMessage(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const message = Reflect.get(payload, "message");
  return typeof message === "string" && message.trim() ? message : null;
}
