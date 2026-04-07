/**
 * 전광판 동적 데이터 훅
 *
 * 실제 환경에서는 WebSocket / polling API 로 교체하면 됩니다.
 * 각 주차장은 다음 구조를 갖습니다:
 *   { id, name, capacity, available, status }
 *   status: 'available' | 'crowded' | 'full'
 *
 * parkingLots 배열 순서 = SVG 맵에서 P 마커 순서와 일치해야 합니다.
 *   large-1, large-2: [녹색, 노란색, 빨간색] 순
 */

import { useEffect, useState } from 'react';

/* ───────────────────────────── 더미 초기 데이터 ───────────────────────────── */

// demoRange: 데모에서 드리프트할 available 범위 [min, max]
// 각 범위는 status 경계를 가로지르도록 설정 → P 마커 색상이 데모 중 실제로 변함
//   lot-0: 가능(>30) ↔ 혼잡(1~30) 경계 횡단
//   lot-1: 혼잡(1~18) ↔ 만차(0) 경계 횡단
//   lot-2: 만차(0) ↔ 혼잡(1~15) 경계 횡단
// 실제 API 연동 시 demoRange 는 무시됩니다.
const DEMO_LOTS = [
  { id: 'lot-1', name: '신장대리 공영주차장', capacity: 100, available: 40, demoRange: [15, 70] }, // 가능↔혼잡
  { id: 'lot-2', name: '전통시장 공영주차장', capacity: 60, available: 10, demoRange: [0, 25] }, // 혼잡↔만차
  { id: 'lot-3', name: '희망리 제2 공영주차장', capacity: 50, available: 5, demoRange: [0, 6] }, // 만차↔혼잡
  { id: 'lot-4', name: '홍천강변둔치 노외주차장', capacity: 120, available: 95, demoRange: [20, 69] }, // 가능↔혼잡
  { id: 'lot-5', name: '신장대리 노상주차장', capacity: 30, available: 25, demoRange: [5, 30] }, // 노상주차장
];

/** available / capacity 비율로 status 자동 계산 */
function computeStatus(available, capacity) {
  if (capacity <= 0) return 'full';
  const ratio = available / capacity;
  if (available === 0) return 'full';
  if (ratio <= 0.3) return 'crowded';
  return 'available';
}

function enrichLots(lots) {
  return lots.map((lot) => ({
    ...lot,
    status: computeStatus(lot.available, lot.capacity),
  }));
}

/* ─────────────────────────────── 훅 ──────────────────────────────────────── */

/**
 * @param {object} [options]
 * @param {number} [options.refreshMs=5000]  폴링 간격 (ms). 0이면 폴링 비활성화.
 * @param {Object<string, string>} [options.statusOverrides]  lotId → status 수동 오버라이드
 * @returns {{ parkingLots: Array, isLoading: boolean }}
 */
export function useSignboardData({ refreshMs = 5000, statusOverrides } = {}) {
  const [parkingLots, setParkingLots] = useState(() => enrichLots(DEMO_LOTS));
  const [isLoading, setIsLoading] = useState(false);

  const hasOverrides = statusOverrides && Object.keys(statusOverrides).length > 0;

  useEffect(() => {
    if (refreshMs <= 0 || hasOverrides) return undefined;

    // TODO: 실제 API 연동 시 여기를 교체

    // 데모: 각 lot 의 demoRange 범위 내에서 소폭 드리프트
    const timer = setInterval(() => {
      setParkingLots((prev) =>
        enrichLots(
          prev.map((lot) => {
            const [min, max] = lot.demoRange ?? [0, lot.capacity];
            if (min === max) return lot; // 고정값 (만차 등)
            return {
              ...lot,
              available: Math.max(min, Math.min(max, lot.available + Math.round((Math.random() - 0.5) * 12))),
            };
          }),
        ),
      );
    }, refreshMs);

    return () => clearInterval(timer);
  }, [refreshMs, hasOverrides]);

  // statusOverrides 적용: 수동 오버라이드가 있으면 해당 lot의 status를 덮어씀
  const finalLots = statusOverrides
    ? parkingLots.map((lot) => {
        const override = statusOverrides[lot.id];
        return override ? { ...lot, status: override } : lot;
      })
    : parkingLots;

  return { parkingLots: finalLots, isLoading };
}

/** 데모 주차장 목록 (외부에서 참조용) */
export const PARKING_LOTS = DEMO_LOTS;
