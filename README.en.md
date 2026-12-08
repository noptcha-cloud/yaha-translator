# Yaha Translator

A bilingual webpage translation extension with the [yaha.ai](https://yaha.ai) translation service built in: **sign in with your yaha.ai account and translate for free** — no API key to request or paste.

This project is a fork of the open-source [KISS Translator](https://github.com/fishjar/kiss-translator) and is released under the same GPL-3.0 license. Thanks to Gabe and all upstream contributors.

## Install

- Downloads and instructions: <https://yaha.ai/extension>
- Works in Chrome, Edge and other Chromium browsers, and in Firefox.

## Use

1. Click the toolbar icon and sign in with your **yaha.ai email and password** (the same account as the website; if this browser is already signed in to yaha.ai the extension connects by itself).
2. Open any page in a foreign language and press the translate button in the popup, or `Alt+Q`.
3. Selection translation, input-box translation, YouTube subtitles and the rest work as in upstream — see the [upstream docs](https://github.com/fishjar/kiss-translator#readme).

Each account has a free daily quota, counted in source characters and reset at 00:00 UTC. Today's usage is shown at the top of the popup.

## Differences from upstream

| | Upstream KISS Translator | This fork |
| --- | --- | --- |
| Default service | Microsoft Translator | yaha.ai (`Yaha`, a self-hosted translation model) |
| Account | none | yaha.ai sign-in; the extension obtains and keeps its own key |
| Other services | all available | all kept, enable them in settings |

The changes live in a few files so the fork can follow upstream:

- `src/config/yaha.js`, `src/libs/yaha.js`, `src/libs/yahaSiteBridge.js`: site endpoints and account connection
- `src/builtin-plugins/yaha.js`: the built-in `Yaha` service
- `src/views/Popup/YahaAccountBar.js`: sign-in and quota bar in the popup
- everything else is defaults, names and icons

## Develop

```sh
pnpm install
pnpm build:chrome     # output in build/chrome; load it unpacked from chrome://extensions
pnpm build:firefox
```

Requires Node 20+ and pnpm 9. See [docs/DEVELOPER.md](docs/DEVELOPER.md).

## Privacy

- With the `Yaha` service, the text to translate is sent to yaha.ai and counted against your account's usage.
- The extension's key is stored only in this browser's extension storage; it is never synced or exported with settings.
- If you switch to another service, text goes to the provider you chose, not to yaha.ai.

## License

[GPL-3.0](LICENSE). Upstream code is copyright its authors; this fork's changes are released under GPL-3.0 as well.
