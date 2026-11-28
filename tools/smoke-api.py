"""Validate the deployed API contract against its Compose PostgreSQL instance."""
import argparse
import json
import uuid
from urllib.error import HTTPError
from urllib.request import Request, urlopen


def smoke(base):
    def request(route, expected, body=None):
        headers = {"Accept": "application/json"}
        payload = None
        if body is not None:
            headers["Content-Type"] = "application/json"
            payload = json.dumps(body).encode("utf-8")
        req = Request(base.rstrip("/") + "/api/" + route, data=payload, headers=headers)
        try:
            result = urlopen(req, timeout=10)
        except HTTPError as error:
            result = error
        with result:
            raw = result.read()
            assert result.code == expected, (route, result.code, expected, raw)
            return json.loads(raw) if raw else None

    assert request("health", 200) == {"status": "ok"}
    score = {"id": str(uuid.uuid4()), "name": "Prueba QA ñ", "score": 1520, "seconds": 42, "victims": 0, "wave": 2}
    assert request("leaderboard", 201, score) == {"accepted": True}
    assert request("leaderboard", 200, score) == {"accepted": True}
    public_score = {key: value for key, value in score.items() if key != "id"}
    assert public_score in request("leaderboard", 200)["scores"]
    request("leaderboard", 400, {**score, "wave": 30})
    request("leaderboard", 400, {**score, "name": "  "})
    request("leaderboard", 400, {**score, "name": "<script>"})
    result = {key: value for key, value in score.items() if key not in {"id", "name"}}
    request("telemetry", 204, {**result, "mode": "survivor", "level": 1, "outcome": "life"})
    request("telemetry", 400, {**result, "mode": "invalid", "level": 1, "outcome": "life"})
    request("telemetry", 400, {**result, "mode": "story", "level": 1, "outcome": "complete", "extra": "value"})
    print("API smoke passed")


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--url", default="http://localhost:8080")
    smoke(cli.parse_args().url)
