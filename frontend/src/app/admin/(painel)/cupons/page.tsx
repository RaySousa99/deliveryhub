import { CuponsLista } from "@/components/admin/cupons/cupons-lista";

export default function AdminCuponsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Cupons</h1>
        <p className="mt-1 text-sm text-admin-muted-foreground">
          Gerencie cupons de desconto — segmentação por categoria, produto, público-alvo e tipo de atendimento.
        </p>
      </div>
      <CuponsLista />
    </div>
  );
}
