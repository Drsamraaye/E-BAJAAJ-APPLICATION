// Unit tests for Zod schemas: phone numbers, coordinate ranges, plate normalisation.
import { describe, expect, it } from "vitest";
import { createRideSchema, driverRegistrationSchema, phoneSchema } from "./schemas";

describe("schemas", () => {
  it("validates Ethiopian phone numbers", () => {
    expect(phoneSchema.safeParse("+251912345678").success).toBe(true);
    expect(phoneSchema.safeParse("+251712345678").success).toBe(true);
    expect(phoneSchema.safeParse("0912345678").success).toBe(false);
    expect(phoneSchema.safeParse("+25191234567").success).toBe(false);
  });

  it("rejects out-of-range coordinates", () => {
    const bad = createRideSchema.safeParse({
      pickup: { lat: 91, lng: 0 },
      dropoff: { lat: 0, lng: 0 },
      idempotencyKey: crypto.randomUUID(),
    });
    expect(bad.success).toBe(false);
  });

  it("normalises plate numbers", () => {
    const r = driverRegistrationSchema.parse({
      fullName: "Abdi Hassan",
      nationalIdNumber: "123456789",
      plateNumber: " so 12345 ",
    });
    expect(r.plateNumber).toBe("SO 12345");
  });
});
