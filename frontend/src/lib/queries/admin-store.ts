import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type {
  BannerAdmin,
  BannerAdminWritePayload,
  ConfiguracaoLojaAdmin,
  HorarioFuncionamento,
  HorarioFuncionamentoInput,
  InfoSistema,
} from "@/types/admin-configuracoes";
import type { ConfiguracaoLoja } from "@/types/api";
import { BRANDING_UPDATED_KEY } from '@/lib/branding';

const BASE = "/admin/store";

function useInvalidarStore() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "store"] });
    queryClient.invalidateQueries({ queryKey: ["configuracao-loja"] });
    queryClient.invalidateQueries({ queryKey: ["horarios"] });
    queryClient.invalidateQueries({ queryKey: ["banners"] });
  };
}

export function useAlterarStatusLoja() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (statusManual: boolean | null) =>
      adminApiClient.patch<ConfiguracaoLoja>("/admin/store/status/", { status_manual: statusManual }),
    onSuccess: (config) => {
      queryClient.setQueryData(["configuracao-loja"], config);
      queryClient.invalidateQueries({ queryKey: ["admin", "store"] });
    },
  });
}

export function useConfiguracaoLojaAdmin() {
  return useQuery({
    queryKey: ["admin", "store", "config"],
    queryFn: () => adminApiClient.get<ConfiguracaoLojaAdmin>(`${BASE}/config/`),
  });
}

type ConfiguracaoLojaWritePayload = Partial<Record<keyof ConfiguracaoLojaAdmin, string | number | boolean | File | null>>;

function paraFormData(payload: ConfiguracaoLojaWritePayload) {
  const form = new FormData();
  Object.entries(payload).forEach(([chave, valor]) => {
    if (valor === undefined) return;
    if (valor === null) {
      form.append(chave, "");
      return;
    }
    if (valor instanceof File) {
      form.append(chave, valor);
      return;
    }
    form.append(chave, String(valor));
  });
  return form;
}

export function useAtualizarConfiguracaoLoja() {
  const invalidar = useInvalidarStore();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: ConfiguracaoLojaWritePayload) =>
      adminApiClient.patch<ConfiguracaoLojaAdmin>(`${BASE}/config/`, paraFormData(payload)),
    onSuccess: (config) => {
      client.setQueryData(['admin', 'store', 'config'], config);
      invalidar();
      try { localStorage.setItem(BRANDING_UPDATED_KEY, crypto.randomUUID()); } catch {}
    },
  });
}

export function useHorariosAdmin() {
  return useQuery({
    queryKey: ["admin", "store", "horarios"],
    queryFn: () => adminApiClient.get<HorarioFuncionamento[]>(`${BASE}/horarios/`),
  });
}

export function useSalvarHorarios() {
  const invalidar = useInvalidarStore();
  return useMutation({
    mutationFn: (payload: HorarioFuncionamentoInput[]) =>
      adminApiClient.put<HorarioFuncionamento[]>(`${BASE}/horarios/`, payload),
    onSuccess: invalidar,
  });
}

export function useBannersAdmin() {
  return useQuery({
    queryKey: ["admin", "store", "banners"],
    queryFn: async () => (await adminApiClient.get<{ results: BannerAdmin[] }>(`${BASE}/banners/?ordering=ordem`)).results,
  });
}

function bannerParaFormData(payload: BannerAdminWritePayload) {
  const form = new FormData();
  Object.entries(payload).forEach(([chave, valor]) => {
    if (valor === undefined) return;
    if (valor === null) {
      form.append(chave, "");
      return;
    }
    form.append(chave, valor instanceof File ? valor : String(valor));
  });
  return form;
}

export function useCriarBannerAdmin() {
  const invalidar = useInvalidarStore();
  return useMutation({
    mutationFn: (payload: BannerAdminWritePayload) => adminApiClient.post<BannerAdmin>(`${BASE}/banners/`, bannerParaFormData(payload)),
    onSuccess: invalidar,
  });
}

export function useAtualizarBannerAdmin() {
  const invalidar = useInvalidarStore();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: BannerAdminWritePayload }) =>
      adminApiClient.patch<BannerAdmin>(`${BASE}/banners/${id}/`, bannerParaFormData(payload)),
    onSuccess: invalidar,
  });
}

export function useExcluirBannerAdmin() {
  const invalidar = useInvalidarStore();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.delete(`${BASE}/banners/${id}/`),
    onSuccess: invalidar,
  });
}

export function useDuplicarBannerAdmin() {
  const invalidar = useInvalidarStore();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.post<BannerAdmin>(`${BASE}/banners/${id}/duplicar/`),
    onSuccess: invalidar,
  });
}

export function useInfoSistema() {
  return useQuery({
    queryKey: ["admin", "store", "sistema"],
    queryFn: () => adminApiClient.get<InfoSistema>(`${BASE}/sistema/`),
    refetchInterval: 30_000,
  });
}
