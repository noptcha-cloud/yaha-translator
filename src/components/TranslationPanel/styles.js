import { panelCursor } from "../../styles/cursors";

export const TRANSLATION_PANEL_STYLES = String.raw`
.kt-translation-panel { overflow: visible; border: 1px solid var(--kt-linev); border-radius: 16px !important; background: var(--kt-sf0) !important; color: var(--kt-on); box-shadow: var(--kt-shadow-2); }
.kt-translation-panel__body { min-width: 0; border-radius: 0 0 16px 16px; background: var(--kt-sf0); overflow-x: hidden; word-break: break-word; scrollbar-width: thin; scrollbar-color: var(--kt-onv) var(--kt-sf0); }
.kt-translation-panel__body::-webkit-scrollbar { width: 10px; height: 10px; }
.kt-translation-panel__body::-webkit-scrollbar-track { background: var(--kt-sf0); }
.kt-translation-panel__body::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--kt-on) 24%, transparent); border-radius: 999px; border: 2px solid var(--kt-sf0); }
.kt-translation-panel__body::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--kt-on) 36%, transparent); }
.kt-translation-panel--embedded { border: 0; border-radius: 0 !important; box-shadow: none; }
.kt-translation-panel--embedded .kt-translation-panel__body { border-radius: 0; }
.KT-draggable-body { padding-bottom: 8px; }
.KT-draggable-body > .kt-translation-panel__body { border-radius: 0 0 8px 8px; clip-path: inset(0 round 0 0 8px 8px); }
.kt-tranbox-header { box-sizing: border-box; min-height: 42px; display: flex; align-items: center; gap: 6px; position: relative; padding: 3px 8px 4px 10px; border-bottom: 1px solid var(--kt-linev); border-radius: 16px 16px 0 0; background: var(--kt-sf0); color: var(--kt-on); }
.kt-tranbox-header__drag { display: flex; color: var(--kt-onv); cursor: ${panelCursor("move")}; }
.kt-tranbox-header__drag svg { width: 19px; height: 19px; }
.kt-tranbox-header__brand { min-width: 0; flex: 1; display: flex; align-items: center; gap: 7px; overflow: hidden; }
.kt-tranbox-header__logo { width: 22px; height: 22px; flex: none; display: grid; place-items: center; border-radius: 7px; background: var(--kt-sf1); }
.kt-tranbox-header__title { min-width: 0; overflow: hidden; color: var(--kt-onv); font-size: 14px; font-weight: 650; text-overflow: ellipsis; white-space: nowrap; }
.kt-tranbox-header__actions { display: flex; flex: none; align-items: center; gap: 1px; }
.kt-tranbox-header .MuiIconButton-root { width: 34px; height: 34px; }
.kt-tranbox-header .MuiIconButton-root svg { width: 18px; height: 18px; }
.kt-tranbox-header--compact { flex: none; min-height: 0; padding: 8px 0; border: 0; border-radius: 0; }
.kt-tranbox-header--compact .MuiIconButton-root { width: 40px; height: 40px; }
.kt-tranbox-header .MuiIconButton-root[aria-pressed="true"] { background: var(--kt-secc); color: var(--kt-onsecc); }
@media (hover: hover) {
  .kt-tranbox-header .MuiIconButton-root[aria-pressed="true"]:hover { background: color-mix(in srgb, var(--kt-onsecc) 8%, var(--kt-secc)); }
}
.kt-tranbox-header .MuiIconButton-root[aria-pressed="true"]:focus-visible,
.kt-tranbox-header .MuiIconButton-root[aria-pressed="true"]:active { background: color-mix(in srgb, var(--kt-onsecc) 10%, var(--kt-secc)); }
.kt-tranbox-header__menu { box-sizing: border-box; min-width: min(206px, calc(100vw - 16px)); max-width: calc(100vw - 16px); max-height: calc(100vh - 16px); display: flex; flex-direction: column; position: absolute; top: 48px; right: 42px; z-index: 4; overflow-x: hidden; overflow-y: auto; padding: 8px 0; border: 1px solid var(--kt-linev); border-radius: 4px; background: var(--kt-sf0); box-shadow: var(--kt-shadow-2); }
.kt-tranbox-header__menu button { min-height: 48px; flex-shrink: 0; display: flex; align-items: center; gap: 12px; padding: 0 16px; border: 0; background: transparent; color: var(--kt-on); cursor: pointer; font: inherit; font-size: 11.5px; text-align: left; }
/* 本菜单 overflow-x: hidden：外扩 outline（offset 2px）会被切掉左右只余上下，
   故手写项统一改内嵌环；forced-colors 域 box-shadow 被忽略，回落系统色内描边。 */
.kt-tranbox-header__menu button:focus-visible { outline: none; box-shadow: inset 0 0 0 3px var(--kt-pri); }
@media (forced-colors: active) {
  .kt-tranbox-header__menu button:focus-visible { outline: 3px solid; outline-offset: -3px; box-shadow: none; }
}
.kt-tranbox-header__menu button[aria-checked="true"] { background: transparent; }
.kt-tranbox-header__menu button:disabled { opacity: .5; cursor: default; }
@media (hover: hover) {
  .kt-tranbox-header__menu button:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
}
.kt-tranbox-header__menu svg { width: 18px; height: 18px; flex: none; }
.kt-tranbox-header__menu-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.kt-tranbox-header__font-size { display: flex; align-items: center; flex-shrink: 0; gap: 4px; padding: 0 5px 0 11px; min-height: 39px; font-size: 14px; }
.kt-tranbox-header__font-size > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.kt-tranbox-header__font-size > output { flex: none; min-width: 4ch; text-align: center; font-variant-numeric: tabular-nums; }
.kt-tranbox-header__menu .kt-tranbox-header__font-size > button { justify-content: center; padding: 0; width: 30px; min-height: 32px; }

.kt-tranbox-content { container-type: inline-size; container-name: kt-translation-content; padding: 10px !important; background: var(--kt-sf0) !important; color: var(--kt-on) !important; }
.KT-draggable-body .kt-tranbox-content { padding-bottom: 2px !important; }
.kt-translation-config-row { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
.kt-translation-config-row > .kt-translation-config { flex: 1; min-width: 0; }
.kt-translation-config-actions { display: flex; justify-content: flex-end; }
.kt-translation-config-actions .kt-tranbox-header--compact,
.kt-translation-config-row .kt-tranbox-header--compact { padding: 0; }
.kt-translation-panel__body .kt-translation-config { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; width: 100%; margin: 0; padding: 0; background: transparent; }
.kt-translation-panel__body .kt-translation-config > .MuiGrid-item { min-width: 0; max-width: none; padding: 0 !important; }
/* Include the input's 1px border when aligning actions with dictionary controls. */
.kt-translation-panel__body .kt-translation-text-actions { align-items: center; gap: 0; right: -1px; }
.kt-translation-panel__body .kt-translation-text-actions > .MuiIconButton-root { margin-left: 0; }
/* 原文编辑提交 / 失败重试的轻量胶囊按钮：比单独对勾更直觉，克制融入 Apple 原生玻璃质感 */
.kt-translation-panel__body .kt-translation-submit-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  margin: 4px 2px 4px 0;
  padding: 0 9px;
  border: 1px solid color-mix(in srgb, var(--kt-pri) 22%, transparent);
  border-radius: 999px;
  appearance: none;
  background: color-mix(in srgb, var(--kt-pri) 12%, transparent);
  color: var(--kt-pri);
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  transition: background-color .16s ease, border-color .16s ease, transform .14s ease;
}
.kt-translation-panel__body .kt-translation-submit-btn svg { width: 14px; height: 14px; flex: none; }
@media (hover: hover) {
  .kt-translation-panel__body .kt-translation-submit-btn:hover {
    background: color-mix(in srgb, var(--kt-pri) 18%, transparent);
    border-color: color-mix(in srgb, var(--kt-pri) 34%, transparent);
  }
}
.kt-translation-panel__body .kt-translation-submit-btn:active { transform: scale(.96); }
.kt-translation-panel__body .kt-translation-submit-btn:focus-visible { outline: 2px solid var(--kt-pri); outline-offset: 2px; }

/* 扩展更新后脚本上下文失效的友好提示与一键刷新入口 */
.kt-translation-panel__body .kt-translation-invalidated-hint {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.kt-translation-panel__body .kt-translation-refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border: 1px solid color-mix(in srgb, var(--kt-pri) 24%, transparent);
  border-radius: 999px;
  appearance: none;
  background: color-mix(in srgb, var(--kt-pri) 10%, transparent);
  color: var(--kt-pri);
  cursor: pointer;
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  transition: background-color .16s ease, border-color .16s ease, transform .14s ease;
}
.kt-translation-panel__body .kt-translation-refresh-btn svg { width: 13px; height: 13px; flex: none; }
@media (hover: hover) {
  .kt-translation-panel__body .kt-translation-refresh-btn:hover {
    background: color-mix(in srgb, var(--kt-pri) 16%, transparent);
    border-color: color-mix(in srgb, var(--kt-pri) 36%, transparent);
  }
}
.kt-translation-panel__body .kt-translation-refresh-btn:active { transform: scale(.96); }
.kt-translation-panel__body .kt-translation-refresh-btn:focus-visible { outline: 2px solid var(--kt-pri); outline-offset: 2px; }
@media (forced-colors: active) {
  .kt-translation-panel__body .kt-translation-submit-btn,
  .kt-translation-panel__body .kt-translation-refresh-btn {
    border: 1px solid ButtonText;
    background: ButtonFace;
    color: ButtonText;
  }
}
@container kt-translation-content (width < 420px) {
  .kt-translation-panel__body .kt-translation-config { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kt-translation-config > .kt-translation-config__service { grid-column: 1 / -1; }
}
@container kt-translation-content (width < 480px) {
  .kt-translation-panel__body .kt-translation-config-row .kt-translation-config { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kt-translation-config-row .kt-translation-config__service { grid-column: 1 / -1; }
}
.kt-translation-panel__body .MuiFilledInput-root { border-radius: 12px; }
.kt-translation-panel__body .MuiInputLabel-root { font-size: 12px; }
.kt-translation-panel__body .MuiInputBase-input { font-size: 12.5px; }
.kt-translation-panel__body .MuiTabs-root { min-height: 40px; }
.kt-translation-panel__body .MuiTab-root { min-height: 32px; padding: 5px 13px; font-size: 11.5px; }
.kt-translation-panel__body .MuiFormHelperText-root { margin-inline: 8px; }
.kt-translation-panel__body .MuiAlert-root { border-radius: 12px; }
.kt-translation-panel__body .MuiCircularProgress-root { color: var(--kt-pri); }

/* Only hosts that opt into reading preferences receive these overrides. */
.kt-tranbox-content[data-reading-font-size] .kt-translation-config .MuiSelect-select,
.kt-tranbox-content[data-reading-font-size] .kt-translation-source textarea.MuiInputBase-input,
.kt-tranbox-content[data-reading-font-size] .kt-translation-result textarea.MuiInputBase-input,
.kt-tranbox-content[data-reading-font-size] .kt-translation-reading,
.kt-tranbox-content[data-reading-font-size] .kt-translation-reading .MuiTypography-root { font-size: var(--kt-reading-font-size); line-height: 1.5; }

`;
