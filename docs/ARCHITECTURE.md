# Website architecture

TRACKER uses React and Vite for the website, Express for the account and data API, and Mongoose for MongoDB. Both local Express startup and the existing Worker entry point mount the same study router. This work was verified against local MongoDB.

| Area | Owner |
| --- | --- |
| Sign-in and account creation | `src/components/AccountEntry.jsx` and `server/routes/auth.js` |
| Navigation and cached account reads | `src/WorkspaceShell.jsx`, `src/App.jsx`, and `src/api.js` |
| Website design system | `src/terminal-theme.css` for public pages and shared tokens, `src/workspace-appearance.css` for the workspace |
| Task planning and calendar | `src/pages/PlanningPage.jsx` and `src/components/PlanCalendar.jsx` |
| Subjects and study notes | `src/pages/StudyPage.jsx`, `server/routes/study.js`, and `server/models/StudySubject.js` |
| Study chat, passage retrieval and optional generation | `src/pages/StudyChatPage.jsx`, `server/services/studyAnswers.js` |

## Study API

The study API uses the account's existing bearer token. Each query scopes to the verified account ID. The subject list is paged and returns metadata. Each subject stores at most 40 notes with a 12,000-character limit per note. Subject and note updates use the subject revision to reject stale edits. Adding a note appends atomically.

| Request | Behavior |
| --- | --- |
| `GET /api/study/subjects?page=1` | List subjects and whether the model is configured |
| `POST /api/study/subjects` | Add a subject with a name unique within the account |
| `GET /api/study/subjects/:subjectId` | Read the selected subject, revision, and notes |
| `PATCH /api/study/subjects/:subjectId` | Rename with the current revision |
| `DELETE /api/study/subjects/:subjectId` | Delete the subject and its notes with the current revision |
| `POST /api/study/subjects/:subjectId/notes` | Append a note |
| `PATCH /api/study/subjects/:subjectId/notes/:noteId` | Update a note with the current revision |
| `DELETE /api/study/subjects/:subjectId/notes/:noteId` | Remove a note with the current revision |
| `POST /api/study/subjects/:subjectId/ask` | Retrieve source passages and optionally request a generated answer |

## Privacy and abuse boundaries

- Browser to API. A signed token identifies the account. The server validates ID and scalar input types and uses only that account's records. The browser renders note text and model output as escaped text. Study responses use `Cache-Control: private, no-store`. Legacy website authentication still persists the bearer token in browser storage.
- Text import. The browser decodes bounded UTF-8 text and sends the content only when the user saves the note. The server accepts text, never a file path or uploaded executable. The study tool accepts text notes and `.txt` imports.
- API to model. The server ranks passages inside the selected subject. Only with per-question consent does it send the question, up to two recent questions, titles, citation numbers, and up to four excerpts to the provider shown in the form. Cloudflare uses the existing Worker AI binding. The local Node server supports a server-only OpenAI key. The model has no tools and generated answers must cite retrieved passage IDs. Cloudflare enforces a daily request limit in the existing Durable Object. Users can inspect passages when the provider fails.
- Verification. Local tests cover unauthorized access, cross-account reads and writes, invalid input, stale edits, and no-match retrieval. The test provider simulates generation. The test run uses synthetic accounts and a local database. Production secrets, live rollout, and production rate limits were outside this pass.

## ExamWithEase connection

ExamWithEase continues to use the existing TRACKER sign-in and MongoDB connection. The phone stores personal tasks and pending mutations by account. Sync sends pending task edits, then reads incremental changes from its last cursor. Conflicts offer a choice between the phone and website version. The compact task payload omits records' extra fields from the response while preserving the existing API format for other clients.

Website subjects are shared account records. From the app, users can create a website subject, save a website note into their local Library, and explicitly share a readable text excerpt from a Library document. The copies are independent so later edits stay in the place where they were made. Exam plans, files, saved chats, and generated answers stay local by default. The app's existing age setting gates account connection in this build.
