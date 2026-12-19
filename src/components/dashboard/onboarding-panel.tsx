import { FolderOpen, MessageSquare, ShieldCheck, Upload, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Panel, PanelHeader } from "@/components/app/panel";
import { ChatTrigger } from "@/components/chat/chat-trigger";
import { UploadTrigger } from "@/components/upload/upload-trigger";

type Step = {
  icon: LucideIcon;
  title: string;
  text: string;
  action: { type: "upload" } | { type: "chat" } | { type: "link"; href: string };
};

const STEPS: Step[] = [
  { icon: Upload, title: "Upload your first receipt", text: "A PDF, photo or .eml file. We read it and set up the item.", action: { type: "upload" } },
  { icon: MessageSquare, title: "Ask a question", text: "Get answers from your own documents, with the page cited.", action: { type: "chat" } },
  { icon: ShieldCheck, title: "Check your timeline", text: "See every upload fingerprinted, and verify nothing has changed.", action: { type: "link", href: "/timeline" } },
  { icon: FolderOpen, title: "Moving out? Start a case", text: "Keep move-in and move-out photos together.", action: { type: "link", href: "/cases" } },
];

const STEP_CLASSES = "group block h-full w-full space-y-3 p-5 text-left transition-colors hover:bg-lime/25";

function StepBody({ icon: Icon, title, text, index }: Step & { index: number }): ReactNode {
  return (
    <>
      <span className="flex items-center justify-between">
        <span className="flex size-9 items-center justify-center rounded-lg bg-lime text-teal">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="font-mono text-xs text-teal/45">{String(index + 1).padStart(2, "0")}</span>
      </span>
      <span className="block space-y-1">
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
    </>
  );
}

export function OnboardingPanel() {
  return (
    <Panel className="mb-6 overflow-hidden bg-gradient-to-br from-card via-card to-lime/20">
      <PanelHeader title="Get started" description="Four ways to put your first proof in the vault." />
      <ul className="grid border-t border-teal/10 sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="border-b border-teal/10 last:border-b-0 sm:odd:border-r xl:border-r xl:border-b-0 xl:last:border-r-0"
          >
            {step.action.type === "upload" ? (
              <UploadTrigger className={STEP_CLASSES}>
                <StepBody {...step} index={index} />
              </UploadTrigger>
            ) : step.action.type === "chat" ? (
              <ChatTrigger className={STEP_CLASSES}>
                <StepBody {...step} index={index} />
              </ChatTrigger>
            ) : (
              <Link href={step.action.href} className={STEP_CLASSES}>
                <StepBody {...step} index={index} />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
