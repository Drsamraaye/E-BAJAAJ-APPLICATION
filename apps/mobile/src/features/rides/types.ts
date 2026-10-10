// TypeScript shape of a ride row returned by the rides API.
import type { RideStatus } from "@bajaaj/shared";

export interface Ride {
  id: string;
  passenger_id: string;
  driver_id: string | null;
  status: RideStatus;
  pickup_address: string | null;
  dropoff_address: string | null;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_lat: number;
  dropoff_lng: number;
  estimated_distance_m: number;
  fare_quote_santim: number;
  final_fare_santim: number | null;
  created_at: string;
}
