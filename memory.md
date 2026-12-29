# Project memory

## Product intent & audience

- **Smart Student Helpdesk Chatbot**: full-stack app answering common college-related questions and providing student support.
- Stack: React (Vite, TypeScript) frontend + Express backend with SQLite (better-sqlite3); CORS and JSON middleware; no extra packages beyond essentials.
- Knowledge base: admissions/registration, exam schedules & instructions, fee payments & scholarships, attendance & timetable, library, campus facilities (hostel, canteen, gym, transport).
- Predefined keyword-matching responses with fallback; beginner-friendly compact codebase.

## Brand personality & voice

- Helpful, plain-spoken, student-friendly tone; short practical answers.
- Friendly error messages (wrong password, duplicate email, empty question) instead of harsh warnings.

## Visual design & UX direction

- Green and white palette; plain CSS (`App.css`), no UI framework.
- **Auth screen (rebuilt)**: split-screen layout — left green welcome panel with app name and three highlights (exam/admission dates, fee deadlines & scholarships, library & campus facilities); right white card with login/registration, labeled fields, friendly placeholder hints, show/hide password toggle, clear error messages, and a switch link between login and registration.
- Chat dashboard: user messages in green bubbles, bot answers in white bubbles; typing animation; welcome state.
- Five suggested quick-question buttons (admissions, exams, fees, attendance, library); Send button; Clear Chat and Log Out in header.
- Responsive: split auth layout stacks neatly on smaller screens; clean overall layout. Lucide icons per global conventions; `@/` path alias for modules.

## Decisions, constraints & rationale

- Endpoints: registration, login, `POST /chat`, `GET /history`, `DELETE /history` (history per student account); backend port 5000, frontend dev 5173.
- Frontend connects via Vite dev-server proxy; uses Fetch API. Backend must be running (`cd backend && npm run dev`) or login/chat show connection errors — terminal connection errors are environmental, not UI bugs.
- SQLite DB file inside `backend/`, path resolved relative to backend directory (not cwd).
- Passwords stored in the students table; never expose or echo credentials anywhere (no plaintext secrets in memory or logs).
- Keyword matching uses word-boundary-aware specificity to avoid substring false-positives.
- Auth flow: register → login → chat; logout returns to sign-in screen; wrong password and duplicate email rejected with friendly errors.
- App is `App.tsx` due to TS scaffold; everything else minimal file structure, ES modules.

## Open questions & assumptions

- Password hashing approach unconfirmed; currently stored in students table without confirmed hashing.
- Single-user-per-account history implemented; no roles or admin features assumed needed.
- Suggested questions are static; personalization unresolved.
- Session persistence (token vs. simple client-side state) not specified; logout currently client-side.