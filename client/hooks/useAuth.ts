"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { api, getErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import type { ApiResponse, User, TelegramStatus, TelegramLinkToken } from "@/types/api";

export function useCurrentUser() {
  const setUser = useAuthStore((s) => s.setUser);

  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<User>>("/api/auth/me");
      setUser(data.data);
      return data.data;
    },
    retry: false,
  });
}

export function useSignup() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { name: string; email: string; password: string }) => {
      const { data } = await api.post<ApiResponse<User>>("/api/auth/signup", input);
      return data.data;
    },
    onSuccess: (user) => {
      setUser(user);
      qc.setQueryData(["auth", "me"], user);
      toast.success("Welcome to Splitwise!");
      router.push("/dashboard");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useLogin() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const { data } = await api.post<ApiResponse<User>>("/api/auth/login", input);
      return data.data;
    },
    onSuccess: (user) => {
      setUser(user);
      qc.setQueryData(["auth", "me"], user);
      toast.success(`Welcome back, ${user.name}!`);
      router.push("/dashboard");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useLogout() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const qc = useQueryClient();

  return useMutation({
    mutationFn: () => api.post("/api/auth/logout"),
    onSuccess: () => {
      logout();
      qc.clear();
      router.push("/login");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: { name?: string }) => {
      const { data: res } = await api.patch<ApiResponse<User>>("/api/users/me", data);
      return res.data;
    },
    onSuccess: (user) => {
      setUser({ ...user });
      qc.setQueryData(["auth", "me"], user);
      toast.success("Profile updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useAvatarUpload() {
  const setUser = useAuthStore((s) => s.setUser);
  const currentUser = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("avatar", file);
      const { data } = await api.post<ApiResponse<User>>("/api/users/me/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data.data;
    },
    onSuccess: (user) => {
      if (currentUser) setUser({ ...currentUser, ...user });
      qc.setQueryData(["auth", "me"], (old: User | undefined) =>
        old ? { ...old, ...user } : old
      );
      toast.success("Avatar updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useTelegramStatus() {
  return useQuery({
    queryKey: ["telegram", "status"],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<TelegramStatus>>("/api/users/me/telegram");
      return data.data;
    },
  });
}

export function useGenerateTelegramToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<ApiResponse<TelegramLinkToken>>(
        "/api/users/me/telegram-token"
      );
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["telegram", "status"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
