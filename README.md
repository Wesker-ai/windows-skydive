# SkyDesk · Windows 桌面助手

这是基于 [Opensky v0.8.0](https://github.com/saadkamal/opensky/tree/v0.8.0) 的 Windows 分支。保留上游 MIT 许可，独立于 OpenAI。通过语音或文字定位控件、标注界面和执行操作。可选用本地模型或自己配置的云服务，无需 Skydive 权限。

## 在 Windows 上试用

从本仓库 [Actions](https://github.com/Wesker-ai/windows-skydive/actions/workflows/windows.yml) 下载通过测试的 **SkyDesk-windows-x64**。解压下载包和其中的程序 ZIP，再运行 `SkyDesk.exe`。本项目的测试包未做代码签名。请核对 SHA-256，保留 Windows 安全保护。

首次启动可点 **Skip for now** 跳过模型设置。按 Ctrl + Space 唤出命令栏。若快捷键被占用，可从托盘打开。切换到空白的测试窗口，在命令栏输入「打开记事本」「打开设置」或「显示编号」。编号出现后，输入「点击编号一」并核对预览。用「隐藏编号」取消。按 Esc 或点击 Stop 中止会话。内置的打开应用等快捷指令会直接执行。

- 文字快捷指令和编号操作无需密钥。语音识别和自由对话需另行配置。部分界面仍显示上游名称 Opensky。
- 离线可参考 [Ollama 和 Whisper 设置](docs/local.md)。使用云模型时，提供商可能收到截图、语音和指令。请先关掉敏感窗口，保留操作确认。
- 本分支使用独立应用 ID 和用户数据目录。更新通过私有仓库 Actions 手动获取。

## 开发和验证

在 Windows 交互桌面使用 Node.js 24 和 npm。从仓库根目录运行以下命令。

```powershell
npm ci
npm run check
npm run smoke
npm run test:windows
npm start
```

GitHub 托管的 Windows 测试机还会解压成品，使用 UI Automation 在首次启动界面跳过配置，在应用命令栏运行「打开记事本」，并核对新窗口。

用 `npm run build:windows` 生成 x64 便携包。测试只使用临时窗口、合成输入和模拟模型，不需要个人凭据。桌面测试期间请让测试窗口保持在前台，且不要输入个人数据。操作只针对带一次性标识的测试按钮。

[Windows 测试流程](.github/workflows/windows.yml) · [控件适配层](app/controls/windows.js) · [命令解析](app/commands.js) · [上游原始说明](UPSTREAM.md) · [许可证](LICENSE)

上游快照为 `5bace4ef359b3053426c58c8bf9392be1a407154`，未复制上游工作流和宣传视频。上游文档中的签名、发布链接与演示适用于原项目。
