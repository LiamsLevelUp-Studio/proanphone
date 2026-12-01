# Security Specification (Firestore Rules)

## 1. Data Invariants
1. Every `/users/{userId}` document and subcollection document (`/notes/{noteId}`, `/alarms/{alarmId}`, `/contacts/{contactId}`, `/messages/{messageId}`, `/events/{eventId}`, `/photos/{photoId}`) is strictly private to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Unauthenticated users and non-owners cannot `get`, `list`, `create`, `update`, or `delete` any user document or subcollection document.
3. All document IDs (`userId`, `noteId`, `alarmId`, `contactId`, `messageId`, `eventId`, `photoId`) must match `^[a-zA-Z0-9_-]+$` and be `<= 128` characters.
4. `uid` / `ownerId` and `createdAt` fields are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. Every string field has explicit `.size()` bounds; every enum field uses `in [...]`; every list field (`days`) is bounded to `<= 7` items with first-element type checks when non-empty.
6. Every subcollection write verifies the parent `/users/{userId}` document exists (`exists(...)` or `existsAfter(...)` for atomic batch creation).

## 2. Adversarial ("Dirty Dozen") Payloads Blocked
1. **Unauthenticated Profile Read/Write**: `request.auth == null` reading/writing `/users/alice` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Profile Read (PII Leak)**: `bob` reading `/users/alice` (contains `email`) -> `PERMISSION_DENIED`.
3. **Unverified Email Spoofing**: `request.auth.token.email_verified == false` writing `/users/alice` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Creating `/users/alice` with extra field `isAdmin: true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
5. **Owner Spoofing on Create**: `bob` creating `/users/alice/notes/n1` with `ownerId: "alice"` -> `PERMISSION_DENIED`.
6. **Immutable `createdAt` Tampering**: Updating `/users/alice` while modifying `createdAt` -> `PERMISSION_DENIED`.
7. **Client-Forged Timestamp**: Creating `/users/alice/notes/n1` with `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating `/users/alice/notes/invalid..id/..` or 200-char ID -> `PERMISSION_DENIED` (`isValidId`).
9. **Payload Size Exhaustion**: Writing a 5,000-char note `body` (`> 2000`) -> `PERMISSION_DENIED`.
10. **Invalid Enum Value**: Setting `osStyle: "ios-hacked"` on `/users/alice` -> `PERMISSION_DENIED`.
11. **Unbounded Array Injection**: Creating an alarm with 25 items in `days` (`> 7`) -> `PERMISSION_DENIED`.
12. **Blanket Subcollection List Scraping**: `bob` listing `/users/alice/contacts` -> `PERMISSION_DENIED` (`isOwner(userId)` + `resource.data.ownerId == request.auth.uid`).
