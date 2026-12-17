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
const { fetchYaha, connectYaha } = require("./yaha");
const { STOKEY_YAHA, YAHA_CONNECT_URL } = require("../config/yaha");

global.crypto = {
  getRandomValues: (bytes) => bytes.fill(1),
};

const response = (status = 200) => ({
  status,
  ok: status >= 200 && status < 300,
  json: async () => ({ key: "new-key", email: "user@example.com" }),
});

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
});
