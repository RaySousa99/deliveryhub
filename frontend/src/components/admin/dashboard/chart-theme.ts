/** Paleta categórica compartilhada pelos gráficos do dashboard — cores fixas (não vêm de
 * um único token), pensadas para conviver com a identidade indigo do painel admin. */
export const CHART_PALETTE = ["#6366f1", "#8b5cf6", "#06b6d4", "#f59e0b", "#10b981", "#ec4899", "#f43f5e", "#0ea5e9"];

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: "var(--admin-surface)",
  border: "1px solid var(--admin-border)",
  borderRadius: "0.75rem",
  color: "var(--admin-foreground)",
  fontSize: "0.8rem",
  boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
};

export const CHART_AXIS_STYLE = {
  fontSize: 11,
  fill: "var(--admin-muted-foreground)",
};
