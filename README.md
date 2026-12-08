<div align="center">

# TRACKER
### Plan your day and study from your notes

A personal workspace for tasks, routines, subjects, and study notes. [Open TRACKER](https://tracker-workspace.aikanshkatiyar.workers.dev/)

[ExamWithEase privacy and sync](https://tracker-workspace.aikanshkatiyar.workers.dev/examwithease/privacy/) · [Report an issue](https://github.com/Aikansh-Official/TRACKER/issues)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/API-Express-353535?logo=express)
![MongoDB](https://img.shields.io/badge/Data-MongoDB-47A248?logo=mongodb&logoColor=white)

</div>

## One place to turn intention into action

“Study more” is hard to measure. **Solve 5 questions** gives you a finish line. Add the task, choose its day, and watch 0/5 become 5/5. TRACKER keeps your plan, routines, and progress together without inventing a history for you.

| Your space | What you can do |
|---|---|
| **Overview** | See today's tasks, completion, streaks, monthly trends, category comparisons, activity map, and routine history. Insights live here. |
| **Plan** | Switch between day, week, and month; create one-time or measurable tasks; edit, reschedule, and track progress. |
| **Subjects** | Create subjects, save or import plain-text notes, and find relevant passages with source links. |
| **Chat** | Ask follow-up questions about a selected subject and check the passages behind each answer. |
| **Routines** | Build repeatable habits with targets, schedules, and an archive. |
| **Mood** | Record mood, energy, stress, focus, sleep, and reflection. |
| **Pending & Archive** | Find unfinished work and restore routines when you need them again. |
| **About** | Find support and source code. |

**Plan**, **Subjects**, and **Chat** stay in the top navigation. Open **More** for Overview, Routines, Mood, Pending, Archive, About, and sign-out. Use **Sync** in the top bar to refresh account data. The website also refreshes planner data when the connection returns. Subject pages have their own Refresh control.

Inside Plan, expand **More planning tools** for reminders, focus sessions, goals, and weekly reviews. The task editor starts with title and date. Open **Task options** for events, recurrence, or checklists.

## Study chat and retrieval-augmented generation

Open **Subjects**, create a subject, then add a note. You can paste text or import a UTF-8 `.txt` file of up to 12,000 characters. Open **Chat** and choose that subject. **Find passages** searches its notes. **Open notes** takes you back to the original subject.

Cloudflare uses a server-side Workers AI binding. For each AI answer, the user chooses to send their question, up to two recent questions, and up to four matching excerpts to the provider named on the form. Answers link back to numbered passages. The browser keeps the conversation in memory while that subject chat is open. Passage search also works independently of generation. Local Node deployments can configure OpenAI using `AI_ENABLED`, `AI_MODEL`, and `OPENAI_API_KEY`.

**Retrieval-augmented generation (RAG)** is the two-step flow behind Chat. TRACKER retrieves relevant text from your selected subject first, then asks the model to answer from that text. The API checks that the answer cites valid retrieved passage IDs and shows the title, paragraph, and original excerpt so you can verify the result. For example, a question about breadth-first search retrieves the note that explains its queue before generating an answer.

| Component | How it works |
| --- | --- |
| Study notes | Stored in MongoDB Atlas and scoped to the signed-in account |
| Retrieval | Normalizes query terms and ranks overlapping note passages within the selected subject |
| Generation | Calls Cloudflare Workers AI on the server only after the user opts in |
| Sources | Returns cited excerpts alongside the answer. Search still returns sources if AI is unavailable |

## Android companion

ExamWithEase is the Android companion. It can save ordinary personal tasks offline and sync them manually or on an optional daily schedule. The app has its own document library and on-device passage retrieval. Explicit note sharing sends only the chosen text, while the original file stays on the phone. [ExamWithEase privacy and sync](https://tracker-workspace.aikanshkatiyar.workers.dev/examwithease/privacy/)

## Run locally

Use Node.js 22 or newer and MongoDB Community Server (or your own Atlas database).

```bash
npm ci
cp .env.example .env
# Set JWT_SECRET to a long random value. Set MONGODB_URI for your database.
npm run dev:full
```

On PowerShell, use `Copy-Item .env.example .env`. The startup helper reuses local MongoDB or starts an installed local server. Open the Vite URL printed in the terminal (usually `http://localhost:5173`). The API defaults to port 5000.

For a single server serving the built website and API:

```bash
npm start
```

Check `/api/health` for API/database readiness. Never commit `.env` or database credentials.

## How it fits together

```mermaid
flowchart LR
  Web[React website] <-->|HTTPS| API[Express API in Cloudflare Durable Object]
  Phone[ExamWithEase] <-->|Task mutations and revision cursor| API
  API <--> Mongo[(Existing MongoDB Atlas)]
  API --> Search[Subject passage retrieval]
  Search -->|Opt-in question and excerpts| Model[Cloudflare Workers AI]
```

- **Web:** React + Vite; shared navigation, Overview analytics, and a unified Plan page.
- **API:** Express + Mongoose; user-scoped data, task validation, soft deletion, and revision-aware sync.
- **AI study chat:** Cloudflare Workers AI with subject-scoped retrieval, per-request consent, and verified citation IDs. Local Node can optionally use OpenAI.

```text
src/                 Website pages, components, styles, and API client
server/controllers/  Task and sync request handlers
server/routes/       Auth, routines, analytics, mood, and productivity APIs
server/models/       MongoDB data models
server/services/     Validation, migrations, and optional suggestion retrieval
tests/               API-cache, validation, and local MongoDB integration checks
docs/                Learning guide, design notes, and verification evidence
```

## Verify locally

```bash
node server/ensureMongo.js
npm test
npm run build
```

The integration tests use the separate local `tracker_simplification_test` database. See [verification details](docs/VERIFICATION.md) for what was checked and the remaining limits. For a guided explanation of the architecture, start with the [learning guide](docs/LEARNING-GUIDE.md).

## Honest boundaries

Web edits require the server. An ExamWithEase build configured with the website API can sync ordinary personal tasks and explicitly copy study notes. See the [architecture notes](docs/ARCHITECTURE.md) and [deployment verification](docs/CLOUDFLARE-MIGRATION.md).

## Built by Aikansh Katiyar

Built to make everyday progress visible—and to explore practical full-stack engineering through real persistence, offline state, and synchronization.

[GitHub](https://github.com/Aikansh-Official) · [LinkedIn](https://www.linkedin.com/in/aikansh-katiyar-975663305/) · [Email](mailto:aikanshkatiyar@gmail.com)

Ideas and bug reports are welcome in [Issues](https://github.com/Aikansh-Official/TRACKER/issues). Include the steps, expected result, and what happened.
