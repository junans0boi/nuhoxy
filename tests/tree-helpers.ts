/** 시각을 바꿔 가며 트리 API를 Request/Response로 부르는 도구 */
import { openDb } from "../lib/server/db.ts";
import { createTreeApi } from "../lib/server/tree-api.ts";

export const BEFORE = "2026-12-20T12:00:00+09:00";
export const LAST_MOMENT = "2026-12-24T23:59:59.999+09:00";
export const REVEAL = "2026-12-25T00:00:00+09:00";
export const AFTER = "2026-12-26T12:00:00+09:00";
export const DELETED = "2027-01-31T00:00:00+09:00";

export interface CallOptions {
  body?: unknown;
  key?: string;
  token?: string;
  ip?: string;
}

export function setup(db = openDb(":memory:")) {
  let current = new Date(BEFORE);
  const api = createTreeApi({ db: () => db, now: () => current });

  function request(method: string, { body, key, token, ip = "203.0.113.1" }: CallOptions = {}) {
    const headers = new Headers({ "x-real-ip": ip });
    if (key !== undefined) headers.set("x-tree-key", key);
    if (token !== undefined) headers.set("x-letter-token", token);
    if (body !== undefined) headers.set("content-type", "application/json");
    return new Request("http://localhost/api/tree", {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function read(response: Response) {
    const text = await response.text();
    return { status: response.status, text, data: text ? JSON.parse(text) : null };
  }

  const params = <T>(value: T) => ({ params: Promise.resolve(value) });

  return {
    db,
    api,
    at(time: string) {
      current = new Date(time);
    },
    createTree: async (nickname = "산타", options: CallOptions = {}) =>
      read(await api.createTree(request("POST", { body: { nickname }, ...options }), params({}))),
    publicTree: async (id: string) => read(await api.publicTree(request("GET"), params({ id }))),
    writeLetter: async (id: string, letter: Record<string, unknown> = {}, options: CallOptions = {}) => {
      const body = { nickname: "루돌프", body: "메리 크리스마스", ornament: "bell", ...letter };
      return read(await api.createLetter(request("POST", { body, ...options }), params({ id })));
    },
    readLetter: async (id: string, letterId: string, options: CallOptions = {}) =>
      read(await api.readLetter(request("GET", options), params({ id, letterId }))),
    updateLetter: async (id: string, letterId: string, options: CallOptions = {}) =>
      read(await api.updateLetter(request("PUT", options), params({ id, letterId }))),
    deleteLetter: async (id: string, letterId: string, options: CallOptions = {}) =>
      read(await api.deleteLetter(request("DELETE", options), params({ id, letterId }))),
    ownerTree: async (id: string, key?: string) =>
      read(await api.ownerTree(request("GET", { key }), params({ id }))),
    reportLetter: async (id: string, letterId: string, key?: string) =>
      read(await api.reportLetter(request("POST", { key }), params({ id, letterId }))),
  };
}
