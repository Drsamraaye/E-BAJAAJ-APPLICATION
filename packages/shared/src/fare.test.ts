import { describe, expect, it } from "vitest";
import { calculateFare, type PricingConfig } from "./fare";
import { etbToSantim } from "./money";

const config: PricingConfig = {
  baseFareSantim: etbToSantim(20),
  perKmSantim: etbToSantim(10),
  perMinuteSantim: 0,
  minimumFareSantim: etbToSantim(30),
  cancellationFeeSantim: etbToSantim(10),
};

describe("calculateFare", () => {
  it("applies the minimum fare on very short trips", () => {
    expect(calculateFare(config, { distanceMeters: 200, durationSeconds: 60 })).toBe(3000);
  });

  it("adds base + distance and rounds up to a whole ETB", () => {
    // 20 + 3.3km * 10 = 53 -> 53 ETB
    expect(calculateFare(config, { distanceMeters: 3300, durationSeconds: 0 })).toBe(5300);
    // 20 + 3.31km * 10 = 53.1 -> 54 ETB
    expect(calculateFare(config, { distanceMeters: 3310, durationSeconds: 0 })).toBe(5400);
  });

  it("includes the time rate when configured", () => {
    const withTime = { ...config, perMinuteSantim: etbToSantim(1) };
    // 20 + 0 + 10 min * 1 = 30
    expect(calculateFare(withTime, { distanceMeters: 0, durationSeconds: 600 })).toBe(3000);
  });

  it("rejects negative input", () => {
    expect(() => calculateFare(config, { distanceMeters: -1, durationSeconds: 0 })).toThrow(RangeError);
  });
});
