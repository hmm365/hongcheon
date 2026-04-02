/**
 * 대형(large) 경로형 캔버스 렌더러
 *
 * drawLargePath(ctx, canvas, { pathImage, parkingLot })
 *   - pathImage: svgToImage()로 생성된 HTMLImageElement
 *   - parkingLot: { name, available, status }
 */

import { STATUS_LABELS, STATUS_TEXT_COLORS } from '../svgUtils';

function drawBackground(ctx, w, h) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
}

function splitLotName(name) {
  const parkIdx = name.indexOf('공영주차장');
  if (parkIdx > 0) {
    return [name.slice(0, parkIdx).trim(), '공영주차장'];
  }
  if (name.length > 8) {
    return [name.slice(0, Math.ceil(name.length / 2)), name.slice(Math.ceil(name.length / 2))];
  }
  return [name];
}

function drawInfoPanel(ctx, { x, y, w, h, lot }) {
  const cx = x + w / 2;

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  // ── 주차장명 ──────────────────────────────────────────────────────────────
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

  // ── 상태 텍스트 ───────────────────────────────────────────────────────────
  const statusFontSize = Math.round(h * 0.17);
  ctx.font = `900 ${statusFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
  ctx.fillText(STATUS_LABELS[lot.status] ?? '', cx, y + h * 0.52);

  // ── 잔여 대수 ─────────────────────────────────────────────────────────────
  const labelUnitSize = Math.round(h * 0.09);
  const numFontSize = Math.round(h * 0.16);
  const numStr = String(lot.available);
  const numColor = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
  const remainY = y + h * 0.83;

  ctx.font = `bold ${labelUnitSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const labelW = ctx.measureText('잔여 ').width;
  const unitW = ctx.measureText(' 대').width;
  ctx.font = `900 ${numFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const numW = ctx.measureText(numStr).width;

  let curX = cx - (labelW + numW + unitW) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  ctx.font = `bold ${labelUnitSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('잔여 ', curX, remainY);
  curX += labelW;

  ctx.font = `900 ${numFontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = numColor;
  ctx.fillText(numStr, curX, remainY);
  curX += numW;

  ctx.font = `bold ${labelUnitSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(' 대', curX, remainY);

  ctx.textAlign = 'center';
}

/**
 * 대형 경로형 캔버스 전체 렌더링
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement} canvas
 * @param {object} opts
 * @param {HTMLImageElement} opts.pathImage   P 색상 교체된 SVG 이미지
 * @param {object} opts.parkingLot            패널에 표시할 주차장 데이터
 */
export function drawLargePath(ctx, canvas, { pathImage, parkingLot }) {
  const W = canvas.width;
  const H = canvas.height;

  // 1. 배경
  drawBackground(ctx, W, H);

  const pad = Math.round(W * 0.03);

  // 2. 경로 SVG (좌측 58%, 패딩 적용)
  const pathAreaW = Math.round(W * 0.58);

  if (pathImage) {
    const availW = pathAreaW - pad * 2;
    const availH = H - pad * 2;
    const imgAspect = pathImage.naturalWidth / pathImage.naturalHeight;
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

    ctx.drawImage(pathImage, drawX, drawY, drawW, drawH);
  }

  // 3. 우측 정보 패널
  const panelX = pathAreaW + pad;
  drawInfoPanel(ctx, {
    x: panelX,
    y: pad,
    w: W - panelX - pad,
    h: H - pad * 2,
    lot: parkingLot,
  });
}
