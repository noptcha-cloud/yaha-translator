import { act } from "react";
import { createRoot } from "react-dom/client";
import PageUnavailable from "./PageUnavailable";
import { browser } from "../../libs/browser";
import {
  PAGE_ACCESS_FILE,
  PAGE_ACCESS_PERMISSION,
  PAGE_ACCESS_RELOAD,
  PAGE_ACCESS_RESTRICTED,
} from "../../libs/contentScriptInjection";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

jest.mock("../../hooks/I18n", () => ({ useI18n: () => (key) => key }));
jest.mock("../../libs/browser", () => ({
  browser: {
    runtime: { id: "ext-id", getManifest: jest.fn(() => ({})) },
    permissions: { request: jest.fn(), contains: jest.fn() },
    tabs: { reload: jest.fn(), create: jest.fn() },
  },
}));

const tab = { id: 7, url: "https://etherscan.io/tx/1" };
let container;
let root;

function render(props) {
  act(() =>
    root.render(
      <PageUnavailable
        tab={tab}
        onRetry={jest.fn()}
        onOpenSetting={jest.fn()}
        {...props}
      />
    )
  );
  return container.querySelector(".kt-popup-empty");
}

const buttons = () =>
  [...container.querySelectorAll("button")].map((button) => button.textContent);
const clickButton = (label) =>
  [...container.querySelectorAll("button")]
    .find((button) => button.textContent === label)
    .click();

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test("keeps the generic message when the cause is unknown", () => {
  const view = render({ reason: undefined });
  expect(view.textContent).toContain("popup_page_unavailable");
  expect(buttons()).toEqual(["setting"]);
});

test("explains special pages without offering actions that cannot help", () => {
  const view = render({ reason: PAGE_ACCESS_RESTRICTED });
  expect(view.textContent).toContain("popup_page_restricted");
  expect(buttons()).toEqual(["setting"]);
});

test("grants the site from the click and reconnects", async () => {
  const onRetry = jest.fn();
  let resolve;
  browser.permissions.request.mockReturnValue(
    new Promise((onResolve) => {
      resolve = onResolve;
    })
  );
  render({ reason: PAGE_ACCESS_PERMISSION, onRetry });
  expect(buttons()).toEqual(["popup_grant_site", "setting"]);

  act(() => clickButton("popup_grant_site"));
  // The request must start synchronously inside the user gesture.
  expect(browser.permissions.request).toHaveBeenCalledWith({
    origins: ["https://etherscan.io/*"],
  });
  await act(async () => resolve(true));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test("says so when the user declines the grant", async () => {
  browser.permissions.request.mockResolvedValue(false);
  const onRetry = jest.fn();
  const view = render({ reason: PAGE_ACCESS_PERMISSION, onRetry });
  await act(async () => clickButton("popup_grant_site"));
  expect(onRetry).not.toHaveBeenCalled();
  expect(view.textContent).toContain("popup_grant_denied");
});

test("offers access to all sites when the tab URL is hidden", () => {
  render({ reason: PAGE_ACCESS_PERMISSION, tab: { id: 7 } });
  expect(buttons()).toEqual(["popup_grant_all_sites", "setting"]);
});

test("reloads the target tab", async () => {
  browser.tabs.reload.mockResolvedValue(undefined);
  render({ reason: PAGE_ACCESS_RELOAD });
  await act(async () => clickButton("popup_reload_page"));
  expect(browser.tabs.reload).toHaveBeenCalledWith(7);
});

test("opens the extension details page for local files", async () => {
  browser.tabs.create.mockResolvedValue({});
  render({ reason: PAGE_ACCESS_FILE, tab: { id: 7, url: "file:///a.html" } });
  await act(async () => clickButton("popup_open_extension_details"));
  expect(browser.tabs.create).toHaveBeenCalledWith({
    url: "chrome://extensions/?id=ext-id",
  });
});
