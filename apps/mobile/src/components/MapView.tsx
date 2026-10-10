// The ONLY file that imports the map SDK (react-native-maps). Everything else uses this component,
// so changing map provider later means rewriting this one file.
import { useEffect, useRef } from "react";
import { Platform, StyleSheet } from "react-native";
import RNMapView, { Marker, PROVIDER_GOOGLE, type Region } from "react-native-maps";
import { distanceMeters, type LatLng } from "@/features/location/map-provider";

export interface MapMarker {
  id: string;
  point: LatLng;
  title: string;
  color?: string;
}

interface Props {
  /** Where the map should be centred. Changing it moves the map (unless the user just dragged there). */
  center: LatLng;
  markers?: MapMarker[];
  showUserLocation?: boolean;
  /** Called once the user stops dragging, with the new map centre. */
  onCenterChange?: (center: LatLng) => void;
  zoomDelta?: number;
}

const DEFAULT_ZOOM_DELTA = 0.01;
/** Ignore centre changes smaller than this so we never fight the user's own dragging. */
const MIN_MOVE_METERS = 10;

export function MapView({ center, markers = [], showUserLocation = false, onCenterChange, zoomDelta = DEFAULT_ZOOM_DELTA }: Props) {
  const mapRef = useRef<RNMapView>(null);
  const lastReported = useRef<LatLng>(center);

  useEffect(() => {
    if (distanceMeters(center, lastReported.current) < MIN_MOVE_METERS) return;
    lastReported.current = center;
    mapRef.current?.animateToRegion(
      { latitude: center.lat, longitude: center.lng, latitudeDelta: zoomDelta, longitudeDelta: zoomDelta },
      350,
    );
  }, [center, zoomDelta]);

  function handleRegionChangeComplete(region: Region) {
    const next = { lat: region.latitude, lng: region.longitude };
    lastReported.current = next;
    onCenterChange?.(next);
  }

  return (
    <RNMapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      // Google tiles on Android (needs GOOGLE_MAPS_ANDROID_API_KEY at build time); Apple Maps on iOS.
      provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
      initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: zoomDelta, longitudeDelta: zoomDelta }}
      showsUserLocation={showUserLocation}
      onRegionChangeComplete={handleRegionChangeComplete}
    >
      {markers.map((m) => (
        <Marker key={m.id} coordinate={{ latitude: m.point.lat, longitude: m.point.lng }} title={m.title} pinColor={m.color} />
      ))}
    </RNMapView>
  );
}
