import {
  Bell,
  CreditCard,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  MessageSquare,
  Scale,
  Settings,
  Vault,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Workspace",
    items: [
      { label: "Vault", href: "/vault", icon: Vault },
      { label: "Documents", href: "/documents", icon: FileText },
      { label: "Cases", href: "/cases", icon: FolderOpen },
      { label: "Claims", href: "/claims", icon: Scale },
      { label: "Ask", href: "/ask", icon: MessageSquare },
    ],
  },
  {
    label: "Tracking",
    items: [
      { label: "Timeline", href: "/timeline", icon: History },
      { label: "Reminders", href: "/reminders", icon: Bell },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Billing", href: "/billing", icon: CreditCard },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];
