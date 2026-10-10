import { SANTIM_PER_ETB } from "./money";

export interface PricingConfig {
  baseFareSantim: number;
  perKmSantim: number;
  perMinuteSantim: number;
  minimumFareSantim: number;
  cancellationFeeSantim: number;
}

export interface FareInput {
  distanceMeters: number;
  durationSeconds: number;
}

/**
 * The ONE authoritative fare calculation. Result is rounded UP to a whole ETB
 * so drivers and passengers never deal with santim change.
 * There is no commission: the driver receives the full fare directly.
 */
export function calculateFare(config: PricingConfig, input: FareInput): number {
  if (input.distanceMeters < 0 || input.durationSeconds < 0) {
    throw new RangeError("distance and duration must be non-negative");
  }
  const raw =
    config.baseFareSantim +
    (input.distanceMeters / 1000) * config.perKmSantim +
    (input.durationSeconds / 60) * config.perMinuteSantim;
  const rounded = Math.ceil(raw / SANTIM_PER_ETB) * SANTIM_PER_ETB;
  return Math.max(rounded, config.minimumFareSantim);
}
