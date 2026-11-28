"""IASP's authenticated wrapper around the exact upstream Model 1 scanner.

The Model 1 implementation is vendored as a pinned Git submodule. This small
adapter accepts only derived gaze points from the IASP server; it imports the
upstream JMIR renderer and CNN implementation rather than reimplementing them.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

UPSTREAM_SRC = Path(__file__).resolve().parents[1] / "vendor" / "model-1-webcam-gaze-cnn" / "src"
if not UPSTREAM_SRC.is_dir():
    raise RuntimeError("The pinned Model 1 Git submodule is missing. Run: git submodule update --init --recursive")
sys.path.insert(0, str(UPSTREAM_SRC))

# These are direct imports from mannanj21/model-1-webcam-gaze-cnn at the
# commit pinned in .gitmodules, not copies maintained by IASP.
from gaze_heatmap.jmir import MODEL_FAMILY, build_jmir_cnn, render_scanpath
from gaze_heatmap.settings import TrainingConfig

CHECKPOINT = Path(os.environ.get("GAZE_MODEL_CHECKPOINT", ""))
MIN_VALID_PER_TRIAL = 20
MIN_USABLE_TRIALS = 15

app = FastAPI(title="IASP Model 1 inference", docs_url=None, redoc_url=None)


def runtime_status() -> tuple[str, bool]:
    if not CHECKPOINT.is_file():
        return "checkpoint_not_configured", False
    try:
        import torch  # noqa: F401
    except OSError:
        return "pytorch_runtime_blocked", False
    except ImportError:
        return "pytorch_not_installed", False
    return "ready", True


@app.get("/")
@app.get("/health")
def health():
    """A human-readable readiness result; inference itself is POST-only."""
    status, ready = runtime_status()
    return {
        "status": status,
        "inferenceEndpoint": "/v1/infer",
        "checkpointConfigured": CHECKPOINT.is_file(),
        "inferenceReady": ready,
        "rawFramesAccepted": False,
    }


class Sample(BaseModel):
    recordingId: str
    timestampMs: int
    screenWidth: int
    screenHeight: int
    valid: bool
    x: float | None = None
    y: float | None = None


class InferRequest(BaseModel):
    participantId: str
    samples: list[Sample]


def load_model():
    if not CHECKPOINT.is_file():
        raise HTTPException(503, "Compatible JMIR checkpoint is not provisioned.")
    try:
        import torch
    except OSError as exc:
        raise HTTPException(503, "PyTorch is blocked by this Windows Application Control policy. The checkpoint is configured but the JMIR CNN cannot execute until Python/Torch is allowed.") from exc
    except ImportError as exc:
        raise HTTPException(503, "PyTorch is not installed for the Model 1 service.") from exc

    checkpoint = torch.load(CHECKPOINT, map_location="cpu", weights_only=True)
    if checkpoint.get("model_family") != MODEL_FAMILY or "state_dict" not in checkpoint or "config" not in checkpoint:
        raise HTTPException(503, "Configured checkpoint is not a compatible jmir_scanpath_cnn_v1 checkpoint.")
    try:
        TrainingConfig(**checkpoint["config"])
        model = build_jmir_cnn()
        model.load_state_dict(checkpoint["state_dict"], strict=True)
    except (TypeError, ValueError, RuntimeError) as exc:
        raise HTTPException(503, f"Configured checkpoint cannot be loaded by the Model 1 JMIR architecture: {exc}") from exc
    model.eval()
    return model, checkpoint


def trial_frame(participant_id: str, recording_id: str, rows: list[Sample]) -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                "participant_id": participant_id,
                "recording_id": recording_id,
                "experiment_id": "webcam_session_6_substitute",
                "timestamp_ms": row.timestampMs,
                "screen_width": row.screenWidth,
                "screen_height": row.screenHeight,
                "valid": row.valid and row.x is not None and row.y is not None,
                "x": row.x if row.x is not None else np.nan,
                "y": row.y if row.y is not None else np.nan,
            }
            for row in rows
        ]
    )


@app.post("/v1/infer")
def infer(request: InferRequest):
    model, checkpoint = load_model()
    groups: dict[str, list[Sample]] = {}
    for row in request.samples:
        groups.setdefault(row.recordingId, []).append(row)
    usable = [
        trial_frame(request.participantId, recording_id, rows)
        for recording_id, rows in groups.items()
        if sum(row.valid and row.x is not None and row.y is not None for row in rows) >= MIN_VALID_PER_TRIAL
    ]
    if len(usable) < MIN_USABLE_TRIALS:
        return {
            "status": "unavailable",
            "childScore": None,
            "reason": f"Fewer than {MIN_USABLE_TRIALS} trials have at least {MIN_VALID_PER_TRIAL} valid samples.",
            "checkpointId": checkpoint.get("checkpoint_id"),
        }

    import torch

    # Exact upstream render_scanpath: 256x256, vertically mirrored and
    # velocity-intensity weighted. Only batching and response shaping are IASP.
    batch = torch.tensor(np.stack([render_scanpath(frame) for frame in usable])[:, None], dtype=torch.float32)
    with torch.no_grad():
        recording_scores = torch.sigmoid(model(batch).squeeze(1)).tolist()
    return {
        "status": "ok",
        "childScore": float(np.mean(recording_scores)),
        "recordingScores": recording_scores,
        "checkpointId": checkpoint.get("checkpoint_id"),
    }
