/**
 * 소형(small) 가로형 캔버스 렌더러
 *
 * drawSmallLandscape(ctx, canvas, { design, parkingLot, arrowImage, distance })
 *   - design:      'design-1' (체커보드+컬러 화살표) | 'design-2' (단색 좌측 패널+흰 화살표)
 *   - parkingLot:  { name, available, status }
 *   - arrowImage:  svgToImage()로 생성된 HTMLImageElement (null이면 화살표 생략)
 *   - distance:    거리 문자열 (예: '150m')
 *
 * 상태가 'full' 이면 두 시안 모두 체커보드 배경 + 빨간 "전방만차 / 주차불가" 전용 화면을 표시합니다.
 */

import { STATUS_COLORS, STATUS_TEXT_COLORS } from '../svgUtils';

/** 상태 → 2글자 단축 레이블 */
const SHORT_LABELS = {
  available: '여유',
  crowded: '혼잡',
  full: '만차',
};

/* ─── 내부 유틸 ─────────────────────────────────────────────────────────────── */

/**
 * 체커보드 패턴 그리기
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x   시작 x (canvas px)
 * @param {number} y   시작 y
 * @param {number} w   너비
 * @param {number} h   높이
 * @param {number} cols  열 수
 * @param {number} rows  행 수
 */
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

/**
 * 이미지(화살표)를 종횡비 유지하며 중앙에 그리기
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLImageElement|null} img
 * @param {number} cx   중심 x
 * @param {number} cy   중심 y
 * @param {number} maxSize  최대 허용 크기 (px)
 */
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
 * 만차 전용 전체 화면 (두 시안 공통)
 * - 체커보드 4×2 배경
 * - 빨간 "전방만차 / 주차불가" (각 글자 한 칸씩)
 */
function drawFullScreen(ctx, W, H) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  const cw = W / 4;
  const ch = H / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#D7141C';

  const fs = Math.round(ch * 0.6);
  ctx.font = `900 ${fs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;

  ['전', '방', '만', '차'].forEach((char, i) => {
    ctx.fillText(char, (i + 0.5) * cw, ch * 0.5);
  });
  ['주', '차', '불', '가'].forEach((char, i) => {
    ctx.fillText(char, (i + 0.5) * cw, ch * 1.5);
  });
}

/* ─── 공개 렌더러 ────────────────────────────────────────────────────────────── */

/**
 * 시안1 – 체커보드 배경, 상태 색상 화살표
 *
 * 레이아웃 (168×84 기준 → canvas 좌표는 DPR 적용된 W×H):
 *   좌측 2칸(W/2): 화살표 (상반부 중앙) + 거리 텍스트 (하반부 중앙)
 *   우측 2칸: 상行 "주""차" / 하行 상태 2글자 (각 글자 1칸)
 */
export function drawSmallLandscapeD1(ctx, canvas, { parkingLot, arrowImage, distance }) {
  const W = canvas.width;
  const H = canvas.height;

  if (parkingLot?.status === 'full') {
    drawFullScreen(ctx, W, H);
    return;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  const halfW = W / 2; // 좌/우 분할
  const cellW = W / 4; // 우측 한 칸 너비
  const cellH = H / 2; // 한 행 높이
  const status = parkingLot?.status ?? 'available';
  const statusColor = STATUS_TEXT_COLORS[status] ?? '#FFFFFF';

  // 상하 여백 (캔버스 상단/하단 인셋)
  const edgePad = Math.round(H * 0.1);
  const topRowY = edgePad + (cellH - edgePad) * 0.5;
  const botRowY = H - edgePad - (cellH - edgePad) * 0.5;

  // ── 화살표 (상행 중앙, 상태 색) ──
  drawArrowCentered(ctx, arrowImage, halfW / 2, topRowY, Math.min(halfW, cellH) * 0.6);

  // ── 거리 텍스트 (하행 중앙) ──
  const distFs = Math.round(H * 0.19);
  ctx.font = `bold ${distFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(distance, halfW / 2, botRowY);

  // ── 우측 패널: "주" "차" (상태 색) ──
  // 우측 패널(halfW~W) 안에서 좌우 대칭 inset: 각 글자를 패널 1/4, 3/4 지점에 배치
  const rInset = halfW * 0.12; // 패널 양쪽 여백
  const rUsable = halfW - rInset * 2;
  const char0X = halfW + rInset + rUsable * 0.25;
  const char1X = halfW + rInset + rUsable * 0.75;
  const charFs = Math.round(cellH * 0.52);
  ctx.font = `900 ${charFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.fillText('주', char0X, topRowY);
  ctx.fillText('차', char1X, topRowY);

  // ── 우측 패널: 상태 2글자 (상태 색) ──
  const label = SHORT_LABELS[status] ?? '여유';
  ctx.fillStyle = statusColor;
  const labelXs = [char0X, char1X];
  for (let i = 0; i < Math.min(label.length, 2); i++) {
    ctx.fillText(label[i], labelXs[i], botRowY);
  }
}

/**
 * 시안2 – 좌측 단색(상태 색), 흰색 화살표, 우측 체커보드+텍스트
 *
 * 레이아웃 동일, 좌측 배경이 상태 색상 솔리드로 변경됨.
 */
export function drawSmallLandscapeD2(ctx, canvas, { parkingLot, arrowImage, distance }) {
  const W = canvas.width;
  const H = canvas.height;

  if (parkingLot?.status === 'full') {
    drawFullScreen(ctx, W, H);
    return;
  }

  const halfW = W / 2;
  const cellW = W / 4;
  const cellH = H / 2;
  const status = parkingLot?.status ?? 'available';
  const statusColor = STATUS_TEXT_COLORS[status] ?? '#FFFFFF';

  // 상하 여백 (캔버스 상단/하단 인셋)
  const edgePad = Math.round(H * 0.1);
  const topRowY = edgePad + (cellH - edgePad) * 0.5;
  const botRowY = H - edgePad - (cellH - edgePad) * 0.5;

  // ── 좌측 패널: 단색 상태 배경 ──
  ctx.fillStyle = STATUS_COLORS[status] ?? '#008F4C';
  ctx.fillRect(0, 0, halfW, H);

  // ── 흰색 화살표 (상행 중앙) ──
  drawArrowCentered(ctx, arrowImage, halfW / 2, topRowY, Math.min(halfW, cellH) * 0.6);

  // ── 거리 텍스트 (하행, 흰색) ──
  const distFs = Math.round(H * 0.19);
  ctx.font = `bold ${distFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(distance, halfW / 2, botRowY);

  // ── 우측 패널: 검정 배경 ──
  ctx.fillStyle = '#000000';
  ctx.fillRect(halfW, 0, halfW, H);

  // ── 우측 패널: "주" "차" (상태 색) ──
  const rInset2 = halfW * 0.12;
  const rUsable2 = halfW - rInset2 * 2;
  const char0X2 = halfW + rInset2 + rUsable2 * 0.25;
  const char1X2 = halfW + rInset2 + rUsable2 * 0.75;
  const charFs = Math.round(cellH * 0.52);
  ctx.font = `900 ${charFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.fillText('주', char0X2, topRowY);
  ctx.fillText('차', char1X2, topRowY);

  // ── 우측 패널: 상태 2글자 (상태 색) ──
  const label = SHORT_LABELS[status] ?? '여유';
  ctx.fillStyle = statusColor;
  const labelXs2 = [char0X2, char1X2];
  for (let i = 0; i < Math.min(label.length, 2); i++) {
    ctx.fillText(label[i], labelXs2[i], botRowY);
  }
}

/* ─── 가로형 일방통행 렌더러 ─────────────────────────────────────────────────── */

/**
 * 시안1 – 체커보드 배경, "일방통행 / 진입주의" (금색 텍스트)
 */
export function drawLandscapeIlbangD1(ctx, canvas) {
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  const cw = W / 4;
  const ch = H / 2;
  const fs = Math.round(ch * 0.56);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FDB813';
  ctx.font = `900 ${fs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;

  ['일', '방', '통', '행'].forEach((char, i) => {
    ctx.fillText(char, (i + 0.5) * cw, ch * 0.5);
  });
  ['진', '입', '주', '의'].forEach((char, i) => {
    ctx.fillText(char, (i + 0.5) * cw, ch * 1.5);
  });
}

/**
 * 시안2 – 좌측 파란배경 + 흰화살표, 우측 "일방 / 통행" (흰색)
 */
export function drawLandscapeIlbangD2(ctx, canvas, { arrowImage }) {
  const W = canvas.width;
  const H = canvas.height;

  const halfW = W / 2;
  const cellH = H / 2;

  const edgePad = Math.round(H * 0.1);
  const topRowY = edgePad + (cellH - edgePad) * 0.5;
  const botRowY = H - edgePad - (cellH - edgePad) * 0.5;

  // 좌측: 파란 배경
  ctx.fillStyle = '#1763C4';
  ctx.fillRect(0, 0, halfW, H);

  // 흰색 화살표 (전체 높이 중앙)
  if (arrowImage) {
    const maxSize = Math.min(halfW, H) * 0.65;
    const aspect = arrowImage.naturalWidth / arrowImage.naturalHeight;
    let aw, ah;
    if (aspect >= 1) {
      aw = maxSize;
      ah = maxSize / aspect;
    } else {
      ah = maxSize;
      aw = maxSize * aspect;
    }
    ctx.drawImage(arrowImage, halfW / 2 - aw / 2, H / 2 - ah / 2, aw, ah);
  }

  // 우측: 체커보드 배경
  drawCheckerboard(ctx, halfW, 0, halfW, H, 2, 2);

  // "일방" / "통행"
  const rInset = halfW * 0.12;
  const rUsable = halfW - rInset * 2;
  const char0X = halfW + rInset + rUsable * 0.25;
  const char1X = halfW + rInset + rUsable * 0.75;
  const charFs = Math.round(cellH * 0.52);
  ctx.font = `900 ${charFs}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('일', char0X, topRowY);
  ctx.fillText('방', char1X, topRowY);
  ctx.fillText('통', char0X, botRowY);
  ctx.fillText('행', char1X, botRowY);
}

/* ─── 맵형 렌더러 ────────────────────────────────────────────────────────────── */

/**
 * 맵형 시안1 – 체커보드 배경, 좌측에 "P"+잔여대수, 우측에 "주차"+상태
 * 만차 시 → drawFullScreen 동일
 */
export function drawSmallMapD1(ctx, canvas, { parkingLot }) {
  const W = canvas.width;
  const H = canvas.height;

  if (parkingLot?.status === 'full') {
    drawFullScreen(ctx, W, H);
    return;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  const halfW = W / 2;
  const cellW = W / 4;
  const cellH = H / 2;
  const status = parkingLot?.status ?? 'available';
  const statusColor = STATUS_TEXT_COLORS[status] ?? '#FFFFFF';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const pFs1 = Math.round(cellH * 0.65);
  ctx.font = `900 ${pFs1}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.fillText('P', halfW * 0.5, cellH * 0.5);

  const numFs1 = Math.round(cellH * 0.52);
  ctx.font = `900 ${numFs1}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(String(parkingLot?.available ?? 0), halfW * 0.5, cellH * 1.5);

  const charFs1 = Math.round(cellH * 0.6);
  ctx.font = `900 ${charFs1}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('주', halfW + cellW * 0.5, cellH * 0.5);
  ctx.fillText('차', halfW + cellW * 1.5, cellH * 0.5);

  const labelM1 = SHORT_LABELS[status] ?? '여유';
  ctx.fillStyle = statusColor;
  for (let i = 0; i < Math.min(labelM1.length, 2); i++) {
    ctx.fillText(labelM1[i], halfW + cellW * (i + 0.5), cellH * 1.5);
  }
}

/**
 * 맵형 시안2 – 좌측 단색(상태 색)+흰 "P"+잔여대수, 우측 체커보드+텍스트
 * 만차 시 → drawFullScreen 동일
 */
export function drawSmallMapD2(ctx, canvas, { parkingLot }) {
  const W = canvas.width;
  const H = canvas.height;

  if (parkingLot?.status === 'full') {
    drawFullScreen(ctx, W, H);
    return;
  }

  const halfW = W / 2;
  const cellW = W / 4;
  const cellH = H / 2;
  const status = parkingLot?.status ?? 'available';
  const statusColor = STATUS_TEXT_COLORS[status] ?? '#FFFFFF';

  ctx.fillStyle = STATUS_COLORS[status] ?? '#008F4C';
  ctx.fillRect(0, 0, halfW, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const pFs2 = Math.round(cellH * 0.65);
  ctx.font = `900 ${pFs2}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('P', halfW * 0.5, cellH * 0.5);

  const numFs2 = Math.round(cellH * 0.52);
  ctx.font = `900 ${numFs2}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillText(String(parkingLot?.available ?? 0), halfW * 0.5, cellH * 1.5);

  ctx.fillStyle = '#000000';
  ctx.fillRect(halfW, 0, halfW, H);

  const charFs2 = Math.round(cellH * 0.6);
  ctx.font = `900 ${charFs2}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('주', halfW + cellW * 0.5, cellH * 0.5);
  ctx.fillText('차', halfW + cellW * 1.5, cellH * 0.5);

  const labelM2 = SHORT_LABELS[status] ?? '여유';
  ctx.fillStyle = statusColor;
  for (let i = 0; i < Math.min(labelM2.length, 2); i++) {
    ctx.fillText(labelM2[i], halfW + cellW * (i + 0.5), cellH * 1.5);
  }
}
