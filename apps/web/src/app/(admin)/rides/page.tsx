// Admin page monitoring recent rides: passenger, route, fare, payment state and ride status.
import { adminFetch } from "@/lib/admin-fetch";

interface RideRow {
  id: string;
  status: string;
  pickup_address: string | null;
  dropoff_address: string | null;
  fare_quote_santim: number;
  created_at: string;
  passenger: { full_name: string; phone: string } | null;
  payments: { status: string; method: string }[];
}

const STATUS_COLOR: Record<string, string> = {
  SEARCHING_FOR_DRIVER: "bg-yellow-100 text-yellow-700",
  DRIVER_ACCEPTED: "bg-blue-100 text-blue-700",
  DRIVER_ARRIVED: "bg-blue-100 text-blue-700",
  TRIP_STARTED: "bg-indigo-100 text-indigo-700",
  TRIP_COMPLETED: "bg-green-100 text-green-700",
  CANCELLED_BY_PASSENGER: "bg-red-100 text-red-700",
  CANCELLED_BY_DRIVER: "bg-red-100 text-red-700",
  CANCELLED_BY_SYSTEM: "bg-red-100 text-red-700",
};

export default async function RidesPage() {
  const { rides } = await adminFetch<{ rides: RideRow[] }>("/api/admin/rides?limit=100");

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Rides</h1>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Passenger</th>
              <th className="px-4 py-3">Route</th>
              <th className="px-4 py-3">Fare</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">When</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rides.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">{r.passenger?.full_name ?? "—"}</td>
                <td className="px-4 py-3 text-xs text-gray-600">
                  {r.pickup_address ?? "pickup"} → {r.dropoff_address ?? "dropoff"}
                </td>
                <td className="px-4 py-3">{(r.fare_quote_santim / 100).toFixed(0)} ETB</td>
                <td className="px-4 py-3">{r.payments[0]?.status ?? "—"}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${STATUS_COLOR[r.status] ?? "bg-gray-100 text-gray-700"}`}>
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">{new Date(r.created_at).toLocaleString()}</td>
              </tr>
            ))}
            {rides.length === 0 && (
              <tr><td className="px-4 py-6 text-center text-gray-400" colSpan={6}>No rides yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
