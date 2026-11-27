# Security Specification — Sistem Monitoring Santri TAUD SAQU ANNAHL

## 1. Data Invariants
1. **Zero Self-Assigned Privilege Escalation**: Non-admin users cannot create or update `/users/{userId}` with `role` set to `'admin'`, `'teacher'`, or `'parent'`. Only the bootstrapped verified admin or an existing admin in `/admins/{uid}` may grant or elevate roles.
2. **Email Verification Mandate**: Every read and write operation requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Parent Data Isolation**: Parents (`orang tua`) can only read (`get` / `list`) documents belonging to their own child (`parentEmail == request.auth.token.email` or `parentUid == request.auth.uid`), and cannot read other students' PII, progress, attendance, photos, or payments.
4. **Teacher Scope Isolation**: Teachers (`pengajar`) can only read and create/update academic, assessment, activity, photo, attendance, and report records for students assigned to them (`teacherEmail == request.auth.token.email` or `teacherUid == request.auth.uid`).
5. **Relational Integrity**: Every progress, activity, attendance, payment, and report document must reference an existing `/students/{studentId}` document on creation.
6. **Terminal Payment State Lock**: Once a `payments` document reaches `status == 'Lunas'`, parents cannot modify it; only an Admin may correct or update a settled payment.
7. **Server Timestamp Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation/update, and `createdAt` and `studentId` remain immutable after creation.
8. **Strict Key & Size Bounds**: Every collection enforces exact required/allowed key sets (`hasAll` + `hasOnly`) and explicit string/array size limits to block shadow fields and payload exhaustion.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Escalation**: Non-admin creates `/users/{uid}` with `{ role: 'admin' }` -> `PERMISSION_DENIED`.
2. **Role Tampering on Update**: Teacher updates `/users/{uid}` changing `{ role: 'admin' }` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: User with `email_verified: false` attempts write/read -> `PERMISSION_DENIED`.
4. **Cross-Parent Student Snooping**: Parent A runs `get` or `list` on Parent B's student -> `PERMISSION_DENIED`.
5. **Cross-Teacher Progress Tampering**: Teacher A creates `/quranMemorization/{id}` for Teacher B's student -> `PERMISSION_DENIED`.
6. **Orphaned Record Injection**: Teacher creates `/iqraProgress/{id}` with non-existent `studentId` -> `PERMISSION_DENIED`.
7. **Shadow Ghost Field Injection**: Teacher creates `/activities/{id}` with extra field `{ isApproved: true }` -> `PERMISSION_DENIED`.
8. **Path ID Poisoning**: Client writes to `/students/invalid$id*longer...` -> `PERMISSION_DENIED`.
9. **Parent Modifying Tuition Amount**: Parent updates `/payments/{id}` changing `amount` from `350000` to `1000` -> `PERMISSION_DENIED`.
10. **Terminal Payment Override**: Parent updates `/payments/{id}` when existing `status == 'Lunas'` -> `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Client creates `/attendance/{id}` with a backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Blanket Collection Scrape**: Parent queries `list` on `/students` without matching `parentEmail` / `parentUid` -> `PERMISSION_DENIED`.
