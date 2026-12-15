import { browser } from "./browser";
import { APP_CONSTS } from "../config/app";

/**
 * 按需注入内容脚本，以及在注入不了时说清楚原因。
 *
 * 浏览器只会把 manifest 里声明的内容脚本注入到「之后」打开的页面：
 * 插件刚安装、更新或重新加载时，已经打开的标签页里没有（或只剩失联的旧版）内容脚本，
 * 弹窗和快捷键都和页面通不上话。这里在需要时补注入一次，
 * 注入不了时把原因归成几类，弹窗据此给出对应的说明和按钮。
 */

// 内容脚本在自己的隔离环境里打的标记。插件重新加载后会换一个新的隔离环境，
// 所以标记存在就说明「本次加载的插件」已经在这个框架里运行，不能再注入第二份。
export const CONTENT_RUNTIME_KEY = "__KISS_CONTENT_RUNTIME__";

// 旧版（已失联）内容脚本留在页面上的界面根节点。新环境里看不到旧环境的标记，
// 只能从 DOM 判断；有残留时再注入会出现两套悬浮按钮和面板，只能让用户刷新页面。
const STALE_UI_SELECTOR = [
  `#${APP_CONSTS.fabID}`,
  `#${APP_CONSTS.boxID}`,
  ".kt-image-hover-root",
].join(", ");

export const PAGE_ACCESS_RESTRICTED = "restricted"; // 浏览器不允许扩展运行的页面
export const PAGE_ACCESS_UNSUPPORTED = "unsupported"; // 图片、视频等非网页文档
export const PAGE_ACCESS_PERMISSION = "permission"; // 用户收回了此网站的访问权限
export const PAGE_ACCESS_FILE = "file_access"; // 本地文件，但没开「允许访问文件网址」
export const PAGE_ACCESS_RELOAD = "reload"; // 刷新页面即可恢复
export const PAGE_ACCESS_UNKNOWN = "unknown";

// 应用商店页面对所有扩展都禁止脚本访问，不必尝试注入。
const RESTRICTED_PAGES = [
  { host: "chromewebstore.google.com" },
  { host: "chrome.google.com", path: "/webstore" },
  { host: "microsoftedge.microsoft.com", path: "/addons" },
  { host: "addons.mozilla.org" },
];

const parseUrl = (url) => {
  try {
    return url ? new URL(url) : null;
  } catch {
    return null;
  }
};

/** 只看网址就能确定扩展不能运行的页面：非 http/https/file 协议，以及应用商店。 */
export function isRestrictedPageUrl(url) {
  const parsed = parseUrl(url);
  if (!parsed) return false;
  if (!["http:", "https:", "file:"].includes(parsed.protocol)) return true;
  return RESTRICTED_PAGES.some(
    ({ host, path }) =>
      parsed.hostname === host && (!path || parsed.pathname.startsWith(path))
  );
}

/**
 * 用于 permissions.request 的网站匹配模式。不写端口，Chromium 会匹配该主机的所有端口。
 * 网址未知（没有此网站权限时 tab.url 为空）时返回 null。
 */
export function getSitePermissionPattern(url) {
  const parsed = parseUrl(url);
  if (!parsed) return null;
  if (parsed.protocol === "file:") return "file:///*";
  if (!["http:", "https:"].includes(parsed.protocol)) return null;
  return `${parsed.protocol}//${parsed.hostname}/*`;
}

const isManifestV2 = () =>
  browser?.runtime?.getManifest?.()?.manifest_version === 2;

const isChromiumClient = () =>
  ["chrome", "edge"].includes(process.env.REACT_APP_CLIENT);

/** 当前环境是否具备探测和注入的接口；测试或非扩展环境里没有时直接跳过恢复流程。 */
export function canInjectContentScripts() {
  return (
    typeof browser?.scripting?.executeScript === "function" ||
    typeof browser?.tabs?.executeScript === "function"
  );
}

/**
 * 内容脚本入口调用：在本隔离环境里登记运行标记。
 * 已经登记过（同一份插件重复注入）时返回 false，调用方应直接退出。
 */
export function claimContentRuntime(scope = globalThis) {
  if (scope[CONTENT_RUNTIME_KEY]) return false;
  try {
    Object.defineProperty(scope, CONTENT_RUNTIME_KEY, { value: true });
  } catch {
    scope[CONTENT_RUNTIME_KEY] = true;
  }
  return true;
}

/**
 * 在页面的隔离环境里执行，必须自包含（会被序列化后注入）。
 * 返回：本次加载的内容脚本是否已运行、是否有旧版界面残留、文档是不是网页。
 */
export function probeContentRuntime(runtimeKey, staleSelector) {
  const alive = globalThis[runtimeKey] === true;
  const contentType = String(document.contentType || "").toLowerCase();
  let html = false;
  try {
    html = !!document.createElement("div").style;
  } catch {
    html = false;
  }
  return {
    alive,
    staleUi: !alive && !!document.querySelector?.(staleSelector),
    // 与内容脚本入口的判断保持一致：图片、音视频等文档不会启动翻译。
    webPage:
      html &&
      (contentType.includes("text") ||
        contentType.includes("html") ||
        contentType.includes("application/pdf")),
  };
}

// Chromium 在网站权限被设为「点击时」时，会把 executeScript 挂起、等用户点图标授权，
// 永远不返回。正常情况下探测和注入都在一秒内完成，超时就按没有权限处理。
const ACCESS_TIMEOUT = 5000;

function withAccessTimeout(promise, timeout = ACCESS_TIMEOUT) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(
        () =>
          reject(
            new Error("Timed out waiting for permission to access the page.")
          ),
        timeout
      );
    }),
  ]).finally(() => clearTimeout(timer));
}

async function executeInFrame(tabId, frameId, func, args) {
  if (typeof browser?.scripting?.executeScript === "function") {
    const results = await browser.scripting.executeScript({
      target: { tabId, frameIds: [frameId] },
      func,
      args,
    });
    return results?.find((item) => item.frameId === frameId)?.result;
  }
  const [result] = await browser.tabs.executeScript(tabId, {
    frameId,
    matchAboutBlank: true,
    code: `(${func.toString()})(...${JSON.stringify(args)})`,
  });
  return result;
}

/** 探测顶层框架的内容脚本状态；无法访问页面时抛出浏览器给的错误。 */
export function inspectContentRuntime(tabId) {
  return withAccessTimeout(
    executeInFrame(tabId, 0, probeContentRuntime, [
      CONTENT_RUNTIME_KEY,
      STALE_UI_SELECTOR,
    ])
  );
}

/** 把 manifest 声明的内容脚本注入到标签页的所有框架。入口自带防重，重复注入不会多跑一份。 */
export async function injectContentScripts(tabId) {
  const files = (browser.runtime.getManifest().content_scripts || []).flatMap(
    (item) => item.js || []
  );
  if (!files.length) throw new Error("No content script is declared.");
  if (typeof browser?.scripting?.executeScript === "function") {
    await withAccessTimeout(
      browser.scripting.executeScript({
        target: { tabId, allFrames: true },
        files,
      })
    );
    return;
  }
  for (const file of files) {
    await browser.tabs.executeScript(tabId, {
      file,
      allFrames: true,
      matchAboutBlank: true,
      runAt: "document_idle",
    });
  }
}

const hasHostPermission = async (pattern) => {
  if (typeof browser?.permissions?.contains !== "function") return true;
  try {
    return await browser.permissions.contains({ origins: [pattern] });
  } catch {
    return true;
  }
};

/**
 * 把注入失败的错误归类。浏览器不给扩展看特殊页面的网址，所以主要靠错误信息判断。
 * Chromium 的典型信息：
 *   "Cannot access a chrome:// URL"、"The extensions gallery cannot be scripted."、
 *   "This page cannot be scripted due to an ExtensionsSettings policy."、
 *   "Frame with ID 0 is showing error page"、
 *   "Cannot access contents of the page. Extension manifest must request permission ..."
 */
export async function classifyAccessError(error, url) {
  const message = String(error?.message || error || "");
  if (/error page/i.test(message)) return PAGE_ACCESS_RELOAD;
  if (/cannot be scripted|cannot access a [\w-]+:\/\/ url/i.test(message)) {
    return PAGE_ACCESS_RESTRICTED;
  }
  if (!/permission|cannot access contents/i.test(message)) {
    return PAGE_ACCESS_UNKNOWN;
  }
  // Firefox / Thunderbird 的 MV2 网站权限装好就有、用户收不回，
  // 这时的权限错误只可能来自 about: 页等特殊页面。
  if (isManifestV2()) return PAGE_ACCESS_RESTRICTED;
  if (parseUrl(url)?.protocol === "file:") {
    return isChromiumClient() ? PAGE_ACCESS_FILE : PAGE_ACCESS_RESTRICTED;
  }
  // 已经有此网站（或所有网站）权限却仍被拒，说明是浏览器或策略禁止的页面，再授权也没用。
  const pattern = getSitePermissionPattern(url) || "<all_urls>";
  return (await hasHostPermission(pattern))
    ? PAGE_ACCESS_RESTRICTED
    : PAGE_ACCESS_PERMISSION;
}

/**
 * 确保标签页的顶层框架里有本次加载的内容脚本在运行。
 * @returns {Promise<{status: "alive" | "injected"} | {reason: string}>}
 *   alive：已经在运行（可能还在初始化）；injected：刚补注入；reason：做不到的原因。
 */
export async function ensureContentRuntime(tab) {
  const tabId = tab?.id;
  if (!Number.isInteger(tabId) || tabId < 0 || !canInjectContentScripts()) {
    return { reason: PAGE_ACCESS_UNKNOWN };
  }
  if (isRestrictedPageUrl(tab.url)) return { reason: PAGE_ACCESS_RESTRICTED };
  // 扩展没有 tabs 权限，浏览器只在扩展能访问该页时才给出网址。网址为空说明
  // 访问不了：要么是浏览器特殊页面，要么是用户收回了网站权限。这时去探测只会
  // 被挂起（见 ACCESS_TIMEOUT），直接按是否拥有「所有网站」权限区分两种情况。
  if (!tab.url) {
    return {
      reason: (await hasHostPermission("<all_urls>"))
        ? PAGE_ACCESS_RESTRICTED
        : PAGE_ACCESS_PERMISSION,
    };
  }
  try {
    const probe = await inspectContentRuntime(tabId);
    if (!probe) return { reason: PAGE_ACCESS_UNKNOWN };
    if (!probe.webPage) return { reason: PAGE_ACCESS_UNSUPPORTED };
    if (probe.alive) return { status: "alive" };
    if (probe.staleUi) return { reason: PAGE_ACCESS_RELOAD };
    await injectContentScripts(tabId);
    return { status: "injected" };
  } catch (error) {
    return { reason: await classifyAccessError(error, tab.url), error };
  }
}

/**
 * 请求访问网站的权限。必须在用户点击的处理函数里同步调用（不能先 await 别的），
 * 否则浏览器会因为没有用户手势而拒绝。网址未知时请求所有网站。
 */
export function requestSitePermission(url) {
  const pattern = getSitePermissionPattern(url) || "<all_urls>";
  return browser.permissions.request({ origins: [pattern] });
}

/**
 * 用户新授予网站权限后（弹窗在权限对话框出现时可能已经关掉），
 * 给已经打开的、匹配这些网站的标签页补注入内容脚本。
 */
export async function injectIntoGrantedTabs(origins = []) {
  if (!origins.length || !canInjectContentScripts()) return;
  const patterns = origins.includes("<all_urls>") ? ["<all_urls>"] : origins;
  let tabs = [];
  try {
    tabs = await browser.tabs.query({ url: patterns });
  } catch {
    return;
  }
  await Promise.all(tabs.map((tab) => ensureContentRuntime(tab)));
}
