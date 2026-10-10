import { Tabs } from "expo-router";

/** Driver tabs stay few because the driver may use the app while working:
 *  Home, Requests, Active ride, Earnings, Profile. History, Vehicle &
 *  subscription and Settings are real screens reached from Profile
 *  (href: null hides them from the tab bar without removing the route). */
export default function DriverLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: "#ea580c", headerShown: true }}>
      <Tabs.Screen name="home/index" options={{ title: "Home" }} />
      <Tabs.Screen name="requests/index" options={{ title: "Requests" }} />
      <Tabs.Screen name="active-ride/index" options={{ title: "Active ride" }} />
      <Tabs.Screen name="earnings/index" options={{ title: "Earnings" }} />
      <Tabs.Screen name="profile/index" options={{ title: "Profile" }} />
      <Tabs.Screen name="history/index" options={{ title: "History", href: null }} />
      <Tabs.Screen name="vehicle/index" options={{ title: "Vehicle & subscription", href: null }} />
      <Tabs.Screen name="settings/index" options={{ title: "Settings", href: null }} />
    </Tabs>
  );
}
