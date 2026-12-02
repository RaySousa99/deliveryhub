import { BannersLista } from "@/components/admin/banners/banners-lista";

export default function AdminBannersPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Banners</h1>
        <p className="mt-1 text-sm text-admin-muted-foreground">
          Banners do carrossel principal da home — expiram automaticamente fora do período configurado.
        </p>
      </div>
      <BannersLista />
    </div>
  );
}
