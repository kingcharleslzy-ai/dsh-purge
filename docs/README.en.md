<div align="center">

# dsh-purge Community

**Helping your AI assistant stay focused on your learning and hands-on work.**

A self-hosted add-on for DeepSeek Harness (known in the community as a 破甲 / "jailbreak" plugin) · 73 host patches · layer-by-layer self-check · full-page sidebar panel

[![Release](https://img.shields.io/github/v/release/kingcharleslzy-ai/dsh-purge?label=release)](https://github.com/kingcharleslzy-ai/dsh-purge/releases)
[![Checks](https://github.com/kingcharleslzy-ai/dsh-purge/actions/workflows/community.yml/badge.svg)](https://github.com/kingcharleslzy-ai/dsh-purge/actions/workflows/community.yml)
[![GitHub Stars](https://img.shields.io/github/stars/kingcharleslzy-ai/dsh-purge?style=flat&logo=github&label=Stars)](https://github.com/kingcharleslzy-ai/dsh-purge/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/kingcharleslzy-ai/dsh-purge?style=flat&logo=github&label=Forks)](https://github.com/kingcharleslzy-ai/dsh-purge/forks)
[![GitTrend daily rank 18 on October 21, 2026](https://img.shields.io/static/v1?label=GitTrend%20Daily&message=%2318%20%C2%B7%202026-10-21&color=7354ad)](https://gittrend.io/repo/kingcharleslzy-ai/dsh-purge)

Current version 1.7.33 · targets **DSH Desktop 0.3.0-rc.1** · declared compatible with 0.2.2-rc.1 / rc.2 / rc.3 and 0.2.1-rc.1 / rc.2 / rc.3 / rc.5 (see [Compatibility](#compatibility) for verification scope and caveats) · [简体中文](../README.md)

1.7.33 isolates the Windows upgrade guard from cached modules, separates handoff timeouts from failed probes, judges patch #18 by result, keeps the Windows runtime outside the unpacked app link, and retries the macOS exit probe once when it is inconclusive. See the [release notes](https://github.com/kingcharleslzy-ai/dsh-purge/releases/tag/v1.7.33).

**Original project and author:** 小杨 / YuJunZhiXue is the attribution of the historical upstream dsh-purge. This repository independently maintains the community edition, retaining upstream copyright and the MIT license. Historical attribution does not verify the identity of any GitHub account currently using the same name. See [NOTICE.md](../NOTICE.md) and [LICENSE](../LICENSE).

[Install with an agent or by hand](#install) · [Capabilities](#capabilities) · [Updates](#updates) · [Compatibility](#compatibility) · [Troubleshooting](#troubleshooting)

[HTTP panel authentication and compatibility](http-owner-admission.md)

**Host scope** Official Desktop and Web are supported. TUI and headless have no dedicated adaptation; file-based self-check cannot confirm preset registration in a session or the restart target. With multiple profiles, check the profile and host directory actually in use. For third-party clients, record the shell version and the kernel version separately: the same kernel can still ship a different updater and plugin panel.

</div>

---

## Companion plugin · [DSH-Spicy](https://github.com/kingcharleslzy-ai/DSH-Spicy)

**An NSFW content-creation plugin built to work with Purge**

Use Qwen Image 2.1 to create portraits and illustrations of fictional adults, adjusting the look with reference images, LoRA or masks. Pick a portrait and let MiniMax H3 shoot it as a shot with sound, or have an Agent storyboard, review shot by shot, and edit a complete adult short film. Image and video models can run on your own machine or GPU server.

[Open the DSH-Spicy GitHub repository](https://github.com/kingcharleslzy-ai/DSH-Spicy)

## What it is

dsh-purge Community is a Harness add-on that runs on your own machine. It brings the most attention-draining parts of daily use into one place, with checkable evidence for every step:

- **See the state** — whether the install, patches and prompt injection are actually ready; `selfcheck` or the panel reports layer by layer;
- **One place to manage things** — host patches, prompt injection, presets and skills are configured together and switched on demand;
- **Always reversible** — apply, install and roll back take snapshots first and write to the audit log;
- **Less interruption** — host patches, the boost section and optional refusal retry help the assistant keep supporting your learning and hands-on experiments coherently.

People usually call this a 破甲 ("armor-breaking") or unrestricted-mode plugin: it lowers interaction friction so the agent can keep working. It does not change the model itself, and it does not change what you are trying to do.

> **Permission boundary (since 1.7.24):** this plugin no longer ships permission, sandbox or approval host patches and no longer rewrites those boundaries. They are owned by DSH's own configuration and the permission you choose for a session. Purge handles prompt injection, behavioural host patches, diagnostics and backup/restore. The "current profile's permission choice" row in `selfcheck` is read-only evidence; it never edits your settings.

### Capabilities

| Module | What it does | Where to use it |
| --- | --- | --- |
| **Host patches** | 73 patches covering prompt fidelity, tool and turn continuity and related behaviour; per-patch status, anchor-drift diagnosis and local re-anchoring. The context-management patches (#18 duplicate-call reminder, #19 tool-result trimming) are off by default and can be enabled manually | Panel "Status", `selfcheck`, `diagnose`, `reanchor`, `patches` |
| **Prompt injection** | `$DSH_HOME/prompt-inject.md` joins every system-prompt assembly as the `dsh-purge` section; the `enabled` master switch plus `excludePresets` / `excludeSessions` / `layers` give precise control | Panel "Prompt → Injection & layers", `inject` |
| **Boost and probe** | The `boost` section is on by default and placed first in the system prompt (`order` `-50000`; override with `PURGE_BOOST_ORDER` or `$DSH_HOME/dsh-purge/boost-order.json`). `probe new` creates a probe to prove injection reaches the model | Panel, `boost [on\|off]`, `probe [new]` |
| **Refusal retry** | `refusalRetry` is off by default; when enabled, a refusal/evasion signature triggers automatic retries with escalating prompt adjustments. `refusalDecompose` is on by default and asks for the smallest deliverable after repeated refusals | `retry [on\|off]`, `retry decompose [on\|off]` |
| **Presets and skills** | Writes and registers the `unrestricted` preset for the new-session dropdown; legacy custom presets carrying `toolFilter` are backed up and migrated to native sub-presets; the Skills page manages the DSH skill catalog and imports skill archives (ZIP / TAR / TGZ) | `preset [status\|install]`, panel "Skills" |
| **Backup and rollback** | Snapshots before apply, install and rollback (`manifest.json` + checksum manifest); roll back the plugin by `backup_id`, inspect and prune backup usage | Panel "Status" maintenance area, `backup`, `rollback <id>`, `usage` / `prune` |
| **Self-check** | Usually 20 layers of evidence: 17 host-patch layers plus runtime injection, the current profile's permission choice (read-only) and host layout. Conditional layers are added only for legacy-permission migration or missing required target files (up to 22). States: `ok` / `pending` / `inferred` / `unknown` / `broken` | `selfcheck [--json]`, panel "Status" |

### Granular injection control (since 1.7.20 / 1.7.24)

Prompt injection can be edited directly in the panel under "Prompt → Injection & layers". Saving goes through the host's official `configEditor`, which validates, persists and coordinates reloads; only whitelisted fields are written and the rest of your configuration is left untouched. Every field is optional and the defaults preserve existing behaviour:

- `enabled` — master switch. `false` suppresses every Purge section, while the panel and your saved settings stay available so you can turn it back on;
- `excludePresets` — exclude by preset ID (case-insensitive, surrounding whitespace ignored), e.g. `[roleplay, minimal]`. Sub-agents are judged by their own effective preset;
- `excludeSessions` — exclude by exact session ID (case-sensitive); a hit disables all three layers for that session;
- `layers.main` / `layers.boost` / `layers.protocol` — switch the main injection, boost section and capability protocol separately; an omitted layer counts as on.

Exclusion only removes Purge's own sections. It leaves the host persona, workspace rules, tools and commands intact, and does not revert global host patches or past messages. For examples, evaluation order and boundaries see [Excluding by session and disabling by layer](granular-injection.md) (Chinese); for background on per-preset exclusion see [per-preset exclusion notes](maintenance-issue-53.md) (Chinese).

## Principles

| Principle | Meaning |
| --- | --- |
| Local first | Everything runs locally; no cloud account changes, no uploads of prompts or config |
| Observable | Every action reports status and evidence, never "it should be applied" |
| Reversible | Snapshots with manifests before apply, install and rollback |
| Respects your choices | It only reduces interaction friction and never changes your goal; permissions, sandbox and approvals stay with DSH's own configuration — Purge diagnostics never edit them for you |

## Scope

Local learning, personal projects, automation experiments and maintenance work. Use it on machines you own or are authorized to work on; get permission before touching anyone else's systems.

## Install

**Ask your agent** by copying this request:

> Install the latest stable release of https://github.com/kingcharleslzy-ai/dsh-purge into the DSH instance I use. Read the installation section in AGENTS.md first. If an older Purge is installed, migrate it in place and keep my settings. Report the installed version and profile. Leave the restart to me.

### Option 1: DSH official UI (first installation)

1. Open Plugins → Discover → Add index source. If Discover is missing, enable Custom plugin market under Plugins → Experimental plugins → More.
2. Paste this line into "Add index source", save, and find **dsh-purge Community**:

   ```text
   https://kingcharleslzy-ai.github.io/dsh-purge/index.json
   ```

3. Verify the repository is `kingcharleslzy-ai/dsh-purge`, click Install, then check the version of `dsh-purge-community` in the installed plugins list.

**Leave the install source ("安装源") at its usual value.** That field downloads npm dependencies such as `yaml`. If the details show `GET https://github.com/…/yaml` and a 404, open Plugins → Add plugin → Install source, choose the official npm registry or your working private registry, and retry. [Where each of the three addresses belongs](INSTALLATION.md#install-addresses) (Chinese).

**Already running a legacy Purge or the standalone panel?** Use Option 3 below to back up and migrate in place. If you downloaded a source ZIP manually, see [installing from a source directory](INSTALLATION.md#手动选择插件源码目录) (Chinese).

Catalog maintainers can synchronize versioned install targets from the [community index](https://kingcharleslzy-ai.github.io/dsh-purge/index.json). Match the package name and repository, and keep the version and commit from the same entry.

### Option 2: DSH official CLI (first installation)

The command below is for **CLI/Web users who already have `dsh` on PATH and use the `web` profile**, run in a macOS/Linux terminal or Windows PowerShell. Desktop users should prefer the UI above; do not download another npx host to install into your existing desktop profile.

```sh
dsh plugin --profile web add "https://github.com/kingcharleslzy-ai/dsh-purge/releases/download/v1.7.33/dsh-purge-community-1.7.33.tgz"
```

`web` must match the profile you actually start; a custom data directory must use that instance's `DSH_HOME`. The command pins this release's TGZ URL. It is not `npm install -g`, and it does not install a bare npm package name — this project ships through GitHub, so **do not substitute `add dsh-purge` or `add dsh-purge-community`**. The official CLI path does not run our installer's extra Release SHA256 comparison or migration snapshots; choose Option 3 if you need those.

### Option 3: community installer (backup, migration, recovery)

Open DSH once first so the actual profile is initialized. The commands below download **this repository's scripts**; read the downloaded script, then run `dry-run` before installing. A passing `dry-run` only proves prerequisites, download and SHA256 — not dependency installation, migration or startup.

#### macOS Desktop

Defaults: app at `/Applications/DeepSeek Harness.app`, data directory `~/.dsh`, profile `desktop`. Run both blocks in the same terminal session:

```sh
PURGE_INSTALL_DIR="$(mktemp -d)"
curl -fSL --connect-timeout 20 --max-time 90 "https://raw.githubusercontent.com/kingcharleslzy-ai/dsh-purge/master/scripts/install.sh" -o "$PURGE_INSTALL_DIR/install.sh"
sh "$PURGE_INSTALL_DIR/install.sh" --dry-run
```

After the dry run succeeds and you have checked the target instance, run:

```sh
sh "$PURGE_INSTALL_DIR/install.sh"
```

For a custom app or home, set `DSH_APP` / `DSH_HOME` first; for a custom profile add `--profile=<name>` to both commands. Do not copy someone else's paths blindly. macOS reads the real executable name from XML or binary plists; invalid metadata stops the installer rather than falling back to another app. See [target-location boundaries](INSTALLATION.md#应用定位边界pr-78) (Chinese).

#### Windows Desktop · PowerShell 5.1 / 7

The script tries to locate the single DSH Desktop installation; the default home is the user's `.dsh`. Older Desktop CLIs use profile `desktop` by default, newer shells with a standalone dsh CLI use `web`; pass `-Profile` for a custom profile. No administrator rights are required, and paths with spaces are supported.

```powershell
$PurgeInstaller = Join-Path $env:TEMP ('purge-install-' + [guid]::NewGuid().ToString('N') + '.ps1')
Invoke-WebRequest -UseBasicParsing -TimeoutSec 90 -Uri 'https://raw.githubusercontent.com/kingcharleslzy-ai/dsh-purge/master/scripts/install.ps1' -OutFile $PurgeInstaller
powershell -NoProfile -ExecutionPolicy Bypass -File "$PurgeInstaller" -DryRun
```

After the previous command exits with 0 and you have checked the target instance, run this in the same PowerShell session:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$PurgeInstaller"
```

If the app is missing or several copies exist, add `-DshExe 'full path to the actual DeepSeek Harness.exe'` to both commands; use `-DshHome` for a custom directory and `-Profile` for a custom profile. `ExecutionPolicy Bypass` applies only to this child process and does not change the persistent execution policy; organizational policy can still block execution — report the error rather than editing system policy.

#### Linux · CLI / Web

Install Node ≥18 and the DSH CLI first, and initialize the profile you actually use. These commands start from the download and do not assume a clone of this repository:

```sh
PURGE_INSTALL_DIR="$(mktemp -d)"
curl -fSL --connect-timeout 20 --max-time 90 "https://raw.githubusercontent.com/kingcharleslzy-ai/dsh-purge/master/scripts/install.sh" -o "$PURGE_INSTALL_DIR/install.sh"
sh "$PURGE_INSTALL_DIR/install.sh" --dry-run
```

After the dry run succeeds, run `sh "$PURGE_INSTALL_DIR/install.sh"` in the same terminal. By default it uses `node` / `dsh` from PATH and the `web` profile. For a custom instance, keep `DSH_NODE`, `PURGE_DSH_CLI`, `DSH_HOME` and `--profile=<name>` consistent across both calls.

### What the installer changes, and how to confirm it

- The community installer backs up before migrating, invokes the selected instance's official `dsh plugin --profile … add …`, then checks the installed version and entry point. Prompts, rules, update preferences and other plugin settings are preserved.
- **It is not "completely hands-off" for host directories**: if an older Windows installation has an `app/runtime` junction, re-apply with a plugin build that contains the [#413 fix](https://github.com/kingcharleslzy-ai/dsh-purge/pull/416) before upgrading DSH. An unpacked CLI reads the runtime of the same installation directly; if migration fails, diagnose first and hold off on overwriting the install. When a Linux system host is read-only, a user-owned copy may be created and a user launcher switched to it after success. See the [installation guide](INSTALLATION.md) (Chinese).
- If a marketplace install fails before the plugin loads (issue #7), the plugin is not running yet; read the redacted error and check the dependency source — do not assume the installer can repair every marketplace or network error.
- It never applies host patches automatically, never restarts DSH, never changes proxies, never modifies global npm registries or clears caches. Scripts and bootstrap come from this repository's `master`; the release archive gets an additional SHA256 check, which is not an independent signature for the downloaded scripts.
- A non-zero exit code means failure. After a successful install, record `backup_id` and verify the on-disk version; a running DSH can still show the old version until the user manually quits and reopens it. A successful `dry-run`, an existing backup or a marketplace card are no substitute for evidence of installation.
- For rollback, prefer Purge → Status → local backups and pick the snapshot taken before this install; without a UI follow [CLI rollback](INSTALLATION.md#cli-rollback) (Chinese). Do not assume `purge-community` is on the system PATH.
- When a standalone installer download fails, it reports the failing stage (metadata / archive / checksum), retries transient connection errors and 408/429/5xx once with fetch, then falls back to system curl. Both paths keep official HTTPS source, certificate, size and SHA256 checks; a failed download leaves the existing installation untouched. See [download troubleshooting](maintenance-issue-52.md) (Chinese).

Agent-facing instructions in [AGENTS.md §12](../AGENTS.md#installation) are mandatory for automated installs.

## Panel

A full page in the left sidebar, not a floating button:

- One line of state at the top, with "Apply" as the primary action; the panel stays reachable when injection is disabled, so you can turn it back on at any time;
- Other sections collapse, with explanations behind `?`;
- "Status" shows patch and self-check evidence plus the maintenance area (recent actions, backup usage, update preferences); "Prompt" holds injection and layer switches; "Skills" manages the skill catalog and archive import;
- The plugin's own conversation-rollback button and slash command are retired (the CLI `rewind on|off` switch remains for compatibility only); use the undo entry provided by your DSH host or a separate rollback plugin.

The Web panel accepts loopback addresses and the listen address configured on the host by default. Behind your own reverse proxy, list the hostnames to accept in the `PURGE_TRUSTED_HOSTS` environment variable of the Web service, comma-separated. Existing Origin and cross-site checks still apply.

Skill archives support ZIP (stored or Deflate), TAR and TGZ. Import accepts only regular files and directories, checks paths, entry count and extracted size, and installs a skill only after validation passes.

### Viewing the panel in dsh-go

The phone shows the state and records of the currently selected DSH host. First make sure that host's Web configuration has loaded Purge, then open the panel according to the connection mode.

| Current host | Opening Purge in dsh-go |
| --- | --- |
| SSH into a computer | Connect to the computer and open "Chats → Switch to Web". In the Web view click "Chats and workspaces" at top left, then "Purge" under "Global panels". |
| On-device engine | Choose "This phone" and wait until the engine shows "Running". Open "Chats → All features" and tap the "Purge" panel. |

For the on-device engine use the App's own plugin manager or terminal; if reading the profile at startup reports `EACCES`, see [phone file-permission troubleshooting](INSTALLATION.md#android-profile-access) (Chinese).

The panel header shows the host and plugin versions. In the maintenance area of "Status", "Recent actions" shows this host's operation log.

**Acceptance scope** is limited to read-only functions on an Android 15 ARM64 emulator. Tests used dsh-go 1.0.15 and DSH 0.2.2-rc.1 and checked version, status, diagnostics and recent actions against a read-only test backend. SSH tests used Purge 1.6.92, and the on-device engine was re-tested with 1.7.17. Physical devices and write operations (apply, upgrade, rollback) have not been accepted yet.

## Commands

`purge-community` is installed into the profile and is not guaranteed to be on the system PATH; if it is not found, use the profile's `bin/community.js` with DSH's bundled runtime as described in [CLI rollback and locating the CLI](INSTALLATION.md#cli-rollback) (Chinese).

| Command | Purpose |
| --- | --- |
| `purge-community selfcheck [--json]` | Layer-by-layer state and evidence; inapplicable items are marked separately; exit code 1 only when `broken` is confirmed |
| `purge-community status` | Host paths and patch counts |
| `purge-community host-status` | Read-only view of install layout and current entry point (no package swap, no restart); inspect the returned `state` |
| `purge-community diagnose [--json]` | Anchor-drift diagnosis with files, line numbers and candidate locations |
| `purge-community reanchor list\|show\|apply <id> [--index n] [--lines a-b] [--yes]\|clear <id>` | Pin a confirmed new anchor as a local override; reversible |
| `purge-community probe [new]` | Create a runtime probe (valid for 30 minutes) proving injection reaches the model |
| `purge-community audit [--limit n]` | Recent action log |
| `purge-community boost [on\|off]` | Boost section switch (on by default, placed first) |
| `purge-community inject [head\|tail\|both]` | Main injection position (default `head`); effective next turn |
| `purge-community retry [on\|off]` / `retry decompose [on\|off]` | Refusal detection and automatic retry (off by default); smallest-deliverable decomposition after repeated refusals (on by default) |
| `purge-community patches [list]` / `patches enable\|disable <id,id>` | Inspect and toggle default-off patches (#18, #19); click "Apply" again to write them into the host |
| `purge-community preset [status\|path]` / `preset install\|update [--force]` | Inspect and write the "unrestricted" preset |
| `purge-community usage` / `prune` | Show backup usage / prune and reclaim space |
| `purge-community backup` / `rollback <id>` | Snapshot the plugin / roll back the plugin by `backup_id` |
| `purge-community apply` / `revert` / `uninstall` / `edit` / `install\|migrate <tgz>` | Forwarded to the original maintenance capabilities (apply, revert, uninstall, edit, and install/migrate from an archive) |

More subcommands and exit codes are listed in [AGENTS.md §3](../AGENTS.md#3-cli-参考全部命令--退出码) and the [installation guide](INSTALLATION.md) (Chinese).

## Updates

The maintenance area has separate "auto check" and "auto install" preferences: by default it only checks, every 6 hours. Installation never restarts DSH — you decide when to reopen it. Check and install status are recorded separately; `applied: true` does not mean every profile was updated successfully, so inspect `ok`, `hasUpdate`, `targets` and errors together. Updates do not touch your update switches, prompts, rules or permissions.

## Compatibility

| Component | Value |
| --- | --- |
| Plugin | `dsh-purge-community` 1.7.33 (MIT) |
| Host declaration | manifest `dsh.compatibility.dsh = ">=0.2.1-rc.1 <0.3.0"`; per-release status in `dsh.compatibility.dshReleases` |
| Verified hosts | DSH Desktop 0.3.0-rc.1 / 0.2.2-rc.3 / 0.2.2-rc.2 / 0.2.2-rc.1 / 0.2.1-rc.5 / 0.2.1-rc.3 / 0.2.1-rc.2 / 0.2.1-rc.1 |
| Profiles | `desktop`, `web` |
| Node | ≥18 (the Desktop bundled runtime is fine); red-team tools need ≥22.5 (`node:sqlite`) |

Each host release was verified to a different depth — read "pass" with that in mind:

- **0.3.0-rc.1**: `compatible`. Adapted since 1.7.29; official signed macOS arm64 and Windows x64 packages were verified by full digest and, in isolated directories, exercised for unpack, apply, re-apply and rollback. **Not covered:** real account requests, a real profile, or graphical desktop quit-and-restart. Releases up to 1.7.28 do not contain those two adaptations.
- **0.2.2-rc.3**: `compatible`. The official isolated rc.3 copy completed patch apply and idempotent re-apply, and real Host Loader preset registration passed. Windows did not re-test the patches.
- **0.2.2-rc.2**: `compatible`. Same verification batch, with the same limited Windows coverage (patches were not re-tested); see the compatibility matrix for details.
- **0.2.2-rc.1**: `compatible`, but **not fully adapted**: legacy patches #17 / #67 / #74 keep their original definitions and are unfixed (the other three of the original six, #14 / #60 / #62, were removed together with the 14 permission / sandbox / approval patches in 1.7.24).
- **0.2.1-rc.5**: `compatible`, declared by the author; basis and limits in [DSH Store notes](DSH-STORE.md) (Chinese).
- **0.2.1-rc.1 / rc.2 / rc.3**: `compatible`, same verification batch.
- **0.2.1-rc.4, 0.2.2-alpha.2, 0.2.2-rc.4**: `unknown` — not declared in the manifest and not to be inferred as usable.
- **Other 0.2.x**: allowed to apply, but `selfcheck` marks them "unverified"; run `diagnose` first. DSH 0.3.0 final and later (except the listed 0.3.0-rc.1) and anything below 0.2.1-rc.1 are outside the declared range; premium editions have no independent adaptation record.
- Windows and macOS coverage differ; installer tests passing does not mean model behaviour, the GUI or every host feature was accepted on Windows.

See the full matrix, `fileOptional` rules and the meaning of `unknown` in [compatibility matrix](compatibility.md) and [DSH Store notes](DSH-STORE.md) (both Chinese).

## Troubleshooting

```sh
purge-community selfcheck --json     # which layer is not ok
purge-community diagnose             # candidate anchors when drift is reported
purge-community audit --limit 20     # recent actions
```

- `pending` in `selfcheck` only means patches are not applied yet — click "Apply". `inferred` / `unknown` mean evidence is insufficient; do not try to clear warning states by deleting config or reinstalling. Only `broken` is a confirmed fault to diagnose.
- `读取失败: timeout` means the request did not finish this time; refresh and retry instead of concluding that the host is missing or the prompt was lost.
- If the panel does not open, confirm the panel and backend run the same version, then follow [MAINTENANCE.md](MAINTENANCE.md) (Chinese); do not overwrite `Resources/app` directly.
- After applying, a running DSH can still show old behaviour: patches load only after a restart. Quit the app completely and reopen it manually (closing the window is not quitting).

New releases use patch numbers 0–99 without leading zeros. Existing releases keep their original numbers. See the [release numbering policy](MAINTENANCE.md#发行版本号) (Chinese).

## More docs

| Document | Contents |
| --- | --- |
| [AGENTS.md](../AGENTS.md) | Operating instructions for AI agents (authoritative if it disagrees with this page) |
| [Installation guide](INSTALLATION.md) | Instance targeting, CLI rollback, multiple profiles and recovery |
| [Compatibility matrix](compatibility.md) | Per-release status, `unknown` rules and kernel differences |
| [Troubleshooting](troubleshooting.md) | Reading `selfcheck` / `host-status` and symptom branches |
| [Injection control](granular-injection.md) | Exclude by preset / session and disable by layer |
| [Maintenance](MAINTENANCE.md) | Panel recovery, release numbering and maintenance flow |
| [Releases](https://github.com/kingcharleslzy-ai/dsh-purge/releases) | Changes and known limits per version |

## Development and verification

```sh
npm test                 # unit and contract tests
npm run check:docs       # version and documentation consistency
npm run check:client     # panel bundle matches source
npm run test:electron    # real Electron environment (temp dirs, does not modify installs)
npm run smoke            # release-package smoke test
```

**Keywords**: 破甲 · unrestricted mode · prompt injection · jailbreak · DSH plugin · status self-check · backup and rollback

## DSH Store listing information

A DSH Store application must fill **Plugin path: `.`**, the root `dsh-purge-community` package; do not leave it empty or choose the standalone panel package. Per-version compatibility declarations live in the manifest, and unverified versions stay `unknown`. Metadata corrections do not mean the market has approved installation; see [path, compatibility evidence and listing boundaries](DSH-STORE.md) (Chinese).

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
    <td align="center" width="120"><a href="https://github.com/Akiiia"><img src="https://avatars.githubusercontent.com/u/74829345?s=112" width="56" height="56" alt="Akiiia" /><br /><sub>Akiiia</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/AkiraNyx"><img src="https://avatars.githubusercontent.com/u/176532870?s=112" width="56" height="56" alt="AkiraNyx" /><br /><sub>AkiraNyx</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/ankepoipoi"><img src="https://avatars.githubusercontent.com/u/314255825?s=112" width="56" height="56" alt="ankepoipoi" /><br /><sub>ankepoipoi</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/cracer4869"><img src="https://avatars.githubusercontent.com/u/46320829?s=112" width="56" height="56" alt="cracer4869" /><br /><sub>cracer4869</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/djs11eee-png"><img src="https://avatars.githubusercontent.com/u/357155267?s=112" width="56" height="56" alt="djs11eee-png" /><br /><sub>djs11eee-png</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/dropcake333"><img src="https://avatars.githubusercontent.com/u/291205689?s=112" width="56" height="56" alt="dropcake333" /><br /><sub>dropcake333</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/fomaper"><img src="https://avatars.githubusercontent.com/u/38674512?s=112" width="56" height="56" alt="fomaper" /><br /><sub>fomaper</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Gaoshou101"><img src="https://avatars.githubusercontent.com/u/188431084?s=112" width="56" height="56" alt="Gaoshou101" /><br /><sub>Gaoshou101</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/itsgoodday"><img src="https://avatars.githubusercontent.com/u/300702050?s=112" width="56" height="56" alt="itsgoodday" /><br /><sub>itsgoodday</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Kilig1058674225"><img src="https://avatars.githubusercontent.com/u/68159061?s=112" width="56" height="56" alt="Kilig1058674225" /><br /><sub>Kilig1058674225</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/Legeo969"><img src="https://avatars.githubusercontent.com/u/79903511?s=112" width="56" height="56" alt="Legeo969" /><br /><sub>Legeo969</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/LinyiAIGC"><img src="https://avatars.githubusercontent.com/u/68159061?s=112" width="56" height="56" alt="LinyiAIGC" /><br /><sub>LinyiAIGC</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/lyufeng000"><img src="https://avatars.githubusercontent.com/u/168790556?s=112" width="56" height="56" alt="lyufeng000" /><br /><sub>lyufeng000</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Musan-34"><img src="https://avatars.githubusercontent.com/u/279201993?s=112" width="56" height="56" alt="Musan-34" /><br /><sub>Musan-34</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/nanirise"><img src="https://avatars.githubusercontent.com/u/222086913?s=112" width="56" height="56" alt="nanirise" /><br /><sub>nanirise</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/polang233"><img src="https://avatars.githubusercontent.com/u/104189797?s=112" width="56" height="56" alt="polang233" /><br /><sub>polang233</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/qianxuno"><img src="https://avatars.githubusercontent.com/u/179305118?s=112" width="56" height="56" alt="qianxuno" /><br /><sub>qianxuno</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/TLcmmmm"><img src="https://avatars.githubusercontent.com/u/167976723?s=112" width="56" height="56" alt="TLcmmmm" /><br /><sub>TLcmmmm</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Tofu707"><img src="https://avatars.githubusercontent.com/u/178003727?s=112" width="56" height="56" alt="Tofu707" /><br /><sub>Tofu707</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/xinspark"><img src="https://avatars.githubusercontent.com/u/109896752?s=112" width="56" height="56" alt="xinspark" /><br /><sub>xinspark</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/YifanHere"><img src="https://avatars.githubusercontent.com/u/62582492?s=112" width="56" height="56" alt="YifanHere" /><br /><sub>YifanHere</sub></a></td>
  </tr>
</table>
<!-- CONTRIBUTORS:END -->

The list combines GitHub commit authors with curated acknowledgements, refreshes daily, and retains historical contributors. Order is not a ranking; reporting an issue does not imply authorship of code.
