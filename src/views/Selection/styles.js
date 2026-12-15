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

/* Apple Liquid Glass 划词悬浮控件：
   1) 默认保持简洁的单图标圆角矩形，悬停或键盘聚焦时平滑展开功能名称形成原生 macOS 胶囊；
   2) 通过 data-surface="light" | "dark" 按当前网页真实背景亮度自适应调整玻璃透明度、高光边与环境阴影；
   3) 贴近视口右侧时经 data-expand-dir="left" 固定右边缘向左展开，确保胶囊始终不超出可视区域；
   4) 仅采用轻量 CSS 过渡与一次性入场淡入，克制自然，无持续呼吸或闪烁动画。 */
@keyframes kt-tranbtn-enter {
  from { opacity: 0; transform: translate3d(0, 4px, 0) scale(.9); }
  to { opacity: var(--kt-tranbtn-opacity, 1); transform: translate3d(0, 0, 0) scale(1); }
}

.KT-tranbtn { box-sizing: border-box; min-width: var(--kt-tranbtn-size, 32px); height: var(--kt-tranbtn-size, 32px); opacity: var(--kt-tranbtn-opacity, 1); display: inline-flex; align-items: center; justify-content: flex-start; padding: 0; border: 0; overflow: hidden; border-radius: calc(var(--kt-tranbtn-size, 32px) * .31); appearance: none; background: linear-gradient(160deg, rgba(255, 255, 255, .88) 0%, rgba(247, 249, 253, .82) 55%, rgba(240, 244, 250, .86) 100%); -webkit-backdrop-filter: blur(18px) saturate(185%); backdrop-filter: blur(18px) saturate(185%); box-shadow: 0 0 0 .5px rgba(15, 23, 42, .16), inset 0 1px .5px rgba(255, 255, 255, .96), 0 2px 6px rgba(15, 23, 42, .08), 0 8px 20px rgba(15, 23, 42, .1); color: #007aff; cursor: pointer; font: inherit; transform: translate3d(0, 0, 0) scale(1); transition: transform .22s cubic-bezier(.22, 1, .36, 1), opacity 180ms ease, box-shadow .22s ease, background .22s ease; }
.KT-tranbtn:not([data-preview="true"]) { animation: kt-tranbtn-enter .22s cubic-bezier(.22, 1, .36, 1) backwards; }

/* 深色网页背景自适应：提高瓷白磨砂通透亮度并补强细亮边，避免按钮与暗色页面融为一体 */
.KT-tranbtn[data-surface="dark"] { background: linear-gradient(160deg, rgba(255, 255, 255, .92) 0%, rgba(244, 248, 255, .84) 55%, rgba(235, 241, 252, .88) 100%); -webkit-backdrop-filter: blur(18px) saturate(190%) brightness(1.04); backdrop-filter: blur(18px) saturate(190%) brightness(1.04); box-shadow: 0 0 0 .5px rgba(255, 255, 255, .32), inset 0 1px .5px rgba(255, 255, 255, .96), 0 4px 14px rgba(0, 0, 0, .34), 0 10px 26px rgba(0, 0, 0, .22); }

/* 右边缘安全锚定：收起时 -100% + btnSize = 0，展开后右边缘保持原位并向左平滑舒展 */
.KT-tranbtn[data-expand-dir="left"] { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0) scale(1); }

.KT-tranbtn-surface { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
/* 细腻液态玻璃边缘高光：mask-composite 仅保留 1px 折光描边，避免厚重边框与廉价发光 */
.KT-tranbtn-surface::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; background: linear-gradient(145deg, rgba(255, 255, 255, .96) 0%, rgba(0, 122, 255, .18) 50%, rgba(15, 23, 42, .08) 100%); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; pointer-events: none; }
.KT-tranbtn[data-surface="dark"] .KT-tranbtn-surface::before { background: linear-gradient(145deg, rgba(255, 255, 255, .98) 0%, rgba(186, 220, 255, .44) 50%, rgba(255, 255, 255, .68) 100%); }
/* 顶部柔和玻璃镜面反光带，增强液态曲面层次感 */
.KT-tranbtn-surface::after { content: ""; position: absolute; inset: 0 0 48% 0; background: linear-gradient(180deg, rgba(255, 255, 255, .48) 0%, rgba(255, 255, 255, 0) 100%); pointer-events: none; }

.KT-tranbtn-content { position: relative; z-index: 1; display: inline-flex; align-items: center; height: 100%; pointer-events: none; }
.KT-tranbtn-icon { flex: none; display: block; pointer-events: none; filter: drop-shadow(0 .5px 1px rgba(0, 102, 230, .18)); transition: filter .22s ease; }

/* 胶囊标签默认零宽收起，悬停或键盘聚焦时平滑展开，无 JS 宽度测量与重排开销 */
.KT-tranbtn-label-wrap { display: inline-grid; grid-template-columns: 0fr; opacity: 0; transition: grid-template-columns .24s cubic-bezier(.22, 1, .36, 1), opacity .16s ease; }
.KT-tranbtn-label { overflow: hidden; max-width: 11em; padding-right: 0; margin-left: 0; color: #1d1d1f; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif; font-size: clamp(11px, calc(var(--kt-tranbtn-size, 32px) * .39), 14px); font-weight: 500; letter-spacing: .01em; line-height: 1; text-overflow: ellipsis; white-space: nowrap; transition: padding-right .24s cubic-bezier(.22, 1, .36, 1), margin-left .24s cubic-bezier(.22, 1, .36, 1); }

@media (hover: hover) {
  .KT-tranbtn:hover { opacity: 1; background: linear-gradient(160deg, rgba(255, 255, 255, .95) 0%, rgba(248, 251, 255, .9) 55%, rgba(242, 246, 254, .94) 100%); box-shadow: 0 0 0 .5px rgba(0, 122, 255, .24), inset 0 1px .5px rgba(255, 255, 255, 1), 0 4px 12px rgba(15, 23, 42, .12), 0 12px 28px rgba(15, 23, 42, .12); transform: translate3d(0, -1.5px, 0) scale(1); }
  .KT-tranbtn[data-surface="dark"]:hover { background: linear-gradient(160deg, rgba(255, 255, 255, .97) 0%, rgba(246, 250, 255, .92) 55%, rgba(238, 244, 255, .95) 100%); box-shadow: 0 0 0 .5px rgba(255, 255, 255, .48), inset 0 1px .5px rgba(255, 255, 255, 1), 0 6px 18px rgba(0, 0, 0, .4), 0 14px 32px rgba(0, 0, 0, .28); }
  .KT-tranbtn[data-expand-dir="left"]:hover { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), -1.5px, 0) scale(1); }
  .KT-tranbtn:hover .KT-tranbtn-icon { filter: drop-shadow(0 1px 2px rgba(0, 102, 230, .24)); }
  .KT-tranbtn:hover .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
  .KT-tranbtn:hover .KT-tranbtn-label { margin-left: -2px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .34); }
}

.KT-tranbtn:active { transform: translate3d(0, 0, 0) scale(.95); box-shadow: 0 0 0 .5px rgba(15, 23, 42, .18), inset 0 1px 2.5px rgba(15, 23, 42, .08), 0 1px 4px rgba(15, 23, 42, .1); }
.KT-tranbtn[data-expand-dir="left"]:active { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0) scale(.95); }

.KT-tranbtn:focus { opacity: 1; outline: 2px solid var(--kt-pri); outline-offset: 2px; }
@supports selector(:focus-visible) {
  .KT-tranbtn:focus { outline: none; }
  .KT-tranbtn:focus-visible { outline: 2px solid var(--kt-pri); outline-offset: 2px; }
  .KT-tranbtn:focus-visible .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
  .KT-tranbtn:focus-visible .KT-tranbtn-label { margin-left: -2px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .34); }
}

/* 选区圆角彩虹流光覆盖层（Apple Intelligence 虹彩玻璃风格）：
   不修改宿主 DOM 与原生文字清晰度，采用柔和圆角胶囊 + 流动虹彩折光边 + 舒缓斜向彩虹流光扫掠；
   深色网页使用 screen 混合叠加柔光不遮暗白字，浅色网页使用低透明虹彩薄纱保持黑字锐利。 */
@keyframes kt-selection-highlight-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes kt-selection-rainbow-flow {
  0% { background-position: 0% 50%; }
  100% { background-position: 200% 50%; }
}
@keyframes kt-selection-shimmer {
  0% { transform: translate3d(-140%, 0, 0) skewX(-18deg); opacity: 0; }
  12% { opacity: 1; }
  56% { transform: translate3d(165%, 0, 0) skewX(-18deg); opacity: 1; }
  68%, 100% { transform: translate3d(165%, 0, 0) skewX(-18deg); opacity: 0; }
}

.KT-selection-highlight { position: fixed; inset: 0; z-index: 2147483645; pointer-events: none; animation: kt-selection-highlight-in .2s ease backwards; }
.KT-selection-highlight__rect { position: fixed; overflow: hidden; border-radius: 7px; pointer-events: none; background: linear-gradient(110deg, rgba(14, 165, 233, .11) 0%, rgba(139, 92, 246, .1) 36%, rgba(236, 72, 153, .09) 68%, rgba(249, 115, 22, .08) 100%); box-shadow: 0 0 12px rgba(139, 92, 246, .12), 0 0 6px rgba(56, 189, 248, .1); }
/* 流动圆角虹彩描边：mask-composite 仅保留 1px 细腻虹彩边线，精致不廉价 */
.KT-selection-highlight__rect::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; background: linear-gradient(90deg, rgba(56, 189, 248, .65), rgba(99, 102, 241, .62), rgba(192, 132, 252, .65), rgba(244, 114, 182, .62), rgba(251, 146, 60, .58), rgba(56, 189, 248, .65)); background-size: 200% 100%; animation: kt-selection-rainbow-flow 4.5s linear infinite; -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; pointer-events: none; }
/* 柔和彩虹流光扫掠光带 */
.KT-selection-highlight__rect::after { content: ""; position: absolute; inset: -2px 0; width: 66%; background: linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(56, 189, 248, .28) 24%, rgba(168, 85, 247, .28) 40%, rgba(255, 255, 255, .64) 52%, rgba(244, 114, 182, .28) 66%, rgba(251, 191, 36, .22) 80%, rgba(255, 255, 255, 0) 100%); animation: kt-selection-shimmer 2.8s cubic-bezier(.4, 0, .2, 1) infinite; will-change: transform; }

.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__rect { mix-blend-mode: screen; background: linear-gradient(110deg, rgba(56, 189, 248, .2) 0%, rgba(168, 85, 247, .18) 38%, rgba(244, 114, 182, .18) 70%, rgba(251, 146, 60, .15) 100%); box-shadow: 0 0 16px rgba(139, 92, 246, .24), 0 0 8px rgba(56, 189, 248, .2); }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__rect::before { background: linear-gradient(90deg, rgba(103, 232, 249, .8), rgba(129, 140, 248, .78), rgba(216, 180, 254, .82), rgba(249, 168, 212, .78), rgba(253, 186, 116, .74), rgba(103, 232, 249, .8)); background-size: 200% 100%; }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__rect::after { background: linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(103, 232, 249, .38) 24%, rgba(192, 132, 252, .38) 40%, rgba(255, 255, 255, .74) 52%, rgba(244, 114, 182, .36) 66%, rgba(251, 191, 36, .3) 80%, rgba(255, 255, 255, 0) 100%); }

@media (forced-colors: active) {
  .KT-selection-highlight { display: none; }
  .KT-tranbtn, .KT-tranbtn[data-surface="dark"] { border: 1px solid ButtonText; background: ButtonFace; box-shadow: none; color: ButtonText; }
  .KT-tranbtn-surface { display: none; }
  .KT-tranbtn-glyph { stroke: ButtonText; }
  .KT-tranbtn-label { color: ButtonText; }
}
@media (prefers-reduced-motion: reduce) {
  .KT-selection-highlight { animation: none; }
  .KT-selection-highlight__rect::before { animation: none; }
  .KT-selection-highlight__rect::after { display: none; animation: none; }
  .KT-tranbtn, .KT-tranbtn:not([data-preview="true"]) { animation: none; transition: none; }
  .KT-tranbtn:hover, .KT-tranbtn:active { transform: none; }
  .KT-tranbtn[data-expand-dir="left"]:hover, .KT-tranbtn[data-expand-dir="left"]:active { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0); }
  .KT-tranbtn-icon, .KT-tranbtn-label-wrap, .KT-tranbtn-label { transition: none; }
}
`;
