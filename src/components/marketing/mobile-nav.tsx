"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type MobileNavProps = { links: { href: string; label: string }[]; signedIn?: boolean };

export function MobileNav({ links, signedIn = false }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72">
        <SheetHeader>
          <SheetTitle className="font-mono text-sm tracking-widest uppercase">Menu</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-1 px-4">
          {(signedIn ? links : [...links, { href: "/sign-in", label: "Log in" }]).map(({ href, label }) => (
            <Link
              key={href + label}
              href={href}
              onClick={() => setOpen(false)}
              className="px-3 py-3 font-mono text-sm tracking-wide uppercase hover:bg-lime"
            >
              {label}
            </Link>
          ))}
          <Link
            href={signedIn ? "/dashboard" : "/sign-in"}
            onClick={() => setOpen(false)}
            className="mt-3 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-lime text-base font-medium text-teal"
          >
            {signedIn ? "Open dashboard" : "Get started"} <span aria-hidden>▸</span>
          </Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
