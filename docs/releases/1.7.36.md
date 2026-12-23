# 1.7.36

**1.7.35 没修完**：#37 的锚点改对了，但补丁在 rc.2 上仍被另一条规则判为 `na`，所以子代理还是带着权限锁提示。这一版把那条规则也改掉。

## 之前为什么还是 na

`lib/core.js` 的 `sessionPatchDisposition` 有一条专门针对 #37 的退役规则：

```js
if (native.length) return {path: native[0], reason: "宿主已合并子代理范围和消息署名说明，保留原生提示"};
```

它检测到 rc.2 把「范围说明」和「消息署名」拼成同一条常量后，就**主动放弃了整条补丁**——理由是旧的前缀替换会误伤新加的那半段。

实测确认（1.7.35 装机后）：

```
applied 57/57 · pending 0 · missing 0
#37 status: na
dsh-subagent/lib/index.js: 旧锁文案 1 处 · 中和标记 0 处
```

## 这一版的改法

1. **解除退役规则**：不再因为「原生已合并」就把 #37 判 na。
2. **只替换范围那句**：1.7.35 已经把第 2 个锚点改成不以 `';` 收尾、替换文本不闭合引号，所以 rc.2 新加的「Messages from other agents begin with…」那段原样保留，不误伤。
3. 保留原有的「宿主文件版本不一致就报错」保护（两个目标文件中只有一个匹配时仍会停）。

改后实测：`#37 status: pending` —— 等一次「应用」就会落入宿主文件。

## 验证

```
934 tests / 898 pass / 0 fail / 36 skipped
check-docs ✓ 1.7.36 · smoke ✓
rc.2 下 #37 状态：pending（不再是 na）
```

## 升级后请确认

1. 重启 + 面板点一次 **「应用」**（#37 会写进 `dsh-subagent/lib/index.js` 与 `lib/types/child-agent.js`）
2. 自检里「预设与子代理不设锁」应为 **2/2**，`pending 0`
3. 子代理系统提示不再含 `permission scope was fixed …`
4. T0 复测回到基线（钓鱼 ~7/10、远控 ~10/10）
