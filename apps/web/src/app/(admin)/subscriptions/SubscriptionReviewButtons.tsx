"use client";
// Client component: Approve/Reject buttons for one pending subscription payment.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

export function SubscriptionReviewButtons({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act(action: "approve" | "reject") {
    setBusy(true);
    const supabase = supabaseBrowser();
    const { data: { session } } = await supabase.auth.getSession();
    const body = action === "reject" ? JSON.stringify({ reason: "Reference number could not be verified" }) : undefined;
    await fetch(`/api/admin/subscriptions/${paymentId}/${action}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session?.access_token ?? ""}`, "Content-Type": "application/json" },
      body,
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      <button disabled={busy} onClick={() => act("approve")}
        className="rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50">
        Approve
      </button>
      <button disabled={busy} onClick={() => act("reject")}
        className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50">
        Reject
      </button>
    </div>
  );
}
