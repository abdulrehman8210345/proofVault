import { Fingerprint, Scale, Sparkles, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";

import { Logo } from "@/components/marketing/logo";
import { Marker, Reveal } from "@/components/marketing/motion/reveal";
import { signInWithGoogleAction } from "@/server/auth/auth.actions";

export const metadata: Metadata = {
  title: "Sign in",
};

const FEATURES = [
  { icon: Upload, text: "Upload receipts, warranty cards and photos in seconds." },
  { icon: Sparkles, text: "AI organises everything and tracks every deadline." },
  { icon: Fingerprint, text: "Every file is fingerprinted, so you can prove nothing changed." },
  { icon: Scale, text: "Draft a claim letter that only goes out after you approve it." },
];

export default function SignInPage() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(52rem_30rem_at_6%_-10%,rgba(198,244,50,0.34),transparent_62%),radial-gradient(46rem_28rem_at_100%_20%,rgba(216,234,238,0.95),transparent_65%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(11,79,92,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(11,79,92,0.05)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />

      <div className="relative mx-auto flex w-full max-w-[1180px] flex-1 flex-col px-6">
        <header className="flex h-20 items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="rounded-md px-3 py-1.5 font-mono text-[13px] tracking-wide text-teal/75 uppercase transition hover:bg-lime/70 hover:text-teal"
          >
            Back to site
          </Link>
        </header>

        <div className="grid flex-1 items-center gap-12 pt-6 pb-16 lg:grid-cols-2 lg:gap-20">
          <Reveal className="space-y-8">
            <div className="space-y-5">
              <h1 className="text-[clamp(2.7rem,5vw,4.4rem)] leading-[1] text-balance">
                Proof, <Marker>ready</Marker> when you need it.
              </h1>
              <p className="max-w-md text-lg text-teal/70">
                Turn receipts, warranties and photos into organised evidence, then claim what is yours.
              </p>
            </div>

            <ul className="hidden max-w-md space-y-3.5 lg:block">
              {FEATURES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3.5 text-teal/80">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-teal/15 bg-card text-lime-ink shadow-soft">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="pt-1.5">{text}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.12}>
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal to-[#083f4b] p-8 text-ivory shadow-lift sm:p-10">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 [background-image:radial-gradient(28rem_16rem_at_100%_0%,rgba(198,244,50,0.24),transparent_70%)]"
              />
              <div className="relative">
                <h2 className="text-4xl">Welcome back</h2>
                <p className="mt-2 text-ivory/70">Sign in to open your vault.</p>

                <form action={signInWithGoogleAction} className="mt-8">
                  <button
                    type="submit"
                    className="inline-flex h-13 w-full items-center justify-center gap-3 rounded-full bg-lime text-base font-medium text-teal shadow-glow transition duration-200 hover:-translate-y-0.5 hover:bg-lime/90 focus-visible:ring-3 focus-visible:ring-ivory/50 focus-visible:outline-none"
                  >
                    <span className="flex size-7 items-center justify-center rounded-full bg-white shadow-sm">
                      <FcGoogle className="size-[18px]" aria-hidden />
                    </span>
                    Continue with Google
                  </button>
                </form>

                <p className="mt-6 text-center text-xs leading-relaxed text-ivory/60">
                  Use sample documents while testing. Uploads are read by AI services. See the{" "}
                  <Link href="/privacy" className="underline underline-offset-4 hover:text-ivory">
                    privacy page
                  </Link>
                  .
                </p>
              </div>
            </section>
          </Reveal>
        </div>
      </div>
    </main>
  );
}
