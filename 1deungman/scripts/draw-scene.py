"""첫 화면 장면(엄마, 거실, 파스 붙인 손목)을 public/scene/*.svg로 그린다. 실행: python scripts/draw-scene.py
인물과 표정은 휴대폰에서 끊기지 않게 node scripts/scene-webp.mjs로 그림 파일(webp)로 바꿔 쓴다."""
import math,random
from pathlib import Path
random.seed(7)
K='#1c1412'
def P(d,f='none',s=K,w=7,x=''):return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" {x}/>'
def C(x,y,r,f='none',s=K,w=7,e=''):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" stroke="{s}" stroke-width="{w}" {e}/>'
SK,SD,SH='#f2c49b','#dc9f74','#fbdcbc'
def curl(x,y,r,base='#3a2620',hi='#7a5546'):
    a=random.uniform(-.5,.5);c,s=math.cos(a),math.sin(a)
    q=lambda u,v:f'{x+(u*c-v*s)*r:.1f} {y+(u*s+v*c)*r:.1f}'
    return C(round(x,1),round(y,1),r,base,K,5)+P(f'M{q(-.55,.1)}C{q(-.5,-.65)} {q(.55,-.65)} {q(.5,.05)}C{q(.45,.5)} {q(-.2,.45)} {q(-.15,.05)}','none',hi,4)
def flower(x,y,r,c,m='#ffe08a'):
    return ''.join(f'<circle cx="{x+math.cos(i*1.2566)*r:.1f}" cy="{y+math.sin(i*1.2566)*r:.1f}" r="{r*.72:.1f}" fill="{c}"/>' for i in range(5))+f'<circle cx="{x}" cy="{y}" r="{r*.55:.1f}" fill="{m}"/>'
# ---------- 벽: 꽃벽지, 7시 55분 시계, 가족사진 ----------
def wall():
    o='<rect width="780" height="920" fill="#d9c79c"/>'
    for i in range(0,780,60):o+=f'<rect x="{i}" width="26" height="720" fill="#d0bb8b"/>'
    for r in range(8):
        for c in range(8):
            x=c*120+(60 if r%2 else 0)-17;y=40+r*92;o+=f'<g opacity=".5">{flower(x,y,7,"#b98f63","#e9d7ae")}<path d="M{x} {y+12}q-3 14 6 24" stroke="#a98d58" stroke-width="3" fill="none"/></g>'
    return o
def head(x,y,s,skin,hair,kind):
    g=f'<g transform="translate({x} {y}) scale({s})">'
    if kind=='mom':g+=''.join(C(a,b,13,hair,'#4a3524',3) for a,b in[(-24,-6),(-22,-24),(-8,-34),(8,-34),(22,-24),(24,-6)])
    g+=f'<ellipse rx="22" ry="27" fill="{skin}" stroke="#4a3524" stroke-width="3"/>'
    if kind=='mom':g+=f'<path d="M-21-8Q-14-26 0-24 14-26 21-8 8-17 0-16-8-17-21-8z" fill="{hair}"/>'
    if kind=='dad':g+=f'<path d="M-23-4Q-26-32 0-32 26-32 23-4L19-14Q4-18-10-20L-19-10z" fill="{hair}"/><path d="M-17-2h13v9h-13zM4-2h13v9H4zM-4 1h8" fill="none" stroke="#4a3524" stroke-width="2.5"/>'
    if kind=='girl':g+=f'<path d="M-24 14Q-32-34 0-33 32-34 24 14L18-8Q0-16-18-8z" fill="{hair}"/>'
    if kind=='boy':g+=f'<path d="M-23-4Q-24-31 0-31 24-31 23-4L18-12-18-12z" fill="{hair}"/>'
    return g+'<circle cx="-9" cy="2" r="2.6" fill="#4a3524"/><circle cx="9" cy="2" r="2.6" fill="#4a3524"/><path d="M-8 13q8 7 16 0" fill="none" stroke="#4a3524" stroke-width="3" stroke-linecap="round"/><circle cx="-15" cy="9" r="4" fill="#d98f6c" opacity=".5"/><circle cx="15" cy="9" r="4" fill="#d98f6c" opacity=".5"/></g>'
def photo(x,y):
    b=lambda px,py,w,h,c,extra='':f'<path d="M{px-w} {py+h}Q{px-w} {py} {px-w*.45} {py-4}L{px+w*.45} {py-4}Q{px+w} {py} {px+w} {py+h}z" fill="{c}" stroke="#4a3524" stroke-width="3"/>{extra}'
    o=f'<g transform="translate({x} {y}) rotate(-1.5)"><rect x="8" y="12" width="270" height="212" fill="#000" opacity=".22"/><rect width="270" height="212" fill="#a8742c" stroke="{K}" stroke-width="6"/><rect x="9" y="9" width="252" height="194" fill="none" stroke="#e8bf62" stroke-width="7"/><rect x="21" y="21" width="228" height="170" fill="#f7efdc"/><clipPath id="ph"><rect x="29" y="29" width="212" height="154"/></clipPath><g clip-path="url(#ph)"><rect x="29" y="29" width="212" height="154" fill="#9aa58c"/><ellipse cx="135" cy="80" rx="110" ry="76" fill="#c3c8ab"/>'
    o+=b(112,88,23,70,'#d7687c')+head(112,62,.7,'#f0c39a','#3a2620','girl')+b(160,88,23,70,'#4d7fa6')+head(160,62,.7,'#f0c39a','#3a2620','boy')
    o+=b(68,146,35,60,'#e9a0ad','<path d="M58 141l10 24 10-24" fill="#fff" stroke="#4a3524" stroke-width="2.5"/>')+head(68,114,.86,'#f0c39a','#3a2620','mom')+b(205,146,36,60,'#39465c','<path d="M195 141l10 26 10-26" fill="#fff" stroke="#4a3524" stroke-width="2.5"/><path d="M205 146l-4 8 4 24 4-24z" fill="#b3372f"/>')+head(205,114,.86,'#e7b58a','#2c2220','dad')
    return o+'</g><path d="M176 29h34l-70 154h-34z" fill="#fff" opacity=".13"/></g>'
def clock(x,y):
    o=C(x+5,y+7,58,'#000','none',0,'opacity=".2"')+C(x,y,58,'#8c4a2f')+C(x,y,45,'#fffaf0','%s'%K,4)
    for i in range(12):
        a=i*math.pi/6;o+=f'<path d="M{x+math.sin(a)*37:.1f} {y-math.cos(a)*37:.1f}L{x+math.sin(a)*(29 if i%3==0 else 33):.1f} {y-math.cos(a)*(29 if i%3==0 else 33):.1f}" stroke="{K}" stroke-width="4"/>'
    h=(7+55/60)*math.pi/6;m=55*math.pi/30
    return o+f'<path d="M{x} {y}L{x+math.sin(h)*19:.1f} {y-math.cos(h)*19:.1f}" stroke="{K}" stroke-width="7" stroke-linecap="round"/><path d="M{x} {y}L{x+math.sin(m)*31:.1f} {y-math.cos(m)*31:.1f}" stroke="{K}" stroke-width="4.5" stroke-linecap="round"/><circle cx="{x}" cy="{y}" r="5" fill="#c81e1e"/>'
def sofa():
    o=P('M-20 940V640Q-20 560 70 560H710Q800 560 800 640V940z','#7b3f2a')
    for x in(150,390,630):o+=P(f'M{x} 566V900','none','#57291b',6)
    for x in(30,270,510,750):
        for y in(640,):o+=C(x,y,9,'#c98a5e',K,4)
    return o+'<path d="M40 584Q390 572 740 584" stroke="#a9654a" stroke-width="8" fill="none" stroke-linecap="round"/>'
# ---------- 엄마 ----------
def body():
    d='M130 940Q132 760 214 716 280 690 336 668L444 668Q500 690 566 716 648 760 650 940z'
    o='<clipPath id="bd"><path d="%s"/></clipPath>'%d+P(d,'#7a3c8f')+'<g clip-path="url(#bd)">'
    pts=[(170,820),(236,770),(222,872),(292,826),(300,740),(286,905),(500,745),(488,828),(552,778),(560,876),(618,822),(500,900),(170,910),(630,905)]
    for i,(x,y) in enumerate(pts):o+=f'<path d="M{x+16} {y+14}q20-2 24 14-18 2-24-14z" fill="#4f9a63"/>'+flower(x,y,14,['#ff8fa3','#ffc94d','#ff6f61'][i%3],'#fff3c4')
    o+='<path d="M650 940Q648 760 566 716L520 700Q590 780 580 940z" fill="#3d1a4c" opacity=".35"/></g>'
    o+=P('M342 560V660L336 668 390 770 444 668 438 660V560z',SK)+'<path d="M346 600H434V668Q390 720 346 668z" fill="%s"/>'%SD
    o+=P('M336 668L390 772 352 806 296 700z','#92509f')+P('M444 668L390 772 428 806 484 700z','#92509f')+C(390,840,10,'#fff3c4',K,5)
    return o
def hairback():
    o='';pts=[]
    for i in range(15):
        a=math.pi*(1.16+i*(-1.32)/14) ;pts.append((390+math.cos(a)*176,372-math.sin(a)*172,42))
    pts+= [(228,470,38),(552,470,38),(240,520,30),(540,520,30)]
    for x,y,r in pts:o+=curl(x,y,r)
    return '<ellipse cx="390" cy="370" rx="172" ry="170" fill="#3a2620"/>'+o
def facebase():
    d='M262 400Q258 250 390 250T518 400Q520 500 482 566 440 624 390 624T298 566Q260 500 262 400z'
    o=P('M266 420Q232 398 230 444 236 496 272 494z',SK)+P('M514 420Q548 398 550 444 544 496 508 494z',SK)+C(246,500,9,'#fffdf4',K,4)
    o+='<clipPath id="fc"><path d="%s"/></clipPath>'%d+P(d,SK,K,7,'id="face"')+'<g clip-path="url(#fc)"><path d="M530 380Q524 520 440 600L390 640H560V340z" fill="%s" opacity=".55"/><ellipse cx="322" cy="500" rx="34" ry="22" fill="#ef8f78" opacity=".5"/><ellipse cx="460" cy="500" rx="34" ry="22" fill="#e67f68" opacity=".5"/><ellipse cx="350" cy="350" rx="60" ry="26" fill="%s" opacity=".6"/></g>'%(SD,SH)
    return o
def bangs():
    o=''
    for x,y,r in[(282,332,34),(322,296,38),(370,276,38),(420,276,38),(464,298,36),(500,334,33),(300,268,36),(350,236,38),(402,226,38),(452,240,38),(494,276,34)]:o+=curl(x,y,r)
    return o
def features(t):
    L=lambda d,w=7,c=K:P(d,'none',c,w)
    o=L('M388 440Q376 484 380 492 392 502 406 492',6,'#a8653f')
    if t=='calm':
        o+=L('M296 398Q322 380 350 394',9,'#3a2620')+L('M430 394Q458 380 484 398',9,'#3a2620')
        o+=L('M298 446Q324 414 352 446',9)+L('M428 446Q456 414 482 446',9)+L('M290 440l-14-8M292 452l-15 2M490 440l14-8M488 452l15 2',4,'#a8653f')
        o+=P('M328 530Q390 552 452 530 444 590 390 592 336 590 328 530z','#8d2327')+'<path d="M340 537Q390 553 440 537L436 552Q390 566 344 552z" fill="#fff"/><path d="M356 580Q390 560 424 580 408 590 390 590T356 580z" fill="#e8716c"/>'+L('M316 520Q308 530 316 544M464 520Q472 530 464 544',5,'#a8653f')
    else:
        o+=L('M298 396Q326 384 350 370',9,'#3a2620')+L('M430 370Q454 384 482 396',9,'#3a2620')+L('M378 384q-5 10 0 20M402 384q5 10 0 20',4,'#a8653f')
        for x in(324,456):
            o+=f'<path d="M{x-30} 440Q{x} 412 {x+30} 440 {x} 462 {x-30} 440z" fill="#fff"/><circle cx="{x-15}" cy="438" r="13" fill="{K}"/><circle cx="{x-20}" cy="432" r="4" fill="#fff"/>'+L(f'M{x-32} 442Q{x} 410 {x+32} 442',8)+L(f'M{x-18} 464q18 7 36 0',4,'#a8653f')
        o+=P('M334 546Q362 534 390 545 418 556 448 540 446 566 420 571 390 566 362 574 338 570 334 546z','#fff')+L('M336 557Q364 550 390 556T446 553',4)+L('M365 545v26M392 546v22M419 550v21',3)+L('M322 530q-8 12 0 28M460 526q9 12 1 30',5,'#a8653f')
        o+='<path d="M500 356q-24 38-2 48 24-6 2-48z" fill="#9fdcf2" stroke="%s" stroke-width="5"/><path d="M492 384q0 10 6 12" stroke="#fff" stroke-width="4" fill="none"/>'%K
    return o
def phonearm():
    o=P('M640 940Q716 800 664 660L640 566 566 596Q592 700 560 800 548 880 560 940z','#7a3c8f')+'<path d="M640 930Q704 800 652 660L640 606" fill="none" stroke="#3d1a4c" stroke-width="20" opacity=".35"/>'
    for x,y in[(606,690),(640,760),(596,820),(630,880)]:o+=flower(x,y,13,'#ffc94d' if y%4 else '#ff8fa3','#fff3c4')
    o+='<g transform="rotate(9 555 470)"><rect x="532" y="362" width="46" height="196" rx="13" fill="#23262e" stroke="%s" stroke-width="7"/><rect x="566" y="376" width="7" height="60" rx="3" fill="#5a6170"/></g>'%K
    # 왼손으로 전화기를 귀에 댄 모습을 앞에서 본 것. 손바닥은 귀 쪽, 엄지는 전화기 뒤에 있어 보이지 않는다.
    # 팔뚝에서 올라온 손등이 바깥쪽(그림 오른쪽)에 있고, 네 손가락이 관절에서 이어져 전화기 앞 모서리를 비스듬히 감싼다.
    for bx,by,tx,ty,h in((606,540,545,516,26),(616,516,530,488,30),(620,487,524,457,32),(616,457,530,427,31)):
        n=math.hypot(bx-tx,by-ty);ux,uy=(tx-bx)/n,(ty-by)/n;nx,ny=-uy*h/2,ux*h/2
        if ny>0:nx,ny=-nx,-ny
        q=lambda t,k:f'{bx+(tx-bx)*t+nx*k:.1f} {by+(ty-by)*t+ny*k:.1f}'
        tip=lambda e,k:f'{tx+ux*e+nx*k:.1f} {ty+uy*e+ny*k:.1f}'
        o+=P(f'M{q(0,1)}C{q(.35,1.08)} {q(.7,.94)} {q(.93,.98)}C{tip(7,.95)} {tip(13,.5)} {tip(12,-.1)}C{tip(11,-.75)} {tip(4,-1)} {q(.9,-1)}C{q(.7,-.96)} {q(.35,-1.06)} {q(0,-1)}',SK,K,6)
        o+=f'<path d="M{q(.95,.62)}C{tip(5,.6)} {tip(8,.3)} {tip(7.5,-.05)}C{tip(7,-.4)} {tip(3,-.5)} {q(.93,-.45)}C{q(.86,-.2)} {q(.86,.35)} {q(.95,.62)}z" fill="#fde3d3" stroke="{SD}" stroke-width="2.5"/>'+P(f'M{q(.5,.55)}Q{q(.46,.05)} {q(.5,-.45)}','none',SD,3.5)
    # 손등과 손목은 한 덩어리로 덮어 손가락 뿌리의 선이 남지 않게 한다
    o+=f'<path d="M600 435.7L618 441.8C640 450 651 462 655 478 662 508 654 540 646 566L649 584 571 611 574 590C577 574 584 562 596 553L602 530 611 502 614 472z" fill="{SK}"/>'
    o+=f'<path d="M655 478C662 508 654 540 646 566L649 584 628 591C630 570 644 530 640 470z" fill="{SD}" opacity=".7"/>'
    o+=P('M596 434.4L618 441.6C640 450 651 462 655 478 662 508 654 540 646 566L649 584','none',K,7)+P('M595 549.4L600 551.6C586 560 577 574 574 590L571 611','none',K,7)
    for x,y in((622,463),(626,491),(621,519)):o+=P(f'M{x} {y-7}q8 7 5 15','none',SD,3.5)
    for x,y in((609,470.5),(607,499.5),(598,526.5)):o+=f'<path d="M{x-3} {y-3.6}L{x+20} {y+6.5} {x-5} {y+2}z" fill="{K}"/>'
    o+=P('M556 622L654 588 646 558 548 592z','#92509f')
    return o
AT='transform="translate(27.3 92) scale(.93)"'
def scene():return f'{wall()}<g transform="translate(22 28) scale(.94)">{photo(0,0)}</g>{clock(700,104)}{sofa()}<g {AT}>{hairback()}{body()}{facebase()}{bangs()}{phonearm()}</g>'
# ---------- 손목: 무거운 청소기를 쥔 손과 파스 ----------
def wrist():
    """오른손을 손등 쪽에서 본 모습(엄지가 위). 막대는 손바닥 안에 있어 손 뒤로 지나가고,
    네 손가락은 손등뼈 관절에서 이어져 막대 너머로 감긴다. 그래서 손톱은 보이지 않는다.
    비율: 손목 140, 손등 너비 195, 손목에서 관절까지 약 200, 손가락 굵기 52~42."""
    o='<rect width="780" height="460" fill="#caa56f"/>'
    for y in range(0,460,92):
        o+=f'<path d="M0 {y}H780" stroke="#9c7440" stroke-width="5"/>'
        for x in range((y//92%2)*190+60,800,380):o+=f'<path d="M{x} {y}v92" stroke="#9c7440" stroke-width="5"/>'
        for q in range(3):o+=f'<path d="M{random.randint(0,600)} {y+22+q*24}q70-9 150 0" stroke="#b58d55" stroke-width="4" fill="none"/>'
    # 엄지: 손목 위쪽에서 나와 막대 뒤로 넘어간다
    o+=P('M424 170C452 150 474 122 508 100 552 76 610 66 664 72L668 122C622 116 584 126 556 150L520 200z',SK,K,8)
    o+=P('M566 92q7 12 4 26M578 89q7 12 4 25','none',SD,4)
    # 청소기 막대
    o+=f'<g transform="rotate(13 634 215)"><rect x="598" y="-80" width="72" height="640" rx="24" fill="#2b8c8c" stroke="{K}" stroke-width="8"/><rect x="611" y="-70" width="13" height="620" fill="#7fd0c8"/></g>'
    # 네 손가락: 새끼부터 그려 위 손가락이 살짝 덮는다
    for kx,ex,y,h in((596,676,289,44),(606,706,245,50),(614,724,196,53),(610,716,146,52)):
        t,b=y-h/2,y+h/2
        o+=P(f'M{kx} {t}C{kx+34} {t-5} {ex-34} {t-4} {ex-16} {t+4}Q{ex+4} {t+12} {ex+3} {y+2}Q{ex+2} {b-4} {ex-22} {b}L{kx} {b}',SK,K,8)
        o+=f'<path d="M{ex-17} {t+9}Q{ex-1} {t+15} {ex-1} {y+2}Q{ex-2} {b-8} {ex-20} {b-5}Q{ex-10} {y} {ex-17} {t+9}z" fill="{SD}"/>'+P(f'M{ex-32} {t+13}q7 {h*.24:.0f} 0 {h*.46:.0f}','none',SD,4)
    # 팔과 손등은 한 덩어리
    o+=f'<path d="M-20 132Q200 146 424 168C470 158 520 122 584 118Q612 118 618 138L622 250 606 300Q596 318 566 318C516 322 470 310 424 306Q200 330-20 372z" fill="{SK}"/>'
    o+=f'<path d="M-20 340Q200 306 424 284 500 290 590 292L598 306Q590 318 566 318C516 322 470 310 424 306Q200 330-20 372z" fill="{SD}"/>'
    o+=P('M-20 132Q200 146 424 168','none',K,8)+P('M516 141C540 126 562 118 590 119L624 118','none',K,7)+P('M-20 372Q200 330 424 306C470 310 516 322 566 318Q588 318 598 311','none',K,8)
    # 손등뼈 관절과 힘줄
    for x,y in((612,146),(616,196),(607,245),(596,287)):o+=P(f'M{x-13} {y-15}q-13 15 0 30','none',SD,6)
    for d in('M578 150Q530 168 486 192','M580 198Q530 206 484 216','M572 246Q528 244 486 240'):o+=P(d,'none',SD,5)
    # 손가락 사이: 관절 쪽으로 가늘어지며 사라지는 골
    for x,y in((624,172),(626,222),(618,269)):o+=f'<path d="M{x} {y-4}Q{x-16} {y-3} {x-27} {y-7} {x-17} {y+4} {x} {y+4}z" fill="{K}"/>'
    # 소매
    o+=P('M-20 118Q60 118 122 130L136 352Q60 372-20 392z','#7a3c8f',K,8)+flower(30,196,17,'#ff8fa3','#fff3c4')+flower(84,276,17,'#ffc94d','#fff3c4')+flower(28,332,15,'#ff6f61','#fff3c4')+P('M108 124Q130 124 138 132L152 344Q142 354 122 354z','#92509f',K,8)
    # 파스: 손목 관절 위
    o+='<g transform="rotate(1 340 238)"><path d="M272 180H400Q418 180 418 198V262L390 292H272Q254 292 254 274V198Q254 180 272 180z" fill="#7a4a2c" opacity=".3" transform="translate(5 7)"/>'
    o+=P('M272 180Q336 186 400 180 418 180 418 198 424 230 418 262L390 292Q330 298 272 292 254 292 254 274 260 236 254 198 254 180 272 180z','#fff6e6')+P('M418 262L390 292 387 265z','#d9c5a3',K,6)
    for x in range(274,404,21):o+=f'<circle cx="{x}" cy="197" r="3" fill="#d5bf9a"/>'+(f'<circle cx="{x}" cy="279" r="3" fill="#d5bf9a"/>' if x<375 else '')
    o+='<path transform="translate(328 230) scale(.84) translate(-348 -238)" d="M288 217H332M288 257H332M300 217V257M320 217V257M345 210V264M345 236H356M388 214Q386 234 368 246M388 222Q392 238 406 246M364 260H408" fill="none" stroke="#1f7a4d" stroke-width="9"/></g>'
    for d in('M256 128l-26-42M340 118l-2-50M424 130l24-40M262 346l-24 40M344 340l2 48',):o+=P(d,'none','#c81e1e',12,'class="throb"')
    return o

# ---------- 아빠: 엄마와 같은 얼굴, 목, 전화 받는 팔의 뼈대에 머리, 안경, 등산 조끼만 바꾼다 ----------
SHIRT,VEST='#5d86a6','#a8352c'
def dadbody():
    d='M130 940Q132 760 214 716 280 690 336 668L444 668Q500 690 566 716 648 760 650 940z'
    o='<clipPath id="db"><path d="%s"/></clipPath>'%d+P(d,SHIRT)
    # 조끼: 어깨선 안쪽에 걸치고 가운데 지퍼, 가슴 주머니
    o+='<g clip-path="url(#db)">'+P('M250 704L322 676 372 800V950H190Q196 790 250 704z',VEST)+P('M530 704L458 676 408 800V950H590Q584 790 530 704z',VEST)
    o+=P('M372 800V950M408 800V950','none','#5f1a15',6)+P('M232 850H340V950H232zM440 850H548V950H440z','#8e2a22')+P('M232 868H340M440 868H548','none','#f0c04a',5)
    o+=P('M372 800L390 770 408 800V950H372z',SHIRT,K,5)+'</g>'
    o+=P('M342 560V660L336 668 390 770 444 668 438 660V560z',SK)+f'<path d="M346 600H434V668Q390 720 346 668z" fill="{SD}"/>'
    return o+P('M336 668L390 772 352 806 296 700z','#7ba3c2')+P('M444 668L390 772 428 806 484 700z','#7ba3c2')
def dadhair():
    # 머리 윤곽은 두개골(얼굴 폭 256)보다 조금 크게. 옆머리는 희끗하다
    return P('M250 420Q222 214 390 200 558 214 530 420L508 420 500 330 280 330 272 420z','#2f2a2a')
def dadfront():
    o=P('M262 372Q252 262 318 232 420 204 494 246 526 276 518 372L500 336Q488 312 452 306 372 318 318 296 292 312 282 338z','#2f2a2a')
    o+=P('M316 262Q390 232 470 262M330 284Q400 262 484 292','none','#5b5252',5)
    return o+P('M264 366L276 344 278 416 266 420zM516 366L504 344 502 416 514 420z','#9a948e',K,5)
def dadglasses():
    return P('M284 414h78q8 0 8 10v30q0 22-24 22h-46q-24 0-24-22v-30q0-10 8-10zM418 414h78q8 0 8 10v30q0 22-24 22h-46q-24 0-24-22v-30q0-10 8-10z','#ffffff',K,6,'fill-opacity=".16"')+P('M370 430q20-10 40 0M276 430l-14-4M504 430l12-4','none',K,6)
def dadfeatures(t):
    o=features(t).replace('#8d2327','#7c2024')
    # 눈썹은 굵게, 안경은 콧등에 걸치고 다리는 귀로 간다
    brow='M292 396Q322 374 352 392M428 392Q458 374 488 396' if t=='calm' else 'M294 396Q326 384 352 366M428 366Q454 384 486 396'
    o+=P(brow,'none','#2f2a2a',15)
    return o+dadglasses()
def dadarm():
    a=phonearm().replace('#7a3c8f',SHIRT).replace('#3d1a4c','#2c4a60').replace('#92509f','#7ba3c2')
    import re
    return re.sub(r'<circle [^>]*fill="#(ffc94d|ff8fa3|fff3c4)"[^>]*/>','',a) # 꽃무늬는 엄마 옷에만
def dadscene():
    face=facebase().replace(C(246,500,9,'#fffdf4',K,4),'').replace('id="face"','').replace('id="fc"','id="dfc"').replace('#fc)','#dfc)')
    return f'{wall()}<g transform="translate(22 28) scale(.94)">{photo(0,0)}</g>{clock(700,104)}{sofa()}<g {AT}>{dadhair()}{dadbody()}{face}{dadfront()}{dadarm()}</g>'

# ---------- 바람을 말할 때의 표정: 눈을 살짝 옆으로 피하며 입을 다물고 웃는다. 땀과 찡그림은 없다 ----------
def wish(dad=False):
    L=lambda d,w=7,c=K:P(d,'none',c,w)
    o=L('M388 440Q376 484 380 492 392 502 406 492',6,'#a8653f')
    if dad:o+=P('M290 384Q322 362 354 380M426 380Q458 362 490 384','none','#2f2a2a',15)
    else:o+=L('M294 382Q322 360 352 376',9,'#3a2620')+L('M428 376Q458 360 486 382',9,'#3a2620')
    for x in(324,456):
        o+=f'<path d="M{x-30} 442Q{x} 406 {x+30} 442 {x} 466 {x-30} 442z" fill="#fff"/><circle cx="{x+10}" cy="438" r="15" fill="{K}"/><circle cx="{x+15}" cy="431" r="5" fill="#fff"/><circle cx="{x+5}" cy="443" r="2.5" fill="#fff"/>'+L(f'M{x-32} 444Q{x} 404 {x+32} 444',8)+L(f'M{x-20} 466q20 6 40 0',4,'#a8653f')
    o+='<ellipse cx="318" cy="502" rx="38" ry="22" fill="#ee7f6b" opacity=".55"/><ellipse cx="462" cy="502" rx="38" ry="22" fill="#ee7f6b" opacity=".55"/>'
    for x in(302,316,330,448,462,476):o+=L(f'M{x+5} 494l-9 16',4,'#c9604d')
    o+=L('M346 548Q390 588 434 542',8)+L('M338 540q2 10 12 12M426 548q10-2 14-12',6)+L('M374 592q16 6 32 0',4,'#a8653f')
    if dad:o+=dadglasses()
    return o
# ---------- 두 분이 함께: 같은 소파에 나란히. 아빠는 왼쪽, 전화는 엄마가 받고 아빠는 귀를 기울인다 ----------
ATD='transform="translate(-34 177) scale(.74)"'
ATM='transform="translate(231 177) scale(.74)"'
def swap(s,name): # 한 그림에 두 사람을 넣으므로 자르기 틀 이름이 겹치지 않게 한다
    for k in('fc','bd','db'):s=s.replace(f'id="{k}"',f'id="{name}{k}"').replace(f'#{k})',f'#{name}{k})')
    return s.replace('id="face"','')
def couple():
    dface=facebase().replace(C(246,500,9,'#fffdf4',K,4),'')
    dad=swap(dadhair()+dadbody()+dface+dadfront(),'d')
    mom=swap(hairback()+body()+facebase()+bangs()+phonearm(),'m')
    return f'{wall()}<g transform="translate(22 28) scale(.94)">{photo(0,0)}</g>{clock(700,104)}{sofa()}<g {ATD}>{dad}</g><g {ATM}>{mom}</g>'
def both(d,m):return f'<g {ATD}>{d}</g><g {ATM}>{m}</g>'

# ---------- 아빠의 까닭: 글씨와 단추가 깨알 같은 휴대폰 ----------
def tiny():
    """왼손이 휴대폰을 뒤에서 받쳐 쥔다(손바닥이 아빠 쪽): 엄지는 왼쪽 테두리 앞으로, 네 손가락 끝은 오른쪽 테두리로 감겨 나온다.
    오른손은 손등이 보이는 방향에서 검지만 펴서 화면을 향한다. 엄지는 검지 아래, 접은 세 손가락은 검지 위쪽(바깥쪽)."""
    o='<rect width="780" height="460" fill="#7b3f2a"/>'
    for x in(90,400,710):o+=P(f'M{x} 0V460','none','#57291b',6)
    # 왼손 바탕(휴대폰 뒤)
    o+=P('M-20 470L-20 330Q60 250 130 205 190 172 240 190L330 470z','#5d86a6',K,8)+P('M40 470Q70 330 150 262 200 226 260 236L420 470z',SK,K,8)
    for y in(214,270,326,380):o+=f'<rect x="470" y="{y}" width="92" height="50" rx="25" fill="{SK}" stroke="{K}" stroke-width="7"/>'
    # 휴대폰
    o+=f'<g><rect x="196" y="36" width="332" height="560" rx="40" fill="#23262e" stroke="{K}" stroke-width="8"/><rect x="214" y="56" width="296" height="520" rx="22" fill="#dfe8ee"/><rect x="330" y="66" width="64" height="12" rx="6" fill="#23262e"/>'
    cols=['#c9d9ff','#ffc9bd','#8fdca6','#ffffff','#b8c4cc','#f2c49b']
    for r in range(9):
        for c in range(7):
            x=228+c*39;y=92+r*42
            o+=f'<rect x="{x}" y="{y}" width="24" height="24" rx="6" fill="{cols[(r*3+c*5)%6]}" stroke="{K}" stroke-width="2.5"/><path d="M{x+1} {y+31}h{16+(r+c)%3*3}" stroke="#6b737b" stroke-width="2.5"/>'
            if (r*2+c)%4==0:o+=f'<circle cx="{x+24}" cy="{y+1}" r="6" fill="#c81e1e"/>'
    # 겹쳐 뜬 안내창 두 장: 읽을 수 없게 작은 글씨
    for x,y,w,h in((236,120,214,118),(264,186,226,132)):
        o+=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="#fff" stroke="{K}" stroke-width="5"/>'
        for i in range(6):o+=f'<path d="M{x+16} {y+20+i*11}h{(w-34)-(i*37)%60}" stroke="#7d858c" stroke-width="3"/>'
        o+=f'<rect x="{x+16}" y="{y+h-32}" width="{w/2-22}" height="20" rx="4" fill="#e3e7ea" stroke="{K}" stroke-width="2.5"/><rect x="{x+w/2+6}" y="{y+h-32}" width="{w/2-22}" height="20" rx="4" fill="#e3e7ea" stroke="{K}" stroke-width="2.5"/><path d="M{x+w-22} {y+10}l9 9m0-9l-9 9" stroke="{K}" stroke-width="2.5"/>'
    o+='</g>'
    # 감겨 나온 손가락 끝은 테두리 앞에 온다
    for y in(214,270,326,380):o+=f'<path d="M520 {y+3}H536Q560 {y+4} 560 {y+25} 560 {y+47} 536 {y+47}H520Q506 {y+44} 506 {y+25} 506 {y+6} 520 {y+3}z" fill="{SK}" stroke="{K}" stroke-width="7"/>'
    # 왼손 엄지: 왼쪽 테두리 앞
    o+=P('M70 470Q92 380 138 322 172 276 214 258 246 248 254 272 258 294 232 312 206 336 196 380L190 470z',SK,K,8)+P('M216 268Q240 258 246 274 246 288 228 296 212 300 208 286z','#fbe3d0',K,4)+P('M160 330q14 6 20 20','none',SD,5)
    # 오른손: 손등이 보이고 검지만 편 손. 손끝을 위로 둔 채 한 덩어리로 그린 뒤 화면 쪽으로 기울인다.
    # 왼쪽부터 엄지(손바닥 쪽으로 접힘), 검지(길이 190), 접은 중지·약지·새끼(관절에서 꺾여 짧게 보임), 손등, 손목
    h=P('M4 470C-34 420-76 350-74 292-72 256-46 240-34 262L-25 284-25 28Q-24 0 0 0T24 28L26 170Q28 144 50 144T75 174Q78 158 97 158T119 190Q122 178 138 180 157 184 158 214C164 310 156 380 142 470z',SK,K,8)
    h+=P('M75 174Q78 196 74 214M119 190Q121 212 115 228M26 170Q27 190 25 204','none',K,6)
    h+=P('M-34 262Q-30 300-44 330','none',K,6)
    h+=P('M-14 218q14-12 28 0M38 224q13-11 26 0M84 238q12-10 24 0M124 254q10-9 20 0M-12 78q12 6 24 0M-13 136q13 6 26 0M-12 143q12 6 24 0','none',SD,5)
    h+=P('M4 246Q14 310 34 360M52 252Q56 310 62 356M94 266Q92 316 90 356','none',SD,4)
    h+=P('M-14 32Q-15 11 0 11T14 32L12 44Q0 50-12 44z','#fbe3d0',K,4)
    h+=P('M-22 420Q70 392 164 420L176 560H-34z','#7ba3c2',K,8)
    o+=f'<g transform="translate(494 212) rotate(-48)">{h}</g>'
    for d in('M462 180l-20-22M492 168l-3-30M448 210l-28-8',):o+=P(d,'none','#c81e1e',9,'class="throb"')
    return o
# ---------- 두 분의 까닭: 이불 속에서 보면 거실 TV가 문틀에 반만 보인다 ----------
def half():
    o='<rect width="780" height="460" fill="#5d5670"/>'
    for i in range(0,780,52):o+=f'<rect x="{i}" width="22" height="460" fill="#565066"/>'
    # 문 너머 거실
    o+='<clipPath id="dr"><rect x="150" y="20" width="330" height="330"/></clipPath><g clip-path="url(#dr)"><rect x="150" y="20" width="330" height="330" fill="#e4d3a6"/>'
    for i in range(150,480,40):o+=f'<rect x="{i}" y="20" width="16" height="330" fill="#dbc794"/>'
    o+='<rect x="150" y="286" width="330" height="70" fill="#caa56f"/>'+P('M150 286H480','none','#9c7440',6)
    # TV는 무거운 장식장 위에, 전선은 콘센트에 팽팽하게 묶여 있다
    o+='<g transform="translate(48 0)">'+P('M292 236H640V320H292z','#8c4a2f')+P('M306 250H388V306H306zM402 250H484V306H402z','#a35c3c',K,5)+C(376,278,5,'#e8bf62',K,3)+C(414,278,5,'#e8bf62',K,3)
    o+=f'<rect x="314" y="76" width="300" height="150" rx="10" fill="#23262e" stroke="{K}" stroke-width="8"/><clipPath id="tvs"><rect x="328" y="90" width="272" height="122"/></clipPath><g clip-path="url(#tvs)"><rect x="328" y="90" width="272" height="122" fill="#9fdcf2"/><ellipse cx="420" cy="226" rx="66" ry="44" fill="#e9a0ad" stroke="{K}" stroke-width="4"/>'+head(418,152,1.35,'#f0c39a','#3a2620','girl')+'</g>'
    o+=P('M448 226v12M330 226v10','none',K,8)+'</g>'+P('M362 200L204 262','none',K,5)+f'<rect x="184" y="250" width="26" height="30" rx="4" fill="#fffaf0" stroke="{K}" stroke-width="5"/></g>'
    # 문틀: 오른쪽 벽이 TV의 반을 가린다
    o+=P('M150 360V20H480V360','none',K,34)+P('M150 360V20H480V360','none','#a8742c',22)
    # 이불: 발 네 개가 봉긋하다
    q='M-20 480V372Q40 350 86 344 104 284 138 284 168 286 176 336 190 280 222 282 254 288 262 342 330 352 410 344 420 282 454 280 486 284 492 336 506 282 538 284 572 290 580 344 690 352 800 372V480z'
    o+=f'<clipPath id="qt"><path d="{q}"/></clipPath>'+P(q,'#c85a78',K,8)+'<g clip-path="url(#qt)">'
    for i,(x,y) in enumerate(((60,410),(140,340),(222,336),(300,412),(384,402),(454,336),(538,340),(620,414),(700,400),(180,420),(500,424),(760,440))):o+=flower(x,y,13,['#ffd9e2','#ffe08a'][i%2],'#fff')
    o+='<path d="M-20 446Q390 420 800 446V480H-20z" fill="#fff" opacity=".85"/></g>'+P('M-20 446Q390 420 800 446','none',K,6)
    for x in(138,222,454,538):o+=P(f'M{x-12} 300q12-8 24 0','none','#8f3a54',5)
    return o

if __name__=='__main__':
    out=Path(__file__).resolve().parent.parent/'public'/'scene';out.mkdir(parents=True,exist_ok=True)
    save=lambda n,h,i:(out/f'{n}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 780 {h}" width="780" height="{h}" stroke-linejoin="round" stroke-linecap="round">{i}</svg>',encoding='utf-8',newline='\n')
    save('mom',808,scene())
    save('calm',808,f'<g {AT}>{features("calm")}</g>')
    save('true',808,f'<g {AT}>{features("true")}</g>')
    save('wrist',412,wrist())
    save('dad',808,dadscene())
    save('dad-calm',808,f'<g {AT}>{dadfeatures("calm")}</g>')
    save('dad-true',808,f'<g {AT}>{dadfeatures("true")}</g>')
    save('wish',808,f'<g {AT}>{wish()}</g>')
    save('dad-wish',808,f'<g {AT}>{wish(True)}</g>')
    save('both',808,couple())
    save('both-calm',808,both(dadfeatures('calm'),features('calm')))
    save('both-true',808,both(dadfeatures('true'),features('true')))
    save('both-wish',808,both(wish(True),wish()))
    save('tiny',412,tiny())
    save('half',412,half())
