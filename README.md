# Yaha 翻译（Yaha Translator）

沉浸式双语对照翻译浏览器扩展，默认接入 [yaha.ai](https://yaha.ai) 的翻译服务：**登录 yaha.ai 账号即可免费使用**，不需要自己申请和填写任何 API Key。

本项目是开源项目 [KISS Translator（简约翻译）](https://github.com/fishjar/kiss-translator) 的分支，沿用 GPL-3.0 协议开放全部源码。感谢原作者 Gabe 及所有贡献者。

## 安装

- 下载与安装说明：<https://yaha.ai/extension>
- 支持 Chrome、Edge 及其他 Chromium 内核浏览器，以及 Firefox。

## 使用

1. 安装后点击工具栏图标，在弹窗里用 **yaha.ai 的邮箱和密码**登录（账号与网站相同；浏览器里已经登录了 yaha.ai 的话会自动连上，不用再输密码）。
2. 打开任意外文网页，点弹窗里的翻译按钮，或按 `Alt+Q`。
3. 划词翻译、输入框翻译、YouTube 字幕翻译等功能与上游一致，见[上游文档](https://github.com/fishjar/kiss-translator#readme)。

每个账号每天有一份免费翻译额度（按原文字符计，每天 UTC 0 点重置），弹窗顶部可以看到当天用量。

## 与上游的差异

| | 上游 KISS Translator | 本分支 |
| --- | --- | --- |
| 默认翻译服务 | 微软翻译 | yaha.ai（`Yaha`，自托管翻译模型） |
| 账号 | 无 | yaha.ai 账号登录，自动领取并保管本插件专用的密钥 |
| 其他翻译服务 | 全部可用 | 全部保留，可在设置里自行启用 |

改动集中在这些文件，方便跟随上游更新：

- `src/config/yaha.js`、`src/libs/yaha.js`、`src/libs/yahaSiteBridge.js`：站点端点与账号连接
- `src/builtin-plugins/yaha.js`：`Yaha` 内置翻译服务
- `src/views/Popup/YahaAccountBar.js`：弹窗里的登录与额度栏
- 其余为默认值、品牌名称和图标的替换

## 开发

```sh
pnpm install
pnpm build:chrome     # 产物在 build/chrome，可在 chrome://extensions 里「加载已解压的扩展程序」
pnpm build:firefox
```

需要 Node 20 以上与 pnpm 9。更多说明见 [docs/DEVELOPER.md](docs/DEVELOPER.md)。

## 隐私

- 使用 `Yaha` 服务时，待翻译的文本会发送到 yaha.ai 进行翻译，并计入你的账号用量。
- 插件专用密钥只保存在本机浏览器的扩展存储里，不随设置同步或导出。
- 切换到其他翻译服务时，文本发送给你所选的服务商，与 yaha.ai 无关。

## 协议

[GPL-3.0](LICENSE)。上游项目版权归其作者所有；本分支的修改同样以 GPL-3.0 发布。
