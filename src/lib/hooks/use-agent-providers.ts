import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { observePromise } from "@/lib/async";
import { buildAuditHeaders, createRequestId } from "@/lib/http/audit";
import { apiFetch, formatStrongEtag } from "@/lib/http/client";
import type { components } from "@/types/komari-api";

export type DshProviderDefinition = components["schemas"]["DshProviderDefinition"];
export type DshProviderDetail = components["schemas"]["DshProviderDetail"];
export type DshProviderListResponse = components["schemas"]["DshProviderListResponse"];
export type DshProviderModel = components["schemas"]["DshProviderModel"];
export type DshProviderModelInput = components["schemas"]["DshProviderModelInput"];
export type DshProviderPutRequest = components["schemas"]["DshProviderPutRequest"];
export type DshCredentialResponse = components["schemas"]["DshCredentialResponse"];
export type DshCredentialPutRequest = components["schemas"]["DshCredentialPutRequest"];

export const AGENT_PROVIDERS_LIST_QUERY_KEY = ["agent", "providers", "list"] as const;

export function agentProviderDetailQueryKey(provider: string | null) {
  return ["agent", "providers", "detail", provider] as const;
}

export function agentProviderCredentialQueryKey(provider: string | null) {
  return ["agent", "providers", "credential", provider] as const;
}

function buildRequiredIfMatchHeader(etag?: string | null): Record<string, string> {
  const trimmed = etag?.trim() ?? "";
  if (!trimmed) {
    throw new Error("缺少有效版本号，请刷新后重试。");
  }

  return {
    "If-Match": formatStrongEtag(trimmed),
  };
}

/** Fetch the configured DSH providers list and supported protocols. */
export async function fetchAgentProviders(): Promise<DshProviderListResponse> {
  return apiFetch<DshProviderListResponse>("/api/v2/komari-agent/providers");
}

/** Fetch one DSH provider definition and its collection ETag. */
export async function fetchAgentProviderDetail(
  provider: string,
): Promise<DshProviderDetail> {
  return apiFetch<DshProviderDetail>(
    `/api/v2/komari-agent/providers/${encodeURIComponent(provider)}`,
  );
}

/** Fetch credential metadata (configured/source/writable/etag) for one provider. */
export async function fetchAgentProviderCredential(
  provider: string,
): Promise<DshCredentialResponse> {
  return apiFetch<DshCredentialResponse>(
    `/api/v2/komari-agent/providers/${encodeURIComponent(provider)}/credential`,
  );
}

export type UpdateAgentProviderInput = {
  provider: string;
  data: DshProviderPutRequest;
  etag?: string | null;
  auditReason?: string;
};

/** Create or update a DSH provider definition with optimistic concurrency and audit headers. */
export async function putAgentProvider({
  provider,
  data,
  etag,
  auditReason,
}: UpdateAgentProviderInput): Promise<DshProviderDetail> {
  return apiFetch<DshProviderDetail>(
    `/api/v2/komari-agent/providers/${encodeURIComponent(provider)}`,
    {
      method: "PUT",
      body: data,
      headers: {
        ...buildAuditHeaders(
          auditReason ?? `更新模型提供方 ${provider}`,
          createRequestId("web-agent"),
        ),
        ...buildRequiredIfMatchHeader(etag),
      },
    },
  );
}

export type UpdateAgentProviderCredentialInput = {
  provider: string;
  value: string;
  etag?: string | null;
  auditReason?: string;
};

/** Update a DSH provider credential without placing secret values in audit headers. */
export async function putAgentProviderCredential({
  provider,
  value,
  etag,
  auditReason,
}: UpdateAgentProviderCredentialInput): Promise<DshCredentialResponse> {
  const payload: DshCredentialPutRequest = { value };

  return apiFetch<DshCredentialResponse>(
    `/api/v2/komari-agent/providers/${encodeURIComponent(provider)}/credential`,
    {
      method: "PUT",
      body: payload,
      headers: {
        ...buildAuditHeaders(
          auditReason ?? `更新模型提供方凭据 ${provider}`,
          createRequestId("web-agent"),
        ),
        ...buildRequiredIfMatchHeader(etag),
      },
    },
  );
}

/** Query hook for the DSH providers collection and protocol options. */
export function useAgentProviders() {
  return useQuery({
    queryKey: AGENT_PROVIDERS_LIST_QUERY_KEY,
    queryFn: fetchAgentProviders,
  });
}

/** Query hook for a single DSH provider detail. */
export function useAgentProviderDetail(provider: string | null) {
  return useQuery({
    queryKey: agentProviderDetailQueryKey(provider),
    queryFn: () => fetchAgentProviderDetail(provider ?? ""),
    enabled: Boolean(provider && provider.trim()),
  });
}

/** Query hook for a single DSH provider's credential metadata. */
export function useAgentProviderCredential(provider: string | null) {
  return useQuery({
    queryKey: agentProviderCredentialQueryKey(provider),
    queryFn: () => fetchAgentProviderCredential(provider ?? ""),
    enabled: Boolean(provider && provider.trim()),
  });
}

/** Mutation hook for creating or updating a DSH provider definition. */
export function useUpdateAgentProvider() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: putAgentProvider,
    onSuccess: (updatedDetail, variables) => {
      queryClient.setQueryData(
        agentProviderDetailQueryKey(variables.provider),
        updatedDetail,
      );
      observePromise(
        queryClient.invalidateQueries({
          queryKey: AGENT_PROVIDERS_LIST_QUERY_KEY,
        }),
      );
      observePromise(
        queryClient.invalidateQueries({
          queryKey: agentProviderCredentialQueryKey(variables.provider),
        }),
      );
    },
  });
}

/** Mutation hook for updating a DSH provider credential. */
export function useUpdateAgentProviderCredential() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: putAgentProviderCredential,
    onSuccess: (updatedCredential, variables) => {
      queryClient.setQueryData(
        agentProviderCredentialQueryKey(variables.provider),
        updatedCredential,
      );
    },
  });
}
