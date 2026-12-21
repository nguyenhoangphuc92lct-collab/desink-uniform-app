"""
DesInk Realtime Backend Server (zero external dependencies).
- Serves static files for index.html (Customer) and staff.html (Internal Staff/Admin)
- Persists shared state atomically to server-db.json
- Broadcasts live updates across ALL devices/tabs via Server-Sent Events (SSE)
"""

import json
import os
import queue
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.join(PROJECT_DIR, 'public')
DB_FILE = os.path.join(PROJECT_DIR, 'server-db.json')
HOST = '127.0.0.1'
PORT = int(os.environ.get('PORT', '8765'))

state_lock = threading.Lock()
clients_lock = threading.Lock()
sse_clients = []  # list[queue.Queue]

state_store = {
    'version': 0,
    'db': None,
    'updatedAt': None
}


def load_persisted_state():
    if os.path.exists(DB_FILE):
        try:
            with open(DB_FILE, 'r', encoding='utf-8') as f:
                data = json.load(f)
            if isinstance(data, dict) and 'db' in data:
                state_store['version'] = int(data.get('version', 1))
                state_store['db'] = data.get('db')
                state_store['updatedAt'] = data.get('updatedAt')
                print(f"[DesInk Server] Loaded server-db.json (version {state_store['version']})")
        except Exception as exc:
            print(f"[DesInk Server] Failed to read server-db.json: {exc}")


def persist_state():
    tmp_path = DB_FILE + '.tmp'
    with open(tmp_path, 'w', encoding='utf-8') as f:
        json.dump(state_store, f, ensure_ascii=False)
    os.replace(tmp_path, DB_FILE)


def broadcast_event(event_name, payload):
    msg = json.dumps(payload, ensure_ascii=False)
    with clients_lock:
        dead = []
        for q in sse_clients:
            try:
                q.put_nowait((event_name, msg))
            except Exception:
                dead.append(q)
        for q in dead:
            if q in sse_clients:
                sse_clients.remove(q)


class DesInkHandler(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, fmt, *args):
        # Suppress noisy polling/ping logs
        path = getattr(self, 'path', '')
        if path.startswith('/api/version'):
            return
        print(f"[HTTP] {self.address_string()} - {fmt % args}")

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        path = urlparse(getattr(self, 'path', '')).path.lower()
        if path.endswith(('.html', '.js', '.css')) or path in ('/', ''):
            self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
            self.send_header('Pragma', 'no-cache')
        super().end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == '/api/version':
            with state_lock:
                ver = state_store['version']
            return self.send_json(200, {'version': ver, 'ts': time.time()})

        if path == '/api/state':
            with state_lock:
                snap = {
                    'version': state_store['version'],
                    'db': state_store['db'],
                    'updatedAt': state_store['updatedAt']
                }
            return self.send_json(200, snap)

        if path == '/api/events':
            return self.handle_sse()

        if path == '/server-db.json' or path.endswith('.py'):
            self.send_response(403)
            self.send_header('Content-Length', '0')
            self.end_headers()
            return

        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != '/api/state':
            return self.send_json(404, {'ok': False, 'error': 'Not found'})

        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            length = 0

        if length <= 0 or length > 25 * 1024 * 1024:
            return self.send_json(400, {'ok': False, 'error': 'Invalid payload size'})

        raw = self.rfile.read(length)
        try:
            body = json.loads(raw.decode('utf-8'))
        except Exception:
            return self.send_json(400, {'ok': False, 'error': 'Invalid JSON'})

        new_db = body.get('db')
        if not isinstance(new_db, dict) or not isinstance(new_db.get('users'), list):
            return self.send_json(400, {'ok': False, 'error': 'Invalid db structure'})

        client_id = str(body.get('clientId') or '')
        event_label = str(body.get('eventLabel') or 'Cập nhật dữ liệu hệ thống').strip()
        ts = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())

        with state_lock:
            state_store['version'] += 1
            state_store['db'] = new_db
            state_store['updatedAt'] = ts
            persist_state()
            new_version = state_store['version']

        broadcast_event('state_update', {
            'version': new_version,
            'clientId': client_id,
            'eventLabel': event_label,
            'ts': ts
        })

        return self.send_json(200, {'ok': True, 'version': new_version, 'updatedAt': ts})

    def _write_sse_chunk(self, raw_bytes):
        header = f"{len(raw_bytes):X}\r\n".encode('ascii')
        self.wfile.write(header + raw_bytes + b"\r\n")
        self.wfile.flush()

    def handle_sse(self):
        q = queue.Queue(maxsize=100)
        with clients_lock:
            sse_clients.append(q)

        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream; charset=utf-8')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Connection', 'keep-alive')
        self.send_header('Transfer-Encoding', 'chunked')
        self.send_header('X-Accel-Buffering', 'no')
        self.end_headers()

        try:
            with state_lock:
                ver = state_store['version']
            hello = (":" + (" " * 2048) + "\n\n" + f"event: connected\ndata: {json.dumps({'version': ver})}\n\n").encode('utf-8')
            self._write_sse_chunk(hello)

            while True:
                try:
                    event_name, data_str = q.get(timeout=15)
                    chunk = f"event: {event_name}\ndata: {data_str}\n\n".encode('utf-8')
                except queue.Empty:
                    chunk = b": ping\n\n"
                self._write_sse_chunk(chunk)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
            pass
        finally:
            with clients_lock:
                if q in sse_clients:
                    sse_clients.remove(q)


def main():
    load_persisted_state()
    server = ThreadingHTTPServer((HOST, PORT), DesInkHandler)
    print(f"[DesInk Server] Realtime server running on http://{HOST}:{PORT}")
    print(f"[DesInk Server] Serving directory: {BASE_DIR}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[DesInk Server] Shutting down...")
        server.server_close()


if __name__ == '__main__':
    main()
