import { z } from "zod";
import { PLAN_CODES } from "./enums";

/** Ethiopian mobile numbers in E.164: +2519XXXXXXXX or +2517XXXXXXXX. */
export const phoneSchema = z
  .string()
  .regex(/^\+251[79]\d{8}$/, "Enter a valid Ethiopian mobile number, e.g. +251912345678");

export const otpSchema = z.string().regex(/^\d{6}$/, "OTP must be 6 digits");

export const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type Coordinates = z.infer<typeof coordinatesSchema>;

const nameSchema = z.string().trim().min(2).max(80);

export const passengerRegistrationSchema = z.object({
  fullName: nameSchema,
});

export const driverRegistrationSchema = z.object({
  fullName: nameSchema,
  nationalIdNumber: z.string().trim().min(5).max(30),
  plateNumber: z
    .string()
    .trim()
    .toUpperCase()
    .min(3)
    .max(15)
    .regex(/^[A-Z0-9\- ]+$/, "Plate number may contain letters, digits, spaces and dashes"),
  vehicleModel: z.string().trim().max(60).optional(),
  vehicleColor: z.string().trim().max(30).optional(),
});

export const createRideSchema = z.object({
  pickup: coordinatesSchema,
  pickupAddress: z.string().trim().max(200).optional(),
  dropoff: coordinatesSchema,
  dropoffAddress: z.string().trim().max(200).optional(),
  /** Client-generated key so retries on bad networks never create duplicate rides. */
  idempotencyKey: z.string().uuid(),
});
export type CreateRideInput = z.infer<typeof createRideSchema>;

export const driverLocationSchema = z.object({
  lat: coordinatesSchema.shape.lat,
  lng: coordinatesSchema.shape.lng,
  heading: z.number().min(0).max(360).optional(),
  speedMps: z.number().min(0).max(60).optional(),
});

export const submitSubscriptionPaymentSchema = z.object({
  planCode: z.enum(PLAN_CODES),
  referenceNumber: z.string().trim().min(4).max(60),
  /** Storage object path, uploaded by the driver to their own folder. Optional. */
  receiptPath: z.string().max(300).optional(),
});

export const rejectSubscriptionPaymentSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

export const ratingSchema = z.object({
  stars: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});

/** Body for POST /api/rides/estimate: the passenger previews the fare before confirming. */
export const estimateRideSchema = z.object({
  pickup: coordinatesSchema,
  dropoff: coordinatesSchema,
});
export type EstimateRideInput = z.infer<typeof estimateRideSchema>;
