"use client";
import { useEffect, useState } from "react";
import { androidCalendar, googleCalendar } from "@/lib/sequel.mjs";
import { siteUrl } from "@/lib/site";

// 아이폰은 캘린더 파일을, 안드로이드는 구글 캘린더 앱을, PC는 구글 캘린더 웹을 연다.
export function KeepDate({ at, minutes, title, ics, path }: { at: string; minutes?: number; title: string; ics: string; path: string }) {
  const [device, setDevice] = useState<"apple" | "android" | "pc">("pc");
  const [tried, setTried] = useState(false);
  useEffect(() => setDevice(/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? "apple" : /Android/.test(navigator.userAgent) ? "android" : "pc"), []);
  const file = siteUrl + ics, event = { at, minutes, title, url: siteUrl + path };
  return <>
    <a className="textlink dark" onClick={() => setTried(true)} {...(device === "apple" ? { href: ics } : device === "android" ? { href: androidCalendar({ ...event, ics: file }) } : { href: googleCalendar(event), target: "_blank", rel: "noreferrer" })}>내 캘린더에 담기</a>
    {tried && device === "android" && <a className="textlink" href={ics}>안 열리면 파일로 담기</a>}
  </>;
}
