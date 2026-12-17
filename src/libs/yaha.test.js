jest.mock("./browser", () => {
  const store = {};
  return {
    browser: {
      storage: {
        local: {
          get: jest.fn(async (key) => ({ [key]: store[key] })),
          set: jest.fn(async (patch) => Object.assign(store, patch)),
        },
      },
      tabs: { create: jest.fn() },
    },
  };
});

jest.mock("./log", () => ({
  logger: {
    child: () => ({ warn: jest.fn(), info: jest.fn(), error: jest.fn() }),
  },
}));

const { browser } = require("./browser");
const { fetchYaha, connectYaha, __writeStateForTests } = require("./yaha");
const { STOKEY_YAHA, YAHA_CONNECT_URL } = require("../config/yaha");

global.crypto = {
  getRandomValues: (bytes) => bytes.fill(1),
};

const response = (status = 200) => ({
  status,
  ok: status >= 200 && status < 300,
  json: async () => ({ key: "new-key", email: "user@example.com" }),
});

// 有状态的 storage mock：写入会真正影响后续读取，用于验证并发场景。
const useStatefulStorage = (initial = {}) => {
  let state = { ...initial };
  browser.storage.local.get.mockImplementation(async (key) => ({
    [key]: state,
  }));
  browser.storage.local.set.mockImplementation(async (patch) => {
    state = patch[STOKEY_YAHA];
  });
  return () => state;
};

describe("yaha network retry", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    browser.storage.local.get.mockImplementation(async (key) => ({
      [key]: { key: "old-key", email: "user@example.com" },
    }));
    global.fetch = jest.fn();
  });

  afterEach(() => {
    delete global.fetch;
  });

  test("fetchYaha retries a transient network error and succeeds", async () => {
    global.fetch
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(response(200));

    const res = await fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
    });

    expect(res.status).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch.mock.calls[1][1].headers.Authorization).toBe(
      "Bearer old-key"
    );
  });

  test("fetchYaha does not retry an aborted request", async () => {
    const abortError = new DOMException(
      "The operation was aborted.",
      "AbortError"
    );
    global.fetch.mockRejectedValueOnce(abortError);

    await expect(
      fetchYaha("https://yaha.ai/v1/translate", { method: "POST" })
    ).rejects.toBe(abortError);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("fetchYaha reconnects and retries after a 401", async () => {
    global.fetch
      .mockResolvedValueOnce(response(401))
      .mockResolvedValueOnce(response(200))
      .mockResolvedValueOnce(response(200));

    const res = await fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
    });

    expect(res.status).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(3);
    expect(global.fetch.mock.calls[1][0]).toBe(YAHA_CONNECT_URL);
    expect(global.fetch.mock.calls[2][1].headers.Authorization).toBe(
      "Bearer new-key"
    );
  });

  test("connectYaha retries a transient network error", async () => {
    browser.storage.local.get.mockResolvedValue({ [STOKEY_YAHA]: {} });
    global.fetch
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(response(200));

    await expect(connectYaha()).resolves.toBe("new-key");
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test("reuses a key refreshed by another request instead of reconnecting again", async () => {
    useStatefulStorage({ key: "old-key", email: "user@example.com" });
    let resolveSecond401;
    const second401 = new Promise((resolve) => {
      resolveSecond401 = resolve;
    });
    let oldKeyCalls = 0;
    let connectCalls = 0;
    global.fetch.mockImplementation((url, init) => {
      if (url === YAHA_CONNECT_URL) {
        connectCalls += 1;
        return Promise.resolve(response(200));
      }
      if (init.headers.Authorization === "Bearer old-key") {
        oldKeyCalls += 1;
        return oldKeyCalls === 1 ? Promise.resolve(response(401)) : second401;
      }
      return Promise.resolve(response(200));
    });

    const first = fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
    });
    const second = fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
    });

    await first;
    resolveSecond401(response(401));
    await second;

    expect(connectCalls).toBe(1);
    const newKeyCalls = global.fetch.mock.calls.filter(
      ([url, init]) =>
        url !== YAHA_CONNECT_URL &&
        init.headers.Authorization === "Bearer new-key"
    );
    expect(newKeyCalls).toHaveLength(2);
  });

  test("opens only one login tab when concurrent requests are unauthenticated", async () => {
    useStatefulStorage({});
    global.fetch.mockResolvedValue(response(401));

    const results = await Promise.allSettled([
      fetchYaha("https://yaha.ai/v1/translate", { method: "POST" }),
      fetchYaha("https://yaha.ai/v1/translate", { method: "POST" }),
    ]);

    expect(results.every((result) => result.status === "rejected")).toBe(true);
    expect(browser.tabs.create).toHaveBeenCalledTimes(1);
  });

  test("serializes concurrent state writes so neither update is lost", async () => {
    const store = {};
    browser.storage.local.get.mockImplementation(async (key) => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { [key]: store[key] };
    });
    browser.storage.local.set.mockImplementation(async (patch) => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      Object.assign(store, patch);
    });

    await Promise.all([
      __writeStateForTests({ key: "k1" }),
      __writeStateForTests({ email: "a@b.c" }),
    ]);

    expect(store[STOKEY_YAHA]).toEqual({ key: "k1", email: "a@b.c" });
  });
});
