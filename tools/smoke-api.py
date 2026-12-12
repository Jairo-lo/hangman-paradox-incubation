"""Validate the deployed API contract against its Compose PostgreSQL instance."""
import argparse
from concurrent.futures import ThreadPoolExecutor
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
            assert result.code in expected, (route, result.code, expected, raw)
            return result.code, json.loads(raw) if raw else None

    assert request("health", (200,))[1] == {"status": "ok"}
    score = {
        "id": str(uuid.uuid4()), "name": f"Prueba QA {uuid.uuid4().hex[:8]}",
        "score": 1520, "seconds": 42, "victims": 0, "wave": 2,
    }
    # REQ-01.2.2 · CA-01.2.2.2 · TSK-01.2.2.2 · TST-01.2.2.2
    with ThreadPoolExecutor(max_workers=2) as workers:
        submissions = [
            workers.submit(request, "leaderboard", (200, 201), score)
            for _ in range(2)
        ]
        responses = [submission.result() for submission in submissions]
    assert sorted(status for status, _ in responses) == [200, 201], responses
    assert all(body == {"accepted": True} for _, body in responses)
    assert request("leaderboard", (200,), score)[1] == {"accepted": True}
    assert request("leaderboard", (409,), {**score, "score": 1521})[1] == {
        "error": "score_id_conflict",
    }
    public_score = {key: value for key, value in score.items() if key != "id"}
    scores = request("leaderboard", (200,))[1]["scores"]
    assert [row for row in scores if row["name"] == score["name"]] == [public_score]
    request("leaderboard", (400,), {**score, "wave": 30})
    request("leaderboard", (400,), {**score, "name": "  "})
    request("leaderboard", (400,), {**score, "name": "<script>"})
    result = {key: value for key, value in score.items() if key not in {"id", "name"}}
    request("telemetry", (204,), {**result, "mode": "survivor", "level": 1, "outcome": "life"})
    request("telemetry", (400,), {**result, "mode": "invalid", "level": 1, "outcome": "life"})
    request("telemetry", (400,), {**result, "mode": "story", "level": 1, "outcome": "complete", "extra": "value"})
    print("API smoke passed")


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--url", default="http://localhost:8080")
    smoke(cli.parse_args().url)
