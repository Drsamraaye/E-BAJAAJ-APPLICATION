// Loads the currently active pricing config from the database and maps it to the shared PricingConfig shape.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PricingConfig } from "@bajaaj/shared";

export async function getCurrentPricing(supabase: SupabaseClient): Promise<PricingConfig> {
  const { data, error } = await supabase
    .from("pricing_configs")
    .select("base_fare_santim, per_km_santim, per_minute_santim, minimum_fare_santim, cancellation_fee_santim")
    .lte("active_from", new Date().toISOString())
    .order("active_from", { ascending: false })
    .limit(1)
    .single();
  if (error) throw error;
  return {
    baseFareSantim: data.base_fare_santim,
    perKmSantim: data.per_km_santim,
    perMinuteSantim: data.per_minute_santim,
    minimumFareSantim: data.minimum_fare_santim,
    cancellationFeeSantim: data.cancellation_fee_santim,
  };
}
