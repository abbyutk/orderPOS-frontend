import type { NextApiRequest, NextApiResponse } from "next";

export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBody(req: NextApiRequest): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

const GUEST_GET_PREFIXES = [
  "restro/list",
  "restro/dishes",
  "restro/categories",
];

function isCustomerPath(path: string) {
  return path === "customer" || path.startsWith("outlet/");
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const base = process.env.POS_API_URL || "http://172.18.0.1:8080";
  const parts = (req.query.path as string[]) || [];
  const path = parts.join("/");
  const searchIndex = req.url?.indexOf("?") ?? -1;
  const search = searchIndex >= 0 ? req.url!.slice(searchIndex) : "";
  const target = `${base}/${path}${search}`;

  const headers: Record<string, string> = {
    "ngrok-skip-browser-warning": "true",
  };
  const incomingAuth = req.headers.authorization;
  const isGuestGet =
    req.method === "GET" &&
    GUEST_GET_PREFIXES.some((p) => path === p || path.startsWith(`${p}?`));

  // Guest customer session APIs are unauthenticated.
  if (incomingAuth) {
    headers.Authorization = String(incomingAuth);
  } else if (!isCustomerPath(path) && isGuestGet && process.env.POS_READ_TOKEN) {
    headers.Authorization = `Bearer ${process.env.POS_READ_TOKEN}`;
  }

  if (req.headers["content-type"]) {
    headers["Content-Type"] = String(req.headers["content-type"]);
  }

  let body: Buffer | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    body = await readRawBody(req);
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: body && body.length ? new Uint8Array(body) : undefined,
    });
    const buf = Buffer.from(await upstream.arrayBuffer());
    const contentType = upstream.headers.get("content-type");
    if (contentType) res.setHeader("Content-Type", contentType);
    res.status(upstream.status).send(buf);
  } catch (err) {
    res.status(502).json({
      success: false,
      message: err instanceof Error ? err.message : "Upstream proxy failed",
      data: null,
    });
  }
}
