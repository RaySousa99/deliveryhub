import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Endereco, Favorito, Paginated, Perfil, Produto, Usuario } from "@/types/api";
import { useMe } from "@/lib/queries/auth";

export function useEnderecos() {
  const { data: me } = useMe();
  return useQuery({
    queryKey: ["enderecos"],
    queryFn: async () => (await apiClient.get<Paginated<Endereco>>("/enderecos/")).results,
    enabled: Boolean(me),
  });
}

export function useSalvarEndereco() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Endereco, "id">) => apiClient.post<Endereco>("/enderecos/", data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["enderecos"] }),
  });
}

export function useAtualizarEndereco() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Endereco> & { id: number }) =>
      apiClient.patch<Endereco>(`/enderecos/${id}/`, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["enderecos"] }),
  });
}

export function useExcluirEndereco() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`/enderecos/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["enderecos"] }),
  });
}

export function useAtualizarPerfil() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Pick<Perfil, "nome" | "telefone" | "email" | "tema_preferido">>) =>
      apiClient.patch<Perfil>("/perfil/", data),
    onSuccess: (perfil) =>
      queryClient.setQueryData<Usuario | null>(["me"], (atual) =>
        atual ? { ...atual, nome: perfil.nome, telefone: perfil.telefone, email: perfil.email, tema_preferido: perfil.tema_preferido } : atual
      ),
  });
}

export function useAtualizarFotoPerfil() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (arquivo: File) => {
      const form = new FormData();
      form.append("foto_perfil", arquivo);
      return apiClient.patch<Perfil>("/perfil/", form);
    },
    onSuccess: (perfil) =>
      queryClient.setQueryData<Usuario | null>(["me"], (atual) => (atual ? { ...atual, foto_perfil: perfil.foto_perfil } : atual)),
  });
}

export function useTrocarSenha() {
  const cache=useQueryClient();
  return useMutation({
    mutationFn: (data: { senha_atual: string; nova_senha: string }) => apiClient.post("/perfil/trocar-senha/", data),
    onSuccess:()=>{cache.clear();window.location.assign("/login");},
  });
}

export function useFavoritos() {
  const { data: me } = useMe();
  return useQuery({
    queryKey: ["favoritos"],
    queryFn: async () => apiClient.get<Favorito[]>("/favoritos/"),
    enabled: Boolean(me),
  });
}

export function useToggleFavorito() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (produto: Produto) => apiClient.post<{ favoritado: boolean }>("/favoritos/toggle/", { produto_id: produto.id }),
    onMutate: async (produto) => {
      await queryClient.cancelQueries({ queryKey: ["favoritos"] });
      const anterior = queryClient.getQueryData<Favorito[]>(["favoritos"]);
      const jaFavoritado = anterior?.some((f) => f.produto.id === produto.id) ?? false;
      queryClient.setQueryData<Favorito[]>(["favoritos"], (atual = []) =>
        jaFavoritado
          ? atual.filter((f) => f.produto.id !== produto.id)
          : [{ id: -produto.id, produto, criado_em: new Date().toISOString() }, ...atual]
      );
      return { anterior };
    },
    onError: (_error, _produto, context) => {
      if (context?.anterior) queryClient.setQueryData(["favoritos"], context.anterior);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["favoritos"] }),
  });
}

export function useMarcarBoasVindasVisto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.post("/perfil/boas-vindas-visto/"),
    onSuccess: () =>
      queryClient.setQueryData<Usuario | null>(["me"], (atual) => (atual ? { ...atual, boas_vindas_exibido: true } : atual)),
  });
}
