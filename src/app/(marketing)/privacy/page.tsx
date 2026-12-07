import { FlaskConical, ShieldCheck, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocument } from "@/components/marketing/legal-document";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What ProofVault stores, which services process your documents and why, how the evidence timeline works, and how to delete everything.",
};

const HIGHLIGHTS = [
  { icon: FlaskConical, title: "Use sample documents", text: "This is a demo project. Try it with synthetic receipts and leases, not real ones." },
  { icon: ShieldCheck, title: "You approve everything", text: "The AI drafts and suggests. Nothing is emailed or changed without your say-so." },
  { icon: Trash2, title: "Delete it all", text: "Export your data or delete your account. After 7 days, every file and record is gone." },
];

const SECTIONS = [
  {
    heading: "About this service",
    content: (
      <>
        <p>
          ProofVault is a demonstration project that shows how receipts, warranties and rental photos can be
          kept as organised evidence. It is not a commercial service.
        </p>
        <p>
          <strong>Please use sample or synthetic documents while you try it.</strong> Do not upload real
          leases, IDs or receipts you cannot afford to share with the services described below.
        </p>
      </>
    ),
  },
  {
    heading: "What we store",
    content: (
      <ul>
        <li>Your Google account name, email address and profile picture, used to sign you in.</li>
        <li>The files you upload or forward by email, and the text and details we read from them.</li>
        <li>Your timeline events: what happened, when, and the fingerprints that link them.</li>
        <li>Your items, cases, claims, letters, reminders and saved Ask conversations.</li>
        <li>Usage counts for limits, and AI usage logs (provider, model, size and timing, not content).</li>
        <li>Error reports, which are meant not to include document content.</li>
      </ul>
    ),
  },
  {
    heading: "Who else handles your data",
    content: (
      <ul>
        <li>
          <strong>AI services.</strong> To read your documents and answer questions, their text and images
          are sent to third-party AI services.
        </li>
        <li>
          <strong>Hosting, storage and email.</strong> Your files and account data are held by cloud
          services that work on our behalf, and your reminder and claim emails are sent through an email
          service. They only process data to run ProofVault.
        </li>
        <li>
          <strong>Payments.</strong> Checkout runs in test mode. We never see or store card numbers.
        </li>
      </ul>
    ),
  },
  {
    heading: "AI processing",
    content: (
      <>
        <p>
          To read your documents and answer your questions, their text and images are sent to third-party
          AI services. Some free AI services can use inputs to improve their products under their own
          terms, which is why we recommend sample documents.
        </p>
        <p>
          The AI can only prepare drafts and suggestions. It cannot send emails or change your account.
          Your documents are treated as untrusted text, so instructions hidden inside a document are not
          followed. We do not train our own models on your data.
        </p>
      </>
    ),
  },
  {
    heading: "The evidence timeline",
    content: (
      <p>
        Your timeline is <strong>tamper-evident, not tamper-proof</strong>. Each event is linked to the one
        before it and signed, so any later edit or removal is detectable when you verify. Someone who
        controls the database and the signing key could still rewrite the whole record consistently, so
        treat the timeline as strong supporting evidence and not as an absolute guarantee.
      </p>
    ),
  },
  {
    heading: "Cookies",
    content: (
      <p>
        We use one essential cookie to keep you signed in. We do not use advertising or analytics cookies.
      </p>
    ),
  },
  {
    heading: "Keeping and deleting your data",
    content: (
      <>
        <p>
          Your data is kept until you delete it. You can delete a document at any time, export everything
          as a ZIP from Settings, or delete your account.
        </p>
        <p>
          After you request account deletion there is a 7 day grace period in which you can cancel. After
          that, every file and record is permanently deleted and you get a confirmation email. Storage
          providers may keep deleted file versions for a short time before they are purged.
        </p>
      </>
    ),
  },
  {
    heading: "Your choices",
    content: (
      <ul>
        <li>Turn reminder emails on or off in Settings.</li>
        <li>Rotate your personal inbox address if it is ever shared by mistake.</li>
        <li>Export or delete your data whenever you like.</li>
      </ul>
    ),
  },
  {
    heading: "Changes",
    content: (
      <p>
        If this policy changes, the date at the top changes too. See also the{" "}
        <Link href="/terms">terms of use</Link>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Privacy"
      updated="7 December 2026"
      intro="Plain answers about what ProofVault keeps, who helps process it, and how you can take it back."
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
      related={{ href: "/terms", label: "Terms of use", text: "The rules for using ProofVault, including that it is not legal advice." }}
    />
  );
}
