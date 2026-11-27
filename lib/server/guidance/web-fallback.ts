export interface GeneralWebAnswer {
  answer: string;
  passage: { id: string; title: string; sourceUrl: string };
}

interface SearchResponse { query?: { search?: Array<{ pageid?: number; title?: string }> } }
interface ExtractResponse { query?: { pages?: Record<string, { title?: string; extract?: string }> } }

export async function findGeneralAutismInformation(question: string): Promise<GeneralWebAnswer | null> {
  const searchUrl = new URL("https://en.wikipedia.org/w/api.php");
  searchUrl.search = new URLSearchParams({ action: "query", list: "search", srsearch: question, srlimit: "1", format: "json" }).toString();
  const searchResponse = await fetch(searchUrl, { headers: { "user-agent": "IASP educational guidance/1.0" }, signal: AbortSignal.timeout(8000) });
  if (!searchResponse.ok) return null;
  const search = await searchResponse.json() as SearchResponse;
  const result = search.query?.search?.[0];
  if (!result?.pageid || !result.title) return null;

  const extractUrl = new URL("https://en.wikipedia.org/w/api.php");
  extractUrl.search = new URLSearchParams({ action: "query", prop: "extracts", exintro: "1", explaintext: "1", pageids: String(result.pageid), format: "json" }).toString();
  const extractResponse = await fetch(extractUrl, { headers: { "user-agent": "IASP educational guidance/1.0" }, signal: AbortSignal.timeout(8000) });
  if (!extractResponse.ok) return null;
  const extractPayload = await extractResponse.json() as ExtractResponse;
  const page = extractPayload.query?.pages?.[String(result.pageid)];
  const extract = page?.extract?.replace(/\s+/g, " ").trim();
  if (!extract) return null;

  const title = page?.title || result.title;
  return {
    answer: `General web information: ${extract.slice(0, 900)}`,
    passage: { id: `web-wikipedia-${result.pageid}`, title: `Wikipedia: ${title}`, sourceUrl: `https://en.wikipedia.org/?curid=${result.pageid}` }
  };
}
