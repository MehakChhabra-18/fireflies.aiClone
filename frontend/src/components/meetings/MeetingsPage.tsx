"use client";

import { Cloud, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AskFredSidePanel } from "@/components/assistant/AskFredSidePanel";
import { ImportTranscriptModal } from "@/components/import/ImportTranscriptModal";
import { CreateMeetingModal } from "@/components/meetings/CreateMeetingModal";
import { DeleteMeetingDialog } from "@/components/meetings/DeleteMeetingDialog";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { GoogleDriveImportModal } from "@/components/meetings/GoogleDriveImportModal";
import { MeetingsChannelList } from "@/components/meetings/MeetingsChannelList";
import { MeetingsToolbar } from "@/components/meetings/MeetingsToolbar";
import { useToast } from "@/components/common/Toast";
import { useMeetings, type MeetingFilters } from "@/hooks/useMeetings";
import { useParticipants } from "@/hooks/useParticipants";
import { useTopics } from "@/hooks/useTopics";
import { cn } from "@/lib/cn";
import type { Meeting } from "@/types/meeting";

/** Client container for the Meetings library route. */
export function MeetingsPage({
  initialImportOpen = false,
  initialChannel = "my",
  initialCreateOpen = false,
  initialImportSource = "file",
  initialFilters = {},
}: {
  initialImportOpen?: boolean;
  initialChannel?: "my" | "all" | "voice";
  initialCreateOpen?: boolean;
  initialImportSource?: "file" | "paste";
  initialFilters?: Partial<MeetingFilters>;
}) {
  const router = useRouter();
  const meetings = useMeetings(initialFilters);
  const participantsState = useParticipants();
  const topicsState = useTopics();
  const toast = useToast();

  const [createOpen, setCreateOpen] = useState(initialCreateOpen);
  const [importOpen, setImportOpen] = useState(initialImportOpen);
  const [driveOpen, setDriveOpen] = useState(false);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [deleting, setDeleting] = useState<Meeting | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const google = params.get("google");
    if (!google) return;
    if (google === "connected") {
      toast.success("Google Drive connected", "Choose a recording to import.");
    } else {
      toast.error(
        "Google Drive connection failed",
        "Check the OAuth configuration and try again.",
      );
    }
    params.delete("google");
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}`,
    );
  }, [toast]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (initialChannel === "my") params.delete("channel");
    else params.set("channel", initialChannel);
    const setOrDelete = (key: string, value: string) => {
      if (value) params.set(key, value);
      else params.delete(key);
    };
    setOrDelete("q", meetings.filters.search.trim());
    setOrDelete("participant", meetings.filters.participant);
    setOrDelete("topic", meetings.filters.topic);
    setOrDelete("start", meetings.filters.startDate);
    setOrDelete("end", meetings.filters.endDate);
    if (meetings.filters.sort === "newest") params.delete("sort");
    else params.set("sort", meetings.filters.sort);
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    if (`${window.location.pathname}${window.location.search}` !== next) {
      window.history.replaceState(null, "", next);
    }
  }, [meetings.filters, initialChannel]);

  const isVoice = initialChannel === "voice";
  const panel =
    initialChannel === "my"
      ? {
          contextLabel: "My Meetings",
          subtitle: "Get ready for your meeting",
          suggestions: [
            { label: "My action items", emoji: "✅" },
            { label: "Key decisions", emoji: "🧠" },
            { label: "Key initiatives", emoji: "🚀" },
          ],
        }
      : {
          contextLabel: initialChannel === "voice" ? "Voice Agent Meetings" : "All Meetings",
          subtitle: "Get ready for your meeting",
          suggestions: [
            { label: "Key initiatives", emoji: "🚀" },
            { label: "Summarize the channel", emoji: "📝" },
            { label: "Product feedback", emoji: "💬" },
          ],
        };

  return (
    <div className="flex h-[calc(100dvh-72px)] w-full">
      <section className="flex min-w-0 flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto w-full max-w-[900px]">
          {isVoice ? (
            <div className="flex min-h-[560px] flex-col items-center justify-center text-center">
              <div className="flex flex-col items-center gap-3" aria-hidden>
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex h-[46px] items-center gap-3 rounded-[8px] border border-line bg-elevated px-3",
                      index === 1 ? "w-full max-w-[416px]" : "w-full max-w-[336px]",
                    )}
                  >
                    <span className="app-skeleton h-5 w-5 rounded-[4px]" />
                    <span className="app-skeleton h-2 w-24 rounded" />
                  </div>
                ))}
              </div>
              <h1 className="mt-14 text-[20px] font-semibold text-ink">
                Let a voice agent take your meetings
              </h1>
              <p className="mt-2 max-w-[520px] text-[14px] leading-relaxed text-ink-dim">
                Create a voice agent to attend meetings on your behalf, or explore existing agents.
              </p>
              <button
                type="button"
                onClick={() =>
                  toast.info("Voice Agents", "Voice agent creation is not connected in this demo.")
                }
                className="mt-8 flex h-10 items-center gap-2 rounded-md bg-[linear-gradient(145deg,#7c3aed,#6d28d9)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#6d28d9]"
              >
                <Plus className="h-4 w-4" aria-hidden />
                Create
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
                <MeetingsToolbar
                  className="min-w-0 flex-1"
                  filters={meetings.filters}
                  participants={participantsState.participants}
                  topics={topicsState.topics}
                  activeFilterCount={meetings.activeFilterCount}
                  isFetching={meetings.isFetching}
                  onSearchChange={meetings.setSearch}
                  onParticipantChange={meetings.setParticipant}
                  onTopicChange={meetings.setTopic}
                  onStartDateChange={meetings.setStartDate}
                  onEndDateChange={meetings.setEndDate}
                  onSortChange={meetings.setSort}
                  onClear={meetings.clearFilters}
                />
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDriveOpen(true)}
                    aria-label="Import from Google Drive"
                    title="Import from Google Drive"
                    className="flex h-9 items-center gap-1.5 rounded-md border border-line bg-elevated px-3 text-[12.5px] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
                  >
                    <Cloud className="h-4 w-4" aria-hidden />
                    <span className="hidden sm:inline">Google Drive</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    aria-label="New meeting"
                    title="New meeting"
                    className="flex h-9 items-center gap-1.5 rounded-md border border-line bg-elevated px-3 text-[12.5px] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                    <span className="hidden sm:inline">New meeting</span>
                  </button>
                </div>
              </div>

              <MeetingsChannelList
                className="mt-4"
                status={meetings.status}
                meetings={meetings.meetings}
                total={meetings.total}
                hasMore={meetings.hasMore}
                loadingMore={meetings.loadingMore}
                error={meetings.error}
                activeFilterCount={meetings.activeFilterCount}
                onEdit={setEditing}
                onDelete={setDeleting}
                onLoadMore={meetings.loadMore}
                onRetry={meetings.refetch}
                onClearFilters={meetings.clearFilters}
                onCreate={() => setCreateOpen(true)}
              />
            </>
          )}
        </div>
      </section>

      <AskFredSidePanel {...panel} />

      <CreateMeetingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={meetings.createMeeting}
      />
      <ImportTranscriptModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => meetings.refetch()}
        initialSource={initialImportSource}
      />
      <EditMeetingModal
        meeting={editing}
        onClose={() => setEditing(null)}
        onUpdate={meetings.updateMeeting}
      />
      <DeleteMeetingDialog
        meeting={deleting}
        onClose={() => setDeleting(null)}
        onDelete={meetings.deleteMeeting}
      />
      <GoogleDriveImportModal
        open={driveOpen}
        onClose={() => setDriveOpen(false)}
        onImported={(meetingId) => router.push(`/meetings/${meetingId}`)}
      />
    </div>
  );
}

export default MeetingsPage;
