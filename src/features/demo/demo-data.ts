import { addDays, type IsoDate } from "@/lib/domain/dates";
import type {
  BillingCycle,
  DocumentType,
  SubscriptionCategory,
} from "@/types/db";

/**
 * The demo household, "The Taylors". Every date is relative to `today`, so
 * the demo always looks lived in: one passport has just expired, two things
 * expire this month, and renewals fill the next few weeks.
 *
 * All names are fictional and the two email addresses use example.com,
 * a domain reserved for documentation that can never receive mail.
 */

export const DEMO_MEMBER_EMAIL = "sam.taylor.demo@example.com";
export const DEMO_TIME_ZONE = "Europe/London";
export const DEMO_HOUSEHOLD_NAME = "The Taylors";

export type DemoPersonKey = "alex" | "sam" | "mia" | "leo";

export const DEMO_PEOPLE: Record<
  DemoPersonKey,
  { name: string; relationship: string; color: string }
> = {
  alex: { name: "Alex Taylor", relationship: "Me", color: "indigo" },
  sam: { name: "Sam Taylor", relationship: "Partner", color: "emerald" },
  mia: { name: "Mia Taylor", relationship: "Daughter", color: "amber" },
  leo: { name: "Leo Taylor", relationship: "Son", color: "sky" },
};

export type DemoDocument = {
  key: string;
  person: DemoPersonKey;
  type: DocumentType;
  title: string;
  number_last4: string | null;
  issuing_country: string | null;
  issue_date: IsoDate | null;
  expiry_date: IsoDate | null;
  notes: string | null;
  /** Name of a sample image in images.ts, if this document has a photo. */
  photo?: "travelDocument" | "drivingCard";
};

export type DemoSubscription = {
  name: string;
  person: DemoPersonKey | null;
  amount_minor: number;
  currency: string;
  billing_cycle: BillingCycle;
  next_renewal_date: IsoDate;
  category: SubscriptionCategory;
  payment_method_label: string | null;
  is_active: boolean;
};

export function buildDemoData(today: IsoDate) {
  const d = (days: number) => addDays(today, days);

  const documents: DemoDocument[] = [
    {
      key: "alex-passport",
      person: "alex",
      type: "passport",
      title: "Passport",
      number_last4: "4821",
      issuing_country: "GB",
      issue_date: d(-3500),
      expiry_date: d(152),
      notes: null,
      photo: "travelDocument",
    },
    {
      key: "alex-licence",
      person: "alex",
      type: "driving_licence",
      title: "Driving licence",
      number_last4: "9A17",
      issuing_country: "GB",
      issue_date: d(-2900),
      expiry_date: d(750),
      notes: null,
    },
    {
      key: "alex-health",
      person: "alex",
      type: "health_card",
      title: "Travel health card",
      number_last4: "3390",
      issuing_country: "GB",
      issue_date: d(-900),
      expiry_date: d(880),
      notes: "Covers medical care when travelling in Europe.",
    },
    {
      key: "sam-licence",
      person: "sam",
      type: "driving_licence",
      title: "Driving licence",
      number_last4: "7302",
      issuing_country: "GB",
      issue_date: d(-3630),
      expiry_date: d(21),
      notes: "Photocard renewal is due. Takes about a week online.",
      photo: "drivingCard",
    },
    {
      key: "sam-passport",
      person: "sam",
      type: "passport",
      title: "Passport",
      number_last4: "1186",
      issuing_country: "IE",
      issue_date: d(-2300),
      expiry_date: d(1300),
      notes: null,
    },
    {
      key: "mia-passport",
      person: "mia",
      type: "passport",
      title: "Passport",
      number_last4: "5507",
      issuing_country: "GB",
      issue_date: d(-1807),
      expiry_date: d(19),
      notes: "Needs renewing before the summer trip.",
    },
    {
      key: "mia-birth",
      person: "mia",
      type: "birth_certificate",
      title: "Birth certificate",
      number_last4: null,
      issuing_country: "GB",
      issue_date: d(-3300),
      expiry_date: null,
      notes: "Original is in the blue folder.",
    },
    {
      key: "leo-passport",
      person: "leo",
      type: "passport",
      title: "Passport",
      number_last4: "2264",
      issuing_country: "GB",
      issue_date: d(-1835),
      expiry_date: d(-9),
      notes: "Renewal form sent, waiting for the new one.",
    },
    {
      key: "home-insurance",
      person: "alex",
      type: "insurance_policy",
      title: "Home insurance",
      number_last4: "0042",
      issuing_country: null,
      issue_date: d(-307),
      expiry_date: d(58),
      notes: "Compare quotes a month before renewal.",
    },
    {
      key: "car-mot",
      person: "sam",
      type: "vehicle_mot",
      title: "Car MOT",
      number_last4: null,
      issuing_country: "GB",
      issue_date: d(-332),
      expiry_date: d(33),
      notes: null,
    },
    {
      key: "car-tax",
      person: "sam",
      type: "vehicle_tax",
      title: "Car tax",
      number_last4: null,
      issuing_country: "GB",
      issue_date: d(-277),
      expiry_date: d(88),
      notes: null,
    },
    {
      key: "boiler-warranty",
      person: "alex",
      type: "warranty",
      title: "Boiler warranty",
      number_last4: null,
      issuing_country: null,
      issue_date: d(-1525),
      expiry_date: d(300),
      notes: "Annual service needed to keep the warranty valid.",
    },
  ];

  const subscriptions: DemoSubscription[] = [
    sub(
      "Netflix",
      null,
      1299,
      "monthly",
      d(6),
      "streaming",
      "Visa ending 4410",
    ),
    sub(
      "Spotify Family",
      null,
      1999,
      "monthly",
      d(12),
      "music",
      "Mastercard ending 8821",
    ),
    sub(
      "iCloud+ 200GB",
      "alex",
      299,
      "monthly",
      d(17),
      "cloud_storage",
      "Visa ending 4410",
    ),
    sub(
      "Gym membership",
      "alex",
      2999,
      "monthly",
      d(3),
      "fitness",
      "Direct debit",
    ),
    sub(
      "Swimming lessons",
      "mia",
      3800,
      "monthly",
      d(9),
      "education",
      "Direct debit",
    ),
    sub(
      "Mobile plans",
      null,
      3000,
      "monthly",
      d(22),
      "phone_internet",
      "Direct debit",
    ),
    sub(
      "Amazon Prime",
      null,
      9500,
      "yearly",
      d(74),
      "other",
      "Visa ending 4410",
    ),
    sub(
      "Microsoft 365 Family",
      "alex",
      10499,
      "yearly",
      d(201),
      "software",
      "Mastercard ending 8821",
    ),
    sub(
      "Breakdown cover",
      "sam",
      8900,
      "yearly",
      d(140),
      "insurance",
      "Direct debit",
    ),
    {
      ...sub("Disney+", null, 899, "monthly", d(15), "streaming", null),
      is_active: false,
    },
    {
      ...sub(
        "French newspaper",
        "sam",
        999,
        "monthly",
        d(27),
        "news",
        "Revolut",
      ),
      currency: "EUR",
    },
  ];

  // A few past reminders, so the Settings outbox is not empty.
  const reminderHistory = [
    { document: "leo-passport", offset: 30, dueDate: d(-9), sentDaysAgo: 39 },
    { document: "leo-passport", offset: 7, dueDate: d(-9), sentDaysAgo: 16 },
    { document: "sam-licence", offset: 30, dueDate: d(21), sentDaysAgo: 9 },
  ];

  return { documents, subscriptions, reminderHistory };
}

function sub(
  name: string,
  person: DemoPersonKey | null,
  amount_minor: number,
  billing_cycle: BillingCycle,
  next_renewal_date: IsoDate,
  category: SubscriptionCategory,
  payment_method_label: string | null,
): DemoSubscription {
  return {
    name,
    person,
    amount_minor,
    currency: "GBP",
    billing_cycle,
    next_renewal_date,
    category,
    payment_method_label,
    is_active: true,
  };
}
