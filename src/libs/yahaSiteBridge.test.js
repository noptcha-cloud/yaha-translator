jest.mock("./browser", () => {
  const listeners = [];
  return {
    browser: {
      storage: {
        onChanged: {
          addListener: jest.fn((fn) => listeners.push(fn)),
        },
      },
      __listeners: listeners,
    },
  };
});

jest.mock("./msg", () => ({
  sendBgMsg: jest.fn(),
}));

const { browser } = require("./browser");
const { sendBgMsg } = require("./msg");
const { runYahaSiteBridge } = require("./yahaSiteBridge");
const { STOKEY_YAHA } = require("../config/yaha");

const setOrigin = (origin) => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { origin },
  });
};

describe("runYahaSiteBridge", () => {
  const originalLocation = window.location;

  beforeEach(() => {
    jest.clearAllMocks();
    browser.__listeners.length = 0;
    browser.storage.onChanged.addListener.mockImplementation((fn) =>
      browser.__listeners.push(fn)
    );
    delete document.documentElement.dataset.yahaTranslator;
    delete document.documentElement.dataset.yahaTranslatorAccount;
    setOrigin("https://yaha.ai");
  });

  afterAll(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  test("publishes account status and reacts to storage changes", async () => {
    sendBgMsg.mockResolvedValue({ connected: true, email: "user@example.com" });

    runYahaSiteBridge();
    await Promise.resolve();
    await Promise.resolve();

    expect(document.documentElement.dataset.yahaTranslator).toBeDefined();
    expect(document.documentElement.dataset.yahaTranslatorAccount).toBe(
      "user@example.com"
    );

    browser.__listeners.forEach((listener) =>
      listener({ [STOKEY_YAHA]: { newValue: { key: "", email: "" } } }, "local")
    );
    expect(document.documentElement.dataset.yahaTranslatorAccount).toBe("");

    browser.__listeners.forEach((listener) =>
      listener(
        {
          [STOKEY_YAHA]: {
            newValue: { key: "k", email: "new@example.com" },
          },
        },
        "local"
      )
    );
    expect(document.documentElement.dataset.yahaTranslatorAccount).toBe(
      "new@example.com"
    );
  });

  test("does nothing on other origins", () => {
    setOrigin("https://example.com");

    runYahaSiteBridge();

    expect(document.documentElement.dataset.yahaTranslator).toBeUndefined();
    expect(sendBgMsg).not.toHaveBeenCalled();
  });

  test("does not dispatch duplicate status events", async () => {
    sendBgMsg.mockResolvedValue({ connected: true, email: "user@example.com" });
    const listener = jest.fn();
    window.addEventListener("yaha-translator:status", listener);

    runYahaSiteBridge();
    await Promise.resolve();
    await Promise.resolve();
    expect(listener).toHaveBeenCalledTimes(1);

    browser.__listeners.forEach((fn) =>
      fn(
        {
          [STOKEY_YAHA]: {
            newValue: { key: "k", email: "user@example.com" },
          },
        },
        "local"
      )
    );
    expect(listener).toHaveBeenCalledTimes(1);

    window.removeEventListener("yaha-translator:status", listener);
  });
});
