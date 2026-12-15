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

/* 一、Y Logo 原标：Apple Liquid Glass 毛玻璃原生悬浮控件
   保留 Squircle 圆角方形轮廓、背景模糊、半透明玻璃材质、柔和高光边与轻盈悬浮阴影；
   悬停时轻微上浮并平滑展开名称，无弹跳、闪烁或呼吸灯。 */
@keyframes kt-tranbtn-enter {
  from { opacity: 0; transform: translate3d(0, 3px, 0) scale(.94); }
  to { opacity: var(--kt-tranbtn-opacity, 1); transform: translate3d(0, 0, 0) scale(1); }
}

.KT-tranbtn { box-sizing: border-box; min-width: var(--kt-tranbtn-size, 32px); height: var(--kt-tranbtn-size, 32px); opacity: var(--kt-tranbtn-opacity, 1); display: inline-flex; align-items: center; justify-content: flex-start; padding: 0; border: 0; overflow: hidden; border-radius: calc(var(--kt-tranbtn-size, 32px) * .28); appearance: none; background: linear-gradient(160deg, rgba(255, 255, 255, .8) 0%, rgba(246, 249, 255, .68) 54%, rgba(238, 244, 252, .76) 100%); -webkit-backdrop-filter: blur(18px) saturate(180%); backdrop-filter: blur(18px) saturate(180%); box-shadow: 0 0 0 .5px rgba(15, 23, 42, .12), inset 0 1px .5px rgba(255, 255, 255, .92), 0 2px 6px rgba(15, 23, 42, .08), 0 6px 16px rgba(15, 23, 42, .08); color: #007aff; cursor: pointer; font: inherit; transform: translate3d(0, 0, 0) scale(1); transition: transform .2s cubic-bezier(.25, .1, .25, 1), opacity 160ms ease, box-shadow .2s ease, background .2s ease; }
.KT-tranbtn:not([data-preview="true"]) { animation: kt-tranbtn-enter .2s cubic-bezier(.25, .1, .25, 1) backwards; }

.KT-tranbtn[data-surface="dark"] { background: linear-gradient(160deg, rgba(255, 255, 255, .86) 0%, rgba(243, 247, 255, .76) 54%, rgba(234, 241, 252, .82) 100%); -webkit-backdrop-filter: blur(18px) saturate(190%) brightness(1.03); backdrop-filter: blur(18px) saturate(190%) brightness(1.03); box-shadow: 0 0 0 .5px rgba(255, 255, 255, .28), inset 0 1px .5px rgba(255, 255, 255, .94), 0 3px 10px rgba(0, 0, 0, .24), 0 8px 20px rgba(0, 0, 0, .16); }

.KT-tranbtn[data-expand-dir="left"] { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0) scale(1); }

/* 细腻液态玻璃边缘高光与顶部玻璃镜面反光带（克制纯白折射，无刺眼彩色霓虹） */
.KT-tranbtn-surface { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
.KT-tranbtn-surface::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; background: linear-gradient(145deg, rgba(255, 255, 255, .94) 0%, rgba(255, 255, 255, .3) 50%, rgba(255, 255, 255, .64) 100%); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; pointer-events: none; }
.KT-tranbtn-surface::after { content: ""; position: absolute; inset: 0 0 50% 0; background: linear-gradient(180deg, rgba(255, 255, 255, .44) 0%, rgba(255, 255, 255, 0) 100%); pointer-events: none; }

.KT-tranbtn-content { position: relative; z-index: 1; display: inline-flex; align-items: center; height: 100%; pointer-events: none; }
.KT-tranbtn-icon { flex: none; display: block; pointer-events: none; filter: drop-shadow(0 .5px 1px rgba(0, 102, 230, .14)); }

.KT-tranbtn-label-wrap { display: inline-grid; grid-template-columns: 0fr; opacity: 0; transition: grid-template-columns .22s cubic-bezier(.25, .1, .25, 1), opacity .15s ease; }
.KT-tranbtn-label { overflow: hidden; max-width: 10em; padding-right: 0; margin-left: 0; color: rgba(29, 29, 31, .9); font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif; font-size: clamp(11px, calc(var(--kt-tranbtn-size, 32px) * .38), 13.5px); font-weight: 500; letter-spacing: .01em; line-height: 1; text-overflow: ellipsis; white-space: nowrap; transition: padding-right .22s cubic-bezier(.25, .1, .25, 1), margin-left .22s cubic-bezier(.25, .1, .25, 1); }

@media (hover: hover) {
  .KT-tranbtn:hover { opacity: 1; background: linear-gradient(160deg, rgba(255, 255, 255, .9) 0%, rgba(247, 250, 255, .82) 54%, rgba(240, 246, 254, .88) 100%); box-shadow: 0 0 0 .5px rgba(0, 122, 255, .2), inset 0 1px .5px rgba(255, 255, 255, .98), 0 3px 8px rgba(15, 23, 42, .1), 0 8px 20px rgba(15, 23, 42, .09); transform: translate3d(0, -1.5px, 0) scale(1); }
  .KT-tranbtn[data-surface="dark"]:hover { background: linear-gradient(160deg, rgba(255, 255, 255, .94) 0%, rgba(246, 250, 255, .86) 54%, rgba(238, 244, 254, .9) 100%); box-shadow: 0 0 0 .5px rgba(255, 255, 255, .42), inset 0 1px .5px rgba(255, 255, 255, 1), 0 4px 12px rgba(0, 0, 0, .28), 0 10px 24px rgba(0, 0, 0, .2); }
  .KT-tranbtn[data-expand-dir="left"]:hover { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), -1.5px, 0) scale(1); }
  .KT-tranbtn:hover .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
  .KT-tranbtn:hover .KT-tranbtn-label { margin-left: -2px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .34); }
}

.KT-tranbtn:active { transform: translate3d(0, 0, 0) scale(.96); box-shadow: 0 0 0 .5px rgba(15, 23, 42, .16), inset 0 1px 2px rgba(15, 23, 42, .06), 0 1px 3px rgba(15, 23, 42, .08); }
.KT-tranbtn[data-expand-dir="left"]:active { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0) scale(.96); }

.KT-tranbtn:focus { opacity: 1; outline: 2px solid var(--kt-pri); outline-offset: 2px; }
@supports selector(:focus-visible) {
  .KT-tranbtn:focus { outline: none; }
  .KT-tranbtn:focus-visible { outline: 2px solid var(--kt-pri); outline-offset: 2px; }
  .KT-tranbtn:focus-visible .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
  .KT-tranbtn:focus-visible .KT-tranbtn-label { margin-left: -2px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .34); }
}

/* 二、文字选中一体化无色悬浮玻璃层：
   去除彩色底色与原生方块蓝底，仅以通透无色玻璃薄层 + 细腻内侧高光 + 真实外侧悬浮阴影托起整段选区，
   在深色与浅色网页中均保持文字锐利自然、具有轻盈悬空感。 */
@keyframes kt-selection-highlight-in {
  from { opacity: 0; transform: translate3d(0, 1.5px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}

.KT-selection-highlight { position: fixed; inset: 0; z-index: 2147483645; pointer-events: none; animation: kt-selection-highlight-in .2s cubic-bezier(.25, .1, .25, 1) backwards; }
.KT-selection-highlight__region { position: fixed; pointer-events: none; }
.KT-selection-highlight__glass { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(255, 255, 255, .32) 0%, rgba(255, 255, 255, .08) 55%, rgba(255, 255, 255, .14) 100%); -webkit-backdrop-filter: blur(.4px) brightness(1.02); backdrop-filter: blur(.4px) brightness(1.02); }
.KT-selection-highlight__frame { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
.KT-selection-highlight__shadow { fill: #000000; stroke: none; filter: drop-shadow(0 4px 12px rgba(15, 23, 42, .16)) drop-shadow(0 1px 3px rgba(15, 23, 42, .1)); }
.KT-selection-highlight__inner-glow { fill: none; stroke: rgba(255, 255, 255, .82); stroke-width: 2px; }
.KT-selection-highlight__edge { fill: none; stroke: rgba(15, 23, 42, .14); stroke-width: 1px; }

/* 深色网页无色玻璃层：透明镜面光泽 + 细腻亮边 + 柔和悬浮阴影，无蓝色浑浊底色 */
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__glass { background: linear-gradient(180deg, rgba(255, 255, 255, .09) 0%, rgba(255, 255, 255, .02) 55%, rgba(255, 255, 255, .05) 100%); -webkit-backdrop-filter: blur(.4px) brightness(1.06); backdrop-filter: blur(.4px) brightness(1.06); }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__shadow { filter: drop-shadow(0 6px 16px rgba(0, 0, 0, .55)) drop-shadow(0 2px 5px rgba(0, 0, 0, .35)); }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__inner-glow { stroke: rgba(255, 255, 255, .32); stroke-width: 2px; }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__edge { stroke: rgba(255, 255, 255, .2); stroke-width: 1px; }

@media (forced-colors: active) {
  .KT-selection-highlight { display: none; }
  .KT-tranbtn, .KT-tranbtn[data-surface="dark"] { border: 1px solid ButtonText; background: ButtonFace; box-shadow: none; color: ButtonText; }
  .KT-tranbtn-surface { display: none; }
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
