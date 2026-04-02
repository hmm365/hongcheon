import { useEffect, useMemo, useState } from 'react';
import LargeSignboard from './components/signboards/LargeSignboard';
import MediumSignboard from './components/signboards/MediumSignboard';
import SmallSignboard from './components/signboards/SmallSignboard';
import { MODE_OPTIONS, SIZE_OPTIONS, getActiveMode, isModeSupported } from './components/signboards/config';

function App() {
  const [selectedSize, setSelectedSize] = useState('large');
  const [selectedMode, setSelectedMode] = useState('map');
  const [isPreviewExpanded, setIsPreviewExpanded] = useState(false);
  const [largeVariantKey, setLargeVariantKey] = useState('large-1');
  const [mediumVariantKey, setMediumVariantKey] = useState('medium-1');
  const [routeDesign, setRouteDesign] = useState('route-1');
  const [mapDesign, setMapDesign] = useState('map-1');
  const [smallDesign, setSmallDesign] = useState('design-1');
  const [smallVariantKey, setSmallVariantKey] = useState('small-1');

  const activeMode = getActiveMode(selectedSize, selectedMode);

  useEffect(() => {
    if (!isPreviewExpanded) {
      return undefined;
    }

    const originalOverflow = document.body.style.overflow;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsPreviewExpanded(false);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPreviewExpanded]);

  const preview = useMemo(() => {
    const props = { modeKey: activeMode, expand: isPreviewExpanded };
    if (selectedSize === 'large') {
      return (
        <LargeSignboard
          {...props}
          variantKey={largeVariantKey}
          onVariantChange={setLargeVariantKey}
          routeDesign={routeDesign}
          onRouteDesignChange={setRouteDesign}
          mapDesign={mapDesign}
          onMapDesignChange={setMapDesign}
        />
      );
    }
    if (selectedSize === 'small') {
      return (
        <SmallSignboard
          {...props}
          smallDesign={smallDesign}
          onSmallDesignChange={setSmallDesign}
          variantKey={smallVariantKey}
          onVariantChange={setSmallVariantKey}
        />
      );
    }
    return (
      <MediumSignboard
        {...props}
        variantKey={mediumVariantKey}
        onVariantChange={setMediumVariantKey}
      />
    );
  }, [
    activeMode,
    selectedSize,
    isPreviewExpanded,
    largeVariantKey,
    mediumVariantKey,
    routeDesign,
    mapDesign,
    smallDesign,
    smallVariantKey,
  ]);

  return (
    <>
      {/* ── 전체보기 오버레이 ─────────────────────────────────── */}
      {isPreviewExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black"
          role="dialog"
          aria-modal="true"
          aria-label="전광판 전체보기"
        >
          <div className="rounded-xl ring-4 ring-white">{preview}</div>
          <button
            type="button"
            onClick={() => setIsPreviewExpanded(false)}
            className="absolute right-4 top-4 z-10 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
          >
            ✕ 닫기
          </button>
        </div>
      )}
      {/* ── 메인 페이지 ───────────────────────────────────────── */}
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(255,145,0,0.18),transparent_28%),linear-gradient(180deg,#f6f1e7_0%,#ece3d4_100%)] px-4 py-8 text-slate-900">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 rounded-3xl border border-white/40 bg-white/45 p-5 shadow-[0_24px_80px_rgba(36,28,20,0.12)] backdrop-blur-xl md:p-8">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              {SIZE_OPTIONS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setSelectedSize(item.key);
                    setSelectedMode(getActiveMode(item.key, selectedMode));
                  }}
                  className={[
                    'rounded-full px-5 py-2.5 text-sm font-semibold transition',
                    selectedSize === item.key
                      ? 'bg-slate-950 text-white shadow-[0_10px_30px_rgba(15,23,42,0.25)]'
                      : 'bg-white/80 text-slate-700 ring-1 ring-slate-300/80 hover:bg-white',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              {MODE_OPTIONS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  disabled={!isModeSupported(selectedSize, item.key)}
                  onClick={() => {
                    if (isModeSupported(selectedSize, item.key)) {
                      setSelectedMode(item.key);
                    }
                  }}
                  className={[
                    'rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40',
                    activeMode === item.key
                      ? 'bg-orange-500 text-white shadow-[0_10px_30px_rgba(249,115,22,0.3)]'
                      : 'bg-white/80 text-slate-700 ring-1 ring-slate-300/80 hover:bg-white',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className="flex flex-col items-center gap-4 rounded-3xl border border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.72),rgba(248,244,237,0.94))] p-4 md:p-8"
            style={{ minHeight: 420 }}
          >
            <div
              className="w-full"
              style={{ maxWidth: 820 }}
            >
              {preview}
            </div>
            <button
              type="button"
              onClick={() => setIsPreviewExpanded(true)}
              className="self-center rounded-full bg-slate-800/80 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              전체보기 ↗
            </button>
          </div>
        </div>
      </main>
    </>
  );
}

export default App;
