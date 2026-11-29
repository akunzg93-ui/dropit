"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import PWAInstallPrompt from "./PWAInstallPrompt";

const Navbar = dynamic(() => import("./Navbar"), {
  ssr: false,
});

export default function ClientLayout({ children }) {
  const pathname = usePathname();

  return (
    <>
      <Navbar />

      <main
  className="
    w-full
    min-w-0
    max-w-7xl
    mx-auto
    px-0
    md:px-6
    lg:px-8
    pt-[calc(56px+env(safe-area-inset-top)+12px)]
    md:pt-24
    pb-[calc(96px+env(safe-area-inset-bottom))]
    md:pb-10
  "
>
  {children}
</main>

      {(pathname === "/login" ||
        pathname === "/comprador/validar-pedido") && (
        <PWAInstallPrompt />
      )}
    </>
  );
}