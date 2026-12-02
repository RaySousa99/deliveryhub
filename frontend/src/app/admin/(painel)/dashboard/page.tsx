import { DashboardHeader } from "@/components/admin/dashboard/dashboard-header";
import { OrdersInProgressPanel } from "@/components/admin/dashboard/orders-in-progress-panel";
import { PaymentMethodsChart } from "@/components/admin/dashboard/payment-methods-chart";
import { RecentOrdersCard } from "@/components/admin/dashboard/recent-orders-card";
import { RevenueChart } from "@/components/admin/dashboard/revenue-chart";
import { StoreStatusCard } from "@/components/admin/dashboard/store-status-card";
import { SummaryCards } from "@/components/admin/dashboard/summary-cards";
import { SystemInfoCard } from "@/components/admin/dashboard/system-info-card";
import { TopCategoriesChart } from "@/components/admin/dashboard/top-categories-chart";
import { TopProductsCard } from "@/components/admin/dashboard/top-products-card";

export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader />

      <SummaryCards />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <RecentOrdersCard />
        <OrdersInProgressPanel />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <TopProductsCard />
        <TopCategoriesChart />
        <PaymentMethodsChart />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <RevenueChart />
        <StoreStatusCard />
      </div>

      <SystemInfoCard />
    </div>
  );
}
