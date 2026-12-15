import { useLayoutEffect, useState } from "react";
import { detectBackdropSurface } from "./detectBackdropSurface";

/**
 * 选区自然高亮覆盖层：
 * 仅在划词触发按钮显示期间挂载于扩展自身渲染层（pointer-events: none），
 * 使用低饱和、低透明度的干净浅蓝底色，无描边、无光晕、无闪烁动画，避免干扰正文阅读。
 *
 * @param {Object} props
 * @param {Array<{ left: number, top: number, width: number, height: number }>} props.rects
 */
export default function SelectionHighlight({ rects = [] }) {
  const firstRect = rects[0];
  const [surface, setSurface] = useState("light");

  useLayoutEffect(() => {
    if (!firstRect) return;
    setSurface(
      detectBackdropSurface({
        x: firstRect.left + firstRect.width / 2,
        y: firstRect.top + firstRect.height / 2,
      })
    );
  }, [firstRect]);

  if (!rects.length) return null;

  return (
    <div
      className="KT-selection-highlight"
      data-surface={surface}
      aria-hidden="true"
    >
      {rects.map((rect, index) => (
        <span
          key={`${Math.round(rect.left)}-${Math.round(rect.top)}-${index}`}
          className="KT-selection-highlight__rect"
          style={{
            left: `${rect.left - 1.5}px`,
            top: `${rect.top - 0.5}px`,
            width: `${rect.width + 3}px`,
            height: `${rect.height + 1}px`,
          }}
        />
      ))}
    </div>
  );
}
