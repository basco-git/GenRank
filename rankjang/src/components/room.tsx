"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { fmt, weekStart } from "@/lib/market";
import { ROOM_ITEMS, ROOM_SIZES, WALLPAPERS, FLOORS, ROOM_BACKGROUNDS, RoomGroup, RoomItem } from "@/lib/room";
import { useGame } from "./game";
import { GradeBadge, useMyGrade } from "./views";

// 물건 그림은 흰 테두리 스티커형 일러스트를 쓴다. 브랜드 로고·상표 이미지는 사용하지 않는다.
export function ItemArt({ item, large = false }: { item: RoomItem; large?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/room/items/${item.id}.webp`} alt={item.name} draggable={false}
      className={large ? "item-art large" : "item-art"} />
  );
}

function RoomScene({ selected, setSelected, snap }: { selected: string | null; setSelected: (id: string | null) => void; snap: boolean }) {
  const g = useGame();
  const { grade } = useMyGrade();
  const sceneRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const size = ROOM_SIZES[g.state.roomSize] || ROOM_SIZES[0];
  const wallpaper = WALLPAPERS.find((t) => t.id === g.state.wallpaper) || WALLPAPERS[0];
  const floor = FLOORS.find((t) => t.id === g.state.floor) || FLOORS[0];
  const placed = Object.entries(g.state.roomPlaced)
    .map(([id, p]) => ({ item: ROOM_ITEMS.find((i) => i.id === id)!, p }))
    .filter((e) => e.item)
    .sort((a, b) => a.p.z - b.p.z);

  const onPointerDown = (e: React.PointerEvent, id: string) => {
    // 터치에서는 먼저 눌러 선택한 소품만 끌 수 있다. 선택 전 터치는 페이지 스크롤로 넘어간다.
    if (e.pointerType === "touch" && selected !== id) { setSelected(id); return; }
    const scene = sceneRef.current; if (!scene) return;
    const rect = scene.getBoundingClientRect();
    const p = g.state.roomPlaced[id]; if (!p) return;
    drag.current = { id, dx: e.clientX - rect.left - (p.x / 100) * rect.width, dy: e.clientY - rect.top - ((100 - p.y) / 100) * rect.height };
    setSelected(id);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const scene = sceneRef.current; const d = drag.current;
    if (!scene || !d) return;
    const rect = scene.getBoundingClientRect();
    let x = ((e.clientX - rect.left - d.dx) / rect.width) * 100;
    let y = 100 - ((e.clientY - rect.top - d.dy) / rect.height) * 100;
    if (snap) { x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2; }
    x = Math.max(-5, Math.min(95, x));
    y = Math.max(0, Math.min(92, y));
    g.placeRoomItem(d.id, { x, y });
  };
  const endDrag = () => { drag.current = null; };

  return (
    <section className="room-scene" ref={sceneRef} style={{ borderColor: grade.frame }} aria-label="내 방"
      onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerLeave={endDrag}
      onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="room-bg-img" src={`/room/backgrounds/${g.state.roomBackground}.webp`} alt="" draggable={false} aria-hidden="true" />
      {g.state.roomBackground === "room" && (
        <>
          <div className="room-wall-tint" data-wallpaper={wallpaper.id}
            style={{ background: wallpaper.background, backgroundSize: wallpaper.backgroundSize }} aria-hidden="true" />
          <div className="room-floor-tint" data-floor={floor.id}
            style={{ background: floor.background, backgroundSize: floor.backgroundSize }} aria-hidden="true" />
        </>
      )}
      {placed.map(({ item, p }) => (
        <div key={item.id}
          className={`room-piece${selected === item.id ? " selected" : ""}`}
          style={{
            left: `${p.x}%`, bottom: `${p.y}%`, width: `${p.w * size.scale}%`, zIndex: 10 + p.z,
            transform: `rotate(${p.rot}deg) scaleX(${p.flip ? -1 : 1})`,
          }}
          onPointerDown={(e) => onPointerDown(e, item.id)}
          role="button" aria-label={`${item.name} 배치 조절`} tabIndex={0}
          onFocus={() => setSelected(item.id)}>
          <ItemArt item={item} large />
        </div>
      ))}
      {g.state.mascotInRoom && (
        <div className="room-mascot" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mascot/rank-mascot.webp" alt="" draggable={false} />
        </div>
      )}
      <div className="room-caption">
        <b>{g.state.nickname}의 방</b>
        <span>{grade.name} · {grade.title}</span>
        <span>{ROOM_BACKGROUNDS.find((b) => b.id === g.state.roomBackground)?.name} · {size.name} · 배치 {placed.length}개</span>
      </div>
      {placed.length === 0 && <p className="room-empty">아직 비어 있어요. 바로 아래 목록에서 물건을 골라 놓아 보세요.</p>}
    </section>
  );
}

export function RoomView() {
  const g = useGame();
  const { grade, score } = useMyGrade();
  const [group, setGroup] = useState<RoomGroup>("가구");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [snap, setSnap] = useState(true);
  const items = useMemo(() => ROOM_ITEMS.filter((item) => item.group === group), [group]);
  const selItem = selected ? ROOM_ITEMS.find((i) => i.id === selected) : null;
  const selP = selected ? g.state.roomPlaced[selected] : null;
  const nextSize = ROOM_SIZES[g.state.roomSize + 1];

  const act = (item: RoomItem) => {
    if (g.state.roomPlaced[item.id]) { g.removeRoomItem(item.id); if (selected === item.id) setSelected(null); return; }
    const err = g.buyRoomItem(item.id);
    setError(err || "");
    if (!err) setSelected(item.id);
  };
  const patch = (p: object) => { if (selected) g.placeRoomItem(selected, p); };
  const maxZ = Math.max(0, ...Object.values(g.state.roomPlaced).map((p) => p.z));
  const minZ = Math.min(0, ...Object.values(g.state.roomPlaced).map((p) => p.z));

  return (
    <>
      <div className="room-head">
        <div>
          <h1 style={{ letterSpacing: -1, marginBottom: 6 }}>내 방 꾸미기</h1>
          <p className="sub">싸이월드 미니룸처럼 아기자기한 스티커를 붙여 꾸며요. 소품을 눌러 선택한 뒤 끌어서 옮기세요. 빈 곳을 쓸면 페이지가 스크롤돼요. 배경과 물품 모두 실제 GenRank 랭크와 연결돼 있어요.</p>
        </div>
        <div className="profile-frame" style={{ borderColor: grade.frame, background: grade.bg }}>
          <span className="sub">내 프로필</span>
          <b>{g.state.nickname}</b>
          <GradeBadge grade={grade} score={score.total} />
          <span className="profile-title" style={{ color: grade.color }}>{grade.title}</span>
        </div>
      </div>

      <RoomScene selected={selected} setSelected={setSelected} snap={snap} />

      <div className="room-toolbar" aria-label="배치 도구">
        <label className="room-tool-check">
          <input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /> 그리드 스냅
        </label>
        <button className="btn small ghost" onClick={g.toggleMascot}>
          마스코트 {g.state.mascotInRoom ? "숨기기" : "보이기"}
        </button>
        {selItem && selP ? (
          <>
            <b className="room-sel-name">{selItem.name}</b>
            <button className="btn small ghost" onClick={() => patch({ flip: !selP.flip })}>좌우 반전</button>
            <button className="btn small ghost" onClick={() => patch({ rot: (selP.rot - 15 + 360) % 360 })}>왼쪽 회전</button>
            <button className="btn small ghost" onClick={() => patch({ rot: (selP.rot + 15) % 360 })}>오른쪽 회전</button>
            <button className="btn small ghost" onClick={() => patch({ w: Math.max(3, selP.w - 2) })}>작게</button>
            <button className="btn small ghost" onClick={() => patch({ w: Math.min(45, selP.w + 2) })}>크게</button>
            <button className="btn small ghost" onClick={() => patch({ z: maxZ + 1 })}>앞으로</button>
            <button className="btn small ghost" onClick={() => patch({ z: minZ - 1 })}>뒤로</button>
            <button className="btn small ghost" onClick={() => { g.removeRoomItem(selItem.id); setSelected(null); }}>방에서 빼기</button>
          </>
        ) : (
          <span className="sub">방 안 물건을 누르면 방향·크기·겹침 순서를 조절할 수 있어요.</span>
        )}
      </div>

      <section className="room-tray" aria-label="내 물품과 배경">
        <div className="room-tray-head"><b>내 물품 {g.state.roomItems.length}개</b><span className="sub">구매한 물품은 여기에 남아요. 눌러서 선택하거나 다시 놓을 수 있어요.</span></div>
        {g.state.roomItems.length ? (
          <div className="room-tray-scroll">
            {g.state.roomItems.map((id) => { const item = ROOM_ITEMS.find((i) => i.id === id); if (!item) return null;
              const placedNow = Boolean(g.state.roomPlaced[id]);
              return (
                <button key={id} className={`tray-chip${selected === id ? " on" : ""}`}
                  onClick={() => { if (!placedNow) g.buyRoomItem(id); setSelected(id); }}>
                  <ItemArt item={item} /><span>{item.name}</span><em>{placedNow ? "배치 중" : "보관 중"}</em>
                </button>); })}
          </div>
        ) : <p className="sub">아직 산 물품이 없어요. 아래 상점에서 골라 보세요.</p>}
        <div className="room-tray-head" style={{ marginTop: 14 }}><b>배경 선택</b><span className="sub">배경마다 연결된 GenRank 카테고리와 대표 순위를 표시해요.</span></div>
        <div className="room-tray-scroll">
          {ROOM_BACKGROUNDS.map((bg) => { const owned = g.state.ownedBackgrounds.includes(bg.id);
            return (
              <div key={bg.id} className={`bg-card${g.state.roomBackground === bg.id ? " on" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/room/backgrounds/${bg.id}.webp`} alt={bg.name} draggable={false} />
                <b>{bg.name}</b>
                <a href={bg.href} target="_blank" rel="noreferrer">{bg.categoryName} AI 추천 {bg.leaderRank}위 · {bg.leader}</a>
                <span className="sub">측정 주 {weekStart} · 출처: GenRank.com</span>
                <button className="btn small" disabled={!owned && bg.price > g.state.cash}
                  onClick={() => setError(g.buyBackground(bg.id) || "")}>
                  {g.state.roomBackground === bg.id ? "사용 중" : owned ? "이 배경으로" : `${fmt(bg.price)}점에 구매`}
                </button>
              </div>); })}
        </div>
      </section>

      <div className="points-box room-points">
        <div><span>현재 보유 포인트</span><b>{fmt(g.state.cash)}점</b></div>
        <div><span>방 꾸미기에 쓴 포인트</span><b>{fmt(g.state.roomSpent)}점</b></div>
        <div><span>보유 물건</span><b>{g.state.roomItems.length}/{ROOM_ITEMS.length}개</b></div>
      </div>
      {error && <p className="warn" role="alert">{error}</p>}

      <section className="room-expand" aria-label="방 확장">
        <h2>방 크기</h2>
        <div className="room-size-row">
          {ROOM_SIZES.map((s, i) => (
            <div key={s.name} className={`room-size-card${g.state.roomSize === i ? " on" : ""}`}>
              <b>{s.name}</b>
              <span className="sub">{s.desc}</span>
              {g.state.roomSize === i ? <span className="badge badge-flat">사용 중</span>
                : i < g.state.roomSize ? <span className="sub">확장 완료</span>
                : nextSize && i === g.state.roomSize + 1 ? (
                  <>
                    <span>가격 <b>{fmt(s.price)}점</b> · 구매 후 {fmt(g.state.cash - s.price)}점</span>
                    <button className="btn small" disabled={s.price > g.state.cash}
                      onClick={() => setError(g.buyRoomSize() || "")}>확장 구매</button>
                    {s.price > g.state.cash && <span className="warn">{fmt(s.price - g.state.cash)}점 부족해요.</span>}
                  </>
                ) : <span className="sub">이전 단계 확장 후 구매 가능</span>}
            </div>
          ))}
        </div>
        <h2>벽지와 바닥</h2>
        <div className="room-theme-row">
          {WALLPAPERS.map((t) => {
            const owned = t.price === 0 || g.state.ownedThemes.includes(`wallpaper:${t.id}`);
            return (
              <button key={t.id} className={`room-tab${g.state.wallpaper === t.id ? " on" : ""}`}
                onClick={() => setError(g.buyTheme("wallpaper", t.id) || "")}>
                <span className="theme-swatch" style={{ background: t.background, backgroundSize: t.backgroundSize }} aria-hidden="true" />
                {t.name}{owned ? "" : ` · ${fmt(t.price)}점`}
              </button>
            );
          })}
        </div>
        <div className="room-theme-row">
          {FLOORS.map((t) => {
            const owned = t.price === 0 || g.state.ownedThemes.includes(`floor:${t.id}`);
            return (
              <button key={t.id} className={`room-tab${g.state.floor === t.id ? " on" : ""}`}
                onClick={() => setError(g.buyTheme("floor", t.id) || "")}>
                <span className="theme-swatch" style={{ background: t.background, backgroundSize: t.backgroundSize }} aria-hidden="true" />
                {t.name}{owned ? "" : ` · ${fmt(t.price)}점`}
              </button>
            );
          })}
        </div>
      </section>

      <div className="tabs" role="tablist" aria-label="물건 분류">
        {(["가구", "가전", "소품", "생활"] as RoomGroup[]).map((name) => (
          <button key={name} className={`room-tab${group === name ? " on" : ""}`} onClick={() => setGroup(name)}>{name}</button>
        ))}
      </div>

      <div className="shop-scroll" aria-label="물건 상점">
        {items.map((item) => {
          const owned = g.state.roomItems.includes(item.id);
          const placedNow = Boolean(g.state.roomPlaced[item.id]);
          const after = g.state.cash - item.price;
          const cant = !owned && after < 0;
          return (
            <article className={`shop-card${placedNow ? " equipped" : ""}`} key={item.id}>
              <div className="shop-art"><ItemArt item={item} /></div>
              <div className="shop-body">
                <div className="shop-title"><b>{item.name}</b><span className="badge badge-flat">{item.slotLabel}</span></div>
                <p className="sub">{item.desc}</p>
                <div className="rank-link">
                  <span className="rank-link-label">연결 순위</span>
                  {item.external ? (
                    <a className="rank-link-brand" href={item.href} target="_blank" rel="noreferrer">
                      AI 추천 {item.rank}위 · {item.brand}
                    </a>
                  ) : (
                    <Link className="rank-link-brand" href={item.href}>
                      AI 추천 {item.rank}위 · {item.brand}
                    </Link>
                  )}
                  <span className="rank-link-meta">{item.categoryName} · 측정 주 {weekStart} · 출처: GenRank.com</span>
                </div>
                <div className="shop-price">
                  <span>가격 <b>{fmt(item.price)}점</b></span>
                  {owned ? <span>보유 중</span> : <span className={cant ? "down" : undefined}>구매 후 {fmt(after)}점</span>}
                </div>
                {cant && <p className="warn">포인트가 {fmt(Math.abs(after))}점 부족해요.</p>}
                <button className={`btn small${placedNow ? " ghost" : ""}`} disabled={cant} onClick={() => act(item)}>
                  {placedNow ? "방에서 빼기" : owned ? "방에 놓기" : "사서 방에 놓기"}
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
