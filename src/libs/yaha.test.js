jest.mock("./browser", () => {
  const store = {};
  const listeners = [];
  return {
    browser: {
      storage: {
        local: {
          get: jest.fn(async (key) => ({ [key]: store[key] })),
          set: jest.fn(async (patch) => Object.assign(store, patch)),
        },
        onChanged: {
          addListener: jest.fn((fn) => listeners.push(fn)),
        },
      },
      tabs: {
        create: jest.fn(),
        query: jest.fn(async () => []),
        update: jest.fn(async () => {}),
      },
      windows: { update: jest.fn(async () => {}) },
      __listeners: listeners,
    },
  };
});

jest.mock("./log", () => {
  const warn = jest.fn();
  return {
    logger: {
      child: () => ({ warn, info: jest.fn(), error: jest.fn() }),
    },
    __warn: warn,
  };
});

const { browser } = require("./browser");
const { __warn } = require("./log");
const {
  fetchYaha,
  connectYaha,
  loginYaha,
  getYahaAccount,
  isYahaApiUrl,
  tryConnectYahaOnSiteVisit,
  __writeStateForTests,
  __resetStateCacheForTests,
} = require("./yaha");
const {
  STOKEY_YAHA,
  YAHA_CONNECT_URL,
  YAHA_SIGNIN_URL,
} = require("../config/yaha");

global.crypto = {
  getRandomValues: (bytes) => bytes.fill(1),
};

// jsdom 没有 Headers，补一个最小实现供 withKey 使用。
if (typeof global.Headers === "undefined") {
  global.Headers = class Headers {
    constructor(init = {}) {
      this.map = new Map();
      if (init instanceof Headers) {
        init.forEach((value, key) => this.set(key, value));
      } else if (Array.isArray(init)) {
        init.forEach(([key, value]) => this.set(key, value));
      } else {
        Object.entries(init || {}).forEach(([key, value]) =>
          this.set(key, value)
        );
      }
    }
    set(key, value) {
      this.map.set(String(key).toLowerCase(), String(value));
    }
    get(key) {
      return this.map.get(String(key).toLowerCase()) ?? null;
    }
    has(key) {
      return this.map.has(String(key).toLowerCase());
    }
    forEach(callback) {
      this.map.forEach((value, key) => callback(value, key));
    }
    entries() {
      return this.map.entries();
    }
  };
}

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
    __resetStateCacheForTests();
    browser.storage.local.get.mockImplementation(async (key) => ({
      [key]: { key: "old-key", email: "user@example.com" },
    }));
    browser.tabs.query.mockResolvedValue([]);
    browser.tabs.update.mockResolvedValue(undefined);
    browser.windows.update.mockResolvedValue(undefined);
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
    expect(global.fetch.mock.calls[1][1].headers.get("Authorization")).toBe(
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
    expect(global.fetch.mock.calls[2][1].headers.get("Authorization")).toBe(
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
      if (init.headers.get("Authorization") === "Bearer old-key") {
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
        init.headers.get("Authorization") === "Bearer new-key"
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

  test("fetchYaha does not retry a non-network TypeError", async () => {
    const invalidName = new TypeError(
      "Failed to execute 'fetch': Invalid name"
    );
    global.fetch.mockRejectedValueOnce(invalidName);

    await expect(
      fetchYaha("https://yaha.ai/v1/translate", { method: "POST" })
    ).rejects.toBe(invalidName);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("fetchYaha aborts immediately while waiting to retry", async () => {
    const controller = new AbortController();
    global.fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    setTimeout(() => controller.abort(), 10);

    const startedAt = Date.now();
    await expect(
      fetchYaha("https://yaha.ai/v1/translate", {
        method: "POST",
        signal: controller.signal,
      })
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(Date.now() - startedAt).toBeLessThan(250);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("loginYaha retries a transient network error", async () => {
    useStatefulStorage({});
    global.fetch
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ key: "login-key", email: "user@example.com" }),
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ used: 1, limit: 200 }),
      });

    const account = await loginYaha({
      email: "user@example.com",
      password: "pw",
    });

    expect(account).toMatchObject({ connected: true, used: 1, limit: 200 });
    expect(global.fetch.mock.calls[0][0]).toBe(YAHA_SIGNIN_URL);
    expect(global.fetch.mock.calls[1][0]).toBe(YAHA_SIGNIN_URL);
  });

  test("connectYaha reports an invalid response body clearly", async () => {
    browser.storage.local.get.mockResolvedValue({ [STOKEY_YAHA]: {} });
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => {
        throw new SyntaxError("Unexpected token <");
      },
    });

    await expect(connectYaha()).rejects.toThrow(
      "yaha.ai connect returned invalid response"
    );
  });

  test("fetchYaha preserves existing Headers when adding the key", async () => {
    global.fetch.mockResolvedValueOnce(response(200));

    await fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
      headers: new Headers({ "Content-Type": "application/json" }),
    });

    const headers = global.fetch.mock.calls[0][1].headers;
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Authorization")).toBe("Bearer old-key");
  });

  test("connectYaha still reports YahaAuthError when opening the login tab fails", async () => {
    useStatefulStorage({});
    global.fetch.mockResolvedValue(response(401));
    browser.tabs.create.mockRejectedValueOnce(new Error("tabs unavailable"));

    await expect(connectYaha({ interactive: true })).rejects.toMatchObject({
      name: "YahaAuthError",
    });
  });

  test("caches account state between requests", async () => {
    useStatefulStorage({ key: "old-key", email: "user@example.com" });
    global.fetch.mockResolvedValue(response(200));

    await fetchYaha("https://yaha.ai/v1/translate", { method: "POST" });
    await fetchYaha("https://yaha.ai/v1/translate", { method: "POST" });

    expect(browser.storage.local.get).toHaveBeenCalledTimes(1);
  });

  test("refreshes cached state when storage changes externally", async () => {
    useStatefulStorage({ key: "old-key", email: "user@example.com" });
    global.fetch.mockResolvedValue(response(200));

    await fetchYaha("https://yaha.ai/v1/translate", { method: "POST" });
    browser.__listeners.forEach((listener) =>
      listener(
        { [STOKEY_YAHA]: { newValue: { key: "external-key" } } },
        "local"
      )
    );
    await fetchYaha("https://yaha.ai/v1/translate", { method: "POST" });

    expect(global.fetch.mock.calls[1][1].headers.get("Authorization")).toBe(
      "Bearer external-key"
    );
  });

  test("getYahaAccount reports network errors while keeping the account connected", async () => {
    useStatefulStorage({ key: "old-key", email: "user@example.com" });
    global.fetch.mockRejectedValue(new TypeError("Failed to fetch"));

    const account = await getYahaAccount();

    expect(account).toMatchObject({
      connected: true,
      email: "user@example.com",
      error: "network",
    });
  });

  test("getYahaAccount reports quota failures", async () => {
    useStatefulStorage({ key: "old-key", email: "user@example.com" });
    global.fetch.mockResolvedValue({
      status: 500,
      ok: false,
      headers: new Headers(),
    });

    const account = await getYahaAccount();

    expect(account).toMatchObject({
      connected: true,
      email: "user@example.com",
      error: "quota_failed",
    });
  });

  test("fetchYaha retries 429 responses", async () => {
    global.fetch
      .mockResolvedValueOnce({ status: 429, ok: false, headers: new Headers() })
      .mockResolvedValueOnce(response(200));

    const res = await fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
    });

    expect(res.status).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test("fetchYaha does not retry a 400 response", async () => {
    global.fetch.mockResolvedValueOnce({
      status: 400,
      ok: false,
      headers: new Headers(),
    });

    const res = await fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
    });

    expect(res.status).toBe(400);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("reuses an existing yaha.ai login tab instead of opening a new one", async () => {
    useStatefulStorage({});
    global.fetch.mockResolvedValue(response(401));
    browser.tabs.query.mockResolvedValueOnce([
      {
        id: 7,
        windowId: 3,
        url: "https://yaha.ai/login",
      },
    ]);

    await expect(connectYaha({ interactive: true })).rejects.toMatchObject({
      name: "YahaAuthError",
    });

    expect(browser.tabs.create).not.toHaveBeenCalled();
    expect(browser.tabs.update).toHaveBeenCalledWith(7, { active: true });
    expect(browser.windows.update).toHaveBeenCalledWith(3, { focused: true });
  });

  test("tryConnectYahaOnSiteVisit only connects for yaha.ai origins", async () => {
    useStatefulStorage({});
    global.fetch.mockResolvedValue(response(200));

    await tryConnectYahaOnSiteVisit("https://yaha.ai.evil.com/extension");
    expect(global.fetch).not.toHaveBeenCalled();

    await tryConnectYahaOnSiteVisit("https://yaha.ai/extension");
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("getYahaAccount reports invalid quota JSON as quota_failed", async () => {
    useStatefulStorage({ key: "old-key", email: "user@example.com" });
    global.fetch.mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => {
        throw new SyntaxError("Unexpected token <");
      },
    });

    const account = await getYahaAccount();

    expect(account).toMatchObject({
      connected: true,
      email: "user@example.com",
      error: "quota_failed",
    });
  });

  test("fetchYaha clears the key and throws YahaAuthError when a refreshed key still gets 401", async () => {
    const getState = useStatefulStorage({
      key: "old-key",
      email: "user@example.com",
    });
    global.fetch.mockImplementation((url) =>
      Promise.resolve(url === YAHA_CONNECT_URL ? response(200) : response(401))
    );

    await expect(
      fetchYaha("https://yaha.ai/v1/translate", { method: "POST" })
    ).rejects.toMatchObject({ name: "YahaAuthError" });
    expect(getState().key).toBe("");
  });

  test("loginYaha rejects empty credentials without a request", async () => {
    const result = await loginYaha({ email: "  ", password: "" });

    expect(result).toEqual({ connected: false, error: "failed" });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test("fetchYaha cancels the retryable response body before retrying", async () => {
    const cancel = jest.fn(async () => {});
    global.fetch
      .mockResolvedValueOnce({
        status: 429,
        ok: false,
        headers: new Headers(),
        body: { cancel },
      })
      .mockResolvedValueOnce(response(200));

    await fetchYaha("https://yaha.ai/v1/translate", { method: "POST" });

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  test("fetchYaha gives up when Retry-After exceeds the cap", async () => {
    global.fetch.mockResolvedValueOnce({
      status: 429,
      ok: false,
      headers: new Headers({ "Retry-After": "60" }),
    });

    const res = await fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
    });

    expect(res.status).toBe(429);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("connectYaha passes a timeout signal to fetch", async () => {
    browser.storage.local.get.mockResolvedValue({ [STOKEY_YAHA]: {} });
    global.fetch.mockResolvedValueOnce(response(200));

    await connectYaha();

    expect(global.fetch.mock.calls[0][1].signal).toBeDefined();
  });

  test("loginYaha useSession reports server failures as failed", async () => {
    browser.storage.local.get.mockResolvedValue({ [STOKEY_YAHA]: {} });
    global.fetch.mockResolvedValueOnce({
      status: 500,
      ok: false,
      headers: new Headers(),
    });

    const result = await loginYaha({ useSession: true });

    expect(result).toEqual({ connected: false, error: "failed" });
  });

  test("loginYaha rejects an invalid email without a request", async () => {
    const result = await loginYaha({
      email: "not-an-email",
      password: "pw",
    });

    expect(result).toEqual({ connected: false, error: "failed" });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test("getYahaAccount treats a non-object quota response as quota_failed", async () => {
    useStatefulStorage({ key: "old-key", email: "user@example.com" });
    global.fetch.mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => "ok",
    });

    const account = await getYahaAccount();

    expect(account).toMatchObject({
      connected: true,
      email: "user@example.com",
      error: "quota_failed",
    });
  });

  test("fetchYaha logs non-network failures", async () => {
    global.fetch.mockRejectedValueOnce(new Error("boom"));

    await expect(
      fetchYaha("https://yaha.ai/v1/translate", { method: "POST" })
    ).rejects.toThrow("boom");
    expect(__warn).toHaveBeenCalled();
  });

  test("connectYaha skips rewriting state when already signed out", async () => {
    const getState = useStatefulStorage({
      deviceId: "dev-1",
      key: "",
      email: "",
    });
    global.fetch.mockResolvedValue(response(401));

    await expect(connectYaha()).rejects.toMatchObject({
      name: "YahaAuthError",
    });

    expect(browser.storage.local.set).not.toHaveBeenCalled();
    expect(getState()).toEqual({ deviceId: "dev-1", key: "", email: "" });
  });

  test("fetchYaha retries 503 for GET but not for POST", async () => {
    global.fetch
      .mockResolvedValueOnce({ status: 503, ok: false, headers: new Headers() })
      .mockResolvedValueOnce(response(200));

    const getRes = await fetchYaha("https://yaha.ai/v1/translate/quota", {
      method: "GET",
    });
    expect(getRes.status).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(2);

    global.fetch.mockClear();
    global.fetch.mockResolvedValueOnce({
      status: 503,
      ok: false,
      headers: new Headers(),
    });
    const postRes = await fetchYaha("https://yaha.ai/v1/translate", {
      method: "POST",
    });
    expect(postRes.status).toBe(503);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});

describe("isYahaApiUrl", () => {
  test.each([
    ["https://yaha.ai/v1/translate", true],
    ["https://yaha.ai/v1/translate/quota", true],
    ["https://yaha.ai/v1evil", false],
    ["https://yaha.ai.evil.com/v1/translate", false],
    ["https://evil.com/https://yaha.ai/v1/translate", false],
    ["https://yaha.ai/v2/translate", false],
    ["not a url", false],
    [null, false],
  ])("%s -> %s", (url, expected) => {
    expect(isYahaApiUrl(url)).toBe(expected);
  });
});
