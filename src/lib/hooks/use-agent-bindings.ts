import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { observePromise } from "@/lib/async";
import { buildAuditHeaders, createRequestId } from "@/lib/http/audit";
import { apiFetch, formatStrongEtag } from "@/lib/http/client";
import type { components } from "@/types/komari-api";

export type DshBindingResponse = components["schemas"]["DshBindingResponse"];
export type DshBindingPutRequest = components["schemas"]["DshBindingPutRequest"];
export type AgentBindingKind = DshBindingResponse["kind"];

/** Query key isolating chat and summary binding cache entries. */
export function agentBindingQueryKey(kind: AgentBindingKind) {
  return ["agent", "binding", kind] as const;
}

/** Fetch one DSH model binding by kind (`chat` or `summary`). */
export async function fetchAgentBinding(
  kind: AgentBindingKind,
): Promise<DshBindingResponse> {
  return apiFetch<DshBindingResponse>(
    `/api/v2/komari-agent/bindings/${encodeURIComponent(kind)}`,
  );
}

export type PutAgentBindingInput = {
  kind: AgentBindingKind;
  etag: string;
  auditReason: string;
  data: DshBindingPutRequest;
};

/** Replace one DSH model binding using strong ETag concurrency control and audit headers. */
export async function putAgentBinding({
  kind,
  etag,
  auditReason,
  data,
}: PutAgentBindingInput): Promise<DshBindingResponse> {
  if (!etag.trim()) {
    throw new Error("缺少并发版本标识，请重新加载后再保存。");
  }

  const payload: DshBindingPutRequest = {
    provider: data.provider,
    model: data.model,
    reasoningEffort: data.reasoningEffort ?? null,
  };

  return apiFetch<DshBindingResponse>(
    `/api/v2/komari-agent/bindings/${encodeURIComponent(kind)}`,
    {
      method: "PUT",
      body: payload,
      headers: {
        ...buildAuditHeaders(auditReason, createRequestId("web-binding")),
        "If-Match": formatStrongEtag(etag),
      },
    },
  );
}

/** Read query hook for either the `chat` or `summary` agent binding. */
export function useAgentBinding(kind: AgentBindingKind) {
  return useQuery({
    queryKey: agentBindingQueryKey(kind),
    queryFn: () => fetchAgentBinding(kind),
  });
}

/** Mutation hook for updating a single agent binding without cross-overwriting sibling caches. */
export function useUpdateAgentBinding() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: putAgentBinding,
    onSuccess: (updatedBinding, variables) => {
      queryClient.setQueryData(
        agentBindingQueryKey(variables.kind),
        updatedBinding,
      );
      observePromise(
        queryClient.invalidateQueries({
          queryKey: agentBindingQueryKey(variables.kind),
        }),
      );
    },
  });
}
