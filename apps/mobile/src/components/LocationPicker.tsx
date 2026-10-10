// Map with a fixed pin in the middle: the user drags the map under the pin to choose a place
// (pin-drop selection works even where text search coverage is poor). Reports the chosen point and a readable label.
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { MapView } from "./MapView";
import { geocoder, type LatLng } from "@/features/location/map-provider";

const LABEL_DEBOUNCE_MS = 700;

interface Props {
  /** Map centre to start from / move to (for example a search result). */
  center: LatLng;
  onChange: (point: LatLng, label: string | null) => void;
  showUserLocation?: boolean;
}

export function LocationPicker({ center, onChange, showUserLocation }: Props) {
  const [picked, setPicked] = useState<LatLng>(center);
  const [label, setLabel] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);

  // Look up an address for the pin once the user stops moving it (debounced to respect the geocoder's rate limit).
  useEffect(() => {
    let cancelled = false;
    setResolving(true);
    const timer = setTimeout(async () => {
      const found = await geocoder.reverseGeocode(picked);
      if (cancelled) return;
      setLabel(found);
      setResolving(false);
      onChange(picked, found);
    }, LABEL_DEBOUNCE_MS);
    onChange(picked, null);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // onChange is intentionally excluded: parents pass inline functions and we only want to react to movement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  return (
    <View className="flex-1">
      <View className="flex-1">
        <MapView center={center} showUserLocation={showUserLocation} onCenterChange={setPicked} />
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <Text className="text-4xl" style={{ transform: [{ translateY: -18 }] }}>📍</Text>
        </View>
      </View>
      <View className="bg-white px-5 py-3">
        <Text className="text-xs text-gray-400">Selected place</Text>
        <Text className="text-base font-medium text-gray-900" numberOfLines={2}>
          {resolving ? "Finding address..." : (label ?? "Pinned location")}
        </Text>
      </View>
    </View>
  );
}
