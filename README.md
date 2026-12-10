# Daily Brew — Full Stack MERN + AI Take-Home

A full-stack MERN application for **Daily Brew** (D2C coffee brand), implementing:
1. **Part B (Mandatory):** **Brew Buddy** — Customer-facing AI assistant optimized for lower token cost and latency over a full-KB baseline, with a 15-question benchmark.
2. **Part C:** **Customer Support Order Tracking Tool** — MongoDB Atlas-backed internal console with 1,000 seeded orders, indexed search, open ticket queue, editable suggested replies, and dynamic SLA/repeat-ticket alerts.

---

## Technology Stack
- **Frontend:** React 19 + Vite 6, custom coffee-themed CSS (`frontend/`)
- **Backend:** Node.js + Express.js (ES6 modules, `backend/`)
- **Database:** MongoDB Atlas + Mongoose (`Order` & `Ticket` schemas with indexes)
- **AI:** Google Gemini API via official `@google/genai` SDK (`llmService.js`)

---

## Project Structure
```text
├── AGENTS.md
├── AI_NOTES.md
├── README.md
├── ai-logs/                    # Exported AI session transcript
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/db.js
│   │   ├── controllers/        # chatController, orderController, ticketController
│   │   ├── eval/               # questions.json, expected.md, results & report JSONs
│   │   ├── kb/knowledgeBase.json
│   │   ├── middleware/         # errorHandler.js
│   │   ├── models/             # Order.js, Ticket.js
│   │   ├── routes/             # chatRoutes, orderRoutes, ticketRoutes
│   │   ├── scripts/            # seed.js, runEvaluation.js
│   │   └── services/           # llmService, retrievalService, baseline, improved, supportService
│   └── tests/                  # Node built-in test suite
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── components/         # StatusBadge.jsx
        └── pages/              # BrewBuddyPage.jsx, SupportDashboardPage.jsx
```

---

## Installation & Setup (Under 5 Minutes)

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. MongoDB Atlas Setup
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow your IP (or `0.0.0.0/0` for development) under **Network Access**.
3. Copy your `mongodb+srv://...` connection string.

### 3. Environment Configuration
Copy `backend/.env.example` to `backend/.env` and fill in your credentials:
```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_uri
MONGODB_DATABASE=daily_brew
GEMINI_API_KEY=your_gemini_api_key
```
*(API keys stay strictly on the backend and are never exposed to React.)*

### 4. Seed Database (1,000 Orders & 60 Tickets)
```bash
cd backend
npm run seed
```

### 5. Run Backend & Frontend
Terminal 1 (Backend on `http://localhost:5000`):
```bash
cd backend
npm start
```
Terminal 2 (Frontend on `http://localhost:5173`):
```bash
cd frontend
npm run dev
```

### 6. Run Tests & Evaluation
```bash
cd backend
npm test        # Runs unit + integration tests
npm run eval    # Runs 15-question baseline vs improved benchmark
```

---

## API Documentation

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check (`{ status: "ok" }`) |
| `POST` | `/api/chat` | Brew Buddy chat (`{ message, mode? }`) |
| `GET` | `/api/orders/search?q=` | Search by phone, `order_id`, or `awb` (returns customer's orders newest first) |
| `GET` | `/api/orders/delayed` | Orders with `status: "shipped"` created >7 days ago |
| `GET` | `/api/tickets/open` | All open tickets with customer's latest order + suggested reply |
| `GET` | `/api/tickets/flags` | Dashboard stats, delayed shipment alerts, and repeat-ticket customers (>1 open) |
| `GET` | `/api/tickets/:id/suggestion` | Suggested reply for a specific ticket ID |

---

## Part B: AI Evaluation Results & Performance Comparison

Evaluated on 15 questions (`backend/src/eval/questions.json`) covering brewing, storage, caffeine, 2 medical questions, off-topic (IPL), angry customer, 2 Hinglish queries, unsupported info, order status, offers, products, and refunds.

| Version | Avg input tokens | Avg output tokens | Est. cost per 1,000 questions (₹) | Avg latency (s) | Good answers (out of 15) |
|---|---:|---:|---:|---:|---:|
| Baseline (`baseline.js`, full KB) | 1137.1 | 39.3 | ₹37.35 | 1.02 | 15 / 15 |
| Improved (`improved.js`, retrieval + skip-LLM) | 281.6 | 48.1 | ₹17.39 | 2.93 | 15 / 15 |

### Cost Formula & Pricing Assumptions
$$\text{Cost (₹)} = \left(\frac{\text{input\_tokens}}{10^6} \times P_{\text{in}} + \frac{\text{output\_tokens}}{10^6} \times P_{\text{out}}\right) \times 85$$
- `gemini-2.5-flash`: $P_{\text{in}} = \$0.30$, $P_{\text{out}} = \$2.50$ per 1M tokens
- `gemini-2.5-flash-lite`: $P_{\text{in}} = \$0.10$, $P_{\text{out}} = \$0.40$ per 1M tokens
- `skip-llm`: ₹0 (`0` tokens)
- **Measurement Limitations:** `gemini-2.5-flash-lite` hit its 20/day free-tier cap during evaluation, so `improved.js` fell back to `gemini-2.5-flash` (meaning cost savings of **53.4%** and **75.2% input token reduction** come from retrieval + skip-LLM alone, and drop further when `flash-lite` quota is available). Question #3 also experienced a single `27.91s` transient network retry; excluding that spike, the other 14 questions averaged `1.14s`.

---

## MongoDB Indexes & Scaling to 100,000 Orders

### Indexes Configured
- `Order.order_id`: `unique: true` ($O(\log N)$ lookup)
- `Order.{ customer_phone: 1, created_at: -1 }`: compound index for customer order history already sorted newest-first
- `Order.{ awb: 1 }`: **partial unique index** (`awb > ""`) so shipped/delivered/returned AWBs are unique while allowing multiple `packed` orders with `awb: ""`
- `Order.{ status: 1, created_at: 1 }`: fast delayed-shipment alert queries
- `Ticket.{ status: 1, created_at: -1 }` & `Ticket.{ customer_phone: 1, status: 1 }`: fast open-ticket queue & repeat-ticket counts

### Would search still be fast at 100,000 (1 lakh) orders?
Yes. Because queries use B-tree indexes (`customer_phone`, `order_id`, `awb`), MongoDB traverses ~17 tree levels ($O(\log N)$) instead of scanning 100,000 documents ($O(N)$). The compound index `{ customer_phone: 1, created_at: -1 }` also avoids an in-memory sort.

---

## Dubai Expansion Considerations
To support a second country (UAE/Dubai — AED pricing, English/Arabic, faster local delivery SLAs) without duplicating code:
1. **Market Config (`config/markets.json`):** Define `currency` (`INR`/`AED`), `delivery_sla`, and `languages` per market (`in`, `ae`).
2. **Metadata-Tagged KB:** Add `market` and `lang` fields to `knowledgeBase.json` and filter entries in `retrievalService.js` before BM25 ranking.
3. **Parameterized Prompts:** Inject the active market's currency, SLA, and response-language rule into `improved.js` at runtime.

---

## Future Improvements
1. **Hybrid Retrieval:** Combine BM25 with vector embeddings for better typo and colloquial Hinglish recall.
2. **Courier Webhooks:** Sync real-time Delhivery/BlueDart tracking updates into MongoDB.
3. **Agent Auth & Audit Log:** Add support agent login and persist edited/sent replies in a `TicketEvent` collection.

