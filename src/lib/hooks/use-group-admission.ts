import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { observePromise } from "@/lib/async";
import { buildAuditHeaders, createRequestId } from "@/lib/http/audit";
import {
  ApiError,
  apiFetch,
  apiFetchWithMeta,
  formatStrongEtag,
  isRevisionConflictError,
  isSessionExpiredError,
  isUnknownOutcomeError,
} from "@/lib/http/client";
import { SETTINGS_FIELD_COPY, SETTINGS_TEXT_COPY } from "@/lib/settings/copy";

export type GroupAdmissionMode = "blacklist" | "whitelist";

export type GroupAdmissionFieldName = "mode" | "group_ids";

export type GroupAdmissionPolicy = {
  readonly mode: GroupAdmissionMode;
  readonly group_ids: readonly number[];
};

export type GroupAdmissionPolicySnapshot = {
  readonly policy: GroupAdmissionPolicy;
  readonly revision: number;
  readonly updated_at: string;
  readonly etag?: string | null;
};

export type GroupAdmissionRuntimeStatusValue = "ready" | "degraded" | "failed";

export type GroupAdmissionStatus = {
  readonly status: GroupAdmissionRuntimeStatusValue;
  readonly effective_revision: number | null;
  readonly configured_revision: number | null;
  readonly problem_code?: string | null;
  readonly message?: string | null;
  readonly updated_at?: string | null;
};

export type PutGroupAdmissionPolicyInput = {
  readonly mode: GroupAdmissionMode;
  readonly group_ids: readonly number[];
  readonly revision: number;
  readonly changedFields?: readonly GroupAdmissionFieldName[];
};

export type GroupIdsDraftParseResult =
  | { readonly ok: true; readonly groupIds: number[] }
  | { readonly ok: false; readonly errors: Readonly<Record<number, string>> };

export type GroupAdmissionSaveErrorOutcome =
  | { readonly kind: "session_expired"; readonly message: string }
  | { readonly kind: "revision_conflict"; readonly message: string }
  | {
      readonly kind: "snapshot_publish_failed";
      readonly persisted: true;
      readonly configuredRevision: number | null;
      readonly message: string;
    }
  | { readonly kind: "unknown"; readonly title: string; readonly message: string }
  | { readonly kind: "failed"; readonly message: string };

export const GROUP_ADMISSION_POLICY_QUERY_KEY = [
  "group-admission",
  "policy",
] as const;

export const GROUP_ADMISSION_STATUS_QUERY_KEY = [
  "group-admission",
  "status",
] as const;

const POSITIVE_GROUP_ID_PATTERN = /^[1-9][0-9]*$/;
const INVALID_GROUP_ID_MESSAGE = "群号必须为正整数。";

/** Validate a single raw group ID string as a safe positive integer. */
export function validateGroupIdEntry(
  raw: string,
): { readonly ok: true; readonly value: number } | { readonly ok: false; readonly message: string } {
  const trimmed = raw.trim();
  if (!POSITIVE_GROUP_ID_PATTERN.test(trimmed)) {
    return { ok: false, message: INVALID_GROUP_ID_MESSAGE };
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return { ok: false, message: INVALID_GROUP_ID_MESSAGE };
  }

  return { ok: true, value: parsed };
}

/**
 * Parse and deduplicate draft string entries, skipping blank rows while
 * rejecting any non-empty invalid group ID.
 */
export function parseGroupIdsDraft(
  entries: readonly string[],
): GroupIdsDraftParseResult {
  const errors: Record<number, string> = {};
  const seen = new Set<number>();
  const groupIds: number[] = [];

  entries.forEach((entry, index) => {
    if (entry.trim() === "") {
      return;
    }

    const result = validateGroupIdEntry(entry);
    if (!result.ok) {
      errors[index] = result.message;
      return;
    }

    if (!seen.has(result.value)) {
      seen.add(result.value);
      groupIds.push(result.value);
    }
  });

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, groupIds };
}

/**
 * Build an audit reason using only card and field names so group IDs and mode
 * values never enter request headers.
 */
export function buildGroupAdmissionAuditReason(
  changedFields?: readonly GroupAdmissionFieldName[],
): string {
  const cardTitle = SETTINGS_TEXT_COPY["card.group-admission.title"];
  const fieldLabels = (
    changedFields && changedFields.length > 0
      ? changedFields
      : (["mode", "group_ids"] as const)
  ).map((field) =>
    field === "mode"
      ? SETTINGS_FIELD_COPY["group-admission.policy.mode"].label
      : SETTINGS_FIELD_COPY["group-admission.policy.group_ids"].label,
  );
  const uniqueLabels = Array.from(new Set(fieldLabels));

  return `更新设置：${cardTitle}（${uniqueLabels.join("、")}）`;
}

/** Normalize and validate an array of numeric group IDs before PUT. */
function normalizeValidatedGroupIds(groupIds: readonly number[]): number[] {
  const seen = new Set<number>();
  const normalized: number[] = [];

  for (const id of groupIds) {
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new Error(INVALID_GROUP_ID_MESSAGE);
    }
    if (!seen.has(id)) {
      seen.add(id);
      normalized.push(id);
    }
  }

  return normalized;
}

export async function fetchGroupAdmissionPolicy(): Promise<GroupAdmissionPolicySnapshot> {
  const meta = await apiFetchWithMeta<GroupAdmissionPolicySnapshot>(
    "/api/v2/group-admission/policy",
  );
  return {
    ...meta.data,
    etag: meta.etag,
  };
}

export async function fetchGroupAdmissionStatus(): Promise<GroupAdmissionStatus> {
  return apiFetch<GroupAdmissionStatus>("/api/v2/group-admission/status");
}

export async function putGroupAdmissionPolicy({
  mode,
  group_ids,
  revision,
  changedFields,
}: PutGroupAdmissionPolicyInput): Promise<GroupAdmissionPolicySnapshot> {
  const normalizedIds = normalizeValidatedGroupIds(group_ids);
  const meta = await apiFetchWithMeta<GroupAdmissionPolicySnapshot>(
    "/api/v2/group-admission/policy",
    {
      method: "PUT",
      body: {
        mode,
        group_ids: normalizedIds,
      },
      headers: {
        ...buildAuditHeaders(
          buildGroupAdmissionAuditReason(changedFields),
          createRequestId("web-admission"),
        ),
        "If-Match": formatStrongEtag(revision),
      },
    },
  );

  return {
    ...meta.data,
    etag: meta.etag,
  };
}

export function isSnapshotPublishFailedError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 503 &&
    error.code === "snapshot_publish_failed"
  );
}

function extractConfiguredRevision(payload: unknown): number | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const candidates: unknown[] = [Reflect.get(payload, "configured_revision")];
  const detail = Reflect.get(payload, "detail");
  if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    candidates.unshift(Reflect.get(detail, "configured_revision"));
  }

  for (const candidate of candidates) {
    if (typeof candidate === "number" && Number.isSafeInteger(candidate)) {
      return candidate;
    }
  }

  return null;
}

/** Classify a PUT error into a concrete UI outcome without dropping draft state. */
export function classifyGroupAdmissionSaveError(
  error: unknown,
): GroupAdmissionSaveErrorOutcome {
  if (isSessionExpiredError(error)) {
    return {
      kind: "session_expired",
      message: SETTINGS_TEXT_COPY["save.session-expired"],
    };
  }

  if (isRevisionConflictError(error)) {
    return {
      kind: "revision_conflict",
      message: SETTINGS_TEXT_COPY["save.revision-conflict"],
    };
  }

  if (isSnapshotPublishFailedError(error)) {
    const payload = error instanceof ApiError ? error.payload : null;
    return {
      kind: "snapshot_publish_failed",
      persisted: true,
      configuredRevision: extractConfiguredRevision(payload),
      message: SETTINGS_TEXT_COPY["group-admission.publish-failed"],
    };
  }

  if (isUnknownOutcomeError(error)) {
    return {
      kind: "unknown",
      title: SETTINGS_TEXT_COPY["save.unknown"],
      message: SETTINGS_TEXT_COPY["save.unknown-message"],
    };
  }

  return {
    kind: "failed",
    message: SETTINGS_TEXT_COPY["save.failed"],
  };
}

export function useGroupAdmissionPolicy() {
  return useQuery({
    queryKey: GROUP_ADMISSION_POLICY_QUERY_KEY,
    queryFn: fetchGroupAdmissionPolicy,
  });
}

export function useGroupAdmissionStatus() {
  return useQuery({
    queryKey: GROUP_ADMISSION_STATUS_QUERY_KEY,
    queryFn: fetchGroupAdmissionStatus,
  });
}

export function useUpdateGroupAdmissionPolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: putGroupAdmissionPolicy,
    onSuccess: (updatedSnapshot) => {
      queryClient.setQueryData(
        GROUP_ADMISSION_POLICY_QUERY_KEY,
        updatedSnapshot,
      );
      observePromise(
        queryClient.invalidateQueries({
          queryKey: GROUP_ADMISSION_STATUS_QUERY_KEY,
        }),
      );
    },
    onError: (error) => {
      if (isSnapshotPublishFailedError(error)) {
        observePromise(
          queryClient.invalidateQueries({
            queryKey: GROUP_ADMISSION_POLICY_QUERY_KEY,
          }),
        );
        observePromise(
          queryClient.invalidateQueries({
            queryKey: GROUP_ADMISSION_STATUS_QUERY_KEY,
          }),
        );
      }
    },
  });
}
