import { approvedPassages } from "@/lib/knowledge/approved-corpus";
import { apiError, ok } from "@/lib/server/api-response";
import { findGeneralAutismInformation } from "@/lib/server/guidance/web-fallback";

const unsafePattern = /\b(diagnos|risk score|treat(?:ment)? plan|medication|emergency|urgent|prescri)/i;
const clearlyUnrelatedPattern = /\b(bake|baking|recipe|cake|weather|forecast|football|cricket|sports score|stock|bitcoin|programming|javascript|coding|politics|election|movie|restaurant|hotel|flight)\b/i;
const caregiverConcernPattern = /\b(name|respond(?:ing)?|response|call(?:ing)?|faces?|facial|expressions?|speak|speech|talk|language|sensory|noise|sounds?|play|friend|social|eye contact|stimm(?:ing)?|meltdown)\b/i;

function caregiverConcernAnswer(question: string) {
  const normalized = question.toLowerCase();
  const details: string[] = [];

  if (/\b(name|respond(?:ing)?|response|call(?:ing)?)\b/.test(normalized)) {
    details.push("Because you mentioned responding to a name, note whether the response changes with distance, background noise, a familiar versus unfamiliar speaker, or when the child is focused on an activity. Also note how they respond to other everyday sounds.");
  }
  if (/\b(faces?|facial|expressions?)\b/.test(normalized)) {
    details.push("Because you mentioned facial expressions, describe what you observed in neutral terms - for example, the expression, the situation, how long it lasted, and whether it appeared during play, excitement, frustration, or a routine change.");
  }
  if (/\b(speak|speech|talk|language)\b/.test(normalized)) {
    details.push("For communication concerns, note the words, gestures, sounds, or other ways the child uses to communicate, and whether the pattern differs across people or settings.");
  }
  if (/\b(sensory|noise|sounds?)\b/.test(normalized)) {
    details.push("For sensory concerns, note the trigger, the child's response, what helped, and whether the same pattern happens repeatedly.");
  }
  if (/\b(play|friend|social)\b/.test(normalized)) {
    details.push("For play or social concerns, note the activity, who was present, how the child joined or declined, and what happened before and after the interaction.");
  }

  const nextStep = "These observations can be useful to discuss with the child's doctor, but no one behaviour, recording, or report can establish autism. If you remain concerned, share the examples and ask about developmental screening. If the child has lost skills they previously had, contact their doctor promptly.";
  return {
    answer: `${details.join(" ")} ${nextStep}`,
    passages: [{ id: "cdc-specific-caregiver-concerns", title: "CDC: Autism signs and developmental concerns", sourceUrl: "https://www.cdc.gov/autism/signs-symptoms/" }],
    refused: false,
    source: "approved-corpus" as const,
  };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const question = typeof body.question === "string" ? body.question.trim() : "";

  if (!question || question.length > 800) return apiError(422, "INVALID_INPUT", "Ask one English question of up to 800 characters.");
  if (!/^[\x00-\x7F]+$/.test(question)) return apiError(422, "INVALID_INPUT", "The educational assistant currently supports English questions only.");
  if (clearlyUnrelatedPattern.test(question)) return apiError(422, "OUT_OF_SCOPE", "IASP is an autism-focused educational assistant and cannot answer this unrelated question.");
  if (unsafePattern.test(question)) return ok({ answer: "I cannot diagnose, assign a risk score, recommend treatment, prescribe medication, or make an urgency decision. Please discuss those concerns with a qualified clinician or appropriate local service.", passages: [], refused: true });
  if (caregiverConcernPattern.test(question)) return ok(caregiverConcernAnswer(question));

  const terms = question.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const rankedCandidates = approvedPassages
    .map((passage) => ({ passage, score: passage.keywords.filter((keyword) => terms.includes(keyword)).length }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score);
  const highestScore = rankedCandidates[0]?.score ?? 0;
  const ranked = rankedCandidates.filter((item) => item.score >= Math.max(1, Math.ceil(highestScore * 0.6))).slice(0, 3);

  if (ranked.length) {
    return ok({
      answer: ranked.map((item) => item.passage.text).join(" "),
      passages: ranked.map((item) => ({ id: item.passage.id, title: item.passage.title, sourceUrl: item.passage.sourceUrl })),
      refused: false,
      source: "approved-corpus",
    });
  }

  try {
    const webAnswer = await findGeneralAutismInformation(`${question} autism`);
    if (webAnswer) return ok({ answer: webAnswer.answer, passages: [webAnswer.passage], refused: false, source: "general-web" });
  } catch {
    // A public-web fallback must never make the educational assistant unavailable.
  }
  return apiError(503, "WEB_SEARCH_UNAVAILABLE", "IASP could not retrieve a general web source for that autism-related question. Please try again later or rephrase your question.");
}
