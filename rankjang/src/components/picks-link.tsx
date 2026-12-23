"use client";
import Link from "next/link";
import { usePicks } from "./picks-store";
export function PicksLink() {
  const n = usePicks().length;
  return <Link href="/picks">찜한 가전{n > 0 && <b className="count">{n}</b>}</Link>;
}
