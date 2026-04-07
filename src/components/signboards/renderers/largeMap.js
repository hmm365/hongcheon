/**
 * 대형(large) 맵형 캔버스 렌더러
 *
 * drawLargeMap(ctx, canvas, { mapImage, parkingLot, variant })
 *   - mapImage: buildLargeMapImage() 로 생성된 HTMLImageElement
 *   - parkingLot: { name, available, status }
 *   - variant: 'large-1' | 'large-2'
 *
 * drawLargeMapV2(ctx, canvas, { frameIndex, mapImage, streetImage, parkingLots, variantKey })
 *   - 시안2: 5-frame 순환
 *     0: 전체화면 맵    1: 공영주차장 목록
 *     2: 전체화면 노상맵  3: 노상주차장 상세
 *     4: 우회주차장 안내
 */

import { STATUS_LABELS, STATUS_TEXT_COLORS } from '../svgUtils';

/** 단색 검정 배경 */
function drawBackground(ctx, w, h) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
}

/**
 * 텍스트를 canvas 폰트 단위에서 실제 렌더링용 px로 반환
 * (canvas의 px = CSS px × devicePixelRatio)
 */

/**
 * 우측 정보 패널 그리기
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} opts
 * @param {number} opts.x       우측 영역 시작 x
 * @param {number} opts.y       영역 시작 y
 * @param {number} opts.w       영역 너비
 * @param {number} opts.h       영역 높이
 * @param {object} opts.lot     주차장 데이터
 * @param {number} opts.scale   canvas scale (devicePixelRatio 고려한 배율)
 */
function drawInfoPanel(ctx, { x, y, w, h, lot }) {
  const cx = x + w / 2; // 패널 중앙 x

  // canvas 좌표계는 이미 dpr 스케일 적용됨 → 폰트에 추가 scale 불필요
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  // ── 주차장명 (두 줄: 도로명 / "공영주차장") ──────────────────────────────
  const nameParts = splitLotName(lot.name);
  const nameFontSize = Math.round(h * 0.1);
  ctx.font = `bold ${nameFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';

  const lineH = nameFontSize * 1.4;
  let nameStartY = y + h * 0.1;

  for (const part of nameParts) {
    ctx.fillText(part, cx, nameStartY + lineH / 2);
    nameStartY += lineH;
  }

  // ── 상태 텍스트 (주차가능 / 주차혼잡 / 주차불가) ─────────────────────────
  const statusFontSize = Math.round(h * 0.17);
  ctx.font = `900 ${statusFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';

  const statusY = y + h * 0.52;
  ctx.fillText(STATUS_LABELS[lot.status] ?? '', cx, statusY);

  // ── 잔여 대수 ─────────────────────────────────────────────────────────────
  const labelUnitSize = Math.round(h * 0.09); // "잔여" / "대" 폰트 크기
  const numFontSize = Math.round(h * 0.16); // 숫자만 크게
  const numStr = String(lot.available);
  const numColor = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
  const remainY = y + h * 0.83; // 세로 기준선

  // 각 파트 너비 측정
  ctx.font = `bold ${labelUnitSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const labelW = ctx.measureText('잔여 ').width;
  const unitW = ctx.measureText(' 대').width;
  ctx.font = `900 ${numFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const numW = ctx.measureText(numStr).width;

  let curX = cx - (labelW + numW + unitW) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // "잔여 "
  ctx.font = `bold ${labelUnitSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('잔여 ', curX, remainY);
  curX += labelW;

  // 숫자 (크게, 수직 중앙 동일)
  ctx.font = `900 ${numFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = numColor;
  ctx.fillText(numStr, curX, remainY);
  curX += numW;

  // " 대"
  ctx.font = `bold ${labelUnitSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(' 대', curX, remainY);

  ctx.textAlign = 'center';
}

/** 주차장 이름을 줄 나누기 */
function splitLotName(name) {
  // "공영주차장"이 포함되면 분리
  const parkIdx = name.indexOf('공영주차장');
  if (parkIdx > 0) {
    return [name.slice(0, parkIdx).trim(), '공영주차장'];
  }
  // 너무 길면 8자 기준 분리
  if (name.length > 8) {
    return [name.slice(0, Math.ceil(name.length / 2)), name.slice(Math.ceil(name.length / 2))];
  }
  return [name];
}

/**
 * 대형 맵형 캔버스 전체 렌더링
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement} canvas
 * @param {object} opts
 * @param {HTMLImageElement} opts.mapImage   P 색상 교체된 SVG 이미지
 * @param {object} opts.parkingLot           메인으로 표시할 주차장 데이터
 * @param {string} opts.variantKey           'large-1' | 'large-2'
 * @param {number} opts.scale                devicePixelRatio
 */
export function drawLargeMap(ctx, canvas, { mapImage, parkingLot, variantKey, scale }) {
  const W = canvas.width; // 실제 픽셀 (= CSS px × scale)
  const H = canvas.height;

  // 1. 배경
  drawBackground(ctx, W, H);

  // 외곽 패딩
  const pad = Math.round(W * 0.03);

  // 2. 맵 이미지 (좌측 58%, 패딩 적용)
  const mapAreaW = Math.round(W * 0.58);

  if (mapImage) {
    const availW = mapAreaW - pad * 2;
    const availH = H - pad * 2;
    const imgAspect = mapImage.naturalWidth / mapImage.naturalHeight;
    const areaAspect = availW / availH;

    let drawW, drawH;
    if (imgAspect > areaAspect) {
      drawW = availW;
      drawH = drawW / imgAspect;
    } else {
      drawH = availH;
      drawW = drawH * imgAspect;
    }

    const drawX = pad + (availW - drawW) / 2;
    const drawY = pad + (availH - drawH) / 2;

    ctx.drawImage(mapImage, drawX, drawY, drawW, drawH);
  }

  // 3. 우측 정보 패널 (패딩 적용, 구분선 없음)
  const panelX = mapAreaW + pad;
  drawInfoPanel(ctx, {
    x: panelX,
    y: pad,
    w: W - panelX - pad,
    h: H - pad * 2,
    lot: parkingLot,
  });
}

/* ══════════════════════════════════════════════════════════════
 *  시안2 - 5-frame 전체화면 순환
 * ══════════════════════════════════════════════════════════════ */

/** 상태 → 짧은 한국어 레이블 (시안2 목록 화면 전용) */
const STATUS_SHORT_LABELS = {
  available: '여유',
  crowded: '혼잡',
  full: '만차',
};

/** 주차장 이름에서 "주차장" 제거 (목록 표시용) */
function shortLotName(name) {
  return name.replace('주차장', '').trim();
}

/** 우회 주차장 이름 정규화 ("노외" / "노상" 제거) */
function detourLotDisplayName(name) {
  return name.replace(' 노외', '').replace(' 노상', '');
}

/** variantKey별 우회 방향 안내 텍스트 */
const DETOUR_DIRECTIONS = {
  'large-1': '142미터 직진 후 우회전',
  'large-2': '142미터 직진 후 우회전',
};

/** SVG 이미지를 전체 화면에 패딩 포함하여 그리는 헬퍼 */
function drawFullscreenImage(ctx, W, H, img) {
  if (!img) return;
  const pad = Math.round(W * 0.03);
  const availW = W - pad * 2;
  const availH = H - pad * 2;
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const areaAspect = availW / availH;
  let drawW, drawH;
  if (imgAspect > areaAspect) {
    drawW = availW;
    drawH = drawW / imgAspect;
  } else {
    drawH = availH;
    drawW = drawH * imgAspect;
  }
  ctx.drawImage(img, pad + (availW - drawW) / 2, pad + (availH - drawH) / 2, drawW, drawH);
}

/** Frame 0: 전체화면 맵 이미지 (P 마커 색상 반영) */
function drawV2Frame0(ctx, W, H, mapImage) {
  drawBackground(ctx, W, H);
  drawFullscreenImage(ctx, W, H, mapImage);
}

/** Frame 1: 공영주차장 목록 텍스트 (3개) */
export function drawV2Frame1(ctx, W, H, lots) {
  drawBackground(ctx, W, H);
  const n = lots.length;
  const nameFontSize = Math.round(H * 0.135);
  const statusFontSize = Math.round(H * 0.165);
  ctx.textBaseline = 'middle';

  for (let i = 0; i < n; i++) {
    const lot = lots[i];
    const y = H * ((i + 1) / (n + 1));

    ctx.font = `bold ${nameFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText(shortLotName(lot.name), W * 0.08, y);

    ctx.font = `900 ${statusFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
    ctx.fillStyle = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.fillText(STATUS_SHORT_LABELS[lot.status] ?? '', W * 0.92, y);
  }
  ctx.textAlign = 'center';
}

/** Frame 2: 전체화면 노상주차장 맵 이미지 */
function drawV2Frame2(ctx, W, H, streetImage) {
  drawBackground(ctx, W, H);
  drawFullscreenImage(ctx, W, H, streetImage);
}

/** Frame 3: 노상주차장 상세 – 가운데 정렬, 상태·잔여 한 줄 인라인 */
export function drawV2Frame3(ctx, W, H, lot) {
  if (!lot) return;
  drawBackground(ctx, W, H);
  ctx.textBaseline = 'middle';

  // ── 주차장명 ──
  const nameFontSize = Math.round(H * 0.19);
  ctx.font = `bold ${nameFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(lot.name, W / 2, H * 0.35);

  // ── 상태 + 잔여 N 대 (한 줄 인라인, 전체 블록 가운데 정렬) ──
  const statusSize = Math.round(H * 0.175);
  const labelSize = Math.round(H * 0.11);
  const numSize = Math.round(H * 0.21);
  const numStr = String(lot.available);
  const statusColor = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
  const remY = H * 0.72;

  // 각 파트 너비 측정
  ctx.font = `900 ${statusSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const statusW = ctx.measureText((STATUS_LABELS[lot.status] ?? '') + ' ').width;
  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const labelW = ctx.measureText('잔여 ').width;
  const unitW = ctx.measureText(' 대').width;
  ctx.font = `900 ${numSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const numW = ctx.measureText(numStr).width;

  let curX = W / 2 - (statusW + labelW + numW + unitW) / 2;

  // "주차가능 "
  ctx.font = `900 ${statusSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.textAlign = 'left';
  ctx.fillText((STATUS_LABELS[lot.status] ?? '') + ' ', curX, remY);
  curX += statusW;

  // "잔여 "
  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('잔여 ', curX, remY);
  curX += labelW;

  // 숫자
  ctx.font = `900 ${numSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = statusColor;
  ctx.fillText(numStr, curX, remY);
  curX += numW;

  // " 대"
  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(' 대', curX, remY);

  ctx.textAlign = 'center';
}

/** Frame 4: 우회주차장 안내 */
export function drawV2Frame4(ctx, W, H, lot, variantKey) {
  if (!lot) return;
  drawBackground(ctx, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // ── 헤더 "우회주차장 안내" ──
  const headerSize = Math.round(H * 0.08);
  ctx.font = `bold ${headerSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('우회주차장 안내', W / 2, H * 0.12);

  // ── 주차장명 (크게) ──
  const nameSize = Math.round(H * 0.19);
  ctx.font = `bold ${nameSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(detourLotDisplayName(lot.name), W / 2, H * 0.4);

  // ── 방향 안내 (이름 바로 아래) ──
  const dirSize = Math.round(H * 0.08);
  const direction = DETOUR_DIRECTIONS[variantKey] ?? '직진 후 우회전';
  ctx.font = `${dirSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#AAAAAA';
  ctx.fillText(`(${direction})`, W / 2, H * 0.57);

  // ── 현재 N 대 주차 가능 ──
  const labelSize = Math.round(H * 0.085);
  const numSize = Math.round(H * 0.22);
  const numStr = String(lot.available);
  const numColor = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
  const remY = H * 0.8;

  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const prefW = ctx.measureText('현재 ').width;
  const sufW = ctx.measureText('대 주차 가능').width;
  ctx.font = `900 ${numSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const numW = ctx.measureText(numStr).width;

  let curX = W / 2 - (prefW + numW + sufW) / 2;
  ctx.textAlign = 'left';

  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('잔여 ', curX, remY);
  curX += prefW;

  ctx.font = `900 ${numSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = numColor;
  ctx.fillText(numStr, curX, remY);
  curX += numW;

  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('대 주차 가능', curX, remY);

  ctx.textAlign = 'center';
}

/**
 * 대형 맵형 시안2 캔버스 전체 렌더링
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement} canvas
 * @param {object} opts
 * @param {number}            opts.frameIndex   0~4
 * @param {HTMLImageElement}  opts.mapImage     일반 맵 SVG 이미지 (frame 0)
 * @param {HTMLImageElement}  opts.streetImage  노상주차장 SVG 이미지 (frame 2)
 * @param {object[]}          opts.parkingLots  전체 주차장 배열 (5개)
 * @param {string}            opts.variantKey   'large-1' | 'large-2'
 */
export function drawLargeMapV2(ctx, canvas, { frameIndex, mapImage, streetImage, parkingLots, variantKey }) {
  const W = canvas.width;
  const H = canvas.height;

  switch (frameIndex) {
    case 0:
      drawV2Frame0(ctx, W, H, mapImage);
      break;
    case 1:
      drawV2Frame1(ctx, W, H, parkingLots.slice(0, 3));
      break;
    case 2:
      drawV2Frame2(ctx, W, H, streetImage);
      break;
    case 3:
      drawV2Frame3(ctx, W, H, parkingLots[4]);
      break;
    case 4:
      drawV2Frame4(ctx, W, H, parkingLots[3], variantKey);
      break;
    default:
      drawBackground(ctx, W, H);
  }
}
