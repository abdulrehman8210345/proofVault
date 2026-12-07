import {
  BellRing,
  FileSearch,
  Fingerprint,
  Inbox,
  MessageSquareText,
  PenLine,
  ScanText,
  Scale,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { DISPUTE_PACK_BONUS, FREE_PLAN_LIMITS } from "@/lib/constants";

export const DISPUTE_PACK_PRICE = "$19";

export type Plan = {
  name: string;
  price: string;
  priceNote: string;
  description: string;
  features: string[];
  cta: string;
  highlighted: boolean;
};

export const PLANS: Plan[] = [
  {
    name: "Free",
    price: "$0",
    priceNote: "forever",
    description: "Everything you need to keep your proof organised.",
    features: [
      `${FREE_PLAN_LIMITS.documents} documents`,
      `${FREE_PLAN_LIMITS.aiQuestionsPerDay} Ask questions a day`,
      "Deadline reminders by email",
      "Evidence timeline and integrity check",
      `${FREE_PLAN_LIMITS.claimDrafts} claim letter`,
      `${FREE_PLAN_LIMITS.cases} rental case, ${FREE_PLAN_LIMITS.comparisonRooms} room photo comparison`,
    ],
    cta: "Start free",
    highlighted: false,
  },
  {
    name: "Dispute Pack",
    price: DISPUTE_PACK_PRICE,
    priceNote: "one time, no subscription",
    description: "For the moment you need to make a claim.",
    features: [
      `${FREE_PLAN_LIMITS.documents + DISPUTE_PACK_BONUS.documents} documents`,
      `${DISPUTE_PACK_BONUS.aiQuestionsPerDay} Ask questions a day`,
      `${FREE_PLAN_LIMITS.claimDrafts + DISPUTE_PACK_BONUS.claimDrafts} claim letters`,
      `${FREE_PLAN_LIMITS.cases + DISPUTE_PACK_BONUS.cases} rental cases`,
      "Photo comparison for every room",
      "Everything in Free",
    ],
    cta: "Get the Dispute Pack",
    highlighted: true,
  },
];

export const COMPARISON_ROWS: { label: string; free: string; pack: string }[] = [
  { label: "Documents", free: String(FREE_PLAN_LIMITS.documents), pack: String(FREE_PLAN_LIMITS.documents + DISPUTE_PACK_BONUS.documents) },
  { label: "Ask questions per day", free: String(FREE_PLAN_LIMITS.aiQuestionsPerDay), pack: String(DISPUTE_PACK_BONUS.aiQuestionsPerDay) },
  { label: "Claim letters", free: String(FREE_PLAN_LIMITS.claimDrafts), pack: String(FREE_PLAN_LIMITS.claimDrafts + DISPUTE_PACK_BONUS.claimDrafts) },
  { label: "Rental cases", free: String(FREE_PLAN_LIMITS.cases), pack: String(FREE_PLAN_LIMITS.cases + DISPUTE_PACK_BONUS.cases) },
  { label: "Photo comparison", free: `${FREE_PLAN_LIMITS.comparisonRooms} room`, pack: "Every room" },
  { label: "Deadline reminders", free: "Included", pack: "Included" },
  { label: "Evidence timeline and report", free: "Included", pack: "Included" },
  { label: "Email forwarding inbox", free: "Included", pack: "Included" },
  { label: "Data export and deletion", free: "Included", pack: "Included" },
];

export type Feature = { icon: LucideIcon; title: string; text: string };

export const FEATURES: Feature[] = [
  { icon: ScanText, title: "Upload and forget the typing", text: "Drop a receipt, warranty card, PDF or photo. We read it and fill in the details for you to check." },
  { icon: BellRing, title: "Deadline reminders", text: "Warranty and return dates are calculated for you, and we email you before they run out." },
  { icon: MessageSquareText, title: "Ask \"Am I covered?\"", text: "Get an answer from your own documents, with the exact page cited, or an honest \"not found\"." },
  { icon: Fingerprint, title: "Evidence timeline", text: "Every upload is fingerprinted and chained, so any later change shows up when you verify." },
  { icon: PenLine, title: "Claim letters you approve", text: "We check eligibility, ask when unsure, and draft the letter. Nothing is sent until you say so." },
  { icon: Scale, title: "Rental mode", text: "Sort move-in and move-out photos by room, compare them, and confirm each finding yourself." },
  { icon: Inbox, title: "Forward your emails", text: "Send purchase emails to your personal address and they become documents automatically." },
  { icon: FileSearch, title: "Evidence report PDF", text: "Download a report of your documents, hashes and timeline to hand to a landlord or a shop." },
  { icon: ShieldCheck, title: "Yours to take or delete", text: "Export everything as a ZIP, or delete your account and every file with it." },
];

export const STEPS: { title: string; text: string }[] = [
  { title: "Upload", text: "Drop files, snap a photo on your phone, or forward an email. Each file is fingerprinted the moment it arrives." },
  { title: "We organise", text: "AI reads each document, finds the dates and amounts, builds an item and schedules your reminders." },
  { title: "Claim with confidence", text: "Ask questions, check eligibility, and send a letter backed by proof. You approve every word." },
];

export const PROBLEMS: { title: string; text: string }[] = [
  { title: "The deposit", text: "Your landlord keeps it and says the flat was damaged. Without dated photos, it is your word against theirs." },
  { title: "The warranty", text: "Your laptop fails in month eleven. The receipt is somewhere in an old email, and the warranty card is gone." },
  { title: "The return window", text: "You meant to send it back. You find the receipt two days after the 30 days ended." },
];

export type Faq = { question: string; answer: string };

export const FAQS: Faq[] = [
  { question: "Is this legal advice?", answer: "No. ProofVault organises your evidence and drafts letters from your own documents. It is not a law firm, and nothing it produces is legal advice." },
  { question: "Does ProofVault send emails without asking me?", answer: "Never. A claim letter is only sent after you read it, edit it if you like, and press Approve and send." },
  { question: "What do you store?", answer: "The files you upload, the text and details we read from them, your timeline events, and your account details. Files are kept in private storage and are only shown to you through short-lived links." },
  { question: "Who can see my documents?", answer: "Only you can open them. To read a document, its text and images are sent to third-party AI services, which can have their own data rules, so use sample documents while you try the app. The privacy page explains the details." },
  { question: "Can the AI be wrong?", answer: "Yes. That is why you check every extracted date, confirm every photo finding, and approve every letter. Where the AI is unsure, it says so instead of guessing." },
  { question: "Can I delete my data?", answer: "Yes. Export everything as a ZIP, or delete your account in Settings. After a 7 day grace period, in case you change your mind, every file and record is permanently deleted." },
  { question: "Is the checkout real?", answer: "No. Payments run in test mode, so no real charges are made. Use a test card to try the Dispute Pack." },
];
