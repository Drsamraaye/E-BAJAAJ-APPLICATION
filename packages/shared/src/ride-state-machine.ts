import type { Actor, RideStatus } from "./enums";

/**
 * Single source of truth for ride lifecycle rules.
 * The database function `transition_ride` enforces the same table;
 * NOTE: this table is NOT automatically compared with the SQL; when you change one, change the other
 * (supabase/tests/001_ride_lifecycle.sql exercises the SQL side's main paths).
 */
export const RIDE_TRANSITIONS: Readonly<
  Record<RideStatus, Partial<Record<RideStatus, readonly Actor[]>>>
> = {
  SEARCHING_FOR_DRIVER: {
    DRIVER_ACCEPTED: ["DRIVER"],
    CANCELLED_BY_PASSENGER: ["PASSENGER"],
    CANCELLED_BY_SYSTEM: ["SYSTEM"],
  },
  DRIVER_ACCEPTED: {
    DRIVER_ARRIVED: ["DRIVER"],
    CANCELLED_BY_PASSENGER: ["PASSENGER"],
    CANCELLED_BY_DRIVER: ["DRIVER"],
    CANCELLED_BY_SYSTEM: ["SYSTEM"],
  },
  DRIVER_ARRIVED: {
    TRIP_STARTED: ["DRIVER"],
    CANCELLED_BY_PASSENGER: ["PASSENGER"],
    CANCELLED_BY_DRIVER: ["DRIVER"],
    CANCELLED_BY_SYSTEM: ["SYSTEM"],
  },
  TRIP_STARTED: {
    TRIP_COMPLETED: ["DRIVER"],
  },
  TRIP_COMPLETED: {},
  CANCELLED_BY_PASSENGER: {},
  CANCELLED_BY_DRIVER: {},
  CANCELLED_BY_SYSTEM: {},
};

export const TERMINAL_RIDE_STATUSES: readonly RideStatus[] = [
  "TRIP_COMPLETED",
  "CANCELLED_BY_PASSENGER",
  "CANCELLED_BY_DRIVER",
  "CANCELLED_BY_SYSTEM",
];

export function isTerminalRideStatus(status: RideStatus): boolean {
  return TERMINAL_RIDE_STATUSES.includes(status);
}

export function canTransition(from: RideStatus, to: RideStatus, actor: Actor): boolean {
  return RIDE_TRANSITIONS[from][to]?.includes(actor) ?? false;
}

export class InvalidRideTransitionError extends Error {
  constructor(
    public readonly from: RideStatus,
    public readonly to: RideStatus,
    public readonly actor: Actor,
  ) {
    super(`Invalid ride transition ${from} -> ${to} by ${actor}`);
    this.name = "InvalidRideTransitionError";
  }
}

export function assertTransition(from: RideStatus, to: RideStatus, actor: Actor): void {
  if (!canTransition(from, to, actor)) throw new InvalidRideTransitionError(from, to, actor);
}
