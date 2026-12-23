"use client";
// 상단 바 내 등급 칩: 어느 화면에서든 등급·칭호·배지 수를 보고 업적 페이지로 이동한다.
import Link from "next/link";
import { gradeFor, gradeScore } from "@/lib/grade";
import { useGame } from "./game";
import { useBadgeProgress } from "./use-badges";
import { BadgeArt } from "./badge-art";

export function TopGradeChip() {
  const g = useGame();
  const { all } = useBadgeProgress();
  const score = gradeScore({
    profitPct: g.profitPct, trades: g.state.myTrades.length,
    holdings: Object.keys(g.state.holdings).length, dividendClaims: g.state.dividendClaims,
  });
  const grade = gradeFor(score.total);
  const earned = all.filter((b) => b.stage > 0).length;
  const bestStage = Math.max(0, ...all.map((b) => b.stage));
  return (
    <Link href="/achievements" className="top-grade-chip"
      style={{ borderColor: grade.frame, background: grade.bg, color: grade.color }}
      aria-label={`내 업적 보기: ${grade.name} ${grade.title}, 배지 ${earned}개`}>
      <BadgeArt stage={bestStage} size={26} />
      <span><b>{grade.name} · {grade.title}</b><small>업적 · 배지 {earned}개</small></span>
    </Link>
  );
}
