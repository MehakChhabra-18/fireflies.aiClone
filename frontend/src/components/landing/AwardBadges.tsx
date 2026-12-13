const badges = [
  { title: "High Performer", season: "Winter 2024" },
  { title: "High Performer", season: "Winter 2024" },
  { title: "Momentum Leader", season: "2025" },
  { title: "Best Software Top 100", season: "2025" },
  { title: "Best Software Top 50", season: "2025" },
  { title: "Leader", season: "2025" },
  { title: "High Performer", season: "Winter 2024" },
  { title: "Leader", season: "Winter 2024" },
];

export function AwardBadges() {
  return (
    <div className="mt-12 flex flex-wrap justify-center gap-4">
      {badges.map((badge, index) => (
        <div
          key={`${badge.title}-${badge.season}-${index}`}
          className="relative flex h-[110px] w-[100px] flex-col items-center justify-center overflow-hidden bg-white px-2 text-center shadow-[0_2px_8px_rgba(24,24,27,0.08)]"
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 82%, 50% 100%, 0 82%)" }}
        >
          <span className="absolute inset-x-0 top-0 h-1.5 bg-[#ff492c]" aria-hidden />
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#ff492c] text-[6px] font-bold text-white">
            G2
          </span>
          <p className="mt-1.5 text-[8.5px] font-bold leading-[1.15] text-zinc-800">
            {badge.title}
          </p>
          <p className="mt-1 text-[6.5px] font-medium uppercase tracking-wide text-zinc-500">
            {badge.season}
          </p>
          <span className="absolute inset-x-0 bottom-0 h-4 bg-[#7c3aed]/15" aria-hidden />
        </div>
      ))}
    </div>
  );
}

export default AwardBadges;
