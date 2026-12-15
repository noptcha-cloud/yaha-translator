import { useId, useLayoutEffect, useMemo, useState } from "react";
import { detectBackdropSurface } from "./detectBackdropSurface";
import { buildSelectionRegions } from "./selectionGeometry";

/**
 * 一体化玻璃选区高亮层：
 * 将跨文本节点、标点符号、嵌套行内标签与跨行折行的选区先按几何合并为连续圆角轮廓，
 * 再渲染为轻薄半透明的悬浮玻璃层（含适度背景模糊、内侧高光与柔和阴影），
 * 仅在划词按钮可见期间挂载（pointer-events: none），不改动宿主网页 DOM。
 *
 * @param {Object} props
 * @param {Array<{ left: number, top: number, width: number, height: number }>} props.rects
 */
export default function SelectionHighlight({ rects = [] }) {
  const regions = useMemo(() => buildSelectionRegions(rects), [rects]);
  const firstRegion = regions[0];
  const [surface, setSurface] = useState("light");
  const clipPrefix = `kt-sel-clip-${useId().replace(/:/g, "")}`;

  useLayoutEffect(() => {
    if (!firstRegion) return;
    setSurface(
      detectBackdropSurface({
        x: firstRegion.left + firstRegion.width / 2,
        y: firstRegion.top + firstRegion.height / 2,
      })
    );
  }, [firstRegion]);

  if (!regions.length) return null;

  return (
    <div
      className="KT-selection-highlight"
      data-surface={surface}
      aria-hidden="true"
    >
      {regions.map((region, index) => {
        const clipId = `${clipPrefix}-${index}`;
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
            {/* 玻璃主体层：按统一连续圆角轮廓裁切，应用轻度模糊与低透明玻璃质感 */}
            <div
              className="KT-selection-highlight__glass"
              style={{
                clipPath: `path("${region.path}")`,
                WebkitClipPath: `path("${region.path}")`,
              }}
            />
            {/* 柔和阴影与细腻内侧玻璃高光层：使用 SVG clipPath 保证高光严格贴合外轮廓内侧 */}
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
              </defs>
              <path className="KT-selection-highlight__shadow" d={region.path} />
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
