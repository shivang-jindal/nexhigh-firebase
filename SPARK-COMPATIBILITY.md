# Spark plan operating model

Everything in this workspace is built to run on Firebase's **free Spark plan** and free
GitHub tiers. This file records what fits, what does not, and the limits to design against.

## What already runs on Spark (verified)

| Service | Used by | Spark status |
|---|---|---|
| Firebase Hosting (multi-site) | 17 sites in `nexhub-github` + `nexhigh-linux` | Works - sites deployed and serving 200 |
| Firebase Authentication (Google) | all sign-in sites | Works - free, no billing |
| Firestore database | `nexhub-github` (created), 4 other projects | Database exists and serves; **rules deployment via CLI requested billing** for this project - deploy rules from the Firebase console or after enabling Blaze once |
| Realtime Database | `diamondfundamental-asso`, `proxyforblocksi4`, `proxyforblocksi`, `nexworkgpt` | Works where an instance already exists; creating a *new* instance needs Blaze |
| GitHub Actions | all 40+ public repos | Free for public repositories |
| GitHub Pages, Releases, Topics | all repos | Free |

Not used anywhere: Cloud Functions, Cloud Run, Firebase Extensions, BigQuery,
Firebase Storage uploads. Nothing in the code needs them.

## Free-tier limits to design against

**Firestore (Spark):** 1 GiB stored, 50,000 document reads/day, 20,000 writes/day,
20,000 deletes/day, 10 GiB/month egress.
The sites write at most a handful of small documents per sign-in or form submission,
so 20,000 writes/day is thousands of sign-ins - far above realistic use.

**Hosting (Spark):** 10 GB storage across sites, 360 MB/day transfer.
The sites are static and small (a few hundred KB each); the daily transfer allows
thousands of page loads.

**Realtime Database (Spark):** 1 GB stored, 10 GB/month download, 100 simultaneous connections.
Only small per-account records are written.

**Authentication:** unlimited for Google sign-in on Spark.

## Design rules we follow for this

- Static sites only - no server code on Firebase.
- One small document per action: a sign-in record, an inquiry, a feedback entry.
  No polling writes, no per-keystroke writes.
- Every write is length-bounded in code and in the rules.
- No Firebase Storage uploads, no Functions, no Extensions.
- Anything requiring Blaze is documented as a manual console step, never assumed to work.

## Known billing-gated items (manual, in the Firebase console)

1. Deploying Firestore security rules for `nexhub-github` (the CLI refuses without billing).
2. Creating a new Realtime Database instance in `nexhub-github`.
3. Creating additional Firebase/GCP projects beyond the current quota.

Everything else runs free.
