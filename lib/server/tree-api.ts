/**
 * 트리 편지 API (D15~D22). DB와 시각을 주입할 수 있어 공개 전·후·삭제 후를 테스트한다.
 * 공개 시각 전에는 어떤 응답에도 편지의 닉네임·본문·장식을 담지 않는다(작성자 본인 조회만 예외).
 */
import {
  DAILY_LETTERS_PER_IP,
  DAILY_TREES_PER_IP,
  LETTER_TOKEN_HEADER,
  LETTERS_PER_TREE,
  type OwnerTree,
  type PublicTree,
  TREE_KEY_HEADER,
} from "../tree/shared.ts";
import { type Db, getDb, transaction } from "./db.ts";
import { ApiError, apiHandler, json, readJsonObject } from "./http.ts";
import { clientIpHash, tokenMatches } from "./identity.ts";
import { enforceIpLimit } from "./rate-limit.ts";
import { type TreeTimes, treeTimes } from "./tree-config.ts";
import { parseLetter, parseNickname } from "./tree-input.ts";
import {
  countAllLetters,
  countVisibleLetters,
  deleteLetter,
  ensureTreeSchema,
  findLetter,
  findTree,
  insertLetter,
  insertTree,
  listVisibleLetters,
  purgeExpired,
  reportLetter,
  type TreeRow,
  updateLetter,
} from "./tree-store.ts";

type Params<T> = { params: Promise<T> };
export type TreeContext = Params<{ id: string }>;
export type LetterContext = Params<{ id: string; letterId: string }>;

export interface TreeApiDeps {
  db?: () => Db;
  now?: () => Date;
  times?: () => TreeTimes;
}

const notFound = () => new ApiError(404, "not_found", "트리를 찾을 수 없어요. 링크를 확인해 주세요.");
// 없는 편지와 틀린 토큰을 구별해 알려 주지 않는다.
const letterNotFound = () => new ApiError(404, "not_found", "편지를 찾을 수 없어요.");
const closed = () => new ApiError(403, "closed", "공개 시각이 지나 더 이상 쓰거나 고칠 수 없어요.");

/**
 * IP 하루 제한(D18)을 트리 문구로 알린다. 같은 와이파이·회사망은 IP를 함께 쓰므로
 * "네가 다 썼다"가 아니라 "이 인터넷 연결에서"라고 말한다. 오류 코드는 그대로 둔다.
 */
function limitPerIp(request: Request, scope: string, limit: number, message: string, options: { db: Db; now: Date }) {
  try {
    enforceIpLimit(request, scope, limit, options);
  } catch (error) {
    if (error instanceof ApiError && error.code === "rate_limited") throw new ApiError(429, error.code, message);
    throw error;
  }
}

export function createTreeApi({ db: openDb = getDb, now = () => new Date(), times = treeTimes }: TreeApiDeps = {}) {
  /**
   * 요청 한 번의 DB·시각. 시각은 처음 한 번만 읽어 요청 안에서 판정이 바뀌지 않게 한다.
   * 삭제 시각이 지났으면 데이터를 지우고 410으로 끝낸다(D17).
   */
  function begin() {
    const db = openDb();
    ensureTreeSchema(db);
    const at = now();
    const schedule = times();
    if (purgeExpired(db, at, schedule)) {
      throw new ApiError(410, "expired", "보관 기간이 끝나 트리와 편지를 모두 삭제했어요.");
    }
    return { db, at, revealed: at >= schedule.revealAt, revealAt: schedule.revealAt };
  }

  function requireTree(db: Db, id: string): TreeRow {
    const tree = findTree(db, id);
    if (!tree) throw notFound();
    return tree;
  }

  /** 작성자 토큰이 맞는 편지만 돌려준다(D22). */
  function requireOwnLetter(db: Db, request: Request, treeId: string, letterId: string) {
    const found = findLetter(db, treeId, letterId);
    if (!found || !tokenMatches(request.headers.get(LETTER_TOKEN_HEADER), found.tokenHash)) throw letterNotFound();
    return found.letter;
  }

  /** 비공개 키가 맞는 트리만 돌려준다. 없는 트리와 틀린 키는 같은 404다(D13). */
  function requireOwnTree(db: Db, request: Request, id: string): TreeRow {
    const tree = findTree(db, id);
    if (!tree || !tokenMatches(request.headers.get(TREE_KEY_HEADER), tree.keyHash)) throw notFound();
    return tree;
  }

  return {
    createTree: apiHandler(async (request) => {
      const body = await readJsonObject(request);
      const nickname = parseNickname(body.nickname);
      const { db, at, revealed } = begin();
      if (revealed) throw closed();
      const created = transaction(db, () => {
        limitPerIp(
          request,
          "tree:create",
          DAILY_TREES_PER_IP,
          `오늘은 이 인터넷 연결에서 트리를 더 만들 수 없어요(하루 ${DAILY_TREES_PER_IP}개). 내일 다시 시도해 주세요.`,
          { db, now: at },
        );
        return insertTree(db, nickname, at);
      });
      return json(created, 201);
    }),

    publicTree: apiHandler(async (_request, context: TreeContext) => {
      const { id } = await context.params;
      const { db, revealed } = begin();
      const tree = requireTree(db, id);
      const info: PublicTree = {
        ownerNickname: tree.ownerNickname,
        closed: revealed,
        full: countAllLetters(db, id) >= LETTERS_PER_TREE,
      };
      return json(info);
    }),

    createLetter: apiHandler(async (request, context: TreeContext) => {
      const { id } = await context.params;
      const body = await readJsonObject(request);
      const { db, at, revealed } = begin();
      requireTree(db, id);
      if (revealed) throw closed();
      const input = parseLetter(body);
      // 개수 확인과 저장을 한 쓰기 트랜잭션에 묶어야 동시 요청에도 상한이 지켜진다.
      const created = transaction(db, () => {
        if (countAllLetters(db, id) >= LETTERS_PER_TREE) {
          throw new ApiError(409, "tree_full", `트리가 편지로 가득 찼어요. 한 트리에는 ${LETTERS_PER_TREE}통까지 달 수 있어요.`);
        }
        limitPerIp(
          request,
          "tree:letter",
          DAILY_LETTERS_PER_IP,
          `오늘은 이 인터넷 연결에서 편지를 더 쓸 수 없어요(하루 ${DAILY_LETTERS_PER_IP}통). 내일 다시 시도해 주세요.`,
          { db, now: at },
        );
        return insertLetter(db, id, input, clientIpHash(request), at);
      });
      return json(created, 201);
    }),

    readLetter: apiHandler(async (request, context: LetterContext) => {
      const { id, letterId } = await context.params;
      const { db } = begin();
      return json(requireOwnLetter(db, request, id, letterId));
    }),

    updateLetter: apiHandler(async (request, context: LetterContext) => {
      const { id, letterId } = await context.params;
      const body = await readJsonObject(request);
      const { db, revealed } = begin();
      transaction(db, () => {
        requireOwnLetter(db, request, id, letterId);
        if (revealed) throw closed();
        updateLetter(db, letterId, parseLetter(body));
      });
      return json({ ok: true });
    }),

    deleteLetter: apiHandler(async (request, context: LetterContext) => {
      const { id, letterId } = await context.params;
      const { db, revealed } = begin();
      transaction(db, () => {
        requireOwnLetter(db, request, id, letterId);
        if (revealed) throw closed();
        deleteLetter(db, letterId);
      });
      return json({ ok: true });
    }),

    ownerTree: apiHandler(async (request, context: TreeContext) => {
      const { id } = await context.params;
      const { db, at, revealed, revealAt } = begin();
      const { ownerNickname } = requireOwnTree(db, request, id);
      // 공개 전에는 편지를 읽는 질의 자체를 하지 않고 개수만 센다(D15).
      const body: OwnerTree = revealed
        ? { revealed, ownerNickname, count: countVisibleLetters(db, id), letters: listVisibleLetters(db, id) }
        : { revealed, ownerNickname, count: countVisibleLetters(db, id), opensInMs: revealAt.getTime() - at.getTime() };
      return json(body);
    }),

    reportLetter: apiHandler(async (request, context: LetterContext) => {
      const { id, letterId } = await context.params;
      const { db, at, revealed } = begin();
      requireOwnTree(db, request, id);
      // 공개 전에 답이 달라지면 편지가 있는지 알 수 있으므로 시각을 먼저 본다.
      if (!revealed) throw new ApiError(403, "not_open", "공개 시각이 지난 뒤에 신고할 수 있어요.");
      const found = transaction(db, () => reportLetter(db, id, letterId, at));
      if (!found) throw letterNotFound();
      return json({ ok: true });
    }),
  };
}

export const treeApi = createTreeApi();
