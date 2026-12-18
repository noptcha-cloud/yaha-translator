/**
 * @file yaha.js
 * @description yaha.ai 账号连接层（仅浏览器扩展后台使用）。
 *
 * 目标是"在 yaha.ai 登录过，插件就能用"：
 *  1. 后台带着站点的登录 cookie 调用 YAHA_CONNECT_URL，领一把本插件专用的 API key；
 *     浏览器里没登录站点时，用户也可以在插件弹窗里直接输入邮箱 + 密码登录（loginYaha）；
 *  2. key 存在 browser.storage.local，之后所有 yaha.ai 的请求由 fetchYaha 自动加上 Authorization；
 *  3. key 失效（401）时清掉重领一次；领不到说明没登录，打开登录页并抛出可读的错误。
 */

import { browser } from "./browser";
import { logger } from "./log";
import {
  YAHA_ORIGIN,
  YAHA_CONNECT_URL,
  YAHA_SIGNIN_URL,
  YAHA_QUOTA_URL,
  YAHA_LOGIN_URL,
  STOKEY_YAHA,
} from "../config/yaha";

// 自动打开登录页的最小间隔：翻译一个页面会触发很多请求，不能每个请求都弹一个标签页。
const LOGIN_PROMPT_INTERVAL = 10 * 60 * 1000;

// 网络层瞬时失败（连接被重置、代理抖动等）时的重试等待时间（毫秒）。
const NETWORK_RETRY_DELAYS = [300, 900];

// 服务端瞬时错误：429 限流与 502/503/504 网关错误，值得有限重试。
const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

// Retry-After 最长等待时间，超过则直接放弃重试，避免服务端给出超长等待卡住翻译。
const MAX_RETRY_AFTER_MS = 5000;

// 账号连接与登录请求的超时时间，避免网络挂起时弹窗一直等待。
const CONNECT_TIMEOUT_MS = 15000;
const QUOTA_TIMEOUT_MS = 10000;

// 只匹配浏览器网络层失败，避免把 Invalid name 之类的编程错误也当成网络抖动重试。
const NETWORK_ERROR_PATTERN =
  /Failed to fetch|NetworkError|Load failed|fetch failed/i;

const isNetworkError = (error) =>
  error?.name === "TypeError" &&
  NETWORK_ERROR_PATTERN.test(error?.message || "");

// 登录前的邮箱格式基本校验，避免明显无效的输入发到服务端。
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

const abortError = () =>
  new DOMException("The operation was aborted.", "AbortError");

/** 可被 AbortSignal 打断的等待，取消时立即结束而不是等完整个重试间隔。 */
const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });

/** 生成超时信号；优先用原生 AbortSignal.timeout，旧环境回退到手动计时。 */
const timeoutSignal = (ms) => {
  if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
    return AbortSignal.timeout(ms);
  }
  const controller = new AbortController();
  setTimeout(
    () => controller.abort(new DOMException("Timeout", "TimeoutError")),
    ms
  );
  return controller.signal;
};

/** 解析 Retry-After（秒数或 HTTP 日期），返回毫秒；无效时返回 0。 */
const retryAfterMs = (res) => {
  const raw = res?.headers?.get?.("Retry-After");
  if (!raw) return 0;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return Math.max(seconds * 1000, 0);
  const date = Date.parse(raw);
  if (Number.isFinite(date)) return Math.max(date - Date.now(), 0);
  return 0;
};

// 重试等待加 0-100ms 随机抖动，避免并发请求同时重试再次打满服务端。
const retryDelay = (attempt) =>
  NETWORK_RETRY_DELAYS[attempt] + Math.random() * 100;

/**
 * 带重试的 fetch：网络层失败与 429 有限重试；502/503/504 只对 GET/HEAD 重试，
 * 避免 POST 翻译重复计费。其它 HTTP 错误和主动取消不重试。
 * @param {string} input 请求 URL。
 * @param {Object} init Fetch 初始化参数。
 * @returns {Promise<Response>}
 */
async function fetchWithRetry(input, init) {
  const method = String(init?.method || "GET").toUpperCase();
  const isIdempotent = method === "GET" || method === "HEAD";
  for (let attempt = 0; ; attempt += 1) {
    try {
      const res = await fetch(input, init);
      const canRetryStatus =
        attempt < NETWORK_RETRY_DELAYS.length &&
        (res.status === 429 ||
          (isIdempotent && RETRYABLE_STATUS.has(res.status)));
      if (!canRetryStatus) return res;
      const wait = retryAfterMs(res);
      if (wait > MAX_RETRY_AFTER_MS) return res;
      // 丢弃本次响应体，避免未读取的 body 占着连接。
      try {
        await res.body?.cancel?.();
      } catch {
        // 取消失败不影响重试。
      }
      await sleep(Math.max(retryDelay(attempt), wait), init?.signal);
    } catch (error) {
      const canRetry =
        isNetworkError(error) && attempt < NETWORK_RETRY_DELAYS.length;
      if (!canRetry) throw error;
      await sleep(retryDelay(attempt), init?.signal);
    }
  }
}

export class YahaAuthError extends Error {
  constructor(message) {
    super(message);
    this.name = "YahaAuthError";
  }
}

const YAHA_ORIGIN_URL = new URL(YAHA_ORIGIN);

export const isYahaApiUrl = (url) => {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.origin === YAHA_ORIGIN_URL.origin &&
      parsed.pathname.startsWith("/v1/")
    );
  } catch {
    return false;
  }
};

// 账号状态的内存缓存：长页面翻译会连续发很多请求，避免每次都读 storage。
let stateCache = null;

async function readState() {
  if (stateCache) return stateCache;
  const stored = await browser.storage.local.get(STOKEY_YAHA);
  stateCache = stored?.[STOKEY_YAHA] || {};
  return stateCache;
}

// 其它上下文（弹窗、设置页）改了账号状态时同步更新缓存。
browser?.storage?.onChanged?.addListener?.((changes, areaName) => {
  if (areaName !== "local" || !changes?.[STOKEY_YAHA]) return;
  stateCache = changes[STOKEY_YAHA].newValue || {};
});

// 串行化 storage 的读改写，避免并发写入互相覆盖（例如 lastPromptAt 与 key）。
let writeQueue = Promise.resolve();

function updateState(updater) {
  const run = async () => {
    const current = await readState();
    const next = updater(current);
    if (next === current) return current;
    await browser.storage.local.set({ [STOKEY_YAHA]: next });
    stateCache = next;
    return next;
  };
  const result = writeQueue.then(run, run);
  writeQueue = result.catch(() => {});
  return result;
}

function writeState(patch) {
  return updateState((current) => ({ ...current, ...patch }));
}

function randomDeviceId() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// 并发请求同时未登录时共用同一次打开登录页，避免一次弹出多个标签页。
let loginPrompt = null;

function openLoginPage() {
  if (loginPrompt) return loginPrompt;
  loginPrompt = (async () => {
    const { lastPromptAt = 0 } = await readState();
    if (Date.now() - lastPromptAt < LOGIN_PROMPT_INTERVAL) return;
    await writeState({ lastPromptAt: Date.now() });
    // 已经开着登录页时直接切过去，避免重复开标签。
    const tabs = await browser.tabs
      .query({ url: `${YAHA_ORIGIN}/*` })
      .catch(() => []);
    const loginTab = tabs?.find((tab) => {
      try {
        const parsed = new URL(tab.url || "");
        return (
          parsed.origin === YAHA_ORIGIN_URL.origin &&
          parsed.pathname === "/login"
        );
      } catch {
        return false;
      }
    });
    if (loginTab?.id != null) {
      await browser.tabs.update(loginTab.id, { active: true }).catch(() => {});
      if (loginTab.windowId != null) {
        await browser.windows
          ?.update?.(loginTab.windowId, { focused: true })
          .catch(() => {});
      }
      return;
    }
    await browser.tabs.create({ url: YAHA_LOGIN_URL });
  })().finally(() => {
    loginPrompt = null;
  });
  return loginPrompt;
}

// 并发的翻译请求共用同一次连接，避免同时领出多把 key（服务端会把先领的那把作废）。
let connecting = null;

/**
 * 用站点登录会话领取 key。
 * @param {Object} [options]
 * @param {boolean} [options.interactive=false] 未登录时是否打开登录页。
 * @returns {Promise<string>} 可用的 API key。
 * @throws {YahaAuthError} 未登录。
 */
export function connectYaha({ interactive = false } = {}) {
  if (!connecting) {
    connecting = (async () => {
      const state = await readState();
      const deviceId = state.deviceId || randomDeviceId();
      const res = await fetchWithRetry(YAHA_CONNECT_URL, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
        signal: timeoutSignal(CONNECT_TIMEOUT_MS),
      });
      if (res.status === 401) {
        // 状态已经是未登录时跳过写入，避免每次访问 yaha.ai 都触发一次 storage 写。
        await updateState((current) =>
          current.deviceId === deviceId &&
          current.key === "" &&
          current.email === ""
            ? current
            : { ...current, deviceId, key: "", email: "" }
        );
        throw new YahaAuthError("not signed in");
      }
      if (!res.ok) throw new Error(`yaha.ai connect failed: ${res.status}`);
      const data = await res.json().catch(() => null);
      if (!data?.key) {
        throw new Error("yaha.ai connect returned invalid response");
      }
      const { key, email } = data;
      await writeState({
        deviceId,
        key,
        email,
        lastPromptAt: 0,
        signedOut: false,
      });
      return key;
    })().finally(() => {
      connecting = null;
    });
  }
  return connecting.catch(async (err) => {
    if (err instanceof YahaAuthError) {
      if (interactive) {
        try {
          await openLoginPage();
        } catch {
          // 打开登录页失败不应掩盖"未登录"这个真正的错误。
        }
      }
      throw new YahaAuthError(
        "请先登录 yaha.ai 后再翻译（Sign in to yaha.ai to translate）"
      );
    }
    throw err;
  });
}

/**
 * 用邮箱 + 密码登录（账号与网站相同）。成功后保存 key，返回账号状态；
 * 失败时不抛错，返回 { connected: false, error }，方便弹窗直接展示服务端给的提示。
 * @param {Object} credentials
 * @param {string} credentials.email
 * @param {string} credentials.password
 * @param {boolean} [credentials.useSession] 不用密码，改用浏览器里已登录的 yaha.ai 会话。
 */
export async function loginYaha({
  email = "",
  password = "",
  useSession = false,
} = {}) {
  if (useSession) {
    try {
      await connectYaha();
    } catch (err) {
      return {
        connected: false,
        error:
          err instanceof YahaAuthError
            ? "no_session"
            : isNetworkError(err)
              ? "network"
              : "failed",
      };
    }
    return getYahaAccount();
  }
  const trimmedEmail = email.trim();
  if (!EMAIL_PATTERN.test(trimmedEmail) || !password) {
    return { connected: false, error: "failed" };
  }
  const state = await readState();
  const deviceId = state.deviceId || randomDeviceId();
  let res;
  try {
    res = await fetchWithRetry(YAHA_SIGNIN_URL, {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: trimmedEmail, password, deviceId }),
      signal: timeoutSignal(CONNECT_TIMEOUT_MS),
    });
  } catch {
    return { connected: false, error: "network" };
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.key) {
    return {
      connected: false,
      error: res.status === 429 ? "rate_limited" : "failed",
      message: body?.error?.message,
    };
  }
  await writeState({
    deviceId,
    key: body.key,
    email: body.email,
    lastPromptAt: 0,
    signedOut: false,
  });
  return getYahaAccount();
}

const withKey = (init, key) => {
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${key}`);
  return { ...init, headers };
};

/**
 * 发往 yaha.ai API 的请求：自动带上 key，没有就先领；key 被撤销时重领并重试一次。
 * @param {string} input 请求 URL。
 * @param {Object} init Fetch 初始化参数。
 * @returns {Promise<Response>}
 */
export async function fetchYaha(input, init = {}) {
  let { key, signedOut } = await readState();
  // 用户主动退出后不再拿站点会话偷偷连回去，等他在弹窗里重新登录。
  if (!key && signedOut) {
    throw new YahaAuthError(
      "请先登录 yaha.ai 后再翻译（Sign in to yaha.ai to translate）"
    );
  }
  if (!key) key = await connectYaha({ interactive: true });

  try {
    const res = await fetchWithRetry(input, withKey(init, key));
    if (res.status !== 401) return res;

    const failedKey = key;
    // 并发请求可能同时收到 401：如果别的请求已经换上了新 key，直接复用，
    // 避免再领一把把刚换上的 key 作废。
    const latest = await updateState((current) =>
      current.key && current.key !== failedKey
        ? current
        : { ...current, key: "" }
    );
    key =
      latest.key && latest.key !== failedKey
        ? latest.key
        : await connectYaha({ interactive: true });
    const retryRes = await fetchWithRetry(input, withKey(init, key));
    if (retryRes.status === 401) {
      // 换了新 key 仍然 401：清掉当前 key，让上层显示可读的未登录错误。
      await updateState((current) =>
        current.key === key ? { ...current, key: "" } : current
      );
      throw new YahaAuthError(
        "请先登录 yaha.ai 后再翻译（Sign in to yaha.ai to translate）"
      );
    }
    return retryRes;
  } catch (error) {
    if (error?.name !== "AbortError") {
      logger.child("yaha").warn("fetch failed", input, error);
    }
    throw error;
  }
}

/**
 * 连接状态与当日额度（弹窗、站点页面展示用）。没有 key 时会静默尝试连接一次。
 * @returns {Promise<{connected: boolean, email?: string, used?: number, limit?: number, resetAt?: number}>}
 */
export async function getYahaAccount() {
  let { key, email, signedOut } = await readState();
  if (!key && signedOut) return { connected: false };
  if (!key) {
    try {
      key = await connectYaha();
    } catch {
      return { connected: false };
    }
  }
  try {
    const res = await fetchYaha(YAHA_QUOTA_URL, {
      method: "GET",
      signal: timeoutSignal(QUOTA_TIMEOUT_MS),
    });
    if (!res.ok) return { connected: true, email, error: "quota_failed" };
    const data = await res.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { connected: true, email, error: "quota_failed" };
    }
    return { connected: true, ...data };
  } catch (err) {
    if (err instanceof YahaAuthError) return { connected: false };
    return { connected: true, email, error: "network" };
  }
}

/**
 * 退出登录：清掉本地 key，并记下"用户主动退出"——之后不会再用站点会话静默连回去，
 * 直到用户在弹窗里重新登录。服务端那把 key 留给用户在 yaha.ai 面板里管理。
 */
export async function disconnectYaha() {
  await writeState({ key: "", email: "", signedOut: true });
  return { connected: false };
}

/** 用户在 yaha.ai 完成登录后（标签页加载完成）静默补连，登录即生效。 */
export async function tryConnectYahaOnSiteVisit(url) {
  if (typeof url !== "string") return;
  try {
    if (new URL(url).origin !== YAHA_ORIGIN_URL.origin) return;
  } catch {
    return;
  }
  const { key, signedOut } = await readState();
  if (key || signedOut) return;
  try {
    await connectYaha();
  } catch {
    // 还没登录：等下一次访问或翻译时再试。
  }
}

// 供测试验证写入串行化与重置缓存，不对外使用。
export const __writeStateForTests = writeState;
export const __resetStateCacheForTests = () => {
  stateCache = null;
};
