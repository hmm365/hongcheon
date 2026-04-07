/**
 * 소형(small) 세로형 캔버스 렌더러
 *
 * drawSmallPortraitD1(ctx, canvas, { parkingLot, arrowImage, distance })
 *   - 검정 배경 + 상태 색 화살표 / "주차" / 상태 텍스트
 *
 * drawSmallPortraitD2(ctx, canvas, { parkingLot, arrowImage, distance, name })
 *   - 검정 배경 + 상태 색 화살표 / 거리 / 도로명 / 상태 텍스트
 *
 * 만차 시 두 시안 모두 "전방만차 / 주차불가" 전용 화면 표시.
 */

import { STATUS_TEXT_COLORS } from '../svgUtils';

const SHORT_LABELS = {
  available: '여유',
  crowded: '혼잡',
  full: '만차',
};

/* ─── 내부 유틸 ─────────────────────────────────────────────────────────────── */

function drawCheckerboard(ctx, x, y, w, h, cols, rows) {
  const cellW = w / cols;
  const cellH = h / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#1A1A1A' : '#000000';
      ctx.fillRect(Math.round(x + col * cellW), Math.round(y + row * cellH), Math.ceil(cellW), Math.ceil(cellH));
    }
  }
}

function drawArrowCentered(ctx, img, cx, cy, maxSize) {
  if (!img) return;
  const aspect = img.naturalWidth / img.naturalHeight;
  let aw, ah;
  if (aspect >= 1) {
    aw = maxSize;
    ah = maxSize / aspect;
  } else {
    ah = maxSize;
    aw = maxSize * aspect;
  }
  ctx.drawImage(img, cx - aw / 2, cy - ah / 2, aw, ah);
}

/**
 * 만차 전용 전체 화면 (2열 4행)
 * 전 방 / 만 차 / 주 차 / 불 가
 */
function drawFullScreenPortrait(ctx, W, H) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  const cellW = W / 2;
  const cellH = H / 4;
  const fs = Math.round(cellH * 0.58);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#D7141C';
  ctx.font = `900 ${fs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;

  [
    ['전', '방'],
    ['만', '차'],
    ['주', '차'],
    ['불', '가'],
  ].forEach(([c0, c1], row) => {
    const cy = (row + 0.5) * cellH;
    ctx.fillText(c0, cellW * 0.5, cy);
    ctx.fillText(c1, cellW * 1.5, cy);
  });
}

/* ─── 공개 렌더러 ────────────────────────────────────────────────────────────── */

/**
 * 시안1 – 검정 배경, 상태 색 화살표
 *
 * 레이아웃 (84×168 기준):
 *   행1: 화살표 (전체 폭 중앙)
 *   행2: 거리 텍스트
 *   행3: "주" (좌) + "차" (우)
 *   행4: 상태 2글자 (좌/우 각 1글자)
 */
export function drawSmallPortraitD1(ctx, canvas, { parkingLot, arrowImage, distance }) {
  const W = canvas.width;
  const H = canvas.height;

  if (parkingLot?.status === 'full') {
    drawFullScreenPortrait(ctx, W, H);
    return;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  const cellW = W / 2;
  const cellH = H / 4;
  const status = parkingLot?.status ?? 'available';
  const statusColor = STATUS_TEXT_COLORS[status] ?? '#FFFFFF';

  const row1CY = cellH * 0.5;
  const row2CY = cellH * 1.5;
  const row3CY = cellH * 2.5;
  const row4CY = cellH * 3.5;

  // 화살표 (행1, 전체 폭 중앙)
  drawArrowCentered(ctx, arrowImage, W / 2, row1CY, Math.min(W, cellH) * 0.72);

  // 거리 텍스트 (행2)
  const distFs = Math.round(cellH * 0.42);
  ctx.font = `bold ${distFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(distance, W / 2, row2CY);

  // "주" "차" (행3, 상태 색)
  const charFs = Math.round(cellH * 0.52);
  ctx.font = `900 ${charFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.fillText('주', cellW * 0.5, row3CY);
  ctx.fillText('차', cellW * 1.5, row3CY);

  // 상태 2글자 (행4)
  const label = SHORT_LABELS[status] ?? '여유';
  ctx.fillStyle = statusColor;
  ctx.fillText(label[0] ?? '', cellW * 0.5, row4CY);
  ctx.fillText(label[1] ?? '', cellW * 1.5, row4CY);
}

/**
 * 시안2 – 검정 배경, 도로명 표시
 *
 * 레이아웃 (84×168 기준):
 *   행1: 화살표 (전체 폭 중앙)
 *   행2: 거리 텍스트
 *   행3: 도로명 (2자 이하 → 좌/우 분리, 3자 이상 → 전체 폭 중앙 축소)
 *   행4: 상태 2글자 (좌/우 각 1글자)
 */
export function drawSmallPortraitD2(ctx, canvas, { parkingLot, arrowImage, distance, name }) {
  const W = canvas.width;
  const H = canvas.height;

  if (parkingLot?.status === 'full') {
    drawFullScreenPortrait(ctx, W, H);
    return;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  const cellW = W / 2;
  const cellH = H / 4;
  const status = parkingLot?.status ?? 'available';
  const statusColor = STATUS_TEXT_COLORS[status] ?? '#FFFFFF';

  const row1CY = cellH * 0.5;
  const row2CY = cellH * 1.5;
  const row3CY = cellH * 2.5;
  const row4CY = cellH * 3.5;

  // 화살표 (행1)
  drawArrowCentered(ctx, arrowImage, W / 2, row1CY, Math.min(W, cellH) * 0.72);

  // 거리 텍스트 (행2)
  const distFs = Math.round(cellH * 0.42);
  ctx.font = `bold ${distFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(distance, W / 2, row2CY);

  // 도로명 (행3)
  const charFs = Math.round(cellH * 0.52);
  ctx.fillStyle = statusColor;
  if (name) {
    if (name.length <= 2) {
      // 2자 이하: 좌/우 셀 각 1글자
      ctx.font = `900 ${charFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
      ctx.fillText(name[0] ?? '', cellW * 0.5, row3CY);
      ctx.fillText(name[1] ?? '', cellW * 1.5, row3CY);
    } else {
      // 3자 이상: 전체 폭 중앙, 축소 폰트
      const nameFsSm = Math.round(cellH * 0.34);
      ctx.font = `900 ${nameFsSm}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
      ctx.fillText(name, W / 2, row3CY);
    }
  }

  // 상태 2글자 (행4)
  const label = SHORT_LABELS[status] ?? '여유';
  ctx.font = `900 ${charFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.fillText(label[0] ?? '', cellW * 0.5, row4CY);
  ctx.fillText(label[1] ?? '', cellW * 1.5, row4CY);
}

/**
 * 일방통행 고정 간판 렌더러
 *
 * 레이아웃 (84×168 기준):
 *   상반부: 파란색 배경 + 흰색 위쪽 화살표
 *   하반부: 체커보드 2열 2행 + "일 방 / 통 행" (흰색)
 */
export function drawIlbangTonghaeng(ctx, canvas, { arrowImage }) {
  const W = canvas.width;
  const H = canvas.height;
  const halfH = H / 2;

  // 상반부: 파란 배경
  ctx.fillStyle = '#1763C4';
  ctx.fillRect(0, 0, W, halfH);

  // 흰색 화살표
  drawArrowCentered(ctx, arrowImage, W / 2, halfH * 0.5, Math.min(W, halfH) * 0.72);

  // 하반부: 검정 배경
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, halfH, W, halfH);

  const cellW = W / 2;
  const cellH = halfH / 2;
  const fs = Math.round(cellH * 0.56);

  ctx.font = `900 ${fs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 일 방
  ctx.fillText('일', cellW * 0.5, halfH + cellH * 0.5);
  ctx.fillText('방', cellW * 1.5, halfH + cellH * 0.5);
  // 통 행
  ctx.fillText('통', cellW * 0.5, halfH + cellH * 1.5);
  ctx.fillText('행', cellW * 1.5, halfH + cellH * 1.5);
}
