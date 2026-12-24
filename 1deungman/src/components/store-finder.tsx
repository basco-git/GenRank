"use client";
import { useState, type FormEvent } from "react";
import { mapUrl } from "@/lib/site";
import { cleanArea, farText } from "@/lib/stores.mjs";

interface Store { id: string; name: string; address: string; phone: string; url: string; meters: number | null }

export function StoreFinder({ chains, name }: { chains: string[]; name: string }) {
  const [area, setArea] = useState("");
  const [stores, setStores] = useState<Store[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const find = async (where: object) => {
    setBusy(true); setNotice(""); setStores(null);
    try {
      const res = await fetch("/api/stores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chains, ...where }), signal: AbortSignal.timeout(12_000) });
      if (!res.ok) throw new Error();
      const list: Store[] = (await res.json()).stores;
      setStores(list);
      if (!list.length) setNotice("이 근처에서는 못 찾았어요. 시나 구 이름으로 넓혀 보세요.");
    } catch { setNotice("지금은 매장을 불러오지 못했어요. 아래 카카오맵에서 찾아 주세요."); }
    setBusy(false);
  };
  const byArea = (e: FormEvent) => {
    e.preventDefault();
    const a = cleanArea(area);
    if (a) find({ area: a }); else setNotice("동네 이름을 두 글자 이상 적어 주세요. 예: 수원 영통구");
  };
  const nearMe = () => {
    if (!navigator.geolocation) return setNotice("이 기기에서는 위치를 알 수 없어요. 동네 이름으로 찾아 주세요.");
    setBusy(true); setNotice("");
    const about = (n: number) => Math.round(n * 1000) / 1000; // 약 100m 단위로 흐리게 보낸다.
    navigator.geolocation.getCurrentPosition(
      (p) => find({ x: about(p.coords.longitude), y: about(p.coords.latitude) }),
      () => { setBusy(false); setNotice("위치를 받지 못했어요. 동네 이름으로 찾아 주세요."); },
      { timeout: 8000, maximumAge: 300_000 },
    );
  };

  return (
    <div className="stores">
      <form onSubmit={byArea}>
        <label htmlFor="area">{name} 사시는 동네</label>
        <div className="stores-row"><input id="area" value={area} onChange={(e) => setArea(e.target.value)} maxLength={20} placeholder="예: 수원 영통구" autoComplete="off" /><button type="submit" disabled={busy}>찾기</button></div>
      </form>
      <button type="button" className="textlink" onClick={nearMe} disabled={busy}>내 주변에서 찾기</button>
      <div role="status">{busy && <p>매장을 찾고 있어요…</p>}{notice && <p className="notice">{notice}</p>}</div>
      {stores && stores.length > 0 && (
        <ul className="store-list">
          {stores.map((s) => (
            <li key={s.id}>
              <b>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a> : s.name}</b>{s.meters !== null && <span className="far">{farText(s.meters)}</span>}
              <small>{s.address}</small>
              {s.phone && <a className="call" href={`tel:${s.phone}`}>전화로 재고 묻기 {s.phone}</a>}
            </li>
          ))}
        </ul>
      )}
      <p className="fine">매장 정보: 카카오맵. 위치는 매장을 찾는 데만 쓰고 저장하지 않아요. 카카오맵에서 직접 찾기: {chains.map((c, i) => <span key={c}>{i > 0 && ", "}<a href={mapUrl(c)} target="_blank" rel="noreferrer">{c}</a></span>)}</p>
    </div>
  );
}
