import { Tabs } from "expo-router";

/** Passenger tabs: Home, My Rides, Profile, Settings. Requesting a ride is one tap from Home. */
export default function PassengerLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: "#ea580c", headerShown: true }}>
      <Tabs.Screen name="home/index" options={{ title: "Home" }} />
      <Tabs.Screen name="rides/index" options={{ title: "My Rides" }} />
      <Tabs.Screen name="profile/index" options={{ title: "Profile" }} />
      <Tabs.Screen name="settings/index" options={{ title: "Settings" }} />
    </Tabs>
  );
}
