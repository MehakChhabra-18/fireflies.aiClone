import { Badge } from "@/components/common/Badge";
import type { MeetingStatus } from "@/types/meeting";

const toneByStatus: Record<MeetingStatus, "success" | "accent" | "danger"> = {
  processed: "success",
  processing: "accent",
  failed: "danger",
};

const labelByStatus: Record<MeetingStatus, string> = {
  processed: "Processed",
  processing: "Processing",
  failed: "Failed",
};

/** Compact status pill shared by the meetings list. */
export function MeetingStatusBadge({ status }: { status: MeetingStatus }) {
  return <Badge tone={toneByStatus[status]}>{labelByStatus[status]}</Badge>;
}

export default MeetingStatusBadge;
