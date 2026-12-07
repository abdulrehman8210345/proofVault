import { FolderOpen, Inbox, MessageSquare, Upload } from "lucide-react";
import Link from "next/link";

import { Panel, PanelHeader } from "@/components/app/panel";
import { UploadTrigger } from "@/components/upload/upload-trigger";

const STEPS = [
  { icon: Upload, title: "Upload your first receipt", text: "A PDF, photo or .eml file. We read it and set up the item.", href: "/documents", opensUpload: true },
  { icon: MessageSquare, title: "Ask a question", text: "Get answers from your own documents, with the page cited.", href: "/ask", opensUpload: false },
  { icon: Inbox, title: "Forward your emails", text: "Send purchase emails to your personal inbox address.", href: "/settings", opensUpload: false },
  { icon: FolderOpen, title: "Moving out? Start a case", text: "Keep move-in and move-out photos together.", href: "/cases", opensUpload: false },
];

export function OnboardingPanel() {
  return (
    <Panel className="mb-6 overflow-hidden bg-gradient-to-br from-card via-card to-lime/20">
      <PanelHeader title="Get started" description="Four ways to put your first proof in the vault." />
      <ul className="grid border-t border-teal/10 sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, text, href, opensUpload }, index) => (
          <li key={title} className="border-b border-teal/10 last:border-b-0 sm:odd:border-r xl:border-r xl:border-b-0 xl:last:border-r-0">
            {opensUpload ? (
              <UploadTrigger className="group block h-full w-full space-y-3 p-5 text-left transition-colors hover:bg-lime/25">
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
            </UploadTrigger>
            ) : (
              <Link href={href} className="group block h-full w-full space-y-3 p-5 text-left transition-colors hover:bg-lime/25">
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
            </Link>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
