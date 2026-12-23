import Link from "next/link";
import { groups } from "@/lib/data";
export function GroupTabs({ current }: { current?: string }) {
  return (
    <nav className="tabs" aria-label="제품군">
      {groups.map((g) => <Link key={g.slug} href={`/${g.slug}`} aria-current={g.slug === current ? "page" : undefined}>{g.name}</Link>)}
    </nav>
  );
}
