# Contributing to SkyDesk

[Open an issue](https://github.com/Wesker-ai/windows-skydive/issues/new) for this Windows fork. Include the SkyDesk version, Windows build, display scaling, steps to reproduce and expected behavior. Use sample data. See [security and privacy](SECURITY.md) before sharing logs.

## Run a local copy

Fork the repository, clone your fork and run these commands with Node.js 24 and npm.

```sh
npm ci
npm run check
npm run smoke
npm run test:windows
npm start
```

Run the Windows desktop test in an interactive session with the test window in front. It locates a disposable button, cancels one action and verifies a single confirmed click.

The smoke test opens real windows in an isolated profile. It uses a simulated screen and makes no model calls. Run it in a graphical session or use `xvfb-run -a npm run smoke` on a Linux CI host.

On GNOME with Wayland, also run `npm run test:gnome` after changing screen sharing. It opens the real app, asks for GNOME’s permission once and checks that sharing ends on Stop, after the permission check and when you stop while GNOME is still opening. It only draws a label and makes no model calls.

Two optional tests contact providers. `npm run test:chatgpt` sends a fixed question and the bundled icon through your signed-in Codex account and uses some of your allowance. The [Gemini Live test](docs/latency.md#run-it-yourself) sends a changing test image, simulates desktop actions and may incur API charges.

## Find your way around

| Area | Start here |
| --- | --- |
| Command recognition, tool contract and batch validation | [commands.js](app/commands.js) |
| Window lifecycle, interruption and action execution | [main.js](app/main.js) |
| Desktop drivers | [native.js](app/native.js) and [linux.js](app/linux.js) |
| Renderer and trusted bridge | [bar.js](app/bar.js) and [preload.js](app/preload.js) |
| Audio and speech boundaries | [audio.js](app/audio.js) and [speech.js](app/speech.js) |
| Model sessions | [gemini.js](app/gemini.js), [gemini-wire.js](app/gemini-wire.js), [codex.js](app/codex.js), [realtime.js](app/realtime.js), [local-vision.js](app/local-vision.js), [minicpm.js](app/minicpm.js) and [openrouter.js](app/openrouter.js) |
| Setup and provider selection | [setup.js](app/setup.js), [providers.js](app/providers.js) and [permissions.js](app/permissions.js) |
| Icons and banner | Edit the SVG files, then run `npm run assets` |

## Before opening a pull request

- Describe what changed, which OS you tried it on and what you couldn’t test. Call out new dependencies, permissions and network destinations.
- Keep built-in commands independent of the model. If you measured a speedup, include the machine, sample count, timing boundaries and whether the app or model connection was already running.
- Validate the whole batch before acting on the desktop. Check for cancellation after asynchronous work. Never pass a model-generated command to a shell.
- Keep credentials in the main process. Use synthetic images, simulated connections and harmless sample text in tests.
- Run `npx prettier --write app scripts test package.json` and `npm run check`. For packaging changes, also run `npm run pack` and inspect the unpacked app.

## Package and verify the Windows build

Use Node.js 24 on Windows x64 and run `npm run build:windows` from a clean checkout. The build compares packaged sources with the checkout and checks for missing native modules and unexpected files.

The [Windows workflow](.github/workflows/windows.yml) also launches the extracted executable on a disposable desktop and verifies that the Chinese command 打开记事本 opens Notepad. Keep credentials out of the repository and test fixtures. The preview ZIP is unsigned. The upstream signing scripts refer to the upstream publisher.

Contributions are accepted under the [MIT license](LICENSE). This project retains the attribution to Saad Kamal and Opensky contributors.
