import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

const ADMIN_HEADER = "x-admin-code";

export function useAdminStats(adminCode: string) {
  return useQuery({
    queryKey: [api.admin.stats.path],
    queryFn: async () => {
      const res = await fetch(api.admin.stats.path, { 
        headers: { [ADMIN_HEADER]: adminCode },
        credentials: "include" 
      });
      
      if (res.status === 403) throw new Error("Invalid admin code");
      if (!res.ok) throw new Error("Failed to fetch stats");
      return api.admin.stats.responses[200].parse(await res.json());
    },
    enabled: !!adminCode && adminCode.length > 0,
    retry: false,
  });
}

export function useKickUser(adminCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: number) => {
      const url = buildUrl(api.admin.kickUser.path, { id: userId });
      const res = await fetch(url, {
        method: api.admin.kickUser.method,
        headers: { [ADMIN_HEADER]: adminCode },
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to kick user");
      return api.admin.kickUser.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] }),
  });
}

export function useCloseRoom(adminCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (roomId: number) => {
      const url = buildUrl(api.admin.closeRoom.path, { id: roomId });
      const res = await fetch(url, {
        method: api.admin.closeRoom.method,
        headers: { [ADMIN_HEADER]: adminCode },
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to close room");
      return api.admin.closeRoom.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] }),
  });
}

export function useDeleteRoom(adminCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (roomId: number) => {
      const url = buildUrl(api.admin.deleteRoom.path, { id: roomId });
      const res = await fetch(url, {
        method: api.admin.deleteRoom.method,
        headers: { [ADMIN_HEADER]: adminCode },
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to delete room");
      return api.admin.deleteRoom.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] }),
  });
}

export function useDeleteUser(adminCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: number) => {
      const url = buildUrl(api.admin.kickUser.path, { id: userId });
      const res = await fetch(url, {
        method: "POST", // The API uses POST for kick/delete
        headers: { [ADMIN_HEADER]: adminCode },
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to delete user");
      return { message: "User deleted" };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] }),
  });
}
