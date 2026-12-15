// dsh-tui is an attached terminal process. Host patches load on the next start;
// the plugin must not spawn a Web server or claim an automatic restart.

export function restartNote() {
  return "请退出并重新打开 dsh-tui，让宿主加载补丁；当前终端界面不会自动重启。";
}

export function scheduleRestart() {
  return { deferred: true, error: restartNote(), note: restartNote(), restarting: false };
}

export function scheduleCleanupRestart() {
  return { deferred: true, error: restartNote(), note: restartNote(), restarting: false };
}
