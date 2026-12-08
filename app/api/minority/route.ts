import { handleVote } from "@/lib/minority/vote";
import { getDb } from "@/lib/server/db";
import { apiHandler } from "@/lib/server/http";

export const POST = apiHandler((request) => handleVote(request, getDb()));
