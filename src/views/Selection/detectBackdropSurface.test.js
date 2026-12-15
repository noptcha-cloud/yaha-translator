import {
  detectBackdropSurface,
  getColorLuminance,
  parseCssRgba,
} from "./detectBackdropSurface";

describe("detectBackdropSurface", () => {
  const originalElementsFromPoint = document.elementsFromPoint;

  afterEach(() => {
    document.body.innerHTML = "";
    document.body.style.backgroundColor = "";
    document.documentElement.style.backgroundColor = "";
    document.elementsFromPoint = originalElementsFromPoint;
  });

  test("parses rgb, rgba, and transparent CSS values", () => {
    expect(parseCssRgba("rgb(18, 19, 22)")).toEqual({
      r: 18,
      g: 19,
      b: 22,
      a: 1,
    });
    expect(parseCssRgba("rgba(255, 255, 255, 0.5)")).toEqual({
      r: 255,
      g: 255,
      b: 255,
      a: 0.5,
    });
    expect(parseCssRgba("transparent")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    expect(getColorLuminance({ r: 18, g: 19, b: 22 })).toBeLessThan(0.2);
    expect(getColorLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 5);
  });

  test("detects dark and light webpage backgrounds beneath the trigger", () => {
    const darkCard = document.createElement("div");
    darkCard.style.backgroundColor = "rgb(18, 19, 22)";
    document.body.appendChild(darkCard);

    const lightCard = document.createElement("div");
    lightCard.style.backgroundColor = "rgb(255, 255, 255)";
    document.body.appendChild(lightCard);

    document.elementsFromPoint = () => [darkCard];
    expect(detectBackdropSurface({ x: 40, y: 40 })).toBe("dark");

    document.elementsFromPoint = () => [lightCard];
    expect(detectBackdropSurface({ x: 40, y: 40 })).toBe("light");
  });

  test("composites translucent child containers over an ancestor background", () => {
    const darkPage = document.createElement("div");
    darkPage.style.backgroundColor = "rgb(16, 18, 22)";
    const overlay = document.createElement("div");
    overlay.style.backgroundColor = "rgba(255, 255, 255, 0.12)";
    darkPage.appendChild(overlay);
    document.body.appendChild(darkPage);

    document.elementsFromPoint = () => [overlay, darkPage];
    expect(detectBackdropSurface({ x: 50, y: 50 })).toBe("dark");
  });

  test("reads preview stage theme directly in settings preview mode", () => {
    const stage = document.createElement("div");
    stage.className = "kt-fab-preview-stage";
    stage.dataset.theme = "dark";
    const button = document.createElement("button");
    stage.appendChild(button);
    document.body.appendChild(stage);

    expect(
      detectBackdropSurface({ x: 0, y: 0, buttonEl: button, preview: true })
    ).toBe("dark");

    stage.dataset.theme = "light";
    expect(
      detectBackdropSurface({ x: 0, y: 0, buttonEl: button, preview: true })
    ).toBe("light");
  });
});
