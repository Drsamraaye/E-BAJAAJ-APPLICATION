// Admin queue of driver subscription payments awaiting manual verification.
import { adminFetch } from "@/lib/admin-fetch";
import { SubscriptionReviewButtons } from "./SubscriptionReviewButtons";

interface PaymentRow {
  id: string;
  amount_santim: number;
  reference_number: string;
  receipt_path: string | null;
  created_at: string;
  drivers: { profiles: { full_name: string; phone: string } };
  driver_subscriptions: { subscription_plans: { name: string } };
}

export default async function SubscriptionsPage() {
  const { payments } = await adminFetch<{ payments: PaymentRow[] }>(
    "/api/admin/subscriptions?status=PENDING_VERIFICATION",
  );

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Subscription payments</h1>
      <p className="mb-6 text-sm text-gray-500">
        Manual review queue. Verify the reference number against your mobile money statement before approving.
      </p>
      <div className="space-y-3">
        {payments.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4">
            <div>
              <div className="font-medium">{p.drivers.profiles.full_name} — {p.drivers.profiles.phone}</div>
              <div className="text-sm text-gray-500">
                {p.driver_subscriptions.subscription_plans.name} · {(p.amount_santim / 100).toFixed(0)} ETB · ref {p.reference_number}
              </div>
            </div>
            <SubscriptionReviewButtons paymentId={p.id} />
          </div>
        ))}
        {payments.length === 0 && <p className="text-sm text-gray-400">No payments awaiting verification.</p>}
      </div>
    </div>
  );
}
