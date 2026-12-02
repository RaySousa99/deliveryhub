"use client";

import { useEffect, useState } from "react";

/** Radix Portals (Dialog/Sheet/DropdownMenu) montam em document.body por padrão — fora
 * da subárvore #admin-root onde as variáveis CSS --admin- estão escopadas (classe
 * .admin), então qualquer classe bg-admin ou text-admin dentro de um portal renderiza
 * transparente. Aponta o portal para dentro de #admin-root para herdar o tema. */
export function useAdminPortalContainer() {
  const [container, setContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setContainer(document.getElementById("admin-root"));
  }, []);

  return container;
}
