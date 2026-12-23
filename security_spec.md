# Security Specification — SSU Canteen

## 1. Data Invariants
1. **Identity Isolation (`users/{userId}`):** Only the owning verified user (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may read a user profile. Users cannot self-assign `role: 'admin'` during creation or update.
2. **Menu Integrity (`menuItems/{itemId}`):** Anyone may browse `menuItems`, but only verified admins can create, update, or delete dishes. Prices must stay within `1..5000`.
3. **Order Ownership & Token Sequence (`orders/{orderId}`):** Every order must belong to `request.auth.uid`, begin with `status: 'Placed'` and `paymentStatus: 'Unpaid'`, contain `1..15` bounded line items, and use a `SSU-XXX` token matching `/^[A-Z]{3}-[0-9]{3,5}$/`. Students can only list their own orders and cancel their own order while `status == 'Placed'`.
4. **Counter Integrity (`counters/dailyToken`):** Verified users may only increment `lastNumber` by exactly `+1` on the same `dateKey`, or reset to `101` when the `dateKey` advances.
5. **Inquiry Privacy (`inquiries/{inquiryId}`):** Anyone (including guests) may submit a validated inquiry starting at `status: 'New'`, but only verified admins may read, list, resolve, or delete inquiries.
6. **Temporal Integrity:** All `createdAt` and `updatedAt` fields must equal `request.time` on creation/update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Student tries creating `users/{uid}` with `role: "admin"` -> **DENIED**.
2. Student tries updating `users/{uid}` with shadow field `isVerified: true` -> **DENIED**.
3. Student A tries `get` or `list` on Student B's `orders` -> **DENIED**.
4. Spoofed token with `email: "erenyenger11@gmail.com"` and `email_verified: false` attempts admin write -> **DENIED**.
5. Student tries creating an order with `paymentStatus: "Paid"` or `status: "Completed"` -> **DENIED**.
6. Student tries updating an already `Completed` order back to `Placed` -> **DENIED**.
7. Attacker tries creating a `menuItems` document with a 2KB document ID -> **DENIED** (`isValidId`).
8. Student tries modifying `menuItems/{id}.priceInr` to `1` -> **DENIED** (`isAdmin` required).
9. Student tries creating an order with `items` array of length `20` (> 15 cap) -> **DENIED**.
10. Unauthenticated user tries `list` on `inquiries` to scrape emails -> **DENIED**.
11. Guest tries creating an inquiry with `status: "Resolved"` or `message` > 1000 chars -> **DENIED**.
12. Student tries setting `counters/dailyToken.lastNumber` backwards (e.g., from `120` to `101`) on same `dateKey` -> **DENIED**.
