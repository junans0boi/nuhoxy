/** 로그인 없는 식별: IP HMAC(D19)과 브라우저 토큰·비공개 키 해시(D13, D22, D23). */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isIPv6 } from "node:net";

function ipSecret(): string {
  const secret = process.env.IP_HASH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("IP_HASH_SECRET must be set (16+ characters)");
  }
  return "development-only-ip-secret";
}

/**
 * IPv6 이용자는 보통 /64 대역 전체를 받아 주소를 마음대로 바꿀 수 있으므로 앞 64비트만 쓴다.
 * IPv4(::ffff: 표기 포함)는 그대로 둔다.
 */
function limitUnit(ip: string): string {
  if (!isIPv6(ip)) return ip;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return mapped[1];
  const [head, tail] = ip.split("%")[0].split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? [] : Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
  const prefix = [...left, ...zeros, ...right].slice(0, 4).map((group) => parseInt(group, 16).toString(16));
  return `${prefix.join(":")}::/64`;
}

/** Caddy가 덮어쓰는 X-Real-IP만 믿는다. 없으면 모두 같은 "unknown"으로 묶인다. */
export function clientIp(request: Request): string {
  const ip = request.headers.get("x-real-ip")?.trim();
  return ip ? limitUnit(ip) : "unknown";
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
