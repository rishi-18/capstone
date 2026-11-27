"""Run focused safety and regression checks for the observation modules.

This harness uses synthetic landmark tracks and a temporary blank video. It does
not include people or child footage. Positive end-to-end detection must be run
separately on consented fixture clips before a production deployment.
"""
from __future__ import annotations

import json
import tempfile
from pathlib import Path
from types import SimpleNamespace

import run_media_worker as worker


def check(results: dict[str, bool], name: str, value: bool) -> None:
    results[name] = value


def test_temporal_rules(results: dict[str, bool], image) -> None:
    with tempfile.TemporaryDirectory() as directory:
        original_evidence_media = worker.EVIDENCE_MEDIA
        try:
            worker.EVIDENCE_MEDIA = Path(directory) / "evidence"
            asset = {"id": "asset-test"}
            one_event, one_frame = worker.visibility_events("session-test", asset, [(0, image)], 1000, "body_visible", "A body pose was visible in this part of the recording.", "test", "test")
            two_events, two_frames = worker.visibility_events("session-test", asset, [(0, image), (1000, image)], 1000, "body_visible", "A body pose was visible in this part of the recording.", "test", "test")
            check(results, "single_visibility_sample_is_rejected", len(one_event) == 0 and len(one_frame) == 0)
            check(results, "adjacent_visibility_samples_create_evidence_linked_event", len(two_events) == 1 and len(two_frames) == 1 and two_events[0]["evidenceFrameId"] == two_frames[0]["id"])

            back_and_forth = [(0, image, 0.10, 0.50, 0.10), (1000, image, 0.20, 0.50, 0.10), (2000, image, 0.10, 0.50, 0.10), (3000, image, 0.20, 0.50, 0.10)]
            one_direction = [(0, image, 0.10, 0.50, 0.10), (1000, image, 0.20, 0.50, 0.10), (2000, image, 0.30, 0.50, 0.10), (3000, image, 0.40, 0.50, 0.10)]
            repeated_events, repeated_frames = worker.repeated_hand_movement_events("session-test", asset, {"test-hand": back_and_forth}, 1000)
            check(results, "back_and_forth_rule_creates_event", len(repeated_events) == 1 and len(repeated_frames) == 1)
            check(results, "one_direction_hand_motion_is_rejected", len(worker.repeated_hand_movement_runs(one_direction, 1000)) == 0)

            near_hand = [SimpleNamespace(x=0.50, y=0.50)]
            far_hand = [SimpleNamespace(x=0.05, y=0.05)]
            detection = SimpleNamespace(bounding_box=SimpleNamespace(origin_x=40, origin_y=40, width=20, height=20))
            check(results, "near_hand_object_geometry_is_accepted", worker.hand_near_detected_object(near_hand, [detection], 80, 80))
            check(results, "far_hand_object_geometry_is_rejected", not worker.hand_near_detected_object(far_hand, [detection], 80, 80))
            object_events, object_frames = worker.object_hand_interaction_events("session-test", asset, [(0, image), (1000, image)], 1000)
            check(results, "adjacent_object_proximity_creates_event", len(object_events) == 1 and len(object_frames) == 1)
        finally:
            worker.EVIDENCE_MEDIA = original_evidence_media


def test_blank_video_pipeline(results: dict[str, bool]) -> None:
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        original_media = worker.MEDIA
        original_evidence_media = worker.EVIDENCE_MEDIA
        try:
            worker.MEDIA = root
            worker.EVIDENCE_MEDIA = root / "evidence"
            video_path = root / "blank.mp4"
            writer = worker.cv2.VideoWriter(str(video_path), worker.cv2.VideoWriter_fourcc(*"mp4v"), 10, (160, 120))
            for _ in range(20):
                writer.write(worker.np.zeros((120, 160, 3), dtype=worker.np.uint8))
            writer.release()
            descriptors, frames, events = worker.extract_video("session-test", {"id": "asset-test", "privateStorageKey": "blank.mp4"})
            values = {descriptor["name"]: descriptor["value"] for descriptor in descriptors}
            check(results, "blank_video_creates_no_behavior_events", len(events) == 0)
            check(results, "blank_video_keeps_pose_and_hand_at_zero", values.get("body_pose_available_frame_count") == 0 and values.get("hand_landmark_available_frame_count") == 0)
            check(results, "blank_video_preserves_technical_evidence", len(frames) == 1)
        finally:
            worker.MEDIA = original_media
            worker.EVIDENCE_MEDIA = original_evidence_media


def main() -> int:
    results: dict[str, bool] = {}
    image = worker.np.zeros((80, 80, 3), dtype=worker.np.uint8)
    test_temporal_rules(results, image)
    test_blank_video_pipeline(results)
    results["all_passed"] = all(results.values())
    print(json.dumps(results, sort_keys=True))
    return 0 if results["all_passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
