import { useEffect, useId, useLayoutEffect, useMemo, useState } from "react";
import { detectBackdropSurface } from "./detectBackdropSurface";
import { buildSelectionRegions } from "./selectionGeometry";

// 仅在玻璃选区高亮可见期间临时透明化浏览器原生直角蓝色 ::selection 底色，
// 避免原生方块色块与圆角玻璃层双重叠加发闷；卸载时立刻移除，完全不留残留。
const NATIVE_SELECTION_MASK_CSS =
  "@media not (forced-colors: active) { ::selection { background: transparent !important; background-color: transparent !important; color: inherit !important; } }";

/**
 * 一体化无色悬浮玻璃选区层：
 * 将跨文本节点、标点符号、嵌套行内标签与跨行折行的选区先按几何合并为连续圆角轮廓，
 * 去除厚重选区底色，仅呈现轻薄通透的玻璃高光边缘与真实外侧悬浮阴影，保持正文清晰可读。
 *
 * @param {Object} props
 * @param {Array<{ left: number, top: number, width: number, height: number }>} props.rects
 */
export default function SelectionHighlight({ rects = [] }) {
  const regions = useMemo(() => buildSelectionRegions(rects), [rects]);
  const firstRegion = regions[0];
  const [surface, setSurface] = useState("light");
  const uidPrefix = `kt-sel-${useId().replace(/:/g, "")}`;

  useLayoutEffect(() => {
    if (!firstRegion) return;
    setSurface(
      detectBackdropSurface({
        x: firstRegion.left + firstRegion.width / 2,
        y: firstRegion.top + firstRegion.height / 2,
      })
    );
  }, [firstRegion]);

  useEffect(() => {
    if (!regions.length || typeof document === "undefined") return undefined;
    const styleEl = document.createElement("style");
    styleEl.setAttribute("data-kt-selection-mask", "true");
    styleEl.textContent = NATIVE_SELECTION_MASK_CSS;
    (document.head || document.documentElement)?.appendChild(styleEl);
    return () => {
      styleEl.remove();
    };
  }, [regions.length]);

  if (!regions.length) return null;

  return (
    <div
      className="KT-selection-highlight"
      data-surface={surface}
      aria-hidden="true"
    >
      {regions.map((region, index) => {
        const clipId = `${uidPrefix}-clip-${index}`;
        const outerMaskId = `${uidPrefix}-outer-${index}`;
        return (
          <div
            key={`${Math.round(region.left)}-${Math.round(region.top)}-${index}`}
            className="KT-selection-highlight__region"
            style={{
              left: `${region.left}px`,
              top: `${region.top}px`,
              width: `${region.width}px`,
              height: `${region.height}px`,
            }}
          >
            {/* 无色轻薄玻璃主体层：保持正文清晰无发闷蓝底 */}
            <div
              className="KT-selection-highlight__glass"
              style={{
                clipPath: `path("${region.path}")`,
                WebkitClipPath: `path("${region.path}")`,
              }}
            />
            {/* 真实外侧悬浮阴影（经反向 mask 仅保留轮廓外部柔影）+ 内侧玻璃高光描边 */}
            <svg
              className="KT-selection-highlight__frame"
              viewBox={`0 0 ${region.width} ${region.height}`}
              width={region.width}
              height={region.height}
              focusable="false"
            >
              <defs>
                <clipPath id={clipId}>
                  <path d={region.path} />
                </clipPath>
                <mask
                  id={outerMaskId}
                  maskUnits="userSpaceOnUse"
                  x={-28}
                  y={-28}
                  width={region.width + 56}
                  height={region.height + 56}
                >
                  <rect
                    x={-28}
                    y={-28}
                    width={region.width + 56}
                    height={region.height + 56}
                    fill="#ffffff"
                  />
                  <path d={region.path} fill="#000000" />
                </mask>
              </defs>
              <g mask={`url(#${outerMaskId})`}>
                <path
                  className="KT-selection-highlight__shadow"
                  d={region.path}
                />
              </g>
              <g clipPath={`url(#${clipId})`}>
                <path
                  className="KT-selection-highlight__inner-glow"
                  d={region.path}
                />
                <path
                  className="KT-selection-highlight__edge"
                  d={region.path}
                />
              </g>
            </svg>
          </div>
        );
      })}
    </div>
  );
}
