import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { observePromise } from "@/lib/async";
import { buildAuditHeaders, createRequestId } from "@/lib/http/audit";
import { apiFetch, formatStrongEtag } from "@/lib/http/client";
import {
  type DshPromptKind,
  extractSystemOneValues,
  FIXED_PROMPT_AUDIT_REASON,
  PROMPT_REQUEST_ID_PREFIX,
  SYSTEM_ONE_RESOURCE_ID,
  type SystemOnePromptValues,
} from "@/lib/prompt/catalog";
import type { components } from "@/types/komari-api";

export type DshPromptResponse = components["schemas"]["DshPromptResponse"];
export type DshPromptPutRequest = components["schemas"]["DshPromptPutRequest"];
export type PromptResourceDetail = components["schemas"]["PromptResourceDetail"];

export const SYSTEM_ONE_PROMPT_QUERY_KEY = [
  "prompt",
  "v2",
  "resource",
  SYSTEM_ONE_RESOURCE_ID,
] as const;

/** Query key isolating chat and summary prompt cache entries. */
export function dshPromptQueryKey(kind: DshPromptKind) {
  return ["prompt", "v2", "dsh", kind] as const;
}

/** Fetch one DSH prompt (`chat` or `summary`) with its concurrency ETag. */
export async function fetchDshPrompt(
  kind: DshPromptKind,
): Promise<DshPromptResponse> {
  return apiFetch<DshPromptResponse>(
    `/api/v2/komari-agent/prompts/${encodeURIComponent(kind)}`,
  );
}

export type PutDshPromptInput = {
  kind: DshPromptKind;
  etag: string;
  value: string;
};

function buildPromptWriteHeaders(etagOrRevision: number | string): Record<string, string> {
  return {
    ...buildAuditHeaders(
      FIXED_PROMPT_AUDIT_REASON,
      createRequestId(PROMPT_REQUEST_ID_PREFIX),
    ),
    "If-Match": formatStrongEtag(etagOrRevision),
  };
}

/** Replace one DSH prompt using strong ETag concurrency control and fixed audit reason. */
export async function putDshPrompt({
  kind,
  etag,
  value,
}: PutDshPromptInput): Promise<DshPromptResponse> {
  if (!etag.trim()) {
    throw new Error("缺少并发版本标识，请拉取最新内容后再保存。");
  }

  const payload: DshPromptPutRequest = { value };

  return apiFetch<DshPromptResponse>(
    `/api/v2/komari-agent/prompts/${encodeURIComponent(kind)}`,
    {
      method: "PUT",
      body: payload,
      headers: buildPromptWriteHeaders(etag),
    },
  );
}

/** Fetch the 11-column System One decision prompt resource. */
export async function fetchSystemOnePrompt(): Promise<PromptResourceDetail> {
  return apiFetch<PromptResourceDetail>(
    `/api/v2/komari-management-prompt/resources/${SYSTEM_ONE_RESOURCE_ID}`,
  );
}

export type PutSystemOnePromptInput = {
  revision: number;
  values: SystemOnePromptValues;
};

/** Atomically replace all 11 System One prompt columns with strong revision If-Match. */
export async function putSystemOnePrompt({
  revision,
  values,
}: PutSystemOnePromptInput): Promise<PromptResourceDetail> {
  if (!Number.isInteger(revision) || revision <= 0) {
    throw new Error("缺少有效修订版本号，请拉取最新内容后再保存。");
  }

  const payload = extractSystemOneValues(values);

  return apiFetch<PromptResourceDetail>(
    `/api/v2/komari-management-prompt/resources/${SYSTEM_ONE_RESOURCE_ID}`,
    {
      method: "PUT",
      body: payload,
      headers: buildPromptWriteHeaders(revision),
    },
  );
}

/** Read query hook for either `chat` or `summary` DSH prompt. */
export function useDshPrompt(kind: DshPromptKind, enabled = true) {
  return useQuery({
    queryKey: dshPromptQueryKey(kind),
    queryFn: () => fetchDshPrompt(kind),
    enabled,
  });
}

/** Mutation hook for updating one DSH prompt without automatic retries. */
export function useUpdateDshPrompt() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: putDshPrompt,
    onSuccess: (updatedPrompt, variables) => {
      queryClient.setQueryData(
        dshPromptQueryKey(variables.kind),
        updatedPrompt,
      );
      observePromise(
        queryClient.invalidateQueries({
          queryKey: dshPromptQueryKey(variables.kind),
        }),
      );
    },
  });
}

/** Read query hook for the System One decision prompt resource. */
export function useSystemOnePrompt(enabled = true) {
  return useQuery({
    queryKey: SYSTEM_ONE_PROMPT_QUERY_KEY,
    queryFn: fetchSystemOnePrompt,
    enabled,
  });
}

/** Mutation hook for atomically replacing all 11 System One prompt columns. */
export function useUpdateSystemOnePrompt() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: putSystemOnePrompt,
    onSuccess: (updatedDetail) => {
      queryClient.setQueryData(SYSTEM_ONE_PROMPT_QUERY_KEY, updatedDetail);
      observePromise(
        queryClient.invalidateQueries({
          queryKey: SYSTEM_ONE_PROMPT_QUERY_KEY,
        }),
      );
    },
  });
}
