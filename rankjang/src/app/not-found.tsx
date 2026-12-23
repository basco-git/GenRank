// 없는 주소·종목·카테고리 안내: 막다른 길 대신 시장·가이드로 이어준다.
import Link from "next/link";

export default function NotFoundPage() {
  return (
    <section className="panel state-panel" aria-label="찾을 수 없는 페이지">
      <h1>찾는 페이지가 없어요</h1>
      <p className="sub">주소가 바뀌었거나, 없는 종목·카테고리일 수 있어요.
        시장에서 카테고리를 고르거나 가이드에서 시작 방법을 확인해 주세요.</p>
      <div className="recovery-actions">
        <Link className="btn" href="/?market=practice">연습 시장으로 가기</Link>
        <Link className="btn ghost" href="/guide">가이드 보기</Link>
        <Link className="btn ghost" href="/">첫 화면으로 가기</Link>
      </div>
    </section>
  );
}
