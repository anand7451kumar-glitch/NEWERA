
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from datetime import datetime
from urllib.parse import urlparse
import json
import threading

HOST = "127.0.0.1"
PORT = 8080

server_started = datetime.now()
request_count = 0
lock = threading.Lock()


HTML = """
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TINYHOST</title>
<style>
* { box-sizing: border-box; }
body {
    margin: 0;
    background: #090d18;
    color: #e8edf8;
    font-family: -apple-system, sans-serif;
    padding: 50px 20px;
}
main { max-width: 850px; margin: auto; }
h1 { font-size: 48px; letter-spacing: 5px; }
.accent { color: #6ee7b7; }
p { color: #9ba9c3; line-height: 1.7; }
.card {
    background: #121a2a;
    border: 1px solid #26334a;
    padding: 22px;
    border-radius: 14px;
    margin: 18px 0;
}
button {
    background: #6ee7b7;
    color: #07120f;
    border: 0;
    padding: 12px 18px;
    border-radius: 8px;
    font-weight: bold;
    cursor: pointer;
}
pre {
    white-space: pre-wrap;
    color: #6ee7b7;
    overflow-wrap: anywhere;
}
small { color: #7586a3; }
</style>
</head>
<body>
<main>
    <small>YOUR FIRST SELF-HOSTED WEB SERVER</small>
    <h1>TINY<span class="accent">HOST</span></h1>
    <p>
      A real HTTP server running on your own machine.
      Your browser is the client. Python is the server.
    </p>

    <div class="card">
        <h2>Server status</h2>
        <p class="accent">● ONLINE</p>
        <p>Address: 127.0.0.1:8080</p>
        <button onclick="checkStatus()">CHECK API</button>
        <pre id="status">Waiting for request...</pre>
    </div>

    <div class="card">
        <h2>Send a message</h2>
        <p>Send your own data to the Python server.</p>
        <input id="message" placeholder="Type something..."
          style="padding:12px;width:70%;max-width:350px">
        <button onclick="sendMessage()">SEND</button>
        <pre id="reply"></pre>
    </div>

    <div class="card">
        <h2>How it works</h2>
        <p>Browser → HTTP request → Python server → HTTP response</p>
        <small>Built with Python's standard library. No dependencies.</small>
    </div>
</main>

<script>
async function checkStatus() {
    const response = await fetch('/api/status');
    const data = await response.json();
    document.getElementById('status').textContent =
        JSON.stringify(data, null, 2);
}

async function sendMessage() {
    const message = document.getElementById('message').value;
    const response = await fetch('/api/echo', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message})
    });
    const data = await response.json();
    document.getElementById('reply').textContent =
        JSON.stringify(data, null, 2);
}
</script>
</body>
</html>
"""


class TinyHost(BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        pass

    def respond(self, status, body, content_type="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Access-Control-Allow-Origin", "null")
        self.send_header("X-Powered-By", "TINYHOST")
        self.end_headers()
        self.wfile.write(body.encode("utf-8"))

    def json_response(self, status, data):
        body = json.dumps(data, indent=2)
        self.respond(status, body)

    def do_GET(self):
        global request_count

        with lock:
            request_count += 1
            current = request_count

        path = urlparse(self.path).path

        print(f"[{datetime.now():%H:%M:%S}] GET {path}")

        if path == "/":
            self.respond(200, HTML, "text/html; charset=utf-8")

        elif path == "/api/status":
            uptime = datetime.now() - server_started

            self.json_response(200, {
                "server": "TINYHOST",
                "status": "online",
                "requests": current,
                "uptime_seconds": round(uptime.total_seconds(), 2),
                "time": datetime.now().isoformat()
            })

        elif path == "/api/hello":
            self.json_response(200, {
                "message": "Hello from your own Python server!"
            })

        else:
            self.json_response(404, {
                "error": "404 - Route not found",
                "requested_path": path
            })

    def do_POST(self):
        global request_count

        with lock:
            request_count += 1

        path = urlparse(self.path).path
        print(f"[{datetime.now():%H:%M:%S}] POST {path}")

        if path != "/api/echo":
            self.json_response(404, {"error": "Route not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", 0))

            if length > 10000:
                self.json_response(413, {"error": "Request too large"})
                return

            raw = self.rfile.read(length)
            data = json.loads(raw.decode("utf-8"))

            if not isinstance(data, dict):
                raise ValueError("Expected a JSON object")

            self.json_response(200, {
                "received": data,
                "server_message": "Your message reached Python!"
            })

        except (ValueError, UnicodeDecodeError, json.JSONDecodeError):
            self.json_response(400, {"error": "Invalid JSON request"})


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), TinyHost)

    print("=" * 42)
    print("          TINYHOST IS RUNNING")
    print("=" * 42)
    print(f"Website: http://{HOST}:{PORT}")
    print("Press CTRL+C to stop the server.")
    print("=" * 42)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down TINYHOST...")
    finally:
        server.server_close()
        print("Server stopped.")
