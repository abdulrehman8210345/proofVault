import { ShieldCheck } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type LogoProps = { className?: string; tone?: "dark" | "light" };

export function Logo({ className, tone = "dark" }: LogoProps) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2", className)} aria-label="ProofVault home">
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-[7px]",
          tone === "dark" ? "bg-teal text-lime" : "bg-lime text-teal",
        )}
      >
        <ShieldCheck className="size-[18px]" aria-hidden />
      </span>
      <span className={cn("text-[22px] font-bold tracking-[-0.04em]", tone === "light" && "text-ivory")}>
        proofvault
      </span>
    </Link>
  );
}
