# nexhigh-firebase

Deployment bundle for the 16 NexHigh sign-in sites and the Firestore / Realtime Database rules that back them.

Each site is a self-contained static page (HTML, CSS, ES modules) that signs in with Google through Firebase Authentication. Sign-in records and the inquiry form write to the shared Firestore database in the `nexhub-github` project, namespaced per product.

## Layout

```
<Site folder>/      one Firebase Hosting site: index.html, styles.css, app.js, nex-data.js, firebase.json, .firebaserc
rules/              firestore.rules, database.rules.json, firebase.json and .firebaserc for nexhub-github
```

Every site folder has its own hosting target in `firebase.json`, mapped to a site ID in `.firebaserc`, so a deploy from a folder can only touch that one site.

## Sites

| Site folder | Hosting site | Firebase project | Project slug |
|---|---|---|---|
| NexGPT | nexgpt | nexhub-github | `nexgpt` |
| Digital Guardian | digitalguardian-nexhigh | nexhub-github | `digital-guardian` |
| NexHigh Accounts | nexhigh-accounts | nexhub-github | `nexhigh-accounts` |
| SysPilot | syspilot-nexhigh | nexhub-github | `syspilot` |
| Nexus Browser | nexusbrowser-nexhigh | nexhub-github | `nexus-browser` |
| NexHigh Linux | nexhigh-linux | nexhigh-linux | `nexhigh-linux` |
| BioSphere Login | biosphere-login-nexhigh | nexhub-github | `biosphere` |
| Chronos Login | chronos-login-nexhigh | nexhub-github | `chronos` |
| CollectFlow Login | collectflow-login-nexhigh | nexhub-github | `collectflow` |
| CyberScape Login | cyberscape-login-nexhigh | nexhub-github | `cyberscape` |
| NeuralCartographer Login | neuralcartographer-login-app | nexhub-github | `neuralcartographer` |
| QuantumNexus Login | quantumnexus-login-nexhigh | nexhub-github | `quantumnexus` |
| RenewRadar Login | renewradar-login-nexhigh | nexhub-github | `renewradar` |
| ShipCheck Login | shipcheck-login-nexhigh | nexhub-github | `shipcheck` |
| SiteSentinel Login | sitesentinel-login-nexhigh | nexhub-github | `sitesentinel` |
| SyncFix Login | syncfix-login-nexhigh | nexhub-github | `syncfix` |

Fifteen sites use the `nexhub-github` Firebase project. NexHigh Linux is hosted by, and authenticates against, the separate `nexhigh-linux` project - see the caveat at the end.

## Per-project namespacing

All application data lives in one Firestore database and is separated by `projects/{project}`:

| Path | Contents | Who can write |
|---|---|---|
| `users/{uid}` | `displayName`, `email`, `lastSeenAt` - upserted on every sign-in | the signed-in user, only their own document |
| `projects/{project}/signins/{autoId}` | `uid`, `project`, `email`, `createdAt` - one record per sign-in | the signed-in user, with their own uid and this project's slug |
| `projects/{project}/inquiries/{autoId}` | `message`, `email`, `createdAt`, `project` (plus `name` when given) | anyone, bounded by the rules |
| `projects/{project}/surveys/{surveyId}/responses/{uid}` | reserved for surveys | the signed-in user, only their own response |

`{project}` is the slug in the table above. Because the slug is part of both the path and the record, one product cannot write into another product's namespace, and a reader can only see their own sign-in records.

## Rules

`rules/firestore.rules`:

- Closed by default: everything not listed is denied.
- `users/{uid}`: read and write only by the matching signed-in account.
- `signins`: append-only. The record must carry the caller's uid and the project slug from the path; no updates or deletes.
- `inquiries`: anyone may create, but the message must be 1-4000 characters, the project must match the path, and it is readable only by the signed-in owner of the submitted email. No updates or deletes.
- `surveys/{surveyId}/responses/{uid}`: questions are public, responses are private to the matching signed-in user.
- `database.rules.json` is the Realtime Database equivalent (closed by default).

Deploy them once billing is enabled:

```powershell
cd rules
firebase deploy --only firestore:rules -P nexhub-github
firebase deploy --only database -P nexhub-github
```

## Billing (Blaze plan)

`nexhub-github` is on the free Spark plan. As of this bundle:

- Deploying Firestore rules fails with `403 This API method requires billing to be enabled` (and the CLI may try to create the `(default)` database first).
- Realtime Database cannot be created without billing.
- Until the rules are deployed, the database denies every read and write. The sites still work: the inquiry form reports `Could not send - the database is not configured yet`, and sign-in record failures are only logged to the browser console as warnings. Nothing is ever reported as sent when it was not.

The site code needs no changes once billing is enabled and the rules are deployed.

## Deploying a site

From a site folder:

```powershell
firebase deploy --only hosting:<target> -P <project> --non-interactive
```

For example:

```powershell
cd NexGPT
firebase deploy --only hosting:nexgpt -P nexhub-github --non-interactive
```

Always pass `--only hosting:<target>`: a bare deploy publishes every hosting target configured in that project.

## Local preview

ES modules do not load from `file://`. Serve the folder over HTTP, for example `npx http-server . -p 4173`, then open `http://localhost:4173/`.

## Notes

- No emoji. The inquiry form has accessible labels, inline validation, a 4000-character limit with a live counter, and a status line that only says `Sent` after Firestore accepted the write.
- NexHigh Linux caveat: its hosting and authentication belong to the `nexhigh-linux` project, so `getFirestore(app)` targets that project, not `nexhub-github`. Its sign-in records and inquiries will only reach the shared database if the site's Firebase configuration moves to `nexhub-github` (auth tokens are project-scoped, so the `nexhub-github` rules would reject a `nexhigh-linux` token).
- The Nexora site folder in the workspace is managed separately and is not part of this bundle.
