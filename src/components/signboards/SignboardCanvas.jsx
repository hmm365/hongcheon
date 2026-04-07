/**
 * SignboardCanvas
 *
 * 전광판 Canvas 렌더링 컴포넌트.
 * sizeGroup + modeKey 조합에 따라 적절한 렌더러를 호출합니다.
 *
 * 현재 구현된 렌더러:
 *   large  + map   → drawLargeMap  (larage_map_one / larage_map_two)
 *   large  + route → drawLargePath
 *     large-1 시안1: larage_path_one_1_{1~4}.svg  ← 4장 순환
 *     large-1 시안2: larage_path_one_side_1.svg   ← 단일 화면
 *     large-2 시안1: larage_path_two_1_{1~4}.svg  ← 4장 순환
 *     large-2 시안2: larage_path_two_side_1.svg   ← 단일 화면
 *   small  + text  → drawSmallLandscapeD1/D2 (small-1~5, 가로형)
 *     시안1: 체커보드 배경 + 상태 색 화살표 / 만차 시 전용 화면
 *     시안2: 단색 좌측 패널 + 흰색 화살표   / 만차 시 전용 화면
 *
 * 추가 렌더러 추가 방법:
 *   1. renderers/ 아래에 새 파일 작성 (drawXxx 함수 export)
 *   2. 아래 renderByMode 함수 내에 조건 추가
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import mapOneSvg from '../../assets/signboard/larage_map_one.svg?raw';
import mapOne1Svg from '../../assets/signboard/larage_map_one_1.svg?raw';
import mapOne3Svg from '../../assets/signboard/larage_map_one_3.svg?raw';
import mapOne4Svg from '../../assets/signboard/larage_map_one_4.svg?raw';
import mediumMap1LotSvg from '../../assets/signboard/medium-map-1-2.svg?raw';
import mediumMap1StreetSvg from '../../assets/signboard/medium-map-1-1.svg?raw';
import mediumMap3Svg from '../../assets/signboard/medium-map-3-1.svg?raw';
import mediumMap4Svg from '../../assets/signboard/medium-map-4-1.svg?raw';
import mediumMap6Svg from '../../assets/signboard/medium-map-6-1.svg?raw';
import mediumPath1Svg from '../../assets/signboard/medium-path-1-1.svg?raw';
import mediumMap2LotSvg from '../../assets/signboard/medium-map-2-2.svg?raw';
import mediumMap2StreetSvg from '../../assets/signboard/medium-map-2-1.svg?raw';
import mapTwoSvg from '../../assets/signboard/larage_map_two.svg?raw';
import mapTwo1Svg from '../../assets/signboard/larage_map_two_1.svg?raw';
import path1_1Svg from '../../assets/signboard/larage_path_one_1_1.svg?raw';
import path1_2Svg from '../../assets/signboard/larage_path_one_1_2.svg?raw';
import path1_3Svg from '../../assets/signboard/larage_path_one_1_3.svg?raw';
import path1_4Svg from '../../assets/signboard/larage_path_one_1_4.svg?raw';
import pathSide1Svg from '../../assets/signboard/larage_path_one_side_1.svg?raw';
import path2_1Svg from '../../assets/signboard/larage_path_two_1_1.svg?raw';
import path2_2Svg from '../../assets/signboard/larage_path_two_1_2.svg?raw';
import path2_3Svg from '../../assets/signboard/larage_path_two_1_3.svg?raw';
import path2_4Svg from '../../assets/signboard/larage_path_two_1_4.svg?raw';
import pathTwoSide1Svg from '../../assets/signboard/larage_path_two_side_1.svg?raw';
import goSvg from '../../assets/signboard/go.svg?raw';
import leftSvg from '../../assets/signboard/left.svg?raw';
import rightSvg from '../../assets/signboard/right.svg?raw';
import smallMap1Svg from '../../assets/signboard/small_map_1.svg?raw';
import smallMapTwo1Svg from '../../assets/signboard/small_map_two_1.svg?raw';
import smallPath2Svg from '../../assets/signboard/small_path_2.svg?raw';
import smallMapTwo2Svg from '../../assets/signboard/small_map_two_2.svg?raw';
import smallMapVerticalOneSvg from '../../assets/signboard/small_map_vertical_one.svg?raw';
import { drawLargeMap, drawLargeMapV2, drawV2Frame1, drawV2Frame3, drawV2Frame4 } from './renderers/largeMap';
import { drawLargePath } from './renderers/largePath';
import {
  drawMediumMap1,
  drawMediumMap2,
  drawFrame1 as drawMediumFrame1,
  drawFrame3 as drawMediumFrame3,
  drawDetourFrame as drawMediumDetour,
} from './renderers/mediumMap';
import { drawSmallLandscapeD1, drawSmallLandscapeD2 } from './renderers/smallLandscape';
import { drawSmallPortraitD1, drawSmallPortraitD2 } from './renderers/smallPortrait';
import { STATUS_COLORS, STATUS_TEXT_COLORS, svgToImage } from './svgUtils';
import { useSignboardData } from './useSignboardData';

/* ─── 상수 ─────────────────────────────────────────────────────────────────── */

/** variantKey → raw SVG 문자열 */
const LARGE_MAP_SVGS = {
  'large-1': mapOneSvg,
  'large-2': mapTwoSvg,
};

/** variantKey → 노상주차장 SVG (파란색 표시, P 마커 없음) */
const LARGE_MAP_STREET_SVGS = {
  'large-1': mapOne1Svg,
  'large-2': mapTwo1Svg,
};

/** parkingLots 배열에서 노상주차장 인덱스 */
const STREET_LOT_INDEX = 4;

/** 중형 맵형 variantKey → 공영주차장 맵 SVG (P 마커 포함) */
const MEDIUM_MAP_LOT_SVGS = {
  'medium-1': mediumMap1LotSvg,
};

/** 중형 맵형 variantKey → 노상주차장 맵 SVG (파란색 도로) */
const MEDIUM_MAP_STREET_SVGS = {
  'medium-1': mediumMap1StreetSvg,
};

/**
 * medium-map-1-2.svg 내 P 마커 원본 색상 → parkingLots 인덱스
 * 두 #008F4C 마커는 동일 색이므로 lot[0] 상태로 일괄 교체됩니다.
 */
const MEDIUM_MAP_1_P_COLORS = [
  { from: '#D7141C', lotIndex: 2 }, // 희망리 제2공영
  { from: '#FDB813', lotIndex: 1 }, // 전통시장 공영
  { from: '#008F4C', lotIndex: 0 }, // 신장대리 공영 (동일 색의 두 마커 모두 교체)
];

/** 중형 맵형 총 프레임 수 */
const MEDIUM_MAP_FRAME_COUNT = 4;

/** 중형 맵형 프레임 전환 간격 (ms) */
const MEDIUM_MAP_FRAME_MS = 3000;

/** 중형 맵형 시안2: variant → { svg, roadColors, pColors } */
const MEDIUM_MAP_V2_CONFIG = {
  'medium-1': {
    svg: mediumMap3Svg,
    roadColors: ['#008F4C', '#FDB813', '#D7141C'],
    pColors: ['#BB0001', '#BB0002', '#BB0003', '#BB0004'],
  },
  'medium-3': {
    svg: mediumMap4Svg,
    roadColors: ['#008F4C', '#FDB813', '#D7141C'],
    pColors: ['#CC0001', '#CC0002', '#CC0003', '#CC0004'],
    arrowColor: '#CC0005', // 마지기로 화살표 → 주황 고정
  },
};

/** 중형 맵형 시안2 상태 순환 순서 */
const MEDIUM_MAP_V2_STATUSES = ['available', 'crowded', 'full'];

/** 중형 맵형 시안2 프레임 전환 간격 (ms) */
const MEDIUM_MAP_V2_FRAME_MS = 2000;

/** 중형3 맵형 시안2 (medium-map-6-1.svg) 텍스트 오버레이 설정 */
const MEDIUM_MAP_V6_P_COLORS = ['#FF0001', '#FF0002', '#FF0003', '#FF0004'];
const MEDIUM_MAP_V6_TEXT_COLORS = ['#FF0005', '#FF0006', '#FF0007', '#FF0008'];
const MEDIUM_MAP_V6_ARROW_COLOR = '#FF0009'; // 꽃뫼로 화살표 → 주황 고정
const MEDIUM_MAP_V6_ROAD_COLORS = ['#008F4C', '#FDB813', '#D7141C'];
const MEDIUM_MAP_V6_SVG_WIDTH = 1853;
const MEDIUM_MAP_V6_SVG_HEIGHT = 1156;
const MEDIUM_MAP_V6_TEXT_OVERLAYS = [
  { x: 1140, y: 483, fontSize: 60 }, // P2 전통시장 공영
  { x: 1557, y: 450, fontSize: 60 }, // P1 신장대리 공영
  { x: 844, y: 969, fontSize: 60 }, // P4 희망리 제2 공영
  { x: 1706, y: 740, fontSize: 60 }, // P3 강변주차장
];
const MEDIUM_MAP_V6_STATUS_LABELS = { available: '여유', crowded: '혼잡', full: '만차' };

/** medium-3 텍스트 오버레이 인덱스 → parkingLots 인덱스 */
const MEDIUM_MAP_V6_LOT_INDICES = [1, 0, 2, 3]; // 전통시장, 신장대리, 희망리, 강변

/** 중형 경로형 variantKey → SVG */
const MEDIUM_PATH_SVGS = {
  'medium-1': mediumPath1Svg,
};

/**
 * medium-path-1-1.svg 내 P 마커 원본 색상 → parkingLots 인덱스
 * #008F4C 마커 3개는 동일 색이므로 lot[0] 상태로 일괄 교체됩니다.
 */
const MEDIUM_PATH_1_P_COLORS = [
  { from: '#FDB813', lotIndex: 1 }, // 전통시장 공영
  { from: '#D7141C', lotIndex: 2 }, // 희망리 제2공영
  { from: '#008F4C', lotIndex: 0 }, // 신장대리 공영 + 홍천강변둔치(동일 색)
];

/** 중형2 공영맵 SVG (medium-map-2-2.svg, P마커 포함) */
const MEDIUM_MAP_2_LOT_SVG = mediumMap2LotSvg;

/** 중형2 노상맵 SVG (medium-map-2-1.svg, 파란색 도로) */
const MEDIUM_MAP_2_STREET_SVG = mediumMap2StreetSvg;

/**
 * medium-map-2-2.svg P 마커 원본 색상 → parkingLots 인덱스
 */
const MEDIUM_MAP_2_P_COLORS = [
  { from: '#008F4C', lotIndex: 0 }, // 신장대리 공영
  { from: '#FDB813', lotIndex: 1 }, // 전통시장 공영
];

/**
 * SVG 파일에 하드코딩된 P 마커 원본 색상.
 * 인덱스 순서 = parkingLots 배열 순서와 일치해야 합니다.
 * (useSignboardData 의 DEMO_LOTS 순서: 녹색, 노란, 빨간)
 */
const ORIGINAL_P_COLORS = ['#008F4C', '#FDB813', '#D7141C', '#007B3C'];

/** 우측 패널에 표시할 주차장 순환 간격 (ms) */
const LOT_CYCLE_MS = 2000;

/**
 * 대형 경로형 SVG 프레임 목록
 *   large-1 시안1: 4장 슬라이드 순환
 *   large-1 시안2: 단일 화면 (사이드 뷰)
 *   large-2 시안1: 4장 슬라이드 순환
 *   large-2 시안2: 단일 화면 (사이드 뷰)
 */
const LARGE_ROUTE_FRAMES = {
  'large-1': {
    'route-1': [path1_1Svg, path1_2Svg, path1_3Svg, path1_4Svg],
    'route-2': [pathSide1Svg],
  },
  'large-2': {
    'route-1': [path2_1Svg, path2_2Svg, path2_3Svg, path2_4Svg],
    'route-2': [pathTwoSide1Svg],
  },
};

/**
 * 시안1 각 프레임에서 P 마커의 원본 색상과 대응하는 주차장 인덱스 (variantKey별)
 *
 * large-1:
 *   frame[0] → lot[0] 신장대리    (원본 #008F4C)
 *   frame[1] → lot[1] 전통시장    (원본 #FDB813)
 *   frame[2] → lot[2] 희망리 제2  (원본 #D7141C)
 *   frame[3] → lot[3] 홍천강변둔치 (원본 #008F4C)
 *
 * large-2:
 *   frame[0] → lot[0] 신장대리    (원본 #008F4C)
 *   frame[1] → lot[3] 홍천강변둔치 (원본 #008F4C)
 *   frame[2] → lot[1] 전통시장    (원본 #FDB813)
 *   frame[3] → lot[2] 희망리 제2  (원본 #D7141C)
 */
const ROUTE_FRAME_META = {
  'large-1': [
    { originalColor: '#008F4C', lotIndex: 0 },
    { originalColor: '#FDB813', lotIndex: 1 },
    { originalColor: '#D7141C', lotIndex: 2 },
    { originalColor: '#008F4C', lotIndex: 3 },
  ],
  'large-2': [
    { originalColor: '#008F4C', lotIndex: 0 },
    { originalColor: '#008F4C', lotIndex: 3 },
    { originalColor: '#FDB813', lotIndex: 1 },
    { originalColor: '#D7141C', lotIndex: 2 },
  ],
};

/**
 * 소형 가로형 variantKey → { direction, distance, lotIndex }
 * direction: 'go' | 'left' | 'right'
 */
const SMALL_LANDSCAPE_META = {
  'small-1': { direction: 'go', distance: '150m', lotIndex: 0 },
  'small-2': { direction: 'right', distance: '80m', lotIndex: 1 },
  'small-3': { direction: 'left', distance: '200m', lotIndex: 2 },
  'small-4': { direction: 'go', distance: '300m', lotIndex: 3 },
};

/**
 * 소형 세로형 variantKey → { direction, distance, lotIndex, name }
 * direction: 'go' | 'left' | 'right'
 * name: 시안2에서 표시할 도로명
 */
const SMALL_PORTRAIT_META = {
  'small-5': { direction: 'go', distance: '150m', lotIndex: 0, name: '신장대로' },
  'small-5b': { direction: 'right', distance: '80m', lotIndex: 0, name: '5길' },
  'small-6': { direction: 'right', distance: '200m', lotIndex: 1, name: '번영로' },
};

/**
 * 세로형 프레임 순환 순서 (일방통행 제외)
 * SmallSignboard 에서 참조
 */
export const SMALL_PORTRAIT_FRAMES = {
  'small-5': ['small-5', 'small-5b'],
};

/**
 * 가로형 프레임 순환 순서 (일방통행 제외)
 * SmallSignboard 에서 참조
 */
export const SMALL_LANDSCAPE_FRAMES = {
  'small-1': ['small-1', 'small-2'],
};

/**
 * 세로형 맵 SVG 색상 → 주차장 인덱스 매핑
 * SVG 내 colored 마커 원본 색상
 */
const PORTRAIT_MAP_P_COLORS = [
  { from: '#008F4C', lotIndex: 0 },
  { from: '#FDB813', lotIndex: 1 },
  { from: '#D7141C', lotIndex: 2 },
];

/** 방향 키 → raw SVG */
const ARROW_SVGS = {
  go: goSvg,
  left: leftSvg,
  right: rightSvg,
};

/** 경로형 프레임 전환 간격 (ms) */
const ROUTE_FRAME_MS = 5000;

/** 맵형 시안2 프레임 전환 간격 (ms) */
const MAP_V2_FRAME_MS = 3000;

/** 소형 맵형(small-3) 프레임 전환 간격 (ms) */
const SMALL_MAP_FRAME_MS = 3000;

/** 소형 맵형(small-3) SVG 프레임 [이름 표시 → 상태 표시] */
const SMALL_MAP_THREE_FRAMES = [smallMapTwo1Svg, smallMapTwo2Svg];

/** 맵형 시안2 전체 프레임 수 */
const MAP_V2_FRAME_COUNT = 5;

/** 맵형 시안3: 대형-1 전용 SVG */
const LARGE_MAP_V3_SVG = mapOne3Svg;

/** 맵형 시안3 상태 순환 순서 */
const MAP_V3_STATUSES = ['available', 'crowded', 'full'];

/** 맵형 시안3 프레임 전환 간격 (ms) */
const MAP_V3_FRAME_MS = 2000;

/** 맵형 시안3 SVG 내 P 마커 원본 색상 */
const MAP_V3_ORIGINAL_COLORS = ['#008F4C', '#FDB813', '#D7141C'];

/** 맵형 시안3 SVG 내 P 마커 고유 플레이스홀더 색상 (circle stroke + path fill) */
const MAP_V3_P_MARKER_COLORS = ['#AA0001', '#AA0002', '#AA0003', '#AA0004'];

/** 맵형 시안3 SVG 내 홍천로 화살표 플레이스홀더 → 주황 고정 */
const MAP_V3_ARROW_COLOR = '#AA0005';

/** 맵형 시안4: 대형-1 전용 SVG */
const LARGE_MAP_V4_SVG = mapOne4Svg;

/** 맵형 시안4 상태 순환 순서 */
const MAP_V4_STATUSES = ['available', 'crowded', 'full'];

/** 맵형 시안4 프레임 전환 간격 (ms) */
const MAP_V4_FRAME_MS = 2000;

/** 맵형 시안4 SVG 내 원본 색상 (도로·화살표 3색) */
const MAP_V4_ORIGINAL_COLORS = ['#008F4C', '#FDB813', '#D7141C'];

/** 맵형 시안4 SVG 내 P 마커 고유 플레이스홀더 색상 (circle stroke + path fill) */
const MAP_V4_P_MARKER_COLORS = ['#DD0001', '#DD0002', '#DD0003', '#DD0004'];

/** 맵형 시안4 SVG 내 홍천로 화살표 플레이스홀더 → 주황 고정 */
const MAP_V4_ARROW_COLOR = '#DD0005';
// 텍스트 플레이스홀더 (SVG 텍스트 경로 → 검정으로 숨김 후 캔버스 오버레이)
const MAP_V4_TEXT_PLACEHOLDER_COLORS = [
  '#EE0001',
  '#EE0002',
  '#EE0003',
  '#EE0004',
  '#EE0005',
  '#EE0006',
  '#EE0007',
  '#EE0008',
  '#EE0009', // 흰색 상태 텍스트 (신장대리, 전통대리, 희망리)
];
const MAP_V4_TEXT_OVERLAYS = [
  { x: 1361, y: 1046, colorIdx: 1, fontSize: 55, fixedLabel: '5길' }, // 도로 상태 (하단)
  { x: 1343, y: 638, colorIdx: 1, fontSize: 55, fixedLabel: '7길' }, // 도로 상태 (상단)
  { x: 2391, y: 820, colorIdx: -1, fontSize: 100, capacity: 15 }, // 강변주차장
  { x: 1946, y: 244, colorIdx: -2, fontSize: 100, capacity: 10 }, // 신장대리 공영
  { x: 825, y: 443, colorIdx: -3, fontSize: 100, capacity: 60 }, // 전통대리 공영
  { x: 373, y: 1415, colorIdx: -4, fontSize: 100, capacity: 7 }, // 희망리 제2 공영
];
const MAP_V4_STATUS_LABELS = { available: '여유', crowded: '혼잡', full: '만차' };
// 상태별 면수 비율 (capacity 대비)
const MAP_V4_STATUS_RATIO = { available: [0.5, 0.9], crowded: [0.15, 0.49], full: [0, 0.05] };
const MAP_V4_SVG_WIDTH = 2649;
const MAP_V4_SVG_HEIGHT = 1670;

/* ─── 컴포넌트 ──────────────────────────────────────────────────────────────── */

/**
 * @param {object} props
 * @param {{ width: number, height: number }} props.resolution  CSS 픽셀 기준 해상도
 * @param {'landscape'|'portrait'} props.orientation
 * @param {'map'|'route'|'text'} props.modeKey
 * @param {string} props.variantKey   예: 'large-1', 'medium-2', 'small-6'
 */
export default function SignboardCanvas({
  resolution,
  modeKey,
  variantKey,
  routeDesign = 'route-1',
  mapDesign = 'map-1',
  smallDesign = 'design-1',
  fill = false,
  statusOverrides,
  paused = false,
}) {
  const canvasRef = useRef(null);
  const renderVersionRef = useRef(0);
  const { parkingLots } = useSignboardData({ refreshMs: 5000, statusOverrides });
  const [activeLotIndex, setActiveLotIndex] = useState(0);
  const [activeFrameIndex, setActiveFrameIndex] = useState(0);

  const dpr = typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 1) : 1;
  const sizeGroup = variantKey?.split('-')[0]; // 'large' | 'medium' | 'small'

  /* ── 현재 모드의 최대 프레임 수 계산 ─────────────────────────────────── */
  const maxFrameCount = (() => {
    if (modeKey === 'text' && sizeGroup === 'large') return 3;
    if (modeKey === 'text' && sizeGroup === 'medium') return 3;
    if (modeKey === 'route') {
      const frames = LARGE_ROUTE_FRAMES[variantKey]?.[routeDesign];
      return frames?.length ?? 1;
    }
    if (modeKey === 'map' && sizeGroup === 'small' && smallDesign !== 'design-3') {
      return SMALL_MAP_THREE_FRAMES.length;
    }
    if (modeKey === 'map' && sizeGroup === 'medium' && (mapDesign === 'map-2' || variantKey === 'medium-3')) {
      return paused ? 1 : MEDIUM_MAP_V2_STATUSES.length;
    }
    if (modeKey === 'map' && sizeGroup === 'medium') {
      return MEDIUM_MAP_FRAME_COUNT;
    }
    if (modeKey === 'map' && mapDesign === 'map-2') return MAP_V2_FRAME_COUNT;
    if (modeKey === 'map' && mapDesign === 'map-3') return paused ? 1 : MAP_V3_STATUSES.length;
    if (modeKey === 'map' && mapDesign === 'map-4') return paused ? 1 : MAP_V4_STATUSES.length;
    // 시안1(기본): activeLotIndex로 주차장 순환 = 프레임
    if (modeKey === 'map' && sizeGroup === 'large' && mapDesign === 'map-1') return parkingLots.length;
    return 1;
  })();

  /** 시안1 맵형은 activeLotIndex가 프레임 역할 */
  const useLotAsFrame = modeKey === 'map' && sizeGroup === 'large' && mapDesign === 'map-1';

  /** 네비게이션에서 보여줄/조작할 실제 인덱스 */
  const navIndex = useLotAsFrame ? activeLotIndex : activeFrameIndex;
  const setNavIndex = useLotAsFrame ? setActiveLotIndex : setActiveFrameIndex;

  /* ── 우측 패널 주차장 순환 ─────────────────────────────────────────────── */
  useEffect(() => {
    if (parkingLots.length <= 1 || paused) return undefined;
    const timer = setInterval(() => {
      setActiveLotIndex((prev) => (prev + 1) % parkingLots.length);
    }, LOT_CYCLE_MS);
    return () => clearInterval(timer);
  }, [parkingLots.length, paused]);

  /* ── 프레임 순환 (경로형·맵형 시안2 공용) ──────────────────────────────── */
  useEffect(() => {
    if (paused) return undefined;

    setActiveFrameIndex(0);

    if (modeKey === 'text' && sizeGroup === 'large') {
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % 3);
      }, LOT_CYCLE_MS);
      return () => clearInterval(timer);
    }

    if (modeKey === 'text' && sizeGroup === 'medium') {
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % 3);
      }, LOT_CYCLE_MS);
      return () => clearInterval(timer);
    }

    if (modeKey === 'route') {
      const frames = LARGE_ROUTE_FRAMES[variantKey]?.[routeDesign];
      if (!frames || frames.length <= 1) return undefined;
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % frames.length);
      }, ROUTE_FRAME_MS);
      return () => clearInterval(timer);
    }

    if (modeKey === 'map' && sizeGroup === 'small' && smallDesign !== 'design-3') {
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % SMALL_MAP_THREE_FRAMES.length);
      }, SMALL_MAP_FRAME_MS);
      return () => clearInterval(timer);
    }

    if (modeKey === 'map' && sizeGroup === 'medium' && (mapDesign === 'map-2' || variantKey === 'medium-3')) {
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % MEDIUM_MAP_V2_STATUSES.length);
      }, MEDIUM_MAP_V2_FRAME_MS);
      return () => clearInterval(timer);
    }

    if (modeKey === 'map' && sizeGroup === 'medium') {
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % MEDIUM_MAP_FRAME_COUNT);
      }, MEDIUM_MAP_FRAME_MS);
      return () => clearInterval(timer);
    }

    if (modeKey === 'map' && mapDesign === 'map-2') {
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % MAP_V2_FRAME_COUNT);
      }, MAP_V2_FRAME_MS);
      return () => clearInterval(timer);
    }

    if (modeKey === 'map' && mapDesign === 'map-3') {
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % MAP_V3_STATUSES.length);
      }, MAP_V3_FRAME_MS);
      return () => clearInterval(timer);
    }

    if (modeKey === 'map' && mapDesign === 'map-4') {
      const timer = setInterval(() => {
        setActiveFrameIndex((prev) => (prev + 1) % MAP_V4_STATUSES.length);
      }, MAP_V4_FRAME_MS);
      return () => clearInterval(timer);
    }

    return undefined;
  }, [modeKey, variantKey, routeDesign, mapDesign, sizeGroup, smallDesign, paused]);

  /* ── 캔버스 렌더링 ────────────────────────────────────────────────────── */
  const render = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const version = ++renderVersionRef.current;
    const isStale = () => renderVersionRef.current !== version;

    /* small + map (가로형): small_map_two_1/2.svg 2프레임 순환 */
    /* small + map (세로형) */
    if (sizeGroup === 'small' && modeKey === 'map' && SMALL_PORTRAIT_META[variantKey]) {
      const replacements = PORTRAIT_MAP_P_COLORS.map(({ from, lotIndex }) => ({
        from,
        to: STATUS_COLORS[parkingLots[lotIndex]?.status] ?? from,
      }));
      let img;
      try {
        img = await svgToImage(smallMapVerticalOneSvg, replacements);
      } catch {
        return;
      }
      if (isStale()) return;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const pad = Math.round(canvas.width * 0.05);
      ctx.drawImage(img, pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
      return;
    }

    /* small + map (가로형) */
    if (sizeGroup === 'small' && modeKey === 'map') {
      /* 시안3: small_map_1.svg 단일 프레임 */
      if (smallDesign === 'design-3') {
        const replacements = ORIGINAL_P_COLORS.slice(0, 3).map((from, i) => ({
          from,
          to: STATUS_COLORS[parkingLots[i]?.status] ?? from,
        }));
        let img;
        try {
          img = await svgToImage(smallMap1Svg, replacements);
        } catch {
          return;
        }
        if (isStale()) return;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const pad = Math.round(canvas.height * 0.1);
        ctx.drawImage(img, pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
        return;
      }

      const svgText = SMALL_MAP_THREE_FRAMES[activeFrameIndex % SMALL_MAP_THREE_FRAMES.length];
      const replacements = ORIGINAL_P_COLORS.slice(0, 3).map((from, i) => ({
        from,
        to: STATUS_COLORS[parkingLots[i]?.status] ?? from,
      }));
      let img;
      try {
        img = await svgToImage(svgText, replacements);
      } catch {
        return;
      }
      if (isStale()) return;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const pad = Math.round(canvas.height * 0.1);
      ctx.drawImage(img, pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
      return;
    }

    /* small + route (세로형) */
    if (sizeGroup === 'small' && modeKey === 'route' && SMALL_PORTRAIT_META[variantKey]) {
      const meta = SMALL_PORTRAIT_META[variantKey];
      const lot = parkingLots[meta.lotIndex];
      if (!lot) return;

      let arrowImage = null;
      if (lot.status !== 'full') {
        const svgText = ARROW_SVGS[meta.direction];
        if (svgText) {
          const arrowColor = STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF';
          try {
            arrowImage = await svgToImage(svgText, [{ from: 'black', to: arrowColor }]);
          } catch {
            /* 무시 */
          }
        }
      }
      if (isStale()) return;

      if (smallDesign === 'design-2') {
        drawSmallPortraitD2(ctx, canvas, { parkingLot: lot, arrowImage, distance: meta.distance, name: meta.name });
      } else {
        drawSmallPortraitD1(ctx, canvas, { parkingLot: lot, arrowImage, distance: meta.distance });
      }
      return;
    }

    /* small + route (가로형, small-1~4) */
    if (sizeGroup === 'small' && modeKey === 'route' && SMALL_LANDSCAPE_META[variantKey]) {
      /* 시안3: small_path_2.svg 단일 프레임 */
      if (smallDesign === 'design-3') {
        const replacements = ORIGINAL_P_COLORS.slice(0, 3).map((from, i) => ({
          from,
          to: STATUS_COLORS[parkingLots[i]?.status] ?? from,
        }));
        let img;
        try {
          img = await svgToImage(smallPath2Svg, replacements);
        } catch {
          return;
        }
        if (isStale()) return;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const pad = Math.round(canvas.height * 0.1);
        ctx.drawImage(img, pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
        return;
      }

      const meta = SMALL_LANDSCAPE_META[variantKey];
      const lot = parkingLots[meta.lotIndex];
      if (!lot) return;

      let arrowImage = null;
      if (lot.status !== 'full') {
        const svgText = ARROW_SVGS[meta.direction];
        if (svgText) {
          const arrowColor = smallDesign === 'design-2' ? '#FFFFFF' : (STATUS_TEXT_COLORS[lot.status] ?? '#FFFFFF');
          try {
            arrowImage = await svgToImage(svgText, [{ from: 'black', to: arrowColor }]);
          } catch {
            /* 무시 */
          }
        }
      }
      if (isStale()) return;

      if (smallDesign === 'design-2') {
        drawSmallLandscapeD2(ctx, canvas, { parkingLot: lot, arrowImage, distance: meta.distance });
      } else {
        drawSmallLandscapeD1(ctx, canvas, { parkingLot: lot, arrowImage, distance: meta.distance });
      }
      return;
    }

    /* large + map */
    if (sizeGroup === 'large' && modeKey === 'map') {
      /* ── 시안2: 5-frame 전체화면 순환 ── */
      if (mapDesign === 'map-2') {
        const frameIdx = activeFrameIndex % MAP_V2_FRAME_COUNT;
        let mapImage = null;
        let streetImage = null;

        if (frameIdx === 0) {
          const svgText = LARGE_MAP_SVGS[variantKey];
          if (!svgText) return;
          const replacements = ORIGINAL_P_COLORS.map((from, i) => ({
            from,
            to: STATUS_COLORS[parkingLots[i]?.status] ?? from,
          }));
          try {
            mapImage = await svgToImage(svgText, replacements);
          } catch {
            return;
          }
        } else if (frameIdx === 2) {
          const svgText = LARGE_MAP_STREET_SVGS[variantKey];
          if (!svgText) return;
          try {
            streetImage = await svgToImage(svgText, []);
          } catch {
            return;
          }
        }
        if (isStale()) return;

        drawLargeMapV2(ctx, canvas, {
          frameIndex: frameIdx,
          mapImage,
          streetImage,
          parkingLots,
          variantKey,
        });
        return;
      }

      /* ── 시안3: SVG 전체화면 + 상태색 회전 순환 ── */
      if (mapDesign === 'map-3') {
        const shift = activeFrameIndex % MAP_V3_STATUSES.length;
        // 도로 색상: paused → parkingLots 기반, 아닐 때 → 순환
        const replacements = MAP_V3_ORIGINAL_COLORS.map((from, i) => ({
          from,
          to: paused
            ? (STATUS_COLORS[parkingLots[i]?.status] ?? STATUS_COLORS[MAP_V3_STATUSES[i % MAP_V3_STATUSES.length]])
            : STATUS_COLORS[MAP_V3_STATUSES[(i + shift) % MAP_V3_STATUSES.length]],
        }));
        // P 마커: paused → parkingLots 기반, 아닐 때 → 순환
        MAP_V3_P_MARKER_COLORS.forEach((from, i) => {
          replacements.push({
            from,
            to: paused
              ? (STATUS_COLORS[parkingLots[i]?.status] ?? STATUS_COLORS[MAP_V3_STATUSES[i % MAP_V3_STATUSES.length]])
              : STATUS_COLORS[MAP_V3_STATUSES[(i + shift) % MAP_V3_STATUSES.length]],
          });
        });
        // 홍천로 화살표 → 주황 고정
        replacements.push({ from: MAP_V3_ARROW_COLOR, to: '#FDB813' });
        let mapImage;
        try {
          mapImage = await svgToImage(LARGE_MAP_V3_SVG, replacements);
        } catch {
          return;
        }
        if (isStale()) return;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const pad = Math.round(canvas.width * 0.02);
        const availW = canvas.width - pad * 2;
        const availH = canvas.height - pad * 2;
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
        return;
      }

      /* ── 시안4: SVG 전체화면 + 상태색 회전 순환 ── */
      if (mapDesign === 'map-4') {
        const shift = activeFrameIndex % MAP_V4_STATUSES.length;
        // 도로 색상: paused → parkingLots 기반, 아닐 때 → 순환
        const replacements = MAP_V4_ORIGINAL_COLORS.map((from, i) => ({
          from,
          to: paused
            ? (STATUS_COLORS[parkingLots[i]?.status] ?? STATUS_COLORS[MAP_V4_STATUSES[i % MAP_V4_STATUSES.length]])
            : STATUS_COLORS[MAP_V4_STATUSES[(i + shift) % MAP_V4_STATUSES.length]],
        }));
        // P 마커: paused → parkingLots 기반, 아닐 때 → 순환
        MAP_V4_P_MARKER_COLORS.forEach((from, i) => {
          replacements.push({
            from,
            to: paused
              ? (STATUS_COLORS[parkingLots[i]?.status] ?? STATUS_COLORS[MAP_V4_STATUSES[i % MAP_V4_STATUSES.length]])
              : STATUS_COLORS[MAP_V4_STATUSES[(i + shift) % MAP_V4_STATUSES.length]],
          });
        });
        // 텍스트 플레이스홀더 → 검정(배경)으로 숨김
        MAP_V4_TEXT_PLACEHOLDER_COLORS.forEach((from) => {
          replacements.push({ from, to: '#000000' });
        });
        // 홍천로 화살표 → 주황 고정
        replacements.push({ from: MAP_V4_ARROW_COLOR, to: '#FDB813' });
        let mapImage;
        try {
          mapImage = await svgToImage(LARGE_MAP_V4_SVG, replacements);
        } catch {
          return;
        }
        if (isStale()) return;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const pad = Math.round(canvas.width * 0.02);
        const availW = canvas.width - pad * 2;
        const availH = canvas.height - pad * 2;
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
        // 텍스트 오버레이: 상태 라벨 (여유/혼잡/만차)
        const scaleX = drawW / MAP_V4_SVG_WIDTH;
        const scaleY = drawH / MAP_V4_SVG_HEIGHT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // colorIdx < 0 → 주차장 인덱스 매핑: -1→lot3(강변), -2→lot0(신장대리), -3→lot1(전통시장), -4→lot2(희망리)
        const V4_LOT_MAP = { '-1': 3, '-2': 0, '-3': 1, '-4': 2 };
        MAP_V4_TEXT_OVERLAYS.forEach(({ x, y, colorIdx, fontSize, fixedLabel, capacity }) => {
          let status;
          if (colorIdx >= 0) {
            // 도로: paused → parkingLots 기반, 아닐 때 → 순환
            status = paused
              ? (parkingLots[colorIdx]?.status ?? MAP_V4_STATUSES[colorIdx % MAP_V4_STATUSES.length])
              : MAP_V4_STATUSES[(colorIdx + shift) % MAP_V4_STATUSES.length];
          } else if (paused) {
            // 주차장: parkingLots 실제 상태
            const lotIdx = V4_LOT_MAP[String(colorIdx)] ?? 0;
            status = parkingLots[lotIdx]?.status ?? 'available';
          } else {
            // 주차장: 랜덤 상태 (자동 모드)
            const rand = Math.random();
            if (rand < 0.4) status = 'available';
            else if (rand < 0.75) status = 'crowded';
            else status = 'full';
          }
          const color = STATUS_COLORS[status];
          const fs = Math.round(fontSize * scaleY);
          const cx = drawX + x * scaleX;
          const cy = drawY + y * scaleY;

          if (fixedLabel) {
            ctx.font = `bold ${fs}px sans-serif`;
            ctx.fillStyle = color;
            ctx.fillText(fixedLabel, cx, cy);
          } else if (capacity) {
            // "10면 여유" — 같은 폰트 크기, 가운데 정렬
            const [lo, hi] = MAP_V4_STATUS_RATIO[status];
            const count = Math.round(capacity * (lo + Math.random() * (hi - lo)));
            const label = `${count}면 ${MAP_V4_STATUS_LABELS[status]}`;
            ctx.font = `bold ${fs}px sans-serif`;
            ctx.fillStyle = color;
            ctx.fillText(label, cx, cy);
          } else {
            ctx.font = `bold ${fs}px sans-serif`;
            ctx.fillStyle = color;
            ctx.fillText(MAP_V4_STATUS_LABELS[status], cx, cy);
          }
        });
        return;
      }

      /* ── 시안1(기본): 맵 + 우측 패널 순환 ── */
      const isStreetParking = activeLotIndex === STREET_LOT_INDEX;
      const svgText = isStreetParking ? LARGE_MAP_STREET_SVGS[variantKey] : LARGE_MAP_SVGS[variantKey];
      if (!svgText) return;

      const replacements = isStreetParking
        ? []
        : ORIGINAL_P_COLORS.map((from, i) => ({
            from,
            to: STATUS_COLORS[parkingLots[i]?.status] ?? from,
          }));

      let mapImage;
      try {
        mapImage = await svgToImage(svgText, replacements);
      } catch {
        return;
      }
      if (isStale()) return;

      const lot = parkingLots[activeLotIndex];
      if (!lot) return;

      drawLargeMap(ctx, canvas, {
        mapImage,
        parkingLot: lot,
        variantKey,
        scale: dpr,
      });

      return;
    }

    /* large + text: 시안2 텍스트 프레임 (공영목록 → 노상상세 → 우회안내) */
    if (sizeGroup === 'large' && modeKey === 'text') {
      const W = canvas.width;
      const H = canvas.height;
      const textFrameIdx = activeFrameIndex % 3;

      switch (textFrameIdx) {
        case 0:
          drawV2Frame1(ctx, W, H, parkingLots.slice(0, 3));
          break;
        case 1:
          drawV2Frame3(ctx, W, H, parkingLots[4]);
          break;
        case 2:
          drawV2Frame4(ctx, W, H, parkingLots[3], variantKey);
          break;
        default:
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, W, H);
      }
      return;
    }

    /* large + route */
    if (sizeGroup === 'large' && modeKey === 'route') {
      const designs = LARGE_ROUTE_FRAMES[variantKey];
      if (!designs) {
        // SVG 미제공 변종 – 준비 중 표시
        ctx.fillStyle = '#111111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${Math.round(16 * dpr)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${variantKey} 경로형 렌더러 준비 중`, canvas.width / 2, canvas.height / 2);
        return;
      }

      const frames = designs[routeDesign] ?? designs['route-1'];
      const frameIdx = activeFrameIndex % frames.length;
      const svgText = frames[frameIdx];

      let replacements;
      let lot;

      if (routeDesign === 'route-1') {
        // 시안1: 프레임마다 하나의 P 마커 색상만 교체, 해당 주차장을 패널에 표시
        const frameMeta = ROUTE_FRAME_META[variantKey] ?? ROUTE_FRAME_META['large-1'];
        const { originalColor, lotIndex } = frameMeta[frameIdx];
        replacements = [{ from: originalColor, to: STATUS_COLORS[parkingLots[lotIndex]?.status] ?? originalColor }];
        lot = parkingLots[lotIndex];
      } else {
        // 시안2: 4개 P 마커 전체 교체, 패널은 activeLotIndex로 순환
        // ORIGINAL_P_COLORS 순서: lot-0(#008F4C 신장대리), lot-1(#FDB813 전통시장), lot-2(#D7141C 희망리), lot-3(#007B3C 홍천강변둔치)
        replacements = ORIGINAL_P_COLORS.map((from, i) => ({
          from,
          to: STATUS_COLORS[parkingLots[i]?.status] ?? from,
        }));
        lot = parkingLots[activeLotIndex];
      }

      if (!lot) return;

      let pathImage;
      try {
        pathImage = await svgToImage(svgText, replacements);
      } catch {
        return;
      }
      if (isStale()) return;

      drawLargePath(ctx, canvas, { pathImage, parkingLot: lot });
      return;
    }

    /* medium + text: 텍스트 프레임 (공영목록 → 노상상세 → 우회안내) */
    if (sizeGroup === 'medium' && modeKey === 'text') {
      const W = canvas.width;
      const H = canvas.height;
      const textFrameIdx = activeFrameIndex % 3;

      switch (textFrameIdx) {
        case 0:
          drawMediumFrame1(ctx, W, H, parkingLots.slice(0, 3));
          break;
        case 1:
          drawMediumFrame3(ctx, W, H, parkingLots[4]);
          break;
        case 2: {
          let arrowImage = null;
          const lot = parkingLots[3];
          if (lot) {
            const arrowColor = STATUS_TEXT_COLORS[lot.status] ?? '#00C853';
            try {
              arrowImage = await svgToImage(rightSvg, [{ from: 'black', to: arrowColor }]);
            } catch {
              /* 무시 */
            }
          }
          if (isStale()) return;
          drawMediumDetour(ctx, W, H, lot, arrowImage);
          break;
        }
        default:
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, W, H);
      }
      return;
    }

    /* medium + map */
    if (sizeGroup === 'medium' && modeKey === 'map') {
      /* ── medium-3 시안2: SVG 전체화면 + 텍스트 오버레이 (medium-map-6-1.svg) ── */
      if (variantKey === 'medium-3' && mapDesign === 'map-2') {
        const shift = activeFrameIndex % MEDIUM_MAP_V2_STATUSES.length;
        const replacements = MEDIUM_MAP_V6_ROAD_COLORS.map((from, i) => ({
          from,
          to: paused
            ? (STATUS_COLORS[parkingLots[i]?.status] ??
              STATUS_COLORS[MEDIUM_MAP_V2_STATUSES[i % MEDIUM_MAP_V2_STATUSES.length]])
            : STATUS_COLORS[MEDIUM_MAP_V2_STATUSES[(i + shift) % MEDIUM_MAP_V2_STATUSES.length]],
        }));
        MEDIUM_MAP_V6_P_COLORS.forEach((from, i) => {
          replacements.push({
            from,
            to: paused
              ? (STATUS_COLORS[parkingLots[MEDIUM_MAP_V6_LOT_INDICES[i]]?.status] ?? STATUS_COLORS['available'])
              : STATUS_COLORS[MEDIUM_MAP_V2_STATUSES[(i + shift) % MEDIUM_MAP_V2_STATUSES.length]],
          });
        });
        MEDIUM_MAP_V6_TEXT_COLORS.forEach((from) => {
          replacements.push({ from, to: '#000000' });
        });
        // 꽃뫼로 화살표 → 주황색 고정
        replacements.push({ from: MEDIUM_MAP_V6_ARROW_COLOR, to: '#FDB813' });
        let mapImage;
        try {
          mapImage = await svgToImage(mediumMap6Svg, replacements);
        } catch {
          return;
        }
        if (isStale()) return;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const pad = Math.round(canvas.width * 0.02);
        const availW = canvas.width - pad * 2;
        const availH = canvas.height - pad * 2;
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
        // 텍스트 오버레이
        const scaleX = drawW / MEDIUM_MAP_V6_SVG_WIDTH;
        const scaleY = drawH / MEDIUM_MAP_V6_SVG_HEIGHT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        MEDIUM_MAP_V6_TEXT_OVERLAYS.forEach(({ x, y, fontSize }, i) => {
          let status;
          if (paused) {
            const lotIdx = MEDIUM_MAP_V6_LOT_INDICES[i];
            status = parkingLots[lotIdx]?.status ?? 'available';
          } else {
            const rand = Math.random();
            if (rand < 0.4) status = 'available';
            else if (rand < 0.75) status = 'crowded';
            else status = 'full';
          }
          const color = STATUS_COLORS[status];
          const fs = Math.round(fontSize * scaleY);
          const cx = drawX + x * scaleX;
          const cy = drawY + y * scaleY;
          ctx.font = `bold ${fs}px sans-serif`;
          ctx.fillStyle = color;
          ctx.fillText(MEDIUM_MAP_V6_STATUS_LABELS[status], cx, cy);
        });
        return;
      }

      /* ── medium 시안2 / medium-3(시안 하나): SVG 전체화면 + 상태색 회전 순환 ── */
      if ((mapDesign === 'map-2' || variantKey === 'medium-3') && MEDIUM_MAP_V2_CONFIG[variantKey]) {
        const cfg = MEDIUM_MAP_V2_CONFIG[variantKey];
        const shift = activeFrameIndex % MEDIUM_MAP_V2_STATUSES.length;
        // 도로 색상: paused → parkingLots 기반, 아닐 때 → 순환
        const replacements = cfg.roadColors.map((from, i) => ({
          from,
          to: paused
            ? (STATUS_COLORS[parkingLots[i]?.status] ??
              STATUS_COLORS[MEDIUM_MAP_V2_STATUSES[i % MEDIUM_MAP_V2_STATUSES.length]])
            : STATUS_COLORS[MEDIUM_MAP_V2_STATUSES[(i + shift) % MEDIUM_MAP_V2_STATUSES.length]],
        }));
        // P 마커: paused → parkingLots 기반, 아닐 때 → 순환
        cfg.pColors.forEach((from, i) => {
          replacements.push({
            from,
            to: paused
              ? (STATUS_COLORS[parkingLots[i]?.status] ??
                STATUS_COLORS[MEDIUM_MAP_V2_STATUSES[i % MEDIUM_MAP_V2_STATUSES.length]])
              : STATUS_COLORS[MEDIUM_MAP_V2_STATUSES[(i + shift) % MEDIUM_MAP_V2_STATUSES.length]],
          });
        });
        // 화살표 → 주황 고정
        if (cfg.arrowColor) {
          replacements.push({ from: cfg.arrowColor, to: '#FDB813' });
        }
        let mapImage;
        try {
          mapImage = await svgToImage(cfg.svg, replacements);
        } catch {
          return;
        }
        if (isStale()) return;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const pad = Math.round(canvas.width * 0.02);
        const availW = canvas.width - pad * 2;
        const availH = canvas.height - pad * 2;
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
        return;
      }

      const frameIdx = activeFrameIndex % MEDIUM_MAP_FRAME_COUNT;

      /* ── medium-1 ── */
      if (variantKey === 'medium-1') {
        let mapImage = null;
        let streetImage = null;

        if (frameIdx === 0) {
          const svgText = MEDIUM_MAP_LOT_SVGS['medium-1'];
          if (!svgText) return;
          const replacements = MEDIUM_MAP_1_P_COLORS.map(({ from, lotIndex }) => ({
            from,
            to: STATUS_COLORS[parkingLots[lotIndex]?.status] ?? from,
          }));
          try {
            mapImage = await svgToImage(svgText, replacements);
          } catch {
            return;
          }
        } else if (frameIdx === 2) {
          const svgText = MEDIUM_MAP_STREET_SVGS['medium-1'];
          if (!svgText) return;
          try {
            streetImage = await svgToImage(svgText, []);
          } catch {
            return;
          }
        }
        if (isStale()) return;

        drawMediumMap1(ctx, canvas, { frameIndex: frameIdx, mapImage, streetImage, parkingLots });
        return;
      }

      /* ── medium-2 ── */
      if (variantKey === 'medium-2') {
        let mapImage = null;
        let streetImage = null;
        let arrowImage = null;

        if (frameIdx === 0 || frameIdx === 1) {
          if (!MEDIUM_MAP_2_LOT_SVG) return;
          const replacements = MEDIUM_MAP_2_P_COLORS.map(({ from, lotIndex }) => ({
            from,
            to: STATUS_COLORS[parkingLots[lotIndex]?.status] ?? from,
          }));
          try {
            mapImage = await svgToImage(MEDIUM_MAP_2_LOT_SVG, replacements);
          } catch {
            return;
          }
        } else if (frameIdx === 2) {
          if (!MEDIUM_MAP_2_STREET_SVG) return;
          try {
            streetImage = await svgToImage(MEDIUM_MAP_2_STREET_SVG, []);
          } catch {
            return;
          }
        } else if (frameIdx === 3) {
          const arrowColor = STATUS_TEXT_COLORS[parkingLots[3]?.status] ?? '#00C853';
          try {
            arrowImage = await svgToImage(rightSvg, [{ from: 'black', to: arrowColor }]);
          } catch {
            /* 무시 */
          }
        }
        if (isStale()) return;

        drawMediumMap2(ctx, canvas, { frameIndex: frameIdx, mapImage, streetImage, parkingLots, arrowImage });
        return;
      }

      return;
    }

    /* medium + route */
    if (sizeGroup === 'medium' && modeKey === 'route') {
      const svgText = MEDIUM_PATH_SVGS[variantKey];
      if (!svgText) {
        ctx.fillStyle = '#111111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${Math.round(16 * dpr)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${variantKey} 경로형 렌더러 준비 중`, canvas.width / 2, canvas.height / 2);
        return;
      }

      const pColors = MEDIUM_PATH_1_P_COLORS;
      const replacements = pColors.map(({ from, lotIndex }) => ({
        from,
        to: STATUS_COLORS[parkingLots[lotIndex]?.status] ?? from,
      }));

      let pathImage;
      try {
        pathImage = await svgToImage(svgText, replacements);
      } catch {
        return;
      }
      if (isStale()) return;

      const lot = parkingLots[activeLotIndex];
      if (!lot) return;

      drawLargePath(ctx, canvas, { pathImage, parkingLot: lot });
      return;
    }

    /* TODO: medium + text 렌더러 추가 */
    // if (modeKey === 'text') { ... }

    // 미구현 조합 – 빈 검정 배경
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.round(16 * dpr)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${variantKey} / ${modeKey} 렌더러 준비 중`, canvas.width / 2, canvas.height / 2);
  }, [
    variantKey,
    modeKey,
    parkingLots,
    activeLotIndex,
    activeFrameIndex,
    routeDesign,
    mapDesign,
    smallDesign,
    dpr,
    sizeGroup,
    paused,
  ]);

  useEffect(() => {
    render();
    // 폰트 로드 완료 후 재렌더링 (첫 렌더 시 폰트 미로드 대비)
    document.fonts.ready.then(() => render());
  }, [render]);

  const cssW = resolution.width;
  const cssH = resolution.height;

  const canvasStyle = fill
    ? {
        width: `min(90vw, calc(90vh * ${cssW / cssH}))`,
        height: 'auto',
        display: 'block',
        imageRendering: 'pixelated',
      }
    : { width: cssW, height: cssH, display: 'block' };

  const showFrameNav = maxFrameCount > 1;

  if (paused && showFrameNav) {
    return (
      <div className="relative inline-block">
        <canvas
          ref={canvasRef}
          width={cssW * dpr}
          height={cssH * dpr}
          style={canvasStyle}
          className="rounded-xl"
        />
        {/* 프레임 네비게이션 오버레이 */}
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2">
          <div className="flex items-center gap-1 rounded-full bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setNavIndex((prev) => (prev - 1 + maxFrameCount) % maxFrameCount)}
              className="rounded px-1.5 hover:bg-white/20"
            >
              ◀
            </button>
            <span>
              프레임 {navIndex + 1}/{maxFrameCount}
            </span>
            <button
              type="button"
              onClick={() => setNavIndex((prev) => (prev + 1) % maxFrameCount)}
              className="rounded px-1.5 hover:bg-white/20"
            >
              ▶
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={cssW * dpr}
      height={cssH * dpr}
      style={canvasStyle}
      className="rounded-xl"
    />
  );
}
