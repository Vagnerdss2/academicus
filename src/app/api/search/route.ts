import { parseSearchCriteria } from "@/lib/search/params";
import { parseQuery } from "@/lib/search/query";
import { searchPublications } from "@/lib/search/service";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const criteria = parseSearchCriteria(url.searchParams);

  if (criteria.query.length === 0 || parseQuery(criteria.query).isEmpty) {
    return Response.json(
      { error: "Informe o parâmetro q com o tema da busca." },
      { status: 400 },
    );
  }

  try {
    const response = await searchPublications(criteria);
    return Response.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "[academicus] falha inesperada na busca:",
      error instanceof Error ? error.message : "erro desconhecido",
    );
    return Response.json(
      { error: "Não foi possível concluir a busca agora." },
      { status: 500 },
    );
  }
}
