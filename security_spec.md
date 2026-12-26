# Security Specification — Mega Factory Idle Tycoon

## 1. Data Invariants
- Every cloud save lives at `/saves/{userId}` and belongs strictly to the verified authenticated user whose `request.auth.uid == userId`.
- `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must match server `request.time`.
- Arrays (`purchasedUpgrades`, `claimedQuests`) are bounded to `size() <= 32` and validated for string elements when non-empty.
- `stations` map is strictly restricted to the 6 workshop keys (`quarry`, `crusher`, `smelter`, `assembly`, `logistics`, `reactor`).
- Collection-wide `list` queries on `/saves` are disabled (`allow list: if false;`) to guarantee zero enumeration.

## 2. Adversarial "Dirty Dozen" Payloads (All Rejected with PERMISSION_DENIED)
1. Unauthenticated read or write to `/saves/{uid}` (`request.auth == null`).
2. Unverified email user writing to `/saves/{uid}` (`email_verified == false`).
3. Cross-user read/write: User A accessing `/saves/userB`.
4. Collection list query on `/saves`.
5. Identity spoofing: `ownerId != request.auth.uid`.
6. Ghost/shadow field injection: adding `{ isAdmin: true }` or `{ role: 'admin' }`.
7. Negative numeric tampering: `{ cash: -500 }` or `{ gems: -10 }`.
8. Oversized ID poisoning: document ID > 128 chars or containing invalid characters.
9. Client timestamp forgery: `updatedAt` not equal to `request.time`.
10. Immutable field overwrite on update: altering `createdAt` or `ownerId`.
11. Unbounded array attack: `purchasedUpgrades` list with > 32 entries or non-string element `[123]`.
12. Unknown station injection inside `stations` map (e.g. `stations.hacked = {}`).
