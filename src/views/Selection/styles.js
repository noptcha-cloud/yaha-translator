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
/* 零、翻译结果浮窗（TranBox）：Apple Liquid Glass 原生毛玻璃面板
   仅作用域限定在网页浮窗 .KT-draggable 内，不影响浏览器 Popup 嵌入式面板；
   采用轻度淡入微位移替代弹跳曲线，并用半透明磨砂材质 + 细腻镜面内高光 + 柔和多层阴影统一视觉语言。 */
@keyframes kt-tranbox-enter {
  from { opacity: 0; transform: translate3d(0, 6px, 0) scale(.985); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

.KT-draggable { overflow: visible !important; border-radius: 16px !important; animation: kt-tranbox-enter .22s cubic-bezier(.25, .1, .25, 1) backwards; }
.KT-draggable-header { overflow: visible; }

/* 浅色模式 Liquid Glass 面板：高可读半透明白玻璃 + 细微冷白折射高光，确保在杂乱网页上文字仍锐利清晰 */
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body {
  background: linear-gradient(165deg, rgba(255, 255, 255, .8) 0%, rgba(246, 249, 255, .72) 54%, rgba(240, 245, 253, .78) 100%) !important;
  -webkit-backdrop-filter: blur(28px) saturate(190%);
  backdrop-filter: blur(28px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, .78) !important;
  box-shadow: 0 0 0 .5px rgba(15, 23, 42, .12), inset 0 1px .5px rgba(255, 255, 255, .95), inset 0 -1px 1px rgba(15, 23, 42, .03), 0 12px 32px rgba(15, 23, 42, .11), 0 2px 8px rgba(15, 23, 42, .06) !important;
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .kt-tranbox-header {
  background: linear-gradient(180deg, rgba(255, 255, 255, .44) 0%, rgba(255, 255, 255, .14) 100%);
  border-bottom-color: rgba(15, 23, 42, .07);
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .kt-tranbox-header__logo {
  background: rgba(255, 255, 255, .76);
  box-shadow: 0 0 0 .5px rgba(15, 23, 42, .08), inset 0 1px 0 rgba(255, 255, 255, .92);
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body > .kt-translation-panel__body {
  background: transparent;
  scrollbar-color: rgba(15, 23, 42, .22) transparent;
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body > .kt-translation-panel__body::-webkit-scrollbar-track {
  background: transparent;
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body > .kt-translation-panel__body::-webkit-scrollbar-thumb {
  background: rgba(15, 23, 42, .2);
  border-color: transparent;
  background-clip: content-box;
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .kt-tranbox-content {
  background: transparent !important;
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .MuiFilledInput-root {
  background-color: rgba(15, 23, 42, .042);
  box-shadow: inset 0 0 0 .5px rgba(15, 23, 42, .06);
}
@media (hover: hover) {
  .kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .MuiFilledInput-root:not(.Mui-disabled, .Mui-focused):hover {
    background-color: rgba(15, 23, 42, .072);
  }
  .kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .kt-tranbox-header .MuiIconButton-root:not([aria-pressed="true"]):hover {
    background-color: rgba(15, 23, 42, .065);
  }
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .MuiFilledInput-root.Mui-focused {
  background-color: rgba(255, 255, 255, .74);
  box-shadow: 0 1px 4px rgba(15, 23, 42, .05);
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .MuiTabs-root {
  background-color: rgba(15, 23, 42, .045);
}
.kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body .MuiCard-root {
  background-color: rgba(255, 255, 255, .52);
  border-color: rgba(15, 23, 42, .08);
}
.kt-m3-root .KT-draggable .kt-tranbox-header__menu {
  border-color: rgba(15, 23, 42, .1);
  border-radius: 12px;
  background: rgba(252, 253, 255, .94);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  backdrop-filter: blur(22px) saturate(180%);
  box-shadow: 0 0 0 .5px rgba(15, 23, 42, .08), inset 0 1px 0 rgba(255, 255, 255, .92), 0 12px 28px rgba(15, 23, 42, .14), 0 2px 6px rgba(15, 23, 42, .06);
}

/* 深色模式 Liquid Glass 面板：深烟熏磨砂玻璃 + 克制顶边白折光，无霓虹重影 */
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body {
  background: linear-gradient(165deg, rgba(36, 39, 46, .78) 0%, rgba(25, 27, 33, .72) 56%, rgba(20, 22, 27, .78) 100%) !important;
  -webkit-backdrop-filter: blur(28px) saturate(185%) brightness(1.06);
  backdrop-filter: blur(28px) saturate(185%) brightness(1.06);
  border: 1px solid rgba(255, 255, 255, .17) !important;
  box-shadow: 0 0 0 .5px rgba(0, 0, 0, .5), inset 0 1px .5px rgba(255, 255, 255, .22), inset 0 -1px 1px rgba(0, 0, 0, .24), 0 14px 36px rgba(0, 0, 0, .42), 0 3px 10px rgba(0, 0, 0, .24) !important;
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body .kt-tranbox-header {
  background: linear-gradient(180deg, rgba(255, 255, 255, .06) 0%, rgba(255, 255, 255, .01) 100%);
  border-bottom-color: rgba(255, 255, 255, .09);
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body .kt-tranbox-header__logo {
  background: rgba(255, 255, 255, .1);
  box-shadow: 0 0 0 .5px rgba(255, 255, 255, .14), inset 0 1px 0 rgba(255, 255, 255, .18);
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body > .kt-translation-panel__body {
  scrollbar-color: rgba(255, 255, 255, .24) transparent;
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body > .kt-translation-panel__body::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, .22);
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body .MuiFilledInput-root {
  background-color: rgba(255, 255, 255, .065);
  box-shadow: inset 0 0 0 .5px rgba(255, 255, 255, .08);
}
@media (hover: hover) {
  .kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body .MuiFilledInput-root:not(.Mui-disabled, .Mui-focused):hover {
    background-color: rgba(255, 255, 255, .1);
  }
  .kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body .kt-tranbox-header .MuiIconButton-root:not([aria-pressed="true"]):hover {
    background-color: rgba(255, 255, 255, .1);
  }
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body .MuiFilledInput-root.Mui-focused {
  background-color: rgba(255, 255, 255, .1);
  box-shadow: 0 1px 4px rgba(0, 0, 0, .2);
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body .MuiTabs-root {
  background-color: rgba(255, 255, 255, .065);
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body .MuiCard-root {
  background-color: rgba(255, 255, 255, .05);
  border-color: rgba(255, 255, 255, .1);
}
.kt-m3-root[data-theme="dark"] .KT-draggable .kt-tranbox-header__menu {
  border-color: rgba(255, 255, 255, .15);
  background: rgba(34, 37, 44, .94);
  box-shadow: 0 0 0 .5px rgba(0, 0, 0, .48), inset 0 1px 0 rgba(255, 255, 255, .16), 0 14px 32px rgba(0, 0, 0, .46), 0 2px 8px rgba(0, 0, 0, .24);
}

/* 一、Y Logo 原标 + 轻量化快捷操作胶囊：Apple Liquid Glass 毛玻璃原生悬浮控件
   默认仅呈现精巧 Y 标 Squircle；悬停或键盘聚焦时平滑展开为 [ Y 翻译 | 朗读 | 复制 ] 胶囊，
   保留统一毛玻璃材质、柔和纯白折射边与轻微上浮，无弹跳、闪烁或呼吸灯。 */
@keyframes kt-tranbtn-enter {
  from { opacity: 0; transform: translate3d(var(--kt-tranbtn-tx, 0px), 3px, 0) scale(.94); }
  to { opacity: var(--kt-tranbtn-opacity, 1); transform: translate3d(var(--kt-tranbtn-tx, 0px), 0, 0) scale(1); }
}

.KT-tranbtn { box-sizing: border-box; --kt-tranbtn-tx: 0px; min-width: var(--kt-tranbtn-size, 32px); height: var(--kt-tranbtn-size, 32px); opacity: var(--kt-tranbtn-opacity, 1); display: inline-flex; align-items: center; justify-content: flex-start; padding: 0; border: 0; overflow: hidden; border-radius: calc(var(--kt-tranbtn-size, 32px) * .28); appearance: none; background: linear-gradient(160deg, rgba(255, 255, 255, .8) 0%, rgba(246, 249, 255, .68) 54%, rgba(238, 244, 252, .76) 100%); -webkit-backdrop-filter: blur(18px) saturate(180%); backdrop-filter: blur(18px) saturate(180%); box-shadow: 0 0 0 .5px rgba(15, 23, 42, .12), inset 0 1px .5px rgba(255, 255, 255, .92), 0 2px 6px rgba(15, 23, 42, .08), 0 6px 16px rgba(15, 23, 42, .08); color: #007aff; cursor: pointer; font: inherit; transform: translate3d(0, 0, 0) scale(1); transition: transform .2s cubic-bezier(.25, .1, .25, 1), opacity 160ms ease, box-shadow .2s ease, background .2s ease; }
.KT-tranbtn:not([data-preview="true"]) { animation: kt-tranbtn-enter .2s cubic-bezier(.25, .1, .25, 1) backwards; }

.KT-tranbtn[data-surface="dark"] { background: linear-gradient(160deg, rgba(255, 255, 255, .86) 0%, rgba(243, 247, 255, .76) 54%, rgba(234, 241, 252, .82) 100%); -webkit-backdrop-filter: blur(18px) saturate(190%) brightness(1.03); backdrop-filter: blur(18px) saturate(190%) brightness(1.03); box-shadow: 0 0 0 .5px rgba(255, 255, 255, .28), inset 0 1px .5px rgba(255, 255, 255, .94), 0 3px 10px rgba(0, 0, 0, .24), 0 8px 20px rgba(0, 0, 0, .16); }

.KT-tranbtn[data-expand-dir="left"] { --kt-tranbtn-tx: calc(-100% + var(--kt-tranbtn-size, 32px)); transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0) scale(1); }

/* 细腻液态玻璃边缘高光与顶部玻璃镜面反光带（克制纯白折射，无刺眼彩色霓虹） */
.KT-tranbtn-surface { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
.KT-tranbtn-surface::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; background: linear-gradient(145deg, rgba(255, 255, 255, .94) 0%, rgba(255, 255, 255, .3) 50%, rgba(255, 255, 255, .64) 100%); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; pointer-events: none; }
.KT-tranbtn-surface::after { content: ""; position: absolute; inset: 0 0 50% 0; background: linear-gradient(180deg, rgba(255, 255, 255, .44) 0%, rgba(255, 255, 255, 0) 100%); pointer-events: none; }

.KT-tranbtn-content { position: relative; z-index: 1; display: inline-flex; align-items: center; height: 100%; pointer-events: none; }
.KT-tranbtn-icon { flex: none; display: block; pointer-events: none; filter: drop-shadow(0 .5px 1px rgba(0, 102, 230, .14)); }

.KT-tranbtn-label-wrap { display: inline-grid; grid-template-columns: 0fr; opacity: 0; transition: grid-template-columns .22s cubic-bezier(.25, .1, .25, 1), opacity .15s ease; }
.KT-tranbtn-label { overflow: hidden; max-width: 10em; padding-right: 0; margin-left: 0; color: rgba(29, 29, 31, .9); font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif; font-size: clamp(11px, calc(var(--kt-tranbtn-size, 32px) * .38), 13.5px); font-weight: 500; letter-spacing: .01em; line-height: 1; text-overflow: ellipsis; white-space: nowrap; transition: padding-right .22s cubic-bezier(.25, .1, .25, 1), margin-left .22s cubic-bezier(.25, .1, .25, 1); }

/* 快捷操作胶囊工具栏内部结构：主翻译按钮与右侧快捷图标平级排列，保证合法 HTML 与独立焦点控制 */
.KT-tranbtn-bar { cursor: default; }
.KT-tranbtn-main { position: relative; z-index: 1; display: inline-flex; align-items: center; height: 100%; padding: 0; border: 0; border-radius: inherit; appearance: none; background: transparent; color: inherit; cursor: pointer; font: inherit; transition: background-color .16s ease, transform .14s ease; }
.KT-tranbtn-actions-wrap { position: relative; z-index: 1; display: inline-grid; grid-template-columns: 0fr; opacity: 0; height: 100%; overflow: hidden; pointer-events: none; transition: grid-template-columns .22s cubic-bezier(.25, .1, .25, 1), opacity .16s ease; }
.KT-tranbtn-actions { min-width: 0; overflow: hidden; display: inline-flex; align-items: center; gap: 2px; height: 100%; padding-right: 0; transition: padding-right .22s cubic-bezier(.25, .1, .25, 1); }
.KT-tranbtn-divider { flex: none; width: 1px; height: clamp(12px, calc(var(--kt-tranbtn-size, 32px) * .46), 20px); margin: 0 4px 0 2px; background: rgba(15, 23, 42, .12); }
.KT-tranbtn-action { flex: none; display: inline-grid; place-items: center; width: clamp(22px, calc(var(--kt-tranbtn-size, 32px) * .78), 36px); height: clamp(22px, calc(var(--kt-tranbtn-size, 32px) * .78), 36px); padding: 0; border: 0; border-radius: calc(var(--kt-tranbtn-size, 32px) * .2); appearance: none; background: transparent; color: rgba(29, 29, 31, .72); cursor: pointer; transition: background-color .16s ease, color .16s ease, transform .14s ease; }
.KT-tranbtn-action svg { width: clamp(12px, calc(var(--kt-tranbtn-size, 32px) * .44), 19px); height: clamp(12px, calc(var(--kt-tranbtn-size, 32px) * .44), 19px); display: block; pointer-events: none; }
.KT-tranbtn-action[data-active="true"] { background: rgba(0, 122, 255, .12); color: #007aff; }
.KT-tranbtn-action[data-copied="true"] { background: rgba(36, 138, 61, .13); color: #248a3d; }

@media (hover: hover) {
  .KT-tranbtn:hover { opacity: 1; background: linear-gradient(160deg, rgba(255, 255, 255, .9) 0%, rgba(247, 250, 255, .82) 54%, rgba(240, 246, 254, .88) 100%); box-shadow: 0 0 0 .5px rgba(0, 122, 255, .2), inset 0 1px .5px rgba(255, 255, 255, .98), 0 3px 8px rgba(15, 23, 42, .1), 0 8px 20px rgba(15, 23, 42, .09); transform: translate3d(0, -1.5px, 0) scale(1); }
  .KT-tranbtn[data-surface="dark"]:hover { background: linear-gradient(160deg, rgba(255, 255, 255, .94) 0%, rgba(246, 250, 255, .86) 54%, rgba(238, 244, 254, .9) 100%); box-shadow: 0 0 0 .5px rgba(255, 255, 255, .42), inset 0 1px .5px rgba(255, 255, 255, 1), 0 4px 12px rgba(0, 0, 0, .28), 0 10px 24px rgba(0, 0, 0, .2); }
  .KT-tranbtn[data-expand-dir="left"]:hover { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), -1.5px, 0) scale(1); }
  .KT-tranbtn:hover .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
  .KT-tranbtn:hover .KT-tranbtn-label { margin-left: -2px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .34); }
  .KT-tranbtn-bar:hover .KT-tranbtn-label { padding-right: calc(var(--kt-tranbtn-size, 32px) * .18); }
  .KT-tranbtn-bar:hover .KT-tranbtn-actions-wrap { grid-template-columns: 1fr; opacity: 1; pointer-events: auto; }
  .KT-tranbtn-bar:hover .KT-tranbtn-actions { padding-right: calc(var(--kt-tranbtn-size, 32px) * .14); }
  .KT-tranbtn-main:hover { background: rgba(15, 23, 42, .055); }
  .KT-tranbtn-action:hover { background: rgba(15, 23, 42, .07); color: #007aff; }
  .KT-tranbtn-action[data-copied="true"]:hover { background: rgba(36, 138, 61, .16); color: #248a3d; }
}

/* 正在朗读或刚刚复制完成时，短暂保持胶囊展开以展示反馈状态（停止朗读 / 已复制对勾） */
.KT-tranbtn-bar[data-active-feedback="true"] { opacity: 1; }
.KT-tranbtn-bar[data-active-feedback="true"] .KT-tranbtn-label-wrap,
.KT-tranbtn-bar:focus-within .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
.KT-tranbtn-bar[data-active-feedback="true"] .KT-tranbtn-label,
.KT-tranbtn-bar:focus-within .KT-tranbtn-label { margin-left: -2px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .18); }
.KT-tranbtn-bar[data-active-feedback="true"] .KT-tranbtn-actions-wrap,
.KT-tranbtn-bar:focus-within .KT-tranbtn-actions-wrap { grid-template-columns: 1fr; opacity: 1; pointer-events: auto; }
.KT-tranbtn-bar[data-active-feedback="true"] .KT-tranbtn-actions,
.KT-tranbtn-bar:focus-within .KT-tranbtn-actions { padding-right: calc(var(--kt-tranbtn-size, 32px) * .14); }

.KT-tranbtn:active { transform: translate3d(0, 0, 0) scale(.96); box-shadow: 0 0 0 .5px rgba(15, 23, 42, .16), inset 0 1px 2px rgba(15, 23, 42, .06), 0 1px 3px rgba(15, 23, 42, .08); }
.KT-tranbtn[data-expand-dir="left"]:active { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0) scale(.96); }
.KT-tranbtn.KT-tranbtn-bar:active { transform: translate3d(0, -1.5px, 0) scale(1); }
.KT-tranbtn.KT-tranbtn-bar[data-expand-dir="left"]:active { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), -1.5px, 0) scale(1); }
.KT-tranbtn-main:active { transform: scale(.96); }
.KT-tranbtn-action:active { transform: scale(.92); background: rgba(15, 23, 42, .1); }

.KT-tranbtn:focus { opacity: 1; outline: 2px solid var(--kt-pri); outline-offset: 2px; }
.KT-tranbtn-bar:focus-within { opacity: 1; }
.KT-tranbtn-main:focus,
.KT-tranbtn-action:focus { outline: none; box-shadow: inset 0 0 0 2px var(--kt-pri); }
@supports selector(:focus-visible) {
  .KT-tranbtn:focus { outline: none; }
  .KT-tranbtn:focus-visible { outline: 2px solid var(--kt-pri); outline-offset: 2px; }
  .KT-tranbtn:focus-visible .KT-tranbtn-label-wrap { grid-template-columns: 1fr; opacity: 1; }
  .KT-tranbtn:focus-visible .KT-tranbtn-label { margin-left: -2px; padding-right: calc(var(--kt-tranbtn-size, 32px) * .34); }
  .KT-tranbtn-main:focus,
  .KT-tranbtn-action:focus { box-shadow: none; }
  .KT-tranbtn-main:focus-visible,
  .KT-tranbtn-action:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--kt-pri); }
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
.KT-selection-highlight__glass { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(255, 255, 255, .26) 0%, rgba(255, 255, 255, 0) 58%, rgba(255, 255, 255, .08) 100%); }
.KT-selection-highlight__frame { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
.KT-selection-highlight__shadow { fill: #000000; stroke: none; filter: drop-shadow(0 4px 12px rgba(15, 23, 42, .16)) drop-shadow(0 1px 3px rgba(15, 23, 42, .1)); }
.KT-selection-highlight__inner-glow { fill: none; stroke: rgba(255, 255, 255, .82); stroke-width: 2px; }
.KT-selection-highlight__edge { fill: none; stroke: rgba(15, 23, 42, .14); stroke-width: 1px; }

/* 深色网页无色玻璃层：严禁在正文上方使用 blur 模糊，改为提亮增对比 + 镜面高光 + 外侧悬浮影，让选中文字比周围更清晰锐利 */
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__glass { background: linear-gradient(180deg, rgba(255, 255, 255, .06) 0%, rgba(255, 255, 255, 0) 55%, rgba(255, 255, 255, .03) 100%); -webkit-backdrop-filter: brightness(1.12) contrast(1.06); backdrop-filter: brightness(1.12) contrast(1.06); }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__shadow { filter: drop-shadow(0 6px 16px rgba(0, 0, 0, .55)) drop-shadow(0 2px 5px rgba(0, 0, 0, .35)); }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__inner-glow { stroke: rgba(255, 255, 255, .32); stroke-width: 2px; }
.KT-selection-highlight[data-surface="dark"] .KT-selection-highlight__edge { stroke: rgba(255, 255, 255, .2); stroke-width: 1px; }

@media (forced-colors: active) {
  .kt-m3-root .KT-draggable .kt-translation-panel.KT-draggable-body,
  .kt-m3-root[data-theme="dark"] .KT-draggable .kt-translation-panel.KT-draggable-body,
  .kt-m3-root .KT-draggable .kt-tranbox-header__menu,
  .kt-m3-root[data-theme="dark"] .KT-draggable .kt-tranbox-header__menu {
    background: Canvas !important;
    border: 1px solid CanvasText !important;
    box-shadow: none !important;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .KT-selection-highlight { display: none; }
  .KT-tranbtn, .KT-tranbtn[data-surface="dark"] { border: 1px solid ButtonText; background: ButtonFace; box-shadow: none; color: ButtonText; }
  .KT-tranbtn-surface { display: none; }
  .KT-tranbtn-glyph { stroke: ButtonText; }
  .KT-tranbtn-label, .KT-tranbtn-action { color: ButtonText; }
  .KT-tranbtn-divider { background: ButtonText; }
  .KT-tranbtn-main:focus-visible,
  .KT-tranbtn-action:focus-visible { outline: 2px solid ButtonText; outline-offset: -2px; box-shadow: none; }
}
@media (prefers-reduced-motion: reduce) {
  .KT-draggable { animation: none; }
  .KT-selection-highlight { animation: none; }
  .KT-tranbtn, .KT-tranbtn:not([data-preview="true"]) { animation: none; transition: none; }
  .KT-tranbtn:hover, .KT-tranbtn:active,
  .KT-tranbtn.KT-tranbtn-bar:active,
  .KT-tranbtn-main:active,
  .KT-tranbtn-action:active { transform: none; }
  .KT-tranbtn[data-expand-dir="left"]:hover,
  .KT-tranbtn[data-expand-dir="left"]:active,
  .KT-tranbtn.KT-tranbtn-bar[data-expand-dir="left"]:active { transform: translate3d(calc(-100% + var(--kt-tranbtn-size, 32px)), 0, 0); }
  .KT-tranbtn-label-wrap, .KT-tranbtn-label,
  .KT-tranbtn-actions-wrap, .KT-tranbtn-actions { transition: none; }
}
`;
