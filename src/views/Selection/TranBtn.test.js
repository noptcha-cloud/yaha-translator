/* eslint-disable testing-library/no-container, testing-library/no-unnecessary-act */
import { act } from "react";
import { createRoot } from "react-dom/client";
import TranBtn from "./TranBtn";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function renderTranBtn(overrides = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const props = {
    position: { x: 20, y: 30 },
    btnEvent: "onMouseUp",
    onTrigger: jest.fn(),
    label: "Translate highlighted text",
    ...overrides,
  };

  act(() => {
    root.render(<TranBtn {...props} />);
  });

  const button = container.querySelector(".KT-tranbtn");

  return {
    button,
    container,
    onTrigger: props.onTrigger,
    cleanup() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

test("keeps the selection FAB inside its themed render root", () => {
  const view = renderTranBtn();
  const { button, container } = view;

  expect(button).not.toBeNull();
  expect(button.tagName).toBe("BUTTON");
  expect(button.type).toBe("button");
  expect(button.getAttribute("aria-label")).toBe("Translate highlighted text");
  expect(button.tabIndex).toBe(0);
  expect(button.parentElement).toBe(container);
  expect(button.style.position).toBe("fixed");
  expect(button.style.left).toBe("20px");
  expect(button.style.top).toBe("30px");
  const surface = button.querySelector(".KT-tranbtn-surface");
  const icon = button.querySelector("svg.KT-tranbtn-icon");
  const label = button.querySelector(".KT-tranbtn-label");
  expect(surface).not.toBeNull();
  expect(icon).not.toBeNull();
  expect(icon.getAttribute("aria-hidden")).toBe("true");
  expect(icon.style.width).toBe("32px");
  expect(icon.style.height).toBe("32px");
  expect(label).not.toBeNull();
  expect(label.textContent).toBe("Translate highlighted text");
  expect(button.getAttribute("data-surface")).toBe("light");
  expect(button.getAttribute("data-expand-dir")).toBe("right");
  expect(button.style.getPropertyValue("--kt-tranbtn-size")).toBe("32px");

  const mouseDown = new MouseEvent("mousedown", {
    bubbles: true,
    cancelable: true,
  });
  act(() => {
    button.dispatchEvent(mouseDown);
  });
  expect(mouseDown.defaultPrevented).toBe(true);

  view.cleanup();
});

test.each([
  ["onMouseUp", "mouseup"],
  ["onMouseOver", "mouseover"],
  ["onTouchEnd", "touchend"],
])(
  "preserves %s activation without repeating it for the pointer click",
  (btnEvent, eventName) => {
    const view = renderTranBtn({ btnEvent });

    act(() => {
      view.button.dispatchEvent(
        eventName === "touchend"
          ? new Event(eventName, { bubbles: true, cancelable: true })
          : new MouseEvent(eventName, {
              bubbles: true,
              cancelable: true,
              detail: 1,
            })
      );
      view.button.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          detail: 1,
        })
      );
    });

    expect(view.onTrigger).toHaveBeenCalledTimes(1);
    view.cleanup();
  }
);

test("activates once for a keyboard-generated click", () => {
  const view = renderTranBtn();

  act(() => {
    view.button.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        detail: 0,
      })
    );
  });

  expect(view.onTrigger).toHaveBeenCalledTimes(1);
  view.cleanup();
});

describe("hover trigger delay", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("fires a hover trigger only after the pointer rests for the delay", () => {
    const view = renderTranBtn({ btnEvent: "onMouseOver", hoverDelay: 300 });

    act(() => {
      view.button.dispatchEvent(
        new MouseEvent("mouseover", { bubbles: true, detail: 1 })
      );
    });
    expect(view.onTrigger).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(view.onTrigger).toHaveBeenCalledTimes(1);
    view.cleanup();
  });

  test("cancels a pending hover trigger when the pointer leaves early", () => {
    const view = renderTranBtn({ btnEvent: "onMouseOver", hoverDelay: 300 });

    act(() => {
      view.button.dispatchEvent(
        new MouseEvent("mouseover", { bubbles: true, detail: 1 })
      );
      view.button.dispatchEvent(
        new MouseEvent("mouseout", { bubbles: true, detail: 1 })
      );
    });
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(view.onTrigger).not.toHaveBeenCalled();
    view.cleanup();
  });

  test("keeps the wait when the pointer moves onto the button's own icon", () => {
    const view = renderTranBtn({ btnEvent: "onMouseOver", hoverDelay: 300 });
    const icon = view.button.querySelector("svg.KT-tranbtn-icon");

    act(() => {
      view.button.dispatchEvent(
        new MouseEvent("mouseover", { bubbles: true, detail: 1 })
      );
      // mouseout fires when moving onto a child; the child's mouseover then
      // bubbles back to the button. That is not a leave, so the pending
      // trigger must survive and still fire after the delay.
      view.button.dispatchEvent(
        new MouseEvent("mouseout", {
          bubbles: true,
          detail: 1,
          relatedTarget: icon,
        })
      );
    });
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(view.onTrigger).toHaveBeenCalledTimes(1);
    view.cleanup();
  });

  test("does not fire a pending hover trigger after unmount", () => {
    const view = renderTranBtn({ btnEvent: "onMouseOver", hoverDelay: 300 });

    act(() => {
      view.button.dispatchEvent(
        new MouseEvent("mouseover", { bubbles: true, detail: 1 })
      );
    });
    view.cleanup();
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(view.onTrigger).not.toHaveBeenCalled();
  });

  test("keeps the click trigger untouched by a positive delay", () => {
    const view = renderTranBtn({ btnEvent: "onClick", hoverDelay: 300 });

    act(() => {
      view.button.dispatchEvent(
        new MouseEvent("click", { bubbles: true, detail: 1 })
      );
    });
    expect(view.onTrigger).toHaveBeenCalledTimes(1);
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(view.onTrigger).toHaveBeenCalledTimes(1);
    view.cleanup();
  });
});

test("fires immediately on hover when the delay is 0", () => {
  const view = renderTranBtn({ btnEvent: "onMouseOver", hoverDelay: 0 });

  act(() => {
    view.button.dispatchEvent(
      new MouseEvent("mouseover", { bubbles: true, detail: 1 })
    );
  });
  expect(view.onTrigger).toHaveBeenCalledTimes(1);
  view.cleanup();
});

test("scales the logo and applies independent appearance preferences", () => {
  const view = renderTranBtn({ btnSize: 64, btnOpacity: 0.25 });
  expect(view.button.style.getPropertyValue("--kt-tranbtn-size")).toBe("64px");
  expect(view.button.style.getPropertyValue("--kt-tranbtn-opacity")).toBe(
    "0.25"
  );
  expect(view.button.querySelector("svg.KT-tranbtn-icon").style.width).toBe(
    "64px"
  );
  expect(view.button.querySelector("svg.KT-tranbtn-icon").style.height).toBe(
    "64px"
  );
  view.cleanup();
});

test("expands leftward near the right viewport edge and adapts to dark backdrops", () => {
  const originalWidth = window.innerWidth;
  const originalElementsFromPoint = document.elementsFromPoint;
  const darkHost = document.createElement("div");
  darkHost.style.backgroundColor = "rgb(18, 19, 22)";
  document.body.appendChild(darkHost);

  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: 320,
  });
  document.elementsFromPoint = () => [darkHost];

  const view = renderTranBtn({ position: { x: 260, y: 120 } });
  try {
    expect(view.button.getAttribute("data-expand-dir")).toBe("left");
    expect(view.button.getAttribute("data-surface")).toBe("dark");
  } finally {
    view.cleanup();
    darkHost.remove();
    document.elementsFromPoint = originalElementsFromPoint;
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: originalWidth,
    });
  }
});

test("omits expandable label and preserves custom classes in preview mode", () => {
  const view = renderTranBtn({
    preview: true,
    className: "custom-preview",
    onCopy: jest.fn(),
    onSpeak: jest.fn(),
  });
  expect(view.button.tagName).toBe("BUTTON");
  expect(view.button.getAttribute("data-preview")).toBe("true");
  expect(view.button.classList.contains("custom-preview")).toBe(true);
  expect(view.button.querySelector(".KT-tranbtn-label")).toBeNull();
  expect(view.button.querySelector(".KT-tranbtn-action")).toBeNull();
  view.cleanup();
});

test("renders a non-nested quick-action toolbar for copy and speak without firing translate", async () => {
  jest.useFakeTimers();
  const onCopy = jest.fn(() => Promise.resolve(true));
  const onSpeak = jest.fn();
  const view = renderTranBtn({
    onCopy,
    onSpeak,
    speaking: false,
    copyLabel: "复制",
    copiedLabel: "已复制",
    speakLabel: "朗读",
    stopSpeakLabel: "停止朗读",
  });

  try {
    expect(view.button.tagName).toBe("DIV");
    expect(view.button.getAttribute("role")).toBe("toolbar");
    expect(view.button.querySelector("button button")).toBeNull();

    const translateBtn = view.button.querySelector('[data-action="translate"]');
    const speakBtn = view.button.querySelector('[data-action="speak"]');
    const copyBtn = view.button.querySelector('[data-action="copy"]');
    expect(translateBtn).not.toBeNull();
    expect(speakBtn).not.toBeNull();
    expect(copyBtn).not.toBeNull();

    // 点击朗读和复制不得误触发主翻译回调。
    act(() => {
      speakBtn.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      speakBtn.click();
    });
    expect(onSpeak).toHaveBeenCalledTimes(1);
    expect(view.onTrigger).not.toHaveBeenCalled();

    await act(async () => {
      copyBtn.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      copyBtn.click();
      await Promise.resolve();
    });
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(view.onTrigger).not.toHaveBeenCalled();
    expect(copyBtn.getAttribute("data-copied")).toBe("true");
    expect(copyBtn.getAttribute("aria-label")).toBe("已复制");
    expect(view.button.getAttribute("data-active-feedback")).toBe("true");

    act(() => {
      jest.advanceTimersByTime(1100);
    });
    expect(copyBtn.getAttribute("data-copied")).toBeNull();
    expect(copyBtn.getAttribute("aria-label")).toBe("复制");

    act(() => {
      translateBtn.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    });
    expect(view.onTrigger).toHaveBeenCalledTimes(1);
  } finally {
    view.cleanup();
    jest.useRealTimers();
  }
});

test("uses a wider right-edge guard when quick actions are enabled without flipping into smaller left space", () => {
  const originalWidth = window.innerWidth;
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: 320,
  });

  const rightEdgeView = renderTranBtn({
    position: { x: 160, y: 80 },
    onCopy: jest.fn(),
  });
  const leftEdgeView = renderTranBtn({
    position: { x: 60, y: 80 },
    onCopy: jest.fn(),
  });
  try {
    expect(rightEdgeView.button.getAttribute("data-expand-dir")).toBe("left");
    expect(leftEdgeView.button.getAttribute("data-expand-dir")).toBe("right");
  } finally {
    rightEdgeView.cleanup();
    leftEdgeView.cleanup();
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: originalWidth,
    });
  }
});

test("clears copied feedback immediately when selection changes", async () => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const onCopy = jest.fn(() => Promise.resolve(true));

  try {
    act(() => {
      root.render(
        <TranBtn
          position={{ x: 20, y: 30 }}
          btnEvent="onMouseUp"
          onTrigger={jest.fn()}
          selectionKey="first"
          onCopy={onCopy}
        />
      );
    });
    const copyBtn = container.querySelector('[data-action="copy"]');
    await act(async () => {
      copyBtn.click();
      await Promise.resolve();
    });
    expect(copyBtn.getAttribute("data-copied")).toBe("true");

    act(() => {
      root.render(
        <TranBtn
          position={{ x: 80, y: 90 }}
          btnEvent="onMouseUp"
          onTrigger={jest.fn()}
          selectionKey="second"
          onCopy={onCopy}
        />
      );
    });
    expect(
      container.querySelector('[data-action="copy"]').getAttribute("data-copied")
    ).toBeNull();
  } finally {
    act(() => root.unmount());
    container.remove();
  }
});
