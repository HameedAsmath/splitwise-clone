"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, getErrorMessage } from "@/lib/api";
import type { ApiResponse, Group, User } from "@/types/api";

export function useUserSearch(query: string, excludeGroupId?: string) {
  return useQuery({
    queryKey: ["users", "search", query, excludeGroupId],
    queryFn: async () => {
      if (query.trim().length < 2) return [];
      const params = new URLSearchParams({ q: query });
      if (excludeGroupId) params.set("excludeGroupId", excludeGroupId);
      const { data } = await api.get<ApiResponse<User[]>>(`/api/users/search?${params}`);
      return data.data;
    },
    enabled: query.trim().length >= 2,
    staleTime: 10000,
  });
}

export function useGroups() {
  return useQuery({
    queryKey: ["groups"],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Group[]>>("/api/groups");
      return data.data;
    },
  });
}

export function useGroup(groupId: string) {
  return useQuery({
    queryKey: ["groups", groupId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Group>>(`/api/groups/${groupId}`);
      return data.data;
    },
    enabled: !!groupId,
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { name: string; description?: string; currency?: string }) => {
      const { data } = await api.post<ApiResponse<Group>>("/api/groups", input);
      return data.data;
    },
    onSuccess: (group) => {
      qc.invalidateQueries({ queryKey: ["groups"] });
      toast.success(`Group "${group.name}" created!`);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateGroup(groupId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { name?: string; description?: string }) => {
      const { data } = await api.patch<ApiResponse<Group>>(`/api/groups/${groupId}`, input);
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["groups", groupId] });
      qc.invalidateQueries({ queryKey: ["groups"] });
      toast.success("Group updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteGroup(groupId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: () => api.delete(`/api/groups/${groupId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["groups"] });
      toast.success("Group deleted");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useAddMember(groupId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (email: string) => {
      const { data } = await api.post(`/api/groups/${groupId}/members`, { email });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["groups", groupId] });
      toast.success("Member added");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useRemoveMember(groupId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      await api.delete(`/api/groups/${groupId}/members/${userId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["groups", groupId] });
      toast.success("Member removed");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
