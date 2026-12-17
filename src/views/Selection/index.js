import { useCallback, useEffect, useRef, useState } from "react";
import TranBtn from "./TranBtn";
import TranBox from "./TranBox";
import SelectionHighlight from "./SelectionHighlight";
import useTranBoxState from "../../hooks/useTranBoxState";
import useSelectionController from "../../hooks/useSelectionController";
import useTranboxShortcuts from "../../hooks/useTranboxShortcuts";
import ThemeProvider from "../../hooks/M3Theme";
import { SettingProvider } from "../../hooks/Setting";
import { SELECTION_STYLES } from "./styles";
import { newI18n } from "../../config";
import { canSpeak, speak, stopSpeech } from "../../libs/speech";
import { quickDetectLang } from "../../libs/detectFast";

/**
 * 将选区文本写入剪贴板，优先使用 Clipboard API，非安全上下文下回退到 execCommand，
 * 避免在普通 HTTP 页面中点击快捷复制失效。
 */
async function copySelectionText(value) {
  const target = String(value || "").trim();
  if (!target) return false;
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(target);
      return true;
    } catch {
      // 某些页面权限受限时走下方降级路径。
    }
  }
  if (typeof document === "undefined" || !document.body) return false;
  const textarea = document.createElement("textarea");
  textarea.value = target;
  textarea.setAttribute("readonly", "");
  textarea.style.cssText =
    "position:fixed;left:-9999px;top:-9999px;opacity:0;pointer-events:none;";
  const activeEl = document.activeElement;
  const selection = window.getSelection?.();
  const savedRanges = [];
  if (selection) {
    for (let i = 0; i < selection.rangeCount; i += 1) {
      savedRanges.push(selection.getRangeAt(i).cloneRange());
    }
  }
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = Boolean(document.execCommand?.("copy"));
  } catch {
    ok = false;
  } finally {
    textarea.remove();
    if (selection && savedRanges.length > 0) {
      selection.removeAllRanges();
      savedRanges.forEach((range) => selection.addRange(range));
    }
    if (activeEl instanceof HTMLElement) {
      activeEl.focus({ preventScroll: true });
    }
  }
  return ok;
}

/**
 * Entry point for selection translation interactions.
 *
 * @param {Object} props
 * @param {string} props.contextMenuType - Browser context menu type or configuration.
 * @param {Object} props.tranboxSetting - Selection translation panel settings.
 * @param {Array} props.transApis - Enabled translation API settings.
 * @param {string} props.uiLang - Extension UI language.
 * @param {Object} props.langDetector - Language detector settings.
 */
export default function Selection({
  contextMenuType,
  tranboxSetting,
  transApis,
  prompts,
  uiLang,
  langDetector,
  translateVariants = true,
  parseLatex = false,
  extStyles,
  rule,
}) {
  const i18n = newI18n(uiLang || "zh");
  // 1. Manage the panel's size, position, simple mode, and hide-on-blur setting.
  const {
    boxSize,
    setBoxSize,
    boxPosition,
    setBoxPosition,
    simpleStyle,
    setSimpleStyle,
    hideClickAway,
    setHideClickAway,
    followSelection,
    setFollowSelection,
    boxOffsetX,
    boxOffsetY,
  } = useTranBoxState(tranboxSetting);

  // 2. Listen for global selection changes to position and show the button and panel.
  const {
    showBox,
    setShowBox,
    showBtn,
    selectedText,
    text,
    setText,
    textContext,
    selectionSource,
    position,
    highlightRects = [],
    handleOpenTranbox,
    handleToggleTranbox,
    btnEvent,
    triggerHoverDelay,
  } = useSelectionController({
    tranboxSetting,
    followSelection,
    hideClickAway,
    boxOffsetX,
    boxOffsetY,
    boxSize,
    setBoxPosition,
  });

  // 3. Register global panel shortcuts, including Escape to close.
  useTranboxShortcuts({
    showBox,
    setShowBox,
    handleOpenTranbox,
    handleToggleTranbox,
    contextMenuType,
    uiLang,
  });

  // 4. 轻量化选区胶囊的快捷朗读状态管理（仅在持有本实例会话时停止，绝不误杀面板内其他朗读）。
  const [quickSpeaking, setQuickSpeaking] = useState(false);
  const quickSpeakingRef = useRef(false);
  const speakSessionRef = useRef(0);
  const activeSelectionText = String(selectedText || "").trim();

  const stopQuickSpeak = useCallback(() => {
    if (!quickSpeakingRef.current) return;
    speakSessionRef.current += 1;
    quickSpeakingRef.current = false;
    setQuickSpeaking(false);
    stopSpeech();
  }, []);

  useEffect(() => {
    if (!showBtn) {
      stopQuickSpeak();
    }
  }, [showBtn, stopQuickSpeak]);

  // 选中文本变化、清空或组件卸载时停止本实例持有的快捷朗读，避免残留旧音频。
  useEffect(() => {
    if (!activeSelectionText) {
      stopQuickSpeak();
    }
    return () => {
      stopQuickSpeak();
    };
  }, [activeSelectionText, stopQuickSpeak]);

  const handleQuickCopy = useCallback(async () => {
    const target =
      activeSelectionText || window.getSelection?.()?.toString()?.trim() || "";
    return copySelectionText(target);
  }, [activeSelectionText]);

  const handleQuickSpeak = useCallback(() => {
    if (quickSpeakingRef.current) {
      stopQuickSpeak();
      return;
    }
    const target =
      activeSelectionText || window.getSelection?.()?.toString()?.trim() || "";
    if (!target || !canSpeak()) return;

    const session = speakSessionRef.current + 1;
    speakSessionRef.current = session;
    quickSpeakingRef.current = true;
    setQuickSpeaking(true);

    const detectedLang = quickDetectLang(target);
    const onEnd = () => {
      if (speakSessionRef.current !== session) return;
      quickSpeakingRef.current = false;
      setQuickSpeaking(false);
    };
    const started = speak(target, detectedLang || "en-US", { onEnd });
    if (!started) onEnd();
  }, [activeSelectionText, stopQuickSpeak]);

  const canQuickSpeak = Boolean(activeSelectionText) && canSpeak();

  return (
    <SettingProvider context="tranbox">
      <ThemeProvider styles={extStyles}>
        <style>{SELECTION_STYLES}</style>
        {/* Render the draggable, resizable selection translation panel. */}
        {
          <TranBox
            showBox={showBox}
            text={text}
            setText={setText}
            boxSize={boxSize}
            setBoxSize={setBoxSize}
            boxPosition={boxPosition}
            setBoxPosition={setBoxPosition}
            tranboxSetting={tranboxSetting}
            transApis={transApis}
            prompts={prompts}
            setShowBox={setShowBox}
            simpleStyle={simpleStyle}
            setSimpleStyle={setSimpleStyle}
            hideClickAway={hideClickAway}
            setHideClickAway={setHideClickAway}
            followSelection={followSelection}
            setFollowSelection={setFollowSelection}
            // extStyles={extStyles}
            langDetector={langDetector}
            translateVariants={translateVariants}
            parseLatex={parseLatex}
            rule={rule}
            selectionContext={textContext}
            selectionSource={selectionSource}
          />
        }

        {/* Show the luminous shimmer highlight over the active page selection. */}
        {showBtn && highlightRects.length > 0 && (
          <SelectionHighlight rects={highlightRects} />
        )}

        {/* Show the floating translation action beside the current selection. */}
        {showBtn && (
          <TranBtn
            btnSize={tranboxSetting?.btnSize}
            btnOpacity={tranboxSetting?.btnOpacity}
            position={position}
            btnEvent={btnEvent}
            hoverDelay={triggerHoverDelay}
            label={i18n("translate", "Translate selection")}
            selectionKey={activeSelectionText}
            onCopy={activeSelectionText ? handleQuickCopy : undefined}
            onSpeak={canQuickSpeak ? handleQuickSpeak : undefined}
            speaking={quickSpeaking}
            copyLabel={i18n("copy", "Copy")}
            copiedLabel={i18n("copy_success", "Copied")}
            speakLabel={i18n("read_aloud", "Read aloud")}
            stopSpeakLabel={i18n("stop_speaking", "Stop")}
            onTrigger={(e) => {
              e.stopPropagation();
              stopQuickSpeak();
              handleOpenTranbox();
            }}
          />
        )}
      </ThemeProvider>
    </SettingProvider>
  );
}
