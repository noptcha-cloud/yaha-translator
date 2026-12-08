/**
 * @file yaha.js
 * @description yaha.ai 站点集成的常量：端点、登录页、本地存储键。本文件是 fork 新增的，
 * 上游 kiss-translator 没有对应内容。
 */

export const YAHA_ORIGIN =
  process.env.REACT_APP_YAHA_ORIGIN || "https://yaha.ai";

// 批量翻译端点（API key 鉴权）与当日额度查询
export const YAHA_TRANSLATE_URL = `${YAHA_ORIGIN}/v1/translate`;
export const YAHA_QUOTA_URL = `${YAHA_ORIGIN}/v1/translate/quota`;
// 用登录会话 cookie 领取本插件专用 key
export const YAHA_CONNECT_URL = `${YAHA_ORIGIN}/api/me/keys/auto-extension`;
// 插件内登录：邮箱 + 密码（与网站同一套账号）换本插件专用 key
export const YAHA_SIGNIN_URL = `${YAHA_ORIGIN}/api/public/extension/sign-in`;
export const YAHA_SIGNUP_URL = `${YAHA_ORIGIN}/signup`;
export const YAHA_DASHBOARD_URL = `${YAHA_ORIGIN}/dashboard`;
// 插件介绍页：未登录时站点会引导登录，登录后回到这里并自动完成连接
export const YAHA_EXTENSION_URL = `${YAHA_ORIGIN}/extension`;
export const YAHA_LOGIN_URL = `${YAHA_ORIGIN}/login?next=${encodeURIComponent("/extension?connected=1")}`;

// browser.storage.local 里保存 { deviceId, key, email } 的键。单独存放，不进设置对象，
// 所以不会随 WebDAV / 导出同步出去。
export const STOKEY_YAHA = "yaha_account";

// --- 消息 action ---
export const MSG_YAHA_ACCOUNT = "yaha_account"; // 读取连接状态与当日额度（没有 key 时会用站点会话静默领取）
export const MSG_YAHA_LOGIN = "yaha_login"; // 用邮箱 + 密码登录
export const MSG_YAHA_DISCONNECT = "yaha_disconnect"; // 断开（清除本地 key）
