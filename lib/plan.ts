/** Plans, prices and the entitlement rules shared by client and server. */
export const TRIAL_DAYS = 7;
export const PRO_PRICE_INR = 99;

export type BillingStatus =
  | "trialing" | "active" | "on_hold" | "past_due" | "paused" | "cancelled" | "expired" | "failed" | "pending";

export interface Billing {
  trial_started_at: string;
  trial_ends_at: string;
  status: BillingStatus;
  current_period_end: string | null;
  dodo_subscription_id: string | null;
}

export type Tier = "trial" | "pro" | "free";
export interface Entitlement { tier: Tier; pro: boolean; daysLeft: number; renewsAt: string | null; cancelling: boolean }

const DAY = 86_400_000;

export function newTrial(now = new Date()): Billing {
  return {
    trial_started_at: now.toISOString(),
    trial_ends_at: new Date(now.getTime() + TRIAL_DAYS * DAY).toISOString(),
    status: "trialing",
    current_period_end: null,
    dodo_subscription_id: null,
  };
}

export function entitlement(b: Billing | null, now = new Date()): Entitlement {
  if (!b) return { tier: "free", pro: false, daysLeft: 0, renewsAt: null, cancelling: false };
  const periodEnd = b.current_period_end ? new Date(b.current_period_end) : null;
  // Paid, or in the payment-retry grace period, or cancelled with time left on the period.
  const paid = b.status === "active" || b.status === "past_due" || (b.status === "cancelled" && periodEnd !== null && periodEnd > now);
  if (paid) {
    return { tier: "pro", pro: true, daysLeft: periodEnd ? Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / DAY)) : 0, renewsAt: b.current_period_end, cancelling: b.status === "cancelled" };
  }
  const trialLeft = new Date(b.trial_ends_at).getTime() - now.getTime();
  if (trialLeft > 0) return { tier: "trial", pro: true, daysLeft: Math.ceil(trialLeft / DAY), renewsAt: null, cancelling: false };
  return { tier: "free", pro: false, daysLeft: 0, renewsAt: null, cancelling: false };
}

export const FREE_FEATURES = [
  "Morning check-in and readiness score",
  "Habit tracker with the 31-day grid",
  "To-dos, alarms and reminders",
  "Training and pain log with the body map",
  "Physio alert when pain needs a professional",
  "Quick-log commands in Coach",
];

export const PRO_FEATURES = [
  "Coach AI that knows your numbers, with voice",
  "Acute to chronic load chart and weekly load",
  "Physio report you can print or share",
  "Written morning brief every day",
  "Everything in Basic",
];
