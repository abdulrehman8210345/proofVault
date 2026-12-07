import type { Metadata } from "next";
import { Fragment_Mono } from "next/font/google";
import localFont from "next/font/local";

import "./globals.css";

import { env } from "@/env";

import { AppProviders } from "@/components/providers/app-providers";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

const satoshi = localFont({
  variable: "--font-satoshi",
  display: "swap",
  src: [
    { path: "./fonts/Satoshi-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/Satoshi-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Satoshi-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Satoshi-700.woff2", weight: "700", style: "normal" },
  ],
});

const fragmentMono = Fragment_Mono({
  variable: "--font-fragment-mono",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  openGraph: { siteName: "ProofVault", type: "website" },
  title: {
    default: "ProofVault",
    template: "%s | ProofVault",
  },
  description:
    "Turn receipts, warranties and photos into organized evidence, and draft the claim.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${satoshi.variable} ${fragmentMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <AppProviders>
          <TooltipProvider>{children}</TooltipProvider>
        </AppProviders>
        <Toaster richColors closeButton />
      </body>
    </html>
  );
}
