"""Local development worker for queued media-extraction jobs.

Run `python worker/run_media_worker.py --once` from the project root. Production
deployment must run this worker with a durable queue and PostgreSQL/object storage.
"""
from __future__ import annotations

import argparse
import hashlib
import math
import json
import os
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "vendor" / "python"))
import cv2  # noqa: E402
import mediapipe as mp  # noqa: E402
import numpy as np  # noqa: E402
from mediapipe.tasks import python as mp_python  # noqa: E402
from mediapipe.tasks.python import vision as mp_vision  # noqa: E402

DATA = ROOT / "data"
MEDIA = DATA / "private-media"
DESCRIPTORS_PATH = DATA / "descriptors.json"
JOBS_PATH = DATA / "jobs.json"
ASSETS_PATH = DATA / "assets.json"
SESSIONS_PATH = DATA / "sessions.json"
CONSENTS_PATH = DATA / "consents.json"
EVIDENCE_PATH = DATA / "evidence-frames.json"
OBSERVATION_EVENTS_PATH = DATA / "observation-events.json"
EVIDENCE_MEDIA = DATA / "private-evidence"
FACE_LANDMARKER_MODEL = ROOT / "worker" / "models" / "face_landmarker.task"
FACE_LANDMARKER_MODEL_SHA256 = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"
POSE_LANDMARKER_MODEL = ROOT / "worker" / "models" / "pose_landmarker_lite.task"
POSE_LANDMARKER_MODEL_SHA256 = "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a"
HAND_LANDMARKER_MODEL = ROOT / "worker" / "models" / "hand_landmarker.task"
HAND_LANDMARKER_MODEL_SHA256 = "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1"
OBJECT_DETECTOR_MODEL = ROOT / "worker" / "models" / "efficientdet_lite0.tflite"
OBJECT_DETECTOR_MODEL_SHA256 = "40338edf5ec70d43e318b0a716a84d4564cd1802759a7a07170c7e43796dbf58"


def now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def load(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def save(path: Path, payload) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    handle, temporary_name = tempfile.mkstemp(prefix=f"{path.name}.", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as stream:
            json.dump(payload, stream, indent=2)
        os.replace(temporary_name, path)
    finally:
        if os.path.exists(temporary_name):
            os.unlink(temporary_name)


def descriptor(session_id: str, asset_id: str, evidence_frame_id: str | None, name: str, value, units: str | None, availability: str, quality: str, limitation: str, algorithm_version: str = "opencv-worker-1.1") -> dict:
    return {
        "id": str(uuid4()), "sessionId": session_id, "assetId": asset_id,
        "evidenceFrameId": evidence_frame_id,
        "name": name, "value": value, "units": units, "availability": availability,
        "qualityStatus": quality, "limitation": limitation, "algorithmVersion": algorithm_version
    }


def save_evidence_frame(session_id: str, asset_id: str, image, timestamp_ms: int | None, preprocessing: str, quality: str) -> dict:
    frame_id = str(uuid4())
    filename = f"{frame_id}.jpg"
    EVIDENCE_MEDIA.mkdir(parents=True, exist_ok=True)
    if not cv2.imwrite(str(EVIDENCE_MEDIA / filename), image):
        raise ValueError("Evidence-frame encoding failed")
    return {
        "id": frame_id, "sessionId": session_id, "assetId": asset_id,
        "privateStorageKey": filename, "contentType": "image/jpeg", "timestampMs": timestamp_ms,
        "preprocessing": preprocessing, "qualityStatus": quality, "createdAt": now(),
    }


def verified_model(model_path: Path, expected_hash: str, label: str) -> Path:
    if not model_path.exists():
        raise ValueError(f"{label} model is not installed")
    model_hash = hashlib.sha256(model_path.read_bytes()).hexdigest()
    if model_hash != expected_hash:
        raise ValueError(f"{label} model integrity check failed")
    return model_path


def supported_visibility_runs(samples: list[tuple[int, np.ndarray]], expected_gap_ms: int) -> list[list[tuple[int, np.ndarray]]]:
    """Return only runs with two or more adjacent detector-positive samples."""
    if not samples:
        return []
    maximum_gap = max(expected_gap_ms * 2, 1500)
    runs: list[list[tuple[int, np.ndarray]]] = []
    current = [samples[0]]
    for sample in samples[1:]:
        if sample[0] - current[-1][0] <= maximum_gap:
            current.append(sample)
        else:
            if len(current) >= 2:
                runs.append(current)
            current = [sample]
    if len(current) >= 2:
        runs.append(current)
    return runs


def visibility_events(session_id: str, asset: dict, samples: list[tuple[int, np.ndarray]], expected_gap_ms: int, event_type: str, description: str, limitation: str, algorithm_version: str) -> tuple[list[dict], list[dict]]:
    events: list[dict] = []
    frames: list[dict] = []
    for run in supported_visibility_runs(samples, expected_gap_ms):
        timestamp_ms, image = run[0]
        frame = save_evidence_frame(session_id, asset["id"], image, timestamp_ms, f"{event_type} landmark evidence", "landmark-supported")
        frames.append(frame)
        events.append({
            "id": str(uuid4()), "sessionId": session_id, "assetId": asset["id"], "evidenceFrameId": frame["id"],
            "type": event_type, "startTimestampMs": timestamp_ms, "endTimestampMs": run[-1][0],
            "description": description, "reliability": "sufficient", "limitation": limitation,
            "algorithmVersion": algorithm_version, "createdAt": now(),
        })
    return events, frames


def repeated_hand_movement_runs(samples: list[tuple[int, np.ndarray, float, float, float]], expected_gap_ms: int) -> list[list[tuple[int, np.ndarray, float, float, float]]]:
    """Return conservative back-and-forth wrist-motion runs, never a clinical label."""
    if len(samples) < 4:
        return []
    maximum_gap = max(expected_gap_ms * 2, 1500)
    contiguous: list[list[tuple[int, np.ndarray, float, float, float]]] = []
    current = [samples[0]]
    for sample in samples[1:]:
        if sample[0] - current[-1][0] <= maximum_gap:
            current.append(sample)
        else:
            if len(current) >= 4:
                contiguous.append(current)
            current = [sample]
    if len(current) >= 4:
        contiguous.append(current)

    supported: list[list[tuple[int, np.ndarray, float, float, float]]] = []
    for run in contiguous:
        directions: list[tuple[float, float]] = []
        for previous, current_sample in zip(run, run[1:]):
            scale = max((previous[4] + current_sample[4]) / 2, 0.02)
            delta_x = (current_sample[2] - previous[2]) / scale
            delta_y = (current_sample[3] - previous[3]) / scale
            magnitude = math.hypot(delta_x, delta_y)
            if magnitude >= 0.35:
                directions.append((delta_x / magnitude, delta_y / magnitude))
        reversals = sum(1 for previous, current_direction in zip(directions, directions[1:]) if previous[0] * current_direction[0] + previous[1] * current_direction[1] <= -0.3)
        if len(directions) >= 3 and reversals >= 2:
            supported.append(run)
    return supported


def repeated_hand_movement_events(session_id: str, asset: dict, tracks: dict[str, list[tuple[int, np.ndarray, float, float, float]]], expected_gap_ms: int) -> tuple[list[dict], list[dict]]:
    events: list[dict] = []
    frames: list[dict] = []
    limitation = "This is a landmark-based movement pattern from sampled frames. It does not identify who the hand belongs to, a gesture, intent, play, emotion, or a clinical meaning."
    for samples in tracks.values():
        for run in repeated_hand_movement_runs(samples, expected_gap_ms):
            timestamp_ms, image, _, _, _ = run[0]
            frame = save_evidence_frame(session_id, asset["id"], image, timestamp_ms, "repeated hand movement landmark evidence", "landmark-supported")
            frames.append(frame)
            events.append({
                "id": str(uuid4()), "sessionId": session_id, "assetId": asset["id"], "evidenceFrameId": frame["id"],
                "type": "repeated_hand_movement", "startTimestampMs": timestamp_ms, "endTimestampMs": run[-1][0],
                "description": "A repeated hand movement was captured in this part of the recording.", "reliability": "sufficient", "limitation": limitation,
                "algorithmVersion": "mediapipe-hand-landmarker-temporal-rule-1", "createdAt": now(),
            })
    return events, frames


def hand_near_detected_object(hand_landmarks, detections, image_width: int, image_height: int) -> bool:
    """A conservative geometry check; object category names are deliberately ignored."""
    for detection in detections:
        box = detection.bounding_box
        margin = max(12, int(max(box.width, box.height) * 0.25))
        for landmark in hand_landmarks:
            point_x = landmark.x * image_width
            point_y = landmark.y * image_height
            nearest_x = min(max(point_x, box.origin_x), box.origin_x + box.width)
            nearest_y = min(max(point_y, box.origin_y), box.origin_y + box.height)
            if math.hypot(point_x - nearest_x, point_y - nearest_y) <= margin:
                return True
    return False


def object_hand_interaction_events(session_id: str, asset: dict, samples: list[tuple[int, np.ndarray]], expected_gap_ms: int) -> tuple[list[dict], list[dict]]:
    return visibility_events(
        session_id, asset, samples, expected_gap_ms, "object_hand_interaction",
        "A hand was near a detected object in this part of the recording.",
        "This is based on object and hand proximity in sampled frames. It does not identify the object, who the hand belongs to, handling, play, intent, emotion, or a clinical meaning.",
        "mediapipe-object-detector-hand-proximity-rule-1",
    )


def extract_image(session_id: str, asset: dict) -> tuple[list[dict], list[dict], list[dict]]:
    image = cv2.imread(str(MEDIA / asset["privateStorageKey"]), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Image decoding failed")
    grayscale = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    _, ink = cv2.threshold(grayscale, 180, 255, cv2.THRESH_BINARY_INV)
    coverage = float(np.count_nonzero(ink)) * 100 / ink.size
    count, _ = cv2.connectedComponents(ink)
    mirror = cv2.flip(ink, 1)
    similarity = 100 - (float(np.mean(cv2.absdiff(ink, mirror))) * 100 / 255)
    limitation = "Image geometry depends on lighting, crop, paper background, and threshold settings; it is not a behavioural or clinical conclusion."
    frame = save_evidence_frame(session_id, asset["id"], ink, None, "grayscale threshold at 180", "thresholded")
    return ([
        descriptor(session_id, asset["id"], frame["id"], "ink_coverage", round(coverage, 3), "percent", "available", "thresholded", limitation),
        descriptor(session_id, asset["id"], frame["id"], "connected_mark_regions", max(count - 1, 0), "count", "available", "thresholded", limitation),
        descriptor(session_id, asset["id"], frame["id"], "mirror_similarity", round(similarity, 3), "percent", "available", "thresholded", limitation),
    ], [frame], [])


def extract_video(session_id: str, asset: dict) -> tuple[list[dict], list[dict], list[dict]]:
    capture = cv2.VideoCapture(str(MEDIA / asset["privateStorageKey"]))
    if not capture.isOpened():
        raise ValueError("Video decoding failed")
    fps = capture.get(cv2.CAP_PROP_FPS) or 0
    sample_stride = max(int(round(fps)), 1)
    frame_index = 0
    sampled = 0
    decoded = 0
    differences: list[float] = []
    previous_gray = None
    evidence = None
    landmarker_options = mp_vision.FaceLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=str(verified_model(FACE_LANDMARKER_MODEL, FACE_LANDMARKER_MODEL_SHA256, "Face-landmarker"))),
        running_mode=mp_vision.RunningMode.VIDEO,
        num_faces=1,
    )
    landmarker = mp_vision.FaceLandmarker.create_from_options(landmarker_options)
    pose_landmarker = mp_vision.PoseLandmarker.create_from_options(mp_vision.PoseLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=str(verified_model(POSE_LANDMARKER_MODEL, POSE_LANDMARKER_MODEL_SHA256, "Pose-landmarker"))),
        running_mode=mp_vision.RunningMode.VIDEO,
        num_poses=1,
    ))
    hand_landmarker = mp_vision.HandLandmarker.create_from_options(mp_vision.HandLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=str(verified_model(HAND_LANDMARKER_MODEL, HAND_LANDMARKER_MODEL_SHA256, "Hand-landmarker"))),
        running_mode=mp_vision.RunningMode.VIDEO,
        num_hands=2,
    ))
    object_detector = mp_vision.ObjectDetector.create_from_options(mp_vision.ObjectDetectorOptions(
        base_options=mp_python.BaseOptions(model_asset_path=str(verified_model(OBJECT_DETECTOR_MODEL, OBJECT_DETECTOR_MODEL_SHA256, "Object-detector"))),
        running_mode=mp_vision.RunningMode.VIDEO,
        score_threshold=0.5,
    ))
    landmark_available_count = 0
    pose_available_count = 0
    hand_available_count = 0
    maximum_detected_hands = 0
    object_hand_proximity_count = 0
    pose_samples: list[tuple[int, np.ndarray]] = []
    hand_samples: list[tuple[int, np.ndarray]] = []
    object_hand_proximity_samples: list[tuple[int, np.ndarray]] = []
    hand_motion_tracks: dict[str, list[tuple[int, np.ndarray, float, float, float]]] = {}
    eye_aspect_ratios: list[float] = []
    nose_midline_offsets: list[float] = []
    while True:
        ok, frame = capture.read()
        if not ok:
            break
        if frame_index % sample_stride == 0:
            sampled += 1
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            decoded += 1
            timestamp_ms = int(frame_index * 1000 / fps) if fps else frame_index * 1000
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            media_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            face_result = landmarker.detect_for_video(media_image, timestamp_ms)
            pose_result = pose_landmarker.detect_for_video(media_image, timestamp_ms)
            hand_result = hand_landmarker.detect_for_video(media_image, timestamp_ms)
            object_result = object_detector.detect_for_video(media_image, timestamp_ms)
            if pose_result.pose_landmarks:
                pose_available_count += 1
                pose_samples.append((timestamp_ms, frame.copy()))
            if hand_result.hand_landmarks:
                hand_available_count += 1
                maximum_detected_hands = max(maximum_detected_hands, len(hand_result.hand_landmarks))
                hand_samples.append((timestamp_ms, frame.copy()))
                for hand_index, hand_landmarks in enumerate(hand_result.hand_landmarks):
                    if len(hand_landmarks) <= 9:
                        continue
                    category = hand_result.handedness[hand_index][0].category_name.lower() if hand_index < len(hand_result.handedness) and hand_result.handedness[hand_index] else f"hand-{hand_index}"
                    wrist = hand_landmarks[0]
                    middle_base = hand_landmarks[9]
                    scale = math.hypot(middle_base.x - wrist.x, middle_base.y - wrist.y)
                    if scale >= 0.02:
                        hand_motion_tracks.setdefault(category, []).append((timestamp_ms, frame.copy(), wrist.x, wrist.y, scale))
                if any(hand_near_detected_object(hand_landmarks, object_result.detections, frame.shape[1], frame.shape[0]) for hand_landmarks in hand_result.hand_landmarks):
                    object_hand_proximity_count += 1
                    object_hand_proximity_samples.append((timestamp_ms, frame.copy()))
            if face_result.face_landmarks:
                landmark_available_count += 1
                landmarks = face_result.face_landmarks[0]
                if len(landmarks) > 454:
                    face_width = abs(landmarks[454].x - landmarks[234].x)
                    if face_width > 0.0001:
                        nose_midline_offsets.append(abs(landmarks[1].x - ((landmarks[234].x + landmarks[454].x) / 2)) * 100 / face_width)
                    left_width = math.hypot(landmarks[33].x - landmarks[133].x, landmarks[33].y - landmarks[133].y)
                    right_width = math.hypot(landmarks[362].x - landmarks[263].x, landmarks[362].y - landmarks[263].y)
                    left_height = math.hypot(landmarks[159].x - landmarks[145].x, landmarks[159].y - landmarks[145].y)
                    right_height = math.hypot(landmarks[386].x - landmarks[374].x, landmarks[386].y - landmarks[374].y)
                    if left_width > 0.0001 and right_width > 0.0001:
                        eye_aspect_ratios.append(((left_height / left_width) + (right_height / right_width)) * 50)
            if previous_gray is not None:
                differences.append(float(np.mean(cv2.absdiff(gray, previous_gray))) / 255)
            previous_gray = gray
            if evidence is None:
                evidence = save_evidence_frame(session_id, asset["id"], frame, int(frame_index * 1000 / fps) if fps else 0, "first decoded one-second sample", "decoded")
        frame_index += 1
    capture.release()
    landmarker.close()
    pose_landmarker.close()
    hand_landmarker.close()
    object_detector.close()
    if sampled == 0:
        raise ValueError("Video contained no decodable frames")
    video_limitation = "Frame availability and motion values depend on capture quality and camera movement; they do not establish social engagement."
    face_limitation = "Face detection availability does not establish gaze, eye contact, engagement, emotion, or any clinical conclusion."
    pose_limitation = "Pose landmark availability only indicates that a body pose could be detected in sampled frames; it does not assess posture quality, movement ability, emotion, engagement, or development."
    hand_limitation = "Hand landmark availability only indicates that one or more hands could be detected in sampled frames; it does not identify gestures, intent, play, or behaviour."
    object_hand_limitation = "Object-hand proximity only indicates that detected hand landmarks were near a detected object in sampled frames; it does not establish object identity, handling, play, intent, emotion, or development."
    geometry_limitation = "Landmark geometry depends on face crop, camera angle, lighting, movement, and model fit; it does not establish gaze, attention, emotion, engagement, or any clinical conclusion."
    evidence_id = evidence["id"] if evidence else None
    duration_seconds = round(frame_index / fps, 3) if fps else None
    expected_gap_ms = int(sample_stride * 1000 / fps) if fps else 1000
    pose_events, pose_evidence = visibility_events(session_id, asset, pose_samples, expected_gap_ms, "body_visible", "A body pose was visible in this part of the recording.", "This records pose-landmark availability only. It does not identify who is shown or assess posture quality, movement ability, emotion, engagement, or development.", "mediapipe-pose-landmarker-lite-float16-1")
    hand_events, hand_evidence = visibility_events(session_id, asset, hand_samples, expected_gap_ms, "hand_visible", "One or more hands were visible in this part of the recording.", "This records hand-landmark availability only. It does not identify who the hands belong to or identify gestures, intent, play, or behaviour.", "mediapipe-hand-landmarker-float16-1")
    repeated_hand_events, repeated_hand_evidence = repeated_hand_movement_events(session_id, asset, hand_motion_tracks, expected_gap_ms)
    object_hand_events, object_hand_evidence = object_hand_interaction_events(session_id, asset, object_hand_proximity_samples, expected_gap_ms)
    return ([
        descriptor(session_id, asset["id"], evidence_id, "video_duration_seconds", duration_seconds, "seconds", "available" if duration_seconds is not None else "unavailable", "decoded" if duration_seconds is not None else "unknown-frame-rate", video_limitation),
        descriptor(session_id, asset["id"], evidence_id, "sampled_frame_count", sampled, "frames", "available", "decoded", video_limitation),
        descriptor(session_id, asset["id"], evidence_id, "decoded_sampled_frame_count", decoded, "frames", "available", "decoded", video_limitation),
        descriptor(session_id, asset["id"], evidence_id, "face_landmark_available_frame_count", landmark_available_count, "frames", "available", "mediapipe-face-landmarker-sampled", face_limitation, "mediapipe-face-landmarker-float16-latest"),
        descriptor(session_id, asset["id"], evidence_id, "body_pose_available_frame_count", pose_available_count, "frames", "available", "mediapipe-pose-landmarker-sampled", pose_limitation, "mediapipe-pose-landmarker-lite-float16-1"),
        descriptor(session_id, asset["id"], evidence_id, "hand_landmark_available_frame_count", hand_available_count, "frames", "available", "mediapipe-hand-landmarker-sampled", hand_limitation, "mediapipe-hand-landmarker-float16-1"),
        descriptor(session_id, asset["id"], evidence_id, "maximum_detected_hand_count", maximum_detected_hands, "hands", "available", "mediapipe-hand-landmarker-sampled", hand_limitation, "mediapipe-hand-landmarker-float16-1"),
        descriptor(session_id, asset["id"], evidence_id, "object_hand_proximity_available_frame_count", object_hand_proximity_count, "frames", "available", "mediapipe-object-detector-hand-proximity-sampled", object_hand_limitation, "mediapipe-object-detector-efficientdet-lite0-1"),
        descriptor(session_id, asset["id"], evidence_id, "mean_eye_aspect_ratio", round(float(np.mean(eye_aspect_ratios)), 5) if eye_aspect_ratios else None, "ratio", "available" if eye_aspect_ratios else "unavailable", "mediapipe-face-landmarker-sampled" if eye_aspect_ratios else "no-usable-face-landmarks", geometry_limitation, "mediapipe-face-landmarker-float16-latest"),
        descriptor(session_id, asset["id"], evidence_id, "mean_nose_midline_offset", round(float(np.mean(nose_midline_offsets)), 5) if nose_midline_offsets else None, "percent-of-face-width", "available" if nose_midline_offsets else "unavailable", "mediapipe-face-landmarker-sampled" if nose_midline_offsets else "no-usable-face-landmarks", geometry_limitation, "mediapipe-face-landmarker-float16-latest"),
        descriptor(session_id, asset["id"], evidence_id, "motion_mean_frame_difference", round(float(np.mean(differences)) if differences else 0.0, 5), "normalized-pixel-difference", "available", "sampled", video_limitation),
    ], ([evidence] if evidence else []) + pose_evidence + hand_evidence + repeated_hand_evidence + object_hand_evidence, pose_events + hand_events + repeated_hand_events + object_hand_events)


def run_once() -> int:
    jobs_data = load(JOBS_PATH, {"jobs": []})
    job = next((candidate for candidate in jobs_data["jobs"] if candidate["state"] == "queued"), None)
    if job is None:
        return 0
    job["state"] = "running"
    job["startedAt"] = now()
    save(JOBS_PATH, jobs_data)
    sessions_data = load(SESSIONS_PATH, {"sessions": []})
    session_record = next((candidate for candidate in sessions_data["sessions"] if candidate["id"] == job["sessionId"]), None)
    if session_record is not None:
        session_record["state"] = "running"
        save(SESSIONS_PATH, sessions_data)
    try:
        session = session_record
        if session is None:
            raise ValueError("Observation session no longer exists")
        consents_data = load(CONSENTS_PATH, {"consents": []})
        active_consent = next((candidate for candidate in consents_data["consents"] if candidate["id"] == session["consentId"] and candidate["profileId"] == session["profileId"] and not candidate.get("withdrawnAt")), None)
        if active_consent is None:
            raise ValueError("Processing blocked because the session no longer has active consent")
        assets_data = load(ASSETS_PATH, {"assets": []})
        assets = [asset for asset in assets_data["assets"] if asset["sessionId"] == job["sessionId"]]
        if not assets:
            raise ValueError("No accepted media assets found")
        extracted: list[dict] = []
        evidence_frames: list[dict] = []
        observation_events: list[dict] = []
        for asset in assets:
            if asset["mediaType"] == "video":
                descriptors, frames, events = extract_video(job["sessionId"], asset)
                extracted.extend(descriptors); evidence_frames.extend(frames); observation_events.extend(events)
            elif asset["mediaType"] == "image":
                descriptors, frames, events = extract_image(job["sessionId"], asset)
                extracted.extend(descriptors); evidence_frames.extend(frames); observation_events.extend(events)
        descriptors_data = load(DESCRIPTORS_PATH, {"descriptors": []})
        descriptors_data["descriptors"].extend(extracted)
        save(DESCRIPTORS_PATH, descriptors_data)
        evidence_data = load(EVIDENCE_PATH, {"frames": []})
        evidence_data["frames"].extend(evidence_frames)
        save(EVIDENCE_PATH, evidence_data)
        observations_data = load(OBSERVATION_EVENTS_PATH, {"events": []})
        observations_data["events"].extend(observation_events)
        save(OBSERVATION_EVENTS_PATH, observations_data)
        job["state"] = "completed"
        job["completedAt"] = now()
        session["state"] = "completed"
        save(SESSIONS_PATH, sessions_data)
    except Exception as error:  # Store a clear, non-sensitive job error.
        job["state"] = "failed"
        job["completedAt"] = now()
        job["failureCode"] = "EXTRACTION_FAILED"
        job["failureMessage"] = str(error)
        if session_record is not None:
            session_record["state"] = "failed"
            save(SESSIONS_PATH, sessions_data)
    save(JOBS_PATH, jobs_data)
    return 0 if job["state"] == "completed" else 1


def run_watch(poll_seconds: float) -> int:
    try:
        while True:
            run_once()
            time.sleep(poll_seconds)
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--once", action="store_true", help="Process at most one queued job, then exit.")
    mode.add_argument("--watch", action="store_true", help="Poll for queued jobs until interrupted.")
    parser.add_argument("--poll-seconds", type=float, default=2.0, help="Polling interval for --watch (default: 2).")
    arguments = parser.parse_args()
    if arguments.poll_seconds <= 0:
        parser.error("--poll-seconds must be positive.")
    raise SystemExit(run_watch(arguments.poll_seconds) if arguments.watch else run_once())
