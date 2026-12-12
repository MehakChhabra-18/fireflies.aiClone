"use client";

import { useState } from "react";

import { ImportTranscriptModal } from "@/components/import/ImportTranscriptModal";
import { CreateMeetingModal } from "@/components/meetings/CreateMeetingModal";
import { DeleteMeetingDialog } from "@/components/meetings/DeleteMeetingDialog";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { MeetingsHeader } from "@/components/meetings/MeetingsHeader";
import { MeetingsList } from "@/components/meetings/MeetingsList";
import { MeetingsToolbar } from "@/components/meetings/MeetingsToolbar";
import { useMeetings } from "@/hooks/useMeetings";
import { useParticipants } from "@/hooks/useParticipants";
import { useTopics } from "@/hooks/useTopics";
import type { Meeting } from "@/types/meeting";

/** Client container for the Meetings library route. */
export function MeetingsPage({ initialImportOpen = false }: { initialImportOpen?: boolean }) {
  const meetings = useMeetings();
  const participantsState = useParticipants();
  const topicsState = useTopics();

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(initialImportOpen);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [deleting, setDeleting] = useState<Meeting | null>(null);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <MeetingsHeader
        count={meetings.meetings.length}
        total={meetings.total}
        filtered={meetings.activeFilterCount > 0}
        onCreate={() => setCreateOpen(true)}
        onImport={() => setImportOpen(true)}
      />

      <MeetingsToolbar
        className="mt-5"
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

      <MeetingsList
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

      <CreateMeetingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={meetings.createMeeting}
      />
      <ImportTranscriptModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => meetings.refetch()}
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
    </div>
  );
}

export default MeetingsPage;
