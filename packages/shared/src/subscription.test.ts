// Unit tests for subscription end dates, active-window checks and go-online blockers.
import { describe, expect, it } from "vitest";
import { computeSubscriptionEnd, goOnlineBlockers, isSubscriptionActive } from "./subscription";

const t0 = new Date("2026-10-01T08:00:00Z");

describe("subscription", () => {
  it("computes end dates", () => {
    expect(computeSubscriptionEnd(t0, 1).toISOString()).toBe("2026-10-02T08:00:00.000Z");
    expect(computeSubscriptionEnd(t0, 30).toISOString()).toBe("2026-10-31T08:00:00.000Z");
  });

  it("is active only inside [startsAt, endsAt)", () => {
    const sub = { status: "ACTIVE" as const, startsAt: t0, endsAt: computeSubscriptionEnd(t0, 1) };
    expect(isSubscriptionActive(sub, new Date("2026-10-01T12:00:00Z"))).toBe(true);
    expect(isSubscriptionActive(sub, sub.endsAt)).toBe(false);
    expect(isSubscriptionActive({ ...sub, status: "PENDING_VERIFICATION" }, t0)).toBe(false);
    expect(isSubscriptionActive({ ...sub, startsAt: null }, t0)).toBe(false);
  });

  it("lists every reason a driver cannot go online", () => {
    expect(
      goOnlineBlockers({
        accountStatus: "SUSPENDED",
        approval: "PENDING",
        vehicleVerified: false,
        subscriptionActive: false,
      }),
    ).toEqual(["ACCOUNT_SUSPENDED", "NOT_APPROVED", "VEHICLE_NOT_VERIFIED", "SUBSCRIPTION_INACTIVE"]);
    expect(
      goOnlineBlockers({
        accountStatus: "ACTIVE",
        approval: "APPROVED",
        vehicleVerified: true,
        subscriptionActive: true,
      }),
    ).toEqual([]);
  });
});
