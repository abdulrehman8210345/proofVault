import type { Metadata } from "next";

import { AskChatDemo, type ChatScenario } from "@/components/marketing/ask-chat-demo";
import { Box, MonoLabel } from "@/components/marketing/box";
import { AuthSwitch } from "@/components/marketing/auth-switch";
import { PrimaryCta, SecondaryCta, TextCta } from "@/components/marketing/cta";
import { FaqList } from "@/components/marketing/faq-list";
import { FeatureStack, type FeatureItem } from "@/components/marketing/feature-stack";
import { HeroVisual } from "@/components/marketing/hero-visual";
import { Marker, Reveal } from "@/components/marketing/motion/reveal";
import { ScrollMarquee } from "@/components/marketing/motion/scroll-marquee";
import { ScrollWords } from "@/components/marketing/motion/scroll-words";
import { PricingCards } from "@/components/marketing/pricing-cards";
import { ClaimScene } from "@/components/marketing/scenes/claim-scene";
import { DeadlineScene } from "@/components/marketing/scenes/deadline-scene";
import { RentalScene } from "@/components/marketing/scenes/rental-scene";
import { TimelineScene } from "@/components/marketing/scenes/timeline-scene";
import { UploadScene } from "@/components/marketing/scenes/upload-scene";
import { Section } from "@/components/marketing/section";
import { FAQS, PROBLEMS } from "@/lib/marketing-content";

export const metadata: Metadata = {
  title: { absolute: "ProofVault: every receipt, warranty and move-in photo, kept as proof" },
  description:
    "ProofVault reads what you upload, works out your deadlines, and drafts the claim letter when something goes wrong. You approve every word.",
};

const HERO_SCENARIOS: ChatScenario[] = [
  {
    question: "Is a cracked screen covered by my warranty?",
    answer: "Screen defects are covered for 12 months. Accidental damage, such as a drop, is excluded.",
    citation: "Warranty card · p.2",
  },
  {
    question: "Can I still return the headphones?",
    answer: "No. The 30 day return window closed on 3 Mar 2026. Your receipt is dated 1 Feb 2026.",
    citation: "Receipt · p.1",
  },
  {
    question: "How much notice does my lease ask for?",
    answer: "Your lease asks for 60 days of written notice before you move out.",
    citation: "Lease · p.4",
  },
];

const ASK_SCENARIOS: ChatScenario[] = [
  {
    question: "Does my warranty cover water damage?",
    answer: "No. Section 4 of your warranty card excludes liquid damage.",
    citation: "Warranty card · p.3",
  },
  {
    question: "Can my landlord keep the cleaning fee?",
    answer: "I could not find anything about cleaning fees in your documents.",
    notFound: true,
  },
];

const PROBLEM_STATEMENT =
  "Warranties fail months after the receipt disappears. Return windows close while the box is still in the hallway. And a deposit dispute comes down to who can show the photos.";

const FEATURES: FeatureItem[] = [
  {
    number: "01",
    label: "Upload",
    title: "Drop it in. We read it.",
    text: "Upload a PDF or a photo, or forward the email. ProofVault reads the receipt, builds the item, and shows you what it found so you can fix anything it got wrong.",
    points: ["PDFs, photos and forwarded emails", "Unsure fields are flagged for you", "Every file fingerprinted on arrival"],
    tint: "lime",
    windowTitle: "New receipt",
    scene: <UploadScene />,
  },
  {
    number: "02",
    label: "Deadlines",
    title: "Deadlines that remind you.",
    text: "Warranty ends and return windows are worked out with plain date maths, never guessed. Then you get an email before each one closes.",
    points: ["Emails 30, 7 and 1 day before", "Turn reminders off any time", "Dates calculated by code"],
    tint: "sky",
    windowTitle: "Reminders",
    scene: <DeadlineScene />,
  },
  {
    number: "03",
    label: "Ask",
    title: "Ask. Get the page, not a guess.",
    text: "Questions are answered only from your own documents, with the page cited. When the answer is not there, it says so.",
    points: ["Citations that open the exact page", "An honest 'not found'", "Saved conversations you can revisit"],
    tint: "blush",
    windowTitle: "Ask · Laptop",
    scene: <AskChatDemo scenarios={ASK_SCENARIOS} scope="Laptop" bare />,
  },
  {
    number: "04",
    label: "Timeline",
    title: "A record that shows if it was touched.",
    text: "Every upload and decision joins a chain, each link depending on the one before. Verify it any time, or download an evidence report to hand over.",
    points: ["Tamper-evident, not tamper-proof", "One-click integrity check", "Evidence report as a PDF"],
    tint: "mint",
    windowTitle: "Evidence timeline",
    scene: <TimelineScene />,
  },
  {
    number: "05",
    label: "Rental",
    title: "Photos, compared room by room.",
    text: "Tag move-in and move-out photos, let the AI suggest differences, then confirm or reject each one yourself. Only confirmed findings reach your letter.",
    points: ["Photo dates kept with each image", "You decide every finding", "Findings feed your deposit letter"],
    tint: "sand",
    windowTitle: "12 Park Lane · Kitchen",
    scene: <RentalScene />,
  },
  {
    number: "06",
    label: "Claims",
    title: "A letter you approve.",
    text: "ProofVault checks eligibility, asks a question when it is unsure, drafts a plain letter and checks it against your documents. It is sent only after you approve.",
    points: ["Every edit kept as a revision", "Evidence attached for you", "Sent once, with a copy to you"],
    tint: "lime",
    windowTitle: "Claim letter",
    scene: <ClaimScene />,
  },
];

const HONEST = [
  { title: "Tamper-evident, not tamper-proof", text: "Your timeline shows if a record was changed. Someone who controls the database could still rewrite all of it, so treat it as strong support, not a guarantee." },
  { title: "The AI can be wrong", text: "It can misread a blurry receipt or miss a difference between two photos. You check every date, confirm every finding and approve every letter." },
  { title: "Nothing is sent without you", text: "Letters go out only after you read them and press approve. The AI can draft and suggest. It cannot send." },
  { title: "Not legal advice", text: "ProofVault organises your evidence and drafts letters from it. It is not a law firm, and eligibility is an assessment from your documents." },
];

export default function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_34rem_at_6%_-10%,rgba(198,244,50,0.34),transparent_62%),radial-gradient(52rem_32rem_at_100%_8%,rgba(216,234,238,0.95),transparent_65%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(11,79,92,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(11,79,92,0.06)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent_80%)]"
        />
        <div className="relative mx-auto grid w-full max-w-[1180px] items-center gap-14 px-6 pt-16 pb-24 lg:grid-cols-[1.05fr_0.95fr] lg:pt-24 lg:pb-32">
          <Reveal className="space-y-8">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-teal/15 bg-card/80 px-3.5 py-1.5 font-mono text-xs tracking-widest text-teal/75 uppercase shadow-soft backdrop-blur">
              <span className="size-1.5 rounded-full bg-lime ring-4 ring-lime/40" aria-hidden />
              A paper trail for what you buy and rent
            </p>
            <h1 className="text-[clamp(2.8rem,6vw,5rem)] leading-[0.98]">
              Every receipt, warranty and move-in photo, kept as <Marker>proof</Marker>
            </h1>
            <p className="max-w-lg text-lg text-teal/75">
              ProofVault reads what you upload, works out your deadlines, and drafts the claim letter when
              something goes wrong. You approve every word.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <AuthSwitch
                signedOut={<PrimaryCta href="/sign-in">Get started with Google</PrimaryCta>}
                signedIn={<PrimaryCta href="/dashboard">Open your dashboard</PrimaryCta>}
              />
              <SecondaryCta href="/how-it-works">How it works</SecondaryCta>
            </div>
            <p className="font-mono text-xs tracking-widest text-teal/55 uppercase">
              Free to start · No card · Delete anytime
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <HeroVisual scenarios={HERO_SCENARIOS} />
          </Reveal>
        </div>
      </section>

      <ScrollMarquee />

      <Section tone="mint">
        <div className="space-y-14">
          <div className="space-y-6">
            <MonoLabel>Why it matters</MonoLabel>
            <ScrollWords
              text={PROBLEM_STATEMENT}
              className="max-w-4xl text-[clamp(1.9rem,4.2vw,3.4rem)] leading-[1.12] font-medium tracking-[-0.03em]"
            />
          </div>
          <Box>
            <ul className="grid md:grid-cols-3 md:divide-x md:divide-teal/10 max-md:divide-y max-md:divide-teal/10">
              {PROBLEMS.map(({ title, text }, index) => (
                <li key={title} className="space-y-3 p-7">
                  <MonoLabel>
                    {String(index + 1).padStart(2, "0")} · {title}
                  </MonoLabel>
                  <p className="text-teal/80">{text}</p>
                </li>
              ))}
            </ul>
          </Box>
        </div>
      </Section>

      <section id="features" className="scroll-mt-24 bg-gradient-to-b from-background via-sky/40 to-background py-20 sm:py-28">
        <div className="mx-auto w-full max-w-[1180px] px-6">
          <Reveal className="mb-12 max-w-2xl space-y-4">
            <MonoLabel>What it does</MonoLabel>
            <h2 className="text-4xl leading-[1.05] sm:text-5xl">
              From a pile of papers to a claim you can <Marker>stand behind</Marker>
            </h2>
          </Reveal>
          <FeatureStack items={FEATURES} />
        </div>
      </section>

      <Section tone="dark">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal className="space-y-5">
            <MonoLabel className="text-lime">Trust and limits</MonoLabel>
            <h2 className="text-4xl leading-[1.05] sm:text-5xl">What we are honest about</h2>
            <p className="max-w-sm text-ivory/70">
              A tool for evidence should be straight about what it can and cannot promise.
            </p>
            <TextCta href="/privacy">Read the privacy page</TextCta>
          </Reveal>
          <ol className="space-y-3">
            {HONEST.map(({ title, text }, index) => (
              <Reveal key={title} delay={index * 0.06}>
                <li className="grid gap-3 rounded-2xl border border-ivory/15 bg-ivory/[0.06] p-6 backdrop-blur-sm sm:grid-cols-[3rem_1fr]">
                  <span className="font-mono text-sm text-lime">{String(index + 1).padStart(2, "0")}</span>
                  <div className="space-y-1.5">
                    <h3 className="text-xl">{title}</h3>
                    <p className="text-ivory/70">{text}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </Section>

      <Section
        id="pricing"
        tone="sand"
        eyebrow="Pricing"
        title={
          <>
            Free to keep your proof. <Marker>One price</Marker> to claim.
          </>
        }
        description="Checkout runs in test mode for this demo, so no real charges are made."
      >
        <PricingCards />
      </Section>

      <Section tone="light">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <Reveal className="space-y-4">
            <MonoLabel>Questions</MonoLabel>
            <h2 className="text-4xl leading-[1.05] sm:text-5xl">Before you sign in</h2>
          </Reveal>
          <FaqList items={FAQS} />
        </div>
      </Section>

      <section className="px-3 pb-20 sm:px-6 sm:pb-28">
        <Reveal className="relative mx-auto w-full max-w-[1180px] overflow-hidden rounded-3xl bg-gradient-to-br from-teal to-[#083f4b] px-7 py-14 text-ivory shadow-lift sm:px-14 sm:py-20">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(36rem_20rem_at_90%_0%,rgba(198,244,50,0.28),transparent_70%),radial-gradient(30rem_18rem_at_0%_100%,rgba(216,234,238,0.14),transparent_70%)]"
          />
          <div className="relative flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-end">
            <div className="space-y-4">
              <MonoLabel className="text-lime">Start now</MonoLabel>
              <h2 className="max-w-xl text-4xl leading-[1.05] sm:text-6xl">
                Upload your first receipt in <Marker>a minute</Marker>
              </h2>
            </div>
            <AuthSwitch
              signedOut={
                <PrimaryCta href="/sign-in" className="shrink-0">
                  Get started free
                </PrimaryCta>
              }
              signedIn={
                <PrimaryCta href="/dashboard" className="shrink-0">
                  Open your dashboard
                </PrimaryCta>
              }
            />
          </div>
        </Reveal>
      </section>
    </>
  );
}
