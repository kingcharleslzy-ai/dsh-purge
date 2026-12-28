import { apiUrl } from "../api/client.js";
// UI derived from YuJunZhiXue/dsh-purge 1.1.71 (MIT). See LICENSE.
import {
  incompleteApplyDetail,
  restoreFailure,
} from "../shared/apply-result.js";
import { runtimeRepairDetails } from "../shared/runtime-error.js";
import {
  h,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "../shared/react.js";
import { useT } from "../shared/locale.js";
import {
  clientGuessSurface,
  hostSurfaceOf,
  hostText,
  apiJson,
  hostAction,
  unavailableStatus,
  promptBoxEmpty,
  responseNeedsPrompt,
  bothInjectEmpty,
} from "../api/client.js";
import {
  shimKind,
  patchEvidence,
  patchGroupCounts,
  PatchGroups,
  PatchHealth,
  StatusHeadline,
  PatchGroupSwitches,
  PatchApplySteps,
} from "./patch-status.js";
import { noticeNode, Btn } from "./primitives.js";
import { ScopeSummary, CopyDiagnostics } from "./status-overview.js";
import { CompactionGuardSection } from "./compaction-guard.js";
import { HooksDenySection } from "./advanced.js";
import { RestartAsk, restartDsh, detectHostTheme } from "./restart.js";
import {
  listedCeiling,
  keepListedVersion,
  preferListed,
  versionChoiceLabel,
} from "../shared/versions.js";

const activeHandoffs = [
  "starting",
  "ready",
  "waiting_for_quit",
  "waiting_for_unlock",
  "moving",
];
const stoppedHandoffs = ["expired", "failed", "helper_stopped", "unreadable"];

export function PurgifySection({
  page = "status",
  active = true,
  community = false,
  onStatus,
  displayVersions,
  refreshKey = 0,
} = {}) {
  const t = useT();
  const tRef = useRef(t);
  tRef.current = t;
  const [state, setState] = useState(null);
  const [scannedAt, setScannedAt] = useState(null);
  useEffect(() => {
    if (onStatus) onStatus(state);
  }, [state, onStatus]);
  const [override, setOverride] = useState("");
  const [defaultOverride, setDefaultOverride] = useState("");
  const [overrideLoaded, setOverrideLoaded] = useState(false);
  const [ownServers, setOwnServers] = useState("");
  const [ownLoaded, setOwnLoaded] = useState(false);
  const [ownBusy, setOwnBusy] = useState(false);
  const ownPending = useRef(false);
  const promptPending = useRef(false);
  const ownRef = useRef("");
  ownRef.current = ownServers;
  const [repair, setRepair] = useState(null);
  const [confirmRepair, setConfirmRepair] = useState(false);
  const [pendingAction, setPatchBusy] = useState(false);
  const patchBusy = !!pendingAction;
  const [updateBusy, setUpdateBusy] = useState(false);
  const [canApplyUpdate, setCanApplyUpdate] = useState(false);
  const [updateJob, setUpdateJob] = useState(null);
  const [askRestart, setAskRestart] = useState(false);
  const suppressRestartAsk = useRef(false);
  const [askUninstall, setAskUninstall] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [uninstallBusy, setUninstallBusy] = useState(false);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  // Keep one live result next to its trigger on a long phone page. If the
  // disclosure closes while a request is running, the result stays visible.
  const adminNotice =
    adminOpen &&
    ["revert", "uninstall"].includes(notice.action ?? notice.source);
  const [updateNotice, setUpdateNotice] = useState({ kind: "idle", text: "" });
  const [updateInfo, setUpdateInfo] = useState(null);
  const [channel, setChannel] = useState("stable");
  const [pick, setPick] = useState({ stable: "", beta: "" });
  const actionTicket = useRef(0);
  const writing = useRef(false);
  useEffect(
    () => () => {
      actionTicket.current++;
    },
    [],
  );
  const checkAction = useCallback(
    (action, body, ticket) =>
      hostAction(
        action,
        body,
        state,
        () => ticket === actionTicket.current,
        () =>
          setNotice({
            kind: "waiting",
            source: action,
            text: tRef.current("action.checking"),
          }),
      ),
    [state],
  );
  const overrideRef = useRef("");
  const defaultOverrideRef = useRef("");
  const promptSeededRef = useRef(false);
  const ownSeededRef = useRef(false);
  const promptAreaRef = useRef(null);
  overrideRef.current = override;
  defaultOverrideRef.current = defaultOverride;

  const readPromptBox = () => {
    const node = promptAreaRef.current;
    const live =
      node && typeof node.value === "string" ? node.value : overrideRef.current;
    overrideRef.current = live || "";
    return overrideRef.current;
  };

  const syncPicks = (d) => {
    const versions = (d && d.versions) || [];
    const ceiling = listedCeiling(versions, d && d.localVersion);
    const next = { stable: "", beta: "" };
    for (const id of ["stable", "beta"]) {
      const list = versions.filter(
        (item) => item.channel === id && keepListedVersion(item, ceiling),
      );
      const hit = preferListed(list, d && d.localVersion, d && d.pin);
      next[id] = (hit && hit.ref) || "";
    }
    setPick(next);
  };

  const updateErrorText = (tr, e) => {
    const msg = String((e && e.message) || e || "");
    if (msg === "timeout" || /aborted|abort|超时/i.test(msg))
      return tr("update.timeout");
    if (/\b404\b/.test(msg) || /non-json/.test(msg))
      return tr("update.needRestart");
    return tr("update.fail", { error: msg });
  };

  const applyUpdateInfo = useCallback((d, tr, kind) => {
    if (d.channel) setChannel(d.channel);
    setUpdateInfo((prev) => {
      const versions =
        d.versions && d.versions.length
          ? d.versions
          : (prev && prev.versions) || [];
      return Object.assign({}, prev || {}, d, { versions });
    });
    if (d.versions && d.versions.length) syncPicks(d);
    if (kind === "check") setCanApplyUpdate(Boolean(d.hasUpdate) && !d.error);
    else if (kind === "done" || kind === "switched" || kind === "channel")
      setCanApplyUpdate(false);
    const version = d.localVersion || d.localSha || "—";
    const remote = d.remoteVersion || d.remoteSha || "—";
    let text = tr("update.latest", { version });
    if (d.hasUpdate) text = tr("update.available", { remote, local: version });
    if (d.pinned && d.hasUpdate)
      text = tr("update.pinned", { version, remote });
    if (kind === "switched" || kind === "channel")
      text = tr("update.switched", {
        version: d.localVersion || d.remoteVersion || "—",
      });
    if (kind === "done")
      text = tr("update.done", {
        version: d.localVersion || d.remoteVersion || "—",
      });
    if (d.error) text = d.error;
    setUpdateNotice({ kind: d.ok === false || d.error ? "error" : "ok", text });
  }, []);

  const checkUpdate = useCallback(
    (id) => {
      setUpdateBusy(true);
      setUpdateJob({ id: id || "", kind: "check" });
      const tr = tRef.current;
      setUpdateNotice({ kind: "ok", text: tr("update.checking") });
      apiJson("/dsh-purge/update")
        .then((d) => {
          if (!d || (!d.ok && !d.channel))
            throw new Error((d && d.error) || "check failed");
          applyUpdateInfo(d, tr, "check");
        })
        .catch((e) =>
          setUpdateNotice({ kind: "error", text: updateErrorText(tr, e) }),
        )
        .finally(() => {
          setUpdateBusy(false);
          setUpdateJob(null);
        });
    },
    [applyUpdateInfo],
  );

  const postUpdate = useCallback(
    (body, kind, id) => {
      setUpdateBusy(true);
      setUpdateJob({ id: id || "", kind });
      const tr = tRef.current;
      setUpdateNotice({
        kind: "ok",
        text:
          kind === "switched" || kind === "channel"
            ? tr("update.switching")
            : tr("update.applying"),
      });
      return apiJson("/dsh-purge/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body || {}),
      })
        .then((d) => {
          if (!d || (d.ok === false && d.error))
            throw new Error((d && d.error) || "update failed");
          applyUpdateInfo(d, tr, kind);
          if (d.needsFullQuit) {
            suppressRestartAsk.current = false;
            setAskRestart(true);
            setUpdateNotice({ kind: "ok", text: tr("restart.official.body") });
            return d;
          }
          if (d.restartAfter) {
            setUpdateNotice({ kind: "ok", text: tr("update.restarting") });
            return d;
          }
          if (d.applied && d.reloadClient !== false) {
            setUpdateNotice({ kind: "ok", text: tr("update.reloading") });
            setTimeout(() => {
              try {
                window.location.reload();
              } catch {
                /* ignore */
              }
            }, 280);
          } else if (d.needRestart) {
            setAskRestart(true);
          }
          return d;
        })
        .catch((e) => {
          setUpdateNotice({ kind: "error", text: updateErrorText(tr, e) });
          throw e;
        })
        .finally(() => {
          setUpdateBusy(false);
          setUpdateJob(null);
        });
    },
    [applyUpdateInfo],
  );

  const doUpdate = useCallback(
    (id) => {
      const lane = id === "beta" ? "beta" : "stable";
      postUpdate(
        {
          op: "apply",
          ref: lane === "beta" ? "beta" : "master",
          channel: lane,
        },
        "done",
        id,
      ).catch(() => {});
    },
    [postUpdate],
  );

  const changeChannel = useCallback(
    (next) => {
      if (!next) return;
      const tr = tRef.current;
      if (
        !window.confirm(
          tr("update.confirmChannel", { version: tr("channel." + next) }),
        )
      )
        return;
      const prevChannel = channel;
      const prevInfo = updateInfo;
      setChannel(next);
      setUpdateInfo((cur) => Object.assign({}, cur || {}, { channel: next }));
      postUpdate({ op: "channel", channel: next }, "channel", next).catch(
        () => {
          setChannel(prevChannel);
          setUpdateInfo(prevInfo);
        },
      );
    },
    [channel, postUpdate, updateInfo],
  );

  const switchSelected = useCallback(
    (id) => {
      const tr = tRef.current;
      const ref = pick[id];
      const versions = ((updateInfo && updateInfo.versions) || []).filter(
        (item) => item.channel === id,
      );
      const hit = versions.find((item) => item.ref === ref);
      const label = (hit && (hit.label || hit.version)) || ref;
      if (!ref) return;
      if (!window.confirm(tr("update.confirmSwitch", { version: label })))
        return;
      const prevChannel = channel;
      const prevInfo = updateInfo;
      if (hit && hit.channel) {
        setChannel(hit.channel);
        setUpdateInfo((cur) =>
          Object.assign({}, cur || {}, { channel: hit.channel }),
        );
      }
      postUpdate({ op: "switch", ref }, "switched", id).catch(() => {
        setChannel(prevChannel);
        setUpdateInfo(prevInfo);
      });
    },
    [channel, pick, postUpdate, updateInfo],
  );

  const generation = useRef(0);
  const refreshStatus = useCallback((poll = false) => {
    const ticket = ++generation.current;
    const tr = tRef.current;
    const request = apiJson("/dsh-purge/status")
      .then((d) => {
        if (ticket !== generation.current) return;
        if (d && d.ok) {
          setState(d);
          setRepair(d.runtime_repair || null);
          if (poll !== true) setConfirmRepair(false);
          try {
            setScannedAt(
              new Date().toLocaleTimeString("zh-CN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }),
            );
          } catch {}
          setNotice((previous) =>
            previous?.source === "status" || previous?.source === "handoff"
              ? { kind: "idle", text: "" }
              : previous,
          );
          if (d.channel) setChannel(d.channel);
          if (d.update && d.update.ok && !d.update.error)
            setUpdateInfo(d.update);
          const nextPhase = d.asar_handoff?.phase;
          if (
            activeHandoffs.includes(nextPhase) ||
            stoppedHandoffs.includes(nextPhase)
          ) {
            setAskRestart(false);
          } else if (
            d.boot_full_quit &&
            !d.paused &&
            !d.runtime_only &&
            !d.resume_restart_required &&
            !suppressRestartAsk.current
          )
            setAskRestart(true);
        } else {
          setState(unavailableStatus(d?.error || "bad response"));
          setNotice((previous) =>
            previous.source === "unconfirmed"
              ? previous
              : {
                  kind: "error",
                  source: "status",
                  text: tr("err.status", {
                    error: (d && d.error) || "bad response",
                  }),
                },
          );
        }
      })
      .catch((e) => {
        if (ticket !== generation.current) return;
        setState(unavailableStatus(e));
        setNotice((previous) =>
          previous.source === "unconfirmed"
            ? previous
            : {
                kind: "error",
                source: "status",
                text: tr("err.status", { error: e.message }),
              },
        );
      });
    if (poll === true) return request;
  }, []);
  useEffect(() => {
    if (active) refreshStatus();
    const events =
      active && page === "status"
        ? ["purge-preset-saved", "purge-injection-saved"]
        : [];
    for (const name of events)
      globalThis.window?.addEventListener?.(name, refreshStatus);
    return () => {
      for (const name of events)
        globalThis.window?.removeEventListener?.(name, refreshStatus);
      generation.current++;
    };
  }, [active, refreshStatus, page, refreshKey]);
  const repairBusy = !!repair?.running;
  useEffect(() => {
    if (!repairBusy || !active) return;
    let stopped = false;
    let timer;
    const poll = async () => {
      try {
        const { job } = await apiJson("/dsh-purge/runtime-repair");
        if (stopped) return;
        setRepair(job);
        if (!job?.running) refreshStatus();
        else timer = setTimeout(poll, 1500);
      } catch (error) {
        if (!stopped) {
          setRepair({ error: error.message });
          refreshStatus();
        }
      }
    };
    timer = setTimeout(poll, 1500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [active, repairBusy, refreshStatus]);
  const beginRepair = async () => {
    setConfirmRepair(false);
    setNotice({ kind: "idle", text: "" });
    generation.current++;
    setPatchBusy(true);
    try {
      const data = await apiJson("/dsh-purge/runtime-repair", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-purge-repair": "confirm",
        },
        body: JSON.stringify({ version: state.runtime_issue.version }),
      });
      setRepair(data.job);
    } catch (error) {
      setNotice({ kind: "error", text: error.message });
      refreshStatus();
    } finally {
      setPatchBusy(false);
    }
  };
  const phase = state?.asar_handoff?.phase;
  useEffect(() => {
    if (page !== "status" || !active || patchBusy || repairBusy) return;
    const stopped = stoppedHandoffs.includes(phase);
    if (!stopped && !activeHandoffs.includes(phase)) return;
    let polling = false;
    const timer = setInterval(
      async () => {
        if (polling || globalThis.document?.hidden) return;
        polling = true;
        try {
          await refreshStatus(true);
        } finally {
          polling = false;
        }
      },
      stopped ? 15000 : 2000,
    );
    return () => clearInterval(timer);
  }, [page, active, phase, patchBusy, repairBusy, refreshStatus]);
  const settingsRequested = useRef(false);
  const readSettings =
    !community ||
    page !== "status" ||
    (state?.ok === true && !state.paused && !state.resume_restart_required);
  useEffect(() => {
    if (!readSettings || settingsRequested.current) return;
    settingsRequested.current = true;
    const tr = tRef.current;
    if (!community)
      apiJson("/dsh-purge/update")
        .then((d) => {
          if (!d) return;
          if (d.channel) setChannel(d.channel);
          setUpdateInfo(d);
          syncPicks(d);
        })
        .catch(() => {});
    if (!community || page === "prompt")
      apiJson("/dsh-purge/override")
        .then((d) => {
          if (d && d.ok) {
            const packed =
              typeof d.defaultContent === "string" ? d.defaultContent : "";
            const shown = typeof d.content === "string" ? d.content : packed;
            if (packed) setDefaultOverride(packed);
            if (!promptSeededRef.current) {
              promptSeededRef.current = true;
              setOverride(shown || packed);
            }
            setOverrideLoaded(true);
          } else
            setNotice({
              kind: "error",
              text: tr("err.override", { error: (d && d.error) || "" }),
            });
        })
        .catch((e) =>
          setNotice({
            kind: "error",
            text: tr("err.override", { error: e.message }),
          }),
        );
    if (!community || page === "more")
      apiJson("/dsh-purge/own-servers")
        .then((d) => {
          if (d && d.ok) {
            if (!ownSeededRef.current) {
              ownSeededRef.current = true;
              setOwnServers(typeof d.content === "string" ? d.content : "");
            }
            setOwnLoaded(true);
          }
        })
        .catch(() => {});
  }, [readSettings, community, page]);

  const rejectNeedPrompt = useCallback((tr) => {
    setAskRestart(false);
    setNotice({ kind: "error", text: tr("need.prompt") });
    setTimeout(() => window.alert(tr("need.prompt")), 0);
  }, []);

  const doAction = useCallback(
    (action, actionKey) => {
      const tr = tRef.current;
      if (writing.current) return;
      writing.current = true;
      const label = tr(actionKey);
      const ticket = ++actionTicket.current;
      const run = () => {
        setPatchBusy(action);
        setAskRestart(false);
        setNotice({ kind: "idle", text: "" });
        const resume = action === "apply" && state?.paused;
        // The Community status tab does not own the editor. Let the server
        // use the latest saved text, including changes from the other entry.
        const useEditor = action === "apply" && !resume && !community;
        // Ignore pre-write status reads. apiJson also invalidates the shared GET.
        generation.current++;
        checkAction(
          action,
          resume
            ? { resume: true }
            : useEditor
              ? { content: readPromptBox() }
              : {},
          ticket,
        )
          .then((d) => {
            if (ticket !== actionTicket.current) return;
            if (!resume && responseNeedsPrompt(d)) {
              rejectNeedPrompt(tr);
              return;
            }
            if (action !== "apply") {
              const failure = restoreFailure(d, tr);
              if (failure) throw Error(failure);
              setNotice({
                kind: "ok",
                text: hostText(
                  tr,
                  action === "pause" ? "pause.requested" : "revert.done",
                  state?.surface,
                ),
                source: action,
              });
              refreshStatus();
              return;
            }
            if (!d?.ok) {
              if (resume) refreshStatus();
              setNotice({
                kind: "error",
                text: tr("err.action", {
                  action: label,
                  error: [
                    d?.error || "bad response",
                    ...runtimeRepairDetails(d?.cli_repair),
                  ].join("\n"),
                }),
              });
              return;
            }
            if (action === "apply") {
              if (typeof d.defaultContent === "string")
                setDefaultOverride(d.defaultContent);
              if (typeof d.override_content === "string") {
                setOverride(d.override_content);
                setOverrideLoaded(true);
              }
            }
            if (
              action === "apply" &&
              (d.complete === false ||
                d.failed > 0 ||
                d.host_written === false ||
                d.hook_restore_failed === true)
            ) {
              setNotice({
                kind: "error",
                text: tr("restart.incomplete", {
                  detail: incompleteApplyDetail(d, tr),
                }),
              });
              refreshStatus();
              if (!d.manualQuit && (d.restarting || d.needs_full_quit)) {
                suppressRestartAsk.current = false;
                setAskRestart(true);
              }
              return;
            }
            if (d.resumed && !d.manualQuit) {
              setNotice({
                kind: "ok",
                text: hostText(tr, "pause.resume", state?.surface),
                source: "resume",
              });
              refreshStatus();
              return;
            }
            if (action === "apply") {
              if (d.manualQuit) {
                setNotice({
                  kind: "ok",
                  source: "handoff",
                  text: t("panel.switchCheck"),
                });
                setAskRestart(false);
                refreshStatus();
                return;
              }
              setNotice({ kind: "ok", text: tr("ok.done") });
              refreshStatus();
              if (d.restarting || d.needs_full_quit) {
                suppressRestartAsk.current = false;
                setAskRestart(true);
              } else {
                setAskRestart(false);
              }
              return;
            }
          })
          .catch((e) => {
            if (ticket !== actionTicket.current) return;
            if (e.needPrompt) return rejectNeedPrompt(tr);
            if (
              e.status === 409 ||
              e.unconfirmed ||
              e.confirmedFailure ||
              resume ||
              action !== "apply"
            )
              refreshStatus();
            const text = e.hostBusy
              ? tr("action.busy")
              : e.confirmedFailure
                ? tr("action.failed", { action: label })
                : e.unconfirmed
                  ? tr(
                      e.disconnected && e.message !== "timeout"
                        ? "action.disconnected"
                        : "action.timeout",
                      { action: label, error: e.message },
                    )
                  : tr("err.action", { action: label, error: e.message });
            setNotice({
              kind: "error",
              text,
              action,
              source: e.unconfirmed ? "unconfirmed" : action,
            });
          })
          .finally(() => {
            writing.current = false;
            if (ticket === actionTicket.current) setPatchBusy(false);
          });
      };
      run();
    },
    [checkAction, refreshStatus, rejectNeedPrompt, state, community],
  );

  const saveOverride = useCallback(async () => {
    if (promptPending.current) return;
    promptPending.current = true;
    const ticket = ++actionTicket.current;
    const content = readPromptBox();
    setPatchBusy(true);
    setNotice({ kind: "idle", text: "" });
    try {
      if (await bothInjectEmpty(content, defaultOverrideRef.current)) {
        rejectNeedPrompt(t);
        return;
      }
      const d = await apiJson("/dsh-purge/override", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (ticket !== actionTicket.current) return;
      if (responseNeedsPrompt(d)) {
        rejectNeedPrompt(t);
        return;
      }
      if (!d || !d.ok) throw new Error((d && d.error) || t("panel.saveError"));
      const unchanged = readPromptBox() === content;
      if (unchanged && typeof d.content === "string") {
        overrideRef.current = d.content;
        setOverride(d.content);
      }
      setNotice({
        kind: "ok",
        text: unchanged ? t("saved.override") : t("panel.editsPending"),
      });
    } catch (e) {
      if (ticket === actionTicket.current)
        setNotice({ kind: "error", text: t("err.save", { error: e.message }) });
    } finally {
      promptPending.current = false;
      if (ticket === actionTicket.current) setPatchBusy(false);
    }
  }, [t, rejectNeedPrompt]);

  const saveOwnServers = async () => {
    if (ownPending.current || !ownLoaded) return;
    ownPending.current = true;
    setOwnBusy(true);
    const content = ownRef.current;
    try {
      const d = await apiJson("/dsh-purge/own-servers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!d || !d.ok) throw new Error((d && d.error) || t("panel.saveError"));
      const unchanged = ownRef.current === content;
      if (unchanged && typeof d.content === "string") {
        ownRef.current = d.content;
        setOwnServers(d.content);
      }
      setNotice({
        kind: "ok",
        text: !unchanged
          ? t("panel.editsPending")
          : d.dropped > 0
            ? t("saved.own.dropped", { n: d.dropped })
            : t("saved.own"),
      });
    } catch (e) {
      setNotice({ kind: "error", text: t("err.save", { error: e.message }) });
    } finally {
      ownPending.current = false;
      setOwnBusy(false);
    }
  };

  const restoreOverride = useCallback(() => {
    if (!defaultOverride) return;
    const tr = t;
    const ticket = ++actionTicket.current;
    overrideRef.current = defaultOverride;
    setOverride(defaultOverride);
    setPatchBusy(true);
    setNotice({ kind: "idle", text: "" });
    apiJson("/dsh-purge/override", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: defaultOverride }),
    })
      .then((d) => {
        if (ticket !== actionTicket.current) return;
        if (!d || !d.ok) {
          setNotice({
            kind: "error",
            text: tr("err.save", { error: (d && d.error) || "" }),
          });
          return;
        }
        const unchanged = readPromptBox() === defaultOverride;
        if (typeof d.content === "string" && unchanged) {
          overrideRef.current = d.content;
          setOverride(d.content);
        }
        setNotice({
          kind: "ok",
          text: unchanged ? tr("saved.restoreInject") : t("panel.resetPending"),
        });
      })
      .catch((e) => {
        if (ticket !== actionTicket.current) return;
        setNotice({
          kind: "error",
          text: tr("err.save", { error: e.message }),
        });
      })
      .finally(() => {
        if (ticket === actionTicket.current) setPatchBusy(false);
      });
  }, [defaultOverride, t]);

  const waitHostAfterUninstall = useCallback((tr, ticket) => {
    const started = Date.now();
    const ping = () => {
      if (ticket !== actionTicket.current) return;
      fetch(apiUrl("/"), { cache: "no-store", credentials: "same-origin" })
        .then((r) => {
          if (ticket !== actionTicket.current) return;
          if (r.ok) {
            try {
              window.localStorage.removeItem("dshpp-theme");
              window.localStorage.removeItem("dshpp-theme-mode");
            } catch {
              /* ignore */
            }
            window.location.reload();
            return;
          }
          retry();
        })
        .catch(retry);
    };
    const retry = () => {
      if (ticket !== actionTicket.current) return;
      if (Date.now() - started > 90000) {
        setNotice({
          kind: "error",
          source: "uninstall",
          text: tr("restart.timeout"),
        });
        setUninstallBusy(false);
        return;
      }
      setTimeout(ping, 500);
    };
    setTimeout(ping, 800);
  }, []);

  const doUninstall = useCallback(async () => {
    if (writing.current || uninstallBusy) return;
    writing.current = true;
    const ticket = ++actionTicket.current;
    generation.current++;
    setUninstallBusy(true);
    setAskUninstall(false);
    setAskRestart(false);
    const tr = tRef.current;
    setNotice({
      kind: "waiting",
      source: "uninstall",
      text: tr("uninstall.applying"),
    });
    try {
      const d = await checkAction("uninstall", {}, ticket);
      if (ticket !== actionTicket.current) return;
      const failure = restoreFailure(d, tr);
      if (failure) throw Error(failure);
      setNotice({
        kind: "ok",
        source: "uninstall",
        text: hostText(tr, "uninstall.done", d.surface || hostSurfaceOf(state)),
      });
      if (!d.fullApp && (d.surface || hostSurfaceOf(state)) !== "desktop")
        waitHostAfterUninstall(tr, ticket);
    } catch (e) {
      if (ticket !== actionTicket.current) return;
      const action = tr("btn.uninstall");
      setNotice({
        kind: "error",
        action: "uninstall",
        source: e.unconfirmed ? "unconfirmed" : "uninstall",
        text: e.unconfirmed
          ? tr(
              e.disconnected && e.message !== "timeout"
                ? "action.disconnected"
                : "action.timeout",
              { action, error: e.message },
            )
          : e.confirmedFailure
            ? tr("action.failed", { action })
            : tr("uninstall.fail", { error: e.message }),
      });
      setUninstallBusy(false);
      if (e.unconfirmed || e.confirmedFailure) refreshStatus();
    } finally {
      writing.current = false;
    }
  }, [
    checkAction,
    refreshStatus,
    state,
    uninstallBusy,
    waitHostAfterUninstall,
  ]);

  const s = state;
  const scoped = !!s?.runtime_only;
  const paused = s?.paused;
  const limited = paused || s?.resume_restart_required;
  const incomplete = paused && s.pause_phase !== "paused";
  const located = !!(s && s.ai_base);
  const hostSurface = hostSurfaceOf(s);
  const desktopLikely =
    hostSurface === "desktop" || clientGuessSurface() === "desktop";
  const sealedReady =
    !located &&
    desktopLikely &&
    !!(s && (s.asar_still_sealed || s.desktop_exe || s.desktop_install));
  const evidence = patchEvidence(s);
  const counts =
    evidence.kind === "detail" ? patchGroupCounts(evidence.rows) : null;
  const versions = (updateInfo && updateInfo.versions) || [];
  const channelNow = (updateInfo && updateInfo.channel) || channel || "stable";
  const localVer =
    (s && s.plugin_version) || (updateInfo && updateInfo.localVersion) || "";
  const renderEdition = (id) => {
    const lane = (updateInfo && updateInfo.lanes && updateInfo.lanes[id]) || {};
    const ceiling = listedCeiling(
      versions,
      localVer || (updateInfo && updateInfo.localVersion),
    );
    const list = versions.filter(
      (item) => item.channel === id && keepListedVersion(item, ceiling),
    );
    const selectedRef = pick[id] || "";
    const hit =
      list.find((item) => item.ref === selectedRef) ||
      preferListed(list, localVer, updateInfo && updateInfo.pin);
    const onLane = channelNow === id;
    const noBeta =
      id === "beta" &&
      Array.isArray(updateInfo && updateInfo.versions) &&
      !list.length;
    const pickedOther = Boolean(hit && selectedRef && !hit.current);
    const thisJob = updateJob && updateJob.id === id ? updateJob : null;
    let actionLabel = t("btn.checkUpdate");
    let actionKind;
    let actionClick = () => checkUpdate(id);
    let actionDisabled = updateBusy || Boolean(noBeta);
    if (noBeta) {
      actionLabel = t("update.noBeta");
      actionClick = () => {};
    } else if (pickedOther) {
      actionLabel = t("update.switch");
      actionKind = "primary";
      actionClick = () => switchSelected(id);
    } else if (!onLane) {
      actionLabel =
        id === "beta" ? t("channel.useBeta") : t("channel.useStable");
      actionKind = "primary";
      actionClick = () => changeChannel(id);
    } else if (canApplyUpdate && lane.hasUpdate) {
      actionLabel = t("btn.doUpdate");
      actionKind = "primary";
      actionClick = () => doUpdate(id);
    }
    if (thisJob) {
      if (thisJob.kind === "check") actionLabel = t("btn.checkUpdate.busy");
      else if (thisJob.kind === "done") actionLabel = t("btn.doUpdate.busy");
      else actionLabel = t("update.switching");
    }
    return h(
      "div",
      {
        className: "dshpp-edition" + (onLane ? " is-on" : ""),
        "aria-label": t("channel." + id),
      },
      h(
        "span",
        { className: "dshpp-edition-name" },
        t("channel." + id),
        onLane
          ? h("em", { className: "dshpp-now-mark" }, t("update.current"))
          : null,
      ),
      h(
        "select",
        {
          className: "dshpp-field dshpp-ver",
          value: list.length ? (hit && hit.ref) || "" : "",
          disabled: updateBusy || !list.length,
          onChange: (e) =>
            setPick((prev) =>
              Object.assign({}, prev, { [id]: e.target.value }),
            ),
          "aria-label": t("update.pick"),
        },
        list.length
          ? list.map((item) =>
              h(
                "option",
                {
                  key: item.ref + (item.sha || ""),
                  value: item.ref,
                },
                versionChoiceLabel(item, t),
              ),
            )
          : h(
              "option",
              { value: "" },
              noBeta ? t("update.noBeta") : t("update.pick"),
            ),
      ),
      h(
        Btn,
        {
          tiny: true,
          kind: actionKind,
          disabled: actionDisabled,
          onClick: actionClick,
        },
        actionLabel,
      ),
    );
  };
  return h(
    "section",
    { className: "dshpp-panel", "aria-label": t("purge.title") },
    h(
      "div",
      { hidden: page !== "status", className: "dshpp-status-body" },
      h(
        "div",
        { className: "dshpp-status-head" },
        h(StatusHeadline, { state: s, counts }),
        h(
          "div",
          { className: "dshpp-status-ops" },
          (!scoped || paused) &&
            h(
              Btn,
              {
                kind: "primary",
                className: "dshpp-btn-apply",
                disabled:
                  !s?.ok ||
                  repairBusy ||
                  !!s?.runtime_issue ||
                  patchBusy ||
                  uninstallBusy ||
                  !!s?.resume_restart_required ||
                  !!s?.pause_error ||
                  (!community && !paused && !overrideLoaded),
                onClick: () => doAction("apply", "action.apply"),
              },
              pendingAction === "apply"
                ? t("btn.apply.busy")
                : t("btn.apply") +
                    (!limited && counts?.pending ? " " + counts.pending : ""),
            ),
          community &&
            typeof s?.paused === "boolean" &&
            (!limited || incomplete) &&
            h(
              Btn,
              {
                disabled:
                  repairBusy ||
                  !!patchBusy ||
                  uninstallBusy ||
                  !!s?.pause_error ||
                  s?.ok !== true,
                onClick: () => {
                  if (window.confirm(hostText(t, "pause.confirm", s?.surface)))
                    doAction("pause", "btn.pause");
                },
              },
              pendingAction === "pause"
                ? t("btn.apply.busy")
                : t(incomplete ? "pause.retry" : "btn.pause"),
            ),
          h(
            "button",
            {
              type: "button",
              className: "dshpp-scan",
              onClick: refreshStatus,
              disabled: repairBusy || patchBusy || uninstallBusy,
              title: t("scan.hint"),
            },
            scannedAt ? t("scan.recent", { time: scannedAt }) : t("scan.hint"),
          ),
        ),
      ),
      s?.ok && sealedReady
        ? h("p", { className: "dshpp-status-note" }, t("panel.sealed"))
        : null,
      limited &&
        h(
          "p",
          {
            className: "dshpp-status-note",
            role: incomplete ? "alert" : "status",
          },
          s.pause_error ||
            hostText(
              t,
              incomplete
                ? "pause.incomplete"
                : s.pause_restart_required
                  ? "pause.requested"
                  : s.resume_restart_required
                    ? "pause.resume"
                    : "pause.stopped",
              s.surface,
            ),
        ),
      !adminNotice &&
        !(limited && ["pause", "resume"].includes(notice.source)) &&
        noticeNode(notice),
      (s?.runtime_issue || repair) &&
        h(
          "section",
          {
            className: "dshpp-fold is-open",
            "aria-live": "polite",
            style: { overflowWrap: "anywhere" },
          },
          repairBusy
            ? h("p", null, repair.step || t("runtime.busy"))
            : h(
                "div",
                null,
                repair?.error && h("p", { role: "alert" }, repair.error),
                repair?.result &&
                  !s.runtime_issue &&
                  h(
                    "p",
                    null,
                    t("runtime.done"),
                    repair.result.backup &&
                      h(
                        "span",
                        null,
                        " ",
                        t("runtime.backup"),
                        " ",
                        repair.result.backup,
                      ),
                    ...(repair.result.warnings || []),
                  ),
                s?.runtime_issue &&
                  h(
                    "div",
                    null,
                    h("p", { role: "alert" }, s.runtime_issue.error),
                    h(
                      "details",
                      null,
                      h("summary", null, t("runtime.details")),
                      h(
                        "p",
                        null,
                        "DSH ",
                        s.runtime_issue.version,
                        " · ",
                        s.runtime_issue.code,
                      ),
                      h(
                        "code",
                        null,
                        s.runtime_issue.path,
                        s.runtime_issue.target &&
                          " → " + s.runtime_issue.target,
                      ),
                    ),
                    s.runtime_issue.repairable &&
                      (confirmRepair
                        ? h(
                            "div",
                            null,
                            h("p", null, t("runtime.help")),
                            h(
                              Btn,
                              {
                                kind: "primary",
                                onClick: beginRepair,
                                disabled: patchBusy || uninstallBusy,
                              },
                              t("runtime.confirm"),
                            ),
                            h(
                              Btn,
                              { onClick: () => setConfirmRepair(false) },
                              t("runtime.cancel"),
                            ),
                          )
                        : h(
                            Btn,
                            {
                              kind: "primary",
                              onClick: () => setConfirmRepair(true),
                              disabled: patchBusy || uninstallBusy,
                            },
                            t("runtime.repair"),
                          )),
                    h(
                      Btn,
                      {
                        onClick: refreshStatus,
                        disabled: patchBusy || uninstallBusy,
                      },
                      t("runtime.check"),
                    ),
                  ),
              ),
        ),
      page === "status" &&
        h(
          "div",
          { className: "dshpp-snapshot" },
          !limited && s?.ok && h(ScopeSummary, { state: s, active }),
          h(CopyDiagnostics, { state: s, versions: displayVersions }),
        ),
      page === "status" &&
        !limited &&
        h(
          "section",
          { className: "dshpp-tolerance" },
          h(
            "div",
            { className: "dshpp-tolerance-head" },
            h("strong", null, t("tolerance.title")),
            h("span", null, t("tolerance.subtitle")),
          ),
          h(
            "div",
            {
              className:
                "dshpp-tolerance-grid" +
                (readSettings && !scoped ? " is-triple" : ""),
            },
            readSettings &&
              !scoped &&
              h(
                "div",
                { className: "dshpp-tolerance-pair" },
                h(PatchGroupSwitches, { state: s, onSaved: refreshStatus }),
              ),
            h(CompactionGuardSection, {
              active,
              namespace: s?.draft_namespace ?? null,
            }),
          ),
        ),
      !limited &&
        scoped &&
        h(
          "details",
          {
            className: "dshpp-fold dshpp-shared",
            open: !!(
              s.shared_patch_error ||
              s.shared_patch_detected ||
              s.preset_restart_required ||
              s.preset_mode === "invalid" ||
              s.session_log_exclusion === false
            ),
          },
          h(
            "summary",
            null,
            s.preset_mode === "invalid"
              ? t("panel.invalidScope")
              : t("overview.isolation"),
          ),
          h(
            "p",
            null,
            s.shared_patch_error ||
              (s.shared_patch_detected
                ? t("panel.legacy")
                : s.preset_restart_required
                  ? hostText(t, "panel.restart", s.surface)
                  : hostText(t, "panel.native", s.surface)),
          ),
          h(
            "p",
            null,
            s.session_log_exclusion ? t("panel.logs") : t("panel.noLogs"),
          ),
          s.shell_patches?.length > 0 &&
            h(
              "p",
              null,
              t("panel.shell", {
                patches: s.shell_patches
                  .map((id) => "#" + id)
                  .join(t("panel.shellSeparator")),
              }),
            ),
        ),

      !limited && !scoped && h(PatchHealth, { state: s }),

      !limited &&
        h(
          "details",
          {
            className: "dshpp-fold dshpp-patch-details",
            open: !scoped && !!counts?.issues,
          },
          h(
            "summary",
            { className: "dshpp-fold-t" },
            t("detail.title"),
            h(
              "span",
              { className: "dshpp-fold-n" },
              !s
                ? t("detail.reading")
                : s.ok === false
                  ? t("detail.unknown")
                  : scoped
                    ? t("overview.diskOnly")
                    : s.ai_base
                      ? counts
                        ? `${counts.applied} / ${counts.denom}`
                        : t("evidence." + evidence.kind)
                      : t("detail.unlocated"),
            ),
          ),
          h(PatchGroups, {
            state: s,
            key: !scoped && counts?.issues ? "issues" : "normal",
            focusIssues: !scoped,
          }),
        ),
      page === "status" &&
        !limited &&
        readSettings &&
        !scoped &&
        h(HooksDenySection, { onSaved: refreshStatus }),

      page === "status" &&
        h(
          "details",
          {
            className: "dshpp-fold dshpp-admin",
            onToggle: (e) => setAdminOpen(e.currentTarget.open),
          },
          h("summary", null, t("overview.advanced")),
          h(
            "div",
            { className: "dshpp-admin-actions" },
            !limited &&
              h(
                Btn,
                {
                  kind: "danger",
                  disabled: !s?.ok || repairBusy || patchBusy || uninstallBusy,
                  onClick: () => doAction("revert", "action.revert"),
                },
                pendingAction === "revert"
                  ? t("btn.apply.busy")
                  : t("btn.revert"),
              ),
            h(
              Btn,
              {
                kind: "solid-danger",
                disabled: !s?.ok || repairBusy || patchBusy || uninstallBusy,
                onClick: () => setAskUninstall(true),
              },
              uninstallBusy ? t("btn.uninstall.busy") : t("btn.uninstall"),
            ),
          ),
          adminNotice && noticeNode(notice),
          h("p", { className: "dshpp-hint" }, t("overview.adminHint")),
          !limited && !scoped && h(PatchApplySteps, { surface: s?.surface }),
          !limited &&
            !scoped &&
            h("p", { className: "dshpp-hint" }, t("apply.hint")),
        ),
      askUninstall
        ? h(
            "div",
            {
              className: "dshpp-modal-bg",
              role: "dialog",
              "aria-modal": "true",
              "aria-labelledby": "dshpp-uninstall-title",
              onClick: (e) => {
                if (e.target === e.currentTarget && !uninstallBusy)
                  setAskUninstall(false);
              },
            },
            h(
              "div",
              { className: "dshpp-modal" },
              h("h4", { id: "dshpp-uninstall-title" }, t("uninstall.title")),
              h("p", null, t("uninstall.body")),
              h(
                "div",
                { className: "dshpp-modal-ops" },
                h(
                  Btn,
                  {
                    disabled: uninstallBusy,
                    onClick: () => setAskUninstall(false),
                  },
                  t("uninstall.cancel"),
                ),
                h(
                  Btn,
                  {
                    kind: "solid-danger",
                    disabled: uninstallBusy,
                    onClick: doUninstall,
                  },
                  t("uninstall.confirm"),
                ),
              ),
            ),
          )
        : null,
      s?.ok === true && !s.ai_base
        ? h(
            "p",
            {
              className: "dshpp-hint",
              style: {
                margin: "8px 0 0",
                color: "var(--dshpp-danger, #c44)",
                fontSize: 12,
              },
            },
            hostText(t, "warn.noRoot", hostSurface),
          )
        : null,
      !limited && s && s.ai_base && s.override_status === "missing"
        ? h(
            "p",
            {
              className: "dshpp-hint",
              style: {
                margin: "8px 0 0",
                color: "var(--dshpp-mute)",
                fontSize: 12,
              },
            },
            t("warn.noInject"),
          )
        : null,
      askRestart
        ? h(RestartAsk, {
            t: t,
            theme: detectHostTheme(),
            onLater: () => {
              suppressRestartAsk.current = true;
              setAskRestart(false);
            },
            onRestart: () => {
              suppressRestartAsk.current = true;
              setAskRestart(false);
              restartDsh(
                setNotice,
                function () {},
                t,
                hostSurface,
                refreshStatus,
              );
            },
          })
        : null,
    ),
    h(
      "div",
      { hidden: page !== "prompt" },
      h(
        "div",
        { className: "dshpp-sub" },
        h("h4", null, t("override.title")),
        h(
          "div",
          { className: "dshpp-row", style: { margin: 0 } },
          h(
            Btn,
            {
              kind: "primary",
              tiny: true,
              disabled: patchBusy || !overrideLoaded,
              onClick: saveOverride,
            },
            t("btn.saveInject"),
          ),
          h(
            Btn,
            {
              tiny: true,
              disabled: patchBusy || !overrideLoaded || !defaultOverride,
              onClick: restoreOverride,
            },
            t("btn.restoreInject"),
          ),
        ),
      ),
      h("textarea", {
        className: "dshpp-area",
        ref: promptAreaRef,
        "aria-label": t("panel.content"),
        disabled: !overrideLoaded,
        value: override,
        onChange: (e) => {
          overrideRef.current = e.target.value;
          setOverride(e.target.value);
        },
        spellCheck: false,
        placeholder: "",
      }),
      noticeNode(notice),
      promptBoxEmpty(override)
        ? h(
            "p",
            {
              className: "dshpp-hint",
              style: {
                margin: "8px 0 0",
                color: "var(--dshpp-danger, #c44)",
                fontSize: 12,
              },
            },
            t("need.prompt"),
          )
        : null,
    ),
    h(
      "div",
      { hidden: page !== "more" },
      h(
        "div",
        { className: "dshpp-sub" },
        h("h4", null, t("own.title")),
        h(
          "div",
          { className: "dshpp-row", style: { margin: 0 } },
          h(
            Btn,
            {
              kind: "primary",
              tiny: true,
              disabled: !ownLoaded || ownBusy,
              onClick: saveOwnServers,
            },
            t("own.save"),
          ),
        ),
      ),
      h("textarea", {
        className: "dshpp-area",
        "aria-label": t("panel.servers"),
        disabled: !ownLoaded,
        value: ownServers,
        onChange: (e) => {
          ownRef.current = e.target.value;
          setOwnServers(e.target.value);
        },
        spellCheck: false,
        rows: 4,
        style: { minHeight: 96 },
      }),
      h(
        "p",
        {
          className: "dshpp-hint",
          style: {
            margin: "8px 0 0",
            color: "var(--dshpp-mute)",
            fontSize: 12,
          },
        },
        t("own.hint"),
      ),
      noticeNode(notice),
    ),
  );
}
