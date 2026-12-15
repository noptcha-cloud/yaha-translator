import {
  buildSelectionRegions,
  mergeSelectionRectsIntoLines,
} from "./selectionGeometry";

describe("selectionGeometry", () => {
  test("merges fragmented inline nodes and punctuation on the same line into one continuous band", () => {
    // 模拟跨中文、标点、嵌套 <code>、<strong> 的碎片化 ClientRects
    const fragments = [
      { left: 20, top: 40, width: 60, height: 20 },
      { left: 80, top: 40, width: 12, height: 20 }, // 逗号
      { left: 94, top: 39, width: 58, height: 22 }, // <code>booking</code>
      { left: 154, top: 40, width: 10, height: 20 }, // 括号
      { left: 164, top: 40, width: 70, height: 20 }, // <strong>加粗</strong>
    ];

    const lines = mergeSelectionRectsIntoLines(fragments);
    expect(lines).toHaveLength(1);
    expect(lines[0].left).toBe(20);
    expect(lines[0].right).toBe(234);
  });

  test("strips enclosing multi-line wrapper rects while keeping child lines", () => {
    const fragments = [
      { left: 20, top: 40, width: 300, height: 76 }, // 多行外层包裹盒
      { left: 120, top: 40, width: 200, height: 20 },
      { left: 20, top: 68, width: 300, height: 20 },
      { left: 20, top: 96, width: 140, height: 20 },
    ];

    const lines = mergeSelectionRectsIntoLines(fragments);
    expect(lines).toHaveLength(3);
    expect(lines[0].left).toBe(120);
    expect(lines[2].right).toBe(160);
  });

  test("builds one unified smooth rounded region across multi-line wrapped selections", () => {
    const fragments = [
      { left: 100, top: 40, width: 220, height: 20 }, // 首行中段起
      { left: 20, top: 66, width: 300, height: 20 }, // 整行
      { left: 20, top: 92, width: 150, height: 20 }, // 末行中段止
    ];

    const regions = buildSelectionRegions(fragments);
    expect(regions).toHaveLength(1);
    expect(regions[0].lineCount).toBe(3);
    expect(regions[0].path).toMatch(/^M /);
    expect(regions[0].path).toContain(" Q ");
    expect(regions[0].path).toMatch(/ Z$/);
  });

  test("splits widely separated paragraphs into distinct smooth regions", () => {
    const fragments = [
      { left: 20, top: 40, width: 200, height: 20 },
      { left: 20, top: 140, width: 180, height: 20 },
    ];

    const regions = buildSelectionRegions(fragments);
    expect(regions).toHaveLength(2);
  });
});
