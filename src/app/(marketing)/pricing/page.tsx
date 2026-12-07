import { Check } from "lucide-react";
import type { Metadata } from "next";

import { FaqList } from "@/components/marketing/faq-list";
import { PageIntro } from "@/components/marketing/page-intro";
import { PricingCards } from "@/components/marketing/pricing-cards";
import { Accent, Section } from "@/components/marketing/section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { COMPARISON_ROWS, FAQS } from "@/lib/marketing-content";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Start free with 30 documents and reminders. Buy the one-time Dispute Pack when you need more claims, cases and photo comparisons.",
};

const PRICING_FAQS = FAQS.filter(({ question }) =>
  ["Is the checkout real?", "Is this legal advice?", "Can I delete my data?"].includes(question),
);

function IncludedMark({ value }: { value: string }) {
  if (value === "Included") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Check className="size-4 text-lime-ink" aria-hidden />
        Included
      </span>
    );
  }
  return <>{value}</>;
}

export default function PricingPage() {
  return (
    <>
      <PageIntro
        eyebrow="Pricing"
        title={
          <>
            Free to keep your proof. <Accent>One price</Accent> to claim.
          </>
        }
        description="No subscription and no card to start. The Dispute Pack is a single payment, and checkout runs in test mode for this demo."
      />

      <Section className="pt-0">
        <PricingCards />
      </Section>

      <Section tone="mint" title={<>Compare the <Accent>plans</Accent></>}>
        <div className="overflow-hidden rounded-2xl border border-teal/15 bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-1/2 px-3 py-3 whitespace-normal sm:px-5">What you get</TableHead>
                <TableHead className="px-3 py-3 sm:px-5">Free</TableHead>
                <TableHead className="px-3 py-3 sm:px-5">Dispute Pack</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COMPARISON_ROWS.map(({ label, free, pack }) => (
                <TableRow key={label}>
                  <TableCell className="px-3 py-3 font-medium whitespace-normal sm:px-5">{label}</TableCell>
                  <TableCell className="px-3 py-3 sm:px-5">
                    <IncludedMark value={free} />
                  </TableCell>
                  <TableCell className="px-3 py-3 sm:px-5">
                    <IncludedMark value={pack} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>

      <Section align="center" eyebrow="Questions" title={<>About <Accent>pricing</Accent></>}>
        <FaqList items={PRICING_FAQS} />
      </Section>
    </>
  );
}
