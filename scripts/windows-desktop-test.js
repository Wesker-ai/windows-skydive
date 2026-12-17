// Run in an interactive Windows session. The only eligible action is an
// InvokePattern call on a disposable button with a fresh random caption.
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const { join } = require("node:path");
const { setTimeout: wait } = require("node:timers/promises");
const { platformAccess } = require("../app/controls/platform");
const { numberCommand } = require("../app/controls/numbers");

// Letters only: the privacy filter rejects long runs of digits in labels.
const nonce = Array.from(randomBytes(12), (b) =>
  String.fromCharCode(65 + (b % 26)),
).join("");
const label = "SkyDesk " + nonce;
const fixture = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
$win = New-Object System.Windows.Window
$win.Title = 'SkyDesk UI Automation test'
$win.Width = 420
$win.Height = 260
$win.WindowStartupLocation = 'CenterScreen'
$win.Topmost = $true
$stack = New-Object System.Windows.Controls.StackPanel
$win.Content = $stack
$button = New-Object System.Windows.Controls.Button
$button.Content = $env:SKYDESK_FIXTURE
$button.Height = 70
$button.Margin = '20'
$stack.Children.Add($button) | Out-Null
$disabled = New-Object System.Windows.Controls.Button
$disabled.Content = 'Unavailable control'
$disabled.IsEnabled = $false
$stack.Children.Add($disabled) | Out-Null
$secret = New-Object System.Windows.Controls.PasswordBox
$secret.Password = 'synthetic-value'
$stack.Children.Add($secret) | Out-Null
$button.Add_Click({
  $button.Content = 'Confirmed'
  [Console]::WriteLine('clicked')
})
$win.Add_ContentRendered({
  $win.Activate() | Out-Null
  $button.Focus() | Out-Null
  [Console]::WriteLine('ready')
})
$win.ShowDialog() | Out-Null
`;

async function main() {
  assert.equal(process.platform, "win32", "Use an interactive Windows desktop");
  const access = platformAccess();
  const child = spawn(
    join(
      process.env.SystemRoot,
      "System32/WindowsPowerShell/v1.0/powershell.exe",
    ),
    ["-NoLogo", "-NoProfile", "-NonInteractive", "-STA", "-Command", fixture],
    {
      windowsHide: true,
      stdio: ["ignore", "pipe", "inherit"],
      env: { ...process.env, SKYDESK_FIXTURE: label },
    },
  );
  let output = "";
  child.stdout.setEncoding("utf8").on("data", (data) => (output += data));
  async function until(text) {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (output.includes(text)) return;
      assert.equal(child.exitCode, null, "Fixture closed before " + text);
      await wait(100);
    }
    throw Error("Test window timed out waiting for " + text);
  }

  try {
    await until("ready");
    let snapshot, button;
    for (let attempt = 0; attempt < 4 && !button; attempt++) {
      await wait(250);
      snapshot = await access.run("snapshot");
      button = snapshot?.controls.find(
        (control) => control.role === "button" && control.name === label,
      );
    }
    assert.ok(
      button,
      "Could not locate the disposable WPF button in the foreground",
    );
    assert.equal(numberCommand("显示编号", false, "zh-Hans"), "show");
    assert.ok(
      !snapshot.controls.some((item) => item.name === "Unavailable control"),
    );
    assert.ok(!JSON.stringify(snapshot).includes("synthetic-value"));
    console.log(
      "PASS · UI Automation located the fixture and omitted disabled and password controls",
    );
    const target = { window: snapshot.window, control: button };
    assert.equal(await access.run("matches", target), true);
    let checked = false;
    const cancelled = await access.run("press", {
      ...target,
      check: () => {
        checked = true;
        return false;
      },
    });
    assert.equal(checked, true);
    assert.equal(cancelled, false);
    assert.ok(!output.includes("clicked"));
    console.log("PASS · Cancelling a pending operation prevented invocation");
    assert.equal(
      await access.run("press", { ...target, check: () => true }),
      true,
    );
    await until("clicked");
    assert.equal(await access.run("matches", target), false);
    const current = await access.run("snapshot");
    assert.equal(current?.window, target.window);
    assert.ok(current.controls.some((item) => item.name === "Confirmed"));
    assert.equal(output.match(/clicked/g)?.length, 1);
    console.log(
      "PASS · One confirmed click changed the UI and invalidated the stale target",
    );
  } finally {
    access.close();
    if (child.exitCode === null) child.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
