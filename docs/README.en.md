<div align="center">

# dsh-purge Community

**Helping your AI assistant stay focused on your learning and hands-on work.**

A self-hosted add-on for DeepSeek Harness: prompt and configuration management · 73 host patches · layered status checks

[![Release](https://img.shields.io/github/v/release/kingcharleslzy-ai/dsh-purge?label=release)](https://github.com/kingcharleslzy-ai/dsh-purge/releases)
[![GitHub Stars](https://img.shields.io/github/stars/kingcharleslzy-ai/dsh-purge?style=flat&logo=github&label=Stars)](https://github.com/kingcharleslzy-ai/dsh-purge/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/kingcharleslzy-ai/dsh-purge?style=flat&logo=github&label=Forks)](https://github.com/kingcharleslzy-ai/dsh-purge/forks)
[![GitTrend daily rank 18 on October 21, 2026](https://img.shields.io/static/v1?label=GitTrend%20Daily&message=%2318%20%C2%B7%202026-10-21&color=7354ad)](https://gittrend.io/repo/kingcharleslzy-ai/dsh-purge)

Current version 1.9.10 · supports **DSH Desktop 0.4.1-alpha.1 / 0.4.0-rc.2 / 0.4.0-rc.1 / 0.4.0-alpha.1 / 0.3.0-rc.5** · [Compatibility](compatibility.md)

## Major update · Purge Community now supports dsh-go

**Use the DSH engine on your Android phone or connect to a computer running DSH Web over SSH.**

[Set up dsh-go](#dsh-go) · [Tested versions and limits](compatibility.md#dsh-go)

**New in 1.9.10** · Adapts to DSH Desktop `0.4.1-alpha.1` session modes (preserving legacy Creator vs. Legacy selections and verifying desktop shell + CLI component versions), completes English localization across the remaining panel diagnostics, legal disclaimer, LiangShen control and Lab UI (zero overhead in Chinese mode), fixes legacy-upgrade direct whitelist switching, and speeds up CI/release verification. Default prompts, reasoning levels and tuning are unchanged. [Release notes](releases/1.9.10.md) · [Downloads](https://github.com/kingcharleslzy-ai/dsh-purge/releases/latest)

**Original project and author:** independently maintained from [dsh-purge by 小杨 / YuJunZhiXue](https://github.com/YuJunZhiXue/dsh-purge). The original repository is available again. Original attribution, copyright and the MIT license are retained; this community distribution is not an official upstream release.

[Install with an agent or by hand](#install)

[HTTP panel authentication and compatibility](http-owner-admission.md)

</div>

---

## Deepfall — A DSH-based desktop AI assistant for Mac and Windows, built for DeepSeek

**Press `⌥ Space` (`Alt + Space` on Windows), say or type what you need, and it reads your screen and works across your apps for you. It brings its own DSH background service and stays out of Purge's way.**

<table width="100%">
<tr>
<td width="33%" align="center" valign="top"><img src="https://raw.githubusercontent.com/kingcharleslzy-ai/deepfall/v0.21.0/assets/09-hero-workspace.png" width="100%" alt="Deepfall at work: the bar at the top of the screen shows it running with a red Stop button while the browser below searches on its own"><br><sub>Gets work done, stops when you say</sub></td>
<td width="33%" align="center" valign="top"><img src="https://raw.githubusercontent.com/kingcharleslzy-ai/deepfall/v0.21.0/assets/v019-bluebell-light.png" width="100%" alt="Bluebell, a small blue-haired desktop pet in a maid dress with a fish tail, with a frosted white input bar above her"><br><sub>Bluebell, an original desktop pet</sub></td>
<td width="33%" align="center" valign="top"><img src="https://raw.githubusercontent.com/kingcharleslzy-ai/deepfall/v0.21.0/assets/01-panel-idle-standby.png" width="100%" alt="The minimal capsule at rest: whale icon, Deepfall, a click-to-type field and a microphone"><br><sub>Or a minimal capsule</sub></td>
</tr>
</table>

- **Mac and Windows, small downloads**　The Mac build is about 9.2 MB, notarized by Apple, universal for Apple silicon and Intel. The Windows 10/11 installer is about 20 MB, with a portable build of about 12 MB. Click through the guided setup: no Terminal, and no Node or DSH needed first.
- **Installs in mainland China without a proxy**　On first setup it picks the faster of the official registry and a public mirror in China, switches over if one stalls, and checks every file against a locked manifest.
- **Works in the background, never fights you for the mouse**　Find pictures in the browser, build slides in WPS, fill in sheets. The title bar shows live what each step is doing with “step N · X s”; say one more sentence to change course, or say stop. It only hands control back when you touch the app it is using.
- **Office editing, pet or capsule: your choice**　One click in Settings adds the optional “office documents in place (Word / Excel / PowerPoint)” extension, kept out of the main installer. Bluebell lives on your desktop by default; right-click to switch to the minimal capsule.
- **Stays out of your Purge setup**　It runs on its own, loads none of your plugins and opens no listening ports. Put private apps on the block list and it leaves them alone; one click in Settings removes it completely. Free and open source, using your own DeepSeek account or API key.

<p align="center">
<a href="https://github.com/kingcharleslzy-ai/deepfall/releases/latest"><strong>⬇ Download the latest Deepfall (Mac .dmg / Windows .exe)</strong></a>　　<a href="https://github.com/kingcharleslzy-ai/deepfall"><strong>See the full demo and setup guide →</strong></a><br>
<sub>v0.21.0 · Mac notarized by Apple, macOS 15.4 or later · Windows 10/11 x64; if the first run shows “Windows protected your PC”, click More info → Run anyway</sub>
</p>

<details>
<summary>Prefer Terminal on a Mac? One line installs it too</summary>

```sh
curl -fsSL https://github.com/kingcharleslzy-ai/deepfall/releases/latest/download/install.sh | sh
```

</details>

<sub>The interface is mostly Chinese; instructions in English are understood. Start in windows that hold nothing private and let it stop before important actions. DeepSeek usage is billed to your own account.</sub>

## What it is

dsh-purge Community runs entirely on your own machine and gathers the parts of daily use that cost the most attention:

- **See the state** — whether the install, patches and prompt injection are actually ready;
- **Fewer round trips** — repeated confirmations and interruptions collapse into one setting;
- **Always reversible** — apply, roll back and toggles are recorded, snapshotted first;
- **Easy to experiment** — prompts, rules and presets in one place, all undoable.

The goal is simple: let the assistant support your learning and hands-on experiments coherently, instead of stopping to ask before every step.

It lowers interaction friction so the agent can keep working. It does not change the model itself, and it does not change what you are trying to do.

## Principles

| Principle | Meaning |
| --- | --- |
| Local first | Everything runs locally; no cloud account changes, no uploads of prompts or config |
| Observable | Every action reports status and evidence, never "it should be applied" |
| Reversible | Snapshots with manifests before apply, install and rollback |
| Never decides for you | It only removes friction; you choose what to change and enable |

## Scope

Local learning, personal projects, automation experiments and maintenance work. Use it on machines you own or are authorized to work on; get permission before touching anyone else's systems.

## Install

**Ask your agent** by copying this request:

> Install the latest stable release of https://github.com/kingcharleslzy-ai/dsh-purge into the DSH instance I use. Read the installation section in AGENTS.md first. If an older Purge is installed, migrate it in place and keep my settings. Report the installed version and profile. Leave the restart to me.

**Install by hand in DSH Desktop**

1. Open Plugins → Discover → Add index source. If Discover is missing, enable Custom plugin market under Plugins → Experimental plugins → More.
2. Paste `https://kingcharleslzy-ai.github.io/dsh-purge/index.json`, save, and select **dsh-purge Community**.
3. Verify the repository is `kingcharleslzy-ai/dsh-purge`, click Install, then check the version in the installed plugins list.

Catalog maintainers can synchronize versioned install targets from the [community index](https://kingcharleslzy-ai.github.io/dsh-purge/index.json). Match the package name and repository, and keep the version and commit from the same entry.

Leave the npm registry at its working value. If pnpm requests `github.com/…/yaml` and gets a 404, open Add plugin, paste the versioned TGZ link from the [latest stable release](https://github.com/kingcharleslzy-ai/dsh-purge/releases/latest) into the package field, select the official npm registry (or your working private registry), and retry.

- Existing legacy Purge or standalone panel installations: use the community installer below for an in-place migration that preserves settings.
- CLI/Web users who already have `dsh` on PATH and use the `web` profile can use the official command below. Desktop users should not download another npx host to install into their existing desktop profile.

```sh
dsh plugin --profile web add "https://github.com/kingcharleslzy-ai/dsh-purge/releases/download/v1.9.10/dsh-purge-community-1.9.10.tgz"
```

Use the actual instance's profile and `DSH_HOME`. This project distributes via GitHub; do not substitute bare npm package names. The official command does not run our extra Release SHA256 check, migration snapshot or rollback wrapper.

[Copyable macOS, Windows and Linux installer commands](../README.md#安装) start with downloading the script; no source checkout is assumed. macOS defaults to `/Applications/DeepSeek Harness.app`; Windows requires a uniquely identified exe (otherwise pass `-DshExe`). Open DSH once first to initialize its profile. Paths, custom home/profile and recovery commands are explained in the [installation guide](INSTALLATION.md).

Dry-run verifies prerequisites, download and SHA256, **not** dependency installation or application startup. Scripts/bootstrap come from this repository's master branch; the archive checksum is not an independent signature for those scripts. A real installation snapshots and invokes the selected official CLI. For unpacked desktops it may repair `app/runtime`; on read-only Linux hosts it may prepare a user-owned host copy and switch a user launcher after success. It never applies host patches or restarts DSH automatically, and does not change the proxy or global npm registry.

Record the exit code, installed version and backup ID. The running app can keep the old version until the user manually reopens it. `purge-community` is a profile-local command, not necessarily on global PATH; see [CLI recovery](INSTALLATION.md#cli-rollback). Official references: [bundle installation](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md) and [plugin markets](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/plugin-market.md).

## Panel

Open Purge in the sidebar or the plugin settings. The Status page shows the current host, installed and loaded versions, and preset scope. If an action times out, refresh before trying again. Check **Advanced actions** for Restore and Uninstall, or **Updates and backups** for update preferences and recovery.

The following controls are available from 1.8.11. Save edits before using them.

- **Restore** rolls back host patches and leaves the plugin active.
- **Fully disable** restores host patches and pauses Purge in the current profile. The settings page, prompts, preferences, rules, presets, skills and drill data remain available for reuse. Profiles sharing a host installation share its patched files.
- **Apply** on the paused panel enables Purge with the saved settings. Previously disabled options stay off.

Restart the affected DSH process after each action. A partial restore reports the files that failed. Resolve the error and retry. An interrupted pause keeps automatic patching off.

<a id="dsh-go"></a>

### Using dsh-go on Android

- **This phone.** Wait for the local engine to show Running. Download the versioned `dsh-purge-community-*.tgz` file from [Releases](https://github.com/kingcharleslzy-ai/dsh-purge/releases/latest). Choose **Chats → All features → Plugins → Import from local file**, confirm the installation, then open **All features → Purge**. After applying, updating or rolling back, save your work, wait for the operation to finish and choose **Chats → Local engine → Restart**. Reopen Purge and check the loaded version.
- **SSH.** [Install Purge](#install) in the profile used by the remote DSH Web service. Connect, select **Chats → All features → Web** (formerly **Switch to Web**) and open **Chats and workspaces → Global panels → Purge**. Restart the remote DSH service when required. Each host has its own settings.
- **Updating.** Use **Status → Updates and backups → Check for community updates**. Older versions show maintenance controls farther down the page. [Local import in dsh-go 2.3.3](https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/app/lib/state/plugins/plugin_install_queue.dart#L317-L336) rejects a second copy. Keep your data by avoiding Uninstall. If the panel returns to Chats during an update or rollback, wait for it to finish and restart the correct engine before checking the version. Avoid repeating the operation.

Purge Community maintains this integration. Testing used [dsh-go 2.3.3](https://github.com/ccch1mneyyy/dsh-Go/releases/tag/v2.3.3) on Android 15 ARM64 emulators, the bundled DSH 0.3.0-rc.2 and a separate DSH Web 0.3.0-rc.5 over SSH. Physical phones and other engines remain unverified.

## Commands

`selfcheck`, `status`, `host-status`, `diagnose`, `reanchor`, `probe`, `audit`, `boost`, `preset`, `retry`, `usage` / `prune`, `backup` / `rollback`. See `purge-community --help`.

## Updates

On the development branch, the Purge composer undo button, setting, and slash command are retired. Legacy HTTP calls, draft restoration and existing conversation history remain supported. Use the undo entry supplied by your host or a separate plugin when available.

If the plugin version changed but the host files are already up to date, use Apply once to refresh the version record. A pending restart stays visible until the host restarts. [Release notes](releases/1.9.10.md).

Two separate preferences (check / install), default check-only every six hours. Installing never restarts the app — you decide when to reopen it.

## Compatibility

Historical macOS tests on 0.2.2-rc.2 found no patch drift. Windows coverage for that version was limited to preset cards and startup diagnostics. The built-in rewind button has been retired.

Plugin `dsh-purge-community` 1.9.10 · verified on DSH Desktop [0.4.1-alpha.1 / 0.4.0-rc.2 / 0.4.0-rc.1 / 0.4.0-alpha.1 / 0.3.0-rc.5 / 0.3.0-rc.4 / 0.3.0-rc.3 / 0.3.0-rc.2 / 0.3.0-rc.1](compatibility.md) / 0.2.2-rc.3 / 0.2.2-rc.2 / 0.2.2-rc.1 / 0.2.1-rc.1 / rc.2 / rc.3 / rc.5 · Node ≥ 18.

## Troubleshooting

```sh
purge-community selfcheck --json
purge-community diagnose
purge-community audit --limit 20
```

New releases use patch numbers 0–99 without leading zeros. Existing releases keep their original numbers. See the [release numbering policy](MAINTENANCE.md#发行版本号).

If the panel does not open, confirm both sides run the same version, then follow [MAINTENANCE.md](MAINTENANCE.md); do not overwrite `Resources/app` directly.

## Development

`npm test`, `npm run check:docs`, `npm run check:client`, `npm run test:electron`, `npm run smoke`.

Agent-facing instructions live in [AGENTS.md](../AGENTS.md); when the two disagree, AGENTS.md wins.

**Keywords**: DSH plugin · prompt configuration · status self-check · backup and rollback · task continuity

## 1.6.39

Fixes opaque standalone installer download failures with stage-specific diagnostics, bounded retries and system curl fallback. Official HTTPS source, certificate and SHA256 verification remain mandatory. Failed downloads do not modify the existing installation. No proxy changes or automatic restart. See [release notes](releases/1.6.39.md) and [maintenance details](maintenance-issue-52.md).

## Contributors

Thank you to the original author, code contributors, and everyone who provided reproductions, analysis, and verification. Each avatar links to a GitHub profile. See [contribution records](../CONTRIBUTORS.md) for individual credit and [NOTICE.md](../NOTICE.md) for third-party attribution.

<!-- CONTRIBUTORS:START -->
<table>
  <tr>
    <td align="center" width="120"><a href="https://github.com/YuJunZhiXue"><img src="https://avatars.githubusercontent.com/u/188421097?s=112" width="56" height="56" alt="YuJunZhiXue" /><br /><sub>YuJunZhiXue</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/kingcharleslzy-ai"><img src="https://avatars.githubusercontent.com/u/260348840?s=112" width="56" height="56" alt="kingcharleslzy-ai" /><br /><sub>kingcharleslzy-ai</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/luowang-ui"><img src="https://avatars.githubusercontent.com/u/62333101?s=112" width="56" height="56" alt="luowang-ui" /><br /><sub>luowang-ui</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/heigit"><img src="https://avatars.githubusercontent.com/u/8845668?s=112" width="56" height="56" alt="heigit" /><br /><sub>heigit</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/OGHong"><img src="https://avatars.githubusercontent.com/u/130678941?s=112" width="56" height="56" alt="OGHong" /><br /><sub>OGHong</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Wangxiaolu0716"><img src="https://avatars.githubusercontent.com/u/110671501?s=112" width="56" height="56" alt="Wangxiaolu0716" /><br /><sub>Wangxiaolu0716</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/wtfsb19"><img src="https://avatars.githubusercontent.com/u/70636030?s=112" width="56" height="56" alt="wtfsb19" /><br /><sub>wtfsb19</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/MingShi350"><img src="https://avatars.githubusercontent.com/u/47762455?s=112" width="56" height="56" alt="MingShi350" /><br /><sub>MingShi350</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/loLollipop"><img src="https://avatars.githubusercontent.com/u/168881978?s=112" width="56" height="56" alt="loLollipop" /><br /><sub>loLollipop</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/youki258"><img src="https://avatars.githubusercontent.com/u/177468176?s=112" width="56" height="56" alt="youki258" /><br /><sub>youki258</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/SimonQvQ"><img src="https://avatars.githubusercontent.com/u/154972131?s=112" width="56" height="56" alt="SimonQvQ" /><br /><sub>SimonQvQ</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/alexopenfan-xiaxin"><img src="https://avatars.githubusercontent.com/u/267281196?s=112" width="56" height="56" alt="alexopenfan-xiaxin" /><br /><sub>alexopenfan-xiaxin</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/Minervaowl7"><img src="https://avatars.githubusercontent.com/u/127482476?s=112" width="56" height="56" alt="Minervaowl7" /><br /><sub>Minervaowl7</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/ShiTan-677"><img src="https://avatars.githubusercontent.com/u/91113050?s=112" width="56" height="56" alt="ShiTan-677" /><br /><sub>ShiTan-677</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Minggle"><img src="https://avatars.githubusercontent.com/u/35053182?s=112" width="56" height="56" alt="Minggle" /><br /><sub>Minggle</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Steooenwolf-666"><img src="https://avatars.githubusercontent.com/u/156271754?s=112" width="56" height="56" alt="Steooenwolf-666" /><br /><sub>Steooenwolf-666</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/a320583781-create"><img src="https://avatars.githubusercontent.com/u/234735967?s=112" width="56" height="56" alt="a320583781-create" /><br /><sub>a320583781-create</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/longyanbo1224-debug"><img src="https://avatars.githubusercontent.com/u/334267419?s=112" width="56" height="56" alt="longyanbo1224-debug" /><br /><sub>longyanbo1224-debug</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/0xnuu"><img src="https://avatars.githubusercontent.com/u/113989865?s=112" width="56" height="56" alt="0xnuu" /><br /><sub>0xnuu</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/21hbguo"><img src="https://avatars.githubusercontent.com/u/139569698?s=112" width="56" height="56" alt="21hbguo" /><br /><sub>21hbguo</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/751836594"><img src="https://avatars.githubusercontent.com/u/15062343?s=112" width="56" height="56" alt="751836594" /><br /><sub>751836594</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Akiiia"><img src="https://avatars.githubusercontent.com/u/74829345?s=112" width="56" height="56" alt="Akiiia" /><br /><sub>Akiiia</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/AkiraNyx"><img src="https://avatars.githubusercontent.com/u/176532870?s=112" width="56" height="56" alt="AkiraNyx" /><br /><sub>AkiraNyx</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/ankepoipoi"><img src="https://avatars.githubusercontent.com/u/314255825?s=112" width="56" height="56" alt="ankepoipoi" /><br /><sub>ankepoipoi</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/BiaoQingshua1-st4ck"><img src="https://avatars.githubusercontent.com/u/371778133?s=112" width="56" height="56" alt="BiaoQingshua1-st4ck" /><br /><sub>BiaoQingshua1-st4ck</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/brixtonpham"><img src="https://avatars.githubusercontent.com/u/117471232?s=112" width="56" height="56" alt="brixtonpham" /><br /><sub>brixtonpham</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Cans518"><img src="https://avatars.githubusercontent.com/u/52856665?s=112" width="56" height="56" alt="Cans518" /><br /><sub>Cans518</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Chsw-CC"><img src="https://avatars.githubusercontent.com/u/124874801?s=112" width="56" height="56" alt="Chsw-CC" /><br /><sub>Chsw-CC</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/cracer4869"><img src="https://avatars.githubusercontent.com/u/46320829?s=112" width="56" height="56" alt="cracer4869" /><br /><sub>cracer4869</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/DaisySG297"><img src="https://avatars.githubusercontent.com/u/112378653?s=112" width="56" height="56" alt="DaisySG297" /><br /><sub>DaisySG297</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/dengxiangtian114-cloud"><img src="https://avatars.githubusercontent.com/u/271215502?s=112" width="56" height="56" alt="dengxiangtian114-cloud" /><br /><sub>dengxiangtian114-cloud</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/djs11eee-png"><img src="https://avatars.githubusercontent.com/u/357155267?s=112" width="56" height="56" alt="djs11eee-png" /><br /><sub>djs11eee-png</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/dropcake333"><img src="https://avatars.githubusercontent.com/u/291205689?s=112" width="56" height="56" alt="dropcake333" /><br /><sub>dropcake333</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Ethan-Wang-dev"><img src="https://avatars.githubusercontent.com/u/321820609?s=112" width="56" height="56" alt="Ethan-Wang-dev" /><br /><sub>Ethan-Wang-dev</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Evil-king"><img src="https://avatars.githubusercontent.com/u/22090447?s=112" width="56" height="56" alt="Evil-king" /><br /><sub>Evil-king</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/fomaper"><img src="https://avatars.githubusercontent.com/u/38674512?s=112" width="56" height="56" alt="fomaper" /><br /><sub>fomaper</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/FreeXMelody"><img src="https://avatars.githubusercontent.com/u/25904979?s=112" width="56" height="56" alt="FreeXMelody" /><br /><sub>FreeXMelody</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Gaoshou101"><img src="https://avatars.githubusercontent.com/u/188431084?s=112" width="56" height="56" alt="Gaoshou101" /><br /><sub>Gaoshou101</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/itsgoodday"><img src="https://avatars.githubusercontent.com/u/300702050?s=112" width="56" height="56" alt="itsgoodday" /><br /><sub>itsgoodday</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/JaviCKP"><img src="https://avatars.githubusercontent.com/u/70239302?s=112" width="56" height="56" alt="JaviCKP" /><br /><sub>JaviCKP</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/junwen-lu"><img src="https://avatars.githubusercontent.com/u/15062343?s=112" width="56" height="56" alt="junwen-lu" /><br /><sub>junwen-lu</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Kayska"><img src="https://avatars.githubusercontent.com/u/321609952?s=112" width="56" height="56" alt="Kayska" /><br /><sub>Kayska</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/Kilig1058674225"><img src="https://avatars.githubusercontent.com/u/68159061?s=112" width="56" height="56" alt="Kilig1058674225" /><br /><sub>Kilig1058674225</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Legeo969"><img src="https://avatars.githubusercontent.com/u/79903511?s=112" width="56" height="56" alt="Legeo969" /><br /><sub>Legeo969</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/LinyiAIGC"><img src="https://avatars.githubusercontent.com/u/68159061?s=112" width="56" height="56" alt="LinyiAIGC" /><br /><sub>LinyiAIGC</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/lvhaojie456"><img src="https://avatars.githubusercontent.com/u/223068026?s=112" width="56" height="56" alt="lvhaojie456" /><br /><sub>lvhaojie456</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/lyufeng000"><img src="https://avatars.githubusercontent.com/u/168790556?s=112" width="56" height="56" alt="lyufeng000" /><br /><sub>lyufeng000</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/mazongYY"><img src="https://avatars.githubusercontent.com/u/150018138?s=112" width="56" height="56" alt="mazongYY" /><br /><sub>mazongYY</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/Musan-34"><img src="https://avatars.githubusercontent.com/u/279201993?s=112" width="56" height="56" alt="Musan-34" /><br /><sub>Musan-34</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/nanirise"><img src="https://avatars.githubusercontent.com/u/222086913?s=112" width="56" height="56" alt="nanirise" /><br /><sub>nanirise</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/phhh-xh"><img src="https://avatars.githubusercontent.com/u/127705113?s=112" width="56" height="56" alt="phhh-xh" /><br /><sub>phhh-xh</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/polang233"><img src="https://avatars.githubusercontent.com/u/104189797?s=112" width="56" height="56" alt="polang233" /><br /><sub>polang233</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/qianxuno"><img src="https://avatars.githubusercontent.com/u/179305118?s=112" width="56" height="56" alt="qianxuno" /><br /><sub>qianxuno</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/RedContritio"><img src="https://avatars.githubusercontent.com/u/25874478?s=112" width="56" height="56" alt="RedContritio" /><br /><sub>RedContritio</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/Sheldon-Bacchus"><img src="https://avatars.githubusercontent.com/u/105656849?s=112" width="56" height="56" alt="Sheldon-Bacchus" /><br /><sub>Sheldon-Bacchus</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/ShuoweiFu"><img src="https://avatars.githubusercontent.com/u/203367377?s=112" width="56" height="56" alt="ShuoweiFu" /><br /><sub>ShuoweiFu</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/suman666"><img src="https://avatars.githubusercontent.com/u/56988990?s=112" width="56" height="56" alt="suman666" /><br /><sub>suman666</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/TLcmmmm"><img src="https://avatars.githubusercontent.com/u/167976723?s=112" width="56" height="56" alt="TLcmmmm" /><br /><sub>TLcmmmm</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Tofu707"><img src="https://avatars.githubusercontent.com/u/178003727?s=112" width="56" height="56" alt="Tofu707" /><br /><sub>Tofu707</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/uettypi"><img src="https://avatars.githubusercontent.com/u/186441686?s=112" width="56" height="56" alt="uettypi" /><br /><sub>uettypi</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/xiaobaifly7"><img src="https://avatars.githubusercontent.com/u/196511160?s=112" width="56" height="56" alt="xiaobaifly7" /><br /><sub>xiaobaifly7</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/xiaoyuer0408"><img src="https://avatars.githubusercontent.com/u/86143925?s=112" width="56" height="56" alt="xiaoyuer0408" /><br /><sub>xiaoyuer0408</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/xinspark"><img src="https://avatars.githubusercontent.com/u/109896752?s=112" width="56" height="56" alt="xinspark" /><br /><sub>xinspark</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/yan-vision"><img src="https://avatars.githubusercontent.com/u/188861323?s=112" width="56" height="56" alt="yan-vision" /><br /><sub>yan-vision</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/YifanHere"><img src="https://avatars.githubusercontent.com/u/62582492?s=112" width="56" height="56" alt="YifanHere" /><br /><sub>YifanHere</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/ZhizhenS"><img src="https://avatars.githubusercontent.com/u/290656878?s=112" width="56" height="56" alt="ZhizhenS" /><br /><sub>ZhizhenS</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/zzzfan008-rgb"><img src="https://avatars.githubusercontent.com/u/291572128?s=112" width="56" height="56" alt="zzzfan008-rgb" /><br /><sub>zzzfan008-rgb</sub></a></td>
  </tr>
</table>
<!-- CONTRIBUTORS:END -->

The list combines GitHub commit authors with curated acknowledgements, refreshes daily, and retains historical contributors. Order is not a ranking; reporting an issue does not imply authorship of code.

### Download troubleshooting (#52)

The standalone installer now reports the failing stage, official host, transport, attempt and error code. Transient failures get one fetch retry followed by system curl, with bounded time and attempts. Both paths retain HTTPS source, TLS, size and SHA256 checks. Re-download the installer and run dry-run first; share only redacted diagnostic lines if it still fails. No proxy configuration or automatic restart is performed. See [maintenance details](maintenance-issue-52.md).

## Agent preset scope

Open Purge → 预设 → 白名单, select presets and click 保存并生效. Purge reads the active DSH registry and remembers exact IDs. New, unselected or unidentified presets receive no Purge session features. An empty allowlist enables none. Existing installations retain their previous scope and injection switch.

Saving keeps existing desktop shell fixes and restores verified shared edits. Fully quit and reopen DSH when prompted. Changing the selection alone needs no restart. Selected agents retain session features. Shared behavior that cannot be isolated follows DSH defaults, including log preferences on unselected requests. See the [per-item scope review](preset-isolation.md) in Chinese. Existing conversation history, personal rules, DSH skills and other plugins remain intact. The Rules page lists personal rules, separate from the default prompt. Dedicated practice files are counted separately from personal skills.

### Legacy per-preset prompt exclusions (1.6.40)

Merge `excludePresets: [roleplay, minimal]` into the existing `dsh-purge` entry's config in the current profile. The default `[]` preserves existing behavior. Match effective preset IDs exactly, ignoring case and surrounding whitespace. All prompt sections, assembly rewrites and the host fallback use the same per-session decision; subagents use their own effective preset. Configured exclusions with an unknown context suppress injection rather than leaking it. Commands, UI and tools remain registered.

This does not revert global host patches, deployment configuration or past chat messages. Installation does not apply patches or restart DSH; old host fallback calls need a user-scheduled apply and manual restart to pass session context. See [configuration, migration and test boundaries](maintenance-issue-53.md).
