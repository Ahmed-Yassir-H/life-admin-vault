import {
  Baby,
  Car,
  CarFront,
  FileBadge,
  FileText,
  HeartPulse,
  IdCard,
  type LucideIcon,
  Plane,
  ScrollText,
  ShieldCheck,
  Stamp,
  Wrench,
} from "lucide-react";

import { Constants } from "@/types/database";
import type { DocumentType } from "@/types/db";

/** Enum values come from the generated DB types, so they never drift. */
export const DOCUMENT_TYPES = Constants.public.Enums.document_type;

export const DOCUMENT_TYPE_META: Record<
  DocumentType,
  { label: string; icon: LucideIcon; hint: string }
> = {
  passport: { label: "Passport", icon: Plane, hint: "e.g. Sam's UK passport" },
  national_id: {
    label: "ID card",
    icon: IdCard,
    hint: "e.g. National ID card",
  },
  driving_licence: {
    label: "Driving licence",
    icon: CarFront,
    hint: "e.g. Full UK driving licence",
  },
  residence_permit: {
    label: "Residence permit",
    icon: FileBadge,
    hint: "e.g. Biometric residence permit",
  },
  visa: { label: "Visa", icon: Stamp, hint: "e.g. US tourist visa" },
  birth_certificate: {
    label: "Birth certificate",
    icon: Baby,
    hint: "e.g. Birth certificate",
  },
  health_card: {
    label: "Health card",
    icon: HeartPulse,
    hint: "e.g. GHIC health card",
  },
  insurance_policy: {
    label: "Insurance policy",
    icon: ShieldCheck,
    hint: "e.g. Home insurance",
  },
  warranty: {
    label: "Warranty",
    icon: Wrench,
    hint: "e.g. Washing machine warranty",
  },
  vehicle_tax: {
    label: "Vehicle tax",
    icon: Car,
    hint: "e.g. Road tax for the Golf",
  },
  vehicle_mot: { label: "MOT", icon: Car, hint: "e.g. MOT for the Golf" },
  other: { label: "Other", icon: FileText, hint: "e.g. Gym membership card" },
};

export const PERSON_COLOR_CLASSES: Record<string, string> = {
  indigo: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  emerald: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  rose: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  sky: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  violet: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  orange: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  teal: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
};

export const DocumentIconFallback = ScrollText;
