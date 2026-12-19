export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 animate-pulse">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="h-4 w-20 rounded bg-stone-200 mb-3" />
          <div className="h-9 w-72 rounded bg-stone-200" />
          <div className="mt-3 h-4 w-64 rounded bg-stone-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-28 rounded-[10px] bg-stone-200" />
          <div className="h-10 w-36 rounded-[10px] bg-stone-200" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex gap-3">
              <div className="h-9 w-9 rounded-lg bg-stone-100" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-stone-200" />
                <div className="h-3 w-1/2 rounded bg-stone-100" />
              </div>
            </div>
            <div className="mt-5 h-5 w-20 rounded-full bg-stone-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
