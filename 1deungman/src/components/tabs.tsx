"use client";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

// 긴 화면을 탭으로 나눈다. 숨긴 탭도 첫 HTML에는 들어 있다. 탭은 내려가도 화면 위에 붙어 있다.
export function Tabs({ label, tabs }: { label: string; tabs: { key: string; name: string; body: ReactNode }[] }) {
  const [now, setNow] = useState(tabs[0].key);
  const top = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null);
  const go = (key: string) => {
    setNow(key);
    const y = top.current?.getBoundingClientRect().top ?? 0;
    if (y < 0) window.scrollBy(0, y); // 내려가 있었으면 새 탭의 처음부터 보인다
  };
  const arrow = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const i = (tabs.findIndex((t) => t.key === now) + step + tabs.length) % tabs.length;
    go(tabs[i].key);
    (bar.current?.children[i] as HTMLElement | undefined)?.focus();
  };
  return (
    <>
      <div ref={top} />
      <div className="view-tabs" role="tablist" aria-label={label} ref={bar} onKeyDown={arrow}>
        {tabs.map((t) => <button key={t.key} type="button" role="tab" id={`tab-${t.key}`} aria-controls={`panel-${t.key}`} aria-selected={now === t.key} tabIndex={now === t.key ? 0 : -1} onClick={() => go(t.key)}>{t.name}</button>)}
      </div>
      {tabs.map((t) => <div key={t.key} className="tab-panel" role="tabpanel" id={`panel-${t.key}`} aria-labelledby={`tab-${t.key}`} hidden={now !== t.key}>{t.body}</div>)}
    </>
  );
}
