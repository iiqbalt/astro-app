import type { APIRoute } from "astro";

// Sumber quote: dummyjson.com (api.quotable.io sudah tidak aktif)
export const GET: APIRoute = async () => {
  try {
    const response = await fetch("https://dummyjson.com/quotes/random", {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Upstream ${response.status}`);

    const data = await response.json();
    return new Response(
      JSON.stringify({ content: data.quote, author: data.author }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: "Failed to fetch quote" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
