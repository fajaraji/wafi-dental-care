import next from "./.open-next/worker.js";
export * from "./.open-next/worker.js";
export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (
      path.startsWith("/images/") &&
      ["GET", "HEAD"].includes(request.method)
    ) {
      const object = await env.MEDIA.get(path.slice(1));
      if (object) {
        const headers = new Headers({
          "cache-control": "public,max-age=86400",
          etag: object.httpEtag,
        });
        object.writeHttpMetadata(headers);
        return new Response(request.method === "HEAD" ? null : object.body, {
          headers,
        });
      }
    }
    return next.fetch(request, env, ctx);
  },
};
