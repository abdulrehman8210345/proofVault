import { Compass } from "lucide-react";
import Link from "next/link";

import { PrimaryCta } from "@/components/marketing/cta";
import { Logo } from "@/components/marketing/logo";

export default function NotFound() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(48rem_26rem_at_50%_-10%,rgba(198,244,50,0.3),transparent_65%),radial-gradient(40rem_24rem_at_100%_100%,rgba(216,234,238,0.9),transparent_65%)]"
      />
      <header className="relative px-6 py-5">
        <Logo />
      </header>
      <div className="relative flex flex-1 items-center justify-center px-6 pb-24">
        <div className="max-w-md space-y-5 rounded-3xl border border-teal/15 bg-card/90 p-10 text-center shadow-lift backdrop-blur">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-lime text-teal">
            <Compass className="size-6" aria-hidden />
          </span>
          <p className="font-mono text-xs tracking-widest text-teal/60 uppercase">Error 404</p>
          <h1 className="text-4xl leading-tight">Page not found</h1>
          <p className="text-teal/70">The page you are looking for does not exist, or it belongs to another account.</p>
          <div className="flex justify-center">
            <PrimaryCta href="/">Back to home</PrimaryCta>
          </div>
          <p className="font-mono text-[11px] tracking-widest text-teal/50 uppercase">
            Or{" "}
            <Link href="/sign-in" className="underline underline-offset-4">
              log in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
