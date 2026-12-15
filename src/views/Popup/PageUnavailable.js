import { useState } from "react";
import Button from "@mui/material/Button";
import { useI18n } from "../../hooks/I18n";
import { browser } from "../../libs/browser";
import { logger } from "../../libs/log";
import {
  getSitePermissionPattern,
  PAGE_ACCESS_FILE,
  PAGE_ACCESS_PERMISSION,
  PAGE_ACCESS_RELOAD,
  PAGE_ACCESS_RESTRICTED,
  PAGE_ACCESS_UNSUPPORTED,
  requestSitePermission,
} from "../../libs/contentScriptInjection";

const MESSAGE_KEYS = {
  [PAGE_ACCESS_RESTRICTED]: "popup_page_restricted",
  [PAGE_ACCESS_UNSUPPORTED]: "popup_page_unsupported",
  [PAGE_ACCESS_PERMISSION]: "popup_page_permission",
  [PAGE_ACCESS_FILE]: "popup_page_file_access",
  [PAGE_ACCESS_RELOAD]: "popup_page_reload",
};

// Chrome 商店的包也能装进 Edge，所以按实际浏览器决定扩展详情页的地址。
const getExtensionDetailsUrl = () => {
  const scheme = /\bEdg\//.test(globalThis.navigator?.userAgent || "")
    ? "edge"
    : "chrome";
  return `${scheme}://extensions/?id=${browser.runtime.id}`;
};

/**
 * 网页翻译不可用时的说明。按原因给出能直接解决问题的按钮：
 * 缺网站权限 →「授权此网站」；内容脚本没加载或已失联 →「刷新页面」；
 * 本地文件没开文件访问 →「打开扩展详情页」。浏览器特殊页面没有可做的操作。
 */
export default function PageUnavailable({
  reason,
  tab,
  onRetry,
  onOpenSetting,
}) {
  const i18n = useI18n();
  const [status, setStatus] = useState("idle");
  const messageKey = MESSAGE_KEYS[reason] || "popup_page_unavailable";
  const canUseTab = Number.isInteger(tab?.id) && tab.id >= 0;

  const grant = () => {
    let request;
    try {
      // 必须在点击处理里同步发起，不能先 await，否则会失去用户手势。
      request = requestSitePermission(tab?.url);
    } catch (error) {
      logger.child("popup").warn("request site permission", error);
      setStatus("failed");
      return;
    }
    setStatus("requesting");
    Promise.resolve(request).then(
      (granted) => {
        if (granted) {
          setStatus("idle");
          onRetry?.();
        } else {
          setStatus("denied");
        }
      },
      (error) => {
        logger.child("popup").warn("request site permission", error);
        setStatus("failed");
      }
    );
  };

  const reload = () => {
    setStatus("reloading");
    // 刷新后 usePopupPage 会收到标签页更新事件，等页面加载完再重新连接。
    Promise.resolve(browser.tabs.reload(tab.id)).catch((error) => {
      logger.child("popup").warn("reload page", error);
      setStatus("failed");
    });
  };

  const openExtensionDetails = () => {
    Promise.resolve(
      browser.tabs.create({ url: getExtensionDetailsUrl() })
    ).catch((error) => {
      logger.child("popup").warn("open extension details", error);
    });
  };

  let action = null;
  if (reason === PAGE_ACCESS_PERMISSION && canUseTab) {
    action = (
      <Button
        variant="contained"
        disableElevation
        onClick={grant}
        disabled={status === "requesting"}
      >
        {i18n(
          getSitePermissionPattern(tab?.url)
            ? "popup_grant_site"
            : "popup_grant_all_sites"
        )}
      </Button>
    );
  } else if (reason === PAGE_ACCESS_RELOAD && canUseTab) {
    action = (
      <Button
        variant="contained"
        disableElevation
        onClick={reload}
        disabled={status === "reloading"}
      >
        {i18n("popup_reload_page")}
      </Button>
    );
  } else if (reason === PAGE_ACCESS_FILE) {
    action = (
      <Button
        variant="contained"
        disableElevation
        onClick={openExtensionDetails}
      >
        {i18n("popup_open_extension_details")}
      </Button>
    );
  }

  return (
    <div className="kt-popup-empty" data-reason={reason || "unknown"}>
      <span>{i18n(messageKey)}</span>
      {status === "denied" && <span>{i18n("popup_grant_denied")}</span>}
      {status === "failed" && <span>{i18n("popup_action_failed")}</span>}
      <div className="kt-popup-empty__actions">
        {action}
        <Button variant="text" onClick={onOpenSetting}>
          {i18n("setting")}
        </Button>
      </div>
    </div>
  );
}
