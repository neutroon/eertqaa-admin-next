import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  wkilSettingsService,
  UpdateWkilSettingsRequest,
  WkilSettingsView,
} from "@/services/wkilSettings";

export const WKIL_SETTINGS_QUERY_KEY = ["wkil-settings"] as const;

export function useWkilSettings(enabled = true) {
  return useQuery({
    queryKey: WKIL_SETTINGS_QUERY_KEY,
    queryFn: () => wkilSettingsService.getSettings(),
    enabled,
    retry: false,
  });
}

function useWkilMutation<TVars>(
  mutationFn: (vars: TVars) => Promise<WkilSettingsView>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      queryClient.setQueryData(WKIL_SETTINGS_QUERY_KEY, data);
    },
    onError: () => {
      // The server state may have moved on (e.g. 409 conflicts); refresh it.
      queryClient.invalidateQueries({ queryKey: WKIL_SETTINGS_QUERY_KEY });
    },
  });
}

export function useUpdateWkilSettings() {
  return useWkilMutation((data: UpdateWkilSettingsRequest) =>
    wkilSettingsService.updateSettings(data)
  );
}

export function useTestWkilConnection() {
  return useWkilMutation(() => wkilSettingsService.testConnection());
}

export function useSetWkilEnabled() {
  return useWkilMutation((enabled: boolean) =>
    wkilSettingsService.setEnabled(enabled)
  );
}
