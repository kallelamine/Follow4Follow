"use client";

import { ExternalLink, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { getDeviceFingerprint } from "@/lib/fingerprint";
import { Button } from "./ui/Button";

const HEARTBEAT_MS = 6000;

type TaskPayload = {
  task: {
    id: string;
    actionType: string;
    reward: number;
    assignedAt: string;
    minCompleteAt: string;
    minSessionSeconds: number;
  } | null;
  campaign?: {
    id: string;
    platform: string;
    actionType: string;
    targetUrl: string;
  };
};

type EngagementStatus = {
  heartbeatIntervalSec: number;
  heartbeats: number;
  visibleHeartbeats: number;
  requiredHeartbeats: number;
  requiredVisibleHeartbeats: number;
  engagementOk: boolean;
  degraded: boolean;
};

const platformLabel: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  twitter: "X / Twitter",
  other: "Social",
};

export function TaskPanel({
  onCreditsChange,
}: {
  onCreditsChange: (n: number) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<TaskPayload | null>(null);
  const [dwellStart, setDwellStart] = useState<number | null>(null);
  const [linkOpened, setLinkOpened] = useState(false);
  const [engagement, setEngagement] = useState<EngagementStatus | null>(null);
  const [now, setNow] = useState(Date.now());

  const minCompleteAt = payload?.task ? new Date(payload.task.minCompleteAt).getTime() : 0;
  const timerReady = payload?.task && now >= minCompleteAt;
  const canComplete = Boolean(
    timerReady && engagement?.engagementOk && linkOpened,
  );

  const refreshEngagement = useCallback(async (taskId: string) => {
    try {
      const s = await api<EngagementStatus>(`/tasks/session/status?taskId=${encodeURIComponent(taskId)}`);
      setEngagement(s);
    } catch {
      setEngagement(null);
    }
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const tid = payload?.task?.id;
    if (!tid) {
      setEngagement(null);
      setLinkOpened(false);
      return;
    }
    void refreshEngagement(tid);
    const poll = window.setInterval(() => void refreshEngagement(tid), 2000);
    return () => window.clearInterval(poll);
  }, [payload?.task?.id, refreshEngagement]);

  useEffect(() => {
    const tid = payload?.task?.id;
    if (!tid || !linkOpened) return;

    const send = () => {
      const visible = typeof document !== "undefined" && document.visibilityState === "visible";
      void api("/tasks/session/heartbeat", {
        method: "POST",
        body: JSON.stringify({ taskId: tid, visible }),
      }).catch(() => {});
      void refreshEngagement(tid);
    };

    const hb = window.setInterval(send, HEARTBEAT_MS);
    send();
    return () => window.clearInterval(hb);
  }, [payload?.task?.id, linkOpened, refreshEngagement]);

  const secondsLeft = useMemo(() => {
    if (!payload?.task) return 0;
    return Math.max(0, Math.ceil((minCompleteAt - now) / 1000));
  }, [minCompleteAt, now, payload?.task]);

  async function loadTask() {
    setLoading(true);
    setError(null);
    setLinkOpened(false);
    setDwellStart(null);
    setEngagement(null);
    try {
      const data = await api<TaskPayload>("/tasks/get");
      setPayload(data);
      if (!data.task) {
        setError("No tasks available — create a campaign or check back soon.");
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load task");
    } finally {
      setLoading(false);
    }
  }

  async function openTarget(url: string, taskId: string) {
    setError(null);
    try {
      await api("/tasks/session/start", {
        method: "POST",
        body: JSON.stringify({ taskId }),
      });
      setLinkOpened(true);
      setDwellStart(Date.now());
      window.open(url, "_blank", "noopener,noreferrer");
      void refreshEngagement(taskId);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not start task session");
    }
  }

  async function complete() {
    if (!payload?.task) return;
    setBusy(true);
    setError(null);
    try {
      const dwellSeconds = dwellStart ? Math.floor((Date.now() - dwellStart) / 1000) : 0;
      const fp = await getDeviceFingerprint();
      const res = await api<{ credits: number }>("/tasks/complete", {
        method: "POST",
        body: JSON.stringify({
          taskId: payload.task.id,
          dwellSeconds,
          deviceFingerprint: fp,
        }),
      });
      onCreditsChange(res.credits);
      setPayload(null);
      setDwellStart(null);
      setLinkOpened(false);
      setEngagement(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Complete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-5 shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Tasks</h2>
          <p className="text-sm text-slate-400">
            Proof-of-attention: open link + heartbeats · switch back to this tab a few times
          </p>
        </div>
        <Button variant="action" onClick={loadTask} disabled={loading}>
          {loading ? "Finding…" : "Earn credits"}
        </Button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      )}

      {payload?.task && payload.campaign && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-xl">
              <Sparkles className="h-6 w-6 text-[#9333EA]" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {platformLabel[payload.campaign.platform] ?? payload.campaign.platform}
              </p>
              <p className="text-lg font-semibold text-white capitalize">
                {payload.campaign.actionType}
              </p>
              <p className="text-sm text-[#FACC15]">+{payload.task.reward} credits</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void openTarget(payload.campaign!.targetUrl, payload.task!.id)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#2563EB]/40 bg-[#2563EB]/10 px-4 py-3 text-sm font-semibold text-[#93C5FD] transition hover:bg-[#2563EB]/20"
          >
            Open target <ExternalLink className="h-4 w-4" />
          </button>
          {!linkOpened && (
            <p className="mt-2 text-xs text-amber-200/90">
              You must use this button so we can record engagement. Opening the URL elsewhere won’t count.
            </p>
          )}

          <div className="mt-4 grid gap-2 rounded-xl border border-slate-700 bg-slate-900/40 px-3 py-2 text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Timer</span>
              <span className="font-mono text-white">{secondsLeft > 0 ? `${secondsLeft}s` : "Ready"}</span>
            </div>
            {engagement && (
              <>
                <div className="flex justify-between">
                  <span>Heartbeats (page alive)</span>
                  <span className="font-mono">
                    {engagement.heartbeats}/{engagement.requiredHeartbeats}{" "}
                    {engagement.engagementOk ? "✓" : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Visible tab pings</span>
                  <span className="font-mono">
                    {engagement.visibleHeartbeats}/{engagement.requiredVisibleHeartbeats}
                  </span>
                </div>
                {engagement.degraded && (
                  <p className="text-amber-200/80">
                    Dev mode: Redis off — proofs stored in memory only. Use Redis in production.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#EF4444] transition-all"
              style={{
                width: `${Math.min(
                  100,
                  ((now - new Date(payload.task.assignedAt).getTime()) /
                    (payload.task.minSessionSeconds * 1000)) *
                    100,
                )}%`,
              }}
            />
          </div>

          <div className="mt-4 flex gap-3">
            <Button
              variant="success"
              className="flex-1"
              disabled={!canComplete || busy}
              onClick={complete}
            >
              {busy ? "Submitting…" : "Mark complete"}
            </Button>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            We can’t read Instagram/TikTok servers to verify a follow — nobody can, without their official
            APIs + your login. We verify you stayed in the flow: session start, timed heartbeats, and some
            time with this tab visible.
          </p>
        </div>
      )}
    </div>
  );
}
