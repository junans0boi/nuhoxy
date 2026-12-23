/**
 * 요청 제한. 서버 프로세스의 메모리에서만 세고 IP나 그 해시를 어디에도 저장하지 않는다.
 * 서버 프로세스가 하나라는 전제다(deploy/ecosystem.config.cjs). 여럿이면 저마다 따로 센다.
 */
import { isIPv6 } from "node:net";
import { kstDate } from "../time.ts";
import { ApiError } from "./http.ts";

/** 기억할 주소의 최대 개수. 넘으면 먼저 온 것부터 잊는다. */
const MAX_KEYS = 20_000;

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

/**
 * IP마다 하루(KST) limit번까지 받는 문을 만든다. 넘으면 429를 던진다. 입력 검증 뒤에 부른다.
 * 날짜가 바뀐 뒤의 첫 요청에서 앞날의 기록을 모두 지운다.
 */
export function dailyIpLimit(limit: number, maxKeys = MAX_KEYS): (request: Request, now?: Date) => void {
  const counts = new Map<string, number>();
  let day = "";

  return (request, now) => {
    const today = kstDate(now);
    if (today !== day) {
      counts.clear();
      day = today;
    }
    const ip = clientIp(request);
    const used = counts.get(ip) ?? 0;
    if (used >= limit) throw new ApiError(429, "rate_limited", "오늘 가능한 횟수를 모두 썼어요. 내일 다시 시도해 주세요.");
    if (used === 0 && counts.size >= maxKeys) counts.delete(counts.keys().next().value!);
    counts.set(ip, used + 1);
  };
}

/**
 * IP마다 windowMs 동안 limit번까지 받는 문. 그 IP의 첫 요청부터 windowMs가 지나면 다시 센다. 넘으면 429를 던진다.
 * dailyIpLimit처럼 입력 검증 뒤에 부르고, 기억하는 주소 수를 maxKeys로 묶는다.
 */
export function windowIpLimit(
  limit: number,
  windowMs: number,
  maxKeys = MAX_KEYS,
): (request: Request, now?: Date) => void {
  const windows = new Map<string, { start: number; used: number }>();
  const minutes = Math.ceil(windowMs / 60_000);

  return (request, now = new Date()) => {
    const time = now.getTime();
    const ip = clientIp(request);
    let window = windows.get(ip);
    if (!window || time - window.start >= windowMs) {
      // 끝난 창은 지우고 맨 뒤에 새로 둔다. 그래서 Map의 맨 앞이 가장 오래된 창이다.
      windows.delete(ip);
      while (windows.size >= maxKeys) windows.delete(windows.keys().next().value!);
      window = { start: time, used: 0 };
      windows.set(ip, window);
    }
    if (window.used >= limit) throw new ApiError(429, "rate_limited", `너무 자주 보냈어요. ${minutes}분 뒤에 다시 보내 주세요.`);
    window.used += 1;
  };
}
