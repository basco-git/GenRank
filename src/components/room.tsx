"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { fmt, weekStart } from "@/lib/market";
import { linkedStock, ROOM_ITEMS, RoomGroup, RoomItem } from "@/lib/room";
import { useGame } from "./game";
import { DogMascots } from "./mascots";
import { GradeBadge, useMyGrade } from "./views";

const stockHref = (categoryKey: string, slug: string) => `/stock/${categoryKey}/${encodeURIComponent(slug)}`;

// 물건 그림은 3D 애니메이션 스타일 생성 이미지를 쓴다. 브랜드 로고·상표 이미지는 사용하지 않는다.
export function ItemArt({ item, large = false }: { item: RoomItem; large?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/room/items/${item.id}.webp`} alt={item.name} draggable={false}
      className={large ? "item-art large" : "item-art"} />
  );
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="room-bg-img" src="/room/room-bg.webp" alt="" draggable={false} aria-hidden="true" />
      {background && (
        <div className="room-bg-art" aria-hidden="true"><ItemArt item={background} large /></div>
      )}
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
      {slotItem("car", "slot-car")}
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
        {(["가구", "소품", "생활", "배경"] as RoomGroup[]).map((name) => (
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
                  <div className="rank-link">
                    <span className="rank-link-label">연결 순위</span>
                    <Link className="rank-link-brand" href={stockHref(stock.categoryKey, stock.slug)}>
                      AI 추천 {stock.rank}위 · {stock.name}
                    </Link>
                    <span className="rank-link-meta">{stock.categoryName} · 측정 주 {weekStart} · 출처: GenRank.com</span>
                  </div>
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
