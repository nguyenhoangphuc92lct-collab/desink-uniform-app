import { getStore } from "@netlify/blobs";
import type { Config } from "@netlify/functions";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-cache, no-store, must-revalidate",
  Pragma: "no-cache",
};

const STORE_NAME = "desink-realtime-state";
const STATE_KEY = "state";
const META_KEY = "meta";

export default async (req: Request) => {
  const store = getStore({ name: STORE_NAME, consistency: "strong" });

  if (req.method === "GET") {
    try {
      const current = await store.get(STATE_KEY, { type: "json" });
      if (!current) {
        return new Response(
          JSON.stringify({
            version: 0,
            db: null,
            updatedAt: null,
            eventLabel: "",
            clientId: "",
          }),
          { status: 200, headers: JSON_HEADERS }
        );
      }
      return new Response(JSON.stringify(current), {
        status: 200,
        headers: JSON_HEADERS,
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ ok: false, error: String(err) }),
        { status: 500, headers: JSON_HEADERS }
      );
    }
  }

  if (req.method === "POST") {
    try {
      const body = (await req.json()) as {
        db?: Record<string, unknown>;
        clientId?: string;
        eventLabel?: string;
      };

      if (!body || !body.db || !Array.isArray((body.db as { users?: unknown }).users)) {
        return new Response(
          JSON.stringify({ ok: false, error: "Invalid db payload" }),
          { status: 400, headers: JSON_HEADERS }
        );
      }

      const prevMeta = (await store.get(META_KEY, { type: "json" })) as {
        version?: number;
      } | null;
      const nextVersion = (prevMeta && typeof prevMeta.version === "number" ? prevMeta.version : 0) + 1;
      const updatedAt = new Date().toISOString();
      const clientId = String(body.clientId || "");
      const eventLabel = String(body.eventLabel || "Cập nhật dữ liệu hệ thống").trim();

      const stateRecord = {
        version: nextVersion,
        db: body.db,
        updatedAt,
        eventLabel,
        clientId,
      };
      const metaRecord = {
        version: nextVersion,
        updatedAt,
        eventLabel,
        clientId,
      };

      await Promise.all([
        store.setJSON(STATE_KEY, stateRecord),
        store.setJSON(META_KEY, metaRecord),
      ]);

      return new Response(
        JSON.stringify({ ok: true, version: nextVersion, updatedAt, eventLabel }),
        { status: 200, headers: JSON_HEADERS }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ ok: false, error: String(err) }),
        { status: 500, headers: JSON_HEADERS }
      );
    }
  }

  return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
    status: 405,
    headers: JSON_HEADERS,
  });
};

export const config: Config = {
  path: "/api/state",
  method: ["GET", "POST"],
};
