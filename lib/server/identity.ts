/** 로그인 없는 식별: IP HMAC(D19)과 브라우저 토큰·비공개 키 해시(D13, D22, D23). */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function ipSecret(): string {
  const secret = process.env.IP_HASH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("IP_HASH_SECRET must be set (16+ characters)");
  }
  return "development-only-ip-secret";
}

/** Caddy가 덮어쓰는 X-Real-IP만 믿는다. 없으면 모두 같은 "unknown"으로 묶인다. */
export function clientIp(request: Request): string {
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function hashIp(ip: string): string {
  return createHmac("sha256", ipSecret()).update(ip).digest("hex");
}

/** DB에는 IP 원문 대신 이 값만 저장한다. */
export function clientIpHash(request: Request): string {
  return hashIp(clientIp(request));
}

/** URL에 넣을 수 있는 무작위 값. 기본 32바이트(43자) */
export function newToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** token의 SHA-256이 저장된 해시와 같은지 일정 시간으로 비교한다. */
export function tokenMatches(token: unknown, storedHash: string): boolean {
  if (typeof token !== "string" || token.length === 0) return false;
  const actual = Buffer.from(sha256(token));
  const expected = Buffer.from(storedHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
