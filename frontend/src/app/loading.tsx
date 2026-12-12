/** Route-level loading UI shown while the Home screen streams in. */
export default function HomeLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10" aria-busy>
      <div className="app-skeleton h-3.5 w-32 rounded" />
      <div className="app-skeleton mt-4 h-8 w-64 rounded" />
      <div className="app-skeleton mt-3 h-4 w-80 max-w-full rounded" />
      <div className="mt-8 flex gap-2">
        {[0, 1, 2, 3].map((chip) => (
          <div key={chip} className="app-skeleton h-8 w-24 rounded-full" />
        ))}
      </div>
      <div className="app-skeleton mt-3 h-28 w-full rounded-xl" />
      <div className="app-skeleton mt-10 h-5 w-40 rounded" />
      <div className="mt-4 flex flex-col gap-2.5">
        {[0, 1, 2].map((row) => (
          <div key={row} className="app-skeleton h-[74px] rounded-xl" />
        ))}
      </div>
    </div>
  );
}
