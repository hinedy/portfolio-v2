import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { renderMarkdownRoute } from "./lib/markdown";

// ponytail: exact "text/markdown" match only; add q-value parsing if agents send exotic Accept headers
function wantsMarkdown(accept: string | null): boolean {
  return accept !== null && /text\/markdown/i.test(accept);
}

function withVary(response: Response): Response {
  const parts = new Set(
    (response.headers.get("vary") ?? "")
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
  );
  parts.add("Accept");
  parts.add("Accept-Encoding");
  const vary = [...parts].join(", ");
  try {
    response.headers.set("vary", vary);
    return response;
  } catch {
    // immutable headers (redirects, cached responses) — rebuild
    const headers = new Headers(response.headers);
    headers.set("vary", vary);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      if (!url.pathname.startsWith("/api") && wantsMarkdown(request.headers.get("accept"))) {
        const { status, body } = await renderMarkdownRoute(url.pathname);
        return new Response(body, {
          status,
          headers: {
            "content-type": "text/markdown; charset=utf-8",
            vary: "Accept, Accept-Encoding",
          },
        });
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(withVary(response));
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
