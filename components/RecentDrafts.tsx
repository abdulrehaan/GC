import type { Saved } from "@/lib/recent";
import { hookOf } from "@/lib/text";

type Props = { drafts: Saved[]; disabled: boolean; onOpen: (draft: Saved) => void; onClear: () => void };

const when = (time: number) => new Date(time).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function RecentDrafts({ drafts, disabled, onOpen, onClear }: Props) {
  if (!drafts.length) return null;
  return (
    <section aria-labelledby="recent" className="mt-5 rounded-md border border-line bg-white p-6 shadow-paper">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 id="recent" className="text-xl font-bold">Recent drafts</h2>
        <button type="button" onClick={onClear} className="min-h-11 font-semibold text-deep underline underline-offset-4">Clear all</button>
      </div>
      <p className="mb-3 text-[.95rem] text-soft">Text only, saved in this browser.</p>
      <ul className="grid grid-cols-1 gap-2">
        {drafts.map((draft) => (
          <li key={draft.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onOpen(draft)}
              className="w-full rounded-lg border-[1.5px] border-line px-4 py-2.5 text-left transition-colors enabled:hover:border-cobalt enabled:hover:bg-field disabled:cursor-progress disabled:opacity-60"
            >
              <span className="block truncate font-semibold">{hookOf(draft.text)}</span>
              <span className="block truncate text-[.95rem] text-soft">{draft.brief.format} for {draft.brief.product}</span>
              <span className="block text-[.95rem] text-soft">{when(draft.time)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
