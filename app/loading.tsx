export default function Loading() {
  return (
    <main
      className="container-page min-h-[60vh] py-8 sm:py-10"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      <p className="sr-only" role="status">
        Memuat halaman...
      </p>
      <div className="animate-pulse space-y-5">
        <div className="h-3 w-24 rounded bg-ink-100" />
        <div className="h-9 max-w-sm rounded-xl bg-ink-100" />
        <div className="h-4 max-w-xl rounded bg-ink-100" />
        <div className="grid gap-3 pt-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="surface overflow-hidden p-4">
              <div className="aspect-[4/3] rounded-xl bg-ink-100" />
              <div className="mt-4 h-3 w-1/3 rounded bg-ink-100" />
              <div className="mt-2 h-5 rounded bg-ink-100" />
              <div className="mt-2 h-4 w-2/3 rounded bg-ink-100" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
