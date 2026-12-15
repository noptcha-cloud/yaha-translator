import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { normalizeTranbtnAppearance } from "../../config/tranbtn";
import { detectBackdropSurface } from "./detectBackdropSurface";

// 悬停展开功能名称时的右侧安全余量（像素）：空间不足时自动改为向左展开，防止胶囊裁切出视口。
const EXPAND_RIGHT_GUARD = 112;

function resolveExpandDirection(x, btnSize) {
  if (typeof window === "undefined") return "right";
  const visualViewport = window.visualViewport;
  const viewportRight =
    (visualViewport?.offsetLeft || 0) +
    (visualViewport?.width ||
      document.documentElement?.clientWidth ||
      window.innerWidth ||
      0);
  if (!viewportRight) return "right";
  return x + btnSize + EXPAND_RIGHT_GUARD > viewportRight ? "left" : "right";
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
  ...buttonProps
}) {
  const appearance = normalizeTranbtnAppearance({ btnSize, btnOpacity });
  const buttonRef = useRef(null);
  const hoverTimer = useRef(null);
  const [surface, setSurface] = useState("light");
  const [expandDir, setExpandDir] = useState(() =>
    preview
      ? "right"
      : resolveExpandDirection(position?.x || 0, appearance.btnSize)
  );
  // 为内联 SVG 渐变生成实例唯一 ID，避免页面与预览台同时渲染多个按钮时发生 ID 冲突。
  const gradientId = `kt-tranbtn-grad-${useId().replace(/:/g, "")}`;
  const previewThemeSignal = buttonProps["aria-pressed"];

  // 仅在按钮出现、重定位或预览主题切换时做一次背景亮度采样与展开方向判定，无高频重算。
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
        resolveExpandDirection(position?.x || 0, appearance.btnSize)
      );
    }
  }, [
    position?.x,
    position?.y,
    appearance.btnSize,
    preview,
    previewThemeSignal,
  ]);

  // 窗口缩放时同步刷新水平展开方向，确保悬停展开的胶囊始终处于可视区域内。
  useEffect(() => {
    if (preview) return undefined;
    const handleResize = () => {
      setExpandDir(
        resolveExpandDirection(position?.x || 0, appearance.btnSize)
      );
    };
    window.addEventListener("resize", handleResize);
    window.visualViewport?.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
    };
  }, [preview, position?.x, appearance.btnSize]);

  // A pending hover trigger never outlives the button.
  useEffect(() => {
    return () => {
      if (hoverTimer.current) {
        clearTimeout(hoverTimer.current);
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

  const showExpandLabel = !preview && Boolean(label);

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
      style={{
        position: preview ? "relative" : "fixed",
        "--kt-tranbtn-size": `${appearance.btnSize}px`,
        "--kt-tranbtn-opacity": appearance.btnOpacity,
        left: position.x,
        top: position.y,
        zIndex: preview ? undefined : 2147483646,
      }}
      // Preserve the page selection while activating the trigger.
      onMouseDown={(e) => e.preventDefault()}
      {...dynamicTriggerProps}
      onClick={handleClick}
    >
      {/* 独立液态玻璃高光与边缘描边层，随按钮尺寸与悬停展开自然拉伸 */}
      <span className="KT-tranbtn-surface" aria-hidden="true" />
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
            strokeWidth="13.5"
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
    </button>
  );
}
