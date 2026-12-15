/* eslint-disable testing-library/no-container, testing-library/no-unnecessary-act */
import { act } from "react";
import { createRoot } from "react-dom/client";
import SelectionHighlight from "./SelectionHighlight";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function renderHighlight(rects = []) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(<SelectionHighlight rects={rects} />);
  });

  return {
    container,
    cleanup() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe("SelectionHighlight", () => {
  const originalElementsFromPoint = document.elementsFromPoint;

  afterEach(() => {
    document.elementsFromPoint = originalElementsFromPoint;
    document.body.innerHTML = "";
  });

  test("renders nothing when there are no selection rects", () => {
    const view = renderHighlight([]);
    expect(view.container.querySelector(".KT-selection-highlight")).toBeNull();
    view.cleanup();
  });

  test("merges multi-line and fragmented rects into one unified glass region", () => {
    const darkNode = document.createElement("div");
    darkNode.style.backgroundColor = "rgb(18, 19, 22)";
    document.body.appendChild(darkNode);
    document.elementsFromPoint = () => [darkNode];

    const view = renderHighlight([
      { left: 80, top: 40, width: 60, height: 20 },
      { left: 140, top: 40, width: 12, height: 20 },
      { left: 152, top: 40, width: 88, height: 20 },
      { left: 20, top: 66, width: 220, height: 20 },
      { left: 20, top: 92, width: 120, height: 20 },
    ]);

    const root = view.container.querySelector(".KT-selection-highlight");
    const regions = view.container.querySelectorAll(
      ".KT-selection-highlight__region"
    );
    const glass = view.container.querySelector(
      ".KT-selection-highlight__glass"
    );
    const edge = view.container.querySelector(".KT-selection-highlight__edge");

    expect(root).not.toBeNull();
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.getAttribute("data-surface")).toBe("dark");
    expect(regions).toHaveLength(1);
    expect(glass).not.toBeNull();
    expect(edge.getAttribute("d")).toMatch(/^M .+ Q .+ Z$/);
    expect(document.querySelector("style[data-kt-selection-mask]")).not.toBeNull();

    view.cleanup();
    expect(document.querySelector("style[data-kt-selection-mask]")).toBeNull();
  });
});
