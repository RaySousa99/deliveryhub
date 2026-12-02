"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAdminMe, useAdminStatus } from "@/lib/queries/admin-auth";

export default function AdminIndexPage() {
  const router = useRouter();
  const { data: status, isLoading: carregandoStatus } = useAdminStatus();
  const { data: me, isLoading: carregandoMe } = useAdminMe();

  useEffect(() => {
    if (carregandoStatus || carregandoMe) return;

    if (status && !status.existe_administrador) {
      router.replace("/admin/primeiro-acesso");
    } else if (!me) {
      router.replace("/admin/login");
    } else {
      router.replace("/admin/dashboard");
    }
  }, [carregandoStatus, carregandoMe, status, me, router]);

  return null;
}
