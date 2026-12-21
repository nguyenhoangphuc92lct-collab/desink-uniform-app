import { getStore } from "@netlify/blobs";
import type { Config } from "@netlify/functions";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-cache, no-store, must-revalidate",
  Pragma: "no-cache",
};

export default async () => {
  try {
    const store = getStore({ name: "desink-realtime-state", consistency: "strong" });
    const meta = (await store.get("meta", { type: "json" })) as {
      version?: number;
      updatedAt?: string | null;
      eventLabel?: string;
      clientId?: string;
    } | null;

    return new Response(
      JSON.stringify({
        version: meta && typeof meta.version === "number" ? meta.version : 0,
        updatedAt: meta?.updatedAt ?? null,
        eventLabel: meta?.eventLabel ?? "",
        clientId: meta?.clientId ?? "",
        ts: Date.now(),
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err) }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
};

export const config: Config = {
  path: "/api/version",
  method: ["GET"],
};
