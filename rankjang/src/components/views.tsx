"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { categories, allStocks, stockById, fmt, pct, weekStart, Stock } from "@/lib/market";
import { useGame, seedHistory, Trade, weekKeyOf, localDateKey, attendanceReward, QUIZ_REWARD, START_POINTS } from "./game";
import { RankMascot } from "./mascots";
import { GRADES, gradeScore, gradeFor, nextGrade, Grade } from "@/lib/grade";
import { STAGE_NAMES, STAGE_COLORS, fmtBadgeValue, BadgeProgress } from "@/lib/badges";
import { BadgeArt } from "./badge-art";
import { useBadgeProgress } from "./use-badges";
import { ChallengerPanel, ChallengerPreview } from "./challenger";
import { SettlementCard } from "./settlement";
import type { ReactNode } from "react";
import { StockRowsHead, StockTradeRow, LeagueTable } from "./market-rows";
import { QtyStepper } from "./qty-stepper";
import { factors, briefing } from "@/lib/briefing";
import { PLAYERS, PLAYER_COUNT, pickPlayerForCategory, botName } from "@/lib/players";

const stockHref = (s: Stock) => `/stock/${s.categoryKey}/${encodeURIComponent(s.slug)}`;

// 숫자 롤링: 값이 바뀌면 부드럽게 굴러감
export function Rolling({ value, digits = 0 }: { value: number; digits?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current, t0 = performance.now(), dur = 600;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const v = start + (value - start) * (1 - Math.pow(1 - k, 3));
      setShown(v); from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className="num">{shown.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}</span>;
}

// 가격이 움직이면 빨강/파랑으로 깜빡이는 가격 표시
export function FlashPrice({ s, suffix = "점" }: { s: Stock; suffix?: string }) {
  const g = useGame();
  const p = g.price(s);
  const dir = g.flash[s.id];
  return (
    <span key={`${p}-${g.tick}`} className={`flash-price${dir ? (dir > 0 ? " flash-up" : " flash-down") : ""}`}>
      {fmt(p)}{suffix}
    </span>
  );
}

export function Spark({ s, w = 72, h = 24 }: { s: Stock; w?: number; h?: number }) {
  const g = useGame();
  const pts = g.history[s.id] || seedHistory(s);
  const min = Math.min(...pts), max = Math.max(...pts), span = Math.max(1, max - min);
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - 3 - ((v - min) / span) * (h - 6)}`).join(" ");
  const up = pts[pts.length - 1] >= pts[0];
  const last = d.split(" ").pop()!.split(",");
  return (
    <svg width={w} height={h} aria-label="실시간 가격 흐름" className="spark">
      <polyline points={d} fill="none" stroke={up ? "#c92a2a" : "#1c5fd6"} strokeWidth="2" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={up ? "#c92a2a" : "#1c5fd6"} className="spark-dot" />
    </svg>
  );
}

function rankDelta(s: Stock) {
  if (s.previousRank == null) return <span className="flat">신규</span>;
  const d = s.previousRank - s.rank;
  if (d > 0) return <span className="up">▲{d}</span>;
  if (d < 0) return <span className="down">▼{-d}</span>;
  return <span className="flat">-</span>;
}


export function GradeBadge({ grade, score, showTitle = true }: { grade: Grade; score?: number; showTitle?: boolean }) {
  return <span className="grade-badge" style={{ color: grade.color, background: grade.bg, borderColor: grade.color }}>
    {grade.name}{showTitle ? ` · ${grade.title}` : ""}{score != null ? ` ${score}점` : ""}
  </span>;
}

// 내 등급 점수 계산 (내 기록 기준)
export function useMyGrade() {
  const g = useGame();
  const input = {
    profitPct: g.profitPct,
    trades: g.state.myTrades.length,
    holdings: Object.keys(g.state.holdings).length,
    dividendClaims: g.state.dividendClaims,
  };
  const score = gradeScore(input);
  return { input, score, grade: gradeFor(score.total), next: nextGrade(score.total) };
}

// 성장형 배지 목록: 이미지(씨앗→새싹→꽃→열매), 단계, 다음 단계 진행도를 보여준다.
// 아직 못 딴 배지는 흐릿하게 보이고 얼마나 남았는지 표시된다.
function BadgeList({ title, items }: { title: string; items: BadgeProgress[] }) {
  return (
    <div>
      <h3 className="badge-title">{title} <span className="sub">{items.filter((b) => b.stage > 0).length}/{items.length}개 획득 · 최고 단계 {STAGE_NAMES[Math.max(0, ...items.map((b) => b.stage))]}</span></h3>
      <div className="badge-grid">
        {items.map((b) => (
          <div key={b.track.id} className={`award growth${b.stage > 0 ? " on" : " locked"}`}
            title={`${b.track.desc}: ${fmtBadgeValue(b.value)}${b.track.unit}`}>
            <BadgeArt stage={b.stage} size={58} />
            <b>{b.track.name}</b>
            <span className="badge-stage" style={{ color: STAGE_COLORS[b.stage] }}>
              {STAGE_NAMES[b.stage]}{b.stage > 0 ? ` ${b.stage}단계` : ""}
            </span>
            <span className="badge-progress" aria-label={`다음 단계 진행도 ${Math.round(b.ratio * 100)}%`}>
              <i style={{ width: `${Math.round(b.ratio * 100)}%`, background: STAGE_COLORS[Math.min(4, b.stage + 1)] }} />
            </span>
            <span>{b.nextThreshold == null
              ? "열매 완성"
              : `${b.track.desc} ${fmtBadgeValue(b.value)}/${fmtBadgeValue(b.nextThreshold)}${b.track.unit} · ${STAGE_NAMES[b.stage + 1]}까지 ${fmtBadgeValue(b.remaining)}${b.track.unit}`}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MyGradePanel() {
  const g = useGame();
  const { input, score, grade, next } = useMyGrade();
  const badges = useBadgeProgress();
  const earned = badges.all.filter((b) => b.stage > 0)
    .map((b) => `${b.track.name} ${STAGE_NAMES[b.stage]}`);
  const bestSeason = g.state.seasonRecords.length
    ? Math.max(...g.state.seasonRecords.map((r) => r.bestProfitPct)) : g.profitPct;
  return (
    <div className="panel grade-panel" style={{ marginTop: 16, borderColor: grade.frame, boxShadow: `inset 0 0 0 2px ${grade.bg}` }}>
      <div className="profile-row">
        <div className="profile-frame" style={{ borderColor: grade.frame, background: grade.bg }}>
          <span className="sub">내 프로필</span>
          <b>{g.state.nickname}</b>
          <span className="profile-title" style={{ color: grade.color }}>{grade.name} · {grade.title}</span>
        </div>
        <div>
          <h2>내 등급과 배지 <span className="sub">내 기록 기준이에요</span></h2>
          <p className="sub">등급이 오르면 프로필 프레임 색상과 칭호가 바뀌고, 리그에서 내 행이 더 또렷하게 강조돼요.</p>
          <Link className="btn ghost small" href="/room">내 방에서 성장 보기</Link>
        </div>
      </div>
      <p className="grade-line"><GradeBadge grade={grade} score={score.total} />
        <span className="sub">{next ? `다음 등급 ${next.name}까지 ${next.min - score.total}점` : "최고 등급이에요"}</span></p>
      <div className="grade-bar" aria-label={`등급 점수 ${score.total}점`}>
        <i style={{ width: `${score.total}%`, background: grade.color }} />
      </div>
      <p className="sub">수익률 {score.profit}점 · 거래 {input.trades}회 {score.trades}점 · 보유 {input.holdings}종목 {score.holdings}점 · 배당 {input.dividendClaims}회 {score.dividend}점 (100점 만점) · <Link href="/guide">등급 기준 보기</Link></p>
      <div className="achievement-shelf" aria-label="업적 진열">
        <h3>업적 진열장</h3>
        <div className="shelf-items">
          <span>획득 배지 <b>{earned.length}개</b></span>
          <span>최고 배지 단계 <b>{STAGE_NAMES[Math.max(0, ...badges.all.map((b) => b.stage))]}</b></span>
          <span>역대 최고 수익률 <b>{pct(bestSeason)}</b></span>
          <span>방 물건 <b>{g.state.roomItems.length}개</b></span>
          <span>연속 출석 <b>{g.state.attendance.streak}일</b></span>
          <span>퀴즈 정답 <b>{g.state.quiz.correctCount}회</b></span>
        </div>
        {earned.length ? <p className="sub">{earned.join(" · ")}</p> : <p className="sub">첫 배지를 획득하면 이곳에 진열돼요.</p>}
      </div>
      <BadgeList title="주간 배지" items={badges.weekly} />
      <BadgeList title="월간 누적 배지" items={badges.monthly} />
    </div>
  );
}

// 첫 방문 안내 배너 (닫으면 다시 안 뜸)
export function GuideBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => { try { setShow(!localStorage.getItem("rankjang-guide-seen")); } catch {} }, []);
  if (!show) return null;
  const close = () => { try { localStorage.setItem("rankjang-guide-seen", "1"); } catch {}; setShow(false); };
  return (
    <div className="guide-banner" role="note">
      <div>
        <b>처음이신가요?</b> 가상 포인트 100만 점으로 시작해요. 다음 주 AI 추천 순위가 오를 브랜드를 사 두면,
        주간 순위 발표 때 기준가가 재평가돼 이익이 돼요. 1위를 유지한 종목은 배당 2%도 받아요.
      </div>
      <div className="guide-banner-btns">
        <Link className="btn small" href="/guide">가이드 보기</Link>
        <button className="btn ghost small" onClick={close}>닫기</button>
      </div>
    </div>
  );
}


// ---- 일일 퀴즈와 출석 보너스 ----
function hashText(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

export function dailyQuiz(dateKey: string) {
  const seed = hashText(`rankjang-quiz-${dateKey}`);
  const cat = categories[seed % categories.length];
  const correct = stockById.get(cat.stocks[0].id)!;
  const pool = cat.stocks.slice(1, 9).map((s) => stockById.get(s.id)!);
  const wrong: Stock[] = [];
  for (let i = 0; wrong.length < 3 && i < pool.length * 2; i++) {
    const pick = pool[(seed + i * 3) % pool.length];
    if (!wrong.some((s) => s.id === pick.id)) wrong.push(pick);
  }
  const options = [correct, ...wrong].sort((a, b) =>
    hashText(`${dateKey}-${a.id}`) - hashText(`${dateKey}-${b.id}`));
  return { cat, correct, options };
}

function yesterdayKey(today: string) {
  const [y, m, d] = today.split("-").map(Number);
  return localDateKey(new Date(y, m - 1, d - 1).getTime());
}

export function DailyPanel() {
  const g = useGame();
  const today = localDateKey();
  const quiz = dailyQuiz(today);
  const attendanceDone = g.state.attendance.lastDate === today;
  const nextStreak = g.state.attendance.lastDate === yesterdayKey(today) ? g.state.attendance.streak + 1 : 1;
  const reward = attendanceReward(nextStreak);
  const quizDone = g.state.quiz.lastDate === today;
  const selected = quiz.options.find((s) => s.id === g.state.quiz.selectedId);
  return (
    <section className="daily-grid" aria-label="오늘의 출석과 퀴즈">
      <div className="panel daily-card">
        <div className="daily-mascot"><RankMascot celebrateKey={g.celebration} happy={attendanceDone || g.profitPct > 0} compact /></div>
        <h2>오늘 출석 보너스</h2>
        <p className="sub">하루 한 번 접속해 받으면 포인트가 지급돼요. 포인트가 바닥났을 때 회복 장치로도 쓸 수 있어요.</p>
        <div className="daily-stats">
          <span>연속 출석 <b>{attendanceDone ? g.state.attendance.streak : nextStreak}일</b></span>
          <span>누적 출석 <b>{g.state.attendance.total}일</b></span>
          <span>오늘 보상 <b>{fmt(attendanceDone ? g.state.attendance.lastReward : reward)}점</b></span>
        </div>
        <button className="btn" disabled={!g.ready || attendanceDone} onClick={g.claimAttendance}>
          {attendanceDone ? "오늘 출석 완료" : `${fmt(reward)}점 받기`}
        </button>
        <Link className="btn ghost" href="/room" style={{ marginLeft: 8 }}>내 방 가기</Link>
      </div>
      <div className="panel daily-card">
        <p className="briefing-kicker">오늘의 순위 퀴즈 · {today}</p>
        <h2>{quiz.cat.name} 카테고리 AI 추천 1위는?</h2>
        <p className="sub">실제 GenRank 순위 데이터로 내는 문제예요. 하루 한 번, 맞히면 {fmt(QUIZ_REWARD)}점을 받아요. 측정 주 {weekStart} · 출처: GenRank.com</p>
        <div className="quiz-options">
          {quiz.options.map((s) => {
            const isCorrect = quizDone && s.id === quiz.correct.id;
            const isSelected = quizDone && s.id === g.state.quiz.selectedId;
            return (
              <button key={s.id} className={`quiz-option${isCorrect ? " correct" : ""}${isSelected && !isCorrect ? " wrong" : ""}`}
                disabled={!g.ready || quizDone} onClick={() => g.answerQuiz(s.id, quiz.correct.id)}>
                <b>{s.name}</b>
                {quizDone && <span>{s.rank}위 · {s.score}점</span>}
              </button>
            );
          })}
        </div>
        {quizDone ? (
          <p className={g.state.quiz.correct ? "up" : "down"}>
            {g.state.quiz.correct ? `정답이에요. ${fmt(QUIZ_REWARD)}점을 받았어요.` : `아쉬워요. 정답은 ${quiz.correct.name}예요.`}
            {selected && !g.state.quiz.correct ? ` 고른 답은 ${selected.rank}위였어요.` : ""}
            {" "}<Link href={stockHref(quiz.correct)}>1위 종목 보기</Link>
          </p>
        ) : <p className="sub">누적 퀴즈 {g.state.quiz.total}회 · 정답 {g.state.quiz.correctCount}회 · 연속 정답 {g.state.quiz.streak}회</p>}
      </div>
    </section>
  );
}


// ---- 초기화 ----
export function PointRecoveryPanel({ compact = false }: { compact?: boolean }) {
  const g = useGame();
  const [confirming, setConfirming] = useState(false);
  const [keepNickname, setKeepNickname] = useState(true);
  const [keepRoom, setKeepRoom] = useState(true);
  const [message, setMessage] = useState("");

  const reset = () => {
    if (!g.resetGame({ keepNickname, keepRoom })) {
      setMessage("기록을 불러오는 중이에요. 잠시 후 다시 눌러 주세요.");
      return;
    }
    setConfirming(false);
    setMessage(`초기화했어요. 보유 포인트 ${fmt(START_POINTS)}점으로 다시 시작해요.${keepNickname ? " 닉네임은 유지했어요." : " 닉네임은 기본값으로 돌아갔어요."}${keepRoom ? " 방 꾸미기는 유지했어요." : " 방 꾸미기도 초기화했어요."}`);
  };

  return (
    <section className="panel recovery-panel" aria-label="초기화">
      <h2>처음부터 다시 시작</h2>
      <p className="sub">포인트가 바닥나면 출석 보너스와 일일 퀴즈로 회복하거나, 초기화해서 시작 포인트로 다시 시작할 수 있어요. 현재 보유 포인트는 <b>{fmt(g.state.cash)}점</b>이에요.</p>
      <div className="recovery-actions">
        {!confirming && <button className="btn ghost" disabled={!g.ready} onClick={() => { setConfirming(true); setMessage(""); }}>처음부터 다시 시작</button>}
      </div>
      {confirming && (
        <div className="reset-confirm" role="alert">
          <b>정말 초기화할까요?</b>
          <p>
            보유 포인트가 시작 금액 <b>{fmt(START_POINTS)}점</b>으로 돌아가고, 보유 종목·내 체결 내역·배당 수령 기록은 삭제돼요.
            등급과 배지는 초기화된 기록 기준으로 다시 계산돼요. 출석·퀴즈의 하루 제한과 역대 시즌 기록은 유지돼요.
          </p>
          <label className="recovery-check">
            <input type="checkbox" checked={keepNickname} onChange={(e) => setKeepNickname(e.target.checked)} />
            닉네임 유지하기 ({g.state.nickname})
          </label>
          <label className="recovery-check">
            <input type="checkbox" checked={keepRoom} onChange={(e) => setKeepRoom(e.target.checked)} />
            방 꾸미기 유지하기 (물건 {g.state.roomItems.length}개·배경·방 크기)
          </label>
          <p className="sub">유지하지 않으면 닉네임은 기본값으로, 방은 빈 작은 방으로 돌아가요.</p>
          <div className="recovery-actions">
            <button className="btn sell" onClick={reset}>초기화 실행</button>
            <button className="btn ghost" onClick={() => setConfirming(false)}>취소</button>
          </div>
        </div>
      )}
      {message && <p className="recovery-message" role="status">{message}</p>}
      <div className="record-backup">
        <h3>기록 백업</h3>
        <p className="sub">기록은 이 브라우저에 저장돼요. 기기를 바꾸거나 기록이 손상될 때를 대비해 파일로 내보내 두세요. 가져오면 현재 기록을 덮어쓰고, 덮기 전 기록은 백업으로 남겨요.</p>
        <div className="recovery-actions">
          <button className="btn ghost" disabled={!g.ready} onClick={() => {
            const blob = new Blob([g.exportRecord()], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = `rankjang-record-${new Date().toISOString().slice(0, 10)}.json`; a.click();
            URL.revokeObjectURL(url); setMessage("기록 파일을 내보냈어요.");
          }}>기록 내보내기</button>
          <label className="btn ghost" style={{ cursor: "pointer" }}>
            기록 가져오기
            <input type="file" accept="application/json,.json" style={{ display: "none" }} onChange={async (e) => {
              const file = e.target.files?.[0]; e.target.value = "";
              if (!file) return;
              if (!window.confirm("가져온 기록으로 현재 기록을 덮어쓸까요?")) return;
              const err = g.importRecord(await file.text());
              setMessage(err || "기록을 가져왔어요. 토론 글은 새로고침하면 반영돼요.");
            }} />
          </label>
        </div>
      </div>
      {!compact && <p className="sub">초기화 결과는 이 브라우저에 저장돼 새로고침해도 유지돼요.</p>}
    </section>
  );
}

// ---- 역대 시즌 기록 (내 기록 기준) ----
export function SeasonRecords() {
  const g = useGame();
  const records = [...g.state.seasonRecords].sort((a, b) => b.week.localeCompare(a.week));
  const bestProfit = records.length ? Math.max(...records.map((r) => r.bestProfitPct)) : g.profitPct;
  const bestValue = records.length ? Math.max(...records.map((r) => r.bestTotalValue)) : g.totalValue;
  const bestRank = records.length ? Math.min(...records.map((r) => r.bestLeagueRank)) : null;
  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <h2>역대 시즌 기록 <span className="sub">내 기록 기준이에요</span></h2>
      <div className="season-kpis">
        <div><span>역대 최고 수익률</span><b className={bestProfit >= 0 ? "up" : "down"}>{pct(bestProfit)}</b></div>
        <div><span>역대 최고 자산</span><b>{fmt(bestValue)}점</b></div>
        <div><span>시즌 최고 리그 순위</span><b>{bestRank ? `${bestRank}위` : "기록 중"}</b></div>
        <div><span>기록한 시즌</span><b>{records.length}개</b></div>
      </div>
      {records.length ? (
        <div className="table-wrap">
          <table className="stocks season-table">
            <thead><tr><th style={{ textAlign: "left" }}>시즌 측정 주</th><th>최고 수익률</th><th>최고 자산</th><th>최고 순위</th><th>최근 자산</th><th>등급 칭호</th></tr></thead>
            <tbody>{records.map((r) => (
              <tr key={r.week}>
                <td style={{ textAlign: "left" }}><b>{r.week}</b>{r.week === weekStart ? <span className="badge badge-up">진행 중</span> : null}</td>
                <td className={r.bestProfitPct >= 0 ? "up" : "down"}>{pct(r.bestProfitPct)}</td>
                <td>{fmt(r.bestTotalValue)}점</td>
                <td>{r.bestLeagueRank}위</td>
                <td>{fmt(r.latestTotalValue)}점</td>
                <td>{r.gradeName ? `${r.gradeName} · ${r.gradeTitle}` : "-"}</td>
              </tr>))}</tbody>
          </table>
        </div>
      ) : <p className="sub">이번 시즌 기록을 모으는 중이에요. 시장과 포트폴리오를 오가며 기록이 쌓여요.</p>}
      <p className="sub">주간 시즌마다 최고 자산·수익률·리그 순위를 이 브라우저에 남겨요. 실제 시즌 종료 데이터가 아니라 내 기록 기준이에요.</p>
    </div>
  );
}

// 내 닉네임 변경: 리그 순위표, 토론방 내 글, 공유 카드에 반영되고 로컬 저장소에 남는다
export function NicknameEditor() {
  const g = useGame();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { setDraft(g.state.nickname); }, [g.state.nickname]);
  const save = () => {
    const err = g.setNickname(draft);
    setError(err || "");
  };
  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <h2>내 닉네임</h2>
      <p className="sub">리그 순위표, 토론방 내 글, 포트폴리오 공유 카드에 표시돼요. 2~12자로 정해 주세요.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <input value={draft} maxLength={12} onChange={(e) => { setDraft(e.target.value.slice(0, 12)); setError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") save(); }}
          aria-label="닉네임 입력" placeholder="닉네임 (2~12자)"
          style={{ padding: "9px 12px", border: "1px solid var(--line)", borderRadius: 8, fontSize: 15, minWidth: 180 }} />
        <button className="btn small" onClick={save} disabled={!draft.trim() || draft.trim() === g.state.nickname}>닉네임 바꾸기</button>
        <span className="sub">{draft.trim().length}/12자</span>
      </div>
      {error && <p className="down" role="alert" style={{ marginTop: 8 }}>{error}</p>}
    </div>
  );
}

export function FeedList({ items, limit = 12, emptyMessage = "아직 체결이 없어요. 거래가 생기면 여기에 표시돼요." }:
  { items: Trade[]; limit?: number; emptyMessage?: string }) {
  const g = useGame();
  if (!items.length) return <p className="sub">{emptyMessage}</p>;
  return (
    <div>
      {items.slice(0, limit).map((t, i) => (
        <div className={`feed-item${i === 0 ? " feed-new" : ""}`} key={t.id}>
          <span><b>{t.mine ? g.state.nickname : t.who}</b> · {t.name} <span className="sub">{t.category}</span></span>
          <span className={t.side === "buy" ? "up" : "down"}>{t.side === "buy" ? "매수" : "매도"} {t.qty}주 · {fmt(t.price)}점</span>
        </div>
      ))}
    </div>
  );
}

function IndexBar() {
  const g = useGame();
  const upCount = allStocks.filter((s) => g.demand(s) > 0).length;
  const downCount = allStocks.filter((s) => g.demand(s) < 0).length;
  return (
    <div className="index-bar" aria-label="랭크장 지수">
      <span className="index-name">랭크장 지수</span>
      <span className="index-value"><Rolling value={g.index} digits={1} /></span>
      <span className={g.indexDelta >= 0 ? "up" : "down"}>
        {g.indexDelta >= 0 ? "▲" : "▼"} {Math.abs(g.indexDelta).toFixed(2)}%p
      </span>
      <span className="index-meta">상승 <b className="up">{upCount}</b> · 하락 <b className="down">{downCount}</b> · 전체 {allStocks.length}종목</span>
      <span className="live-dot" aria-hidden="true" /> <span className="index-meta">실시간 체결 중</span>
    </div>
  );
}

// 연습 시장: 챌린저 시장과 같은 방식·형식으로 보여준다.
// 종목 행(순위·이름·미니 차트·현재가·수요·거래 칸), 수량 버튼, 포인트 정보 박스,
// 매수/매도 버튼 배치가 챌린저와 동일하고, 시장 목록에서 바로 거래할 수 있다.
// 차이는 상대와 저장 위치뿐이다: 게스트 로컬 기록으로 봇 50명과 겨룬다.
export function MarketView({ catKey, afterMarket }: { catKey: string; afterMarket?: ReactNode }) {
  const g = useGame();
  const [q, setQ] = useState("");
  const [qtyByStock, setQtyByStock] = useState<Record<string, number>>({});
  const cat = categories.find((c) => c.key === catKey) || categories[0];
  const stocks = (cat.stocks.map((s) => stockById.get(s.id)!) as Stock[])
    .filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
  const alerts = allStocks.filter((s) => Math.abs(g.demand(s)) >= 9)
    .sort((a, b) => Math.abs(g.demand(b)) - Math.abs(g.demand(a))).slice(0, 5);
  const holdingRows = Object.entries(g.state.holdings)
    .map(([id, h]) => ({ s: stockById.get(id)!, h }))
    .filter((r) => r.s)
    .sort((a, b) => g.price(b.s) * b.h.qty - g.price(a.s) * a.h.qty);
  const leagueRows = practiceLeagueRows(g);
  const myRank = leagueRows.findIndex((r) => r.me);
  return (
    <>
      <div className="market-kind">
        <span className="market-kind-badge practice">연습 시장</span>
        <span className="sub">게스트로 바로 거래하는 보조 시장이에요. 봇과 겨루는 로컬 기록이라 챌린저 시장 가격·포트폴리오와는 별개예요.</span>
      </div>
      <section className="panel" aria-label="연습 시장" style={{ marginTop: 4 }}>
        <h2>연습 시장</h2>
        <p className="sub">여기서 거래하면 연습 시장 수요에 반영돼 봇 체결 가격도 움직여요.
          종목 분석은 종목 상세에서 보고, 연습 거래는 이 시장 목록에서 바로 해요. 챌린저 시장 가격·포트폴리오와는 별개예요.</p>
        <div className="challenger-cats" role="tablist" aria-label="연습 카테고리">
          {categories.map((c) => (
            <Link key={c.key} role="tab" aria-selected={c.key === cat.key}
              href={`/category/${c.key}?market=practice`}
              className={`btn ghost small${c.key === cat.key ? " on" : ""}`}>{c.name}</Link>
          ))}
        </div>
        <input className="search" placeholder={`${cat.name} 종목 검색`} value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="ch-rows" role="table" aria-label={`${cat.name} 연습 종목`}>
          <StockRowsHead priceLabel="연습 현재가" />
          {stocks.map((s) => {
            const d = g.demand(s);
            const qty = qtyByStock[s.id] ?? 10;
            return (
              <StockTradeRow key={s.id} s={s} price={g.price(s)} demand={d}
                cash={g.state.cash} held={g.state.holdings[s.id]?.qty || 0} qty={qty}
                spark={<Spark s={s} />}
                nameExtra={Math.abs(d) >= 9
                  ? <span className={`badge ${d > 0 ? "badge-up" : "badge-down"}`}>{d > 0 ? "급등" : "급락"}</span>
                  : undefined}
                onQty={(n) => setQtyByStock((m) => ({ ...m, [s.id]: n }))}
                onBuy={() => g.buy(s, qty)}
                onSell={() => g.sell(s, qty)} />
            );
          })}
          {!stocks.length && (
            <div className="ch-row"><span className="sub">
              &ldquo;{q}&rdquo; 검색 결과가 없어요. {cat.name} 카테고리 안에서 찾고 있어요.{" "}
              <button className="btn ghost small" onClick={() => setQ("")}>검색 지우기</button>
            </span></div>
          )}
        </div>
        <p className="meta-line">
          측정 주 {cat.weekStart} · 전체 {cat.total}개 브랜드 중 상위 20개 상장 ·{" "}
          <a href={cat.genrankUrl} target="_blank" rel="noreferrer">GenRank.com 원본 순위 보기</a> · 출처: GenRank.com ·{" "}
          <Link href={`/category/${cat.key}`}>{cat.name} 전용 주소</Link>
        </p>
      </section>
      {afterMarket}
      <IndexBar />
      <p className="sub">컴퓨터 봇 {PLAYER_COUNT}명과 내가 같은 연습 시장에서 거래하는 연습 리그예요.
        기록은 이 브라우저에 저장되고, 챌린저 리그 기록·점수와는 별개예요. 가격은 실시간 체결로 움직여요.</p>
      <div className="kpis">
        <div className="kpi"><div className="v"><Rolling value={g.totalValue} />점</div><div className="l">연습 총 자산{myRank >= 0 ? ` · ${myRank + 1}위` : ""}</div></div>
        <div className="kpi"><div className={`v ${g.profitPct >= 0 ? "up" : "down"}`}>{pct(g.profitPct)}</div><div className="l">연습 수익률</div></div>
        <div className="kpi"><div className="v">{fmt(g.state.cash)}점</div><div className="l">연습 보유 포인트</div></div>
        <div className="kpi"><div className="v">{fmt(g.dividendDue)}점</div><div className="l">받을 배당 (1위 유지 종목 2%)</div></div>
      </div>
      <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className="btn ghost small" disabled={g.dividendDue <= 0} onClick={g.claimDividend}>연습 배당 받기</button>
        <Link className="btn ghost small" href="/portfolio">포트폴리오 보기</Link>
        <Link className="btn ghost small" href="/room">내 방 꾸미기</Link>
      </p>
      {alerts.length > 0 && (
        <div className="alert">
          <b>급등·급락 알림</b> · {alerts.map((s) => (
            <span key={s.id}><Link href={stockHref(s)}><b>{s.name}</b></Link>{" "}
              <span className={g.demand(s) > 0 ? "up" : "down"}>{pct(g.demand(s))}</span>{"  "}</span>
          ))}
          <div className="sub">수요 변동이 기준가 대비 ±9%를 넘은 종목이에요. 수요 변동 상한은 ±20%예요.</div>
        </div>
      )}
      {holdingRows.length === 0 && (
        <section className="panel" aria-label="연습 보유 종목 없음" style={{ marginTop: 16 }}>
          <h2>내 연습 보유 종목</h2>
          <p className="sub">아직 보유 종목이 없어요. 위 연습 시장에서 다음 주 순위가 오를 브랜드를 골라 매수해 보세요.</p>
        </section>
      )}
      {holdingRows.length > 0 && (
        <section className="panel" aria-label="연습 보유 종목" style={{ marginTop: 16 }}>
          <h2>내 연습 보유 종목</h2>
          {holdingRows.map(({ s, h }) => {
            const p = g.price(s);
            const profit = (p - h.avg) * h.qty;
            return (
              <div className="feed-item" key={s.id}>
                <span><b>{s.name}</b> <span className="sub">{s.categoryName} {s.rank}위 · {h.qty}주 · 평균 {fmt(h.avg)}점</span></span>
                <span>{fmt(p)}점 <span className={profit >= 0 ? "up" : "down"}>{fmt(profit)}점</span></span>
              </div>
            );
          })}
        </section>
      )}
      <div className="grid" style={{ marginTop: 16 }}>
        <section className="panel" aria-label="연습 체결 피드">
          <h2><span className="live-dot" aria-hidden="true" /> 연습 체결</h2>
          <FeedList items={g.feed} limit={15} />
          <p><Link href="/feed">체결 피드 전체 보기 →</Link></p>
        </section>
        <section className="panel" aria-label="연습 순위 요약">
          <h2>연습 순위</h2>
          <p className="sub">봇 {PLAYER_COUNT}명과 같은 시장에서 낸 수익률로 겨뤄요. 전체 순위는 리그에서 봐요.</p>
          {leagueRows.slice(0, 5).map((e, i) => (
            <div className="feed-item" key={`${e.name}-${i}`}>
              <span><b>{i + 1}위 {e.name}</b>{e.me ? " (나)" : ""}</span>
              <span className={e.profitPct >= 0 ? "up" : "down"}>{pct(e.profitPct)}</span>
            </div>
          ))}
        </section>
      </div>
      <div style={{ marginTop: 16 }}><DailyPanel /></div>
      <GuideBanner />
      <div className="grid" style={{ marginTop: 16 }}>
        <PointRecoveryPanel compact />
        <MarketBriefing />
      </div>
    </>
  );
}

// 연습 리그 순위 행: 챌린저 리그 표와 같은 형식(LeagueTable)으로 만든다.
function practiceLeagueRows(g: ReturnType<typeof useGame>) {
  const botRows = PLAYERS.map((p) => {
    const score = gradeScore({ profitPct: p.profitPct, trades: p.trades, holdings: p.holdings, dividendClaims: p.dividendClaims });
    const grade = gradeFor(score.total);
    return {
      name: botName(p.name), me: false, style: p.style,
      sub: `컴퓨터 봇${p.favCategoryName ? ` · ${p.favCategoryName} 선호` : ""}`,
      gradeName: grade.name, gradeColor: grade.color, gradeBg: grade.bg, gradeFrame: grade.frame,
      score: score.total, profitPct: p.profitPct, totalValue: Math.round(1_000_000 * (1 + p.profitPct / 100)),
    };
  });
  const myScore = gradeScore({
    profitPct: g.profitPct, trades: g.state.myTrades.length,
    holdings: Object.keys(g.state.holdings).length, dividendClaims: g.state.dividendClaims,
  });
  const myGrade = gradeFor(myScore.total);
  const myRow = {
    name: g.state.nickname, me: true, style: "", sub: myGrade.title,
    gradeName: myGrade.name, gradeColor: myGrade.color, gradeBg: myGrade.bg, gradeFrame: myGrade.frame,
    score: myScore.total, profitPct: Math.round(g.profitPct * 10) / 10, totalValue: Math.round(g.totalValue),
  };
  return [...botRows, myRow].sort((a, b) => b.profitPct - a.profitPct);
}

// 메인 화면: 챌린저 시장이 메인, 연습 시장은 보조다.
// 로그인 유저는 챌린저 시장이 먼저 열리고, 게스트는 연습 시장을 보며
// 상단 안내로 챌린저 리그(구글 로그인)에 유도된다.
// ?market=practice|challenger 로 명시하면 그 탭을 유지한다.
export function HomeView({ catKey, initialTab, callbackUrl = "/" }: { catKey: string; initialTab?: "practice" | "challenger"; callbackUrl?: string }) {
  const [tab, setTab] = useState<"practice" | "challenger">(initialTab ?? "practice");
  const [auth, setAuth] = useState<"loading" | "guest" | "member" | "off">("loading");
  const picked = useRef(Boolean(initialTab));

  useEffect(() => {
    let alive = true;
    fetch("/api/challenger", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!alive) return;
        if (!json.googleLoginEnabled || !json.databaseEnabled) { setAuth("off"); return; }
        if (json.loggedIn) {
          setAuth("member");
          if (!picked.current) setTab("challenger");
        } else setAuth("guest");
      })
      .catch(() => { if (alive) setAuth("off"); });
    return () => { alive = false; };
  }, []);

  const pick = (next: "practice" | "challenger") => { picked.current = true; setTab(next); };

  return (
    <>
      {auth === "member" && tab === "practice" && (
        <p className="sub">연습 시장(보조)을 보고 있어요. 메인 챌린저 시장은 위 탭에서 열어요.</p>
      )}
      <div className="side-toggle" role="tablist" aria-label="시장 선택" style={{ marginBottom: 12 }}>
        <button className={`btn ghost small${tab === "challenger" ? " on" : ""}`} role="tab"
          aria-selected={tab === "challenger"} onClick={() => pick("challenger")}>챌린저 시장 (메인)</button>
        <button className={`btn ghost small${tab === "practice" ? " on" : ""}`} role="tab"
          aria-selected={tab === "practice"} onClick={() => pick("practice")}>연습 시장 (보조)</button>
      </div>
      {tab === "challenger" ? (
        <>
          <div className="market-kind">
            <span className="market-kind-badge challenger">챌린저 시장</span>
            <span className="sub">실제 유저와 봇이 같은 시장에서 거래하는 메인 시장이에요. 연습 시장 가격·포트폴리오와는 별개예요.</span>
          </div>
          <ChallengerPanel onPractice={() => pick("practice")} initialCatKey={catKey} callbackUrl={callbackUrl} />
        </>
      ) : (
        <MarketView catKey={catKey} afterMarket={auth === "guest" ? (
          <ChallengerPreview catKey={catKey} onOpen={() => pick("challenger")} callbackUrl={callbackUrl} />
        ) : undefined} />
      )}
    </>
  );
}

function TradePanel({ s }: { s: Stock }) {
  const g = useGame();
  const [qty, setQty] = useState(10);
  const h = g.state.holdings[s.id];
  const price = g.price(s);
  const amount = price * qty;
  const cash = g.state.cash;
  const afterBuy = cash - amount;
  const afterSell = cash + amount;
  const cantBuy = amount > cash;
  const cantSell = !h || qty > h.qty;
  const maxBuy = Math.floor(cash / price);
  return (
    <div className="panel">
      <h2>연습 시장 주문</h2>
      <p className="sub">이 주문은 연습 리그 포트폴리오에 반영돼요. 챌린저 거래는 메인 챌린저 시장에서 해요.</p>
      <p style={{ fontSize: 28, fontWeight: 900, margin: "4px 0" }}><FlashPrice s={s} />{" "}
        <span className={g.demand(s) >= 0 ? "up" : "down"} style={{ fontSize: 16 }}>{pct(g.demand(s))}</span></p>
      <p className="sub">기준가 {fmt(s.basePrice)}점 (순위 기반) · 수요 변동 {pct(g.demand(s))} (상한 ±20%)</p>
      <div className="points-box">
        <div><span>현재 보유 포인트</span><b>{fmt(cash)}점</b></div>
        <div><span>구매가격 · 주문 금액 ({qty}주 × {fmt(price)}점)</span><b>{fmt(amount)}점</b></div>
        <div><span>매수 후 잔여 포인트</span><b className={cantBuy ? "down" : undefined}>{fmt(afterBuy)}점</b></div>
        <div><span>매도 후 포인트 (보유 {h?.qty ?? 0}주{h ? ` · 평균 ${fmt(h.avg)}점` : ""})</span><b>{fmt(afterSell)}점</b></div>
      </div>
      {cantBuy && <p className="warn">포인트가 {fmt(amount - cash)}점 부족해요. 최대 {fmt(maxBuy)}주까지 매수할 수 있어요.</p>}
      {h && qty > h.qty && <p className="warn">보유 수량({h.qty}주)보다 많이 팔 수 없어요.</p>}
      <QtyStepper qty={qty} onChange={setQty} label="수량" />
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 8 }}>
        <span className="sub">{qty}주 주문</span>
        <button className="btn ghost small" onClick={() => setQty(Math.max(1, Math.floor(maxBuy / 2)))}>절반</button>
        <button className="btn ghost small" onClick={() => setQty(Math.max(1, maxBuy))}>최대</button>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
        <button className="btn buy" onClick={() => g.buy(s, qty)} disabled={cantBuy}>매수</button>
        <button className="btn sell" onClick={() => g.sell(s, qty)} disabled={cantSell}>매도</button>
        <button className="btn ghost" onClick={() => g.toggleWatch(s.id)}>
          {g.state.watch.includes(s.id) ? "관심 해제" : "관심 종목"}
        </button>
      </div>
    </div>
  );
}

// 호가창: 현재가 위아래 잔량을 시뮬레이션으로 표시.
// 글자 레이아웃에 영향을 주지 않도록 막대는 배경 레이어로만 움직이고,
// 갱신은 가격 틱보다 느리게(5초) 부드럽게 이어진다.
function OrderBook({ s }: { s: Stock }) {
  const g = useGame();
  const price = g.price(s);
  const [seedTick, setSeedTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) setSeedTick((n) => n + 1); }, 5000);
    return () => clearInterval(t);
  }, []);
  const levels = useMemo(() => {
    let seed = 0; for (const ch of s.id) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
    seed += seedTick * 104729;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const step = Math.max(1, Math.round(s.basePrice * 0.002));
    const asks = [5, 4, 3, 2, 1].map((i) => ({ offset: i, qty: 20 + Math.floor(rnd() * 120) }));
    const bids = [1, 2, 3, 4, 5].map((i) => ({ offset: i, qty: 20 + Math.floor(rnd() * 120) }));
    return { asks, bids, max: Math.max(...asks.map((a) => a.qty), ...bids.map((b) => b.qty)), step };
  }, [s.id, s.basePrice, seedTick]);
  const row = (l: { offset: number; qty: number }, side: "ask" | "bid") => (
    <div className="book-row" key={`${side}-${l.offset}`}>
      <span className="book-bar" aria-hidden="true"
        style={{ width: `${(l.qty / levels.max) * 58}%`, background: side === "ask" ? "#f3d9d9" : "#d7e5f7" }} />
      <span className={`book-price ${side === "ask" ? "down" : "up"}`}>{fmt(price + (side === "ask" ? 1 : -1) * levels.step * l.offset)}점</span>
      <span className="book-qty">{l.qty}주</span>
    </div>
  );
  return (
    <div className="panel">
      <h2>호가 잔량</h2>
      {levels.asks.map((l) => row(l, "ask"))}
      <div className="book-now">현재가 <b><FlashPrice s={s} /></b></div>
      {levels.bids.map((l) => row(l, "bid"))}
      <p className="sub">호가 잔량은 시장 시뮬레이션 기준이에요. 잔량은 천천히 갱신돼요.</p>
    </div>
  );
}

function LiveChart({ s }: { s: Stock }) {
  const g = useGame();
  const pts = g.history[s.id] || seedHistory(s);
  const W = 640, H = 200, pad = 34;
  const min = Math.min(...pts), max = Math.max(...pts), span = Math.max(1, max - min);
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * (W - pad * 2) + pad, 16 + (1 - (v - min) / span) * (H - 52)] as const);
  const line = xy.map(([x, y]) => `${x},${y}`).join(" ");
  const area = `${pad},${H - 36} ${line} ${W - pad},${H - 36}`;
  const up = pts[pts.length - 1] >= pts[0];
  const color = up ? "#c92a2a" : "#1c5fd6";
  const [lx, ly] = xy[xy.length - 1];
  return (
    <div className="panel">
      <h2><span className="live-dot" aria-hidden="true" /> 실시간 가격</h2>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }} role="img" aria-label={`${s.name} 실시간 가격 그래프`}>
        <polygon points={area} fill={color} opacity="0.08" />
        <polyline points={line} fill="none" stroke={color} strokeWidth="2.5" className="chart-line" />
        <circle cx={lx} cy={ly} r="4.5" fill={color} className="spark-dot" />
        <text x={pad} y={14} fontSize="12" fill="#6b6f76">최고 {fmt(max)}점</text>
        <text x={pad} y={H - 8} fontSize="12" fill="#6b6f76">최저 {fmt(min)}점</text>
        <text x={W - pad} y={14} textAnchor="end" fontSize="13" fontWeight="800" fill={color}>{fmt(pts[pts.length - 1])}점</text>
      </svg>
      <p className="sub">체결이 발생할 때마다 가격이 움직여요. 기준가는 주간 순위 발표 때 재평가돼요.</p>
    </div>
  );
}


// ---- 호재/악재 + 브리핑 ----
export function FactorCards({ s }: { s: Stock }) {
  const g = useGame();
  const { good, bad } = factors(s, g.demand(s));
  const col = (title: string, items: { title: string; detail: string; impactPct: number }[], cls: string, empty: string) => (
    <div className={`factor-col ${cls}`}>
      <h3>{title}</h3>
      {items.length ? items.map((f) => (
        <div className="factor" key={f.title}><b>{f.title} <span className={f.impactPct >= 0 ? "up" : "down"}>{f.impactPct >= 0 ? "+" : ""}{f.impactPct.toFixed(1)}%p</span></b><span>{f.detail}</span></div>
      )) : <p className="sub">{empty}</p>}
    </div>
  );
  return (
    <div className="panel">
      <h2>호재와 악재</h2>
      <div className="factor-grid">
        {col("호재 요인", good, "good", "뚜렷한 호재 요인이 없어요.")}
        {col("악재 요인", bad, "bad", "뚜렷한 악재 요인이 없어요.")}
      </div>
      <p className="sub">각 요인의 %p가 합쳐져 브리핑 신호가 되고, 그 신호가 수요 변동과 체결 매수·매도 압력에 그대로 반영돼요. 신호 상한은 ±6%p예요.</p>
    </div>
  );
}

export function Briefing({ s }: { s: Stock }) {
  const g = useGame();
  const b = briefing(s, g.demand(s));
  return (
    <article className="panel briefing">
      <p className="briefing-kicker">랭크장 브리핑 · {weekStart} 측정 주</p>
      <h2 className="briefing-head">{b.headline}</h2>
      {b.body.map((line, i) => <p key={i} className="briefing-body">{line}</p>)}
      <p className="sub">순위 데이터 출처: GenRank.com · AI 추천 순위이며 품질이나 판매 순위가 아니에요.</p>
    </article>
  );
}

// 시장 화면용 브리핑 헤드라인 모음
export function MarketBriefing() {
  const g = useGame();
  const picks = [...allStocks]
    .sort((a, b) => Math.abs((b.previousRank ?? b.rank) - b.rank) - Math.abs((a.previousRank ?? a.rank) - a.rank)
      || Math.abs(g.demand(b)) - Math.abs(g.demand(a)))
    .slice(0, 3);
  return (
    <div className="panel">
      <h2>랭크장 브리핑</h2>
      {picks.map((s) => (
        <div className="briefing-item" key={s.id}>
          <Link href={stockHref(s)}><b>{briefing(s, g.demand(s)).headline}</b></Link>
          <div className="sub">{s.categoryName} {s.rank}위 · {weekStart} 측정 · 출처: GenRank.com</div>
        </div>
      ))}
    </div>
  );
}

// ---- 종목 토론방 ----
type Post = { id: string; who: string; style?: string; text: string; side: "buy" | "sell" | "hold"; at: number; likes: number; mine?: boolean };

function simPosts(s: Stock): Post[] {
  let seed = 0; for (const ch of s.id) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const d = s.previousRank != null ? s.previousRank - s.rank : 0;
  const templates: { text: string; side: Post["side"] }[] = [
    { text: `${s.categoryName} ${s.rank}위인데 AI 합의 ${s.consensusCount}/6이면 꽤 탄탄한 거 아닌가요`, side: "buy" },
    { text: `언급률 ${s.mentionRate}% 보고 들어왔어요. 다음 주 순위 발표가 관건이네요`, side: "hold" },
    ...(d > 0 ? [{ text: `전주보다 ${d}계단 올랐네요. 이 흐름이면 더 갈 수도 있겠어요`, side: "buy" as const }] : []),
    ...(d < 0 ? [{ text: `전주보다 ${-d}계단 내려왔어요. 반등 확인하고 들어가도 늦지 않을 듯해요`, side: "hold" as const }] : []),
    ...(s.gapAbove != null ? [{ text: `위 종목과 ${s.gapAbove}점 차이라 역전 가능성 있어 보여요`, side: "buy" as const }] : []),
    ...(s.gapBelow != null ? [{ text: `아래 종목과 ${s.gapBelow}점 차이라 방심하면 추월당할 수 있겠어요`, side: "sell" as const }] : []),
    { text: `순위 추세 그래프 보니까 ${s.volatility <= 0.5 ? "안정적으로 버티는" : "변동이 좀 있는"} 종목이네요`, side: "hold" },
    { text: `기준가 대비 수요가 얼마나 붙었는지 보고 판단하려고요`, side: "hold" },
    ...(s.rank === 1 && s.previousRank === 1 ? [{ text: `1위 유지하면 배당 2% 받으니까 보유 중이에요`, side: "buy" as const }] : []),
  ];
  const picked = [...templates].sort(() => rnd() - 0.5).slice(0, 5);
  const used = new Set<number>();
  return picked.map((t, i) => {
    // 50명 풀에서, 이 카테고리를 선호하는 참여자가 더 자주 등장 (중복 없이)
    let p = pickPlayerForCategory(s.categoryKey, rnd);
    for (let k = 0; k < 8 && used.has(p.id); k++) p = pickPlayerForCategory(s.categoryKey, rnd);
    used.add(p.id);
    return {
      id: `sim-${s.id}-${i}`, who: botName(p.name), style: p.style,
      text: t.text, side: t.side, at: Date.now() - Math.floor((i + 1) * (14 + rnd() * 40)) * 60000,
      likes: Math.floor(rnd() * 18),
    };
  }).sort((a, b) => b.at - a.at);
}

const sideLabel = (side: Post["side"]) => side === "buy" ? "매수 의견" : side === "sell" ? "매도 의견" : "관망";
const timeAgo = (at: number) => {
  const m = Math.max(0, Math.floor((Date.now() - at) / 60000));
  if (m < 1) return "방금 전"; if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
};

export function Discussion({ s }: { s: Stock }) {
  const g = useGame();
  const [sim, setSim] = useState<Post[]>(() => simPosts(s));
  const [mine, setMine] = useState<Post[]>([]);
  const [liked, setLiked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [side, setSide] = useState<Post["side"]>("hold");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("rankjang-comments-v1");
      const backup = localStorage.getItem("rankjang-comments-v1-backup");
      let all: Record<string, any> | null = null;
      try { all = raw ? JSON.parse(raw) : null; } catch { if (raw) localStorage.setItem("rankjang-comments-v1-corrupt", raw); }
      if (!all && backup) { try { all = JSON.parse(backup); } catch {} }
      if (all) { setMine(Array.isArray(all[s.id]) ? all[s.id] : []); setLiked(Array.isArray(all.__liked) ? all.__liked : []); }
    } catch {}
    setSim(simPosts(s));
    // 시뮬레이션 글이 가끔씩 올라옴 (눈 편하게 느린 간격)
    const t = setInterval(() => {
      if (document.hidden || Math.random() < 0.45) return;
      const pool = simPosts(s);
      const post = { ...pool[Math.floor(Math.random() * pool.length)], id: `sim-live-${Date.now()}`, at: Date.now(), likes: 0 };
      setSim((prev) => [post, ...prev].slice(0, 30));
    }, 24000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.id]);

  const save = (nextMine: Post[], nextLiked: string[]) => {
    try {
      const raw = localStorage.getItem("rankjang-comments-v1");
      let all: Record<string, unknown> = {};
      if (raw) { try { all = JSON.parse(raw); } catch { localStorage.setItem("rankjang-comments-v1-corrupt", raw); } }
      if (raw && all && typeof all === "object") { try { localStorage.setItem("rankjang-comments-v1-backup", raw); } catch {} }
      all[s.id] = nextMine; all.__liked = nextLiked;
      localStorage.setItem("rankjang-comments-v1", JSON.stringify(all));
    } catch { alert("토론 기록 저장에 실패했어요. 브라우저 저장 공간을 확인해 주세요."); }
  };

  const submit = () => {
    const body = text.trim().slice(0, 200);
    if (!body) return;
    const post: Post = { id: `me-${Date.now()}`, who: g.state.nickname, text: body, side, at: Date.now(), likes: 0, mine: true };
    const next = [post, ...mine];
    setMine(next); save(next, liked); setText("");
  };

  const toggleLike = (id: string) => {
    const next = liked.includes(id) ? liked.filter((x) => x !== id) : [...liked, id];
    setLiked(next); save(mine, next);
  };

  const posts = [...mine, ...sim].sort((a, b) => b.at - a.at).slice(0, 20);
  return (
    <div className="panel">
      <h2>{s.name} 토론방</h2>
      <div className="post-form">
        <div className="side-toggle" role="group" aria-label="의견 선택">
          {(["buy", "hold", "sell"] as const).map((v) => (
            <button key={v} className={`btn ghost small${side === v ? " on" : ""}`} onClick={() => setSide(v)}>{sideLabel(v)}</button>
          ))}
        </div>
        <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 200))}
          placeholder={`${s.name}에 대한 의견을 남겨보세요 (200자 이내)`} rows={2} aria-label="토론 글 입력" />
        <div className="post-form-row">
          <span className="sub">{text.length}/200 · 내 글은 이 브라우저에 저장돼요</span>
          <button className="btn small" onClick={submit} disabled={!text.trim()}>글 올리기</button>
        </div>
      </div>
      <div>
        {posts.map((post) => (
          <div className="post" key={post.id}>
            <div className="post-head">
              <b>{post.mine ? g.state.nickname : post.who}</b>
              {post.style && <span className="sub">{post.style}</span>}
              <span className={`badge ${post.side === "buy" ? "badge-up" : post.side === "sell" ? "badge-down" : "badge-flat"}`}>{sideLabel(post.side)}</span>
              <span className="sub">{timeAgo(post.at)}</span>
            </div>
            <p className="post-body">{post.text}</p>
            <button className={`like-btn${liked.includes(post.id) ? " on" : ""}`} onClick={() => toggleLike(post.id)}
              aria-label="좋아요">좋아요 {post.likes + (liked.includes(post.id) ? 1 : 0)}</button>
          </div>
        ))}
      </div>
      <p className="sub">다른 참여자의 글은 시장 시뮬레이션이에요. 투자 판단은 순위 데이터와 함께 직접 확인하세요.</p>
    </div>
  );
}

export function StockView({ s }: { s: Stock }) {
  const g = useGame();
  const hist = s.history.slice(-10);
  const maxRank = Math.max(...hist.map((h) => h.rank), s.rank, 1);
  const W = 640, H = 180;
  const points = hist.map((h, i) => `${hist.length < 2 ? W / 2 : (i / (hist.length - 1)) * (W - 40) + 20},${20 + ((h.rank - 1) / Math.max(1, maxRank - 1)) * (H - 50)}`).join(" ");
  const undervalued = s.momentum > 0 && g.demand(s) < 0;
  const myFeed = g.feed.filter((t) => t.stockId === s.id);
  return (
    <>
      <p className="meta-line"><Link href={`/category/${s.categoryKey}`}>← {s.categoryName} AI 추천 순위</Link>{" · "}<Link href={`/category/${s.categoryKey}?market=practice`}>연습 시장</Link>{" · "}<Link href={`/category/${s.categoryKey}?market=challenger`}>챌린저 시장으로 가기</Link></p>
      <h1 style={{ fontSize: 36, margin: "6px 0 4px", letterSpacing: -1 }}>{s.name} <span className="sub" style={{ fontSize: 16 }}>{s.categoryName} {s.rank}위 {rankDelta(s)}</span></h1>
      <p className="meta-line"><span className="market-kind-badge practice">연습 시장 가격</span> 종목 분석은 두 시장 공통이고, 아래 가격·주문은 연습 리그 기준이에요. 챌린저 가격은 메인 챌린저 시장에서 확인해요.<br />측정 주 {weekStart} · GenRank 점수 {s.score} ·{" "}
        <a href={`https://www.genrank.com/ko-kr/c/${s.categoryKey}`} target="_blank" rel="noreferrer">GenRank.com 원본 보기</a> · 출처: GenRank.com</p>
      <div className="grid" style={{ marginTop: 16 }}>
        <section>
          <Briefing s={s} />
          <LiveChart s={s} />
          <div className="panel">
            <h2>순위 추세 (주차별)</h2>
            {hist.length >= 2 ? (
              <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }} role="img" aria-label={`${s.name} 순위 추세 그래프`}>
                <polyline points={points} fill="none" stroke="#0d5c46" strokeWidth="3" />
                {hist.map((h, i) => {
                  const x = (i / (hist.length - 1)) * (W - 40) + 20;
                  const y = 20 + ((h.rank - 1) / Math.max(1, maxRank - 1)) * (H - 50);
                  return <g key={h.week}><circle cx={x} cy={y} r="4" fill="#17181c" />
                    <text x={x} y={y - 10} textAnchor="middle" fontSize="13" fontWeight="700">{h.rank}위</text>
                    <text x={x} y={H - 6} textAnchor="middle" fontSize="11" fill="#6b6f76">{h.week.slice(5)}</text></g>;
                })}
              </svg>
            ) : <p className="sub">추세 데이터가 아직 부족해요.</p>}
          </div>
          <div className="panel">
            <h2>AI 합의도 — 서비스별 언급</h2>
            <p className="sub">AI 서비스 6곳 중 {s.consensusCount}곳이 언급 · 전체 언급률 {s.mentionRate}% (최근 4주)</p>
            {s.cells.map((c) => (
              <div className="bar-row" key={c.surface}>
                <span>{c.surface}</span>
                <span className="bar"><i style={{ width: `${c.trials ? (c.mentions / c.trials) * 100 : 0}%` }} /></span>
                <span>{c.mentions}/{c.trials}회</span>
              </div>
            ))}
          </div>
          <div className="panel">
            <h2>종목 분석</h2>
            <table className="stocks"><tbody>
              <tr><td style={{ textAlign: "left" }}>모멘텀 (최근 순위 변화)</td><td className={s.momentum > 0 ? "up" : s.momentum < 0 ? "down" : "flat"}>{s.momentum > 0 ? `▲${s.momentum}` : s.momentum < 0 ? `▼${-s.momentum}` : "보합"}</td></tr>
              <tr><td style={{ textAlign: "left" }}>변동성 (주당 평균 순위 변동)</td><td>{s.volatility}계단</td></tr>
              <tr><td style={{ textAlign: "left" }}>위 종목과 점수 격차</td><td>{s.gapAbove == null ? "1위" : `${s.gapAbove}점`}</td></tr>
              <tr><td style={{ textAlign: "left" }}>아래 종목과 점수 격차</td><td>{s.gapBelow == null ? "-" : `${s.gapBelow}점`}</td></tr>
              <tr><td style={{ textAlign: "left" }}>저평가 신호</td><td>{undervalued ? <span className="up">순위 상승 중인데 수요는 하락 — 저평가 구간</span> : "해당 없음"}</td></tr>
            </tbody></table>
          </div>
          <FactorCards s={s} />
          <Discussion s={s} />
        </section>
        <aside>
          <TradePanel s={s} />
          <OrderBook s={s} />
          <div className="panel">
            <h2>시장 심리 (일간)</h2>
            <div className="bar-row"><span>매수 비율</span><span className="bar"><i style={{ width: `${s.buyRatio}%`, background: "#c92a2a" }} /></span><span>{s.buyRatio}%</span></div>
            <p className="sub">보유자 {fmt(s.holders + (g.state.holdings[s.id] ? 1 : 0))}명 · 관심 종목 등록 {fmt(s.watchers + (g.state.watch.includes(s.id) ? 1 : 0))}명</p>
            <p className="sub">시장 심리는 게임 참여자 데이터 기준이에요.</p>
          </div>
          <div className="panel"><h2><span className="live-dot" aria-hidden="true" /> 이 종목 체결</h2>
            {myFeed.length ? <FeedList items={myFeed} limit={8} /> : <p className="sub">아직 이 종목 체결이 없어요. 시장 전체 체결은 계속 흘러가고 있어요.</p>}
          </div>
        </aside>
      </div>
    </>
  );
}

export function PortfolioView() {
  const g = useGame();
  const myGrade = useMyGrade();
  const router = useRouter();
  const practiceRows = practiceLeagueRows(g);
  const myPracticeRank = practiceRows.findIndex((r) => r.me) + 1;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rows = Object.entries(g.state.holdings).map(([id, h]) => {
    const s = stockById.get(id)!; const p = g.price(s);
    return { s, h, p, value: p * h.qty, profit: (p - h.avg) * h.qty, pctv: ((p - h.avg) / h.avg) * 100 };
  }).sort((a, b) => b.value - a.value);

  const shareCard = () => {
    const c = canvasRef.current; if (!c) return;
    const x = c.getContext("2d")!;
    x.fillStyle = "#17181c"; x.fillRect(0, 0, 800, 450);
    x.fillStyle = "#f3efe2"; x.font = "900 44px sans-serif"; x.fillText("랭크장 Ranking Stock", 48, 80);
    x.font = "700 26px sans-serif"; x.fillStyle = "#ffd43b"; x.fillText(`${g.state.nickname} · ${myGrade.grade.name} ${myGrade.grade.title}`, 48, 118); x.fillStyle = "#f3efe2";
    x.font = "700 30px sans-serif"; x.fillText(`총 자산 ${fmt(g.totalValue)}점`, 48, 150);
    x.fillStyle = g.profitPct >= 0 ? "#ff8787" : "#74c0fc";
    x.font = "900 54px sans-serif"; x.fillText(pct(g.profitPct), 48, 220);
    x.fillStyle = "#f3efe2"; x.font = "24px sans-serif";
    rows.slice(0, 4).forEach((r, i) => x.fillText(`${r.s.name} ${r.h.qty}주 · ${pct(r.pctv)}`, 48, 290 + i * 38));
    x.font = "20px sans-serif"; x.fillStyle = "#adb5bd";
    x.fillText("AI 추천 순위를 사고파는 모의투자 게임 · 출처: GenRank.com", 48, 420);
    c.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], "rankjang-portfolio.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: "랭크장 포트폴리오" }); return; } catch {} }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    });
  };

  return (
    <>
      <h1 style={{ letterSpacing: -1 }}>내 포트폴리오 <span className="market-kind-badge practice">연습 리그</span></h1>
      <p className="sub">이 포트폴리오는 연습 리그 기록이에요. 챌린저 포트폴리오는 분리돼 있어 <Link href="/?market=challenger">메인 챌린저 시장</Link>에서 확인해요.</p>
      <div className="kpis">
        <div className="kpi"><div className="v"><Rolling value={g.totalValue} />점</div><div className="l">총 자산</div></div>
        <div className="kpi"><div className={`v ${g.profitPct >= 0 ? "up" : "down"}`}>{pct(g.profitPct)}</div><div className="l">수익률 (시작 100만 점)</div></div>
        <div className="kpi"><div className="v">{fmt(g.state.cash)}점</div><div className="l">보유 포인트</div></div>
        <div className="kpi"><div className="v">{fmt(g.dividendDue)}점</div><div className="l">받을 배당 (1위 유지 종목 2%)</div></div>
      </div>
      <SettlementCard leagueLabel="연습 리그" nickname={g.state.nickname} week={weekStart}
        holdings={g.state.holdings} priceOf={g.price}
        totalValue={g.totalValue} profitPct={g.profitPct}
        leagueRank={myPracticeRank > 0 ? myPracticeRank : null}
        leagueSize={practiceRows.length}
        dividendClaimed={g.state.dividendWeek === weekStart} />
      <PointRecoveryPanel />
      <MyGradePanel />
      <SeasonRecords />
      <NicknameEditor />
      <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
        <button className="btn" onClick={g.claimDividend} disabled={g.dividendDue <= 0}>배당 받기</button>
        <button className="btn ghost" onClick={shareCard}>포트폴리오 공유 카드 만들기</button>
        <Link className="btn ghost" href="/?market=challenger">챌린저 시장으로 가기</Link>
        <Link className="btn ghost" href="/room">내 방 꾸미기</Link>
      </p>
      <canvas ref={canvasRef} width={800} height={450} style={{ display: "none" }} />
      {rows.length ? (
        <div className="table-wrap">
        <table className="stocks">
          <thead><tr><th style={{ textAlign: "left" }}>종목</th><th>흐름</th><th>보유</th><th>평균 단가</th><th>현재가</th><th>평가액</th><th>손익</th></tr></thead>
          <tbody>{rows.map(({ s, h, value, profit, pctv }) => (
            <tr key={s.id} className="row-link" onClick={() => router.push(stockHref(s))} tabIndex={0} role="link"
              onKeyDown={(e) => { if (e.key === "Enter") router.push(stockHref(s)); }}>
              <td style={{ textAlign: "left" }}><span className="name">{s.name}</span>
                <div className="sub">{s.categoryName} {s.rank}위</div></td>
              <td><Spark s={s} w={56} h={20} /></td>
              <td>{h.qty}주</td><td>{fmt(h.avg)}점</td><td><FlashPrice s={s} /></td><td>{fmt(value)}점</td>
              <td className={profit >= 0 ? "up" : "down"}>{fmt(profit)}점 ({pct(pctv)})</td>
            </tr>))}</tbody>
        </table>
        </div>
      ) : <div className="panel"><p>아직 보유 종목이 없어요. 시장에서 다음 주 순위가 오를 브랜드를 골라 매수해 보세요.</p>
        <Link className="btn" href="/">시장 보기</Link></div>}
      {g.state.watch.length === 0 && (
        <div className="panel" style={{ marginTop: 16 }}><h2>관심 종목</h2>
          <p className="sub">아직 관심 종목이 없어요. 종목 상세에서 관심 종목으로 등록하면 가격을 모아 볼 수 있어요.</p>
          <Link className="btn ghost small" href="/">시장 보기</Link>
        </div>
      )}
      {g.state.watch.length > 0 && (
        <div className="panel" style={{ marginTop: 16 }}><h2>관심 종목</h2>
          {g.state.watch.map((id) => { const s = stockById.get(id); return s ? (
            <div className="feed-item" key={id}>
              <Link href={stockHref(s)}><b>{s.name}</b> <span className="sub">{s.categoryName} {s.rank}위</span></Link>
              <span><FlashPrice s={s} /> <span className={g.demand(s) >= 0 ? "up" : "down"}>{pct(g.demand(s))}</span></span>
            </div>) : null; })}
        </div>
      )}
      <div className="panel" style={{ marginTop: 16 }}><h2>내 체결 내역</h2>
        <FeedList items={g.state.myTrades} limit={20}
          emptyMessage="아직 내 체결 내역이 없어요. 시장에서 매수·매도하면 여기에 남아요." /></div>
    </>
  );
}

// 리그 두 갈래:
// - 연습 리그: 게스트도 바로 참여. 봇 50명([봇] 표시)과 겨루는 로컬 시장.
// - 챌린저 리그: 로그인 유저와 봇이 같은 서버 시장에서 거래하는 전용 시장.
//   연습 리그 점수는 반영되지 않고 포트폴리오도 분리된다. (components/challenger.tsx)
export function LeagueView() {
  const g = useGame();
  const [tab, setTab] = useState<"practice" | "challenger">("challenger");
  const practiceRows = practiceLeagueRows(g);
  const myPracticeRank = practiceRows.findIndex((r) => r.me) + 1;

  return (
    <>
      <h1 style={{ letterSpacing: -1 }}>리그</h1>
      <div className="side-toggle" role="tablist" aria-label="리그 선택" style={{ marginBottom: 12 }}>
        <button className={`btn ghost small${tab === "challenger" ? " on" : ""}`} role="tab" aria-selected={tab === "challenger"} onClick={() => setTab("challenger")}>챌린저 리그 (메인)</button>
        <button className={`btn ghost small${tab === "practice" ? " on" : ""}`} role="tab" aria-selected={tab === "practice"} onClick={() => setTab("practice")}>연습 리그 (보조)</button>
      </div>
      {tab === "practice" ? (
        <>
          <p className="sub">게스트로 바로 참여하는 연습 리그예요. 컴퓨터 봇 {PLAYER_COUNT}명과 내가 함께 겨루고, 내 순위는 {practiceRows.length}명 중 {myPracticeRank}위예요. 봇 닉네임에는 [봇] 표시가 붙어요. 사람과 같은 시장에서 겨루려면 챌린저 리그에서 구글 로그인하세요.</p>
          <NicknameEditor />
          <div className="grid" style={{ marginTop: 16 }}>
            <section className="panel" aria-label="연습 체결 피드">
              <h2><span className="live-dot" aria-hidden="true" /> 연습 체결</h2>
              <FeedList items={g.feed} limit={15} />
            </section>
            <section className="panel" aria-label="연습 순위 요약">
              <h2>연습 순위</h2>
              <p className="sub">봇 {PLAYER_COUNT}명과 같은 시장에서 낸 수익률로 겨뤄요. 전체 순위는 아래 표에서 봐요.</p>
              {practiceRows.slice(0, 5).map((e, i) => (
                <div className="feed-item" key={`${e.name}-${i}`}>
                  <span><b>{i + 1}위 {e.name}</b>{e.me ? " (나)" : ""}</span>
                  <span className={e.profitPct >= 0 ? "up" : "down"}>{pct(e.profitPct)}</span>
                </div>
              ))}
            </section>
          </div>
          <LeagueTable rows={practiceRows} />
          <SeasonRecords />
        </>
      ) : (
        <ChallengerPanel onPractice={() => setTab("practice")} />
      )}
      <p className="meta-line">주간 순위 발표가 정산 시점이에요. 등급은 누적 수익률과 활동으로 매겨요.</p>
    </>
  );
}

// 업적 페이지: 상단 등급 칩과 메뉴에서 바로 들어온다.
// 등급·칭호, 성장형 배지, 시즌 기록, 등급 기준을 한곳에 모았다.
export function AchievementsView() {
  const badges = useBadgeProgress();
  const earned = badges.all.filter((b) => b.stage > 0).length;
  const fruits = badges.all.filter((b) => b.stage === 4).length;
  return (
    <>
      <h1 style={{ letterSpacing: -1 }}>내 업적</h1>
      <p className="sub">등급과 칭호, 성장형 배지를 한곳에서 확인해요. 배지는 씨앗 → 새싹 → 꽃 → 열매로 자라고,
        아직 못 딴 배지는 흐릿하게 보이며 다음 단계까지 얼마나 남았는지 표시돼요. 단계가 오르면 축하 연출이 나와요.</p>
      <div className="kpis">
        <div className="kpi"><div className="v">{earned}개</div><div className="l">획득한 배지</div></div>
        <div className="kpi"><div className="v">{fruits}개</div><div className="l">열매 단계 배지</div></div>
        <div className="kpi"><div className="v">{STAGE_NAMES[Math.max(0, ...badges.all.map((b) => b.stage))]}</div><div className="l">최고 배지 단계</div></div>
      </div>
      <p style={{ marginTop: 12 }}>
        <button className="btn ghost small" onClick={() => window.dispatchEvent(new Event("rankjang-badge-preview"))}>
          축하 연출 미리보기</button>
      </p>
      <MyGradePanel />
      <SeasonRecords />
      <section className="panel" style={{ marginTop: 16 }} aria-label="등급 기준">
        <h2>등급 기준</h2>
        <div className="table-wrap league-wrap">
          <table className="stocks league-table">
            <thead><tr><th style={{ textAlign: "left" }}>등급</th><th>칭호</th><th>필요 점수</th></tr></thead>
            <tbody>{GRADES.map((gr) => (
              <tr key={gr.name}>
                <td style={{ textAlign: "left" }}><span className="grade-badge compact"
                  style={{ color: gr.color, background: gr.bg, borderColor: gr.color }}>{gr.name}</span></td>
                <td>{gr.title}</td><td>{gr.min}점 이상</td>
              </tr>))}</tbody>
          </table>
        </div>
        <p className="sub">등급 점수는 수익률 최대 60점, 거래 최대 20점, 보유 종목 최대 10점, 배당 최대 10점으로 계산해요.</p>
      </section>
    </>
  );
}

export function FeedView() {
  const g = useGame();
  const [onlyMine, setOnlyMine] = useState(false);
  const items = useMemo(() => (onlyMine ? g.state.myTrades : g.feed), [onlyMine, g.feed, g.state.myTrades]);
  return (
    <>
      <h1 style={{ letterSpacing: -1 }}>체결 피드 <span className="market-kind-badge practice">연습 시장</span></h1>
      <p className="sub">연습 시장 체결이에요. 챌린저 체결은 메인 챌린저 시장에서 확인해요.</p>
      <p style={{ display: "flex", gap: 8 }}>
        <button className={`btn ${onlyMine ? "ghost" : ""}`} onClick={() => setOnlyMine(false)}>전체 체결</button>
        <button className={`btn ${onlyMine ? "" : "ghost"}`} onClick={() => setOnlyMine(true)}>내 체결</button>
      </p>
      <div className="panel"><FeedList items={items} limit={60}
        emptyMessage={onlyMine
          ? "아직 내 체결이 없어요. 시장에서 매수·매도하면 여기에 표시돼요."
          : "아직 체결이 없어요. 봇 거래가 곧 시작돼요."} /></div>
      <p className="sub">다른 참여자의 체결은 시장 시뮬레이션이에요. 내 매매는 실제 포트폴리오에 반영돼요.</p>
    </>
  );
}
