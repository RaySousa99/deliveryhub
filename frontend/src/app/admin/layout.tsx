import { AdminThemeProvider } from "@/components/admin/admin-theme-provider";
import { headers } from 'next/headers';
import type { Metadata } from 'next';
export const metadata:Metadata={robots:{index:false,follow:false}};

const ANTI_FLASH_SCRIPT = `
(function () {
  try {
    var theme = localStorage.getItem("dh-admin-theme");
    if (theme === "dark") document.getElementById("admin-root").classList.add("admin-dark");
  } catch (e) {}
})();
`;

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const nonce=(await headers()).get('x-nonce')??undefined;
  return (
    <div id="admin-root" className="admin min-h-screen" suppressHydrationWarning>
      {/* O navegador oculta o atributo nonce no DOM, mas preserva script.nonce.
          A diferença esperada deve ser tratada no próprio script, sem remover a CSP. */}
      {/* eslint-disable-next-line @next/next/no-sync-scripts */}
      <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: ANTI_FLASH_SCRIPT }} />
      <AdminThemeProvider>{children}</AdminThemeProvider>
    </div>
  );
}
