"""One long-lived pipeline interpreter, talked to over stdio.

Spawned once and kept, because `parse` is called while somebody types and a
fresh interpreter per keystroke is 150ms of startup for microseconds of work.

Serialised behind a lock rather than multiplexed on the id. The worker answers
in order and every call here is short; a request queue would buy nothing and
cost the one thing this has to get right, which is never handing a caller
somebody else's reply.
"""
import asyncio
import json
import os

from app import config


class WorkerError(RuntimeError):
    """The worker refused a request. Carries its message, not a traceback."""


class Bridge:
    def __init__(self):
        self._proc = None
        self._lock = asyncio.Lock()
        self._next_id = 0

    async def start(self):
        env = dict(os.environ, PATH=f"{config.BIN}:{os.environ.get('PATH', '')}")
        self._proc = await asyncio.create_subprocess_exec(
            config.PIPELINE_PY, config.WORKER,
            stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE, cwd=config.ROOT, env=env)

    async def stop(self):
        if self._proc and self._proc.returncode is None:
            self._proc.stdin.close()
            try:
                await asyncio.wait_for(self._proc.wait(), timeout=5)
            except asyncio.TimeoutError:
                self._proc.kill()

    async def call(self, op, **payload):
        async with self._lock:
            if self._proc is None or self._proc.returncode is not None:
                # It died. Restarting beats returning 500 for the rest of the
                # session: every op here is stateless, so a fresh worker is
                # indistinguishable from the one that was lost.
                await self.start()
            self._next_id += 1
            req = {"id": self._next_id, "op": op, **payload}
            self._proc.stdin.write((json.dumps(req) + "\n").encode())
            await self._proc.stdin.drain()
            # The reply is length-prefixed: one short header line, then exactly
            # that many bytes. Reading the body as a line would cap it at the
            # stream reader's 64KB, which this library's queue already exceeds.
            header = await self._proc.stdout.readline()
            if not header:
                err = (await self._proc.stderr.read()).decode()[-2000:]
                raise WorkerError(f"worker exited: {err or 'no output'}")
            body = await self._proc.stdout.readexactly(int(header))
        out = json.loads(body)
        if not out.get("ok"):
            raise WorkerError(out.get("error") or "unknown worker error")
        return out["result"]


bridge = Bridge()
