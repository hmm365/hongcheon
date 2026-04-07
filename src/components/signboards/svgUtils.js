/**
 * SVG 소스에서 P 마커 색상을 동적으로 교체하여 Image 객체를 반환합니다.
 *
 * @param {string} svgText  원본 SVG 문자열
 * @param {string[]} newColors  교체할 색상 배열 (맵 내 P 마커 순서대로)
 *   예: ['#008F4C', '#FDB813', '#D7141C']
 * @returns {Promise<HTMLImageElement>}
 */

/** large-map 에서 P 마커 rect 배경색으로 사용되는 원본 색상 (순서: 녹색, 노란, 빨간) */
const LARGE_MAP_MARKER_COLORS = ['#008F4C', '#FDB813', '#D7141C'];

/** 상태 → 색상 매핑 */
export const STATUS_COLORS = {
  available: '#008F4C', // 녹색 – 주차가능
  crowded: '#FDB813', // 노란 – 주차혼잡
  full: '#D7141C', // 빨간 – 주차불가
};

/** 상태 → 한국어 레이블 */
export const STATUS_LABELS = {
  available: '주차가능',
  crowded: '주차혼잡',
  full: '주차불가',
};

/** 상태 → 텍스트 색상 */
export const STATUS_TEXT_COLORS = {
  available: '#00C853',
  crowded: '#FDB813',
  full: '#D7141C',
};

/**
 * SVG 문자열에서 특정 색상 -> 교체 색상으로 치환한 뒤 Image를 반환
 *
 * @param {string} svgText
 * @param {Array<{ from: string, to: string }>} replacements
 * @returns {Promise<HTMLImageElement>}
 */
export function svgToImage(svgText, replacements = []) {
  let modified = svgText;

  if (replacements.length > 0) {
    // 모든 from 패턴을 하나의 정규식으로 동시에 매칭·교체
    // 순차 교체 시 이전 결과가 다음 from과 충돌하는 cascading 버그를 방지합니다.
    const fromToMap = new Map(replacements.map(({ from, to }) => [from.toLowerCase(), to]));
    const combined = new RegExp(
      `(fill|stroke)="(${replacements.map(({ from }) => escapeRegex(from)).join('|')})"`,
      'gi',
    );
    modified = svgText.replace(combined, (_, attr, color) => {
      const next = fromToMap.get(color.toLowerCase());
      return next ? `${attr}="${next}"` : `${attr}="${color}"`;
    });
  }

  const blob = new Blob([modified], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * 주어진 개수의 주차장 상태 배열에서 대표 상태를 결정합니다.
 * 가장 나쁜 상태를 반환합니다.
 *
 * @param {'available'|'crowded'|'full'} status
 */
export function getOverallStatus(parkingLots) {
  if (parkingLots.some((l) => l.status === 'full')) return 'full';
  if (parkingLots.some((l) => l.status === 'crowded')) return 'crowded';
  return 'available';
}

/**
 * large SVG 맵의 P 마커를 각 주차장 상태 색상으로 교체하여 Image 반환
 *
 * @param {string} svgText  원본 SVG 텍스트
 * @param {Array<{status: string}>} parkingLots  주차장 배열 (순서 = SVG 마커 순서)
 * @returns {Promise<HTMLImageElement>}
 */
export async function buildLargeMapImage(svgText, parkingLots) {
  const replacements = LARGE_MAP_MARKER_COLORS.map((origColor, i) => ({
    from: origColor,
    to: STATUS_COLORS[parkingLots[i]?.status ?? 'available'],
  }));

  return svgToImage(svgText, replacements);
}
