"""
AI chatbot for NGOs: ask natural-language questions about available surplus
food, get answers grounded in the live SQLite database.

Design (kept intentionally simple, no LangChain dependency, since the whole
job is two Gemini calls with a guardrail in between -- a full LangChain
agent-with-tools setup would be more moving parts for the same result):

  1. NL question -> Gemini -> SQL (SELECT-only, restricted to a fixed schema)
  2. Guardrail: reject anything that isn't a single, safe SELECT statement
  3. Execute the SQL against the real DB
  4. Rows + original question -> Gemini -> natural-language answer

If GEMINI_API_KEY is not set, falls back to a small set of hand-written
rule-based answers so the feature still works in a demo/offline setting.
"""
import os
import re
import sqlite3
import json
import urllib.request
import urllib.error

DB = 'hostelfeed.db'
_raw_key = os.environ.get('GEMINI_API_KEY', '').strip()
# Treat the unfilled .env placeholder as "no key configured" instead of trying
# to call the API with a literal string that will just fail.
GEMINI_API_KEY = '' if _raw_key in ('', 'your_key_here') else _raw_key
GEMINI_MODEL = 'gemini-2.5-flash'
GEMINI_URL = (
    f'https://generativelanguage.googleapis.com/v1beta/models/'
    f'{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}'
)

GREETING_WORDS = re.compile(r'\b(hi+|hey|hello|yo|sup|good\s*(morning|afternoon|evening)|how\s*are\s*(you|u))\b', re.IGNORECASE)
FOOD_TOPIC_WORDS = re.compile(
    r'\b(meal|food|veg|non-?veg|kg|pending|request|accept|reject|collect|avail|quantity|ngo|surplus|rice|dal|bread|deadline)\b',
    re.IGNORECASE,
)

SCHEMA_DESC = """
You can only query this SQLite schema:

TABLE requests (
  id INTEGER, food_name TEXT, quantity REAL, quality TEXT, -- quality in ('Good','Acceptable','Poor')
  notes TEXT, deadline TEXT, status TEXT, -- status in ('pending','accepted','rejected','collected')
  ngo_note TEXT, logged_by TEXT, created_at TEXT
)
TABLE ngos (
  id INTEGER, name TEXT, email TEXT, city TEXT, active INTEGER
)
"""

# Only these keywords are allowed to appear; anything else in the generated
# SQL causes a hard refusal to execute it.
FORBIDDEN_KEYWORDS = re.compile(
    r'\b(INSERT|UPDATE|DELETE|DROP|ALTER|ATTACH|DETACH|PRAGMA|CREATE|REPLACE|VACUUM|TRIGGER)\b',
    re.IGNORECASE,
)


def _call_gemini(prompt):
    if not GEMINI_API_KEY:
        return None, 'no_key'
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.1, "maxOutputTokens": 400},
    }).encode()
    req = urllib.request.Request(
        GEMINI_URL, data=body, headers={'Content-Type': 'application/json'}
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read())
            return data['candidates'][0]['content']['parts'][0]['text'].strip(), None
    except urllib.error.HTTPError as e:
        return None, f'http_{e.code}'
    except (urllib.error.URLError, KeyError, IndexError, TimeoutError):
        return None, 'network_or_parse_error'


def _nl_to_sql(question):
    prompt = f"""{SCHEMA_DESC}

Convert the user's question into ONE single read-only SQLite SELECT query
against the schema above. Rules:
- Output ONLY the raw SQL, no markdown fences, no explanation.
- Must start with SELECT.
- Never use INSERT/UPDATE/DELETE/DROP/ALTER/PRAGMA/ATTACH.
- Only reference the tables/columns listed above.
- Use LIMIT 20 unless the question asks for an aggregate (COUNT/SUM).

Question: {question}
SQL:"""
    return _call_gemini(prompt)


def _sql_to_answer(question, rows):
    prompt = f"""A user (an NGO partner) asked: "{question}"

The database returned these rows (JSON): {json.dumps(rows)[:3000]}

Write a short, friendly, factual answer (2-3 sentences max) using only this
data. If the rows are empty, say so plainly instead of guessing."""
    return _call_gemini(prompt)


def _is_safe_select(sql):
    sql_stripped = sql.strip().rstrip(';')
    if ';' in sql_stripped:
        return False  # no stacked statements
    if not re.match(r'^\s*SELECT\b', sql_stripped, re.IGNORECASE):
        return False
    if FORBIDDEN_KEYWORDS.search(sql_stripped):
        return False
    return True


def _fallback_answer(question):
    """Rule-based fallback when Gemini isn't available (no key, or API call failed)."""
    q = question.lower().strip()

    # Small talk: only treat as a greeting if there's no food-related topic in the message
    if GREETING_WORDS.search(q) and not FOOD_TOPIC_WORDS.search(q):
        return ("Hi! I'm the HostelFeed assistant — ask me things like "
                "\"How many meals are available?\" or \"Any vegetarian meals?\" "
                "and I'll check the live database for you.")

    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    try:
        if 'vegetarian' in q or ('veg' in q and 'non-veg' not in q):
            rows = conn.execute(
                "SELECT food_name FROM requests WHERE status='pending' AND "
                "food_name NOT LIKE '%chicken%' AND food_name NOT LIKE '%egg%' AND food_name NOT LIKE '%meat%'"
            ).fetchall()
            if not rows:
                return "No pending items match a vegetarian filter right now."
            return "Pending items that look vegetarian: " + ', '.join(r['food_name'] for r in rows[:8]) + "."
        if ('how many' in q or 'available' in q or 'how much' in q) and ('meal' in q or 'food' in q or 'available' in q):
            rows = conn.execute(
                "SELECT food_name, quantity FROM requests WHERE status='pending'"
            ).fetchall()
            if not rows:
                return "There are no pending surplus food requests right now."
            total = sum(r['quantity'] for r in rows)
            items = ', '.join(f"{r['food_name']} ({r['quantity']}kg)" for r in rows[:5])
            return f"There's {total:.1f}kg of surplus food pending pickup right now: {items}."
        if FOOD_TOPIC_WORDS.search(q):
            rows = conn.execute(
                "SELECT food_name, quantity, status FROM requests ORDER BY id DESC LIMIT 5"
            ).fetchall()
            items = '; '.join(f"{r['food_name']} ({r['quantity']}kg, {r['status']})" for r in rows)
            return f"Here are the most recent entries: {items}." if items else "No requests logged yet."
        # Not a greeting, not food-related — be honest about scope instead of guessing
        return ("I can only answer questions about surplus food requests in HostelFeed "
                "(quantities, status, vegetarian options, recent activity). Try asking "
                "something like \"How many meals are available?\"")
    finally:
        conn.close()


def answer_question(question):
    """Returns (answer_text, debug_sql_or_none)."""
    q = question.lower().strip()

    # Handle greetings/small talk directly -- don't waste a Gemini call turning
    # "hi" into a SQL query, and don't let it fall through to a random DB dump.
    if GREETING_WORDS.search(q) and not FOOD_TOPIC_WORDS.search(q):
        return _fallback_answer(question), None

    if not GEMINI_API_KEY:
        return _fallback_answer(question) + " (offline mode — set a real GEMINI_API_KEY in .env for full AI answers)", None

    sql, err = _nl_to_sql(question)
    if err:
        return _fallback_answer(question) + f" (AI answer unavailable right now: {err} — check your GEMINI_API_KEY)", None
    if not sql or not _is_safe_select(sql):
        return _fallback_answer(question), None

    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    try:
        rows = [dict(r) for r in conn.execute(sql).fetchall()]
    except sqlite3.Error:
        return "I couldn't run that query safely — try rephrasing your question.", sql
    finally:
        conn.close()

    answer, err = _sql_to_answer(question, rows)
    if err or not answer:
        answer = _fallback_answer(question)
    return answer, sql