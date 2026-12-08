import { isLaunched } from "@/lib/launch";
import { handleVote } from "@/lib/minority/vote";
import { getDb } from "@/lib/server/db";
import { apiHandler, jsonError } from "@/lib/server/http";

/** 오픈 전에는 투표를 받지 않는다(lib/launch.ts). 페이지와 달리 요청 시각으로 판정한다. */
export const POST = apiHandler((request) =>
  isLaunched("minority") ? handleVote(request, getDb()) : jsonError(404, "not_found", "아직 열리지 않았어요."),
);
