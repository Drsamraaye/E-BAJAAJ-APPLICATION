export const USER_ROLES = ["PASSENGER", "DRIVER", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = ["ACTIVE", "SUSPENDED"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const DRIVER_APPROVALS = ["PENDING", "APPROVED", "REJECTED"] as const;
export type DriverApproval = (typeof DRIVER_APPROVALS)[number];

export const DRIVER_STATUSES = ["OFFLINE", "ONLINE", "BUSY", "SUSPENDED"] as const;
export type DriverStatus = (typeof DRIVER_STATUSES)[number];

export const RIDE_STATUSES = [
  "SEARCHING_FOR_DRIVER",
  "DRIVER_ACCEPTED",
  "DRIVER_ARRIVED",
  "TRIP_STARTED",
  "TRIP_COMPLETED",
  "CANCELLED_BY_PASSENGER",
  "CANCELLED_BY_DRIVER",
  "CANCELLED_BY_SYSTEM",
] as const;
export type RideStatus = (typeof RIDE_STATUSES)[number];

export const OFFER_STATUSES = ["PENDING", "ACCEPTED", "REJECTED", "EXPIRED", "CANCELLED"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED", "CANCELLED", "REFUNDED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Ride payments are informational in the MVP: passenger pays the driver directly. */
export const PAYMENT_METHODS = ["CASH", "DIRECT_TRANSFER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const SUBSCRIPTION_STATUSES = [
  "PENDING_VERIFICATION",
  "ACTIVE",
  "EXPIRED",
  "REJECTED",
  "CANCELLED",
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const PLAN_CODES = ["DAILY", "MONTHLY"] as const;
export type PlanCode = (typeof PLAN_CODES)[number];

export type Actor = "PASSENGER" | "DRIVER" | "SYSTEM";
