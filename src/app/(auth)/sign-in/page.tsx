import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { signInWithGoogleAction } from "@/server/auth/auth.actions";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SignInPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 text-card-foreground shadow-sm">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <ShieldCheck className="size-6" aria-hidden />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">ProofVault</h1>
          <p className="text-sm text-muted-foreground">
            Turn receipts, warranties and photos into proof you can use.
          </p>
        </div>

        <form action={signInWithGoogleAction} className="mt-8">
          <Button type="submit" size="lg" className="w-full">
            Continue with Google
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Use sample documents while testing. Uploads are processed by AI providers.
        </p>
      </div>
    </main>
  );
}
