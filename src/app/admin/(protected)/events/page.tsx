"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface EventRow {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "open" | "closed";
  results_published: boolean;
}

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");

  async function load() {
    const res = await fetch("/api/admin/events");
    const json = await res.json();
    setEvents(json.data?.events ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, slug, status: "draft" }),
    });
    setTitle("");
    setSlug("");
    await load();
  }

  async function setStatus(id: string, status: "draft" | "open" | "closed") {
    await fetch(`/api/admin/events/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold">Voting Events Management</h1>

      <form onSubmit={handleCreate} className="grid gap-3 rounded-lg border border-border bg-white p-5 md:grid-cols-3">
        <Input placeholder="Event Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <Input placeholder="event-slug-2026" value={slug} onChange={(e) => setSlug(e.target.value)} required />
        <Button type="submit">
          <Plus className="h-4 w-4" />
          Create Event
        </Button>
      </form>

      <div className="space-y-3">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-white p-5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="font-serif text-lg font-semibold">{ev.title}</p>
              <p className="tabular-nums-mono text-xs text-muted-foreground">{ev.slug}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={ev.status === "open" ? "success" : "outline"}>{ev.status}</Badge>
              <Button variant="outline" size="sm" onClick={() => setStatus(ev.id, "open")} disabled={ev.status === "open"}>
                Open Voting
              </Button>
              <Button variant="outline" size="sm" onClick={() => setStatus(ev.id, "closed")} disabled={ev.status === "closed"}>
                Close Voting
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
