import { useCallback, useEffect, useState } from "react";
import { useI18n } from "../../hooks/I18n";
import { sendBgMsg } from "../../libs/msg";
import { isExt } from "../../libs/client";
import {
  MSG_YAHA_ACCOUNT,
  MSG_YAHA_DISCONNECT,
  MSG_YAHA_LOGIN,
  YAHA_DASHBOARD_URL,
  YAHA_SIGNUP_URL,
} from "../../config/yaha";

/**
 * 弹窗顶部的 yaha.ai 账号栏（fork 新增）。
 * 未登录：邮箱 + 密码登录表单（与网站同一套账号）；已登录：邮箱与当日免费额度。
 * 文案自带中英两套，不进上游的 i18n 大表，减少与上游合并时的冲突面。
 */

const formatChars = (n, zh) => {
  if (!Number.isFinite(n)) return "0";
  if (zh) {
    if (n >= 10000) return `${+(n / 10000).toFixed(n >= 100000 ? 0 : 1)} 万`;
    return String(n);
  }
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return String(n);
};

export const YAHA_ACCOUNT_STYLES = `
.kt-yaha-bar { box-sizing: border-box; padding: 8px 12px 10px; background: var(--kt-sf0); color: var(--kt-on); font-size: 12.5px; line-height: 1.4; }
.kt-yaha-bar--connected { display: flex; align-items: center; gap: 8px; padding-block: 6px; color: var(--kt-onv); }
.kt-yaha-bar__dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: #22c55e; }
.kt-yaha-bar__email { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--kt-on); font-weight: 600; }
.kt-yaha-bar__quota { flex: none; margin-left: auto; white-space: nowrap; }
.kt-yaha-bar__quota--low { color: var(--kt-err, #dc2626); font-weight: 600; }
.kt-yaha-bar__link { flex: none; padding: 0; border: 0; background: none; color: var(--kt-pri); font: inherit; cursor: pointer; }
.kt-yaha-bar__link:hover { text-decoration: underline; }
.kt-yaha-bar__title { margin: 0 0 6px; font-weight: 600; }
.kt-yaha-form { display: grid; grid-template-columns: 1fr 1fr auto; gap: 6px; }
.kt-yaha-form input { box-sizing: border-box; min-width: 0; height: 32px; padding: 0 10px; border: 1px solid var(--kt-olv, rgba(128,128,128,.35)); border-radius: 10px; background: var(--kt-sf1, transparent); color: var(--kt-on); font: inherit; outline: none; }
.kt-yaha-form input:focus { border-color: var(--kt-pri); }
.kt-yaha-form button[type="submit"] { height: 32px; padding: 0 14px; border: 0; border-radius: 10px; background: var(--kt-pri); color: var(--kt-onpri); font: inherit; font-weight: 600; cursor: pointer; }
.kt-yaha-form button[type="submit"]:disabled { opacity: .6; cursor: default; }
.kt-yaha-bar__foot { display: flex; align-items: center; gap: 6px; min-height: 18px; margin-top: 6px; color: var(--kt-onv); }
.kt-yaha-bar__error { color: var(--kt-err, #dc2626); }
`;

export default function YahaAccountBar() {
  const i18n = useI18n();
  const zh = String(i18n.language || "").startsWith("zh");
  const t = (cn, en) => (zh ? cn : en);

  const [account, setAccount] = useState(null); // null = 还在读取
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setAccount((await sendBgMsg(MSG_YAHA_ACCOUNT)) || { connected: false });
    } catch {
      setAccount({ connected: false });
    }
  }, []);

  useEffect(() => {
    if (isExt) void refresh();
  }, [refresh]);

  // 油猴脚本等非扩展环境没有后台，账号连接不可用。
  if (!isExt || !account) return null;

  const open = (url) => window.open(url, "_blank", "noopener,noreferrer");

  if (account.connected) {
    const { used = 0, limit = 0 } = account;
    const low = limit > 0 && used >= limit * 0.9;
    return (
      <div className="kt-yaha-bar kt-yaha-bar--connected">
        <span className="kt-yaha-bar__dot" aria-hidden="true" />
        <button
          type="button"
          className="kt-yaha-bar__link kt-yaha-bar__email"
          title={t("打开 yaha.ai 控制台", "Open yaha.ai dashboard")}
          onClick={() => open(YAHA_DASHBOARD_URL)}
        >
          {account.email || "yaha.ai"}
        </button>
        <span
          className={`kt-yaha-bar__quota${low ? " kt-yaha-bar__quota--low" : ""}`}
          title={t(
            "今日免费翻译额度（按原文字符计，每天 UTC 0 点重置）",
            "Free daily quota in source characters, resets at 00:00 UTC"
          )}
        >
          {limit > 0
            ? t(
                `今日 ${formatChars(used, true)} / ${formatChars(limit, true)}字`,
                `${formatChars(used)} / ${formatChars(limit)} chars today`
              )
            : t("免费使用中", "Free")}
        </span>
        <button
          type="button"
          className="kt-yaha-bar__link"
          onClick={async () => {
            setAccount(await sendBgMsg(MSG_YAHA_DISCONNECT));
          }}
        >
          {t("退出", "Sign out")}
        </button>
      </div>
    );
  }

  const login = async (args) => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await sendBgMsg(MSG_YAHA_LOGIN, args);
      if (result?.connected) {
        setPassword("");
        setAccount(result);
      } else if (result?.error === "no_session") {
        setError(
          t(
            "浏览器里还没有登录 yaha.ai",
            "Not signed in to yaha.ai in this browser"
          )
        );
      } else if (result?.error === "network") {
        setError(t("网络错误，请稍后重试", "Network error, try again"));
      } else if (result?.error === "rate_limited") {
        setError(t("尝试次数过多，请稍后再试", "Too many attempts, try later"));
      } else {
        setError(
          zh && result?.message
            ? result.message
            : t("邮箱或密码不正确", "Incorrect email or password")
        );
      }
    } catch {
      setError(t("登录失败，请重试", "Sign-in failed, try again"));
    } finally {
      setPending(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    if (email.trim() && password) void login({ email, password });
  };

  return (
    <div className="kt-yaha-bar">
      <p className="kt-yaha-bar__title">
        {t(
          "登录 yaha.ai，免费翻译",
          "Sign in to yaha.ai to translate for free"
        )}
      </p>
      <form className="kt-yaha-form" onSubmit={submit}>
        <input
          type="email"
          autoComplete="username"
          placeholder={t("邮箱", "Email")}
          aria-label={t("邮箱", "Email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          autoComplete="current-password"
          placeholder={t("密码", "Password")}
          aria-label={t("密码", "Password")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" disabled={pending}>
          {pending ? t("登录中…", "Signing in…") : t("登录", "Sign in")}
        </button>
      </form>
      <div className="kt-yaha-bar__foot">
        {error ? (
          <span className="kt-yaha-bar__error" role="alert">
            {error}
          </span>
        ) : (
          <>
            <span>{t("账号与网站相同", "Same account as the website")}</span>
            <button
              type="button"
              className="kt-yaha-bar__link"
              onClick={() => open(YAHA_SIGNUP_URL)}
            >
              {t("免费注册", "Sign up")}
            </button>
            <button
              type="button"
              className="kt-yaha-bar__link"
              title={t(
                "浏览器里已登录 yaha.ai 时可直接使用该账号",
                "Use the yaha.ai account already signed in to this browser"
              )}
              onClick={() => void login({ useSession: true })}
            >
              {t("用网页登录状态", "Use site session")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
