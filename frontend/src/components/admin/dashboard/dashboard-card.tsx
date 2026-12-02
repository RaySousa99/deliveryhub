import { cn } from "@/lib/utils";

interface DashboardCardProps extends React.HTMLAttributes<HTMLDivElement> {
  interativo?: boolean;
}

export function DashboardCard({ className, interativo = true, children, ...props }: DashboardCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-admin-border bg-admin-surface p-5 transition-all duration-200",
        interativo && "hover:-translate-y-0.5 hover:shadow-lg",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function DashboardCardHeader({
  titulo,
  acao,
}: {
  titulo: string;
  acao?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h3 className="font-bold text-admin-foreground">{titulo}</h3>
      {acao}
    </div>
  );
}
