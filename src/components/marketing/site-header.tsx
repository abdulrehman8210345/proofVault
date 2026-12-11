import Link from "next/link";

import { AuthSwitch } from "./auth-switch";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";

const NAV_LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
];

const PRIMARY_LINK =
  "hidden h-9 items-center gap-2 rounded-full bg-lime px-4 text-sm font-medium text-teal shadow-glow transition hover:bg-lime/85 md:inline-flex";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="mx-auto flex h-14 w-full max-w-[1180px] items-center justify-between gap-4 rounded-2xl border border-teal/15 bg-background/80 px-4 shadow-soft backdrop-blur-md">
        <div className="flex items-center gap-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="rounded-md px-3 py-1.5 font-mono text-[13px] tracking-wide text-teal/75 uppercase transition hover:bg-lime/70 hover:text-teal"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <AuthSwitch
            signedOut={
              <>
                <Link
                  href="/sign-in"
                  className="hidden rounded-md px-3 py-1.5 font-mono text-[13px] tracking-wide text-teal/75 uppercase transition hover:text-teal sm:block"
                >
                  Log in
                </Link>
                <Link href="/sign-in" className={PRIMARY_LINK}>
                  Get started <span aria-hidden>▸</span>
                </Link>
                <MobileNav links={NAV_LINKS} />
              </>
            }
            signedIn={
              <>
                <Link href="/dashboard" className={PRIMARY_LINK}>
                  Open dashboard <span aria-hidden>▸</span>
                </Link>
                <MobileNav links={NAV_LINKS} signedIn />
              </>
            }
          />
        </div>
      </div>
    </header>
  );
}
