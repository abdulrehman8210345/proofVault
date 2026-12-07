import { Compass } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="max-w-md space-y-4 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-teal/10 text-teal">
          <Compass className="size-6" aria-hidden />
        </span>
        <h1 className="font-heading text-3xl font-semibold">Page not found</h1>
        <p className="text-muted-foreground">
          The page you are looking for does not exist, or it belongs to another account.
        </p>
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </main>
  );
}
