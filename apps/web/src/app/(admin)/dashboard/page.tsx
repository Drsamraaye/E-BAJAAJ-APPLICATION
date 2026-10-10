// Admin home: headline counters (users, drivers, rides, pending reviews).
import { adminFetch } from "@/lib/admin-fetch";
import { StatCard } from "@/components/StatCard";

interface DashboardStats {
  totalPassengers: number;
  totalDrivers: number;
  activeDrivers: number;
  activeRides: number;
  completedRides: number;
  cancelledRides: number;
  todaysRides: number;
  pendingDriverApplications: number;
  pendingSubscriptionPayments: number;
}

export default async function DashboardPage() {
  const stats = await adminFetch<DashboardStats>("/api/admin/dashboard");

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Total passengers" value={stats.totalPassengers} />
        <StatCard label="Total drivers" value={stats.totalDrivers} />
        <StatCard label="Active drivers (online)" value={stats.activeDrivers} />
        <StatCard label="Active rides" value={stats.activeRides} />
        <StatCard label="Completed rides" value={stats.completedRides} />
        <StatCard label="Cancelled rides" value={stats.cancelledRides} />
        <StatCard label="Today's rides" value={stats.todaysRides} />
        <StatCard label="Pending driver applications" value={stats.pendingDriverApplications} />
        <StatCard label="Pending subscription payments" value={stats.pendingSubscriptionPayments} />
      </div>
    </div>
  );
}
