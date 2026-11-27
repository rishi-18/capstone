/**
 * Shared domain contracts. These types deliberately describe the report's
 * non-diagnostic observation workflow and are independent of a database ORM.
 */

export type Id = string;

export type JobState =
  | "received"
  | "validated"
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "deleted";

export type Availability = "available" | "unavailable";

export interface Caregiver {
  id: Id;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface ChildProfile {
  id: Id;
  caregiverId: Id;
  displayName: string;
  dateOfBirth?: string;
  languageContext?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConsentRecord {
  id: Id;
  profileId: Id;
  caregiverId: Id;
  consentVersion: string;
  acceptedAt: string;
  withdrawnAt?: string;
  retentionPreference?: string;
}

export interface Session {
  id: Id;
  profileId: Id;
  consentId: Id;
  activityContext: string;
  captureDate: string;
  caregiverNotes?: string;
  state: JobState;
}

export interface Descriptor {
  id: Id;
  sessionId: Id;
  evidenceFrameId?: Id;
  name: string;
  value: number | string | null;
  units?: string;
  availability: Availability;
  qualityStatus: string;
  validSampleCount?: number;
  sampledCount?: number;
  limitation: string;
  algorithmVersion: string;
}

export interface EvidenceFrame {
  id: Id;
  sessionId: Id;
  assetId: Id;
  privateStorageKey: string;
  contentType: string;
  timestampMs?: number;
  preprocessing: string;
  qualityStatus: string;
  createdAt: string;
}

export type ObservationEventType = "body_visible" | "hand_visible" | "repeated_hand_movement" | "object_hand_interaction";

export interface ObservationEvent {
  id: Id;
  sessionId: Id;
  assetId: Id;
  evidenceFrameId?: Id;
  type: ObservationEventType;
  startTimestampMs: number;
  endTimestampMs: number;
  description: string;
  reliability: "sufficient" | "limited";
  limitation: string;
  algorithmVersion: string;
  createdAt: string;
}

export interface MediaAsset {
  id: Id;
  sessionId: Id;
  mediaType: "video" | "image";
  originalFileName: string;
  contentType: string;
  byteSize: number;
  privateStorageKey: string;
  checksum: string;
  createdAt: string;
}

export interface ProcessingJob {
  id: Id;
  sessionId: Id;
  state: JobState;
  queuedAt: string;
  startedAt?: string;
  completedAt?: string;
  failureCode?: string;
  failureMessage?: string;
}

export type DrawingSampleType = "handwriting" | "drawing" | "unsure";
export type DrawingAnalysisStatus = "uploaded" | "analyzing" | "analyzed" | "insufficient_evidence" | "failed";

export interface DrawingAnalysis {
  sampleType: DrawingSampleType;
  status: "analyzed" | "insufficient_evidence";
  visibleObservations: string[];
  letterFormation: string[];
  drawingDetails: string[];
  uncertainties: string[];
  caregiverExplanation: string;
  suggestedNextCapture?: string;
}

export interface DrawingSample {
  id: Id;
  profileId: Id;
  sampleType: DrawingSampleType;
  childAge?: number;
  taskPrompt?: string;
  originalFileName: string;
  contentType: "image/jpeg" | "image/png";
  byteSize: number;
  privateStorageKey: string;
  checksum: string;
  status: DrawingAnalysisStatus;
  attempts: number;
  provider?: "openrouter";
  model?: string;
  analysis?: DrawingAnalysis;
  failureCode?: string;
  createdAt: string;
  updatedAt: string;
  analyzedAt?: string;
}
