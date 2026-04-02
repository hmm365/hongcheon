/**
 * 소형 텍스트형 – GSAP 무한 스크롤 마퀴
 *
 * landscape: 오른쪽 → 왼쪽 수평 스크롤
 * portrait:  아래 → 위 수직 스크롤, 한 글자씩 세로 배치
 *
 * 고정 문구: "주차장이 혼잡하니 전통시장 공영주차장을 이용하시기바랍니다."
 * 색상: "혼잡" → #D7141C(빨강), "전통시장 공영주차장" → lot[1] 동적 상태 색
 */

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { STATUS_TEXT_COLORS } from './svgUtils';
import { useSignboardData } from './useSignboardData';

const SPEED_H = 55; // 수평 px/s
const SPEED_V = 55; // 수직 px/s

export default function SmallTextMarquee({ resolution, orientation = 'landscape' }) {
  const textRef = useRef(null);
  const tlRef = useRef(null);
  const { parkingLots } = useSignboardData({ refreshMs: 5000 });

  const cssW = resolution.width;
  const cssH = resolution.height;
  const isPortrait = orientation === 'portrait';
  const fontSize = isPortrait ? Math.round(cssW * 0.28) : Math.round(cssH * 0.4);

  // lot[1] = 전통시장 공영주차장, 동적 색상
  const lot1Color = STATUS_TEXT_COLORS[parkingLots[1]?.status] ?? '#00C853';

  const segments = [
    { key: 's0', text: '주차장이 ', color: '#FFFFFF' },
    { key: 's1', text: '혼잡', color: '#D7141C' },
    { key: 's2', text: '하니 ', color: '#FFFFFF' },
    { key: 's3', text: '전통시장 공영주차장', color: lot1Color },
    { key: 's4', text: '을 이용하시기바랍니다.  ', color: '#FFFFFF' },
  ];

  // portrait: 글자 단위로 분해하여 한 줄씩 표시
  const chars = isPortrait
    ? segments.flatMap((seg) => [...seg.text].map((ch) => ({ ch: ch === ' ' ? '\u00A0' : ch, color: seg.color })))
    : null;

  useEffect(() => {
    const text = textRef.current;
    if (!text) return;

    document.fonts.ready.then(() => {
      tlRef.current?.kill();
      if (isPortrait) {
        const blockH = text.offsetHeight;
        const totalDist = cssH + blockH;
        const duration = totalDist / SPEED_V;
        tlRef.current = gsap.fromTo(text, { y: cssH }, { y: -blockH, duration, ease: 'none', repeat: -1 });
      } else {
        const textW = text.scrollWidth;
        const totalDist = cssW + textW;
        const duration = totalDist / SPEED_H;
        tlRef.current = gsap.fromTo(
          text,
          { x: cssW, yPercent: -50 },
          { x: -textW, yPercent: -50, duration, ease: 'none', repeat: -1 },
        );
      }
    });

    return () => tlRef.current?.kill();
  }, [cssW, cssH, fontSize, isPortrait]);

  return (
    <div
      style={{
        width: cssW,
        height: cssH,
        backgroundColor: '#000000',
        overflow: 'hidden',
        position: 'relative',
        borderRadius: '0.75rem',
        flexShrink: 0,
      }}
    >
      <div
        ref={textRef}
        style={{
          position: 'absolute',
          top: isPortrait ? 0 : '50%',
          left: 0,
          fontSize,
          fontWeight: 900,
          fontFamily: '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif',
          willChange: 'transform',
          lineHeight: 1.3,
          ...(isPortrait ? { width: cssW, textAlign: 'center' } : { whiteSpace: 'nowrap' }),
        }}
      >
        {isPortrait
          ? chars.map((item, i) => (
              <div
                key={i}
                style={{ color: item.color, lineHeight: item.ch === '\u00A0' ? 0.4 : 1.4 }}
              >
                {item.ch}
              </div>
            ))
          : segments.map((seg) => (
              <span
                key={seg.key}
                style={{ color: seg.color }}
              >
                {seg.text}
              </span>
            ))}
      </div>
    </div>
  );
}
