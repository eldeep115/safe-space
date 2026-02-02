import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertRoom, type Message } from "@shared/routes";

export function useRooms() {
  return useQuery({
    queryKey: [api.rooms.list.path],
    queryFn: async () => {
      const res = await fetch(api.rooms.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch rooms");
      return api.rooms.list.responses[200].parse(await res.json());
    },
  });
}

export function useRoom(id: number) {
  return useQuery({
    queryKey: ["/api/rooms", id],
    queryFn: async () => {
      const url = buildUrl(api.rooms.list.path, { id });
      const res = await fetch(api.rooms.list.path.replace(/\/api\/rooms$/, `/api/rooms/${id}`), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch room");
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreateRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertRoom) => {
      const res = await fetch(api.rooms.create.path, {
        method: api.rooms.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to create room");
      return api.rooms.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.rooms.list.path] }),
  });
}

export function useJoinRoom() {
  return useMutation({
    mutationFn: async ({ id, password }: { id: number; password?: string }) => {
      const url = buildUrl(api.rooms.join.path, { id });
      const res = await fetch(url, {
        method: api.rooms.join.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 401) throw new Error("Authentication required");
        if (res.status === 403) throw new Error("Invalid room password");
        throw new Error("Failed to join room");
      }
      return api.rooms.join.responses[200].parse(await res.json());
    },
  });
}

export function useMessages(roomId: number) {
  return useQuery<Message[]>({
    queryKey: [api.rooms.messages.path, roomId],
    queryFn: async () => {
      const url = buildUrl(api.rooms.messages.path, { id: roomId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch messages");
      return res.json();
    },
    enabled: !!roomId,
  });
}
