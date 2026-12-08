/**
 * 트리 편지 API (D15~D22). DB와 시각을 주입할 수 있어 공개 전·후·삭제 후를 테스트한다.
 * 공개 시각 전에는 어떤 응답에도 편지의 닉네임·본문·장식을 담지 않는다(작성자 본인 조회만 예외).
 */
import { DAILY_TREES_PER_IP, LETTERS_PER_TREE, type PublicTree } from "../tree/shared.ts";
import { type Db, getDb, transaction } from "./db.ts";
import { ApiError, apiHandler, json, readJsonObject } from "./http.ts";
import { enforceIpLimit } from "./rate-limit.ts";
import { type TreeTimes, treeTimes } from "./tree-config.ts";
import { parseNickname } from "./tree-input.ts";
import { countAllLetters, ensureTreeSchema, findTree, insertTree, type TreeRow } from "./tree-store.ts";

type Params<T> = { params: Promise<T> };
export type TreeContext = Params<{ id: string }>;

export interface TreeApiDeps {
  db?: () => Db;
  now?: () => Date;
  times?: () => TreeTimes;
}

const notFound = () => new ApiError(404, "not_found", "트리를 찾을 수 없어요. 링크를 확인해 주세요.");
const closed = () => new ApiError(403, "closed", "공개 시각이 지나 더 이상 쓰거나 고칠 수 없어요.");

export function createTreeApi({ db: openDb = getDb, now = () => new Date(), times = treeTimes }: TreeApiDeps = {}) {
  /** 요청 한 번의 DB·시각. 시각은 처음 한 번만 읽어 요청 안에서 판정이 바뀌지 않게 한다. */
  function begin() {
    const db = openDb();
    ensureTreeSchema(db);
    const at = now();
    const { revealAt } = times();
    return { db, at, revealed: at >= revealAt, revealAt };
  }

  function requireTree(db: Db, id: string): TreeRow {
    const tree = findTree(db, id);
    if (!tree) throw notFound();
    return tree;
  }

  return {
    createTree: apiHandler(async (request) => {
      const body = await readJsonObject(request);
      const nickname = parseNickname(body.nickname);
      const { db, at, revealed } = begin();
      if (revealed) throw closed();
      const created = transaction(db, () => {
        enforceIpLimit(request, "tree:create", DAILY_TREES_PER_IP, { db, now: at });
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
  };
}

export const treeApi = createTreeApi();
