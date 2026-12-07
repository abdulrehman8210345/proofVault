import { Settings } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <ComingSoon
      title="Settings"
      description="Your profile, inbox address and account controls."
      icon={Settings}
      features={[
        "Edit your name and time zone",
        "Copy or rotate your personal inbox address",
        "Export all your data, or delete your account",
        "See how much AI you have used",
      ]}
    />
  );
}
