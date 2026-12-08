/** 저장소에 담긴 원본 콘텐츠(D6). 새 테스트는 파일을 만들고 이 목록에 넣는다. 순서가 허브 목록 순서다. */
import type { Test } from "../../lib/tests/types.ts";
import { dopamine } from "./dopamine.ts";
import { love } from "./love.ts";
import { meme } from "./meme.ts";
import { psycho } from "./psycho.ts";
import { quit } from "./quit.ts";

export const LOCAL_TESTS: readonly Test[] = [dopamine, psycho, quit, love, meme];
