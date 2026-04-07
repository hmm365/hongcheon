import { useCallback, useEffect, useRef, useState } from 'react';
import SignboardCanvas from './SignboardCanvas';
import SmallTextMarquee from './SmallTextMarquee';
import { MODE_OPTIONS, formatResolution, getSizeConfig, isModeSupported } from './config';
import { drawIlbangTonghaeng } from './renderers/smallPortrait';
import { svgToImage } from './svgUtils';
import goSvg from '../../assets/signboard/go.svg?raw';

/** 소형 가로형 디자인 시안 */
const SMALL_DESIGNS = [
  { key: 'design-1', label: '시안1' },
  { key: 'design-2', label: '시안2' },
  { key: 'design-3', label: '시안3' },
];

/** 일방통행 고정 간판 캔버스 */
function IlbangTonghaengCanvas({ resolution }) {
  const canvasRef = useRef(null);
  const dpr = typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 1) : 1;

  const render = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let arrowImage = null;
    try {
      arrowImage = await svgToImage(goSvg, [{ from: 'black', to: '#FFFFFF' }]);
    } catch {
      /* 무시 */
    }

    drawIlbangTonghaeng(ctx, canvas, { arrowImage });
  }, []);

  useEffect(() => {
    render();
    document.fonts.ready.then(() => render());
  }, [render]);

  return (
    <canvas
      ref={canvasRef}
      width={resolution.width * dpr}
      height={resolution.height * dpr}
      style={{ width: resolution.width, height: resolution.height, display: 'block' }}
      className="rounded-xl"
    />
  );
}

/** 세로형 애니메이션 전환 간격 (ms) */
const PORTRAIT_CYCLE_MS = 3000;

export default function SmallSignboard({
  modeKey,
  expand = false,
  smallDesign,
  onSmallDesignChange,
  variantKey,
  onVariantChange,
  selectedMode,
  onModeChange,
  selectedSize,
  statusOverrides,
  paused,
}) {
  const sizeConfig = getSizeConfig('small');

  const landscapeVariants = sizeConfig.variants.filter((v) => v.orientation === 'landscape');
  const portraitVariants = sizeConfig.variants.filter((v) => v.orientation === 'portrait');

  const isPortraitSupported = true;
  const allowedVariants = sizeConfig.variants;
  const activeVariant = allowedVariants.find((v) => v.key === variantKey) ?? allowedVariants[0];

  // 세로형 애니메이션 인덱스: 0=일방통행, 1..n=portraitVariants
  const portraitFrameCount = 1 + portraitVariants.length; // 일방통행(1) + 세로형 간판들
  const [portraitFrameIndex, setPortraitFrameIndex] = useState(0);

  useEffect(() => {
    if (activeVariant.orientation !== 'portrait' || modeKey === 'text') return undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPortraitFrameIndex(0);
    const timer = setInterval(() => {
      setPortraitFrameIndex((prev) => (prev + 1) % portraitFrameCount);
    }, PORTRAIT_CYCLE_MS);
    return () => clearInterval(timer);
  }, [activeVariant.orientation, modeKey, portraitFrameCount]);

  if (expand) {
    if (modeKey === 'text') {
      return (
        <SmallTextMarquee
          resolution={activeVariant.resolution}
          orientation={activeVariant.orientation}
          design={smallDesign}
          fill
        />
      );
    }
    return (
      <SignboardCanvas
        resolution={activeVariant.resolution}
        orientation={activeVariant.orientation}
        modeKey={modeKey}
        variantKey={activeVariant.key}
        smallDesign={smallDesign}
        statusOverrides={statusOverrides}
        paused={paused}
        fill
      />
    );
  }

  const orientationLabel = activeVariant.orientation === 'portrait' ? '세로형' : '가로형';

  return (
    <div className="flex w-full flex-col gap-4">
      {/* 타이틀 */}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-left text-2xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
          {sizeConfig.label} {MODE_OPTIONS.find((item) => item.key === modeKey)?.label}
        </h2>
        <span className="rounded-full bg-white/85 px-4 py-1.5 text-sm font-medium text-slate-600 ring-1 ring-slate-300/70">
          {orientationLabel} 디스플레이 {formatResolution(activeVariant.resolution)}
        </span>
      </div>

      {/* 모드 탭 */}
      <div className="flex flex-wrap gap-2">
        {MODE_OPTIONS.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={!isModeSupported(selectedSize, item.key)}
            onClick={() => {
              if (isModeSupported(selectedSize, item.key)) {
                onModeChange(item.key);
              }
            }}
            className={[
              'rounded-full px-4 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40',
              selectedMode === item.key
                ? 'bg-orange-500 text-white'
                : 'bg-white/70 text-slate-600 ring-1 ring-slate-300/70 hover:bg-white',
            ].join(' ')}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* 변종 탭 – 가로형 */}
      <div className="flex flex-wrap gap-2">
        {landscapeVariants.map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => onVariantChange(v.key)}
            className={[
              'rounded-full px-4 py-1.5 text-sm font-semibold transition',
              variantKey === v.key
                ? 'bg-slate-800 text-white'
                : 'bg-white/70 text-slate-600 ring-1 ring-slate-300/70 hover:bg-white',
            ].join(' ')}
          >
            {v.label}
          </button>
        ))}

        {/* 세로형 탭 (텍스트형 제외) */}
        {isPortraitSupported && portraitVariants.length > 0 && (
          <>
            <span className="self-center text-xs text-slate-400">|</span>
            {portraitVariants.map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => onVariantChange(v.key)}
                className={[
                  'rounded-full px-4 py-1.5 text-sm font-semibold transition',
                  variantKey === v.key
                    ? 'bg-slate-800 text-white'
                    : 'bg-white/70 text-slate-600 ring-1 ring-slate-300/70 hover:bg-white',
                ].join(' ')}
              >
                {v.label}
              </button>
            ))}
          </>
        )}
      </div>

      {/* 시안 선택 */}
      {(modeKey !== 'text' || activeVariant.orientation === 'landscape') && (
        <div className="flex flex-wrap gap-2">
          {SMALL_DESIGNS.filter((d) => modeKey !== 'text' || d.key !== 'design-3').map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => onSmallDesignChange(d.key)}
              className={[
                'rounded-full px-4 py-1.5 text-sm font-semibold transition',
                smallDesign === d.key
                  ? 'bg-orange-500 text-white'
                  : 'bg-white/70 text-slate-600 ring-1 ring-slate-300/70 hover:bg-white',
              ].join(' ')}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}

      {/* 선택된 전광판 표시 */}
      {modeKey === 'text' ? (
        <SmallTextMarquee
          resolution={activeVariant.resolution}
          orientation={activeVariant.orientation}
          design={smallDesign}
        />
      ) : activeVariant.orientation === 'portrait' ? (
        /* 세로형: 일방통행 → 신장대로 → 번영로 순환 */
        <div className="flex items-start">
          {portraitFrameIndex === 0 ? (
            <IlbangTonghaengCanvas resolution={portraitVariants[0].resolution} />
          ) : (
            <SignboardCanvas
              resolution={portraitVariants[portraitFrameIndex - 1].resolution}
              orientation={portraitVariants[portraitFrameIndex - 1].orientation}
              modeKey={modeKey}
              variantKey={portraitVariants[portraitFrameIndex - 1].key}
              smallDesign={smallDesign}
              statusOverrides={statusOverrides}
              paused={paused}
            />
          )}
        </div>
      ) : (
        <SignboardCanvas
          resolution={activeVariant.resolution}
          orientation={activeVariant.orientation}
          modeKey={modeKey}
          variantKey={activeVariant.key}
          smallDesign={smallDesign}
          statusOverrides={statusOverrides}
          paused={paused}
        />
      )}
    </div>
  );
}
