/** 맞히다 만 친구 문제의 쿼리. 소개 화면에서 돌아갈 때 쓴다. 이 탭에만 두고, 채점표가 나오면 지운다. */
import { read, write } from "../play/storage.ts";

const keyOf = (slug: string) => `pick:resume:${slug}`;

export const readResume = (slug: string): string | null => read("sessionStorage", keyOf(slug));
/** @param query 예: "p=abc". 몇 번째 문항인지(q)는 넣지 않는다. */
export const saveResume = (slug: string, query: string): void => write("sessionStorage", keyOf(slug), query);
export const clearResume = (slug: string): void => write("sessionStorage", keyOf(slug), null);
