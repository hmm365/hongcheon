/**
 * 중형(medium) 맵형 캔버스 렌더러
 *
 * drawMediumMap1(ctx, canvas, { frameIndex, mapImage, streetImage, parkingLots })
 *   variantKey 'medium-1' (마지기로 남북측) 전용 4-frame 순환:
 *     0: 공영주차장 맵    (full-screen, P 마커 색상 반영)
 *     1: 공영주차장 목록  (3개 텍스트 리스트)
 *     2: 노상주차장 맵    (full-screen, 파란색 도로 표시)
 *     3: 노상주차장 잔여  ("노상주차장 / 잔여 XX 대")
 *
 * drawMediumMap2(ctx, canvas, { frameIndex, mapImage, streetImage, parkingLots, arrowImage })
 *   variantKey 'medium-2' (마지기로 북남측) 전용 4-frame 순환:
 *     0: 공영맵 + 신장대리 패널
 *     1: 공영맵 + 전통시장 패널
 *     2: 노상맵 + 노상 패널
 *     3: 홍천강변둔치 우회 안내 (텍스트 + 방향 화살표)
 */

import { STATUS_TEXT_COLORS, STATUS_LABELS } from '../svgUtils';

import { drawLargePath } from './largePath';

const STATUS_SHORT_LABELS = {
  available: '여유',
  crowded: '혼잡',
  full: '만차',
};

function drawBackground(ctx, W, H) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
}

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

function shortLotName(name) {
  return name.replace('주차장', '').trim();
}

/** Frame 0: 공영주차장 맵 (full-screen) */
function drawFrame0(ctx, W, H, mapImage) {
  drawBackground(ctx, W, H);
  drawFullscreenImage(ctx, W, H, mapImage);
}

/** Frame 1: 공영주차장 목록 (3개) */
export function drawFrame1(ctx, W, H, lots) {
  drawBackground(ctx, W, H);
  const n = lots.length;
  const nameFontSize = Math.round(H * 0.13);
  const statusFontSize = Math.round(H * 0.16);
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
}

/** Frame 2: 노상주차장 맵 (full-screen) */
function drawFrame2(ctx, W, H, streetImage) {
  drawBackground(ctx, W, H);
  drawFullscreenImage(ctx, W, H, streetImage);
}

/** Frame 3: 노상주차장 잔여 대수 */
export function drawFrame3(ctx, W, H, lot) {
  drawBackground(ctx, W, H);
  if (!lot) return;

  const titleSize = Math.round(H * 0.2);
  const labelSize = Math.round(H * 0.14);
  const numSize = Math.round(H * 0.32);
  const numColor = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
  const numStr = String(lot.available);

  ctx.textBaseline = 'middle';

  // 상단: "노상주차장"
  ctx.font = `900 ${titleSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText('노상주차장', W / 2, H * 0.3);

  // 하단: "잔여 XX 대" (좌·우 정렬 맞춤)
  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const labelW = ctx.measureText('잔여 ').width;
  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const unitW = ctx.measureText(' 대').width;
  ctx.font = `900 ${numSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const numW = ctx.measureText(numStr).width;

  let curX = W / 2 - (labelW + numW + unitW) / 2;
  const rowY = H * 0.72;

  ctx.textAlign = 'left';
  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('잔여 ', curX, rowY);
  curX += labelW;

  ctx.font = `900 ${numSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = numColor;
  ctx.fillText(numStr, curX, rowY);
  curX += numW;

  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(' 대', curX, rowY);
}

/**
 * 중형 맵형 메인 렌더러
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement} canvas
 * @param {object} opts
 * @param {number}            opts.frameIndex    0~3
 * @param {HTMLImageElement|null} opts.mapImage    frame 0 전용 (P 마커 색상 교체 완료)
 * @param {HTMLImageElement|null} opts.streetImage frame 2 전용 (노상 맵)
 * @param {Array}             opts.parkingLots   전체 주차장 배열
 */
export function drawMediumMap1(ctx, canvas, { frameIndex, mapImage, streetImage, parkingLots }) {
  const W = canvas.width;
  const H = canvas.height;

  switch (frameIndex) {
    case 0:
      drawFrame0(ctx, W, H, mapImage);
      break;
    case 1:
      drawFrame1(ctx, W, H, parkingLots.slice(0, 3));
      break;
    case 2:
      drawFrame2(ctx, W, H, streetImage);
      break;
    case 3:
      drawFrame3(ctx, W, H, parkingLots[4]);
      break;
    default:
      drawBackground(ctx, W, H);
  }
}

/* ══════════════════════════════════════════════════════════════
 *  medium-2 (마지기로 북남측)
 *  Frame 0: 공영맵 + 신장대리 패널
 *  Frame 1: 공영맵 + 전통시장 패널
 *  Frame 2: 노상맵  + 노상주차장 패널
 *  Frame 3: 홍천강변둔치 우회 안내
 * ══════════════════════════════════════════════════════════════ */

/** medium-2 frame 3 전용: 우회 주차장 안내 */
export function drawDetourFrame(ctx, W, H, lot, arrowImage) {
  drawBackground(ctx, W, H);
  if (!lot) return;

  const numColor = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
  const numStr = String(lot.available);

  const titleSize = Math.round(H * 0.19);
  const numSize = Math.round(H * 0.27);
  const labelSize = Math.round(H * 0.125);
  const distSize = Math.round(H * 0.125);

  ctx.textBaseline = 'middle';

  // 홍천강변주차장
  ctx.font = `900 ${titleSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText('홍천강변주차장', W / 2, H * 0.22);

  // [available]대 주차가능
  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const unitLabel = '대 주차가능';
  const unitW = ctx.measureText(unitLabel).width;
  ctx.font = `900 ${numSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const numW = ctx.measureText(numStr).width;

  let curX = W / 2 - (numW + unitW) / 2;
  const numRowY = H * 0.52;

  ctx.textAlign = 'left';
  ctx.fillStyle = numColor;
  ctx.fillText(numStr, curX, numRowY);
  curX += numW;

  ctx.font = `bold ${labelSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(unitLabel, curX, numRowY);

  // 349m 직진 후 + 화살표
  const distText = '349m 직진 후 ';
  const distY = H * 0.81;
  const arrowSize = Math.round(H * 0.19);

  ctx.font = `bold ${distSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const distTextW = ctx.measureText(distText).width;
  const totalW = distTextW + arrowSize;

  let dX = W / 2 - totalW / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(distText, dX, distY);
  dX += distTextW;

  if (arrowImage) {
    ctx.drawImage(arrowImage, dX, distY - arrowSize / 2, arrowSize, arrowSize);
  }
}

/**
 * 중형2 맵형 메인 렌더러
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement} canvas
 * @param {object} opts
 * @param {number}                opts.frameIndex   0~3
 * @param {HTMLImageElement|null} opts.mapImage     frame 0,1 전용 (공영맵 P색상 교체 완료)
 * @param {HTMLImageElement|null} opts.streetImage  frame 2 전용 (노상맵)
 * @param {Array}                 opts.parkingLots  전체 주차장 배열
 * @param {HTMLImageElement|null} opts.arrowImage   frame 3 전용 (방향 화살표)
 */
export function drawMediumMap2(ctx, canvas, { frameIndex, mapImage, streetImage, parkingLots, arrowImage }) {
  const W = canvas.width;
  const H = canvas.height;

  switch (frameIndex) {
    case 0:
      drawLargePath(ctx, canvas, { pathImage: mapImage, parkingLot: parkingLots[0] });
      break;
    case 1:
      drawLargePath(ctx, canvas, { pathImage: mapImage, parkingLot: parkingLots[1] });
      break;
    case 2:
      drawLargePath(ctx, canvas, { pathImage: streetImage, parkingLot: parkingLots[4] });
      break;
    case 3:
      drawDetourFrame(ctx, W, H, parkingLots[3], arrowImage);
      break;
    default:
      drawBackground(ctx, W, H);
  }
}
