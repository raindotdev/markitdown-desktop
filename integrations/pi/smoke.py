"""Exercise the real Pi extension against a loopback model stub, without credentials."""

import json
import os
import queue
import re
import shutil
import subprocess
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CALLS = []


class Model(BaseHTTPRequestHandler):
    def do_POST(self):
        request = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        CALLS.append(request)
        if len(CALLS) == 1:
            prompt = next(m["content"] for m in reversed(request["messages"]) if m["role"] == "user")
            if isinstance(prompt, list):
                prompt = "\n".join(block["text"] for block in prompt if block["type"] == "text")
            path = json.loads(re.search(r'at ("(?:[^"\\]|\\.)*")\. Read only', prompt)[1])
            delta = {"role": "assistant", "tool_calls": [{"index": 0, "id": "call_mdd", "type": "function", "function": {
                "name": "read", "arguments": json.dumps({"path": path})
            }}]}
            finish = "tool_calls"
        else:
            delta = {"role": "assistant", "content": "Smoke test complete."}
            finish = "stop"
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()
        for piece, reason in [(delta, None), ({}, finish)]:
            chunk = {"id": "mdd-smoke", "object": "chat.completion.chunk", "created": 1,
                     "model": "stub", "choices": [{"index": 0, "delta": piece, "finish_reason": reason}]}
            self.wfile.write(b"data: " + json.dumps(chunk).encode() + b"\n\n")
        self.wfile.write(b"data: [DONE]\n\n")

    def log_message(self, *_args):
        pass


def main():
    with tempfile.TemporaryDirectory() as temp, ThreadingHTTPServer(("127.0.0.1", 0), Model) as server:
        workspace = Path(temp)
        port = server.server_address[1]
        models = {"providers": {"local-smoke": {"baseUrl": f"http://127.0.0.1:{port}/v1",
                    "api": "openai-completions", "apiKey": "dummy", "models": [{"id": "stub"}]}}}
        (workspace / "models.json").write_text(json.dumps(models), encoding="utf-8")
        shutil.copyfile(ROOT / "tests/fixtures/sample.pdf", workspace / "sample with spaces.pdf")
        (workspace / "table.csv").write_text("name,value\nexample,3\n", encoding="utf-8")
        threading.Thread(target=server.serve_forever, daemon=True).start()
        binary = ROOT / "target/release" / ("mdd.exe" if os.name == "nt" else "mdd")
        args = ["pi", "--mode", "rpc", "--no-session", "--offline", "--no-extensions", "--no-skills",
                "--no-prompt-templates", "--no-context-files", "--no-mcp", "--no-approve", "--tools", "read",
                "--agent-dir", temp, "--provider", "local-smoke", "--model", "stub",
                "--extension", str(ROOT / "integrations/pi/mdd.ts")]
        env = {**os.environ, "MDD_BIN": str(binary), "TMPDIR": temp, "TEMP": temp, "TMP": temp,
               "NO_PROXY": "127.0.0.1,localhost", "no_proxy": "127.0.0.1,localhost"}
        proc = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, cwd=temp, env=env)
        records = queue.Queue()

        def receive():
            for line in proc.stdout:
                records.put(json.loads(line))
            records.put(None)

        def until(predicate):
            while True:
                record = records.get(timeout=20)
                assert record is not None, "Pi closed its RPC stream"
                if predicate(record):
                    return record

        def prompt(id_, text):
            proc.stdin.write(json.dumps({"id": id_, "type": "prompt", "message": text}).encode() + b"\n")
            proc.stdin.flush()

        threading.Thread(target=receive, daemon=True).start()
        try:
            prompt("excluded", "/mdd table.csv -- Summarize the table")
            result = until(lambda r: r.get("id") == "excluded")
            assert result.get("data", {}).get("disposition") == "handled", result
            assert not CALLS, "Excluded document triggered the model"

            prompt("pdf", "/mdd sample with spaces.pdf -- What does the document say?")
            until(lambda r: r.get("type") == "agent_settled")
            assert len(CALLS) == 2, f"Expected a model request followed by a tool result; got {len(CALLS)} calls"
            initial = json.dumps(CALLS[0]["messages"])
            tool_results = [m for m in CALLS[1]["messages"] if m["role"] == "tool"]
            assert "What does the document say?" in initial and "document.md" in initial
            assert "Sample PDF" not in initial, "PDF text was injected into the first request"
            assert "Sample PDF" in json.dumps(tool_results), "Pi did not read the converted PDF text"
            print("Pi smoke passed: excluded CSV, then read converted Markdown on demand.")
        finally:
            proc.stdin.close()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
            server.shutdown()


if __name__ == "__main__":
    main()
