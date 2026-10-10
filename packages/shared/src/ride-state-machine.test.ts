// Unit tests for the ride state machine: legal transitions, wrong actors, terminal states, no skipping.
import { describe, expect, it } from "vitest";
import { RIDE_STATUSES } from "./enums";
import {
  assertTransition,
  canTransition,
  InvalidRideTransitionError,
  isTerminalRideStatus,
} from "./ride-state-machine";

describe("ride state machine", () => {
  it("allows the happy path with the right actors", () => {
    expect(canTransition("SEARCHING_FOR_DRIVER", "DRIVER_ACCEPTED", "DRIVER")).toBe(true);
    expect(canTransition("DRIVER_ACCEPTED", "DRIVER_ARRIVED", "DRIVER")).toBe(true);
    expect(canTransition("DRIVER_ARRIVED", "TRIP_STARTED", "DRIVER")).toBe(true);
    expect(canTransition("TRIP_STARTED", "TRIP_COMPLETED", "DRIVER")).toBe(true);
  });

  it("rejects the wrong actor", () => {
    expect(canTransition("DRIVER_ARRIVED", "TRIP_STARTED", "PASSENGER")).toBe(false);
    expect(canTransition("TRIP_STARTED", "TRIP_COMPLETED", "PASSENGER")).toBe(false);
    expect(canTransition("DRIVER_ACCEPTED", "CANCELLED_BY_DRIVER", "PASSENGER")).toBe(false);
  });

  it("never leaves a terminal state", () => {
    for (const from of RIDE_STATUSES.filter(isTerminalRideStatus)) {
      for (const to of RIDE_STATUSES) {
        for (const actor of ["PASSENGER", "DRIVER", "SYSTEM"] as const) {
          expect(canTransition(from, to, actor)).toBe(false);
        }
      }
    }
  });

  it("cannot cancel a trip that is already in progress", () => {
    expect(canTransition("TRIP_STARTED", "CANCELLED_BY_PASSENGER", "PASSENGER")).toBe(false);
    expect(canTransition("TRIP_STARTED", "CANCELLED_BY_DRIVER", "DRIVER")).toBe(false);
  });

  it("cannot skip states", () => {
    expect(canTransition("SEARCHING_FOR_DRIVER", "TRIP_STARTED", "DRIVER")).toBe(false);
    expect(canTransition("DRIVER_ACCEPTED", "TRIP_COMPLETED", "DRIVER")).toBe(false);
  });

  it("assertTransition throws a typed error", () => {
    expect(() => assertTransition("TRIP_COMPLETED", "SEARCHING_FOR_DRIVER", "SYSTEM")).toThrow(
      InvalidRideTransitionError,
    );
  });
});
