import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiClient } from "@/lib/api-client";
import type { Usuario } from "@/types/api";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await apiClient.get<Usuario>("/accounts/auth/me/");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 60 * 1000,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { identificador: string; senha: string; lembrar_me?: boolean }) =>
      apiClient.post<Usuario>("/accounts/auth/login/", data),
    onSuccess: (usuario) => {queryClient.clear();queryClient.setQueryData(["me"], usuario);},
  });
}

export function useRegistro() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { nome: string; email: string; telefone?: string; senha: string }) =>
      apiClient.post<Usuario>("/accounts/auth/registro/", data),
    onSuccess: (usuario) => {queryClient.clear();queryClient.setQueryData(["me"], usuario);},
  });
}

export function useEsqueciSenha() {
  return useMutation({
    mutationFn: (data: { identificador: string }) => apiClient.post<{ detail: string }>("/accounts/auth/esqueci-senha/", data),
  });
}

export function useRedefinirSenha() {
  return useMutation({
    mutationFn: (data: { uid: string; token: string; nova_senha: string }) =>
      apiClient.post("/accounts/auth/redefinir-senha/", data),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.post("/accounts/auth/logout/"),
    onSuccess: async () => {
      await queryClient.cancelQueries();queryClient.clear();sessionStorage.removeItem('checkout-idempotency');
    },
  });
}
