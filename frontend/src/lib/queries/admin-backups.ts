import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type { Backup, ConfiguracaoBackup } from "@/types/admin-configuracoes";

const BASE = "/admin/backups";

export function useBackups() {
  return useQuery({
    queryKey: ["admin", "backups"],
    queryFn: async () => (await adminApiClient.get<Paginated<Backup>>(`${BASE}/backups/`)).results,
    refetchInterval: 30_000,
  });
}

export function useCriarBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminApiClient.post<Backup>(`${BASE}/backups/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "backups"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "store", "sistema"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard", "sistema"] });
    },
  });
}

export function useRestaurarBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ arquivo, confirmacao }: { arquivo: File; confirmacao: string }) => {
      const form = new FormData();
      form.append("arquivo", arquivo);
      form.append("confirmacao", confirmacao);
      return adminApiClient.post<{ detail: string }>(`${BASE}/restaurar/`, form);
    },
    // Restaurar um backup pode ter alterado qualquer entidade do sistema — invalida tudo
    // em vez de tentar adivinhar o que mudou.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useConfiguracaoBackup() {
  return useQuery({
    queryKey: ["admin", "backups", "configuracao"],
    queryFn: () => adminApiClient.get<ConfiguracaoBackup>(`${BASE}/configuracao/`),
    refetchInterval: 15_000,
  });
}

export function useAtualizarConfiguracaoBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<ConfiguracaoBackup>) =>
      adminApiClient.patch<ConfiguracaoBackup>(`${BASE}/configuracao/`, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "backups", "configuracao"] }),
  });
}

export function urlDownloadBackup(id: number) {
  return `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"}${BASE}/backups/${id}/download/`;
}
