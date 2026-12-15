/**
 * @file styles.js
 * @description Material 3 styles for the selection translation panel.
 *
 * These rules require CSS variables from hooks/M3Theme, including --kt-sf0,
 * --kt-linev, and --kt-spring, plus the kt-m3-rise and kt-m3-pop keyframes
 * from src/styles/m3.js. Use them only inside M3Theme.
 *
 * DraggableResizable.js emits the KT-draggable* classes. Their overrides need
 * !important to take precedence over the nodes' MUI sx styles.
 */
export const SELECTION_STYLES = String.raw`
.KT-draggable { overflow: visible !important; border-radius: 16px !important; animation: kt-m3-rise .45s var(--kt-spring); }
.KT-draggable-header { overflow: visible; }

/* Apple 原生克制风格划词控件：
   轻、透、柔、克制——去霓虹描边、去彩色渐变、去厚重阴影，让阅读内容始终是视觉主角。
   默认以轻盈半透明圆润胶囊呈现单图标，悬停/聚焦时极淡系统蓝提示并平滑展开功能名称。 */
@keyframes kt-tranbtn-enter {
  from { opacity: 0; transform: translate3d(0, 3px, 0) scale(.96); }
  to { opacity: var(--kt-tranbtn-opacity, 1); transform: translate3d(0, 0, 0) scale(1); }
}

.KT-tranbtn { box-sizing: border-box; min-width: var(--kt-tranbtn-size, 32px); height: var(--kt-tranbtn-size, 32px); opacity: var(--kt-tranbtn-opacity, 1); display: inline-flex; align-items: center; justify-content: flex-start; padding: 0; border: 0; overflow: hidden; border-radius: 999px; appearance: none; background: rgba(255, 255, 255, .82); -webkit-backdrop-filter: blur(14px) saturate(145%); backdrop-filter: blur(14px) saturate(145%); box-shadow: 0 0 0 .5px rgba(0, 0, 0, .09), 0 1px 3px rgba(0, 0, 0, .06), 0 4px 12px rgba(0, 0, 0, .06); color: rgba(0, 122, 255, .88); cursor: pointer; font: inherit; transform: translate3d(0, 0, 0) scale(1); transition: transform .18s cubic-bezier(.25, .1, .25, 1), opacity 160ms ease, box-shadow .18s ease, background-color .18s ease, color .18s ease; }
.KT-tranbtn:not([data-preview="true"]) { animation: kt-tranbtn-enter .18s cubic-bezier(.25, .1, .25, 1) backwards; }

/* 深色网页自适应：保持轻透浅色雾面材质，柔和分离暗色背景而不刺眼、不融入黑底 */
.KT-tranbtn[data-surface="dark"] { background: rgba(248, 250, 252, .88); -webkit-backdrop-filter: blur(14px) saturate(150%); backdrop-filter: blur(14px) saturate(150%); box-shadow: 0 0 0 .5px rgba(255, 255, 255, .24), 0 2px 6px rgba(0, 0, 0, .2), 0 6px 16px rgba(0, 0, 0, .14); color: #007aff; }

/* 贴近视口右侧时锚定右边缘向左平滑展开，避免超出可视区域 */
.KT-tranbtn[data-expand-dir="left"] { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0) scale(1); }

.KT-tranbtn-content { position: relative; z-index: 1; display: inline-flex; align-items: center; height: 100%; pointer-events: none; }
.KT-tranbtn-icon { flex: none; display: block; pointer-events: none; }

/* 名称标签默认零宽收起，悬停或键盘聚焦时平滑展开 */
.KT-tranbtn-label-wrap { display: inline-grid; grid-template-columns: 0fr; opacity: 0; transition: grid-template-columns .2s cubic-bezier(.25, .1, .25, 1), opacity .14s ease; }
.KT-tranbtn-label { overflow: hidden; max-width: 10em; padding-right: 0; margin-left: 0; color: rgba(29, 29, 31, .88); font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif; font-size: clamp(11px, calc(var(--kt-tranbtn-size, 32px) * .375), 13.5px); font-weight: 500; letter-spacing: .01em; line-height: 1; text-overflow: ellipsis; white-space: nowrap; transition: padding-right .2s cubic-bezier(.25, .1, .25, 1), margin-left .2s cubic-bezier(.25, .1, .25, 1); }

@media (hover: hover) {
  .KT-tranbtn:hover { opacity: 1; background: rgba(247, 251, 255, .94); box-shadow: 0 0 0 .5px rgba(0, 122, 255, .22), 0 2px 6px rgba(0, 0, 0, .07), 0 6px 16px rgba(0, 0, 0, .07); color: #007aff; transform: translate3d(0, -1px, 0) scale(1); }
  .KT-tranbtn[data-surface="dark"]:hover { background: rgba(248, 251, 255, .95); box-shadow: 0 0 0 .5px rgba(0, 122, 255, .28), 0 3px 8px rgba(0, 0, 0, .24), 0 8px 18px rgba(0, 0, 0, .16); }
  .KT-tranbtn[data-expand-dir="left"]:hover { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), -1px, 0) scale(1); }
  .KT-tranbtn:hover .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
  .KT-tranbtn:hover .KT-tranbtn-label { margin-left: -3px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .34); }
}

.KT-tranbtn:active { background: rgba(235, 245, 255, .94); box-shadow: 0 0 0 .5px rgba(0, 122, 255, .26), 0 1px 2px rgba(0, 0, 0, .08); transform: translate3d(0, 0, 0) scale(.96); }
.KT-tranbtn[data-expand-dir="left"]:active { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0) scale(.96); }

.KT-tranbtn:focus { opacity: 1; outline: 2px solid var(--kt-pri); outline-offset: 2px; }
@supports selector(:focus-visible) {
  .KT-tranbtn:focus { outline: none; }
  .KT-tranbtn:focus-visible { outline: 2px solid var(--kt-pri); outline-offset: 2px; }
  .KT-tranbtn:focus-visible .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
  .KT-tranbtn:focus-visible .KT-tranbtn-label { margin-left: -3px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .34); }
}

/* 选区自然高亮：极低饱和度的干净浅蓝底色，无描边、无光晕、无持续动画，与正文自然融合 */
@keyframes kt-selection-highlight-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
.KT-selection-highlight { position: fixed; inset: 0; z-index: 2147483645; pointer-events: none; animation: kt-selection-highlight-in .16s ease backwards; }
.KT-selection-highlight__rect { position: fixed; border-radius: 4px; pointer-events: none; background: rgba(0, 122, 255, .09); }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__rect { background: rgba(110, 178, 255, .14); }

@media (forced-colors: active) {
  .KT-selection-highlight { display: none; }
  .KT-tranbtn, .KT-tranbtn[data-surface="dark"] { border: 1px solid ButtonText; background: ButtonFace; box-shadow: none; color: ButtonText; }
  .KT-tranbtn-glyph { stroke: ButtonText; }
  .KT-tranbtn-label { color: ButtonText; }
}
@media (prefers-reduced-motion: reduce) {
  .KT-selection-highlight { animation: none; }
  .KT-tranbtn, .KT-tranbtn:not([data-preview="true"]) { animation: none; transition: none; }
  .KT-tranbtn:hover, .KT-tranbtn:active { transform: none; }
  .KT-tranbtn[data-expand-dir="left"]:hover, .KT-tranbtn[data-expand-dir="left"]:active { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0); }
  .KT-tranbtn-label-wrap, .KT-tranbtn-label { transition: none; }
}
`;
