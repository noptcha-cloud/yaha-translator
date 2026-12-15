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

/* 划词悬浮按钮采用苹果系浅色毛玻璃圆角矩形底座 + 系统蓝 Y 字形 + 细描边与多层投影：
   浅色磨砂底在深色网页下不会与黑色背景融为一体，细描边和多层投影在纯白网页下也能保持清晰浮起感。 */
.KT-tranbtn { box-sizing: border-box; width: var(--kt-tranbtn-size, 32px); height: var(--kt-tranbtn-size, 32px); opacity: var(--kt-tranbtn-opacity, 1); display: grid; place-items: center; padding: 0; border: 0; border-radius: calc(var(--kt-tranbtn-size, 32px) * .28); appearance: none; background: linear-gradient(180deg, rgba(255, 255, 255, .98) 0%, rgba(245, 245, 247, .96) 100%); -webkit-backdrop-filter: saturate(180%) blur(14px); backdrop-filter: saturate(180%) blur(14px); box-shadow: 0 0 0 .5px rgba(0, 0, 0, .14), inset 0 0 0 .5px rgba(255, 255, 255, .85), inset 0 1px 0 rgba(255, 255, 255, .95), 0 2px 6px rgba(0, 0, 0, .12), 0 6px 16px rgba(0, 0, 0, .12); color: #007aff; cursor: pointer; font: inherit; transition: transform .18s cubic-bezier(.22, 1, .36, 1), opacity 160ms ease, box-shadow .18s ease, background .18s ease, color .18s ease; }
.KT-tranbtn-icon { display: block; pointer-events: none; }
@media (hover: hover) {
  .KT-tranbtn:hover { opacity: 1; transform: translateY(-1px) scale(1.04); background: linear-gradient(180deg, rgba(255, 255, 255, 1) 0%, rgba(246, 248, 252, .98) 100%); box-shadow: 0 0 0 .5px rgba(0, 122, 255, .24), inset 0 1px 0 rgba(255, 255, 255, .98), 0 4px 10px rgba(0, 0, 0, .14), 0 10px 22px rgba(0, 0, 0, .12); color: #0066e6; }
}
.KT-tranbtn:active { transform: scale(.94); box-shadow: 0 0 0 .5px rgba(0, 0, 0, .16), inset 0 1px 2px rgba(0, 0, 0, .06), 0 1px 3px rgba(0, 0, 0, .12); color: #0055cc; }
.KT-tranbtn:focus { opacity: 1; outline: 2px solid var(--kt-pri); outline-offset: 2px; }
@supports selector(:focus-visible) {
  .KT-tranbtn:focus { outline: none; }
  .KT-tranbtn:focus-visible { outline: 2px solid var(--kt-pri); outline-offset: 2px; }
}
@media (forced-colors: active) {
  .KT-tranbtn { border: 1px solid ButtonText; background: ButtonFace; box-shadow: none; color: ButtonText; }
}
@media (prefers-reduced-motion: reduce) {
  .KT-tranbtn { transition: none; }
  .KT-tranbtn:hover, .KT-tranbtn:active { transform: none; }
}
`;
