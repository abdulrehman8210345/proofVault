import { Hand, Scale, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocument } from "@/components/marketing/legal-document";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using ProofVault, including that it is not legal advice.",
};

const HIGHLIGHTS = [
  { icon: Scale, title: "Not legal advice", text: "ProofVault organises your evidence and drafts letters. It is not a law firm." },
  { icon: UserCheck, title: "Your content stays yours", text: "You own what you upload. We only use it to run the service for you." },
  { icon: Hand, title: "Nothing sent without you", text: "A letter goes out only after you read it and press approve." },
];

const SECTIONS = [
  {
    heading: "About these terms",
    content: (
      <p>
        ProofVault is a demonstration project. By signing in or using it you agree to these terms. If you
        do not agree, please do not use the service.
      </p>
    ),
  },
  {
    heading: "Not legal advice",
    content: (
      <p>
        ProofVault organises your own documents and drafts letters from them. It is not a law firm, does
        not give legal advice, and does not create a lawyer-client relationship. Eligibility assessments
        and letters are suggestions from software. Check them, and get professional advice for anything
        important.
      </p>
    ),
  },
  {
    heading: "Your content",
    content: (
      <>
        <p>
          You keep ownership of everything you upload. You allow us to store and process it, including
          with the AI and infrastructure providers listed in the <Link href="/privacy">privacy page</Link>,
          only to run the service for you.
        </p>
        <p>
          Only upload documents you have the right to use. Do not upload other people&apos;s private
          information, anything illegal, or files that contain malware.
        </p>
      </>
    ),
  },
  {
    heading: "AI output",
    content: (
      <p>
        AI can be wrong. It can misread a document, miss a difference between two photos, or phrase a
        letter badly. You are responsible for checking extracted details, confirming photo findings, and
        approving a letter before it is sent. Nothing is emailed without your approval.
      </p>
    ),
  },
  {
    heading: "Acceptable use",
    content: (
      <ul>
        <li>Do not try to break, overload or probe the service.</li>
        <li>Do not use it to harass anyone or to send misleading claims.</li>
        <li>Do not share your account or your personal inbox address publicly.</li>
      </ul>
    ),
  },
  {
    heading: "Payments",
    content: (
      <p>
        Checkout runs in test mode. No real money is charged, and test purchases only unlock extra
        allowances inside the demo.
      </p>
    ),
  },
  {
    heading: "Availability",
    content: (
      <p>
        The service is provided as it is, without promises about uptime or that data will never be lost.
        Keep your own copies of anything important, and use the export in Settings.
      </p>
    ),
  },
  {
    heading: "Ending your use",
    content: (
      <p>
        You can delete your account at any time from Settings. We may suspend access that breaks these
        terms or puts the service at risk.
      </p>
    ),
  },
  {
    heading: "Liability",
    content: (
      <p>
        To the extent the law allows, ProofVault and its maker are not liable for losses that come from
        using the service, including from AI mistakes, missed deadlines, or outcomes of claims you make.
      </p>
    ),
  },
  {
    heading: "Changes",
    content: <p>These terms may change. The date at the top shows when they were last updated.</p>,
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Terms of use"
      updated="7 December 2026"
      intro="The short version: it is a demo, it is not legal advice, the AI can be wrong, and you stay in control."
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
      related={{ href: "/privacy", label: "Privacy", text: "What we store, who helps process it, and how to delete everything." }}
    />
  );
}
