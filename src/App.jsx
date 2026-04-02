import { useEffect, useMemo, useState } from 'react';
import LargeSignboard from './components/signboards/LargeSignboard';
import MediumSignboard from './components/signboards/MediumSignboard';
import SmallSignboard from './components/signboards/SmallSignboard';
import {
  MODE_OPTIONS,
  SIZE_OPTIONS,
  getActiveMode,
  getSizeConfig,
  isModeSupported,
} from './components/signboards/config';

function App() {
  const [selectedSize, setSelectedSize] = useState('medium');
  const [selectedMode, setSelectedMode] = useState('map');
  const [isPreviewExpanded, setIsPreviewExpanded] = useState(false);

  const sizeConfig = getSizeConfig(selectedSize);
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
    if (selectedSize === 'large') {
      return <LargeSignboard modeKey={activeMode} />;
    }

    if (selectedSize === 'small') {
      return <SmallSignboard modeKey={activeMode} />;
    }

    return <MediumSignboard modeKey={activeMode} />;
  }, [activeMode, selectedSize]);

  return (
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
          className="flex items-start justify-center rounded-3xl border border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.72),rgba(248,244,237,0.94))] p-4 md:p-8"
          style={{ minHeight: 420 }}
        >
          <div
            className="flex w-full flex-col items-start gap-4"
            style={{ maxWidth: 820 }}
          >
            <div className="flex w-full items-center justify-between gap-4">
              <span className="rounded-full bg-white/80 px-4 py-1.5 text-sm font-medium text-slate-600 ring-1 ring-slate-300/70">
                {sizeConfig.title}
              </span>
              <button
                type="button"
                onClick={() => setIsPreviewExpanded(true)}
                className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                전체보기
              </button>
            </div>

            <div
              className={
                isPreviewExpanded
                  ? 'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/78 p-4 md:p-8'
                  : ''
              }
              role={isPreviewExpanded ? 'dialog' : undefined}
              aria-modal={isPreviewExpanded || undefined}
              aria-label={isPreviewExpanded ? '전광판 전체보기' : undefined}
            >
              <div
                className={
                  isPreviewExpanded
                    ? 'relative flex h-full w-full items-center justify-center overflow-auto rounded-4xl border border-white/10 bg-[linear-gradient(180deg,rgba(16,23,37,0.96),rgba(7,12,21,0.98))] p-6 md:p-10'
                    : ''
                }
              >
                {isPreviewExpanded ? (
                  <button
                    type="button"
                    onClick={() => setIsPreviewExpanded(false)}
                    className="absolute right-4 top-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 md:right-6 md:top-6"
                  >
                    닫기
                  </button>
                ) : null}

                <div className={isPreviewExpanded ? 'flex w-full max-w-[1400px] flex-col items-start gap-4' : ''}>
                  {preview}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default App;
