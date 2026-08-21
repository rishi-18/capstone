export const disclaimer =
  "This platform provides behavioural observations and educational information. It does not provide medical diagnosis or replace professional assessment.";

export const childrenProfiles = [
  {
    id: "c1",
    name: "Aarav Sharma",
    age: "4 years 8 months",
    language: "English / Hindi",
    sessionCount: 14,
    recentObservation: "Visual attention was sustained longer during guided play prompts.",
    supportPlan: "Weekly speech therapy, home observation journal, sensory play routine."
  },
  {
    id: "c2",
    name: "Mira Singh",
    age: "5 years 2 months",
    language: "Hindi",
    sessionCount: 9,
    recentObservation: "Responded positively to turn-taking prompts with familiar objects.",
    supportPlan: "Structured storytelling, fine-motor drawing practice, caregiver reflection notes."
  }
];

export const dashboardMetrics = [
  { label: "Attention Stability", value: "78%", delta: "+8%", tone: "teal" },
  { label: "Gaze Observation", value: "64%", delta: "+5%", tone: "lavender" },
  { label: "Interaction Pattern", value: "71%", delta: "+4%", tone: "teal" },
  { label: "Repetitive Movement", value: "28%", delta: "-3%", tone: "rose" },
  { label: "Confidence", value: "89%", delta: "High", tone: "navy" }
];

export const trendData = [
  { date: "Mar", attention: 59, gaze: 51, repetitive: 36, confidence: 74 },
  { date: "Apr", attention: 63, gaze: 53, repetitive: 33, confidence: 77 },
  { date: "May", attention: 69, gaze: 58, repetitive: 31, confidence: 82 },
  { date: "Jun", attention: 71, gaze: 60, repetitive: 30, confidence: 84 },
  { date: "Jul", attention: 75, gaze: 62, repetitive: 29, confidence: 87 },
  { date: "Aug", attention: 78, gaze: 64, repetitive: 28, confidence: 89 }
];

export const recentSessions = [
  {
    id: "S-0821",
    title: "Morning Guided Play",
    date: "21 Aug 2026",
    summary: "Observed stronger turn-taking and improved settling after visual prompts."
  },
  {
    id: "S-0814",
    title: "Drawing & Story Cards",
    date: "14 Aug 2026",
    summary: "More consistent line tracing and longer gaze fixation on caregiver cues."
  },
  {
    id: "S-0806",
    title: "Free Play Observation",
    date: "06 Aug 2026",
    summary: "Needed support during transitions, but showed better object sharing."
  }
];

export const processingSteps = [
  "Upload Validated",
  "Feature Extraction",
  "Behavioural Analysis",
  "Explainable AI",
  "Report Generation"
];

export const evidenceData = [
  {
    title: "Grad-CAM focus",
    description: "The model highlighted face-to-caregiver alignment during guided play frames."
  },
  {
    title: "SHAP factors",
    description: "Sustained visual attention and prompt-response timing were the largest positive contributors."
  },
  {
    title: "LIME comparison",
    description: "Short repetitive hand movement windows reduced observation confidence in unstructured segments."
  }
];

export const assistantPrompts = [
  "What does Attention Stability mean in simple terms?",
  "How should I interpret observed trends over time?",
  "What questions should I ask a specialist during follow-up?"
];

export const assistantMessages = [
  {
    role: "assistant",
    content:
      "Attention Stability reflects how consistently the child maintained focus during the observation tasks. It is an observation signal, not a diagnosis."
  },
  {
    role: "assistant",
    content:
      "Observed trends help caregivers discuss patterns over time with professionals. They should be used alongside clinical judgment and direct assessment."
  }
];

export const resourceCards = [
  {
    name: "Lotus Child Development Centre",
    type: "Therapy Centre",
    distance: "3.2 km",
    location: "South Delhi",
    contact: "+91 11 5555 0142"
  },
  {
    name: "Bright Steps Paediatric Support",
    type: "Specialist",
    distance: "5.6 km",
    location: "Noida",
    contact: "+91 11 5555 0198"
  },
  {
    name: "Caregiver Learning Hub",
    type: "Educational Support",
    distance: "Online",
    location: "Virtual access",
    contact: "hello@caregiverhub.demo"
  }
];
