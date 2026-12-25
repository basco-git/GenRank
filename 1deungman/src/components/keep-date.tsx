"use client";
import { useEffect, useState } from "react";
import { googleCalendar } from "@/lib/sequel.mjs";
import { siteUrl } from "@/lib/site";

interface Item { label: string; at: string; minutes?: number; title: string }
// 아이폰은 캘린더 파일을 바로 열고, 그 밖에는 구글 캘린더 일정 화면을 연다. 어느 쪽도 파일을 내려받지 않는다.
export function KeepDate({ items, ics, path }: { items: Item[]; ics: string; path: string }) {
  const [apple, setApple] = useState(false);
  useEffect(() => setApple(/iPhone|iPad|Macintosh/.test(navigator.userAgent)), []);
  if (apple) return <a className="big plain" href={ics}>내 캘린더에 {items.length > 1 ? "두 날 모두 " : ""}담기</a>;
  return <>{items.map((i) => <a key={i.label} className="big plain" href={googleCalendar({ at: i.at, minutes: i.minutes, title: i.title, url: siteUrl + path })} target="_blank" rel="noreferrer">{i.label} 캘린더에 담기</a>)}</>;
}
