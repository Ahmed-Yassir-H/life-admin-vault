import {
  CreditCard,
  FileText,
  LayoutDashboard,
  type LucideIcon,
  Settings,
  Users,
} from "lucide-react";

import { routes } from "@/lib/routes";

export type NavItem = { title: string; href: string; icon: LucideIcon };

export const mainNav: NavItem[] = [
  { title: "Dashboard", href: routes.dashboard, icon: LayoutDashboard },
  { title: "Documents", href: routes.documents, icon: FileText },
  { title: "Subscriptions", href: routes.subscriptions, icon: CreditCard },
  { title: "Household", href: routes.household, icon: Users },
];

export const secondaryNav: NavItem[] = [
  { title: "Settings", href: routes.settings, icon: Settings },
];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
