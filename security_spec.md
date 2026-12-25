# Fitness Alert Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation**: Every record lives under `/users/{userId}/...`. A user may only read, list, create, update, or delete records where `request.auth.uid == userId` AND `request.auth.token.email_verified == true`.
2. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot change after creation. `createdAt` and `updatedAt` must equal `request.time`.
3. **Strict Schema Enforcement**: Documents cannot carry arbitrary extra fields ("shadow fields"), must satisfy exact enum values, numeric bounds, regex patterns (`^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, `^[0-2][0-9]:[0-5][0-9]$`, `^[a-zA-Z0-9_\\-]+$`), and string/array size limits.
4. **Bounded Arrays**: `workoutReminderDays` (max 7), `exercisesCompleted` (max 20), and `completedIds` (max 25) are strictly size-capped and first-element type-checked.
5. **Terminal Alert Status Lock**: Once an `AlertEvent` reaches `completed` or `dismissed`, further status updates are rejected.
6. **Secure List Queries**: Every `allow list` verifies `resource.data.ownerId == request.auth.uid` directly in the rule.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-User Read**: User B tries to `get` `/users/userA/workouts/w1` -> DENIED (`uid != userId`).
2. **Unverified Email Write**: User A with `email_verified: false` creates a workout -> DENIED.
3. **Owner Spoofing**: User A writes `ownerId: "userB"` under `/users/userA/workouts/w1` -> DENIED.
4. **Shadow Field Injection**: User A creates a `HydrationLog` with extra field `isAdmin: true` -> DENIED (`hasOnly`).
5. **ID Poisoning**: User A creates `/users/userA/workouts/` with a 200-char ID or `$invalid!id` -> DENIED (`isValidId`).
6. **Client Timestamp Forgery**: User A creates a workout with `createdAt` backdated to 2020 -> DENIED (`== request.time`).
7. **Calorie Overflow Poisoning**: User A logs `caloriesBurned: 999999` -> DENIED (range `1..5000`).
8. **Huge Notes DoW**: User A sets `notes` to a 5,000-character string -> DENIED (`size() <= 300`).
9. **Unbounded Array Attack**: User A passes 100 strings in `exercisesCompleted` -> DENIED (`size() <= 20`).
10. **Bad Category Enum**: User A logs workout with `category: "hacking"` -> DENIED.
11. **Terminal State Reopen**: User A changes `AlertEvent.status` from `'completed'` back to `'active'` -> DENIED.
12. **Blanket List Scraping**: User B queries `/users/userA/hydration` -> DENIED (`uid == userId && resource.data.ownerId == request.auth.uid`).
