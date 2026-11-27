import { ok } from "@/lib/server/api-response";
import { supportResources } from "@/lib/resources/directory";

export async function GET(request: Request) {
  const url = new URL(request.url); const query = (url.searchParams.get("q") ?? "").trim().toLowerCase(); const category = (url.searchParams.get("category") ?? "").trim().toLowerCase();
  const resources = supportResources.filter((resource) => {
    const searchable = `${resource.name} ${resource.category} ${resource.city} ${resource.state} ${resource.address}`.toLowerCase();
    return (!query || searchable.includes(query)) && (!category || resource.category.toLowerCase() === category);
  });
  return ok({ resources, categories: [...new Set(supportResources.map((resource) => resource.category))] });
}
