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

  test("renders non-interactive shimmer overlays adapted to dark backdrops", () => {
    const darkNode = document.createElement("div");
    darkNode.style.backgroundColor = "rgb(18, 19, 22)";
    document.body.appendChild(darkNode);
    document.elementsFromPoint = () => [darkNode];

    const view = renderHighlight([
      { left: 20, top: 40, width: 180, height: 22 },
      { left: 20, top: 64, width: 96, height: 22 },
    ]);

    const root = view.container.querySelector(".KT-selection-highlight");
    const rects = view.container.querySelectorAll(
      ".KT-selection-highlight__rect"
    );

    expect(root).not.toBeNull();
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.getAttribute("data-surface")).toBe("dark");
    expect(rects).toHaveLength(2);
    expect(rects[0].style.left).toBe("18.5px");
    expect(rects[0].style.top).toBe("39.5px");
    expect(rects[0].style.width).toBe("183px");
    expect(rects[0].style.height).toBe("23px");

    view.cleanup();
  });
});
