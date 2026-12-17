const test = require("node:test");
const assert = require("node:assert/strict");
const { local } = require("../app/commands");

test("Windows resolves exact Chinese desktop shortcuts without a model", () => {
  for (const [input, text] of [
    ["打开记事本。", "notepad"],
    ["打開 記事本", "notepad"],
    ["开启文件资源管理器", "files"],
    ["打開檔案總管", "files"],
    ["打开设置", "settings"],
    ["打開下載資料夾！", "downloads"],
  ]) {
    assert.deepEqual(local(input, "auto", "win32"), { action: "open", text });
  }
});

test("local opening never guesses from extra text or another platform", () => {
  for (const input of [
    "不要打开记事本",
    "打开记事本并输入内容",
    "打开设置？",
    "打开记事本\n打开设置",
    "打开未知程序",
  ]) {
    assert.equal(local(input, "zh-Hans", "win32"), undefined);
  }
  assert.equal(local("打开记事本", "en", "win32"), undefined);
  assert.equal(local("打开记事本", "auto", "darwin"), undefined);
});
