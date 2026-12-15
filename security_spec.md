# THE GRANDHAVEN — Firestore Security Specification

## 1. Core Data Invariants
1. **Master Gate & Zero Trust**: Every Firestore read/write defaults to deny (`match /{document=**} { allow read, write: if false; }`).
2. **No Self-Assigned Roles**: A newly registering user can only create their own `users/{userId}` document with `role == 'guest'` unless they are the verified bootstrapped Super Admin (`asif54yui3o2@gmail.com` with `email_verified == true`).
3. **PII Isolation**: Collections holding PII (`users`, `guests`, `reservations`, `invoices`, `payments`, `restaurantOrders`) restrict `get` and `list` strictly to the owning `userId == request.auth.uid` or verified hotel staff (`super_admin`, `hotel_manager`, `receptionist`, `accountant`). Public availability lookup reads only `availabilityBlocks` which stores zero guest names, emails, or phones.
4. **Immutable Ledger & Audit Trail**: `activityLogs` are append-only by staff and cannot be updated or deleted. Guests cannot forge payment records or invoice paid totals.
5. **Path & Payload Hardening**: Every single-document operation validates `isValidId()` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars) and every `create`/`update` enforces `isValid[Entity]()` type, key allowlisting (`hasAll` + `hasOnly`), and string length limits.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Privilege Escalation on Signup**: Guest creates `/users/{uid}` with `role: "super_admin"`.
2. **Shadow Field Injection**: Guest updates `/users/{uid}` adding `{ isVerifiedStaff: true }`.
3. **Unverified Admin Email Spoof**: Request with `email == 'asif54yui3o2@gmail.com'` and `email_verified == false`.
4. **Cross-Tenant PII Read**: Guest A calls `get` on `/guests/guestB` or `list` on `/reservations` without `where('userId', '==', uid)`.
5. **Client-Side Payment Forgery**: Guest creates `/payments/pay1` marking own invoice as `paid`.
6. **Invoice Total Tampering**: Guest updates `/invoices/inv1` lowering `grandTotal` to `0.01`.
7. **Post-Checkout State Reversal**: Guest updates `/reservations/res1` from `checked_out` back to `pending`.
8. **ID Poisoning**: Client writes `/rooms/${'A'.repeat(500)}` exceeding 128 chars or containing invalid symbols.
9. **1MB String Exhaustion**: Client submits a 200KB `specialRequests` string on `/reservations/res1`.
10. **Audit Log Tampering**: Staff attempts `update` or `delete` on `/activityLogs/log1`.
11. **Coupon Abuse by Guest**: Guest modifies `/coupons/c1` changing `value` to `100` percent.
12. **Blanket Unauthenticated Room Mutation**: Unauthenticated client updates `/rooms/r101` `pricePerNight` to `1`.
