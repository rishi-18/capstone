# IASP — INTELLIGENT AUTISM SCREENING & SUPPORT PLATFORM

This is a polished frontend prototype for a caregiver-focused autism screening and support experience. It uses mock data only and presents behavioural observations, explainable evidence, progress tracking, educational guidance, and support resources in a non-diagnostic workflow.

## Build status

The project is being converted from a frontend prototype into the report-defined full-stack application one verified function at a time. The current skeleton includes shared non-diagnostic domain contracts, standard API responses, server-only environment-variable guidance, and `GET /api/health` for deployment verification. It does not yet include authentication, persistent data, media processing, or an LLM integration.

### Implemented and verified: caregiver authentication

Registration, credential sign-in, signed `HttpOnly` session cookies, current-session lookup, sign-out, duplicate-account rejection, password-length validation, and unauthenticated-request rejection are implemented. Passwords are salted and hashed with Node's `scrypt` before storage.

During local development, caregiver records are stored in the ignored `data/caregivers.json` file so this functionality can be exercised without a third-party service. This adapter must be replaced with the report-specified PostgreSQL persistence layer before accepting real caregiver or child data. Set a long `AUTH_SESSION_SECRET` in `.env.local` before production use; the application will refuse to issue sessions without it in production.

### Implemented and verified: child profiles

An authenticated caregiver can create, list, read, update, and delete only their own child profiles from the Child Profile page. The API validates names, optional date of birth, and optional language context. Anonymous requests are rejected and a second caregiver cannot read another caregiver's profile. Local profile records are stored in the ignored `data/profiles.json` development adapter.

### Implemented and verified: consent records

The Consent page records a profile-specific, versioned caregiver consent only after an explicit acknowledgement. A caregiver can review consent history and withdraw their own active consent. Consent records are ownership-protected; they are not accessible to another caregiver or an unauthenticated request. Local consent records are stored in the ignored `data/consents.json` development adapter.

### Implemented and verified: observation-session creation

The New Observation page creates a dated observation session with activity context and optional caregiver notes. Session creation requires an owned child profile and an active owned consent record; a withdrawn or missing consent prevents creation. Sessions begin in the `received` state and are stored locally in the ignored `data/sessions.json` development adapter. Media recording/upload is intentionally the next separate function.

### Implemented and verified: authorised media collection

For an owned session with active consent, the Record & Upload page can record a video from the browser camera (without audio) or select MP4, WebM, JPEG, and PNG files. The server validates type, empty files, and a 100 MB per-file limit; accepted assets are written to ignored private local storage and recorded in `data/assets.json`. A withdrawn consent, unsupported format, unauthenticated request, or cross-caregiver session access is rejected. No media processing or LLM request occurs at this stage.

### Implemented and verified: processing-job queue

An owned session with active consent and at least one accepted media asset can create one durable processing job. Job creation is idempotent while a job is queued or running, and an authenticated caregiver can retrieve only their own job status. Jobs currently stop at `queued`; the next separate function is worker execution and media descriptor extraction. Local job records are stored in the ignored `data/jobs.json` development adapter.

### Implemented and verified: deterministic media worker

`python worker/run_media_worker.py --once` claims one queued job, marks it running, extracts deterministic descriptors, and completes or fails the job with a visible reason. Run `python worker/run_media_worker.py --watch` as the local polling worker service. Video processing records sampled/decoded frame counts, frame difference, MediaPipe face-landmark availability, and bounded geometry descriptors; image processing records ink coverage, connected mark regions, and mirror similarity. Raw descriptors are local development data in the ignored `data/descriptors.json` file; no LLM is called by this worker.

### Implemented and verified: evidence-linked observation report

`/results?sessionId=…` shows only descriptors from a completed, owned processing job. The report separates the automated measurements from caregiver context, explains every measurement's availability/quality/limitation, and links each value to its authorised source media. The source-media endpoint is ownership-protected and uses private, no-store responses. The report does not yet include an LLM explanation or diagnostic/risk score.

### Implemented and verified: constrained OpenRouter explanation layer

The report can request a server-side OpenRouter explanation using `OPENROUTER_API_KEY` and the free-router default `OPENROUTER_MODEL=openrouter/free`. The request contains only structured descriptors, session context, and already-recorded limitations; raw child media is never sent to OpenRouter. The model must return validated JSON that can reference only known descriptor IDs, and the UI always adds a fixed non-diagnostic safety notice. Without a configured server key, the endpoint safely returns `503` and makes no external request.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Framer Motion
- Recharts
- Lucide React

## Important Notice

This platform provides behavioural observations and educational information. It does not provide medical diagnosis or replace professional assessment.

## Model 1 webcam gaze session

`/model1-gaze` is a separate, experimental webcam screen-coordinate capture flow. It requires an owned child profile and active consent, keeps camera frames in the browser, and stores only derived landmark features and calibrated coordinates in private local development storage. It uses nine calibration targets, 18 deterministic social-attention proxy scenes (`Trial002`–`Trial019`), and explicit calibration/coverage gates. It is not connected to the video report or any clinical score.

The session can create its private artifacts and maps without a model checkpoint. It will return `unavailable` rather than invent a score until an internal inference service with a compatible `jmir_scanpath_cnn_v1` checkpoint is configured through `GAZE_INFERENCE_URL`.

The exact teammate source is pinned as the `vendor/model-1-webcam-gaze-cnn` Git submodule at commit `9765102dce74f65322c220b7214a8400d704e71f`. IASP's small `gaze_service/` adapter imports its upstream JMIR scanpath renderer and CNN directly, while IASP retains authentication, consent, storage isolation, and its caregiver-facing UI. Clone with `git submodule update --init --recursive` before starting the service.

Install the service requirements from the repository root with `python -m pip install -r gaze_service/requirements.txt`, set `GAZE_MODEL_CHECKPOINT` to a reviewed compatible checkpoint, then run `uvicorn gaze_service.main:app --host 127.0.0.1 --port 8010` from the repository root and set `GAZE_INFERENCE_URL=http://127.0.0.1:8010` for the Next.js app. No checkpoint or prepared Cilia dataset is included. If source data is obtained under its applicable terms, use the upstream prepare/select/evaluate/train workflow with participant-disjoint evaluation; do not present an all-data train run as held-out validation.

## Run Locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open:

```bash
http://localhost:3000
```

If port `3000` is already in use on your machine, run:

```bash
npm run dev -- --port 3100
```

## Production Check

Build the project:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

Or on a different port:

```bash
npm start -- --port 3100
```

## Included Pages

- Login / Registration
- Dashboard / Overview
- Child Profile
- Upload & Analyze
- Analysis Processing
- Analysis Results
- Explainable AI Evidence
- Progress Tracking
- AI Knowledge Assistant
- Support Resources
- Settings & Privacy
