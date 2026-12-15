const DARK_LUMINANCE_THRESHOLD = 0.45;
const MAX_ANCESTOR_DEPTH = 12;

/**
 * 解析 CSS rgb()/rgba() 颜色字符串；无法解析时返回 null。
 *
 * @param {string} colorStr
 * @returns {{ r: number, g: number, b: number, a: number } | null}
 */
export function parseCssRgba(colorStr) {
  if (typeof colorStr !== "string") return null;
  const trimmed = colorStr.trim().toLowerCase();
  if (!trimmed || trimmed === "transparent") {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const match = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/
  );
  if (!match) return null;

  const r = Math.max(0, Math.min(255, Number(match[1])));
  const g = Math.max(0, Math.min(255, Number(match[2])));
  const b = Math.max(0, Math.min(255, Number(match[3])));
  let a = 1;
  if (match[4] !== undefined) {
    a = match[4].endsWith("%")
      ? Number.parseFloat(match[4]) / 100
      : Number(match[4]);
    a = Number.isFinite(a) ? Math.max(0, Math.min(1, a)) : 1;
  }
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return null;
  }
  return { r, g, b, a };
}

/**
 * 按 Alpha Over 规则把前景色叠合在背景色上，用于多层半透明容器的真实亮度估算。
 */
function compositeOver(fg, bg) {
  const alpha = fg.a + bg.a * (1 - fg.a);
  if (alpha <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  return {
    r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / alpha,
    g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / alpha,
    b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / alpha,
    a: alpha,
  };
}

/**
 * 计算线性感知亮度（0 为纯黑，1 为纯白）。
 */
export function getColorLuminance({ r, g, b }) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function getFallbackSurface(doc) {
  try {
    const rootStyle = doc?.documentElement
      ? window.getComputedStyle(doc.documentElement)
      : null;
    const colorScheme = rootStyle?.colorScheme || "";
    if (colorScheme.includes("dark") && !colorScheme.includes("light")) {
      return "dark";
    }
    // 若页面明确声明支持双色 scheme，则跟随系统深浅色偏好；未声明的普通网页默认白底。
    if (
      colorScheme.includes("dark") &&
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
    ) {
      return "dark";
    }
  } catch {
    // 忽略跨域或受限文档的样式读取异常
  }
  return "light";
}

function sampleElementChainSurface(startEl, doc) {
  let acc = { r: 0, g: 0, b: 0, a: 0 };
  const visited = new Set();
  let node = startEl;
  let depth = 0;

  while (node && depth < MAX_ANCESTOR_DEPTH) {
    visited.add(node);
    if (node.nodeType === 1) {
      try {
        const bg = parseCssRgba(window.getComputedStyle(node).backgroundColor);
        if (bg && bg.a > 0) {
          acc = compositeOver(acc, bg);
          if (acc.a >= 0.92) break;
        }
      } catch {
        break;
      }
    }
    node = node.parentElement;
    depth += 1;
  }

  // 兜底检查 body 与 documentElement，避免元素链过深截断且不重复叠合已访问节点。
  for (const fallbackNode of [doc?.body, doc?.documentElement]) {
    if (acc.a >= 0.92) break;
    if (!fallbackNode || visited.has(fallbackNode)) continue;
    try {
      const bg = parseCssRgba(
        window.getComputedStyle(fallbackNode).backgroundColor
      );
      if (bg && bg.a > 0) {
        acc = compositeOver(acc, bg);
      }
    } catch {
      // 忽略异常
    }
  }

  if (acc.a < 0.15) {
    return getFallbackSurface(doc);
  }

  const base =
    getFallbackSurface(doc) === "dark"
      ? { r: 18, g: 19, b: 22, a: 1 }
      : { r: 255, g: 255, b: 255, a: 1 };
  const resolved = acc.a < 0.99 ? compositeOver(acc, base) : acc;
  return getColorLuminance(resolved) < DARK_LUMINANCE_THRESHOLD
    ? "dark"
    : "light";
}

/**
 * 探测划词按钮所在网页区域的背景明暗，仅在挂载或位置变化时按需调用一次，避免高频开销。
 *
 * @param {Object} params
 * @param {number} params.x - 按钮视口水平采样点
 * @param {number} params.y - 按钮视口垂直采样点
 * @param {HTMLElement|null} [params.buttonEl] - 按钮 DOM 节点（用于跳过自身与预览台探测）
 * @param {boolean} [params.preview] - 是否位于设置页预览模式
 * @returns {"dark" | "light"}
 */
export function detectBackdropSurface({ x, y, buttonEl, preview = false }) {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return "light";
  }

  if (preview && buttonEl) {
    const stage = buttonEl.closest?.(".kt-fab-preview-stage");
    if (stage?.dataset?.theme === "dark") return "dark";
    if (stage?.dataset?.theme === "light") return "light";
  }

  const ownHost = buttonEl?.getRootNode?.()?.host || null;
  let target = null;

  if (
    typeof document.elementsFromPoint === "function" &&
    Number.isFinite(x) &&
    Number.isFinite(y)
  ) {
    try {
      const hits = document.elementsFromPoint(x, y) || [];
      target =
        hits.find(
          (el) =>
            el !== buttonEl &&
            el !== ownHost &&
            !buttonEl?.contains?.(el) &&
            !el?.classList?.contains?.("KT-tranbtn")
        ) || null;
    } catch {
      target = null;
    }
  }

  return sampleElementChainSurface(target || document.body, document);
}
