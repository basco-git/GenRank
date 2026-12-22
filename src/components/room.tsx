"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { fmt, weekStart } from "@/lib/market";
import { linkedStock, ROOM_ITEMS, RoomGroup, RoomItem } from "@/lib/room";
import { useGame } from "./game";
import { DogMascots } from "./mascots";
import { GradeBadge, useMyGrade } from "./views";

const stockHref = (categoryKey: string, slug: string) => `/stock/${categoryKey}/${encodeURIComponent(slug)}`;

// 물건 그림은 전부 SVG 도형으로 그린다. 브랜드 로고·상표 이미지는 사용하지 않는다.
export function ItemArt({ item, large = false }: { item: RoomItem; large?: boolean }) {
  const c = item.color, a = item.accent;
  const common = { viewBox: "0 0 160 110", className: large ? "item-art large" : "item-art", role: "img", "aria-label": item.name } as const;
  switch (item.kind) {
    case "sofa": return <svg {...common}><rect x="18" y="42" width="124" height="42" rx="14" fill={c}/><rect x="8" y="58" width="28" height="34" rx="12" fill={c}/><rect x="124" y="58" width="28" height="34" rx="12" fill={c}/><rect x="38" y="30" width="38" height="38" rx="10" fill={a}/><rect x="84" y="30" width="38" height="38" rx="10" fill="#fff3bf"/><rect x="28" y="92" width="10" height="12" fill="#5b3a29"/><rect x="122" y="92" width="10" height="12" fill="#5b3a29"/></svg>;
    case "desk": return <svg {...common}><rect x="18" y="48" width="124" height="12" rx="3" fill={c}/><rect x="28" y="60" width="12" height="42" fill="#6f4a2f"/><rect x="120" y="60" width="12" height="42" fill="#6f4a2f"/><rect x="52" y="14" width="58" height="34" rx="4" fill={a}/><rect x="58" y="20" width="46" height="22" fill="#e0f2fe"/><path d="M62 37 L76 28 L88 33 L102 23" stroke="#c92a2a" strokeWidth="3" fill="none"/><rect x="74" y="48" width="14" height="5" fill={a}/></svg>;
    case "wardrobe": return <svg {...common}><rect x="38" y="8" width="84" height="96" rx="5" fill={c}/><line x1="80" y1="8" x2="80" y2="104" stroke="#5b3a29" strokeWidth="4"/><circle cx="70" cy="56" r="4" fill={a}/><circle cx="90" cy="56" r="4" fill={a}/><rect x="48" y="18" width="22" height="28" fill={a} opacity=".65"/><rect x="90" y="18" width="22" height="28" fill={a} opacity=".4"/></svg>;
    case "bed": return <svg {...common}><rect x="14" y="38" width="18" height="58" rx="6" fill="#8a5a3b"/><rect x="28" y="58" width="118" height="28" rx="8" fill={c}/><rect x="72" y="58" width="74" height="28" rx="8" fill={a}/><rect x="36" y="48" width="42" height="20" rx="9" fill="#fff"/><rect x="24" y="86" width="10" height="16" fill="#5b3a29"/><rect x="132" y="86" width="10" height="16" fill="#5b3a29"/></svg>;
    case "rug": return <svg {...common}><ellipse cx="80" cy="62" rx="70" ry="34" fill={c}/><ellipse cx="80" cy="62" rx="52" ry="24" fill={a}/><ellipse cx="80" cy="62" rx="34" ry="15" fill={c}/><path d="M28 62 H132 M80 30 V94" stroke="#fff" strokeWidth="3" opacity=".55"/></svg>;
    case "coffee": return <svg {...common}><rect x="42" y="14" width="76" height="72" rx="10" fill={c}/><rect x="54" y="26" width="52" height="24" rx="5" fill="#e5e7eb"/><circle cx="80" cy="38" r="8" fill={a}/><rect x="70" y="54" width="20" height="12" fill="#9ca3af"/><path d="M62 82 h36 l-5 18 h-26z" fill="#fff" stroke="#d1d5db"/><path d="M98 86 q18 3 8 13" fill="none" stroke="#d1d5db" strokeWidth="4"/></svg>;
    case "tv": return <svg {...common}><rect x="14" y="16" width="132" height="76" rx="7" fill={c}/><rect x="24" y="26" width="112" height="56" fill="#0f2f3f"/><path d="M34 68 L58 48 L78 58 L104 34 L126 44" stroke={a} strokeWidth="5" fill="none"/><circle cx="104" cy="34" r="6" fill="#facc15"/><rect x="70" y="92" width="20" height="8" fill={c}/><rect x="48" y="100" width="64" height="5" fill={c}/></svg>;
    case "speaker": return <svg {...common}><rect x="48" y="10" width="64" height="92" rx="10" fill={c}/><circle cx="80" cy="38" r="15" fill="#3f3f46" stroke={a} strokeWidth="4"/><circle cx="80" cy="76" r="22" fill="#3f3f46" stroke={a} strokeWidth="5"/><circle cx="80" cy="76" r="8" fill={a}/></svg>;
    case "console": return <svg {...common}><rect x="48" y="12" width="64" height="72" rx="9" fill={c} stroke="#9ca3af"/><rect x="60" y="24" width="40" height="34" fill="#bbf7d0"/><path d="M64 50 L78 36 L88 44 L98 30" stroke={a} strokeWidth="4" fill="none"/><circle cx="66" cy="70" r="6" fill="#c92a2a"/><circle cx="94" cy="70" r="6" fill={a}/><path d="M48 84 q-24 10 -12 22 M112 84 q24 10 12 22" stroke="#9ca3af" strokeWidth="8" fill="none" strokeLinecap="round"/></svg>;
    case "poster": return <svg {...common}><rect x="34" y="8" width="92" height="94" fill={a}/><rect x="43" y="17" width="74" height="76" fill={c}/><circle cx="98" cy="38" r="13" fill="#f59e0b"/><path d="M43 82 L72 52 L88 68 L102 56 L117 82 Z" fill="#365314"/><rect x="56" y="86" width="48" height="4" fill="#78350f"/></svg>;
    case "map": return <svg {...common}><rect x="24" y="14" width="112" height="82" rx="5" fill={c} stroke={a} strokeWidth="4"/><path d="M38 72 Q62 38 84 58 T124 34" stroke={a} strokeWidth="4" fill="none" strokeDasharray="7 6"/><circle cx="38" cy="72" r="7" fill="#c92a2a"/><path d="M124 18 c10 12 4 20 0 28 c-4-8-10-16 0-28z" fill="#c92a2a"/><circle cx="124" cy="30" r="4" fill="#fff"/></svg>;
    case "petbed": return <svg {...common}><ellipse cx="80" cy="72" rx="64" ry="28" fill={c}/><ellipse cx="80" cy="66" rx="48" ry="20" fill="#fff1f2"/><ellipse cx="80" cy="68" rx="34" ry="13" fill={c}/><circle cx="52" cy="58" r="10" fill="#fff"/><circle cx="108" cy="58" r="10" fill="#fff"/><path d="M68 68 q12-10 24 0" stroke={a} strokeWidth="4" fill="none"/></svg>;
    case "plant": return <svg {...common}><path d="M58 62 h44 l-6 42 h-32z" fill={c}/><rect x="54" y="54" width="52" height="12" rx="4" fill="#92400e"/><path d="M80 56 C80 34 64 28 48 34 C58 50 70 54 80 56 C80 30 96 20 114 28 C106 48 92 54 80 56 C78 36 86 20 98 12 C104 34 94 50 80 56" fill={a}/></svg>;
    case "lamp": return <svg {...common}><path d="M52 48 L68 12 h24 l16 36z" fill={c}/><rect x="77" y="48" width="6" height="44" fill={a}/><ellipse cx="80" cy="100" rx="30" ry="7" fill={a}/><circle cx="80" cy="38" r="12" fill="#fef3c7"/></svg>;
    case "phone": return <svg {...common}><rect x="56" y="8" width="48" height="86" rx="9" fill={c}/><rect x="64" y="18" width="32" height="58" fill="#ecfdf5"/><path d="M68 62 L78 46 L86 54 L94 34" stroke="#c92a2a" strokeWidth="4" fill="none"/><circle cx="80" cy="85" r="4" fill="#e5e7eb"/><path d="M48 104 h64" stroke={a} strokeWidth="6" strokeLinecap="round"/></svg>;
    case "bg-city": return <svg {...common}><rect width="160" height="110" fill={c}/><circle cx="132" cy="24" r="13" fill="#facc15"/><path d="M0 110 V58 h28 V34 h26 v76z M48 110 V24 h34 v86z M88 110 V46 h28 V30 h24 v80z" fill={a}/>{[18,62,100,126].map(x=><g key={x} fill="#fef08a"><rect x={x} y="48" width="8" height="8"/><rect x={x} y="66" width="8" height="8"/><rect x={x} y="84" width="8" height="8"/></g>)}</svg>;
    case "bg-sunset": return <svg {...common}><rect width="160" height="110" fill={c}/><circle cx="80" cy="58" r="28" fill={a}/><path d="M0 84 Q42 58 78 80 T160 74 V110 H0z" fill="#7c2d12"/><path d="M0 96 Q52 76 96 92 T160 90 V110 H0z" fill="#431407"/></svg>;
    case "bg-pattern": return <svg {...common}><rect width="160" height="110" fill={c}/>{[24,64,104,144].map(x=>[22,58,94].map(y=><circle key={`${x}-${y}`} cx={x} cy={y} r="13" fill="none" stroke={a} strokeWidth="5"/>))}<path d="M0 110 Q40 82 80 104 T160 96 V110z" fill="#fbcfe8"/></svg>;
    case "bg-night": return <svg {...common}><rect width="160" height="110" fill={c}/><circle cx="128" cy="28" r="17" fill="#fef9c3"/><circle cx="120" cy="23" r="15" fill={c}/>{[[24,24],[52,44],[82,20],[104,62],[36,78],[140,76]].map(([x,y])=><path key={`${x}-${y}`} d={`M${x} ${y-8} l3 6 6 1 -5 4 2 7 -6-4 -6 4 2-7 -5-4 6-1z`} fill={a}/>) }<path d="M0 92 Q48 70 88 88 T160 84 V110 H0z" fill="#0f172a"/></svg>;
    case "bg-shop": return <svg {...common}><rect width="160" height="110" fill={c}/><rect x="14" y="42" width="58" height="68" fill="#fff"/><rect x="88" y="42" width="58" height="68" fill="#fff"/><path d="M8 44 h70 l-8-20 H16z M82 44 h70 l-8-20 H90z" fill={a}/><rect x="28" y="62" width="30" height="30" fill="#bae6fd"/><rect x="102" y="62" width="30" height="30" fill="#bae6fd"/></svg>;
    default: return <svg {...common}><rect x="28" y="24" width="104" height="68" rx="12" fill={c}/><circle cx="80" cy="58" r="20" fill={a}/></svg>;
  }
}

function RoomScene() {
  const g = useGame();
  const { grade } = useMyGrade();
  const equipped = Object.values(g.state.roomEquipped)
    .map((id) => ROOM_ITEMS.find((item) => item.id === id))
    .filter(Boolean) as RoomItem[];
  const background = equipped.find((item) => item.slot === "background");
  const bySlot = (slot: string) => equipped.find((item) => item.slot === slot);
  const slotItem = (slot: string, className: string) => {
    const item = bySlot(slot);
    return item ? <div className={`room-slot ${className}`} key={slot}><ItemArt item={item} large /></div> : null;
  };
  return (
    <section className="room-scene" style={{ borderColor: grade.frame }} aria-label="내 방">
      <div className="room-wall">
        {background ? <ItemArt item={background} large /> : (
          <svg viewBox="0 0 160 110" className="item-art large" aria-label="기본 창밖"><rect width="160" height="110" fill="#e0f2fe"/><circle cx="128" cy="26" r="14" fill="#facc15"/><path d="M0 88 Q42 62 82 84 T160 78 V110 H0z" fill="#86efac"/></svg>
        )}
      </div>
      <div className="room-window-frame" aria-hidden="true" />
      <div className="room-floor" aria-hidden="true" />
      {slotItem("poster", "slot-poster")}
      {slotItem("wardrobe", "slot-wardrobe")}
      {slotItem("tv", "slot-tv")}
      {slotItem("desk", "slot-desk")}
      {slotItem("coffee", "slot-coffee")}
      {slotItem("phone", "slot-phone")}
      {slotItem("speaker", "slot-speaker")}
      {slotItem("console", "slot-console")}
      {slotItem("lamp", "slot-lamp")}
      {slotItem("plant", "slot-plant")}
      {slotItem("bed", "slot-bed")}
      {slotItem("sofa", "slot-sofa")}
      {slotItem("rug", "slot-rug")}
      {slotItem("petbed", "slot-petbed")}
      <div className="room-dogs">
        <DogMascots celebrateKey={g.celebration} happy={g.profitPct > 0} />
      </div>
      <div className="room-caption">
        <b>{g.state.nickname}의 방</b>
        <span>{grade.name} · {grade.title}</span>
        <span>배치한 물건 {equipped.length}개</span>
      </div>
    </section>
  );
}

export function RoomView() {
  const g = useGame();
  const { grade, score } = useMyGrade();
  const [group, setGroup] = useState<RoomGroup>("가구");
  const [error, setError] = useState("");
  const items = useMemo(() => ROOM_ITEMS.filter((item) => item.group === group), [group]);

  const act = (item: RoomItem) => {
    const err = g.buyRoomItem(item.id);
    setError(err || "");
  };

  return (
    <>
      <div className="room-head">
        <div>
          <h1 style={{ letterSpacing: -1, marginBottom: 6 }}>내 방 꾸미기</h1>
          <p className="sub">두 강아지와 함께 지내는 방이에요. 물건을 사면 고정 슬롯에 바로 배치되고, 같은 자리 물건은 바꿔 끼울 수 있어요.</p>
        </div>
        <div className="profile-frame" style={{ borderColor: grade.frame, background: grade.bg }}>
          <span className="sub">내 프로필</span>
          <b>{g.state.nickname}</b>
          <GradeBadge grade={grade} score={score.total} />
          <span className="profile-title" style={{ color: grade.color }}>{grade.title}</span>
        </div>
      </div>

      <RoomScene />

      <div className="points-box room-points">
        <div><span>현재 보유 포인트</span><b>{fmt(g.state.cash)}점</b></div>
        <div><span>방 꾸미기에 쓴 포인트</span><b>{fmt(g.state.roomSpent)}점</b></div>
        <div><span>보유 물건</span><b>{g.state.roomItems.length}/{ROOM_ITEMS.length}개</b></div>
      </div>
      {error && <p className="warn" role="alert">{error}</p>}

      <div className="tabs" role="tablist" aria-label="물건 분류">
        {(["가구", "소품", "배경"] as RoomGroup[]).map((name) => (
          <button key={name} className={`room-tab${group === name ? " on" : ""}`} onClick={() => setGroup(name)}>{name}</button>
        ))}
      </div>

      <div className="shop-grid">
        {items.map((item) => {
          const stock = linkedStock(item);
          const owned = g.state.roomItems.includes(item.id);
          const equipped = g.state.roomEquipped[item.slot] === item.id;
          const after = g.state.cash - item.price;
          const cant = !owned && after < 0;
          return (
            <article className={`shop-card${equipped ? " equipped" : ""}`} key={item.id}>
              <div className="shop-art"><ItemArt item={item} /></div>
              <div className="shop-body">
                <div className="shop-title"><b>{item.name}</b><span className="badge badge-flat">{item.slotLabel}</span></div>
                <p className="sub">{item.desc}</p>
                {stock && (
                  <p className="rank-link">
                    연결 순위: <Link href={stockHref(stock.categoryKey, stock.slug)}>
                      <b>AI 추천 {stock.rank}위 {stock.name}</b>
                    </Link>
                    <span> · {stock.categoryName} · 측정 주 {weekStart} · 출처: GenRank.com</span>
                  </p>
                )}
                <div className="shop-price">
                  <span>가격 <b>{fmt(item.price)}점</b></span>
                  {owned ? <span>보유 중</span> : <span className={cant ? "down" : undefined}>구매 후 {fmt(after)}점</span>}
                </div>
                {cant && <p className="warn">포인트가 {fmt(Math.abs(after))}점 부족해요.</p>}
                <button className={`btn small${equipped ? " ghost" : ""}`} disabled={equipped || cant} onClick={() => act(item)}>
                  {equipped ? "방에 배치 중" : owned ? "이 물건으로 바꾸기" : "사서 방에 놓기"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="meta-line">물건과 연결된 순위는 실제 GenRank 데이터예요. 브랜드 로고나 상표 이미지는 쓰지 않고 이름과 순위만 텍스트로 표시해요. 출처: GenRank.com</p>
    </>
  );
}
