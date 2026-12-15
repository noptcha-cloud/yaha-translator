const LINE_OVERLAP_RATIO = 0.45;
const SAME_LINE_MAX_GAP = 48;
const WRAP_LINE_MAX_GAP = 14;
const EDGE_SNAP_PX = 8;
const DEFAULT_PAD_X = 4;
const DEFAULT_PAD_Y = 2;
const DEFAULT_CORNER_RADIUS = 7;
const MAX_LINE_COUNT = 28;

function isValidRect(rect) {
  return Boolean(
    rect &&
      Number.isFinite(rect.left) &&
      Number.isFinite(rect.top) &&
      Number.isFinite(rect.width) &&
      Number.isFinite(rect.height) &&
      rect.width > 0.5 &&
      rect.height > 0.5
  );
}

/**
 * 过滤掉跨多行包裹子节点的大容器矩形（部分浏览器在嵌套行内/块级元素上会额外返回外层盒），
 * 避免局部划词被外层容器矩形撑成一整块大矩形。
 */
function stripMultiLineWrapperRects(rects) {
  if (rects.length <= 2) return rects;
  const heights = rects.map((r) => r.height).sort((a, b) => a - b);
  const medianHeight = heights[Math.floor(heights.length / 2)];
  return rects.filter((rect) => {
    if (rect.height <= medianHeight * 2.1) return true;
    const containedChildren = rects.filter(
      (other) =>
        other !== rect &&
        other.height <= medianHeight * 1.6 &&
        other.left >= rect.left - 2 &&
        other.right <= rect.right + 2 &&
        other.top >= rect.top - 2 &&
        other.bottom <= rect.bottom + 2
    );
    return containedChildren.length < 2;
  });
}

function isSameVisualLine(line, rect) {
  const overlapTop = Math.max(line.top, rect.top);
  const overlapBottom = Math.min(line.bottom, rect.bottom);
  const overlapHeight = overlapBottom - overlapTop;
  const minHeight = Math.min(line.bottom - line.top, rect.height);
  if (minHeight > 0 && overlapHeight / minHeight >= LINE_OVERLAP_RATIO) {
    return true;
  }
  const lineCenter = (line.top + line.bottom) / 2;
  const rectCenter = rect.top + rect.height / 2;
  return Math.abs(lineCenter - rectCenter) <= Math.max(4, minHeight * 0.35);
}

/**
 * 将零散的 DOM ClientRects（跨文本节点、标点符号、code/strong/a 嵌套标签等）
 * 合并为按视觉行组织的连续高亮带，消除词间缝隙与标点断层。
 *
 * @param {Array<{ left: number, top: number, right?: number, bottom?: number, width: number, height: number }>} rawRects
 * @returns {Array<{ left: number, top: number, right: number, bottom: number, width: number, height: number }>}
 */
export function mergeSelectionRectsIntoLines(rawRects = []) {
  const normalized = [];
  for (let i = 0; i < rawRects.length; i += 1) {
    const r = rawRects[i];
    if (!isValidRect(r)) continue;
    normalized.push({
      left: r.left,
      top: r.top,
      right: Number.isFinite(r.right) ? r.right : r.left + r.width,
      bottom: Number.isFinite(r.bottom) ? r.bottom : r.top + r.height,
      width: r.width,
      height: r.height,
    });
  }
  if (!normalized.length) return [];

  const filtered = stripMultiLineWrapperRects(normalized);
  filtered.sort((a, b) => a.top - b.top || a.left - b.left);

  // 1. 按视觉行分组
  const lineGroups = [];
  for (const rect of filtered) {
    const targetGroup = lineGroups.find((group) =>
      isSameVisualLine(group, rect)
    );
    if (targetGroup) {
      targetGroup.items.push(rect);
      targetGroup.top = Math.min(targetGroup.top, rect.top);
      targetGroup.bottom = Math.max(targetGroup.bottom, rect.bottom);
    } else {
      lineGroups.push({
        top: rect.top,
        bottom: rect.bottom,
        items: [rect],
      });
    }
  }

  lineGroups.sort((a, b) => a.top - b.top);

  // 2. 合并同一视觉行内所有连续片段（跨标点、空格与嵌套行内标签），仅在超大栏间距时拆分
  const mergedLines = [];
  for (const group of lineGroups) {
    if (mergedLines.length >= MAX_LINE_COUNT) break;
    const sorted = group.items.sort((a, b) => a.left - b.left);
    let current = {
      left: sorted[0].left,
      right: sorted[0].right,
      top: sorted[0].top,
      bottom: sorted[0].bottom,
    };
    for (let i = 1; i < sorted.length; i += 1) {
      const next = sorted[i];
      if (next.left - current.right <= SAME_LINE_MAX_GAP) {
        current.left = Math.min(current.left, next.left);
        current.right = Math.max(current.right, next.right);
        current.top = Math.min(current.top, next.top);
        current.bottom = Math.max(current.bottom, next.bottom);
      } else {
        mergedLines.push({
          ...current,
          width: current.right - current.left,
          height: current.bottom - current.top,
        });
        current = {
          left: next.left,
          right: next.right,
          top: next.top,
          bottom: next.bottom,
        };
      }
    }
    mergedLines.push({
      ...current,
      width: current.right - current.left,
      height: current.bottom - current.top,
    });
  }

  return mergedLines;
}

function linesFormContiguousBlock(prev, next) {
  const verticalGap = next.top - prev.bottom;
  const maxGap = Math.max(
    WRAP_LINE_MAX_GAP,
    Math.min(prev.height, next.height) * 0.65
  );
  if (
    verticalGap > maxGap ||
    verticalGap < -Math.min(prev.height, next.height)
  ) {
    return false;
  }
  // 至少保留 12px 水平重叠，保证多行合并轮廓为连续无自交的整片形状
  const horizOverlap =
    Math.min(prev.right, next.right) - Math.max(prev.left, next.left);
  return horizOverlap >= 12;
}

/**
 * 根据一组无缝衔接的视觉行生成顺时针正交外轮廓顶点（并平滑吸附微小折行抖动）。
 */
function buildUnifiedPolygonPoints(lines) {
  // 对齐相邻行 4px 以内的微小换行边缘抖动，让多行左右边界更整洁顺滑
  const aligned = lines.map((l) => ({ ...l }));
  for (let i = 1; i < aligned.length; i += 1) {
    if (Math.abs(aligned[i].left - aligned[i - 1].left) <= EDGE_SNAP_PX) {
      const snappedLeft = Math.min(aligned[i].left, aligned[i - 1].left);
      aligned[i].left = snappedLeft;
      aligned[i - 1].left = snappedLeft;
    }
    if (Math.abs(aligned[i].right - aligned[i - 1].right) <= EDGE_SNAP_PX) {
      const snappedRight = Math.max(aligned[i].right, aligned[i - 1].right);
      aligned[i].right = snappedRight;
      aligned[i - 1].right = snappedRight;
    }
  }

  const raw = [];
  // 右边界：自上而下
  raw.push({ x: aligned[0].left, y: aligned[0].top });
  raw.push({ x: aligned[0].right, y: aligned[0].top });
  raw.push({ x: aligned[0].right, y: aligned[0].bottom });
  for (let i = 1; i < aligned.length; i += 1) {
    if (Math.abs(aligned[i].right - aligned[i - 1].right) > 0.5) {
      raw.push({ x: aligned[i].right, y: aligned[i].top });
    }
    raw.push({ x: aligned[i].right, y: aligned[i].bottom });
  }
  // 左边界：自下而上
  const last = aligned[aligned.length - 1];
  raw.push({ x: last.left, y: last.bottom });
  raw.push({ x: last.left, y: last.top });
  for (let i = aligned.length - 2; i >= 0; i -= 1) {
    if (Math.abs(aligned[i].left - aligned[i + 1].left) > 0.5) {
      raw.push({ x: aligned[i].left, y: aligned[i].bottom });
    }
    raw.push({ x: aligned[i].left, y: aligned[i].top });
  }

  // 去除相邻重合点与共线冗余顶点，确保所有拐角均由有效垂直/水平边组成
  const deduped = [];
  for (const pt of raw) {
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 0.5) {
      deduped.push(pt);
    }
  }
  if (
    deduped.length > 1 &&
    Math.hypot(
      deduped[0].x - deduped[deduped.length - 1].x,
      deduped[0].y - deduped[deduped.length - 1].y
    ) <= 0.5
  ) {
    deduped.pop();
  }

  const cleaned = [];
  for (let i = 0; i < deduped.length; i += 1) {
    const prev = deduped[(i - 1 + deduped.length) % deduped.length];
    const curr = deduped[i];
    const next = deduped[(i + 1) % deduped.length];
    const sameX =
      Math.abs(prev.x - curr.x) <= 0.5 && Math.abs(curr.x - next.x) <= 0.5;
    const sameY =
      Math.abs(prev.y - curr.y) <= 0.5 && Math.abs(curr.y - next.y) <= 0.5;
    if (!sameX && !sameY) {
      cleaned.push(curr);
    }
  }
  return cleaned;
}

function fmt(n) {
  return Number(n.toFixed(2));
}

/**
 * 把正交闭合多边形转为所有外角与内凹折角均平滑倒圆的 SVG Path 字符串。
 */
export function buildRoundedPolygonPath(
  points,
  radius = DEFAULT_CORNER_RADIUS
) {
  if (!points || points.length < 3) return "";
  const count = points.length;
  const segments = [];

  for (let i = 0; i < count; i += 1) {
    const prev = points[(i - 1 + count) % count];
    const curr = points[i];
    const next = points[(i + 1) % count];

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const len1 = Math.hypot(dx1, dy1);
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const len2 = Math.hypot(dx2, dy2);
    if (!len1 || !len2) continue;

    const r = Math.min(radius, len1 / 2, len2 / 2);
    const startX = curr.x - (dx1 / len1) * r;
    const startY = curr.y - (dy1 / len1) * r;
    const endX = curr.x + (dx2 / len2) * r;
    const endY = curr.y + (dy2 / len2) * r;

    if (segments.length === 0) {
      segments.push(`M ${fmt(startX)} ${fmt(startY)}`);
    } else {
      segments.push(`L ${fmt(startX)} ${fmt(startY)}`);
    }
    segments.push(`Q ${fmt(curr.x)} ${fmt(curr.y)} ${fmt(endX)} ${fmt(endY)}`);
  }

  segments.push("Z");
  return segments.join(" ");
}

/**
 * 将原始选区 ClientRects 合并为连续的一体化玻璃高亮区域（支持单行、多行自然衔接及多段落）。
 * 每个区域输出外接视口坐标与相对该区域左上角的圆角 SVG Path。
 */
export function buildSelectionRegions(
  rawRects = [],
  {
    padX = DEFAULT_PAD_X,
    padY = DEFAULT_PAD_Y,
    radius = DEFAULT_CORNER_RADIUS,
  } = {}
) {
  const mergedLines = mergeSelectionRectsIntoLines(rawRects);
  if (!mergedLines.length) return [];

  // 1. 按连续换行分组为视觉块（同一段落的多行合并为同一个连续块）
  const blocks = [];
  for (const line of mergedLines) {
    const lastBlock = blocks[blocks.length - 1];
    if (
      lastBlock &&
      linesFormContiguousBlock(lastBlock[lastBlock.length - 1], line)
    ) {
      lastBlock.push(line);
    } else {
      blocks.push([line]);
    }
  }

  // 2. 为每个连续块扩展柔和边距、无缝衔接行间竖直边界，并生成统一圆角外轮廓 Path
  return blocks
    .map((block) => {
      const padded = block.map((line) => ({
        left: line.left - padX,
        right: line.right + padX,
        top: line.top - padY,
        bottom: line.bottom + padY,
      }));

      // 行间无缝衔接：相邻两行统一拼合到中线，彻底消除行间缝隙与双重半透明叠色
      for (let i = 0; i < padded.length - 1; i += 1) {
        const midY = (padded[i].bottom + padded[i + 1].top) / 2;
        padded[i].bottom = midY;
        padded[i + 1].top = midY;
      }

      const left = Math.min(...padded.map((l) => l.left));
      const top = Math.min(...padded.map((l) => l.top));
      const right = Math.max(...padded.map((l) => l.right));
      const bottom = Math.max(...padded.map((l) => l.bottom));
      const width = right - left;
      const height = bottom - top;
      if (width <= 0 || height <= 0) return null;

      const relativeLines = padded.map((l) => ({
        left: l.left - left,
        right: l.right - left,
        top: l.top - top,
        bottom: l.bottom - top,
      }));
      const points = buildUnifiedPolygonPoints(relativeLines);
      const path = buildRoundedPolygonPath(points, radius);
      if (!path) return null;

      return {
        left,
        top,
        width,
        height,
        path,
        lineCount: padded.length,
      };
    })
    .filter(Boolean);
}
