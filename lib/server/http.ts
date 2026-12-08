/** API 공통: JSON 응답, 오류 형식, 본문 크기 제한. */

/** 오류 응답 본문: { "error": { "code": "...", "message": "화면에 보여줄 한국어" } } */
export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function jsonError(status: number, code: string, message: string): Response {
  return json({ error: { code, message } }, status);
}

export const DEFAULT_BODY_LIMIT = 4096;

/** 본문을 maxBytes까지만 읽어 JSON으로 푼다. Content-Type이 JSON이 아니면 415, 넘으면 413, 못 풀면 400. */
export async function readJson(request: Request, maxBytes = DEFAULT_BODY_LIMIT): Promise<unknown> {
  // 다른 사이트가 방문자의 브라우저로 몰래 쓰게 하는 것(방문자 IP로 제한 우회)을 막는다.
  // application/json은 브라우저가 사전 확인(preflight) 없이는 다른 출처로 보내지 못한다.
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw new ApiError(415, "unsupported_type", "요청 형식이 올바르지 않아요.");
  const tooLarge = () => new ApiError(413, "body_too_large", "내용이 너무 커요.");
  if (Number(request.headers.get("content-length")) > maxBytes) throw tooLarge();

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ApiError(400, "invalid_json", "요청 형식이 올바르지 않아요.");
  }
}

/** readJson 결과가 객체가 아니면 400 */
export async function readJsonObject(request: Request, maxBytes?: number): Promise<Record<string, unknown>> {
  const body = await readJson(request, maxBytes);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ApiError(400, "invalid_body", "요청 형식이 올바르지 않아요.");
  }
  return body as Record<string, unknown>;
}

/**
 * 라우트 핸들러를 감싼다. ApiError는 그 상태 코드로, 그 밖의 예외는 500으로 바꾼다.
 * 예) export const POST = apiHandler(async (request) => json({ ok: true }));
 */
export function apiHandler<Context = unknown>(
  handler: (request: Request, context: Context) => Response | Promise<Response>,
) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) return jsonError(error.status, error.code, error.message);
      // 요청 본문과 주소에는 개인 정보가 있을 수 있어 예외만 남긴다.
      console.error(error);
      return jsonError(500, "internal", "잠시 후 다시 시도해 주세요.");
    }
  };
}
