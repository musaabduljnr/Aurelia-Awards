"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/features/admin/ConfirmDialog";
import type { CategoryResultSummary } from "@/lib/results-calculator";

interface EventRow {
  id: string;
  title: string;
  status: "draft" | "open" | "closed";
  results_published: boolean;
  published_at: string | null;
}

export default function AdminResultsPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [preview, setPreview] = useState<CategoryResultSummary[]>([]);
  const [totalEventVotes, setTotalEventVotes] = useState(0);
  const [confirmAction, setConfirmAction] = useState<{
    eventId: string;
    action: "publish" | "unpublish";
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function loadEvents() {
    const res = await fetch("/api/admin/events");
    const json = await res.json();
    const list: EventRow[] = json.data?.events ?? [];
    setEvents(list);
    if (!selectedEventId && list[0]?.id) setSelectedEventId(list[0].id);
  }

  async function loadPreview(eventId: string) {
    if (!eventId) return;
    const res = await fetch(`/api/admin/results?eventId=${eventId}`);
    const json = await res.json();
    setPreview(json.data?.categories ?? []);
    setTotalEventVotes(json.data?.totalEventVotes ?? 0);
  }

  useEffect(() => {
    loadEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedEventId) loadPreview(selectedEventId);
  }, [selectedEventId]);

  async function handleConfirm() {
    if (!confirmAction) return;
    setErrorMsg(null);
    const endpoint =
      confirmAction.action === "publish"
        ? `/api/admin/events/${confirmAction.eventId}/publish-results`
        : `/api/admin/events/${confirmAction.eventId}/unpublish-results`;

    const res = await fetch(endpoint, { method: "POST" });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json?.error?.message ?? "Operation failed.");
    }
    setConfirmAction(null);
    await loadEvents();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold">Results Management &amp; Preview</h1>
        <p className="text-sm text-muted-foreground">
          Public results remain hidden until voting is closed and explicitly published.
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      <div className="space-y-4">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-white p-5 sm:flex-row sm:items-center"
          >
            <div>
              <h2 className="font-serif text-lg font-semibold">{ev.title}</h2>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant="outline">Voting: {ev.status}</Badge>
                <Badge variant={ev.results_published ? "success" : "warning"}>
                  {ev.results_published ? "Published" : "Unpublished"}
                </Badge>
              </div>
            </div>

            <div className="flex gap-2">
              {!ev.results_published ? (
                <Button
                  disabled={ev.status !== "closed"}
                  onClick={() => setConfirmAction({ eventId: ev.id, action: "publish" })}
                >
                  Publish Official Results
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setConfirmAction({ eventId: ev.id, action: "unpublish" })}
                >
                  Unpublish Results
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <section className="space-y-4 rounded-lg border border-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold">
            Live Results Preview ({totalEventVotes} total votes)
          </h2>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="h-10 rounded-md border border-input bg-white px-3 text-sm"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
        </div>

        {preview.length === 0 ? (
          <p className="text-sm text-muted-foreground">No categories or votes for this event yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {preview.map((cat) => (
              <div key={cat.categoryId} className="rounded-md border border-border p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{cat.categoryName}</h3>
                  <span className="tabular-nums-mono text-xs text-muted-foreground">
                    {cat.totalVotes} votes
                  </span>
                </div>
                <div className="mt-3 space-y-2 text-sm">
                  {cat.nominees.map((n) => (
                    <div key={n.nominationId} className="flex items-center justify-between">
                      <span>
                        <span className="tabular-nums-mono mr-2 text-xs text-muted-foreground">#{n.rank}</span>
                        {n.celebrityName}
                        {n.isWinner && <Badge variant="success" className="ml-2">Winner</Badge>}
                        {n.isTied && !n.isWinner && <Badge variant="warning" className="ml-2">Tied</Badge>}
                      </span>
                      <span className="tabular-nums-mono font-semibold">
                        {n.voteCount} ({n.percentageShare}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.action === "publish" ? "Publish Official Results" : "Unpublish Results"}
        description={
          confirmAction?.action === "publish"
            ? "Once published, official results will be visible on the Public Voting Portal."
            : "Unpublishing will immediately hide results from the Public Voting Portal."
        }
        destructive={confirmAction?.action === "unpublish"}
        confirmLabel={confirmAction?.action === "publish" ? "Publish Results" : "Unpublish"}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
