# Cloudflare deployment

The TRACKER website and API are live at [tracker-workspace.aikanshkatiyar.workers.dev](https://tracker-workspace.aikanshkatiyar.workers.dev/). Worker version `fb704f7b-772d-45a6-9233-fb2c8547f432` was verified on 3 December 2026. It serves the new website and Chat bundle, connects directly to the existing MongoDB Atlas database, and reports its Workers AI binding configured. The existing Atlas URI and signing secret were added as encrypted production Worker secrets. The former Render web service was manually suspended on 3 December and can be resumed from its settings.

Study chat uses the `AI` binding and `STUDY_AI_MODEL` in `wrangler.jsonc`. Users select a subject and opt in for each AI answer. The API retrieves passages from that subject and limits the excerpts and recent questions sent to the model. A daily generation cap uses the existing Durable Object. Search remains available when the model is unavailable or the cap is reached.

The live website and Chat bundle returned HTTP 200. The live API reported a connected database and rejected signed-out subject access and invalid login with HTTP 401. A browser test used the real Workers AI service with local fixture notes and verified a cited answer, a follow-up, and access to the original subject. No production account or study notes were created for verification.

For a release that changes the API contract, verify the live API after uploading the website. Cloudflare can temporarily serve a previous Durable Object version while new assets are already live. The 3 December release used the documented immediate code update mode to advance the existing object to the deployed version.

## Migration history

The user requested a Cloudflare deployment independent of Render while keeping the existing MongoDB Atlas cluster, database user and records. The Render service is retained in a suspended state. Do not create a replacement cluster or database user.

## What exists

- The website is React/Vite. Express and Mongoose provide authentication, tasks, routines, mood, analytics and sync. Both web and the released Android app depend on that API.
- The local `.env` is configured for local MongoDB and must not be used as production credentials.
- Version 2.1.1 of Android embeds the Render URL in `app/build.gradle.kts`. A new APK with the Cloudflare API URL is needed after a real deployment URL exists; already-installed versions continue using Render until upgraded.
- A Cloudflare Wrangler account is authenticated, but its missing OAuth scopes and actual ability to deploy this specific Worker must be checked during deployment.

## Local implementation and current status

Cloudflare Workers can serve the Vite build and run Node-compatible Express. The current Mongoose 9 dependency is in Cloudflare's supported range. Use the existing Atlas URI and JWT signing secret as server-side Worker secrets, without printing or committing either. Preserve the exact database name and owner isolation; a changed JWT secret logs existing sessions out, so retain the original where possible.

The local Worker serves static assets and forwards API requests to one Durable Object, which owns the Mongoose connection. MongoDB and Express are loaded within the object lifecycle because MongoDB's random initialization fails in the global Worker scope. The existing API routes and JWT format are reused. The Worker rejects cross-origin API requests and rate-limits login/register attempts. Cloudflare's [MongoDB integration guide](https://developers.cloudflare.com/workers/databases/third-party-integrations/mongodb/) and [Express guide](https://developers.cloudflare.com/workers/tutorials/deploy-an-express-app/) describe the runtime primitives.

Local Wrangler on port 8796 passed health, synthetic account registration, cross-account denial and the existing task/sync integration suite against isolated local MongoDB. The web production build passed. This is not proof of a remote Atlas connection, production login, or Android synchronization. The current draft must be reviewed and tested on Cloudflare before cutover.

## Verification and cutover gates

1. Prepare a Worker adapter and test it against a separate local or isolated test database, including two accounts, cross-user denial, task mutations, retry/conflict handling, routines, moods and invalid sessions. Never run destructive tests on the existing production database.
2. Confirm the existing production Atlas connection and JWT secret are accessible securely; the local development configuration is not evidence of either. Check Atlas network access without weakening it unnecessarily.
3. Deploy to a new Cloudflare address; verify health, sign-in, persistence, isolation, and the web and Android sync contracts before updating public links or distributing an APK.
4. Compare rendered desktop/mobile screens to the ExamWithEase reference, test keyboard focus, contrast and overflow, and preserve meaningful loading/error states.
5. Build and verify an Android update with the new API address and the existing signing key. Explain that old installed APKs still target Render.

On 30 November, the first Worker deployment served the website before its production connection was configured. The 3 December release added those settings and verified the production API.

The legacy TRACKER Android release points to Render. ExamWithEase 0.5.0 is configured for the Cloudflare API. Cloudflare Worker version `5e068f42-b965-4633-8664-15ec427e1fc2` also serves the updated ExamWithEase privacy notice and terms under `/examwithease/`. Both pages and the live API passed HTTP checks. Publishing an in-place Android update requires the existing signing identity.
