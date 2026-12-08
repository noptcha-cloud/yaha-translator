/**
 * @file app.js
 * @description 定义应用的基本信息与全局 UI 常量，例如 DOM 注入元素的 ID、版本解析以及主题名称。
 */

// 统一格式化应用名称，将空格替换为 "-"
// 这是注入网页的标签名 / 元素 ID 前缀等内部标识，不是展示名。分支沿用上游的
// 标识（REACT_APP_ID_NAME），这样上游的站点规则、样式选择器和测试都不用改；
// 展示名仍然用 REACT_APP_NAME。
export const APP_NAME = (
  process.env.REACT_APP_ID_NAME || process.env.REACT_APP_NAME
)
  .trim()
  .split(/\s+/)
  .join("-");
export const APP_LCNAME = APP_NAME.toLowerCase(); // 应用名称小写，用于 ID 命名前缀等
export const APP_UPNAME = APP_NAME.toUpperCase(); // 应用名称大写

// 注入到网页 DOM 中的特定元素 ID，通过小写应用名防冲突
export const APP_CONSTS = {
  fabID: `${APP_LCNAME}-fab`, // 悬浮翻译球元素的 ID
  boxID: `${APP_LCNAME}-box`, // 划词/查词翻译面板元素的 ID
  popupID: `${APP_LCNAME}-popup`, // 弹出页/提示框的 ID
  imageBoxID: `${APP_LCNAME}-image-box`, // 图片翻译浮层元素的 ID
};

// 当前应用的版本，按点号拆分成数组 (例如: "1.0.2" -> ["1", "0", "2"])
// 注意：它只用来拼存储键（设置 / 规则的 _v<大版本> 后缀），代表的是数据结构版本。
// 分支的展示版本从 1.0.0 重新计数，所以这里沿用上游基线版本（REACT_APP_ID_VERSION），
// 否则以后展示版本跨大版本时，用户的设置会因为键名变化而"丢失"。
export const APP_VERSION = (
  process.env.REACT_APP_ID_VERSION || process.env.REACT_APP_VERSION
).split(".");

// Preferred content width when opening a new separate window.
// Saved windows and user resizing remain free to use the full available width.
export const SEPARATE_WINDOW_CONTENT_WIDTH = 720;

// 主题模式常量
export const THEME_LIGHT = "light"; // 浅色模式
export const THEME_DARK = "dark"; // 深色模式
