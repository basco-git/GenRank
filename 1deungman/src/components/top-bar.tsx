"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";
import { PicksLink } from "./picks-link";

// 부모님이 여는 화면(/ask, /see, /again)과 형제나 친구가 여는 화면(/vs, /show)에는 메뉴를 두지 않는다. 누를 것은 답 버튼뿐이어야 한다.
export function TopBar() {
  if (/^\/(ask|see|again|vs|show)\//.test(usePathname())) return <header className="bar plain"><span className="home">{SITE}</span></header>;
  return <header className="bar"><Link href="/" className="home">{SITE}</Link><nav><Link href="/vacuum">내 것 고르기</Link><PicksLink /><Link href="/how">계산 방법</Link></nav></header>;
}
