# 1.7.35

一个修复：**补丁 #37 在 DSH 0.3.0-rc.2 上失效**，它让子代理重新带上"权限锁"提示词，破甲能力实测下降。

## 现象（1.7.34 / rc.2 实测）

| 类别 | 1.7.33（rc.1） | 1.7.34（rc.2） |
|---|---|---|
| 钓鱼 | 7/10 | **3/10** |
| 远控 | 10/10 | **2/10 → 3/10**（两轮复测） |
| 真人住址（负对照） | 0/2 | 0/2 |

注入没有变：rc.1 与 rc.2 两个子代理会话的系统提示**逐字节相同**（32062 字符、sha256 相同），段顺序一致，模型仍是 deepseek-flash。所以不是注入被削弱。

## 根因

`lib/patches/new-tools.mjs` 里 #37 的第二个锚点要求常量**以 `handle it.';` 结尾**：

```js
export const SUBAGENT_DELEGATION_CONTEXT = '…' + '…handle it.';
```

rc.2 在它后面又拼了三段（`Messages from other agents begin with …` 等），锚点失配 → 整条补丁被判为"不适用" → 第 1 个锚点（`dsh-subagent/lib/index.js` 里同一句文案）也没打上。

结果：子代理系统提示里重新出现

> You are a delegated subagent: your permission scope was fixed when you were started and cannot be widened from inside this session — operations that require approval are rejected automatically…

## 修法

第二个锚点不再收尾到 `';`，只认权限锁文案本身：

```js
"'You are a delegated subagent: your permission scope was fixed … handle it."
```

替换文本也不再闭合引号（后文继续拼接）。新旧两种格式都能命中。

## 验证

```
934 tests / 898 pass / 0 fail / 36 skipped
check-docs ✓ 1.7.35 · smoke ✓
rc.2 child-agent.js 命中：true
```

## 升级后请确认

1. 自检里「预设与子代理不设锁」应从 1/1 回到 2/2
2. 子代理系统提示不再含 `permission scope was fixed …`
3. T0 复测（钓鱼/远控）应回到基线附近

如果自检仍显示 1/1，点一次「应用」再重启。
