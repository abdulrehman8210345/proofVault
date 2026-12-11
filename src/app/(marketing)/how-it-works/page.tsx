import { Check } from "lucide-react";
import type { Metadata } from "next";

import { Box, MonoLabel } from "@/components/marketing/box";
import { AuthSwitch } from "@/components/marketing/auth-switch";
import { PrimaryCta } from "@/components/marketing/cta";
import { HashChainDiagram } from "@/components/marketing/hash-chain-diagram";
import { Reveal } from "@/components/marketing/motion/reveal";
import { PageIntro } from "@/components/marketing/page-intro";
import { Accent, Section } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How ProofVault reads your documents, answers from them with citations, drafts claims you approve, and keeps a timeline you can verify.",
};

const PIPELINE = [
  { title: "Your file is fingerprinted", text: "Your browser computes a SHA-256 fingerprint before upload. The server recomputes it, and a mismatch stops the document." },
  { title: "The text is read", text: "PDFs are read directly. Photos and scans are read with AI vision, and forwarded emails are split into the message and its attachments." },
  { title: "It is classified", text: "The AI decides whether it is a receipt, warranty card, lease, photo or something else." },
  { title: "Details are extracted", text: "Merchant, purchase date, price, warranty length and return window are pulled out. Anything the AI is unsure about is flagged for you." },
  { title: "Dates are calculated by code", text: "Warranty end and return deadline are computed with ordinary date maths, never guessed by the AI." },
  { title: "It becomes searchable", text: "The text is split into passages so Ask can find the exact page that answers your question." },
  { title: "Reminders are scheduled", text: "You get an email before a warranty or return window closes, and you can switch these off any time." },
];

const ASK_POINTS = [
  "Finds the passages in your own documents that relate to the question.",
  "Answers only from those passages, and cites the document and page.",
  "Says \"not found in your documents\" instead of guessing.",
  "Uses calculated dates for questions like \"is it still under warranty?\".",
];

const CLAIM_STEPS = [
  { title: "Describe", text: "Tell us what went wrong in your own words." },
  { title: "Eligibility", text: "We check your documents and dates. If we are unsure, we ask you a question." },
  { title: "Draft", text: "A polite, factual letter is written from your documents, then checked against them." },
  { title: "Approve", text: "You read it, edit it if you like, and approve. This is the only way a letter is sent." },
  { title: "Sent", text: "A PDF is made and emailed once, with your copy and the evidence attached." },
];

const LIMITS = [
  "AI can misread blurry or unusual documents. You review extracted details.",
  "Eligibility is an assessment from your documents, not a legal opinion.",
  "Photo findings are suggestions. Lighting and angles can fool the AI, so you decide each one.",
  "The evidence timeline is tamper-evident, not tamper-proof.",
];

export default function HowItWorksPage() {
  return (
    <>
      <PageIntro
        eyebrow="How it works"
        title={
          <>
            From a pile of papers to a claim you can <Accent>stand behind</Accent>
          </>
        }
        description="Here is what happens to a document after you upload it, how Ask answers, and how a claim letter gets written and sent."
      />

      <Section tone="mint" eyebrow="The pipeline" title="What happens to each document">
        <ol className="grid gap-4 md:grid-cols-2">
          {PIPELINE.map(({ title, text }, index) => (
            <Reveal key={title} delay={(index % 2) * 0.08}>
              <li className="flex h-full gap-4 rounded-2xl border border-teal/15 bg-card p-6 shadow-soft">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lime font-mono text-xs text-teal">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-xl">{title}</h3>
                  <p className="text-teal/70">{text}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section
        tone="light"
        eyebrow="Ask"
        title="Answers with receipts"
        description="Ask is built to be careful. It would rather say it does not know than invent something."
      >
        <Box tab="How Ask behaves">
          <ul className="grid sm:grid-cols-2 sm:divide-x sm:divide-teal/25 max-sm:divide-y max-sm:divide-teal/25">
            {ASK_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 p-6 text-teal/80">
                <Check className="mt-1 size-4 shrink-0 text-lime-ink" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </Box>
      </Section>

      <Section tone="sand" eyebrow="Claims" title="You stay in charge" description="The AI prepares. You decide. Nothing leaves the system without your approval.">
        <Box>
          <ol className="grid md:grid-cols-5 md:divide-x md:divide-teal/25 max-md:divide-y max-md:divide-teal/25">
            {CLAIM_STEPS.map(({ title, text }, index) => (
              <li key={title} className="space-y-2 p-6">
                <MonoLabel>Step {index + 1}</MonoLabel>
                <h3 className="text-xl">{title}</h3>
                <p className="text-sm text-teal/70">{text}</p>
              </li>
            ))}
          </ol>
        </Box>
      </Section>

      <Section
        tone="light"
        eyebrow="The timeline"
        title="Proof that nothing changed"
        description="Each upload, edit and decision is added to your timeline with a fingerprint that depends on everything before it."
      >
        <HashChainDiagram />
      </Section>

      <Section tone="dark" eyebrow="Honest limits" title="What ProofVault cannot promise">
        <ol className="grid gap-3 md:grid-cols-2">
          {LIMITS.map((limit, index) => (
            <Reveal key={limit} delay={index * 0.05}>
              <li className="grid h-full grid-cols-[2.5rem_1fr] gap-2 rounded-2xl border border-ivory/15 bg-ivory/[0.06] p-5 backdrop-blur-sm">
                <span className="font-mono text-sm text-lime">{String(index + 1).padStart(2, "0")}</span>
                <p className="text-lg text-ivory/90">{limit}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <div className="mt-10">
          <AuthSwitch
            signedOut={<PrimaryCta href="/sign-in">Try it with a sample receipt</PrimaryCta>}
            signedIn={<PrimaryCta href="/documents">Upload a receipt</PrimaryCta>}
          />
        </div>
      </Section>
    </>
  );
}
