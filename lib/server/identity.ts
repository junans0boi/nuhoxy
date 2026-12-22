/** 요청 제한에 쓰는 IP 식별값. IP 원문은 저장하지 않는다. */
import { createHmac } from "node:crypto";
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
