import { Construction, type LucideIcon } from "lucide-react";

interface AdminModulePlaceholderProps {
  titulo: string;
  icon?: LucideIcon;
}

export function AdminModulePlaceholder({ titulo, icon: Icon = Construction }: AdminModulePlaceholderProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-admin-border bg-admin-surface px-6 py-24 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-admin-primary/10 text-admin-primary">
        <Icon className="h-7 w-7" />
      </div>
      <h2 className="text-lg font-bold text-admin-foreground">{titulo}</h2>
      <p className="max-w-sm text-sm text-admin-muted-foreground">Este módulo será desenvolvido nas próximas etapas.</p>
    </div>
  );
}
