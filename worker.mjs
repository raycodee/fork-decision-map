import { analyze } from "./analysis.mjs";
// Sites verifies the visitor and sets these headers at its edge.
export async function route(request, assets, db, apiKey) {
  const url = new URL(request.url);
  const path = url.pathname;
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
  };
  if (path === "/" || path === "/index.html") {
    return new Response(assets["/index.html"], {
      headers: { ...headers, "Content-Type": "text/html;charset=utf-8" },
    });
  }
  const accountPage = path === "/account.html";
  if (path !== "/api/analyze" && !Object.hasOwn(assets, path))
    return new Response("Not found", { status: 404, headers });
  const id = request.headers.get("oai-authenticated-user-id");
  if (!id || !request.headers.get("oai-authenticated-user-email")) {
    if (accountPage)
      return new Response(
        assets[path].replace(
          'href="workspace.html?start"',
          'href="/signin-with-chatgpt?return_to=%2Fworkspace.html%3Fstart"',
        ),
        { headers: { ...headers, "Content-Type": "text/html;charset=utf-8" } },
      );
    if (path !== "/workspace.html")
      return new Response("Sign in required", { status: 401, headers });
    const destination =
      "/workspace.html" +
      (url.searchParams.has("reset")
        ? "?reset"
        : url.searchParams.has("start")
          ? "?start"
          : "");
    return new Response(null, {
      status: 302,
      headers: {
        ...headers,
        Location:
          "/signin-with-chatgpt?return_to=" + encodeURIComponent(destination),
      },
    });
  }
  if (path === "/api/analyze") return analyze(request, db, id, apiKey, headers);
  if (accountPage || path === "/workspace.html") {
    const next =
      "/workspace.html" +
      (url.searchParams.has("reset")
        ? "?reset"
        : url.searchParams.has("start") || accountPage
          ? "?start"
          : "");
    const redirect = () =>
      new Response(null, {
        status: 303,
        headers: { ...headers, Location: next },
      });
    if (request.method === "POST") {
      if (
        !accountPage ||
        request.headers.get("Origin") !== url.origin ||
        request.headers.get("Content-Type")?.split(";")[0] !==
          "application/x-www-form-urlencoded"
      )
        return new Response("Invalid request", { status: 403, headers });
      await db
        .prepare("INSERT OR IGNORE INTO fork_accounts(user_id) VALUES (?)")
        .bind(id)
        .run();
      return redirect();
    }
    const account = await db
      .prepare("SELECT 1 FROM fork_accounts WHERE user_id = ?")
      .bind(id)
      .first();
    if (!account) {
      const action =
        "/account.html" + (url.searchParams.has("reset") ? "?reset" : "");
      const page = assets["/account.html"]
        .replace(
          /<p>.*?<\/p>/,
          "<p>You’re signed in with ChatGPT. Create your Fork account to set your priorities and compare jobs.</p>",
        )
        .replace(
          /<div id="action">.*?<\/div>/,
          '<form method="post" action="' +
            action +
            '"><button type="submit" class="cta">Create account →</button></form>',
        )
        .replace(
          /<footer>.*?<\/footer>/,
          '<footer><a target="_top" href="/signout-with-chatgpt?return_to=%2Faccount.html">Use a different account</a></footer>',
        );
      return new Response(page, {
        headers: { ...headers, "Content-Type": "text/html;charset=utf-8" },
      });
    }
    if (accountPage) return redirect();
  }
  if (path === "/workspace.html") {
    const key = encodeURIComponent(id);
    const html = assets[path].replace(
      'data-account="local"',
      () => 'data-account="' + key + '"' + (apiKey ? ' data-cloud="yes"' : ""),
    );
    return new Response(html, {
      headers: { ...headers, "Content-Type": "text/html;charset=utf-8" },
    });
  }
  return new Response(assets[path], {
    headers: {
      ...headers,
      "Content-Type": path.endsWith(".txt")
        ? "text/plain"
        : "text/javascript;charset=utf-8",
    },
  });
}
