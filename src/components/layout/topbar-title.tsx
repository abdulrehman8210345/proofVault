"use client";

import { usePathname } from "next/navigation";

import { NAV_GROUPS } from "./nav-items";

const ITEMS = NAV_GROUPS.flatMap((group) => group.items);

export function TopbarTitle() {
  const pathname = usePathname();
  const current = ITEMS.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));

  return <p className="font-mono text-xs tracking-widest text-teal/70 uppercase">{current?.label ?? (pathname.startsWith("/ask") ? "Ask" : "ProofVault")}</p>;
}
