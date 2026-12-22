import Link from 'next/link';

export type HighlightItem = {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  badge: string;
};

type Props = {
  headingId: string;
  title: string;
  items: HighlightItem[];
};

// 「よく見られている過去問」「求められている過去問」の一覧（該当がなければ何も表示しない）
export function HighlightList({ headingId, title, items }: Props) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="text-xl font-extrabold tracking-tight">{title}</h2>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {items.map(item => (
          <li key={item.id}>
            <Link
              href={`/subject/${item.subjectId}`}
              className="flex h-full min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="min-w-0 flex-1">
                <span className="block break-words text-base font-bold">{item.title}</span>
                <span className="block break-words text-sm text-muted-foreground">{item.description}</span>
              </span>
              <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-secondary-foreground">
                {item.badge}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
