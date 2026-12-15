import { useLayoutEffect, useState } from "react";
import { detectBackdropSurface } from "./detectBackdropSurface";

/**
 * 选区高亮流光覆盖层：
 * 仅在划词触发按钮显示期间挂载于扩展自身渲染层（pointer-events: none），
 * 不修改宿主网页 DOM，不干扰复制或原有交互，并按网页真实背景自动切换深浅流光质感。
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
            left: `${rect.left - 3}px`,
            top: `${rect.top - 1.5}px`,
            width: `${rect.width + 6}px`,
            height: `${rect.height + 3}px`,
          }}
        />
      ))}
    </div>
  );
}
