import Link from "next/link";

import { AuthSwitch } from "./auth-switch";
import { Logo } from "./logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/pricing", label: "Pricing" },
      { href: "/sign-in", label: "Log in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

const LINK_CLASSES = "text-sm text-ivory/80 transition hover:text-lime";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-teal text-ivory">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_18rem_at_90%_0%,rgba(198,244,50,0.12),transparent_70%)]"
      />
      <div className="relative mx-auto grid w-full max-w-[1180px] gap-10 px-6 py-16 md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo tone="light" />
          <p className="max-w-xs text-sm text-ivory/70">
            A paper trail for what you buy and rent, kept as proof for the day something goes wrong.
          </p>
        </div>

        {COLUMNS.map(({ title, links }) => (
          <nav key={title} aria-label={title} className="space-y-3">
            <h2 className="font-mono text-xs font-normal tracking-widest text-lime uppercase">{title}</h2>
            <ul className="space-y-2">
              {links.map(({ href, label }) => {
                const link = (
                  <Link href={href} className={LINK_CLASSES}>
                    {label}
                  </Link>
                );

                return (
                  <li key={href + label}>
                    {href === "/sign-in" ? (
                      <AuthSwitch
                        signedOut={link}
                        signedIn={
                          <Link href="/dashboard" className={LINK_CLASSES}>
                            Dashboard
                          </Link>
                        }
                      />
                    ) : (
                      link
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>

      <div className="relative border-t border-ivory/15">
        <p className="mx-auto w-full max-w-[1180px] px-6 py-5 font-mono text-[11px] tracking-wide text-ivory/55 uppercase">
          Not a law firm. Not legal advice. AI can make mistakes, so check what it produces.
        </p>
      </div>
    </footer>
  );
}
