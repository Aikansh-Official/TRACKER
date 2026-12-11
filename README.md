# TRACKER

**Plan your day. Study from your notes.** TRACKER combines a personal planner with a study workspace. Add a task such as “Solve 5 questions,” schedule it, and record progress from zero to five. Save the explanation behind those questions in a subject, then use Study Chat to find the passage when you need it again.

[Open TRACKER](https://tracker-workspace.aikanshkatiyar.workers.dev/) · [ExamWithEase Android source](https://github.com/Aikansh-Official/ExamWithEase) · [Android releases](https://github.com/Aikansh-Official/ExamWithEase/releases) · [Report an issue](https://github.com/Aikansh-Official/TRACKER/issues)

## What you can do

| Workspace | Use it to |
| --- | --- |
| **Plan** | Switch between day, week, and month. Create one-time or measurable tasks, schedule events, and manage recurrences and checklists. |
| **Subjects** | Organize notes by subject. Paste text or import a UTF-8 `.txt` file. |
| **Chat** | Find matching passages, opt in to an AI answer, and open the note behind a citation. |
| **Overview** | See completion, streaks, activity, and trends based on saved records. |
| **Routines** | Schedule repeated habits, set targets, and manage the routine archive. |
| **Mood** | Record mood, energy, stress, focus, sleep, and reflection. |
| **Pending & Archive** | Finish or reschedule overdue work and restore eligible archived items. |

**Plan**, **Subjects**, and **Chat** are the primary web destinations. The **More** menu opens account and secondary pages. In Plan, expand **More planning tools** for focus sessions, goals, and weekly reviews. The website supports light and dark themes.

## How study chat uses RAG

Retrieval-augmented generation (RAG) gives the answer model a small set of relevant passages before asking it to write. TRACKER separates finding evidence from generating an answer. You can read the passages even when generation is unavailable.

```mermaid
flowchart LR
    W[Question in a web subject] --> K[Server ranks matching note passages]
    M[MongoDB subject notes] --> K
    A[Question in Android Chat] --> H[Phone ranks text and embedding matches]
    F[Imported files or saved website note copies] --> I[Extract and index on phone]
    I --> R[(Room text and vector index)]
    R --> H
    K --> E[Up to four located excerpts]
    H --> D[Up to four located excerpts]
    E --> S[Read passages]
    E -->|Approve| C[Server-side AI answer]
    D --> L[Optional on-device answer]
    D -->|Review and approve| O[Optional online answer]
```

### Website retrieval

1. Open **Subjects**, create a subject, and add a note. Each note can hold up to 12,000 characters. In **Chat**, select that subject and enter a question. The backend checks the signed-in owner before loading its notes.
2. The server normalizes the question, removes common words, and uses up to 24 distinct search terms. It splits notes into paragraphs and uses overlapping 800-character windows for long paragraphs. A 650-character stride leaves 150 characters of overlap.
3. The server ranks windows by question-term matches in the excerpt and title. It selects up to four excerpts from distinct note paragraphs. When a follow-up has no direct matches, it can retry retrieval with the latest previous question for context.
4. **Find passages** returns those excerpts without calling the answer model. With per-request approval, the server sends the question, up to two short previous questions, and the selected excerpts to its configured provider. The deployed Worker uses Cloudflare Workers AI. A local Express deployment can use OpenAI when configured.
5. The server requires the generated answer to cite at least one supplied passage ID and rejects unknown IDs. The interface shows the cited note, paragraph, and excerpt. A valid ID connects the answer to a source. Read that source to verify the claim.

### On-device indexing in ExamWithEase

1. The Android app imports supported PDFs, DOCX, PPTX, TXT, Markdown, and selected image formats. It extracts readable text or runs local OCR for images, then records text and source locations such as pages and slides. Scanned PDFs do not have the same OCR support as standalone images.
2. The phone runs a bundled **MediaPipe Universal Sentence Encoder** model (TensorFlow Lite) to turn passage windows into compact numerical vectors. Room stores those quantized embeddings alongside the searchable text index. Background indexing processes available material, and retrieval can fill a bounded number of missing vectors locally. Previously computed vectors can be reused.
3. When you ask a question, the same encoder computes a vector for it. The app ranks candidate passages using cosine similarity and word overlap, with keyword matches also helping surface passages from older documents. Text matching provides a fallback if the embedding model is unavailable.
4. The resulting evidence can be read directly or passed to an installed on-device answer model. Local generation is a separate step from indexing. For an optional online answer, the app presents a review step and sends the approved question and selected evidence using the configured provider. Android’s Groq release path and its private Gemini debug path are separate from the website’s Workers AI integration.
5. The phone keeps the original location with each excerpt. Website notes saved as local copies also enter this retrieval flow. Ordinary document Chat uses up to four passages. The separate document-question workspace has its own batching and answer validation.

### Where the token savings come from

- **Indexing consumes zero hosted-model tokens on Android.** The encoder runs on the phone. Importing, indexing, and computing query embeddings make no hosted embedding calls. An embedding is a search representation, so the generator receives the retrieved text rather than the stored vectors.
- **A smaller prompt saves generation input tokens.** After retrieval, both clients can supply just the relevant passages. The alternative of attaching whole files or every note to each question would put unrelated text into the prompt. On the web, the note excerpts total at most **3,200 characters**, before titles, question, recent questions, and instructions. Android also caps evidence selection at four passages for ordinary Chat, with a separate request-size limit for its optional online path.
- **Passage-only search skips generation.** Use it to find evidence without a hosted answer call. On Android, an on-device answer can also complete without a hosted generation request once a compatible model is installed.
- **Context and output are bounded separately.** The web Workers AI request has a 420-token output limit. Android's local model runtime has a 4,096-token context. These controls serve different purposes. Character and byte limits are approximate measures of input size, and token counts vary by tokenizer, language, and question. The project does not claim a fixed percentage saving.

For example, ask “Why does breadth-first search use a queue?” with several subjects in your library. On the web, choose the Algorithms subject. On Android, scope the question to the relevant material when helpful. A passage explaining FIFO order can support the answer without adding the entire lecture or unrelated subjects to the prompt. If the search finds no passages, add a note or try a term that appears in the material.

See the [web passage ranker and provider adapter](server/services/studyAnswers.js), [study API and request limits](server/routes/study.js), and [Android architecture](https://github.com/Aikansh-Official/ExamWithEase/blob/main/docs/ARCHITECTURE.md).

## ExamWithEase and the website

ExamWithEase is the native Kotlin and Jetpack Compose companion. The local Android preview with the updated design displays **TRACKER**. The source and public release links still use the **ExamWithEase** repository name. Use the Android release notes to see which features are in a particular published build.

### Connect and sync

1. On the updated Android preview, open **Plan → Sign in to TRACKER**, or connect from **To-do list → Website sync settings**. Use your existing TRACKER account. The updated preview also lets eligible adult users create a TRACKER account through the same service. **Continue offline** keeps local tools available.
2. Both clients call the same TRACKER API for account data. Android keeps its session encrypted on the device. Cloudflare's API connects to MongoDB Atlas. Android does not need an Atlas login or connection string.
3. Phone edits save to Room first. For connected tasks, the app records queued changes and a base revision. **Sync now** pushes pending changes and pulls newer records. An optional daily WorkManager schedule runs when Android and connectivity allow. Locally created device-only tasks are separate until you choose to move them into the connected list.
4. A mutation ID lets the server identify retries. The pull cursor contains an update timestamp and record ID so the app can continue from the last page. If web and phone change the same revision, the phone can retain the conflicting version for review. Choose which version to keep in the app.
5. For study material, open **Subjects → Open website subjects** on Android. Save a web note as an offline copy, or explicitly preview and share selected text from the phone. A note copy is independent after transfer. The original file remains on the phone.

| Data | Android and web behavior |
| --- | --- |
| TRACKER account | Shared through the API. |
| Ordinary one-time checkbox tasks | Sync between Android and the web, including completion and supported deletions. |
| Website study notes | Explicit text copies. A later change to one copy does not automatically update the other. |
| Private files, passage vectors, saved worksheet answers, and Android exam plans | Stay in the Android study workspace. |
| Web habits, moods, measurable task progress, timed events, and recurrence settings | Outside the Android checkbox-task sync contract. |

[Android privacy and sync](https://tracker-workspace.aikanshkatiyar.workers.dev/examwithease/privacy/) · [Terms of use](https://tracker-workspace.aikanshkatiyar.workers.dev/examwithease/terms/)

## System architecture

```mermaid
flowchart LR
    Web[React and Vite web app] -->|HTTPS| Worker[Cloudflare Worker]
    Phone[Kotlin and Compose Android app] -->|HTTPS account and sync calls| Worker
    Worker --> Assets[Static web build]
    Worker --> API[Express API in Durable Object]
    API --> DB[(MongoDB Atlas)]
    API -->|Approved study requests| AI[Cloudflare Workers AI]
    Phone --> Local[(Room tasks, files and evidence index)]
```

| Path | Responsibility |
| --- | --- |
| `src/` | React routes, planner and study screens, API client, and styles. |
| `server/routes/` | Express authentication, planner, analytics, study, and sync endpoints. |
| `server/controllers/syncController.js` | Task mutation handling, revision checks, and incremental pulls. |
| `server/models/` | Mongoose schemas and indexes. |
| `server/services/` | Passage retrieval, AI provider integration, validation, and data helpers. |
| `workers/` and `wrangler.jsonc` | Cloudflare deployment, asset routing, API runtime, and Workers AI binding. |
| `tests/` | Client caching, task rules, retrieval, provider contracts, and MongoDB integration. |
| `docs/` | [Architecture](docs/ARCHITECTURE.md), [learning guide](docs/LEARNING-GUIDE.md), [verification](docs/VERIFICATION.md), and [Cloudflare deployment](docs/CLOUDFLARE-MIGRATION.md). |

## Run TRACKER locally

Use Node.js 22 or newer and a local MongoDB Community Server, or an isolated Atlas development database.

```powershell
npm ci
Copy-Item .env.example .env
# Configure MONGODB_URI and JWT_SECRET in .env, then run:
npm run dev:full
```

On macOS or Linux, use `cp .env.example .env`. Set `MONGODB_URI` to your development database and `JWT_SECRET` to a long random server secret. Vite usually serves `http://localhost:5173` and proxies `/api` to port 5000. To build and serve both from one process on port 5000, run `npm start`.

| Setting | Purpose |
| --- | --- |
| `MONGODB_URI` | Server-side database connection string. |
| `JWT_SECRET` | Server-side session signing secret. |
| `PORT` | Local Express port. Update the Vite proxy if changing its target port. |
| `CLIENT_ORIGIN` | Optional permitted browser origin when the frontend and API are served separately. |
| `VITE_API_URL` | Optional frontend API base. Default is the same-origin `/api` path. |
| `AI_ENABLED`, `AI_MODEL`, `OPENAI_API_KEY` | Optional local Node/OpenAI generation. `AI_ENABLED=true`, a model, and a key are required together. |
| `AI`, `STUDY_AI_MODEL` | Cloudflare Workers AI binding and selected study model. Configured in `wrangler.jsonc`. |

Keep database credentials, signing secrets, and provider keys on the server and outside Git. `GET /api/health` reports service readiness and whether the study provider is configured. For Cloudflare deployment and database setup, follow the [deployment notes](docs/CLOUDFLARE-MIGRATION.md).

### Verify the web and Android paths

```bash
node server/ensureMongo.js
npm test
npm run build
```

The web integration suite uses a separate local MongoDB test database. To try the retrieval flow yourself, save a note titled **Breadth-first search** containing “BFS uses a FIFO queue to visit vertices in increasing distance from the source.” Search for “Why does breadth-first search use a queue?” Confirm the displayed text comes from that note. If a provider is configured, opt in to an answer and open its cited source.

Build the Android app from the [ExamWithEase source repository](https://github.com/Aikansh-Official/ExamWithEase) using JDK 21 and Android SDK 36. For a local end-to-end test, use a debug preview package with `trackerApiBaseUrl=http://127.0.0.1:5000/api` and `adb reverse tcp:5000 tcp:5000`. Sign in with an isolated fixture account, add a task in the website and pull it on the phone, then add a phone task and refresh the website. To verify the study copy flow, save a web note to the phone and search for a distinctive phrase in the local library. See [Android build instructions](https://github.com/Aikansh-Official/ExamWithEase#build-and-verify) for commands and signing details.

## Built by Aikansh Katiyar

[GitHub](https://github.com/Aikansh-Official) · [LinkedIn](https://www.linkedin.com/in/aikansh-katiyar-975663305/) · [Email](mailto:aikanshkatiyar@gmail.com)

For a bug report, include the platform, steps, expected result, and what happened. [Open an issue](https://github.com/Aikansh-Official/TRACKER/issues)
