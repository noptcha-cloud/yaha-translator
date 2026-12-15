import {
  canInjectContentScripts,
  ensureContentRuntime,
  PAGE_ACCESS_RELOAD,
} from "../../libs/contentScriptInjection";

const sleep = (milliseconds) =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

/** 当前环境能否尝试恢复（测试替身和非扩展环境里没有注入接口时跳过）。 */
export const canRecoverPopupPage = canInjectContentScripts;

/**
 * 弹窗和页面通不上话时调用：先确保页面里有内容脚本（没有就补注入），
 * 再在一段时间内重试读取页面数据。新注入的内容脚本要先读设置、匹配规则，
 * 之后才开始应答，所以需要轮询而不是只试一次。
 *
 * @param {object} tab 弹窗锁定的标签页
 * @param {object} options
 * @param {() => Promise<object|undefined>} options.loadData 返回可用的页面数据，否则返回 undefined
 * @param {() => boolean} [options.isActive] 弹窗已切换到别的页面时返回 false，停止轮询
 * @returns {Promise<{data: object} | {reason: string}>}
 */
export async function recoverPopupPage(
  tab,
  {
    loadData,
    isActive = () => true,
    wait = sleep,
    timeout = 4000,
    interval = 200,
    now = () => Date.now(),
  }
) {
  const result = await ensureContentRuntime(tab);
  if (result.reason) return { reason: result.reason };
  const deadline = now() + timeout;
  while (isActive()) {
    const data = await loadData();
    if (data) return { data };
    if (now() >= deadline) break;
    await wait(interval);
  }
  // 内容脚本在运行却一直不应答（初始化出错、文档异常），刷新页面通常能恢复。
  return { reason: PAGE_ACCESS_RELOAD };
}
