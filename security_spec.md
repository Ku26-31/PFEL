# KaggLearn Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` holds `email` and authoritative `role`. Only `isOwner(userId)` or `isAdmin()` may read `/users/{userId}`. Public actor directories use `/publicProfiles/{userId}` which strictly excludes `email`.
2. **No Self-Escalation**: On `/users/{userId}` creation, a non-admin user can ONLY register with `role == 'student'`. On update, non-admins can never modify `role`, `uid`, `email`, or `createdAt`.
3. **Master Gate Relational Sync**: Every subcollection write under `/courses/{courseId}/lessons/{lessonId}`, `/posts/{postId}`, `/replies/{replyId}`, and `/votes/{voteId}` verifies the parent `/courses/{courseId}` document exists.
4. **Authoritative Role Lookup**: `isAdmin()` checks verified bootstrapped email (`reguig763@gmail.com` with `email_verified == true`) OR `/users/$(request.auth.uid).data.role == 'admin'`. `isTeacherOrAdmin()` checks `isAdmin()` OR `/users/$(request.auth.uid).data.role == 'teacher'`.
5. **Strict Timestamps & Schema**: Every `create` enforces `createdAt == request.time` (and `updatedAt == request.time`), strict `hasAll`/`hasOnly` keys, string `.size()` ceilings matching `firebase-blueprint.json`, bounded list sizes, and `isValidId()` regex validation on document IDs.
6. **Secure List Queries**: Every `allow list` validates `resource.data` directly (never blanket `allow list: if isSignedIn()`).

## 2. The Dirty Dozen Adversarial Payloads
1. **Self-Assigned Admin on Signup**: Student writes `/users/stu1` with `{ role: "admin", ... }` -> **DENIED**.
2. **Role Escalation via Profile Update**: Student updates `/users/stu1` with `{ role: "teacher", bio: "hi", updatedAt: now }` -> **DENIED**.
3. **PII Snooping**: Student `stu1` calls `get` on `/users/stu2` -> **DENIED**.
4. **Unverified Admin Email Spoof**: Unverified token with `email: "reguig763@gmail.com"`, `email_verified: false` attempts admin action -> **DENIED**.
5. **Shadow Ghost Field Injection**: Teacher creates course with extra field `{ isFeaturedGold: true }` -> **DENIED**.
6. **Student Creating Course**: Student attempts `create` on `/courses/hacked-course` -> **DENIED**.
7. **Orphaned Lesson Write**: Teacher creates lesson under non-existent `/courses/ghost-course/lessons/l1` -> **DENIED**.
8. **ID Poisoning**: Creating `/courses/bad$id!with*1500chars...` -> **DENIED**.
9. **Spoofed Forum Author**: Student `stu1` creates post with `authorId: "teacher1"` -> **DENIED**.
10. **Student Pinning or Self-Verifying Answer**: Student creates post with `pinned: true` or updates reply with `isVerifiedAnswer: true` -> **DENIED**.
11. **Presence Log Forgery**: Student `stu1` writes `/presence_logs/log1` with `userId: "stu2"` or `minutes: 99999` -> **DENIED**.
12. **Client Timestamp Backdating**: Creating enrollment or post with client-forged `createdAt` != `request.time` -> **DENIED**.
