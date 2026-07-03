from flask import Flask, request, jsonify, session, send_from_directory
from flask_cors import CORS
import sqlite3, os, base64, hashlib
from datetime import datetime, timedelta
import ai_chat
import demand_forecast

app = Flask(__name__, static_folder='static', static_url_path='')
app.secret_key = 'hostelfeed-secret-2026'
CORS(app, supports_credentials=True)

DB = 'hostelfeed.db'

# ── DB SETUP ──────────────────────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()

    c.execute('''CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        name TEXT NOT NULL
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS ngos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        city TEXT NOT NULL,
        active INTEGER DEFAULT 1
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        food_name TEXT NOT NULL,
        quantity REAL NOT NULL,
        quality TEXT NOT NULL,
        notes TEXT,
        deadline TEXT,
        photo TEXT,
        status TEXT DEFAULT 'pending',
        ngo_note TEXT,
        logged_by TEXT NOT NULL,
        created_at TEXT NOT NULL
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS timeline (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        request_id INTEGER NOT NULL,
        icon TEXT,
        label TEXT NOT NULL,
        event_time TEXT NOT NULL,
        done INTEGER DEFAULT 0,
        FOREIGN KEY(request_id) REFERENCES requests(id)
    )''')

    # Seed users
    def add_user(username, password, role, name):
        pw = hashlib.sha256(password.encode()).hexdigest()
        try:
            c.execute('INSERT INTO users (username,password,role,name) VALUES (?,?,?,?)',
                      (username, pw, role, name))
        except: pass

    add_user('manager', '1234', 'manager', 'Ravi Kumar')
    add_user('ngo',     '1234', 'ngo',     'FeedIndia NGO')
    add_user('admin',   '1234', 'admin',   'Dr. Priya (Warden)')

    # Seed NGOs
    for ngo in [
        ('FeedIndia Foundation', 'feedindia@example.com', 'Chennai'),
        ('HungerFree Trust',     'hft@example.com',       'Vellore'),
        ('Annadan Society',      'annadan@example.com',   'Chennai'),
    ]:
        try:
            c.execute('INSERT INTO ngos (name,email,city) VALUES (?,?,?)', ngo)
        except: pass

    conn.commit()
    conn.close()

# ── AUTH ──────────────────────────────────────────────────────────────────
@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    pw = hashlib.sha256(str(data.get('password','')).encode()).hexdigest()
    conn = get_db()
    user = conn.execute('SELECT * FROM users WHERE username=? AND password=?',
                        (data.get('username','').lower(), pw)).fetchone()
    conn.close()
    if not user:
        return jsonify({'ok': False, 'message': 'Invalid credentials'}), 401
    session['user'] = dict(user)
    return jsonify({'ok': True, 'user': {
        'username': user['username'],
        'role': user['role'],
        'name': user['name'],
    }})

@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'ok': True})

@app.route('/api/me')
def me():
    user = session.get('user')
    if not user:
        return jsonify({'ok': False}), 401
    return jsonify({'ok': True, 'user': {
        'username': user['username'],
        'role': user['role'],
        'name': user['name'],
    }})

def require_login():
    return session.get('user')

def require_role(*roles):
    """Returns the user dict if logged in AND their role is in `roles`, else None."""
    user = session.get('user')
    if not user or user['role'] not in roles:
        return None
    return user

# ── REQUESTS ──────────────────────────────────────────────────────────────
@app.route('/api/requests', methods=['GET'])
def get_requests():
    user = require_login()
    if not user: return jsonify({'ok': False}), 401
    conn = get_db()
    rows = conn.execute('SELECT * FROM requests ORDER BY id DESC').fetchall()
    result = []
    for r in rows:
        tl = conn.execute('SELECT * FROM timeline WHERE request_id=? ORDER BY id',
                          (r['id'],)).fetchall()
        result.append({**dict(r), 'timeline': [dict(t) for t in tl]})
    conn.close()
    return jsonify({'ok': True, 'requests': result})

@app.route('/api/requests', methods=['POST'])
def create_request():
    user = require_login()
    if not user: return jsonify({'ok': False}), 401
    data = request.json
    name  = data.get('food_name', '').strip()
    qty   = float(data.get('quantity', 0))
    qual  = data.get('quality', '')
    notes = data.get('notes', '')
    dl    = data.get('deadline', '')
    photo = data.get('photo', '')  # base64 string

    if not name:
        return jsonify({'ok': False, 'message': 'Food name is required'}), 400
    if qty <= 0:
        return jsonify({'ok': False, 'message': 'Quantity must be > 0'}), 400
    if qual not in ('Good', 'Acceptable', 'Poor'):
        return jsonify({'ok': False, 'message': 'Invalid quality status'}), 400

    now = datetime.now().strftime('%Y-%m-%d %H:%M')
    conn = get_db()
    cur = conn.execute(
        'INSERT INTO requests (food_name,quantity,quality,notes,deadline,photo,logged_by,created_at) VALUES (?,?,?,?,?,?,?,?)',
        (name, qty, qual, notes, dl, photo, user['username'], now)
    )
    rid = cur.lastrowid

    # Timeline
    ngo_count = conn.execute('SELECT COUNT(*) FROM ngos WHERE active=1').fetchone()[0]
    events = [
        ('📝', f'Logged by {user["name"]}', now, 1),
        ('🔔', f'{ngo_count} NGO(s) Notified', now, 1),
        ('⏳', 'Awaiting NGO Response', '—', 0),
        ('📦', 'Collected by NGO', '—', 0),
    ]
    for icon, label, t, done in events:
        conn.execute('INSERT INTO timeline (request_id,icon,label,event_time,done) VALUES (?,?,?,?,?)',
                     (rid, icon, label, t, done))
    conn.commit()
    conn.close()
    return jsonify({'ok': True, 'id': rid})

@app.route('/api/requests/<int:rid>/accept', methods=['POST'])
def accept_request(rid):
    user = require_role('ngo')
    if not user: return jsonify({'ok': False}), 403
    now = datetime.now().strftime('%Y-%m-%d %H:%M')
    conn = get_db()
    conn.execute("UPDATE requests SET status='accepted' WHERE id=?", (rid,))
    conn.execute("UPDATE timeline SET icon='✅', label='NGO Accepted', event_time=?, done=1 WHERE request_id=? AND label LIKE '%Awaiting%'",
                 (now, rid))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})

@app.route('/api/requests/<int:rid>/reject', methods=['POST'])
def reject_request(rid):
    user = require_role('ngo')
    if not user: return jsonify({'ok': False}), 403
    data = request.json
    reason = data.get('reason', '').strip()
    if not reason:
        return jsonify({'ok': False, 'message': 'Reason required'}), 400
    now = datetime.now().strftime('%Y-%m-%d %H:%M')
    conn = get_db()
    conn.execute("UPDATE requests SET status='rejected', ngo_note=? WHERE id=?", (reason, rid))
    conn.execute("UPDATE timeline SET icon='❌', label='NGO Rejected', event_time=?, done=1 WHERE request_id=? AND label LIKE '%Awaiting%'",
                 (now, rid))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})

@app.route('/api/requests/<int:rid>/collect', methods=['POST'])
def collect_request(rid):
    user = require_role('ngo')
    if not user: return jsonify({'ok': False}), 403
    now = datetime.now().strftime('%Y-%m-%d %H:%M')
    conn = get_db()
    conn.execute("UPDATE requests SET status='collected' WHERE id=?", (rid,))
    conn.execute("UPDATE timeline SET icon='📦', label='Collected by NGO', event_time=?, done=1 WHERE request_id=? AND label LIKE '%Collected%'",
                 (now, rid))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})

# ── NGOs ──────────────────────────────────────────────────────────────────
@app.route('/api/ngos', methods=['GET'])
def get_ngos():
    user = require_login()
    if not user: return jsonify({'ok': False}), 401
    conn = get_db()
    ngos = conn.execute('SELECT * FROM ngos').fetchall()
    conn.close()
    return jsonify({'ok': True, 'ngos': [dict(n) for n in ngos]})

@app.route('/api/ngos', methods=['POST'])
def add_ngo():
    user = require_login()
    if not user or user['role'] != 'admin': return jsonify({'ok': False}), 403
    data = request.json
    name  = data.get('name', '').strip()
    email = data.get('email', '').strip()
    city  = data.get('city', '').strip()
    if not name or not email:
        return jsonify({'ok': False, 'message': 'Name and email required'}), 400
    conn = get_db()
    conn.execute('INSERT INTO ngos (name,email,city) VALUES (?,?,?)', (name, email, city or 'N/A'))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})

# ── STATS ─────────────────────────────────────────────────────────────────
@app.route('/api/stats')
def stats():
    user = require_login()
    if not user: return jsonify({'ok': False}), 401
    conn = get_db()
    total    = conn.execute('SELECT COUNT(*) FROM requests').fetchone()[0]
    pending  = conn.execute("SELECT COUNT(*) FROM requests WHERE status='pending'").fetchone()[0]
    collected= conn.execute("SELECT COUNT(*) FROM requests WHERE status='collected'").fetchone()[0]
    kg       = conn.execute('SELECT COALESCE(SUM(quantity),0) FROM requests').fetchone()[0]
    ngos     = conn.execute('SELECT COUNT(*) FROM ngos WHERE active=1').fetchone()[0]
    conn.close()
    return jsonify({'ok':True,'total':total,'pending':pending,'collected':collected,'kg':round(kg,1),'ngos':ngos})

# ── AI CHATBOT (NGO asks questions about available food) ───────────────────
@app.route('/api/chat', methods=['POST'])
def chat():
    user = require_role('ngo', 'admin')
    if not user: return jsonify({'ok': False}), 403
    data = request.json or {}
    question = (data.get('message') or '').strip()
    if not question:
        return jsonify({'ok': False, 'message': 'Message is required'}), 400
    if len(question) > 500:
        return jsonify({'ok': False, 'message': 'Message too long'}), 400
    answer, debug_sql = ai_chat.answer_question(question)
    return jsonify({'ok': True, 'answer': answer, 'sql': debug_sql})

# ── DEMAND FORECAST (predict tomorrow's meal counts) ────────────────────────
@app.route('/api/demand-forecast', methods=['GET'])
def demand_forecast_endpoint():
    user = require_role('manager', 'admin')
    if not user: return jsonify({'ok': False}), 403
    weather = request.args.get('weather', 'clear')
    is_holiday = request.args.get('is_holiday', '0') == '1'
    tomorrow = datetime.now() + timedelta(days=1)
    preds = demand_forecast.predict_for_date(tomorrow, is_holiday=is_holiday, weather=weather)
    return jsonify({
        'ok': True,
        'date': tomorrow.strftime('%Y-%m-%d'),
        'day_name': tomorrow.strftime('%A'),
        'weather': weather,
        'is_holiday': is_holiday,
        'predictions': preds,
        'note': 'Model trained on synthetic demand data (no historical mess records yet).',
    })

# ── SERVE FRONTEND ────────────────────────────────────────────────────────
@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

if __name__ == '__main__':
    init_db()
    print("\n✅  HostelFeed is running!")
    print("🌐  Open http://localhost:5000 in your browser\n")
    app.run(debug=True, port=5000)
