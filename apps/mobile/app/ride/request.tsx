// Passenger ride request in three steps: choose pickup on the map, choose destination (map pin or search),
// then review the server-calculated fare and confirm. No placeholder coordinates: every point comes from
// GPS, a dragged map pin, or a search result.
import { useEffect, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatEtb } from "@bajaaj/shared";
import { distanceMeters, FALLBACK_CENTER, geocoder, type LatLng } from "@/features/location/map-provider";
import { useRequestRide } from "@/features/rides/useRequestRide";
import { useRideEstimate } from "@/features/rides/useRideEstimate";
import { Button } from "@/components/Button";
import { FareSummary } from "@/components/FareSummary";
import { LoadingState } from "@/components/LoadingState";
import { LocationPicker } from "@/components/LocationPicker";

type Step = "pickup" | "dropoff" | "review";
interface Place {
  point: LatLng;
  label: string | null;
}

/** Trips shorter than this are almost certainly a mistake (same place picked twice). */
const MIN_TRIP_METERS = 150;

export default function RequestRideScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>("pickup");
  const [mapCenter, setMapCenter] = useState<LatLng | null>(null);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const [current, setCurrent] = useState<Place | null>(null);
  const [pickup, setPickup] = useState<Place | null>(null);
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ label: string; point: LatLng }[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { requestRide, loading: requesting, error: requestError } = useRequestRide();
  const { estimate, loading: estimating, error: estimateError } = useRideEstimate(
    step === "review" ? (pickup?.point ?? null) : null,
    step === "review" ? (dropoff?.point ?? null) : null,
  );

  // Start the map at the passenger's GPS position; fall back to a default city centre if unavailable.
  useEffect(() => {
    let active = true;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        if (active) {
          setGpsNote("Location permission is off. Move the map to your pickup point.");
          setMapCenter(FALLBACK_CENTER);
        }
        return;
      }
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (active) setMapCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      } catch {
        if (active) {
          setGpsNote("Could not read your location. Move the map to your pickup point.");
          setMapCenter(FALLBACK_CENTER);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleSearch() {
    setSearching(true);
    setSearchNote(null);
    const found = await geocoder.searchAddress(query, mapCenter ?? undefined);
    setResults(found);
    if (found.length === 0) setSearchNote("No places found. Try another name or drop the pin on the map.");
    setSearching(false);
  }

  function pickResult(r: { label: string; point: LatLng }) {
    setMapCenter({ ...r.point });
    setResults([]);
    setQuery("");
  }

  function confirmPickup() {
    if (!current) return;
    setPickup(current);
    setError(null);
    setMapCenter({ ...current.point });
    setStep("dropoff");
  }

  function confirmDropoff() {
    if (!current || !pickup) return;
    if (distanceMeters(pickup.point, current.point) < MIN_TRIP_METERS) {
      setError("Your destination is too close to your pickup. Move the pin to where you want to go.");
      return;
    }
    setDropoff(current);
    setError(null);
    setStep("review");
  }

  async function confirmRide() {
    if (!pickup || !dropoff) return;
    const ride = await requestRide(
      pickup.point,
      dropoff.point,
      pickup.label ?? "Pickup point",
      dropoff.label ?? "Destination",
    );
    if (ride) router.replace({ pathname: "/ride/searching", params: { rideId: ride.id } });
  }

  if (!mapCenter) return <LoadingState label="Finding your location..." />;

  if (step === "review" && pickup && dropoff) {
    return (
      <View className="flex-1 justify-center bg-white p-6">
        <Text className="mb-1 text-xs text-gray-400">From</Text>
        <Text className="mb-4 text-base text-gray-900">{pickup.label ?? "Pickup point"}</Text>
        <Text className="mb-1 text-xs text-gray-400">To</Text>
        <Text className="mb-6 text-base text-gray-900">{dropoff.label ?? "Destination"}</Text>

        {estimating && <LoadingState label="Calculating your fare..." />}
        {estimate && (
          <>
            <FareSummary fareSantim={estimate.fareSantim} distanceM={estimate.distanceMeters} />
            {estimate.routeSource === "estimate" && (
              <Text className="mt-2 text-xs text-yellow-700">
                Route data is unavailable right now, so this distance is approximate.
              </Text>
            )}
            <Text className="mb-6 mt-2 text-xs text-gray-400">
              You pay the driver directly. Final fare is confirmed when you request ({formatEtb(estimate.fareSantim)} estimated).
            </Text>
          </>
        )}
        {(estimateError || requestError) && <Text className="mb-4 text-sm text-red-600">{estimateError ?? requestError}</Text>}
        <Button label="Request Bajaaj" onPress={confirmRide} loading={requesting} disabled={!estimate} />
        <Button className="mt-3" label="Change destination" variant="outline" onPress={() => setStep("dropoff")} />
      </View>
    );
  }

  const isPickup = step === "pickup";
  return (
    <View className="flex-1 bg-white">
      <View className="bg-white px-5 pb-3" style={{ paddingTop: insets.top + 8 }}>
        <Text className="mb-2 text-lg font-semibold text-gray-900">
          {isPickup ? "Where should we pick you up?" : "Where are you going?"}
        </Text>
        {gpsNote && <Text className="mb-2 text-xs text-yellow-700">{gpsNote}</Text>}
        <View className="flex-row gap-2">
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search a place (optional)"
            returnKeyType="search"
            onSubmitEditing={handleSearch}
            className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-base"
          />
          <Button label="Search" variant="secondary" onPress={handleSearch} loading={searching} />
        </View>
        {results.map((r) => (
          <Text key={`${r.point.lat},${r.point.lng}`} onPress={() => pickResult(r)} className="border-b border-gray-100 py-2.5 text-sm text-gray-700">
            {r.label}
          </Text>
        ))}
        {searchNote && <Text className="mt-2 text-xs text-gray-500">{searchNote}</Text>}
      </View>

      <LocationPicker
        center={mapCenter}
        showUserLocation
        onChange={(point, label) => setCurrent({ point, label })}
      />

      <View className="bg-white px-5 pb-6 pt-2" style={{ paddingBottom: insets.bottom + 16 }}>
        {error && <Text className="mb-2 text-sm text-red-600">{error}</Text>}
        <Button label={isPickup ? "Confirm pickup" : "Confirm destination"} onPress={isPickup ? confirmPickup : confirmDropoff} />
      </View>
    </View>
  );
}
