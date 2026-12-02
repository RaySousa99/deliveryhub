import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated, UsuarioAdmin } from "@/types/api";
import type {
  AlterarSenhaPayload,
  AtualizarPerfilPayload,
  ConfiguracaoSeguranca,
  HistoricoLoginAdmin,
} from "@/types/admin-configuracoes";

export function useAdminStatus() {
  return useQuery({
    queryKey: ["admin", "status"],
    queryFn: () => adminApiClient.get<{ existe_administrador: boolean }>("/accounts/admin/status/"),
    staleTime: 60 * 1000,
  });
}

export function useAdminMe() {
  return useQuery({
    queryKey: ["admin", "me"],
    queryFn: async () => {
      try {
        return await adminApiClient.get<UsuarioAdmin>("/accounts/admin/auth/me/");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 60 * 1000,
    retry: false,
  });
}

export function useAdminLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { email: string; senha: string; lembrar_me?: boolean; codigo?: string }) =>
      adminApiClient.post<UsuarioAdmin>("/accounts/admin/auth/login/", data),
    onSuccess: (usuario) => {queryClient.clear();queryClient.setQueryData(["admin", "me"], usuario);},
  });
}

export function useAdminLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminApiClient.post("/accounts/admin/auth/logout/"),
    onSuccess: async () => {
      await queryClient.cancelQueries();queryClient.clear();sessionStorage.removeItem('checkout-idempotency');
    },
  });
}

export function useAdminEsqueciSenha() {
  return useMutation({
    mutationFn: (data: { email: string }) =>
      adminApiClient.post<{ detail: string }>("/accounts/admin/auth/esqueci-senha/", data),
  });
}

export function useAtualizarPerfilAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AtualizarPerfilPayload) => {
      const form = new FormData();
      if (payload.nome !== undefined) form.append("nome", payload.nome);
      if (payload.sobrenome !== undefined) form.append("sobrenome", payload.sobrenome);
      if (payload.email !== undefined) form.append("email", payload.email);
      if (payload.whatsapp !== undefined) form.append("whatsapp", payload.whatsapp);
      if (payload.foto) form.append("foto", payload.foto);
      return adminApiClient.patch<UsuarioAdmin>("/accounts/admin/auth/me/", form);
    },
    onSuccess: (usuario) => {queryClient.clear();queryClient.setQueryData(["admin", "me"], usuario);},
  });
}

export function useAlterarSenhaAdmin() {
  const queryClient=useQueryClient();
  return useMutation({
    mutationFn: (payload: AlterarSenhaPayload) =>
      adminApiClient.post<{ detail: string }>("/accounts/admin/auth/alterar-senha/", payload),
    onSuccess:()=>{queryClient.clear();window.location.assign("/admin/login");},
  });
}

export function useConfiguracaoSeguranca() {
  return useQuery({
    queryKey: ["admin", "seguranca"],
    queryFn: () => adminApiClient.get<ConfiguracaoSeguranca>("/accounts/admin/configuracoes/seguranca/"),
  });
}

export function useAtualizarConfiguracaoSeguranca() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<ConfiguracaoSeguranca>) =>
      adminApiClient.patch<ConfiguracaoSeguranca>("/accounts/admin/configuracoes/seguranca/", payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "seguranca"] }),
  });
}

export function useHistoricoLoginAdmin() {
  return useQuery({
    queryKey: ["admin", "historico-login"],
    queryFn: () => adminApiClient.get<Paginated<HistoricoLoginAdmin>>("/accounts/admin/configuracoes/historico-login/"),
  });
}

export function useAtualizarDoisFatores() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dois_fatores_ativo: boolean) =>
      adminApiClient.patch<{ dois_fatores_ativo: boolean }>("/accounts/admin/configuracoes/dois-fatores/", {
        dois_fatores_ativo,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "me"] }),
  });
}

export function usePrimeiroAcesso() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      nome: string;
      sobrenome: string;
      empresa: string;
      email: string;
      whatsapp?: string;
      senha: string;
    }) => adminApiClient.post<UsuarioAdmin>("/accounts/admin/primeiro-acesso/", data),
    onSuccess: (usuario) => {
      queryClient.setQueryData(["admin", "me"], usuario);
      queryClient.setQueryData(["admin", "status"], { existe_administrador: true });
      queryClient.invalidateQueries({queryKey: ['configuracao-loja']});
    },
  });
}
