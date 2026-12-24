"use client";
import { togglePick, usePicks, type Pick } from "./picks-store";
export function PickButton(p: Pick) {
  const on = usePicks().some((x) => x.g === p.g && x.id === p.id);
  return <button type="button" aria-pressed={on} onClick={() => togglePick(p)}>{on ? "찜 취소" : "찜하기"}</button>;
}
