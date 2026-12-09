/** 브라우저에서 트리 API를 부른다. 키와 토큰은 주소가 아니라 헤더에 담는다. */
import { LETTER_TOKEN_HEADER, TREE_KEY_HEADER } from "./shared.ts";

export class TreeError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface TreeRequest {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  key?: string;
  token?: string;
}

export async function treeFetch<T>(path: string, { method = "GET", body, key, token }: TreeRequest = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (key) headers[TREE_KEY_HEADER] = key;
  if (token) headers[LETTER_TOKEN_HEADER] = token;

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new TreeError(0, "network", "연결이 불안정해요. 잠시 후 다시 시도해 주세요.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new TreeError(response.status, data?.error?.code ?? "unknown", data?.error?.message ?? "잠시 후 다시 시도해 주세요.");
  }
  return data as T;
}

export const errorMessage = (error: unknown): string =>
  error instanceof TreeError ? error.message : "잠시 후 다시 시도해 주세요.";

/** 다시 시도하면 나아질 수 있는 실패(연결 끊김, 서버 오류). 없는 트리·틀린 키는 아니다. */
export const isRetryable = (error: unknown): boolean =>
  !(error instanceof TreeError) || error.status === 0 || error.status === 429 || error.status >= 500;

/** 이 브라우저에서 단 편지의 수정 토큰 (D22) */
export interface SavedLetter {
  letterId: string;
  token: string;
}

const storageKey = (treeId: string) => `nuhoxy:tree:${treeId}`;

export function loadSavedLetters(treeId: string): SavedLetter[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey(treeId)) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item) => typeof item?.letterId === "string" && typeof item?.token === "string");
  } catch {
    return [];
  }
}

/** 저장소가 막혀 있으면 false (수정·삭제를 할 수 없게 된다) */
export function storeSavedLetters(treeId: string, letters: SavedLetter[]): boolean {
  try {
    if (letters.length === 0) localStorage.removeItem(storageKey(treeId));
    else localStorage.setItem(storageKey(treeId), JSON.stringify(letters));
    return true;
  } catch {
    return false;
  }
}
