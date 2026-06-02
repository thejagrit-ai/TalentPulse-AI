# TalentAI Security Specification

## 1. Data Invariants & Zero-Trust Policies
- **Role Isolation**: Only Authenticated users can read or write in their own namespaces. Recruiters cannot see private candidate profiles unless that candidate has applied to one of their active jobs.
- **Admin Supremacy**: Users cannot self-escalate or self-assign the `admin` role. The `role` parameter on user creation is verified. Admin status lookup depends on a root `/admins` collection or explicit trusted validation.
- **Zero-Unverified-Writes**: All standard user modifications must come from emails that are verified (`request.auth.token.email_verified == true`).
- **State Locking**: Applications completed or final statuses ('rejected', 'offer') cannot be reverted.
- **Immortal Field Guard**: Fields like `createdAt` and `userId` are strictly prohibited from being modified.

## 2. The "Dirty Dozen" Threat Payloads
Here are 12 malicious payloads designed to crack standard Firestore security rules:
1. `Malicious_Self_Admin`: Creating or updating a user document with `role: "admin"` to gain platform privileges.
2. `Spoof_Admin_Email_Unverified`: Overriding database rules using a forged admin email address while `email_verified` is false.
3. `Overwriting_Job_Min_Salary_Unsigned`: Post a job with a negative minimum salary or a multi-million dollar invalid limit.
4. `Candidate_Reads_Private_Profile`: Random validated user fetching someone else's direct candidates profile details.
5. `Candidate_Approves_Job`: Standard candidate editing a job document to change its state from `pending` to `approved`.
6. `Candidate_Saves_Applications_State`: Arbitrary candidate changing their job application status to `offer` bypassing recruiters.
7. `Bypassing_Size_Enforcement`: Sending a 1.5MB junk-character string into the `location` or `title` fields of a Job.
8. `Deleting_Other_Application`: Delete an active candidate's application from the database without credentials.
9. `Malicious_Timestamp`: Using client-side timestamps instead of the required `request.time` server timestamp.
10. `Relational_Orphan`: Creating an Application linked to a non-existent Job.
11. `Ghost_Fields`: Sending un-whitelisted fields (e.g. `payout: true`) onto job posting updates.
12. `Spamming_Unbounded_Messages`: Flooding the messages collection with redundant chat items in order to exhaust Firestore free tier.

## 3. Security Rule Verification Checklist
- [x] All entrypoints start with standard `allow read, write: if false;` catch-all.
- [x] Document path variables size constraints strictly enforced.
- [x] Timestamp validation uses `request.time` exclusively.
- [x] Every collection specified in `firebase-blueprint.json` has matching rule constraints.
