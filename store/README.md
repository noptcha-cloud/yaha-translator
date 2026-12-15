# 商店上架资料

| 商店 | 上传的包（`build/store/`，不入库） | 资料 |
| --- | --- | --- |
| Chrome 应用商店 | `yaha-translator-1.0.1-chrome-webstore.zip` | [chrome/LISTING.md](chrome/LISTING.md) |
| Edge 加载项 | `yaha-translator-1.0.1-edge-addons.zip` | 文字、截图沿用 Chrome 的 |
| Firefox 附加组件 | `yaha-translator-1.0.1-firefox-amo.zip` + 源码包 `yaha-translator-1.0.1-source.zip` | 文字、截图沿用 Chrome 的；另见下文 |

## 版本记录

- **1.0.1**（2026-12-15）：修复在普通网页上打开弹窗也提示「当前页面暂时无法使用网页翻译」。插件装好或更新前就打开的标签页，弹窗会自动补上翻译功能；插件更新后留有旧版界面的页面提示「刷新页面」；网站访问权限被设成「点击时」时提供「授权此网站」按钮。没有新增权限。
- **1.0.0**：首次上架。

三个包的 manifest 都在 zip 根部（官网下载用的 chrome / edge 包带顶层目录，不能直接传商店）。

重新打包：

```sh
pnpm build:chrome && pnpm build:edge && pnpm build:firefox
mkdir -p build/store
(cd build/chrome  && zip -qr -X ../store/yaha-translator-<版本>-chrome-webstore.zip .)
(cd build/edge    && zip -qr -X ../store/yaha-translator-<版本>-edge-addons.zip .)
(cd build/firefox && zip -qr -X ../store/yaha-translator-<版本>-firefox-amo.zip .)
git archive --format=zip -o build/store/yaha-translator-<版本>-source.zip HEAD
```

## Edge 加载项

合作伙伴中心里先注册「Microsoft Edge」开发者计划（免费），之后新建扩展、上传包。
说明文字、截图、隐私政策网址、测试账号说明都用 `chrome/LISTING.md` 里的内容。

## Firefox 附加组件（AMO）

- 附加组件 ID：`translator@yaha.ai`（写在 `public/manifest.firefox.json`，上架后不能改）。
- 数据收集声明（manifest 里的 `data_collection_permissions`）：网站内容、身份验证信息、个人身份信息——与 Chrome 的「数据使用」勾选一致。
- 代码经过打包压缩，AMO 会要求上传源码并说明如何构建。上传 `yaha-translator-<版本>-source.zip`，构建说明粘贴：

```
Requirements: Node.js 22, pnpm 9.14.4 (macOS or Linux).
1. pnpm install
2. pnpm build:firefox
The extension is generated in build/firefox. The on-device AI runtime files (ONNX Runtime wasm) are copied from node_modules during the build.
```

- `web-ext lint` 校验结果：0 错误，65 条警告（都来自上游代码与内置的 JS 解释器，不影响提交）。
