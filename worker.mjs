// Sites verifies the visitor and sets these headers at its edge.
export async function route(request, assets) {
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
  if (!Object.hasOwn(assets, path))
    return new Response("Not found", { status: 404, headers });
  const id = request.headers.get("oai-authenticated-user-id");
  if (!id || !request.headers.get("oai-authenticated-user-email")) {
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
  if (path === "/workspace.html") {
    const key = encodeURIComponent(id);
    const html = assets[path].replace(
      'data-account="local"',
      () => 'data-account="' + key + '"',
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
