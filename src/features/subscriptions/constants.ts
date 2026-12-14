import {
  Cloud,
  Dumbbell,
  Gamepad2,
  GraduationCap,
  type LucideIcon,
  Music,
  Newspaper,
  Package,
  ShieldCheck,
  Smartphone,
  Tv,
  Wrench,
  Zap,
} from "lucide-react";

import { Constants } from "@/types/database";
import type { BillingCycle, SubscriptionCategory } from "@/types/db";

/** Enum values come from the generated DB types, so they never drift. */
export const SUBSCRIPTION_CATEGORIES =
  Constants.public.Enums.subscription_category;
export const BILLING_CYCLES = Constants.public.Enums.billing_cycle;

export const CATEGORY_META: Record<
  SubscriptionCategory,
  { label: string; icon: LucideIcon }
> = {
  streaming: { label: "Streaming", icon: Tv },
  music: { label: "Music", icon: Music },
  software: { label: "Software & apps", icon: Package },
  cloud_storage: { label: "Cloud storage", icon: Cloud },
  news: { label: "News & magazines", icon: Newspaper },
  gaming: { label: "Gaming", icon: Gamepad2 },
  fitness: { label: "Fitness", icon: Dumbbell },
  utilities: { label: "Utilities", icon: Zap },
  phone_internet: { label: "Phone & internet", icon: Smartphone },
  insurance: { label: "Insurance", icon: ShieldCheck },
  education: { label: "Education", icon: GraduationCap },
  other: { label: "Other", icon: Wrench },
};

export const CYCLE_META: Record<BillingCycle, { label: string; per: string }> =
  {
    weekly: { label: "Weekly", per: "week" },
    monthly: { label: "Monthly", per: "month" },
    quarterly: { label: "Every 3 months", per: "quarter" },
    yearly: { label: "Yearly", per: "year" },
  };

/**
 * Shown first in the currency picker. Every other ISO currency is still
 * available by searching.
 */
export const COMMON_CURRENCIES = [
  "GBP",
  "EUR",
  "USD",
  "SDG",
  "AED",
  "SAR",
  "EGP",
];
