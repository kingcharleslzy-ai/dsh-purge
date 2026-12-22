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
  unavailableStatus,
  responseNeedsPrompt,
} from "../api/client.js";
import {
  patchEvidence,
  patchGroupCounts,
  PatchGroups,
  PatchHealth,
  PatchApplySteps,
} from "./patch-status.js";
import { noticeNode, Btn } from "./primitives.js";
import { CompactionGuardSection } from "./compaction-guard.js";
import { HooksDenySection } from "./advanced.js";
import { RestartAsk, restartDsh, detectHostTheme } from "./restart.js";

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
} = {}) {
  const t = useT();
  const tRef = useRef(t);
  tRef.current = t;
  const [state, setState] = useState(null);
  const [scannedAt, setScannedAt] = useState(null);
  useEffect(() => {
    if (onStatus) onStatus(state);
  }, [state, onStatus]);
  const [repair, setRepair] = useState(null);
  const [confirmRepair, setConfirmRepair] = useState(false);
  const [pendingAction, setPatchBusy] = useState(false);
  const patchBusy = !!pendingAction;
  const [askRestart, setAskRestart] = useState(false);
  const suppressRestartAsk = useRef(false);
  const [askUninstall, setAskUninstall] = useState(false);
  const [uninstallBusy, setUninstallBusy] = useState(false);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  const actionTicket = useRef(0);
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
          setNotice({
            kind: "error",
            source: "status",
            text: tr("err.status", { error: (d && d.error) || "bad response" }),
          });
        }
      })
      .catch((e) => {
        if (ticket !== generation.current) return;
        setState(unavailableStatus(e));
        setNotice({
          kind: "error",
          source: "status",
          text: tr("err.status", { error: e.message }),
        });
      });
    if (poll === true) return request;
  }, []);
  useEffect(() => {
    if (active) refreshStatus();
    return () => {
      generation.current++;
    };
  }, [active, refreshStatus]);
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

  const rejectNeedPrompt = useCallback((tr) => {
    setAskRestart(false);
    setNotice({ kind: "error", text: tr("need.prompt") });
    setTimeout(() => window.alert(tr("need.prompt")), 0);
  }, []);

  const doAction = useCallback(
    (action, actionKey) => {
      const tr = tRef.current;
      const label = tr(actionKey);
      const ticket = ++actionTicket.current;
      const run = () => {
        setPatchBusy(action);
        setAskRestart(false);
        setNotice({ kind: "idle", text: "" });
        const resume = action === "apply" && state?.paused;
        // Ignore pre-write status reads. apiJson also invalidates the shared GET.
        generation.current++;
        apiJson("/dsh-purge/" + action, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(resume ? { resume: true } : {}),
        })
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
                text: tr(
                  action === "pause" ? "pause.requested" : "revert.done",
                ),
                source: action,
              });
              refreshStatus();
              return;
            }
            if (!d.ok) {
              if (resume) refreshStatus();
              setNotice({
                kind: "error",
                text: tr("err.action", {
                  action: label,
                  error: [
                    d.error || "",
                    ...runtimeRepairDetails(d.cli_repair),
                  ].join("\n"),
                }),
              });
              return;
            }
            if (action === "apply" && d.complete === false) {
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
                text: tr("pause.resume"),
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
            if (e.status === 409 || resume || action !== "apply")
              refreshStatus();
            const timedOut =
              [408, 504].includes(e.status) ||
              /\btime(?:d)?\s*out\b/i.test(e.message);
            const text = e.hostBusy
              ? tr("action.busy")
              : timedOut
                ? tr("action.timeout", { action: label, error: e.message })
                : tr("err.action", { action: label, error: e.message });
            setNotice({ kind: "error", text });
          })
          .finally(() => {
            if (ticket === actionTicket.current) setPatchBusy(false);
          });
      };
      run();
    },
    [refreshStatus, rejectNeedPrompt, state],
  );

  const waitHostAfterUninstall = useCallback((tr) => {
    const started = Date.now();
    const ping = () => {
      fetch(apiUrl("/"), { cache: "no-store", credentials: "same-origin" })
        .then((r) => {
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
      if (Date.now() - started > 90000) {
        setNotice({ kind: "error", text: tr("restart.timeout") });
        setUninstallBusy(false);
        return;
      }
      setTimeout(ping, 500);
    };
    setTimeout(ping, 800);
  }, []);

  const doUninstall = useCallback(() => {
    setUninstallBusy(true);
    setAskUninstall(false);
    setAskRestart(false);
    const tr = tRef.current;
    setNotice({ kind: "ok", text: tr("uninstall.applying") });
    apiJson("/dsh-purge/uninstall", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    })
      .then((d) => {
        if (!d || !d.ok) throw new Error((d && d.error) || "uninstall failed");
        setNotice({
          kind: "ok",
          text:
            (d && d.note) ||
            hostText(tr, "uninstall.done", d.surface || hostSurfaceOf(state)),
        });
        if (
          (d && d.surface) === "desktop" ||
          (d && d.fullApp) ||
          hostSurfaceOf(state) === "desktop"
        )
          return;
        waitHostAfterUninstall(tr);
      })
      .catch((e) => {
        const msg = String((e && e.message) || e || "");
        if (/failed to fetch|networkerror|load failed/i.test(msg)) {
          setNotice({
            kind: "ok",
            text: hostText(tr, "uninstall.done", hostSurfaceOf(state)),
          });
          if (
            hostSurfaceOf(state) === "desktop" ||
            clientGuessSurface() === "desktop"
          )
            return;
          waitHostAfterUninstall(tr);
          return;
        }
        setNotice({
          kind: "error",
          text: tr("uninstall.fail", { error: msg }),
        });
        setUninstallBusy(false);
      });
  }, [state, waitHostAfterUninstall]);

  const s = state;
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
  return h(
    "section",
    { className: "dshpp-panel", "aria-label": t("purge.title") },
    h(
      "div",
      { hidden: page !== "status" },
      h(
        "div",
        { className: "dshpp-status-head" },
        h("h3", { className: "dshpp-status-title" }, t("status.title")),
        h(
          "div",
          { className: "dshpp-status-ops" },
          h(
            Btn,
            {
              kind: "primary",
              className: "dshpp-btn-apply",
              disabled:
                repairBusy ||
                !!s?.runtime_issue ||
                patchBusy ||
                uninstallBusy ||
                !!s?.resume_restart_required ||
                !!s?.pause_error,
              onClick: () => doAction("apply", "action.apply"),
            },
            pendingAction === "apply"
              ? t("btn.apply.busy")
              : t("btn.apply") +
                  (!limited && counts?.pending ? " " + counts.pending : ""),
          ),
          !limited &&
            h(
              Btn,
              {
                kind: "danger",
                disabled: repairBusy || patchBusy || uninstallBusy,
                onClick: () => doAction("revert", "action.revert"),
              },
              pendingAction === "revert"
                ? t("btn.apply.busy")
                : t("btn.revert"),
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
                  if (window.confirm(t("pause.confirm")))
                    doAction("pause", "btn.pause");
                },
              },
              pendingAction === "pause"
                ? t("btn.apply.busy")
                : t(incomplete ? "pause.retry" : "btn.pause"),
            ),
          h(
            Btn,
            {
              kind: "solid-danger",
              disabled: repairBusy || patchBusy || uninstallBusy,
              onClick: () => setAskUninstall(true),
            },
            uninstallBusy ? t("btn.uninstall.busy") : t("btn.uninstall"),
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
      !located
        ? h(
            "p",
            { className: "dshpp-status-note" },
            sealedReady ? t("panel.sealed") : t("metric.unlocated"),
          )
        : null,
      limited &&
        h(
          "p",
          {
            className: "dshpp-status-note",
            role: incomplete ? "alert" : "status",
          },
          s.pause_error ||
            t(
              incomplete
                ? "pause.incomplete"
                : s.pause_restart_required
                  ? "pause.requested"
                  : s.resume_restart_required
                    ? "pause.resume"
                    : "pause.stopped",
            ),
        ),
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
      !limited && h(PatchHealth, { state: s }),
      !limited &&
        h(
          "details",
          { className: "dshpp-fold dshpp-patch-details" },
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
                  : s.ai_base
                    ? counts
                      ? `${counts.applied} / ${counts.denom}`
                      : t("evidence." + evidence.kind)
                    : t("detail.unlocated"),
            ),
          ),
          h(PatchGroups, { state: s }),
        ),
      !limited && h(PatchApplySteps, null),
      page === "status" &&
        !limited &&
        h(
          CompactionGuardSection,
          { active },
          h(HooksDenySection, { onSaved: refreshStatus }),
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
      !limited &&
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
          t("apply.hint"),
        ),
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
  );
}
