# HostelFeed — Smart Hostel Food Waste Tracker
BCSE301L Software Engineering | Case Study 1

## How to Run on Your Laptop

### Step 1 — Make sure Python is installed
Open Command Prompt and type:
```
python --version
```
You should see Python 3.x. If not, download from https://python.org

---

### Step 2 — Install backend dependencies (one time only)
```
pip install -r requirements.txt
```
(This installs Flask, flask-cors, numpy, pandas, and scikit-learn — the last three power the demand forecast feature.)

---

### Step 3 — (Optional) Enable the AI chatbot
The chatbot works out of the box in **offline mode** (a small set of rule-based answers)
so the app runs with zero setup. For full AI-powered answers, get a free Gemini API key
from https://aistudio.google.com/apikey and set it before running:

**Windows (Command Prompt):**
```
set GEMINI_API_KEY=your_key_here
```
**Mac/Linux:**
```
export GEMINI_API_KEY=your_key_here
```

### Step 4 — Run the app

**Windows:**
Double-click `run.bat`
OR open Command Prompt in this folder and type:
```
python app.py
```

**Mac / Linux:**
```
bash run.sh
```
OR:
```
python app.py
```

---

### Step 5 — Open in browser
Go to: **http://localhost:5000**

---

## Login Credentials (Demo)

| Role         | Username  | Password |
|-------------|-----------|----------|
| Mess Manager | manager   | 1234     |
| NGO          | ngo       | 1234     |
| Admin/Warden | admin     | 1234     |

---

## Full Workflow to Demo

1. **Login as `manager`** → Log Surplus Food → fill form + upload photo → Submit
2. **Login as `manager`** → Demand Forecast → see tomorrow's predicted meal counts
3. **Login as `ngo`** → Incoming Requests → Accept or Reject (with reason)
4. **Login as `ngo`** → Accepted Pickups → Mark as Collected
5. **Login as `ngo`** → Ask AI Assistant → ask "How many meals are available?"
6. **Login as `manager`** → Track Pickups → see full timeline
7. **Login as `admin`** → Overview → see stats + all requests

---

## AI / ML Features

### 1. Demand Forecast (`/api/demand-forecast`)
Predicts tomorrow's breakfast/lunch/dinner headcount using a `RandomForestRegressor`
(scikit-learn) with day-of-week, holiday flag, and weather as features.

**Honesty note:** there is no real historical mess attendance dataset available yet,
so the model is trained on **synthetically generated data** that encodes realistic,
documented patterns (weekday vs. weekend dip, holiday drop-off, rain reducing turnout).
See `demand_forecast.py` for the generation logic and a clear docstring explaining this.
Swap in real historical data once it exists — the rest of the pipeline is unchanged.

### 2. AI Assistant (`/api/chat`)
NGOs can ask natural-language questions ("How many meals are available?", "Any
vegetarian meals?") and get answers grounded in the live database. Implementation:
Gemini converts the question to a restricted, read-only SQL `SELECT` query, a guardrail
rejects anything that isn't a single safe `SELECT` (no `INSERT`/`UPDATE`/`DELETE`/`DROP`/
etc.), the query runs against the real DB, and Gemini turns the result rows into a
short natural-language answer. Falls back to rule-based answers if no `GEMINI_API_KEY`
is set, so the demo always works.

---

## Frontend

The UI was rebuilt in **React (Vite)** — source lives in `../hostelfeed-react/` — and
the production build is copied into `static/`. Visual design (colors, layout, fonts)
is unchanged from the original vanilla JS version. To modify the frontend:

```
cd ../hostelfeed-react
npm install
npm run dev      # local dev server with API proxy to :5000
npm run build    # outputs to dist/ — copy contents into hostelfeed/static/
```

---

## Project Structure

```
hostelfeed/
├── app.py                 ← Flask backend (Python)
├── ai_chat.py              ← AI chatbot: NL → SQL → NL answer, with safety guardrails
├── demand_forecast.py      ← ML demand prediction (synthetic data + RandomForest)
├── hostelfeed.db           ← SQLite database (auto-created on first run)
├── requirements.txt        ← Python dependencies
├── run.bat                 ← Windows launcher
├── run.sh                  ← Mac/Linux launcher
└── static/                 ← React production build (served by Flask)
```

## Tech Stack
- **Backend:** Python + Flask + SQLite
- **AI:** Gemini API (text-to-SQL chatbot) + scikit-learn (demand forecast)
- **Frontend:** React (Vite)
- **Database:** SQLite (file-based, no installation required)

## Known Limitations (be ready to discuss these)
- Auth is a single hardcoded demo user per role — fine for a course project, not
  production-grade (no per-user accounts, no password reset, no salting beyond SHA-256).
- Demand forecast is trained on synthetic, not real, mess data — disclosed above.
- Photos are stored as base64 blobs directly in SQLite, which doesn't scale — a real
  deployment would use file storage (e.g. local disk or S3) and store a path instead.

