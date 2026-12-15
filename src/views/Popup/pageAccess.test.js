import { recoverPopupPage } from "./pageAccess";
import {
  ensureContentRuntime,
  PAGE_ACCESS_PERMISSION,
  PAGE_ACCESS_RELOAD,
} from "../../libs/contentScriptInjection";

jest.mock("../../libs/contentScriptInjection", () => ({
  ...jest.requireActual("../../libs/contentScriptInjection"),
  ensureContentRuntime: jest.fn(),
}));

const tab = { id: 7, url: "https://etherscan.io/tx/1", status: "complete" };

function clock() {
  let time = 0;
  return {
    now: () => time,
    wait: jest.fn(async (milliseconds) => {
      time += milliseconds;
    }),
  };
}

beforeEach(() => jest.clearAllMocks());

test("reads the page once the injected content script answers", async () => {
  ensureContentRuntime.mockResolvedValue({ status: "injected" });
  const page = { rule: {}, setting: {} };
  const loadData = jest
    .fn()
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(undefined)
    .mockResolvedValue(page);
  const { now, wait } = clock();
  await expect(recoverPopupPage(tab, { loadData, now, wait })).resolves.toEqual(
    { data: page }
  );
  expect(ensureContentRuntime).toHaveBeenCalledWith(tab);
  expect(loadData).toHaveBeenCalledTimes(3);
});

test("passes the reason through when the page cannot be reached", async () => {
  ensureContentRuntime.mockResolvedValue({ reason: PAGE_ACCESS_PERMISSION });
  const loadData = jest.fn();
  await expect(recoverPopupPage(tab, { loadData })).resolves.toEqual({
    reason: PAGE_ACCESS_PERMISSION,
  });
  expect(loadData).not.toHaveBeenCalled();
});

test("suggests a reload when a running script never answers", async () => {
  ensureContentRuntime.mockResolvedValue({ status: "alive" });
  const loadData = jest.fn().mockResolvedValue(undefined);
  const { now, wait } = clock();
  await expect(
    recoverPopupPage(tab, { loadData, now, wait, timeout: 1000, interval: 200 })
  ).resolves.toEqual({ reason: PAGE_ACCESS_RELOAD });
  expect(loadData).toHaveBeenCalledTimes(6);
});

test("stops polling once the popup moved to another page", async () => {
  ensureContentRuntime.mockResolvedValue({ status: "injected" });
  let active = true;
  const loadData = jest.fn(async () => {
    active = false;
    return undefined;
  });
  const { now, wait } = clock();
  await recoverPopupPage(tab, {
    loadData,
    now,
    wait,
    isActive: () => active,
  });
  expect(loadData).toHaveBeenCalledTimes(1);
});
