// Admin page listing all drivers with approval status, vehicle plate and approve/reject actions.
import { adminFetch } from "@/lib/admin-fetch";
import { DriverApprovalButtons } from "./DriverApprovalButtons";

interface DriverRow {
  id: string;
  approval_status: "PENDING" | "APPROVED" | "REJECTED";
  national_id_number: string;
  profiles: { full_name: string; phone: string; status: string };
  vehicles: { plate_number: string; model: string | null; color: string | null; verified_at: string | null }[];
}

export default async function DriversPage() {
  const { drivers } = await adminFetch<{ drivers: DriverRow[] }>("/api/admin/drivers");

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Drivers</h1>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">National ID</th>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {drivers.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3">{d.profiles.full_name}</td>
                <td className="px-4 py-3">{d.profiles.phone}</td>
                <td className="px-4 py-3">{d.national_id_number}</td>
                <td className="px-4 py-3">{d.vehicles[0]?.plate_number ?? "—"}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      "rounded-full px-2 py-1 text-xs font-medium " +
                      (d.approval_status === "APPROVED"
                        ? "bg-green-100 text-green-700"
                        : d.approval_status === "REJECTED"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700")
                    }
                  >
                    {d.approval_status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {d.approval_status === "PENDING" && <DriverApprovalButtons driverId={d.id} />}
                </td>
              </tr>
            ))}
            {drivers.length === 0 && (
              <tr><td className="px-4 py-6 text-center text-gray-400" colSpan={6}>No drivers yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
