# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Identity Integrity**: Every `utilityRecords/{recordId}` and `facultySettings/{userId}` document must belong strictly to an authenticated, email-verified user (`request.auth.uid == data.ownerId` and `request.auth.token.email_verified == true`).
2. **Path & ID Hardening**: All document IDs (`recordId`, `userId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters. For `facultySettings/{userId}`, `userId` must strictly equal `request.auth.uid`.
3. **Immutable Ownership & Creation Time**: `ownerId` and `createdAt` cannot be altered after creation.
4. **Temporal Integrity**: `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
5. **Bounded Numeric & String Payloads**: All consumption units and costs must be non-negative numbers within realistic bounds; all strings (`monthLabel`, `note`, `sourceRef`, `facultyName`) have strict `size()` limits; `seededFiscalYears` is bounded to `size() <= 10` with type-checked elements.
6. **No Ghost Fields**: Both `create` and `update` enforce exact allowlisted keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
7. **Secure List Queries**: `allow list` on `utilityRecords` requires `resource.data.ownerId == request.auth.uid` so unowned records can never be scraped.

## 2. The "Dirty Dozen" Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating a `utilityRecords` doc without `request.auth`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempting to create/update `utilityRecords`.
3. **Owner Spoofing on Create**: Setting `ownerId` to `"other_user_uid"` instead of `request.auth.uid`.
4. **Ghost / Shadow Field Injection**: Including `"isAdmin": true` or `"approved": true` alongside valid fields on create.
5. **Client-Forged Timestamp**: Setting `createdAt` or `updatedAt` to a past/future timestamp instead of `request.time`.
6. **Negative Consumption Poisoning**: Submitting `mongkutUnits: -500` or `waterCost: -1`.
7. **ID Poisoning**: Writing to `/utilityRecords/../../admin` or an ID exceeding 128 characters or containing spaces/slashes.
8. **Cross-Tenant Read/List**: User B attempting `get` or unfiltered `list` on User A's `utilityRecords`.
9. **Owner Mutation on Update**: User A attempting to change `ownerId` or `createdAt` during an update.
10. **String Overflow (Denial of Wallet)**: Submitting a 5,000-character string in `note` or `monthLabel`.
11. **Unbounded Array Injection**: Submitting 25 elements in `facultySettings.seededFiscalYears` (exceeding max 10) or injecting a string instead of an integer.
12. **Cross-User Settings Hijack**: User A attempting to write to `/facultySettings/{userB_uid}`.
