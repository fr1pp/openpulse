import { existsSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";

import type { Context } from "hono";

const IMMUTABLE = "public, max-age=31536000, immutable";

/**
 * Serves the built client. A path with no matching file gets `index.html`, so the
 * client router can handle it; a missing file with an extension is a real 404.
 */
export function createStaticHandler(root: string) {
  if (!existsSync(join(root, "index.html"))) return null;

  return async (c: Context): Promise<Response> => {
    let pathname: string;
    try {
      pathname = decodeURIComponent(new URL(c.req.url).pathname);
    } catch {
      return c.notFound();
    }
    const path = normalize(join(root, pathname));
    const inside = path === root || path.startsWith(root + sep);

    if (inside && pathname !== "/") {
      const file = Bun.file(path);
      if ((await file.exists()) && !(await isDirectory(file))) {
        return new Response(file, {
          headers: pathname.startsWith("/assets/") ? { "Cache-Control": IMMUTABLE } : undefined,
        });
      }
      if (extname(pathname) !== "") return c.notFound();
    }
    return new Response(Bun.file(join(root, "index.html")), {
      headers: { "Cache-Control": "no-cache" },
    });
  };
}

async function isDirectory(file: Bun.BunFile): Promise<boolean> {
  return (await file.stat()).isDirectory();
}
