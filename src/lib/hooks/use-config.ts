import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { observePromise } from "@/lib/async";
import { buildAuditHeaders, createRequestId } from "@/lib/http/audit";
import { apiFetch, formatStrongEtag } from "@/lib/http/client";
import type { components } from "@/types/komari-api";

export type ConfigResourceDetail = components["schemas"]["ConfigResourceDetail"];
export type ConfigResourceListResponse =
  components["schemas"]["ConfigResourceListResponse"];
export type ConfigFieldUpdateRequest =
  components["schemas"]["ConfigFieldUpdateRequest"];

export const CONFIG_V2_RESOURCES_QUERY_KEY = ["config", "v2", "resources"] as const;

export function configV2DetailQueryKey(resourceId: string | null) {
  return ["config", "v2", "detail", resourceId] as const;
}

export async function fetchConfigResources(): Promise<ConfigResourceListResponse> {
  return apiFetch<ConfigResourceListResponse>(
    "/api/v2/komari-management-config/resources",
  );
}

export async function fetchConfigDetail(
  resourceId: string,
): Promise<ConfigResourceDetail> {
  return apiFetch<ConfigResourceDetail>(
    `/api/v2/komari-management-config/resources/${encodeURIComponent(resourceId)}`,
  );
}

export type PatchConfigFieldInput = {
  resourceId: string;
  fieldName: string;
  revision: number;
  auditReason: string;
  data: ConfigFieldUpdateRequest;
};

export async function patchConfigField({
  resourceId,
  fieldName,
  revision,
  auditReason,
  data,
}: PatchConfigFieldInput): Promise<ConfigResourceDetail> {
  return apiFetch<ConfigResourceDetail>(
    `/api/v2/komari-management-config/resources/${encodeURIComponent(resourceId)}/fields/${encodeURIComponent(fieldName)}`,
    {
      method: "PATCH",
      body: data,
      headers: {
        ...buildAuditHeaders(auditReason, createRequestId("web-config")),
        "If-Match": formatStrongEtag(revision),
      },
    },
  );
}

export function useConfigResources() {
  return useQuery({
    queryKey: CONFIG_V2_RESOURCES_QUERY_KEY,
    queryFn: fetchConfigResources,
  });
}

export function useConfigDetail(resourceId: string | null) {
  return useQuery({
    queryKey: configV2DetailQueryKey(resourceId),
    queryFn: () => fetchConfigDetail(resourceId ?? ""),
    enabled: Boolean(resourceId),
  });
}

export function useUpdateConfigField() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: patchConfigField,
    onSuccess: (updatedDetail, variables) => {
      queryClient.setQueryData(
        configV2DetailQueryKey(variables.resourceId),
        updatedDetail,
      );
      observePromise(
        queryClient.invalidateQueries({
          queryKey: CONFIG_V2_RESOURCES_QUERY_KEY,
        }),
      );
    },
  });
}
