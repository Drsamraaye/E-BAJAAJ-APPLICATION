import { NextResponse } from "next/server";
import { getAuthedUser, requireRole } from "@/server/auth";
import { supabaseAdmin } from "@/server/supabase-admin";
import { errorResponse } from "@/server/api-response";

/** GET /api/admin/dashboard — the headline counters for the admin home page. */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const admin = supabaseAdmin();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      passengers, drivers, activeDrivers, activeRides, completedRides,
      cancelledRides, todaysRides, pendingDrivers, pendingSubscriptions,
    ] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "PASSENGER"),
      admin.from("drivers").select("id", { count: "exact", head: true }),
      admin.from("drivers").select("id", { count: "exact", head: true }).eq("driver_status", "ONLINE"),
      admin.from("rides").select("id", { count: "exact", head: true })
        .in("status", ["SEARCHING_FOR_DRIVER", "DRIVER_ACCEPTED", "DRIVER_ARRIVED", "TRIP_STARTED"]),
      admin.from("rides").select("id", { count: "exact", head: true }).eq("status", "TRIP_COMPLETED"),
      admin.from("rides").select("id", { count: "exact", head: true })
        .in("status", ["CANCELLED_BY_PASSENGER", "CANCELLED_BY_DRIVER", "CANCELLED_BY_SYSTEM"]),
      admin.from("rides").select("id", { count: "exact", head: true }).gte("created_at", todayStart.toISOString()),
      admin.from("drivers").select("id", { count: "exact", head: true }).eq("approval_status", "PENDING"),
      admin.from("driver_subscriptions").select("id", { count: "exact", head: true }).eq("status", "PENDING_VERIFICATION"),
    ]);

    return NextResponse.json({
      totalPassengers: passengers.count ?? 0,
      totalDrivers: drivers.count ?? 0,
      activeDrivers: activeDrivers.count ?? 0,
      activeRides: activeRides.count ?? 0,
      completedRides: completedRides.count ?? 0,
      cancelledRides: cancelledRides.count ?? 0,
      todaysRides: todaysRides.count ?? 0,
      pendingDriverApplications: pendingDrivers.count ?? 0,
      pendingSubscriptionPayments: pendingSubscriptions.count ?? 0,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
