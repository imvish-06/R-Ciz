import os
import base64
import sqlite3
import math
from datetime import datetime

from flask import Flask, request, jsonify, send_from_directory, send_file


def get_db_path() -> str:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(base_dir, 'rciz_web.db')


def get_uploads_dir() -> str:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    uploads = os.path.join(base_dir, 'uploads')
    os.makedirs(uploads, exist_ok=True)
    return uploads


def get_conn():
    conn = sqlite3.connect(get_db_path())
    conn.row_factory = sqlite3.Row
    return conn


def ensure_schema():
    conn = get_conn()
    cur = conn.cursor()

    cur.execute(
        '''CREATE TABLE IF NOT EXISTS reports (
            id TEXT PRIMARY KEY,
            title TEXT,
            description TEXT,
            lat REAL,
            lng REAL,
            image_path TEXT,
            image_base64 TEXT,
            audio_path TEXT,
            audio_base64 TEXT,
            category TEXT,
            confidence REAL,
            ml_predictions TEXT,
            status TEXT DEFAULT 'pending',
            priority TEXT DEFAULT 'low',
            department TEXT,
            assigned_to TEXT,
            notes TEXT,
            report_source TEXT DEFAULT 'citizen',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )'''
    )

    cur.execute(
        '''CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            report_id TEXT,
            department TEXT,
            user_id TEXT,
            message TEXT,
            priority TEXT DEFAULT 'medium',
            read_at TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )'''
    )

    cur.execute(
        '''CREATE TABLE IF NOT EXISTS category_mapping (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT UNIQUE NOT NULL,
            department TEXT NOT NULL,
            priority_level TEXT NOT NULL,
            description TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )'''
    )

    # seed departments via mapping rows
    mappings = [
        ('garbage_overflow', 'Cleanliness', 'medium', 'Garbage collection and waste management'),
        ('water_leak', 'Water & Sewerage', 'high', 'Water supply and leaks'),
        ('drainage_issue', 'Water & Sewerage', 'high', 'Drainage and sewerage problems'),
        ('streetlight_broken', 'Electricity & Streetlights', 'medium', 'Street lighting and power issues'),
        ('pothole', 'Roads & Transport', 'high', 'Road surface and pothole issues'),
        ('road_damage', 'Roads & Transport', 'high', 'Road damage and maintenance'),
        ('traffic_signal', 'Roads & Transport', 'medium', 'Traffic signal and control issues'),
        ('street_sign_damage', 'Roads & Transport', 'low', 'Street signage problems'),
        ('sidewalk_damage', 'Roads & Transport', 'medium', 'Sidewalk and pedestrian path issues'),
        ('other', 'Uncategorized', 'low', 'Issues requiring further categorization')
    ]
    for cat, dept, prio, desc in mappings:
        cur.execute(
            'INSERT OR IGNORE INTO category_mapping(category, department, priority_level, description) VALUES (?,?,?,?)',
            (cat, dept, prio, desc)
        )

    # Ensure audio columns exist for older DBs
    try:
        cur.execute('ALTER TABLE reports ADD COLUMN audio_path TEXT')
    except Exception:
        pass
    try:
        cur.execute('ALTER TABLE reports ADD COLUMN audio_base64 TEXT')
    except Exception:
        pass

    conn.commit()
    conn.close()


def classify_issue(description: str, image_base64: str):
    """Uses local classifier for civic issue classification."""
    try:
        from local_classifier import classify_issue_local
        return classify_issue_local(description, image_base64)
    except Exception as e:
        print(f"Local classification error: {e}")
        return {
            'category': 'other',
            'confidence': 0.0,
            'department': 'Uncategorized',
            'priority': 'low',
            'top_predictions': []
        }


# Serve the web app statically from the web/ directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.normpath(os.path.join(BASE_DIR, '..', '..', 'web'))

# Create Flask app with proper static file configuration
app = Flask(__name__, 
           static_folder=WEB_DIR, 
           static_url_path='',
           template_folder=WEB_DIR)


@app.after_request
def add_cors_headers(resp):
    resp.headers['Access-Control-Allow-Origin'] = '*'
    resp.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    resp.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,DELETE,OPTIONS'
    return resp


@app.route('/uploads/<path:filename>')
def serve_upload(filename):
    return send_from_directory(get_uploads_dir(), filename, as_attachment=False)


@app.route('/')
def serve_index():
    return send_from_directory(WEB_DIR, 'index.html')


@app.route('/<path:filename>')
def serve_static(filename):
    # Try to serve the file, fallback to index.html for SPA routing
    try:
        return send_from_directory(WEB_DIR, filename)
    except:
        return send_from_directory(WEB_DIR, 'index.html')


@app.route('/reports', methods=['GET'])
def get_reports():
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute('SELECT * FROM reports ORDER BY created_at DESC LIMIT 100')
    rows = cur.fetchall()
    conn.close()

    base = request.host_url.rstrip('/')
    out = []
    for r in rows:
        d = dict(r)
        if d.get('image_path'):
            filename = os.path.basename(d['image_path'])
            d['imageUrl'] = f"{base}/uploads/{filename}"
        else:
            d['imageUrl'] = None
        if d.get('audio_path'):
            afn = os.path.basename(d['audio_path'])
            d['audioUrl'] = f"{base}/uploads/{afn}"
        else:
            d['audioUrl'] = None
        out.append(d)
    return jsonify(out)


@app.route('/reports/<rid>', methods=['GET'])
def get_report(rid):
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute('SELECT * FROM reports WHERE id = ?', (rid,))
    row = cur.fetchone()
    conn.close()
    if not row:
        return jsonify({'ok': False, 'error': 'Not found'}), 404
    d = dict(row)
    if d.get('image_path'):
        filename = os.path.basename(d['image_path'])
        d['imageUrl'] = f"{request.host_url.rstrip('/')}/uploads/{filename}"
    else:
        d['imageUrl'] = None
    if d.get('audio_path'):
        afn = os.path.basename(d['audio_path'])
        d['audioUrl'] = f"{request.host_url.rstrip('/')}/uploads/{afn}"
    else:
        d['audioUrl'] = None
    return jsonify(d)


@app.route('/reports', methods=['POST'])
def create_report():
    ensure_schema()
    data = request.get_json(force=True, silent=True) or {}
    rid = data.get('id')
    if not rid:
        return jsonify({'ok': False, 'error': 'id required'}), 400

    title = data.get('title')
    description = data.get('description')
    coords = data.get('coords') or {}
    image_base64 = data.get('imageBase64')
    audio_base64 = data.get('audioBase64')

    image_path = None
    if isinstance(image_base64, str) and image_base64.startswith('data:'):
        try:
            comma = image_base64.find(',')
            meta = image_base64[5:comma]
            ext = 'png' if 'image/png' in meta else ('jpg' if 'image/jpeg' in meta else 'bin')
            payload = image_base64[comma + 1:]
            buf = base64.b64decode(payload)
            image_path = os.path.join(get_uploads_dir(), f"{rid}.{ext}")
            with open(image_path, 'wb') as f:
                f.write(buf)
        except Exception:
            image_path = None

    # optional: store audio if provided
    audio_path = None
    if isinstance(audio_base64, str) and audio_base64.startswith('data:'):
        try:
            comma = audio_base64.find(',')
            meta = audio_base64[5:comma]
            # default to webm for browser recordings
            ext = 'webm'
            if 'audio/mpeg' in meta or 'audio/mp3' in meta:
                ext = 'mp3'
            elif 'audio/wav' in meta:
                ext = 'wav'
            payload = audio_base64[comma + 1:]
            buf = base64.b64decode(payload)
            audio_path = os.path.join(get_uploads_dir(), f"{rid}.{ext}")
            with open(audio_path, 'wb') as f:
                f.write(buf)
        except Exception:
            audio_path = None

    # classify using local classifier
    classification = classify_issue(description, image_base64)
    category = classification.get('category', 'other')
    confidence = classification.get('confidence', 0.0)
    predictions = classification.get('top_predictions', [])
    department = classification.get('department', 'Uncategorized')
    base_priority = classification.get('priority', 'low')

    # Debug logging
    print(f"DEBUG: Classification result: {classification}")
    print(f"DEBUG: Category: {category}")
    print(f"DEBUG: Department: {department}")
    print(f"DEBUG: Priority: {base_priority}")

    # Get database connection
    conn = get_conn()
    cur = conn.cursor()

    # first-come-first-serve queue per department
    cur.execute("SELECT COUNT(*) AS c FROM reports WHERE department = ? AND status = 'pending'", (department,))
    row = cur.fetchone()
    queue_pos = (row['c'] if row else 0) + 1
    if queue_pos == 1:
        final_priority = 'urgent'
    elif queue_pos <= 3:
        final_priority = 'high'
    elif queue_pos <= 10:
        final_priority = 'medium'
    else:
        final_priority = 'low'

    now = datetime.utcnow().isoformat()
    cur.execute(
        '''INSERT OR IGNORE INTO reports(
               id,title,description,lat,lng,image_path,image_base64,audio_path,audio_base64,category,confidence,ml_predictions,
               department,priority,status,report_source,created_at,updated_at
           ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)''',
        (
            rid,
            title,
            description,
            (coords or {}).get('lat'),
            (coords or {}).get('lng'),
            image_path,
            image_base64,
            audio_path,
            audio_base64,
            category,
            confidence,
            None if predictions is None else str(predictions),
            department,
            final_priority or base_priority,
            'pending',
            'citizen',
            now,
            now
        )
    )

    # notifications (best-effort)
    try:
        cur.execute(
            'INSERT INTO notifications(report_id, department, message, priority) VALUES (?,?,?,?)',
            (rid, department, f"New {category} issue reported: {title or 'Untitled Report'}", final_priority)
        )
    except Exception:
        pass

    conn.commit()
    conn.close()

    return jsonify({'ok': True, 'id': rid, 'category': category, 'department': department, 'priority': final_priority})


# -------------------- Municipal endpoints --------------------

@app.route('/municipal/stats/departments', methods=['GET'])
def municipal_stats_departments():
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    # get list of departments from mapping
    cur.execute('SELECT DISTINCT department FROM category_mapping')
    depts = [r['department'] for r in cur.fetchall()]
    if 'Uncategorized' not in depts:
        depts.append('Uncategorized')

    stats = {}
    for dept in depts:
        cur.execute("SELECT \
                        COUNT(*) AS total, \
                        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, \
                        SUM(CASE WHEN status='in_progress' THEN 1 ELSE 0 END) AS in_progress, \
                        SUM(CASE WHEN status='resolved' THEN 1 ELSE 0 END) AS resolved, \
                        SUM(CASE WHEN status='closed' THEN 1 ELSE 0 END) AS closed \
                     FROM reports WHERE COALESCE(department,'Uncategorized') = ?", (dept,))
        r = cur.fetchone()
        stats[dept] = {
            'total': r['total'] or 0,
            'pending': r['pending'] or 0,
            'in_progress': r['in_progress'] or 0,
            'resolved': r['resolved'] or 0,
            'closed': r['closed'] or 0,
        }
    conn.close()
    return jsonify(stats)


@app.route('/municipal/reports/priority-queue', methods=['GET'])
def municipal_priority_queue():
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT * FROM reports WHERE status IN ('pending','in_progress')")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()

    # Order by priority level then created_at
    priority_rank = {'urgent': 1, 'high': 2, 'medium': 3, 'low': 4}
    rows.sort(key=lambda r: (priority_rank.get(r.get('priority'), 5), r.get('created_at') or ''))

    base = request.host_url.rstrip('/')
    for d in rows:
        d['imageUrl'] = f"{base}/uploads/{os.path.basename(d['image_path'])}" if d.get('image_path') else None
        d['audioUrl'] = f"{base}/uploads/{os.path.basename(d['audio_path'])}" if d.get('audio_path') else None
    return jsonify(rows)


@app.route('/municipal/reports/department/<dept>', methods=['GET'])
def municipal_reports_by_department(dept):
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT * FROM reports WHERE COALESCE(department,'Uncategorized') = ? ORDER BY created_at DESC", (dept,))
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    base = request.host_url.rstrip('/')
    for d in rows:
        d['imageUrl'] = f"{base}/uploads/{os.path.basename(d['image_path'])}" if d.get('image_path') else None
        d['audioUrl'] = f"{base}/uploads/{os.path.basename(d['audio_path'])}" if d.get('audio_path') else None
    return jsonify(rows)


@app.route('/municipal/reports/<rid>/status', methods=['PUT'])
def municipal_update_status(rid):
    ensure_schema()
    data = request.get_json(force=True, silent=True) or {}
    status = data.get('status')
    notes = data.get('notes')
    assigned_to = data.get('assigned_to')
    now = datetime.utcnow().isoformat()

    conn = get_conn()
    cur = conn.cursor()
    
    # Get current report details
    cur.execute("SELECT * FROM reports WHERE id = ?", (rid,))
    report = cur.fetchone()
    if not report:
        conn.close()
        return jsonify({'ok': False, 'error': 'Report not found'}), 404
    
    # Update report status
    cur.execute("UPDATE reports SET status = ?, notes = ?, assigned_to = ?, updated_at = ? WHERE id = ?", (status, notes, assigned_to, now, rid))
    
    # Create notification for citizen
    status_messages = {
        'pending': 'Your report has been received and is pending review',
        'in_progress': 'Your report is now being worked on by our team',
        'resolved': 'Your report has been resolved! Thank you for your patience',
        'closed': 'Your report has been closed. If you have any concerns, please contact us'
    }
    
    message = status_messages.get(status, f'Your report status has been updated to {status}')
    if notes:
        message += f'. Notes: {notes}'
    
    # Create citizen notification
    cur.execute(
        'INSERT INTO notifications(report_id, user_id, message, priority) VALUES (?,?,?,?)',
        (rid, 'citizen', message, 'medium')
    )
    
    conn.commit()
    conn.close()
    return jsonify({'ok': True, 'message': 'Status updated and citizen notified'})


@app.route('/municipal/notifications', methods=['GET'])
def municipal_notifications():
    ensure_schema()
    unread_only = request.args.get('unread_only') == 'true'
    conn = get_conn()
    cur = conn.cursor()
    if unread_only:
        cur.execute("SELECT * FROM notifications WHERE read_at IS NULL ORDER BY created_at DESC")
    else:
        cur.execute("SELECT * FROM notifications ORDER BY created_at DESC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return jsonify(rows)


@app.route('/municipal/notifications/<int:nid>/read', methods=['PUT'])
def municipal_mark_notification_read(nid):
    ensure_schema()
    now = datetime.utcnow().isoformat()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("UPDATE notifications SET read_at = ? WHERE id = ?", (now, nid))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})


@app.route('/municipal/notifications/department', methods=['POST'])
def municipal_notify_department():
    ensure_schema()
    data = request.get_json(force=True, silent=True) or {}
    department = data.get('department')
    report_id = data.get('reportId')
    message = data.get('message')
    priority = data.get('priority') or 'medium'
    conn = get_conn()
    cur = conn.cursor()
    cur.execute('INSERT INTO notifications(report_id, department, message, priority) VALUES (?,?,?,?)', (report_id, department, message, priority))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})


@app.route('/municipal/notifications/user', methods=['POST'])
def municipal_notify_user():
    ensure_schema()
    data = request.get_json(force=True, silent=True) or {}
    report_id = data.get('reportId')
    user_id = data.get('userId') or 'user'
    message = data.get('message')
    conn = get_conn()
    cur = conn.cursor()
    cur.execute('INSERT INTO notifications(report_id, user_id, message) VALUES (?,?,?)', (report_id, user_id, message))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})


# -------------------- Citizen endpoints --------------------

@app.route('/citizen/notifications', methods=['GET'])
def citizen_notifications():
    ensure_schema()
    unread_only = request.args.get('unread_only') == 'true'
    conn = get_conn()
    cur = conn.cursor()
    if unread_only:
        cur.execute("SELECT * FROM notifications WHERE user_id = 'citizen' AND read_at IS NULL ORDER BY created_at DESC")
    else:
        cur.execute("SELECT * FROM notifications WHERE user_id = 'citizen' ORDER BY created_at DESC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return jsonify(rows)


@app.route('/citizen/notifications/<int:nid>/read', methods=['PUT'])
def citizen_mark_notification_read(nid):
    ensure_schema()
    now = datetime.utcnow().isoformat()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = 'citizen'", (now, nid))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})


@app.route('/citizen/reports/<rid>/status', methods=['GET'])
def citizen_get_report_status(rid):
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT id, status, notes, assigned_to, updated_at FROM reports WHERE id = ?", (rid,))
    row = cur.fetchone()
    conn.close()
    if not row:
        return jsonify({'ok': False, 'error': 'Report not found'}), 404
    return jsonify(dict(row))


# ==================== NGO PORTAL ENDPOINTS ====================

@app.route('/ngo/reports', methods=['GET'])
def ngo_reports():
    """Get all reports for NGO portal with optional location filtering"""
    ensure_schema()
    lat = request.args.get('lat', type=float)
    lng = request.args.get('lng', type=float)
    radius_km = request.args.get('radius', 10, type=float)  # Default 10km radius
    
    conn = get_conn()
    cur = conn.cursor()
    
    if lat and lng:
        # Filter by location if coordinates provided
        # Simple bounding box approximation for radius filtering
        # 1 degree ≈ 111km, so radius_km/111 gives us the degree range
        lat_range = radius_km / 111.0
        lng_range = radius_km / (111.0 * abs(math.cos(math.radians(lat))))
        
        cur.execute("""
            SELECT * FROM reports 
            WHERE lat BETWEEN ? AND ? 
            AND lng BETWEEN ? AND ?
            ORDER BY created_at DESC
        """, (lat - lat_range, lat + lat_range, lng - lng_range, lng + lng_range))
    else:
        # Get all reports if no location provided
        cur.execute("SELECT * FROM reports ORDER BY created_at DESC")
    
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return jsonify(rows)


@app.route('/ngo/reports/<rid>/status', methods=['PUT'])
def ngo_update_status(rid):
    """Update report status from NGO portal"""
    ensure_schema()
    data = request.get_json(force=True, silent=True) or {}
    status = data.get('status')
    notes = data.get('notes')
    assigned_to = data.get('assigned_to')
    now = datetime.utcnow().isoformat()

    conn = get_conn()
    cur = conn.cursor()
    
    # Get current report details
    cur.execute("SELECT * FROM reports WHERE id = ?", (rid,))
    report = cur.fetchone()
    if not report:
        conn.close()
        return jsonify({'ok': False, 'error': 'Report not found'}), 404
    
    # Update report status
    cur.execute("UPDATE reports SET status = ?, notes = ?, assigned_to = ?, updated_at = ? WHERE id = ?", 
                (status, notes, assigned_to, now, rid))
    
    # Create notification for citizen
    status_messages = {
        'pending': 'Your report has been received and is pending review',
        'in_progress': 'Your report is now being worked on by our NGO volunteers',
        'resolved': 'Your report has been resolved by NGO volunteers! Thank you for your patience',
        'closed': 'Your report has been closed. If you have any concerns, please contact us'
    }
    
    message = status_messages.get(status, f'Your report status has been updated to {status}')
    if notes:
        message += f'. Notes: {notes}'
    
    # Create citizen notification
    cur.execute(
        'INSERT INTO notifications(report_id, user_id, message, priority) VALUES (?,?,?,?)',
        (rid, 'citizen', message, 'medium')
    )
    
    conn.commit()
    conn.close()
    return jsonify({'ok': True, 'message': 'Status updated and citizen notified'})


@app.route('/ngo/stats', methods=['GET'])
def ngo_stats():
    """Get NGO portal statistics"""
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    
    # Total reports
    cur.execute("SELECT COUNT(*) as total FROM reports")
    total_reports = cur.fetchone()['total']
    
    # Reports by status
    cur.execute("SELECT status, COUNT(*) as count FROM reports GROUP BY status")
    status_counts = {row['status']: row['count'] for row in cur.fetchall()}
    
    # Reports by department
    cur.execute("SELECT department, COUNT(*) as count FROM reports GROUP BY department")
    dept_counts = {row['department']: row['count'] for row in cur.fetchall()}
    
    conn.close()
    
    return jsonify({
        'total_reports': total_reports,
        'status_counts': status_counts,
        'department_counts': dept_counts
    })


@app.route('/ngo/notifications', methods=['GET'])
def ngo_notifications():
    """Get notifications for NGO portal"""
    ensure_schema()
    unread_only = request.args.get('unread_only') == 'true'
    conn = get_conn()
    cur = conn.cursor()
    if unread_only:
        cur.execute("SELECT * FROM notifications WHERE read_at IS NULL ORDER BY created_at DESC")
    else:
        cur.execute("SELECT * FROM notifications ORDER BY created_at DESC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return jsonify(rows)


@app.route('/ngo/notifications/<int:nid>/read', methods=['PUT'])
def ngo_mark_notification_read(nid):
    """Mark NGO notification as read"""
    ensure_schema()
    now = datetime.utcnow().isoformat()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("UPDATE notifications SET read_at = ? WHERE id = ?", (now, nid))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})


# ==================== GOVERNMENT PORTAL ENDPOINTS ====================

@app.route('/government/performance', methods=['GET'])
def government_performance():
    """Get government performance metrics with department breakdown"""
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    
    # Get overall stats
    cur.execute("SELECT COUNT(*) as total FROM reports")
    total_reports = cur.fetchone()['total']
    
    cur.execute("SELECT COUNT(*) as resolved FROM reports WHERE status = 'resolved'")
    resolved_reports = cur.fetchone()['resolved']
    
    cur.execute("SELECT COUNT(*) as overdue FROM reports WHERE status IN ('pending', 'in_progress') AND created_at < datetime('now', '-3 days')")
    overdue_reports = cur.fetchone()['overdue']
    
    # Calculate average resolution time
    cur.execute("""
        SELECT AVG(julianday(updated_at) - julianday(created_at)) as avg_days 
        FROM reports 
        WHERE status = 'resolved' AND updated_at IS NOT NULL
    """)
    avg_resolution = cur.fetchone()['avg_days']
    
    # Get department breakdown
    cur.execute("""
        SELECT 
            department,
            COUNT(*) as total,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
            SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
            SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved,
            SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed,
            AVG(CASE WHEN status = 'resolved' AND updated_at IS NOT NULL 
                THEN julianday(updated_at) - julianday(created_at) 
                ELSE NULL END) as avg_resolution_days,
            SUM(CASE WHEN status IN ('pending', 'in_progress') AND created_at < datetime('now', '-3 days') 
                THEN 1 ELSE 0 END) as overdue
        FROM reports 
        GROUP BY department
        ORDER BY 
            CASE WHEN COUNT(*) > 0 THEN SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) * 100.0 / COUNT(*) ELSE 0 END DESC
    """)
    
    departments = []
    for row in cur.fetchall():
        dept = dict(row)
        dept['avg_resolution_days'] = dept['avg_resolution_days'] if dept['avg_resolution_days'] else 0
        departments.append(dept)
    
    conn.close()
    
    return jsonify({
        'overall': {
            'total_reports': total_reports,
            'resolved': resolved_reports,
            'overdue': overdue_reports,
            'avg_resolution_days': avg_resolution
        },
        'departments': departments
    })


@app.route('/government/major-issues', methods=['GET'])
def government_major_issues():
    """Get major issues requiring government attention"""
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    
    # Get high priority issues unresolved for more than 3 days
    cur.execute("""
        SELECT * FROM reports 
        WHERE priority IN ('urgent', 'high') 
        AND status IN ('pending', 'in_progress') 
        AND created_at < datetime('now', '-3 days')
        ORDER BY created_at ASC
    """)
    
    major_issues = [dict(row) for row in cur.fetchall()]
    conn.close()
    
    return jsonify(major_issues)


@app.route('/government/reports', methods=['GET'])
def government_reports():
    """Get all reports for government portal"""
    ensure_schema()
    conn = get_conn()
    cur = conn.cursor()
    
    # Get all reports with status counts
    cur.execute("""
        SELECT * FROM reports 
        ORDER BY created_at DESC
    """)
    
    reports = [dict(row) for row in cur.fetchall()]
    conn.close()
    
    return jsonify(reports)


@app.route('/government/notifications', methods=['GET'])
def government_notifications():
    """Get notifications for government portal"""
    ensure_schema()
    unread_only = request.args.get('unread_only') == 'true'
    conn = get_conn()
    cur = conn.cursor()
    if unread_only:
        cur.execute("SELECT * FROM notifications WHERE read_at IS NULL ORDER BY created_at DESC")
    else:
        cur.execute("SELECT * FROM notifications ORDER BY created_at DESC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return jsonify(rows)


@app.route('/government/notifications/<int:nid>/read', methods=['PUT'])
def government_mark_notification_read(nid):
    """Mark government notification as read"""
    ensure_schema()
    now = datetime.utcnow().isoformat()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("UPDATE notifications SET read_at = ? WHERE id = ?", (now, nid))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})


if __name__ == '__main__':
    ensure_schema()
    port = int(os.environ.get('PORT', '5001'))
    app.run(host='0.0.0.0', port=port, debug=False)


