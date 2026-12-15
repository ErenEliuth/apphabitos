export default function LoadingSkeleton({ titulo }: { titulo: string }) {
  return (
    <main className="min-h-screen animate-rise pb-32 pt-8" aria-busy="true">
      <p className="sr-only">Cargando {titulo}…</p>
      <div className="h-9 w-44 animate-pulse rounded-lg bg-line/70" aria-hidden="true" />
      <div className="mt-2 h-4 w-56 animate-pulse rounded bg-line/60" aria-hidden="true" />
      <div className="mt-8 space-y-3" aria-hidden="true">
        <div className="h-24 animate-pulse rounded-2xl bg-line/50" />
        <div className="h-14 animate-pulse rounded-xl bg-line/40" />
        <div className="h-14 animate-pulse rounded-xl bg-line/40" />
        <div className="h-14 animate-pulse rounded-xl bg-line/40" />
      </div>
    </main>
  );
}
