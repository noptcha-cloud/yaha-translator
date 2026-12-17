import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { normalizeTranbtnAppearance } from "../../config/tranbtn";
import { detectBackdropSurface } from "./detectBackdropSurface";

// 悬停展开胶囊时的右侧安全余量（像素）：空间不足时自动改为向左展开，防止胶囊裁切出视口。
const EXPAND_RIGHT_GUARD = 108;
// 含快捷操作按钮（朗读 / 复制）时的最小右侧安全余量（像素）。
const EXPAND_ACTIONS_RIGHT_GUARD = 172;
const COPIED_FEEDBACK_MS = 1100;

function resolveExpandDirection(x, btnSize, hasQuickActions = false) {
  if (typeof window === "undefined") return "right";
  const visualViewport = window.visualViewport;
  const viewportLeft = visualViewport?.offsetLeft || 0;
  const viewportWidth =
    visualViewport?.width ||
    document.documentElement?.clientWidth ||
    window.innerWidth ||
    0;
  const viewportRight = viewportLeft + viewportWidth;
  if (!viewportWidth) return "right";
  const guard = hasQuickActions
    ? Math.max(EXPAND_ACTIONS_RIGHT_GUARD, btnSize * 4.5)
    : EXPAND_RIGHT_GUARD;
  const spaceRight = viewportRight - (x + btnSize);
  const spaceLeft = x - viewportLeft;
  // 右侧空间不足且左侧可用空间更宽裕时才向左展开，避免窄屏场景反而向左裁切出视口。
  return spaceRight < guard && spaceLeft > spaceRight ? "left" : "right";
}

function SpeakGlyph({ active }) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect
          x="6.5"
          y="6.5"
          width="11"
          height="11"
          rx="2.4"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M11 5.5 6.8 9H4.2A1.2 1.2 0 0 0 3 10.2v3.6A1.2 1.2 0 0 0 4.2 15h2.6l4.2 3.5V5.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.4 9.1a4.2 4.2 0 0 1 0 5.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M18.1 6.7a7.6 7.6 0 0 1 0 10.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CopyGlyph({ copied }) {
  if (copied) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M5.5 12.6 9.8 16.9 18.8 7.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect
        x="9"
        y="9"
        width="10.5"
        height="11.5"
        rx="2.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M6.5 15h-.7A1.8 1.8 0 0 1 4 13.2V5.8A1.8 1.8 0 0 1 5.8 4h7.4A1.8 1.8 0 0 1 15 5.8v.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Floating trigger shown next to a page selection.
 *
 * @param {Object} props
 * @param {Function} props.onTrigger - Translation trigger callback.
 * @param {string} props.btnEvent - React event prop used for activation.
 * @param {Object} props.position - Final viewport coordinates as { x, y }.
 * @param {string} props.label - Accessible button label.
 * @param {number} props.hoverDelay - Milliseconds the pointer must rest on
 *   the button before a hover trigger fires; 0 fires immediately.
 * @param {Function} [props.onCopy] - Optional quick-copy handler for selected text.
 * @param {Function} [props.onSpeak] - Optional quick-speak handler for selected text.
 * @param {boolean} [props.speaking] - Whether quick-speak is currently active.
 * @param {string} [props.copyLabel] - Accessible label for quick copy.
 * @param {string} [props.copiedLabel] - Accessible label shown right after copying.
 * @param {string} [props.speakLabel] - Accessible label for quick speak.
 * @param {string} [props.stopSpeakLabel] - Accessible label for stopping speech.
 */
export default function TranBtn({
  onTrigger,
  btnEvent,
  position,
  label = "Translate selection",
  hoverDelay = 0,
  btnSize,
  btnOpacity,
  preview = false,
  selectionKey,
  onCopy,
  onSpeak,
  speaking = false,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  speakLabel = "Read aloud",
  stopSpeakLabel = "Stop",
  ...buttonProps
}) {
  const appearance = normalizeTranbtnAppearance({ btnSize, btnOpacity });
  const hasQuickActions = !preview && (Boolean(onCopy) || Boolean(onSpeak));
  const buttonRef = useRef(null);
  const hoverTimer = useRef(null);
  const copiedTimerRef = useRef(null);
  const copyRequestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const resetContextKey = `${selectionKey ?? ""}:${position?.x ?? ""}:${position?.y ?? ""}`;
  const lastResetKeyRef = useRef(resetContextKey);
  const [copied, setCopied] = useState(false);
  const [surface, setSurface] = useState("light");
  const [expandDir, setExpandDir] = useState(() =>
    preview
      ? "right"
      : resolveExpandDirection(
          position?.x || 0,
          appearance.btnSize,
          hasQuickActions
        )
  );
  // 为内联 SVG 品牌渐变生成实例唯一 ID，避免页面与预览台同时渲染多个按钮时 ID 冲突。
  const gradientId = `kt-tranbtn-grad-${useId().replace(/:/g, "")}`;
  const previewThemeSignal = buttonProps["aria-pressed"];

  // 仅在按钮出现、重定位或预览主题切换时采样一次背景明暗与展开方向，无高频重算。
  useLayoutEffect(() => {
    const sampleX = (position?.x || 0) + appearance.btnSize / 2;
    const sampleY = (position?.y || 0) + appearance.btnSize / 2;
    setSurface(
      detectBackdropSurface({
        x: sampleX,
        y: sampleY,
        buttonEl: buttonRef.current,
        preview,
      })
    );
    if (!preview) {
      setExpandDir(
        resolveExpandDirection(
          position?.x || 0,
          appearance.btnSize,
          hasQuickActions
        )
      );
    }
  }, [
    position?.x,
    position?.y,
    appearance.btnSize,
    hasQuickActions,
    preview,
    previewThemeSignal,
  ]);

  // 窗口缩放时同步刷新水平展开方向，确保悬停展开的胶囊不超出可视区域。
  useEffect(() => {
    if (preview) return undefined;
    const handleResize = () => {
      setExpandDir(
        resolveExpandDirection(
          position?.x || 0,
          appearance.btnSize,
          hasQuickActions
        )
      );
    };
    window.addEventListener("resize", handleResize);
    window.visualViewport?.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
    };
  }, [preview, position?.x, appearance.btnSize, hasQuickActions]);

  // 切换新选区或按钮重新定位时立即复位旧选区的“已复制”反馈，避免残留到新选区。
  useEffect(() => {
    if (lastResetKeyRef.current === resetContextKey) return;
    lastResetKeyRef.current = resetContextKey;
    copyRequestIdRef.current += 1;
    if (copiedTimerRef.current) {
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = null;
    }
    setCopied(false);
  }, [resetContextKey]);

  // A pending hover trigger or copied feedback timer never outlives the button.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      copyRequestIdRef.current += 1;
      if (hoverTimer.current) {
        clearTimeout(hoverTimer.current);
      }
      if (copiedTimerRef.current) {
        clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const isHoverTrigger = btnEvent === "onMouseOver";
  const delayedHover = isHoverTrigger && hoverDelay > 0;

  const clearHoverTimer = () => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  const handleHoverEnter = (event) => {
    // A mouseover from an inner element re-enters without resetting the wait.
    if (hoverTimer.current) {
      return;
    }
    if (hoverDelay > 0) {
      // Only a pointer that stays on the button for the whole delay
      // triggers the translation, so passing over it does not.
      hoverTimer.current = setTimeout(() => {
        hoverTimer.current = null;
        onTrigger(event);
      }, hoverDelay);
    } else {
      onTrigger(event);
    }
  };

  const handleHoverLeave = (event) => {
    // mouseout also fires when the pointer moves from the button onto one of
    // its children (the icon), and that child's mouseover bubbles back here;
    // cancelling on every internal move would restart the wait. Only a real
    // leave of the button cancels the pending trigger.
    const nextTarget = event.relatedTarget;
    if (
      nextTarget instanceof Node &&
      event.currentTarget.contains(nextTarget)
    ) {
      return;
    }
    clearHoverTimer();
  };

  const dynamicTriggerProps = delayedHover
    ? {
        onMouseOver: handleHoverEnter,
        onMouseOut: handleHoverLeave,
      }
    : btnEvent === "onClick"
      ? {}
      : { [btnEvent]: onTrigger };

  const handleClick = (event) => {
    if (btnEvent === "onClick" || event.detail === 0) {
      onTrigger(event);
    }
  };

  const handleCopyClick = async (event) => {
    event.stopPropagation();
    clearHoverTimer();
    if (!onCopy) return;
    const requestId = ++copyRequestIdRef.current;
    try {
      const result = await onCopy(event);
      if (result === false) return;
      if (!mountedRef.current || requestId !== copyRequestIdRef.current) return;
      setCopied(true);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        setCopied(false);
        copiedTimerRef.current = null;
      }, COPIED_FEEDBACK_MS);
    } catch {
      // 复制失败时静默忽略，不误报已复制状态。
    }
  };

  const handleSpeakClick = (event) => {
    event.stopPropagation();
    clearHoverTimer();
    onSpeak?.(event);
  };

  const showExpandLabel = !preview && Boolean(label);
  const logoContent = (
    <span className="KT-tranbtn-content">
      <svg
        className="KT-tranbtn-icon"
        viewBox="0 0 128 128"
        aria-hidden="true"
        focusable="false"
        style={{
          width: `${appearance.btnSize}px`,
          height: `${appearance.btnSize}px`,
        }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0a84ff" />
            <stop offset="100%" stopColor="#0066e6" />
          </linearGradient>
        </defs>
        <path
          className="KT-tranbtn-glyph"
          d="M42 38 L64 70 L86 38 M64 70 V93"
          stroke={`url(#${gradientId})`}
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      {showExpandLabel && (
        <span className="KT-tranbtn-label-wrap" aria-hidden="true">
          <span className="KT-tranbtn-label">{label}</span>
        </span>
      )}
    </span>
  );

  const rootStyle = {
    position: preview ? "relative" : "fixed",
    "--kt-tranbtn-size": `${appearance.btnSize}px`,
    "--kt-tranbtn-opacity": appearance.btnOpacity,
    left: position?.x || 0,
    top: position?.y || 0,
    zIndex: preview ? undefined : 2147483646,
  };

  if (hasQuickActions) {
    return (
      <div
        ref={buttonRef}
        role="toolbar"
        aria-label={label}
        className="KT-tranbtn KT-tranbtn-bar"
        data-surface={surface}
        data-expand-dir={expandDir}
        data-active-feedback={copied || speaking ? "true" : undefined}
        style={rootStyle}
        // Preserve the page selection while interacting with any action in the capsule.
        onMouseDown={(e) => e.preventDefault()}
      >
        {/* Liquid Glass 毛玻璃内侧折光边与顶部柔和高光层 */}
        <span className="KT-tranbtn-surface" aria-hidden="true" />
        <button
          {...buttonProps}
          type="button"
          data-action="translate"
          className={
            buttonProps.className
              ? `KT-tranbtn-main ${buttonProps.className}`
              : "KT-tranbtn-main"
          }
          aria-label={label}
          {...dynamicTriggerProps}
          onClick={handleClick}
        >
          {logoContent}
        </button>
        <span className="KT-tranbtn-actions-wrap">
          <span className="KT-tranbtn-actions">
            <span className="KT-tranbtn-divider" aria-hidden="true" />
            {onSpeak && (
              <button
                type="button"
                className="KT-tranbtn-action"
                data-action="speak"
                data-active={speaking ? "true" : undefined}
                title={speaking ? stopSpeakLabel : speakLabel}
                aria-label={speaking ? stopSpeakLabel : speakLabel}
                aria-pressed={speaking}
                onMouseDown={(e) => e.preventDefault()}
                onMouseUp={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                onClick={handleSpeakClick}
              >
                <SpeakGlyph active={speaking} />
              </button>
            )}
            {onCopy && (
              <button
                type="button"
                className="KT-tranbtn-action"
                data-action="copy"
                data-active={copied ? "true" : undefined}
                data-copied={copied ? "true" : undefined}
                title={copied ? copiedLabel : copyLabel}
                aria-label={copied ? copiedLabel : copyLabel}
                onMouseDown={(e) => e.preventDefault()}
                onMouseUp={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                onClick={handleCopyClick}
              >
                <CopyGlyph copied={copied} />
              </button>
            )}
          </span>
        </span>
      </div>
    );
  }

  return (
    <button
      {...buttonProps}
      ref={buttonRef}
      type="button"
      className={
        buttonProps.className
          ? `KT-tranbtn ${buttonProps.className}`
          : "KT-tranbtn"
      }
      aria-label={label}
      data-preview={preview ? "true" : undefined}
      data-surface={surface}
      data-expand-dir={showExpandLabel ? expandDir : undefined}
      style={rootStyle}
      // Preserve the page selection while activating the trigger.
      onMouseDown={(e) => e.preventDefault()}
      {...dynamicTriggerProps}
      onClick={handleClick}
    >
      {/* Liquid Glass 毛玻璃内侧折光边与顶部柔和高光层 */}
      <span className="KT-tranbtn-surface" aria-hidden="true" />
      {logoContent}
    </button>
  );
}
