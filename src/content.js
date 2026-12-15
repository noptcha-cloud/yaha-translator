import { isHtmlDocument } from "./libs/htmlDocument";
import { claimContentRuntime } from "./libs/contentScriptInjection";

// SVG/XML 等非 HTML 文档框架直接跳过，避免 react-dom 等依赖在求值阶段崩溃
// 使用 require 延迟求值依赖（静态 import 会被提升，无法被条件判断拦截）
// 弹窗、快捷键会在页面没有内容脚本时按需补注入；claimContentRuntime 保证
// 同一份插件在同一个框架里只运行一次，重复注入时直接退出。
if (isHtmlDocument(document) && claimContentRuntime()) {
  // 标记全局运行上下文为 "content"，辅助 getContext() 判断运行宿主
  globalThis.__KISS_CONTEXT__ = "content";

  // 在 yaha.ai 页面上标记插件已安装 / 已连接（非该站点时立即返回）
  require("./libs/yahaSiteBridge").runYahaSiteBridge();

  // 启动通用翻译器前端业务逻辑
  require("./common").run();
}
