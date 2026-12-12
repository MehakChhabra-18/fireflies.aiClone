/** Loading placeholder that mirrors the detail layout so nothing jumps on load. */
export function MeetingDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading meeting"
      className="mx-auto w-full max-w-7xl animate-pulse px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
    >
      <div className="h-3 w-24 rounded bg-elevated" />
      <div className="mt-4 h-7 w-2/3 max-w-md rounded bg-elevated" />
      <div className="mt-3 h-3.5 w-56 rounded bg-elevated" />
      <div className="mt-6 h-[108px] rounded-xl border border-line bg-surface" />
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
          <div className="h-20 rounded-lg bg-elevated" />
          <div className="h-3 w-24 rounded bg-elevated" />
          <div className="h-3 w-full rounded bg-elevated" />
          <div className="h-3 w-5/6 rounded bg-elevated" />
          <div className="h-3 w-2/3 rounded bg-elevated" />
        </div>
        <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex gap-3">
              <div className="h-7 w-7 shrink-0 rounded-full bg-elevated" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-40 rounded bg-elevated" />
                <div className="h-3 w-full rounded bg-elevated" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MeetingDetailSkeleton;
