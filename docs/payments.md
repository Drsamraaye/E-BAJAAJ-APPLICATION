# Payments and monetisation

## Rides: no commission

The passenger pays the driver directly (cash or mobile transfer). The platform takes nothing per ride and cannot reliably verify those payments, so `payments` rows are informational: the driver confirms receipt via `confirm_ride_payment()`. Driver "earnings" are the gross fare.

## Revenue: driver subscription

Plans (admin-editable in `subscription_plans`): DAILY 100 ETB, MONTHLY 3,000 ETB.

Manual flow:
1. Driver pays via mobile money outside the app.
2. Driver submits plan + transaction reference (+ optional receipt) -> `submit_subscription_payment()`.
3. Admin compares the reference with the statement and approves or rejects.
4. Approval sets the subscription `ACTIVE`. If one is already active, the new one starts when it ends.
5. Reference numbers are unique (case-insensitive) so one transfer cannot be reused.

A driver can go online only with: approved + verified vehicle + active subscription (`set_driver_status()`). A ride already in progress may finish after expiry.

## Future

Telebirr / CBE Birr / gateway integration is not implemented. Add a `PaymentProvider` interface when chosen; manual verification stays as fallback.
