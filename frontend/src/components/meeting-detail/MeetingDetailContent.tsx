"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { useToast } from "@/components/common/Toast";
import { DeleteMeetingDialog } from "@/components/meetings/DeleteMeetingDialog";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { MediaPlayer } from "@/components/meeting-detail/MediaPlayer";
import { MeetingDetailHeader } from "@/components/meeting-detail/MeetingDetailHeader";
import { SummaryPanel } from "@/components/meeting-detail/SummaryPanel";
import { TranscriptPanel } from "@/components/meeting-detail/TranscriptPanel";
import { NoteModal } from "@/components/notebook/NoteModal";
import type { MeetingDetailData, UseMeetingDetailResult } from "@/hooks/useMeetingDetail";
import { useMediaPlayer } from "@/hooks/useMediaPlayer";
import { useNoteTags } from "@/hooks/useNoteTags";
import { exportsApi, meetingsApi } from "@/lib/api";
import { formatClock } from "@/lib/format";
import { escapeHtml, summaryToNoteHtml } from "@/lib/note";
import type { Meeting, MeetingUpdateInput, TranscriptSegment } from "@/types/meeting";
import type { NoteDraft } from "@/types/note";
import type { ExportKind } from "@/types/search";

export interface MeetingDetailContentProps {
  data: MeetingDetailData;
  detail: UseMeetingDetailResult;
  initialSeconds?: number;
}

/** Playback length fallback: the transcript's real end, else the scheduled duration. */
function playbackDuration(meeting: Meeting, segments: TranscriptSegment[]): number {
  const lastEnd = segments.reduce((max, segment) => Math.max(max, segment.endSeconds), 0);
  return lastEnd > 0 ? lastEnd : meeting.durationMinutes * 60;
}

/** Ready-state layout: header, media player, then summary and transcript side by side. */
export function MeetingDetailContent({ data, detail, initialSeconds = 0 }: MeetingDetailContentProps) {
  const { meeting, segments, summary, actionItems, topics, annotations } = data;
  const router = useRouter();
  const toast = useToast();
  const noteTags = useNoteTags();

  const fallbackDuration = useMemo(
    () => playbackDuration(meeting, segments),
    [meeting, segments],
  );
  const audioUrl = meeting.hasAudio
    ? `${meetingsApi.audioUrl(meeting.id)}?v=${encodeURIComponent(meeting.updatedAt)}`
    : null;
  const player = useMediaPlayer(fallbackDuration, initialSeconds, audioUrl);

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<NoteDraft | null>(null);

  const noteMeeting = {
    id: meeting.id,
    title: meeting.title,
    startsAt: meeting.startsAt,
  };

  const measured = segments.some((segment) => !segment.timestampsEstimated);

  const handleGenerate = async () => {
    const stats = await detail.generate();
    if (stats) {
      toast.success(
        "AI summary ready",
        `${stats.actionItemsAdded} new action item${stats.actionItemsAdded === 1 ? "" : "s"}, ${stats.chaptersTotal} chapter${stats.chaptersTotal === 1 ? "" : "s"}.`,
      );
    } else {
      toast.error("AI generation failed", "See the summary panel for details.");
    }
  };

  const handleUpdate = async (meetingId: string, input: MeetingUpdateInput) => {
    const updated = await meetingsApi.update(meetingId, input);
    await detail.refresh();
    return updated;
  };

  const handleDelete = async (meetingId: string) => {
    await meetingsApi.remove(meetingId);
    router.push("/meetings");
  };

  const handleUploadAudio = async (file: File) => {
    setUploadError(null);
    setUploading(true);
    try {
      await meetingsApi.uploadAudio(meeting.id, file);
      await detail.refresh();
      toast.success("Recording attached", "Playback and transcript sync now use the real audio.");
    } catch (error: unknown) {
      setUploadError(error instanceof Error ? error.message : "The recording could not be uploaded.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAudio = async () => {
    setUploadError(null);
    try {
      await meetingsApi.removeAudio(meeting.id);
      await detail.refresh();
      toast.success("Recording removed", "The transcript, summary and action items are unchanged.");
    } catch (error: unknown) {
      setUploadError(error instanceof Error ? error.message : "The recording could not be removed.");
    }
  };

  const handleExport = (kind: ExportKind) => {
    exportsApi.download(meeting.id, kind);
    toast.success("Download started", "Your browser is saving the file now.");
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <MeetingDetailHeader
        meeting={meeting}
        onEdit={() => setEditing(true)}
        onDelete={() => setDeleting(true)}
        onExport={handleExport}
        onAddToNotebook={() =>
          setNoteDraft({
            meetingId: meeting.id,
            meeting: noteMeeting,
            title: `${meeting.title} — note`,
            source: "meeting",
          })
        }
        canExportTranscript={segments.length > 0}
        canExportVtt={measured}
        canExportSummary={summary !== null}
      />

      <div className="mt-6">
        <MediaPlayer
          player={player}
          hasAudio={meeting.hasAudio}
          audioName={meeting.audioOriginalName}
          audioContentType={meeting.audioContentType}
          audioSizeBytes={meeting.audioSizeBytes}
          transcriptDuration={fallbackDuration}
          uploading={uploading}
          uploadError={uploadError}
          onUpload={(file) => void handleUploadAudio(file)}
          onRemoveAudio={() => void handleRemoveAudio()}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <SummaryPanel
          summary={summary}
          actionItems={actionItems}
          topics={topics}
          participants={meeting.participants}
          position={player.position}
          hasTranscript={segments.length > 0}
          generating={detail.generating}
          generateError={detail.generateError}
          onGenerate={() => void handleGenerate()}
          onSeek={player.seek}
          onCreateActionItem={detail.createActionItem}
          onUpdateActionItem={detail.updateActionItem}
          onSaveToNotebook={
            summary
              ? () =>
                  setNoteDraft({
                    meetingId: meeting.id,
                    meeting: noteMeeting,
                    title: `${meeting.title} — AI summary`,
                    content: summaryToNoteHtml({
                      content: summary.content,
                      decisions: summary.decisions,
                      nextSteps: summary.nextSteps,
                    }),
                    source: "summary",
                  })
              : undefined
          }
        />

        <TranscriptPanel
          segments={segments}
          annotations={annotations}
          position={player.position}
          isPlaying={player.isPlaying}
          onSeek={player.seek}
          onCreateAnnotation={detail.createAnnotation}
          onUpdateAnnotation={detail.updateAnnotation}
          onDeleteAnnotation={detail.deleteAnnotation}
          onSaveToNotebook={(segment: TranscriptSegment) =>
            setNoteDraft({
              meetingId: meeting.id,
              meeting: noteMeeting,
              title: `Note from ${formatClock(segment.startSeconds)} — ${segment.speakerName}`,
              content: `<p><strong>${escapeHtml(segment.speakerName)}</strong> · ${formatClock(
                segment.startSeconds,
              )}</p><blockquote>${escapeHtml(segment.text)}</blockquote>`,
              source: "transcript",
              sourceSegmentId: segment.id,
              sourceStartSeconds: segment.startSeconds,
            })
          }
        />
      </div>

      {noteDraft ? (
        <NoteModal
          key={`${noteDraft.sourceSegmentId ?? noteDraft.source ?? "meeting"}-${noteDraft.sourceStartSeconds ?? "new"}`}
          draft={noteDraft}
          tagSuggestions={noteTags.tags}
          onClose={() => setNoteDraft(null)}
          onSaved={(saved) => {
            setNoteDraft(null);
            toast.success("Saved to Notebook", `"${saved.title}" is in your notebook.`);
          }}
        />
      ) : null}

      <EditMeetingModal
        meeting={editing ? meeting : null}
        onClose={() => setEditing(false)}
        onUpdate={handleUpdate}
      />
      <DeleteMeetingDialog
        meeting={deleting ? meeting : null}
        onClose={() => setDeleting(false)}
        onDelete={handleDelete}
      />
    </div>
  );
}

export default MeetingDetailContent;
