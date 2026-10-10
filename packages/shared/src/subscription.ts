import type { AccountStatus, DriverApproval, PlanCode, SubscriptionStatus } from "./enums";

export interface PlanDefinition {
  code: PlanCode;
  priceSantim: number;
  durationDays: number;
}

/** Defaults; the live values come from the `subscription_plans` table (admin-editable). */
export const DEFAULT_PLANS: readonly PlanDefinition[] = [
  { code: "DAILY", priceSantim: 100 * 100, durationDays: 1 },
  { code: "MONTHLY", priceSantim: 3000 * 100, durationDays: 30 },
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function computeSubscriptionEnd(startsAt: Date, durationDays: number): Date {
  return new Date(startsAt.getTime() + durationDays * MS_PER_DAY);
}

export function isSubscriptionActive(
  sub: { status: SubscriptionStatus; startsAt: Date | null; endsAt: Date | null },
  now: Date,
): boolean {
  return (
    sub.status === "ACTIVE" &&
    sub.startsAt !== null &&
    sub.endsAt !== null &&
    sub.startsAt <= now &&
    now < sub.endsAt
  );
}

export interface GoOnlineFacts {
  accountStatus: AccountStatus;
  approval: DriverApproval;
  vehicleVerified: boolean;
  subscriptionActive: boolean;
}

export type GoOnlineBlocker =
  | "ACCOUNT_SUSPENDED"
  | "NOT_APPROVED"
  | "VEHICLE_NOT_VERIFIED"
  | "SUBSCRIPTION_INACTIVE";

/** Returns every reason the driver cannot go ONLINE (empty array = allowed). */
export function goOnlineBlockers(facts: GoOnlineFacts): GoOnlineBlocker[] {
  const blockers: GoOnlineBlocker[] = [];
  if (facts.accountStatus !== "ACTIVE") blockers.push("ACCOUNT_SUSPENDED");
  if (facts.approval !== "APPROVED") blockers.push("NOT_APPROVED");
  if (!facts.vehicleVerified) blockers.push("VEHICLE_NOT_VERIFIED");
  if (!facts.subscriptionActive) blockers.push("SUBSCRIPTION_INACTIVE");
  return blockers;
}
