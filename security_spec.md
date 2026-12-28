# Security Specification — AIRE Ancient Baths New York · Tribeca

## Data Invariants
1. **Default Deny**: All unmatched paths deny read and write (`allow read, write: if false`).
2. **PII Isolation**: `users/{userId}`, `appointments/{appointmentId}`, `vouchers/{voucherId}`, and `enquiries/{enquiryId}` contain customer PII (`email`, `phone`, `customerName`) and are readable ONLY by the owning authenticated user (`resource.data.userId == request.auth.uid`) or a verified administrator (`isAdmin()`).
3. **Atomic Double-Booking Prevention**: Every `appointments/{appointmentId}` creation MUST atomically create a matching deterministic `booking_slots/{slotId}` lock document (`existsAfter`) and vice versa. `booking_slots` stores zero PII so the booking UI can check live slot availability safely.
4. **Immutable Ownership & Timestamps**: `userId` and `createdAt` cannot be modified after creation. All server timestamps strictly require `request.time`.
5. **Verified Admin Boundary**: Admin privileges require `request.auth.token.email_verified == true` and either the bootstrapped owner email (`mrp845112@gmail.com`) or an explicit document in `/admins/{uid}`. Users can never self-assign admin status.
6. **Terminal State Locking**: Completed or cancelled appointments cannot be modified by customers.

## The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoofing**: Creating `/appointments/apt_1` with `userId: "victim_uid"` while signed in as `attacker_uid`.
2. **Privilege Escalation**: Creating `/admins/{attackerUid}` as a non-admin user.
3. **Unverified Admin Email Spoof**: Accessing `/enquiries` with `email == "mrp845112@gmail.com"` when `email_verified == false`.
4. **PII Blanket Read**: Calling `get(/appointments/other_user_apt)` as a different signed-in customer.
5. **Unscoped List Query**: Calling `list(/appointments)` without a `where('userId', '==', uid)` filter as a non-admin.
6. **Shadow Field Injection**: Updating `/users/{uid}` with an extra ghost key `{ "isAdmin": true }`.
7. **Orphaned Appointment (Bypass Slot Lock)**: Creating `/appointments/apt_2` without atomically creating `/booking_slots/{slotId}`.
8. **Slot Hijacking**: Deleting another user's `/booking_slots/{slotId}` document.
9. **Terminal State Tampering**: Customer updating an appointment whose existing status is `cancelled` back to `confirmed`.
10. **Value Poisoning**: Updating `appointments/{id}` setting `date` to a 500-character non-date string.
11. **ID Poisoning**: Creating a document with a 200-character or special-character document ID containing spaces/dots.
12. **Client Timestamp Forgery**: Creating `/appointments/apt_3` with a backdated `createdAt` not equal to `request.time`.
