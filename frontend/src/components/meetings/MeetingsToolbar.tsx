"use client";

import { CalendarDays, Check, Loader2, Tag, User, X } from "lucide-react";

import { Button } from "@/components/common/Button";
import { Dropdown, DropdownCaret } from "@/components/common/Dropdown";
import { SearchInput } from "@/components/common/SearchInput";
import type { MeetingFilters } from "@/hooks/useMeetings";
import { cn } from "@/lib/cn";
import type { Participant, SortOption } from "@/types/meeting";
import type { TopicCount } from "@/types/search";

export interface MeetingsToolbarProps {
  filters: MeetingFilters;
  participants: Participant[];
  topics: TopicCount[];
  activeFilterCount: number;
  isFetching: boolean;
  onSearchChange: (value: string) => void;
  onParticipantChange: (value: string) => void;
  onTopicChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onSortChange: (value: SortOption) => void;
  onClear: () => void;
  className?: string;
}

const sortLabels: Record<SortOption, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
};

const controlClasses =
  "h-9 rounded-lg border border-line bg-surface text-[13px] text-ink transition-colors hover:border-line-strong focus-within:border-accent/60";

/** Search, participant filter, date range, sort and the clear action. */
export function MeetingsToolbar({
  filters,
  participants,
  topics,
  activeFilterCount,
  isFetching,
  onSearchChange,
  onParticipantChange,
  onTopicChange,
  onStartDateChange,
  onEndDateChange,
  onSortChange,
  onClear,
  className,
}: MeetingsToolbarProps) {
  const selectedParticipant = participants.find(
    (person) => person.email === filters.participant,
  );
  const participantLabel = filters.participant
    ? (selectedParticipant?.name ?? filters.participant)
    : "All participants";

  const selectedTopic = topics.find((topic) => topic.name === filters.topic);
  const topicLabel = filters.topic ? (selectedTopic?.name ?? filters.topic) : "All topics";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2",
        className,
      )}
    >
      <SearchInput
        value={filters.search}
        onValueChange={onSearchChange}
        placeholder="Search meetings by title…"
        aria-label="Search meetings by title"
        className="w-full sm:w-72"
      />

      <Dropdown
        align="start"
        width={260}
        items={[
          {
            id: "all",
            label: "All participants",
            icon: filters.participant ? undefined : Check,
            onSelect: () => onParticipantChange(""),
          },
          ...participants.map((person) => ({
            id: person.id,
            label: person.name,
            icon: filters.participant === person.email ? Check : undefined,
            onSelect: () => onParticipantChange(person.email),
          })),
        ]}
        trigger={(props) => (
          <button
            ref={props.ref}
            type="button"
            onClick={props.onClick}
            aria-expanded={props["aria-expanded"]}
            aria-haspopup={props["aria-haspopup"]}
            aria-controls={props["aria-controls"]}
            className={cn(
              controlClasses,
              "flex max-w-[220px] items-center gap-2 px-3 text-ink-dim",
              filters.participant && "text-ink",
            )}
          >
            <User className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
            <span className="truncate">{participantLabel}</span>
            <DropdownCaret open={props.open} />
          </button>
        )}
      />

      <Dropdown
        align="start"
        width={220}
        items={[
          {
            id: "all-topics",
            label: "All topics",
            icon: filters.topic ? undefined : Check,
            onSelect: () => onTopicChange(""),
          },
          ...topics.map((topic) => ({
            id: topic.name,
            label: `${topic.name} (${topic.count})`,
            icon: filters.topic === topic.name ? Check : undefined,
            onSelect: () => onTopicChange(topic.name),
          })),
        ]}
        trigger={(props) => (
          <button
            ref={props.ref}
            type="button"
            onClick={props.onClick}
            aria-expanded={props["aria-expanded"]}
            aria-haspopup={props["aria-haspopup"]}
            aria-controls={props["aria-controls"]}
            className={cn(
              controlClasses,
              "flex max-w-[200px] items-center gap-2 px-3 text-ink-dim",
              filters.topic && "text-ink",
            )}
          >
            <Tag className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
            <span className="truncate">{topicLabel}</span>
            <DropdownCaret open={props.open} />
          </button>
        )}
      />

      <div className={cn(controlClasses, "flex items-center gap-1.5 px-2.5")}>
        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
        <input
          type="date"
          value={filters.startDate}
          onChange={(event) => onStartDateChange(event.target.value)}
          aria-label="From date"
          className="h-full w-[112px] bg-transparent text-[13px] text-ink outline-none"
        />
        <span className="text-ink-faint" aria-hidden>
          –
        </span>
        <input
          type="date"
          value={filters.endDate}
          onChange={(event) => onEndDateChange(event.target.value)}
          aria-label="To date"
          className="h-full w-[112px] bg-transparent text-[13px] text-ink outline-none"
        />
      </div>

      <Dropdown
        align="end"
        width={200}
        items={(["newest", "oldest"] as SortOption[]).map((option) => ({
          id: option,
          label: sortLabels[option],
          icon: filters.sort === option ? Check : undefined,
          onSelect: () => onSortChange(option),
        }))}
        trigger={(props) => (
          <button
            ref={props.ref}
            type="button"
            onClick={props.onClick}
            aria-expanded={props["aria-expanded"]}
            aria-haspopup={props["aria-haspopup"]}
            aria-controls={props["aria-controls"]}
            className={cn(controlClasses, "flex items-center gap-2 px-3 text-ink-dim")}
          >
            <span>{sortLabels[filters.sort]}</span>
            <DropdownCaret open={props.open} />
          </button>
        )}
      />

      {activeFilterCount > 0 ? (
        <Button
          variant="ghost"
          icon={<X className="h-3.5 w-3.5" aria-hidden />}
          onClick={onClear}
        >
          Clear
        </Button>
      ) : null}

      {isFetching ? (
        <Loader2
          className="h-3.5 w-3.5 animate-spin text-ink-faint"
          aria-label="Refreshing meetings"
        />
      ) : null}
    </div>
  );
}

export default MeetingsToolbar;
