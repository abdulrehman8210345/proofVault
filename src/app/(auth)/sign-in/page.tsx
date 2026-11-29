import { Fingerprint, Scale, ShieldCheck, Sparkles, Upload } from "lucide-react";
import type { Metadata } from "next";
import { FcGoogle } from "react-icons/fc";

import { Button } from "@/components/ui/button";
import { signInWithGoogleAction } from "@/server/auth/auth.actions";

export const metadata: Metadata = {
  title: "Sign in",
};

const FEATURES = [
  { icon: Upload, text: "Upload receipts, warranty cards and photos in seconds." },
  { icon: Sparkles, text: "AI organizes everything and tracks every deadline." },
  { icon: Fingerprint, text: "Every file is fingerprinted, so you can prove nothing changed." },
  { icon: Scale, text: "Draft a claim letter that only goes out after you approve it." },
];

export default function SignInPage() {
  return (
    <main className="relative flex flex-1 overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-48 -left-32 size-[40rem] rounded-full bg-lime/40 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-12 lg:grid-cols-2 lg:gap-20">
        <section className="space-y-8">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-teal text-ivory">
              <ShieldCheck className="size-5" aria-hidden />
            </div>
            <span className="font-heading text-2xl font-semibold">ProofVault</span>
          </div>

          <div className="space-y-4">
            <h1 className="font-heading text-4xl leading-tight font-semibold sm:text-5xl lg:text-6xl">
              Proof, <em className="text-lime-ink">ready</em> when you need it.
            </h1>
            <p className="max-w-md text-lg text-teal/70">
              Turn receipts, warranties and photos into organized evidence, then claim what is yours.
            </p>
          </div>

          <ul className="hidden max-w-md space-y-4 lg:block">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-teal/80">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-teal/15 bg-card text-lime-ink">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl bg-teal p-8 text-ivory shadow-2xl shadow-teal/30 sm:p-10">
          <h2 className="font-heading text-3xl font-semibold">
            Welcome <em className="text-ivory/70">back</em>
          </h2>
          <p className="mt-2 text-ivory/70">Sign in to open your vault.</p>

          <form action={signInWithGoogleAction} className="mt-8">
            <Button
              type="submit"
              size="lg"
              className="h-12 w-full gap-3 bg-lime text-base font-semibold text-teal shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-lime/90"
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-white">
                <FcGoogle className="size-4" />
              </span>
              Continue with Google
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-ivory/60">
            Use sample documents while testing. Uploads are processed by AI providers.
          </p>
        </section>
      </div>
    </main>
  );
}
