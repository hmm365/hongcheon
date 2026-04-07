import { useCallback, useEffect, useRef, useState } from 'react';
import SignboardCanvas, { SMALL_PORTRAIT_FRAMES, SMALL_LANDSCAPE_FRAMES } from './SignboardCanvas';
import SmallTextMarquee from './SmallTextMarquee';
import { MODE_OPTIONS, formatResolution, getAllowedVariants, getSizeConfig, isModeSupported } from './config';
import { drawIlbangTonghaeng } from './renderers/smallPortrait';
import { drawLandscapeIlbangD1, drawLandscapeIlbangD2 } from './renderers/smallLandscape';
import { svgToImage } from './svgUtils';
import goSvg from '../../assets/signboard/go.svg?raw';

/** 일방통행 캔버스 (라운딩 없음, 합성용) */
function IlbangTonghaengCanvasRaw({ resolution }) {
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

/** 가로형 일방통행 캔버스 */
function LandscapeIlbangCanvas({ resolution, design = 'design-1' }) {
  const canvasRef = useRef(null);
  const dpr = typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 1) : 1;

  const render = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (design === 'design-2') {
      let arrowImage = null;
      try {
        arrowImage = await svgToImage(goSvg, [{ from: 'black', to: '#FFFFFF' }]);
      } catch {
        /* 무시 */
      }
      drawLandscapeIlbangD2(ctx, canvas, { arrowImage });
    } else {
      drawLandscapeIlbangD1(ctx, canvas);
    }
  }, [design]);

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

const SMALL_DESIGNS = [
  { key: 'design-1', label: '시안1' },
  { key: 'design-2', label: '시안2' },
  { key: 'design-3', label: '시안3' },
];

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

  const allowedVariants = getAllowedVariants('small', modeKey);
  const landscapeVariants = allowedVariants.filter((v) => v.orientation === 'landscape');
  const portraitVariants = allowedVariants.filter((v) => v.orientation === 'portrait');

  const isPortraitSupported = true;
  const activeVariant = allowedVariants.find((v) => v.key === variantKey) ?? allowedVariants[0];

  // 프레임 순환: 0=일방통행, 1..n=주차장 프레임 (가로형/세로형 공통)
  const isPortrait = activeVariant.orientation === 'portrait';
  const frameKeys = isPortrait
    ? (SMALL_PORTRAIT_FRAMES[activeVariant.key] ?? [activeVariant.key])
    : (SMALL_LANDSCAPE_FRAMES[activeVariant.key] ?? [activeVariant.key]);
  const hasFrameCycle = frameKeys.length > 0 && modeKey === 'route' && smallDesign !== 'design-3';
  const frameCount = hasFrameCycle ? 1 + frameKeys.length : 1; // 일방통행(1) + 주차장 프레임
  const [frameIndex, setFrameIndex] = useState(0);

  const CYCLE_MS = 3000;

  useEffect(() => {
    if (!hasFrameCycle || modeKey === 'text' || paused) return undefined;
    setFrameIndex(0);
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frameCount);
    }, CYCLE_MS);
    return () => clearInterval(timer);
  }, [activeVariant.key, modeKey, frameCount, paused, hasFrameCycle]);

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
          {SMALL_DESIGNS.filter(
            (d) =>
              (modeKey !== 'text' || d.key !== 'design-3') &&
              (activeVariant.orientation !== 'portrait' || d.key !== 'design-3'),
          ).map((d) => (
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
      ) : hasFrameCycle ? (
        /* 경로형 프레임 순환: 일방통행 → 주차장 프레임들 */
        <div className="relative inline-block">
          {frameIndex === 0 ? (
            isPortrait ? (
              <IlbangTonghaengCanvasRaw resolution={activeVariant.resolution} />
            ) : (
              <LandscapeIlbangCanvas
                resolution={activeVariant.resolution}
                design={smallDesign}
              />
            )
          ) : (
            <SignboardCanvas
              resolution={activeVariant.resolution}
              orientation={activeVariant.orientation}
              modeKey={modeKey}
              variantKey={frameKeys[frameIndex - 1]}
              smallDesign={smallDesign}
              statusOverrides={statusOverrides}
              paused={paused}
            />
          )}
          {paused && frameCount > 1 && (
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2">
              <div className="flex items-center gap-1 rounded-full bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setFrameIndex((prev) => (prev - 1 + frameCount) % frameCount)}
                  className="rounded px-1.5 hover:bg-white/20"
                >
                  ◀
                </button>
                <span>
                  프레임 {frameIndex + 1}/{frameCount}
                </span>
                <button
                  type="button"
                  onClick={() => setFrameIndex((prev) => (prev + 1) % frameCount)}
                  className="rounded px-1.5 hover:bg-white/20"
                >
                  ▶
                </button>
              </div>
            </div>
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
