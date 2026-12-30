import { Asterisk } from "@/components/site/Logo";

/** Oversized editorial page heading, shared by the inner pages. */
export function PageTitle({
  title, sub, points,
}: { title: string; sub?: string; points?: string[] }) {
  // keep the ornament glued to the last word so it never wraps alone
  const words = title.split(" ");
  const last = words.pop() ?? "";
  const head = words.join(" ");

  return (
    <header className="grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <h1 className="font-display text-[clamp(2.7rem,8vw,6.5rem)] font-black leading-[1.2] text-balance">
          {head && <>{head} </>}
          <span className="whitespace-nowrap">
            {last}
            <Asterisk className="ms-3 inline-block size-[0.5em] align-middle" color="var(--color-brand)" />
          </span>
        </h1>
        {sub && <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">{sub}</p>}
      </div>
      {points && (
        <ul className="space-y-4 border-s border-line ps-6 text-sm text-muted">
          {points.map((p) => (
            <li key={p} className="leading-7">{p}</li>
          ))}
        </ul>
      )}
    </header>
  );
}
