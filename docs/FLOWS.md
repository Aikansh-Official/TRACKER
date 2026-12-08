# Current user and data flows

See [LEARNING-GUIDE.md](LEARNING-GUIDE.md) for architecture, models, endpoints and folder responsibilities.

```mermaid
flowchart TD
  Home[Public opening] --> SignIn[Sign in or create an account]
  SignIn --> Workspace[Open Plan or the selected tool]
  Workspace --> More[Open More for routines, mood, pending, archive and account]
  Workspace --> Plan[Plan day, week or month]
  Plan --> Save[Create or edit task]
  Save --> API[Authenticated user-scoped API]
  API --> DB[(MongoDB)]
  DB --> Refresh[Refresh shared views]
  Workspace --> Pending[Pending work]
  Pending --> Complete[Complete in place or reschedule]
  Complete --> API
  Workspace --> Library[Routine library]
  Library --> Archive[Archive or restore routine]
  Archive --> API
  Workspace --> Subjects[Open a subject]
  Subjects --> SaveNote[Write or import a text note]
  SaveNote --> API
  Subjects --> Ask[Ask a study question]
  Ask --> Retrieve[Rank matching passages in this subject]
  Retrieve --> Sources[Show sources with links to notes]
  Retrieve -->|Optional per-question consent| Answer[Generate answer from these passages]
  Answer --> Sources
```

## Existing TRACKER data contract

```mermaid
flowchart LR
  Phone[Android edit] --> Local[(SQLite and pending changes)]
  Local --> Trigger[Manual sync or selected daily time]
  Trigger --> API[Authenticated revision-aware API]
  API --> Shared[(MongoDB)]
  Shared --> Web[Website refresh]
  Web -->|Web edits| API
  API -->|Next phone sync| Local
```

Explicit phone sign-in imports once. Website editing needs network access; offline editing is implemented on Android. A sync failure keeps phone changes pending. Task revision conflicts require an explicit choice; routine/mood competing updates retain last-successful-upload-wins behavior.
