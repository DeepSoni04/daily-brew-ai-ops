# AGENTS.md — Daily Brew Full Stack MERN + AI Take-Home

## Project Overview
MERN stack implementation of the Daily Brew Tech Intern assignment:
- **Part B (Mandatory):** Brew Buddy AI Customer Assistant (`baseline.js` vs `improved.js` with keyword retrieval + order-status skip-LLM + Gemini API).
- **Part C:** Customer Support Order Tracking Tool (MongoDB Atlas + Mongoose, 1,000-row seed, indexed search, editable suggested replies, SLA & repeat-ticket alerts).

## Stack (Mandatory)
- Frontend: React + Vite (`frontend/`)
- Backend: Node.js + Express.js (`backend/`, ES6 modules)
- Database: MongoDB Atlas + Mongoose
- AI: Gemini API (`@google/genai` official SDK)

## Structure
- `backend/src/config/` — DB & env configuration
- `backend/src/models/` — Mongoose schemas (`Order`, `Ticket`)
- `backend/src/routes/` — Express route definitions
- `backend/src/controllers/` — Request/response handlers
- `backend/src/services/` — Business logic (`llmService.js`, `retrievalService.js`, `baseline.js`, `improved.js`)
- `backend/src/kb/` — Structured JSON knowledge base
- `backend/src/eval/` — 15-question evaluation set, expected answers, and reports
- `backend/src/scripts/` — Seed & evaluation scripts
- `frontend/src/` — React + Vite UI (Brew Buddy & Support Dashboard)

## Rules
- Never commit `.env` or expose `GEMINI_API_KEY` to React.
- Never fabricate token counts or test results.
- Keep routes, controllers, models, and services separate.

