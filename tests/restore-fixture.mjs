import worker from "../src/worker.ts";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const origin = "https://demo.example";
export function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  for (const name of ["0001.sql", "0002_scoped_sources.sql"])
    sqlite.exec(
      readFileSync(new URL("../migrations/" + name, import.meta.url), "utf8"),
    );
  const prepare = (sql, params = []) => ({
    bind: (...v) => prepare(sql, v),
    first: async () => sqlite.prepare(sql).get(...params) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
    run: async () => sqlite.prepare(sql).run(...params),
  });
  let beforeBatch = () => {};
  const env = {
    DB: {
      prepare,
      batch: async (stmts) => {
        beforeBatch();
        sqlite.exec("BEGIN");
        try {
          for (const s of stmts) await s.run();
          sqlite.exec("COMMIT");
          return [];
        } catch (e) {
          sqlite.exec("ROLLBACK");
          throw e;
        }
      },
    },
    PUBLIC_ORIGIN: origin,
    OWNER_API_TOKEN: "fictional",
  };
  const call = async (body, token = "fictional", base = "") => {
    const response = await worker.fetch(
      new Request(
        origin + base + "/api/" + (body ? "restore-collection" : "export"),
        {
          method: body ? "POST" : "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: body && JSON.stringify(body),
        },
      ),
      env,
      { waitUntil() {} },
    );
    return { status: response.status, body: await response.json() };
  };
  return {
    sqlite,
    env,
    call,
    race(fn) {
      beforeBatch = fn;
    },
  };
}
