# Chrome 应用商店上架资料（Yaha 翻译 1.0.0）

Chrome 开发者后台不允许任何扩展程序操作页面，这些内容需要手动粘贴。

- 上传的包：`build/store/yaha-translator-1.0.0-chrome-webstore.zip`（manifest 在 zip 根部；`pnpm build:chrome` 后由 `build/chrome` 打出，不入库）
- 图片都在本目录：`icon-128.png`、`1-bilingual-page.png`、`2-sign-in.png`、`3-settings.png`（1280×800）、`promo-small-440x280.png`

发布者名称统一用 `yaha.ai`（三个商店一致）。欧洲经济区声明：站长选的是「非交易者账号」（交易者需要认证身份并公开联系方式）。如果以后 Google 因插件关联付费服务要求改为交易者，在开发者后台「设置」里改并补认证。

## 商品详情

名称和简短说明取自 manifest，不用填。默认语言是英文，建议再加一个「中文（简体）」的本地化说明。

**类别**：工具（Tools）　**语言**：English + 中文（简体）

### 详细说明 · 中文（简体）

```
Yaha 翻译是一款沉浸式双语对照翻译插件：译文紧跟在原文下面，保留网页原有的排版。

用 yaha.ai 账号登录就能用，不需要申请或填写任何 API Key。每个账号每天都有免费翻译额度，用量显示在插件弹窗顶部。

主要功能
• 整页翻译：一键把外文网页变成双语对照，按 Alt+Q 随时开关
• 划词翻译：选中文字即可翻译
• 输入框翻译：把输入的内容翻译成目标语言
• 视频字幕：YouTube 等网站的双语字幕
• 也可以在设置里换用 Google、Microsoft、OpenAI 等其他翻译服务，或接入自己的接口

登录方式
• 在插件弹窗里输入 yaha.ai 的邮箱和密码
• 或者先在浏览器里登录 yaha.ai，插件会自动连接

隐私
• 使用默认的 Yaha 翻译服务时，插件只把待翻译的文本和语言方向发送到 yaha.ai，不发送你访问的网址或浏览历史
• 登录后换取的专用密钥只保存在浏览器本地
• 隐私政策：https://yaha.ai/privacy

开源
Yaha 翻译基于开源项目 KISS Translator（GPL-3.0），全部源码公开：
https://github.com/noptcha-cloud/yaha-translator
```

### 详细说明 · English（默认语言）

```
Yaha Translator is a bilingual web page translator: the translation appears right below the original text and the page keeps its layout.

Sign in with your yaha.ai account and it just works — no API key to apply for or paste. Every account gets a free daily translation quota, shown at the top of the extension popup.

Features
• Full-page translation: turn a foreign-language page into a bilingual one with one click, or toggle with Alt+Q
• Selection translation: select text to translate it
• Input translation: translate what you type into the target language
• Video subtitles: bilingual subtitles on YouTube and other sites
• You can also switch to other services such as Google, Microsoft or OpenAI in the settings, or connect your own endpoint

Signing in
• Enter your yaha.ai email and password in the popup
• Or sign in to yaha.ai in the browser first — the extension connects automatically

Privacy
• With the default Yaha service, the extension sends only the text to translate and the language pair to yaha.ai. It does not send the addresses of the pages you visit or your browsing history
• The extension-specific key obtained at sign-in is stored only in your browser
• Privacy policy: https://yaha.ai/privacy

Open source
Yaha Translator is based on the open-source project KISS Translator (GPL-3.0). Full source code:
https://github.com/noptcha-cloud/yaha-translator
```

**官方网站**：https://yaha.ai/extension　**支持网址**：https://github.com/noptcha-cloud/yaha-translator/issues

## 隐私权规范

**单一用途说明**

```
Translate web content — full pages, selected text, text typed into input fields, and video subtitles — and display the translation alongside the original text.
```

**权限理由**

| 权限 | 理由（粘贴英文） |
| --- | --- |
| storage | `Stores the user's settings, per-site translation rules, the local translation cache, and the account key obtained at sign-in.` |
| offscreen | `Runs the optional on-device AI models (translation, OCR, speech) in an offscreen document, because WebGPU/WASM inference cannot run in the service worker.` |
| tts | `Reads source text or translations aloud when the user clicks the speak button.` |
| contextMenus | `Adds right-click menu items for translating the current page or the selected text.` |
| scripting | `Injects the translation script into the current tab and its frames when the user starts a translation, and registers the subtitle bridge on video sites.` |
| declarativeNetRequest | `Sets the Origin/Referer headers on the extension's own requests to translation APIs that require them. It is not used to block or modify the user's browsing.` |
| declarativeNetRequestWithHostAccess | `Same purpose as declarativeNetRequest, limited to the translation API hosts the extension itself calls.` |
| 主机权限 `<all_urls>` | `The extension translates whatever page the user chooses, so the content script must be able to run on any site; it also sends requests to the translation endpoint the user selects, which can be a self-hosted address.` |
| clipboardRead（可选权限，如被问到） | `Only when the user enables clipboard translation: reads the clipboard text to translate it.` |

**是否使用远程代码**——已定：选「是」，粘贴下面的理由。

事实：插件不从网络加载并执行自己的程序代码；但保留了上游的两个高级功能：用户可以在设置里手写 JS 钩子，或安装第三方「翻译插件」，这些脚本由内置的 JS 解释器（Sval）在沙箱里运行。

- 建议选「是」，理由粘贴：`The extension does not load its own code remotely. Advanced users can optionally write request/response hooks or install third-party translation plug-ins; these user-supplied scripts run inside a sandboxed JavaScript interpreter (Sval) bundled with the extension, with no access to extension APIs.`
- 选「是」可能让审核更久。上游 KISS Translator 带着同样的功能在商店上架，但它当时怎么填的我不知道。

**数据使用**（勾选这三项，其余不勾）

- 个人身份信息（账号邮箱）
- 身份验证信息（登录时的密码、换取的密钥）
- 网站内容（待翻译的文本）

下面三条声明全部勾选（不出售数据、不用于无关用途、不用于信用评估）。

**隐私权政策网址**：https://yaha.ai/privacy

## 分发

免费；公开；所有地区。

## 测试说明（给审核员）

审核员需要一个能登录的账号。请先在 yaha.ai 注册一个专门给审核用的账号，把邮箱和密码填进下面再粘贴：

```
The default "Yaha" translation service requires a free yaha.ai account.
Test account — email: <填写>  password: <填写>
Open the extension popup, sign in with the account above, then open any English page and press Alt+Q (or click the translate button in the popup).
The built-in Google and Microsoft services can be selected in the popup and work without an account.
```
