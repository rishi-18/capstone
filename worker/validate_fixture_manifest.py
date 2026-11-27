"""Validate consented video fixtures without writing to application data.

Use a manifest copied from fixture-manifest.example.json. Fixture clips must be
authorised test media. This script creates evidence only in a temporary folder.
"""
from __future__ import annotations

import argparse
import json
import sys
import tempfile
from pathlib import Path

import run_media_worker as worker


def validate_fixture(fixture: dict) -> dict:
    fixture_id = fixture.get("id")
    path_value = fixture.get("path")
    expected = fixture.get("expected", {})
    if not isinstance(fixture_id, str) or not fixture_id:
        raise ValueError("Every fixture needs a non-empty id.")
    if not isinstance(path_value, str) or not path_value:
        raise ValueError(f"Fixture {fixture_id} needs a path.")
    video_path = Path(path_value).resolve()
    if not video_path.is_file():
        raise ValueError(f"Fixture {fixture_id} was not found: {video_path}")
    required = set(expected.get("requiredEventTypes", []))
    forbidden = set(expected.get("forbiddenEventTypes", []))
    if not all(isinstance(item, str) for item in required | forbidden):
        raise ValueError(f"Fixture {fixture_id} event expectations must be strings.")

    original_media = worker.MEDIA
    original_evidence_media = worker.EVIDENCE_MEDIA
    with tempfile.TemporaryDirectory() as directory:
        try:
            worker.MEDIA = video_path.parent
            worker.EVIDENCE_MEDIA = Path(directory) / "evidence"
            _, _, events = worker.extract_video("fixture-session", {"id": f"fixture-{fixture_id}", "privateStorageKey": video_path.name})
        finally:
            worker.MEDIA = original_media
            worker.EVIDENCE_MEDIA = original_evidence_media
    actual = {event["type"] for event in events}
    missing = sorted(required - actual)
    unexpected = sorted(forbidden & actual)
    return {
        "id": fixture_id,
        "actualEventTypes": sorted(actual),
        "missingRequiredEventTypes": missing,
        "unexpectedForbiddenEventTypes": unexpected,
        "passed": not missing and not unexpected,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("manifest", type=Path, help="Path to a JSON fixture manifest.")
    arguments = parser.parse_args()
    payload = json.loads(arguments.manifest.read_text(encoding="utf-8"))
    fixtures = payload.get("fixtures") if isinstance(payload, dict) else None
    if not isinstance(fixtures, list) or not fixtures:
        raise ValueError("Manifest must contain a non-empty fixtures array.")
    results = [validate_fixture(fixture) for fixture in fixtures]
    output = {"passed": all(result["passed"] for result in results), "results": results}
    print(json.dumps(output, indent=2))
    return 0 if output["passed"] else 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(json.dumps({"passed": False, "error": str(error)}), file=sys.stderr)
        raise SystemExit(1)
