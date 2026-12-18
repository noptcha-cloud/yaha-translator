/**
 * @file yahaSiteBridge.js
 * @description 内容脚本在 yaha.ai 页面上留下的"已安装 / 已连接"标记（fork 新增）。
 *
 * 站点的插件页据此显示安装与连接状态，用户登录后不用回到插件里确认。
 * 只写 <html> 上的 data 属性再发一个不带数据的事件：内容脚本与页面脚本在不同的 JS 世界，
 * DOM 属性是两边都能读到的最简单通道。属性里只有版本号和账号邮箱，没有密钥。
 */

import { browser } from "./browser";
import { sendBgMsg } from "./msg";
import { MSG_YAHA_ACCOUNT, STOKEY_YAHA, YAHA_ORIGIN } from "../config/yaha";

export function runYahaSiteBridge() {
  if (window.location.origin !== YAHA_ORIGIN || window.top !== window) return;

  const root = document.documentElement;
  root.dataset.yahaTranslator = process.env.REACT_APP_VERSION || "1";

  const publish = (account) => {
    const next = account?.connected ? account.email || "connected" : "";
    if (root.dataset.yahaTranslatorAccount === next) return;
    root.dataset.yahaTranslatorAccount = next;
    window.dispatchEvent(new Event("yaha-translator:status"));
  };

  // 读取账号状态时，后台发现还没有 key 会用当前的站点登录会话静默领取一把。
  sendBgMsg(MSG_YAHA_ACCOUNT).then(publish, () => publish(null));

  // 弹窗登录/退出或后台换 key 后实时刷新页面标记，不用刷新页面。
  browser?.storage?.onChanged?.addListener?.((changes, areaName) => {
    if (areaName !== "local" || !changes?.[STOKEY_YAHA]) return;
    const next = changes[STOKEY_YAHA].newValue || {};
    publish(next.key ? { connected: true, email: next.email } : null);
  });
}
