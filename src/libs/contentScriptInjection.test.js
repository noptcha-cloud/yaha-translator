import { browser } from "./browser";
import {
  CONTENT_RUNTIME_KEY,
  PAGE_ACCESS_FILE,
  PAGE_ACCESS_PERMISSION,
  PAGE_ACCESS_RELOAD,
  PAGE_ACCESS_RESTRICTED,
  PAGE_ACCESS_UNKNOWN,
  PAGE_ACCESS_UNSUPPORTED,
  canInjectContentScripts,
  claimContentRuntime,
  classifyAccessError,
  ensureContentRuntime,
  getSitePermissionPattern,
  injectIntoGrantedTabs,
  isRestrictedPageUrl,
  probeContentRuntime,
  requestSitePermission,
} from "./contentScriptInjection";

jest.mock("./browser", () => ({
  browser: {
    runtime: { getManifest: jest.fn() },
    scripting: { executeScript: jest.fn() },
    tabs: { query: jest.fn(), executeScript: jest.fn() },
    permissions: { contains: jest.fn(), request: jest.fn() },
  },
}));

const MANIFEST_V3 = {
  manifest_version: 3,
  content_scripts: [{ js: ["content.js"], matches: ["<all_urls>"] }],
};
const tab = (changes = {}) => ({
  id: 7,
  url: "https://etherscan.io/tx/0xabc",
  status: "complete",
  ...changes,
});
const probe = (changes = {}) => ({
  alive: false,
  staleUi: false,
  webPage: true,
  ...changes,
});
const originalClient = process.env.REACT_APP_CLIENT;

beforeEach(() => {
  jest.clearAllMocks();
  process.env.REACT_APP_CLIENT = "chrome";
  browser.runtime.getManifest.mockReturnValue(MANIFEST_V3);
  browser.permissions.contains.mockResolvedValue(true);
});

afterAll(() => {
  process.env.REACT_APP_CLIENT = originalClient;
});

describe("page classification by URL", () => {
  test.each([
    "chrome://extensions/",
    "edge://settings",
    "about:blank",
    "chrome-extension://abc/options.html",
    "moz-extension://abc/popup.html",
    "view-source:https://example.com/",
    "devtools://devtools/bundled/inspector.html",
    "https://chromewebstore.google.com/detail/abc",
    "https://chrome.google.com/webstore/detail/abc",
    "https://microsoftedge.microsoft.com/addons/detail/abc",
    "https://addons.mozilla.org/firefox/addon/abc/",
  ])("treats %s as a page the browser keeps extensions out of", (url) => {
    expect(isRestrictedPageUrl(url)).toBe(true);
  });

  test.each([
    "https://etherscan.io/tx/0xabc",
    "http://127.0.0.1:8080/page",
    "file:///Users/me/doc.html",
    "https://chrome.google.com/search",
    "https://microsoftedge.microsoft.com/insider",
    undefined,
    "",
    "not a url",
  ])("leaves %s to the injection attempt", (url) => {
    expect(isRestrictedPageUrl(url)).toBe(false);
  });

  test("builds a host-wide permission pattern without the port", () => {
    expect(getSitePermissionPattern("https://etherscan.io/tx/1?a=b")).toBe(
      "https://etherscan.io/*"
    );
    expect(getSitePermissionPattern("http://127.0.0.1:8080/x")).toBe(
      "http://127.0.0.1/*"
    );
    expect(getSitePermissionPattern("file:///tmp/a.html")).toBe("file:///*");
    expect(getSitePermissionPattern("chrome://settings")).toBeNull();
    expect(getSitePermissionPattern(undefined)).toBeNull();
  });
});

describe("content runtime marker", () => {
  test("lets only the first copy in an isolated world start", () => {
    const scope = {};
    expect(claimContentRuntime(scope)).toBe(true);
    expect(claimContentRuntime(scope)).toBe(false);
    expect(scope[CONTENT_RUNTIME_KEY]).toBe(true);
  });

  test("reports a live runtime, leftover UI and non-web documents", () => {
    const selector = "#kiss-translator-fab, #kiss-translator-box";
    delete globalThis[CONTENT_RUNTIME_KEY];
    expect(probeContentRuntime(CONTENT_RUNTIME_KEY, selector)).toEqual(
      expect.objectContaining({ alive: false, staleUi: false })
    );

    const leftover = document.createElement("div");
    leftover.id = "kiss-translator-fab";
    document.body.appendChild(leftover);
    expect(probeContentRuntime(CONTENT_RUNTIME_KEY, selector).staleUi).toBe(
      true
    );

    // The current runtime's own UI is not leftover UI.
    globalThis[CONTENT_RUNTIME_KEY] = true;
    expect(probeContentRuntime(CONTENT_RUNTIME_KEY, selector)).toEqual(
      expect.objectContaining({ alive: true, staleUi: false })
    );
    delete globalThis[CONTENT_RUNTIME_KEY];
    leftover.remove();
  });
});

describe("classifyAccessError", () => {
  test.each([
    ["Cannot access a chrome:// URL", PAGE_ACCESS_RESTRICTED],
    [
      "Cannot access a chrome-extension:// URL of different extension",
      PAGE_ACCESS_RESTRICTED,
    ],
    ["The extensions gallery cannot be scripted.", PAGE_ACCESS_RESTRICTED],
    [
      "This page cannot be scripted due to an ExtensionsSettings policy.",
      PAGE_ACCESS_RESTRICTED,
    ],
    ["Frame with ID 0 is showing error page", PAGE_ACCESS_RELOAD],
    ["No tab with id: 7.", PAGE_ACCESS_UNKNOWN],
  ])("maps %j", async (message, reason) => {
    await expect(
      classifyAccessError(new Error(message), "https://example.com/")
    ).resolves.toBe(reason);
  });

  const denied =
    "Cannot access contents of the page. Extension manifest must request permission to access the respective host.";

  test("asks for the site when the user withheld its host permission", async () => {
    browser.permissions.contains.mockResolvedValue(false);
    await expect(
      classifyAccessError(new Error(denied), "https://etherscan.io/tx/1")
    ).resolves.toBe(PAGE_ACCESS_PERMISSION);
    expect(browser.permissions.contains).toHaveBeenCalledWith({
      origins: ["https://etherscan.io/*"],
    });
  });

  test("asks for all sites when the tab URL is hidden", async () => {
    browser.permissions.contains.mockResolvedValue(false);
    await expect(classifyAccessError(new Error(denied))).resolves.toBe(
      PAGE_ACCESS_PERMISSION
    );
    expect(browser.permissions.contains).toHaveBeenCalledWith({
      origins: ["<all_urls>"],
    });
  });

  test("does not offer a grant that cannot help", async () => {
    browser.permissions.contains.mockResolvedValue(true);
    await expect(
      classifyAccessError(new Error(denied), "https://example.com/")
    ).resolves.toBe(PAGE_ACCESS_RESTRICTED);
  });

  test("points local files to the file URL switch on Chromium only", async () => {
    await expect(
      classifyAccessError(new Error(denied), "file:///tmp/a.html")
    ).resolves.toBe(PAGE_ACCESS_FILE);
    process.env.REACT_APP_CLIENT = "firefox";
    await expect(
      classifyAccessError(new Error(denied), "file:///tmp/a.html")
    ).resolves.toBe(PAGE_ACCESS_RESTRICTED);
  });

  test("treats MV2 permission errors as special pages", async () => {
    browser.runtime.getManifest.mockReturnValue({ manifest_version: 2 });
    browser.permissions.contains.mockResolvedValue(false);
    await expect(
      classifyAccessError(new Error("Missing host permission for the tab"))
    ).resolves.toBe(PAGE_ACCESS_RESTRICTED);
  });
});

describe("ensureContentRuntime", () => {
  const mockProbe = (result) =>
    browser.scripting.executeScript.mockImplementationOnce(async () => [
      { frameId: 0, result },
    ]);

  test("injects the declared content script into a clean page", async () => {
    mockProbe(probe());
    browser.scripting.executeScript.mockResolvedValueOnce([]);
    await expect(ensureContentRuntime(tab())).resolves.toEqual({
      status: "injected",
    });
    expect(browser.scripting.executeScript).toHaveBeenNthCalledWith(1, {
      target: { tabId: 7, frameIds: [0] },
      func: probeContentRuntime,
      args: [
        CONTENT_RUNTIME_KEY,
        expect.stringContaining("#kiss-translator-fab"),
      ],
    });
    expect(browser.scripting.executeScript).toHaveBeenNthCalledWith(2, {
      target: { tabId: 7, allFrames: true },
      files: ["content.js"],
    });
  });

  test("leaves a running content script alone", async () => {
    mockProbe(probe({ alive: true }));
    await expect(ensureContentRuntime(tab())).resolves.toEqual({
      status: "alive",
    });
    expect(browser.scripting.executeScript).toHaveBeenCalledTimes(1);
  });

  test("asks for a reload instead of stacking a second UI over an orphan", async () => {
    mockProbe(probe({ staleUi: true }));
    await expect(ensureContentRuntime(tab())).resolves.toEqual({
      reason: PAGE_ACCESS_RELOAD,
    });
    expect(browser.scripting.executeScript).toHaveBeenCalledTimes(1);
  });

  test("reports media documents as unsupported", async () => {
    mockProbe(probe({ webPage: false }));
    await expect(ensureContentRuntime(tab())).resolves.toEqual({
      reason: PAGE_ACCESS_UNSUPPORTED,
    });
  });

  test("skips injection on pages known to be off limits", async () => {
    await expect(
      ensureContentRuntime(tab({ url: "https://chromewebstore.google.com/" }))
    ).resolves.toEqual({ reason: PAGE_ACCESS_RESTRICTED });
    expect(browser.scripting.executeScript).not.toHaveBeenCalled();
  });

  test("classifies a refused injection", async () => {
    browser.permissions.contains.mockResolvedValue(false);
    browser.scripting.executeScript.mockRejectedValueOnce(
      new Error(
        "Cannot access contents of the page. Extension manifest must request permission to access the respective host."
      )
    );
    await expect(ensureContentRuntime(tab())).resolves.toEqual(
      expect.objectContaining({ reason: PAGE_ACCESS_PERMISSION })
    );
  });

  test("uses tabs.executeScript on MV2 hosts", async () => {
    const scripting = browser.scripting;
    delete browser.scripting;
    browser.runtime.getManifest.mockReturnValue({
      manifest_version: 2,
      content_scripts: [{ js: ["content.js"] }],
    });
    browser.tabs.executeScript
      .mockResolvedValueOnce([probe()])
      .mockResolvedValueOnce([]);
    try {
      await expect(ensureContentRuntime(tab())).resolves.toEqual({
        status: "injected",
      });
      expect(browser.tabs.executeScript).toHaveBeenLastCalledWith(7, {
        file: "content.js",
        allFrames: true,
        matchAboutBlank: true,
        runAt: "document_idle",
      });
    } finally {
      browser.scripting = scripting;
    }
  });

  test("does not probe a page whose URL the browser hides", async () => {
    // Chromium holds executeScript until the user clicks when access is withheld.
    browser.permissions.contains.mockResolvedValue(false);
    await expect(
      ensureContentRuntime(tab({ url: undefined }))
    ).resolves.toEqual({ reason: PAGE_ACCESS_PERMISSION });
    browser.permissions.contains.mockResolvedValue(true);
    await expect(
      ensureContentRuntime(tab({ url: undefined }))
    ).resolves.toEqual({ reason: PAGE_ACCESS_RESTRICTED });
    expect(browser.permissions.contains).toHaveBeenCalledWith({
      origins: ["<all_urls>"],
    });
    expect(browser.scripting.executeScript).not.toHaveBeenCalled();
  });

  test("gives up on an injection the browser never answers", async () => {
    jest.useFakeTimers();
    try {
      browser.permissions.contains.mockResolvedValue(false);
      browser.scripting.executeScript.mockReturnValueOnce(
        new Promise(() => {})
      );
      const pending = ensureContentRuntime(tab());
      // 计时器在 ensureContentRuntime 同步段里就已登记。
      jest.advanceTimersByTime(5000);
      await expect(pending).resolves.toEqual(
        expect.objectContaining({ reason: PAGE_ACCESS_PERMISSION })
      );
    } finally {
      jest.useRealTimers();
    }
  });

  test("does nothing without a usable tab", async () => {
    await expect(ensureContentRuntime({ id: -1 })).resolves.toEqual({
      reason: PAGE_ACCESS_UNKNOWN,
    });
    expect(canInjectContentScripts()).toBe(true);
  });
});

test("requests the current site, or every site when its URL is hidden", () => {
  requestSitePermission("https://etherscan.io/tx/1");
  expect(browser.permissions.request).toHaveBeenLastCalledWith({
    origins: ["https://etherscan.io/*"],
  });
  requestSitePermission(undefined);
  expect(browser.permissions.request).toHaveBeenLastCalledWith({
    origins: ["<all_urls>"],
  });
});

test("injects into open tabs of newly granted sites", async () => {
  browser.tabs.query.mockResolvedValue([tab()]);
  browser.scripting.executeScript
    .mockResolvedValueOnce([{ frameId: 0, result: probe() }])
    .mockResolvedValueOnce([]);
  await injectIntoGrantedTabs(["https://etherscan.io/*"]);
  expect(browser.tabs.query).toHaveBeenCalledWith({
    url: ["https://etherscan.io/*"],
  });
  expect(browser.scripting.executeScript).toHaveBeenLastCalledWith({
    target: { tabId: 7, allFrames: true },
    files: ["content.js"],
  });
});
