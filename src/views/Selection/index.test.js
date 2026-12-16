/* eslint-disable testing-library/no-container, testing-library/no-unnecessary-act */
import { act } from "react";
import { createRoot } from "react-dom/client";
import useSelectionController from "../../hooks/useSelectionController";
import { canSpeak, speak, stopSpeech } from "../../libs/speech";
import Selection from "./index";

jest.mock("../../hooks/useSelectionController", () => jest.fn());
jest.mock("../../hooks/useTranBoxState", () => () => ({}));
jest.mock("../../hooks/useTranboxShortcuts", () => () => {});
jest.mock(
  "../../hooks/M3Theme",
  () =>
    ({ children }) =>
      children
);
jest.mock("../../hooks/Setting", () => ({
  SettingProvider: ({ children }) => children,
}));
jest.mock("./TranBox", () => () => null);
jest.mock("../../libs/speech", () => ({
  canSpeak: jest.fn(() => true),
  speak: jest.fn(() => true),
  stopSpeech: jest.fn(),
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  jest.clearAllMocks();
});

test.each([
  ["onMouseOver", "mouseover", 300],
  ["onMouseUp", "mouseup", 0],
])("renders the selection button for %s", (btnEvent, eventType, delay) => {
  jest.useFakeTimers();
  const handleOpenTranbox = jest.fn();
  useSelectionController.mockReturnValue({
    showBtn: true,
    position: { x: 20, y: 30 },
    btnEvent,
    triggerHoverDelay: 300,
    handleOpenTranbox,
  });

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  try {
    act(() => root.render(<Selection />));
    const button = container.querySelector(".KT-tranbtn");
    expect(button).not.toBeNull();

    act(() => {
      button.dispatchEvent(new MouseEvent(eventType, { bubbles: true }));
    });
    if (delay) {
      act(() => jest.advanceTimersByTime(delay - 1));
      expect(handleOpenTranbox).not.toHaveBeenCalled();
      act(() => jest.advanceTimersByTime(1));
    }
    expect(handleOpenTranbox).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  }
});

test("wires quick copy and speak actions in the floating capsule for selected text", async () => {
  const handleOpenTranbox = jest.fn();
  const writeText = jest.fn(() => Promise.resolve());
  const originalClipboard = navigator.clipboard;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  canSpeak.mockReturnValue(true);
  useSelectionController.mockReturnValue({
    showBtn: true,
    selectedText: "苹果原生液态玻璃",
    position: { x: 20, y: 30 },
    btnEvent: "onMouseUp",
    triggerHoverDelay: 0,
    handleOpenTranbox,
  });

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  try {
    act(() => root.render(<Selection uiLang="zh" />));
    const copyBtn = container.querySelector('[data-action="copy"]');
    const speakBtn = container.querySelector('[data-action="speak"]');
    const translateBtn = container.querySelector('[data-action="translate"]');

    expect(copyBtn).not.toBeNull();
    expect(speakBtn).not.toBeNull();

    await act(async () => {
      copyBtn.click();
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledWith("苹果原生液态玻璃");

    act(() => {
      speakBtn.click();
    });
    expect(speak).toHaveBeenCalledWith(
      "苹果原生液态玻璃",
      "zh-CN",
      expect.objectContaining({ onEnd: expect.any(Function) })
    );

    // 打开翻译面板时应先停止本实例的快捷朗读，避免声音残留。
    act(() => {
      translateBtn.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    });
    expect(stopSpeech).toHaveBeenCalledTimes(1);
    expect(handleOpenTranbox).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
    container.remove();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: originalClipboard,
    });
  }
});
