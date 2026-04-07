import SignboardCanvas from './SignboardCanvas';
import { MODE_OPTIONS, formatResolution, getAllowedVariants, getSizeConfig, isModeSupported } from './config';

/** large-1 경로형에서 선택 가능한 디자인 시안 */
const ROUTE_DESIGNS = [
  { key: 'route-1', label: '시안1' },
  { key: 'route-2', label: '시안2' },
];

/** 맵형 디자인 시안 */
const MAP_DESIGNS = [
  { key: 'map-1', label: '시안1' },
  { key: 'map-2', label: '시안2' },
  { key: 'map-3', label: '시안3' },
  { key: 'map-4', label: '시안4' },
];

export default function LargeSignboard({
  modeKey,
  expand = false,
  variantKey,
  onVariantChange,
  routeDesign,
  onRouteDesignChange,
  mapDesign,
  onMapDesignChange,
  selectedMode,
  onModeChange,
  selectedSize,
  statusOverrides,
  paused,
}) {
  const sizeConfig = getSizeConfig('large');
  const allowedVariants = getAllowedVariants('large', modeKey);
  const variant = allowedVariants.find((v) => v.key === variantKey) ?? allowedVariants[0];

  const showRouteDesigns = modeKey === 'route' && (variantKey === 'large-1' || variantKey === 'large-2');
  const showMapDesigns = modeKey === 'map';

  if (expand) {
    return (
      <SignboardCanvas
        resolution={variant.resolution}
        orientation={variant.orientation}
        modeKey={modeKey}
        variantKey={variant.key}
        routeDesign={routeDesign}
        mapDesign={mapDesign}
        statusOverrides={statusOverrides}
        paused={paused}
        fill
      />
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-left text-2xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
          {sizeConfig.label} {MODE_OPTIONS.find((item) => item.key === modeKey)?.label}
        </h2>
        <span className="rounded-full bg-white/85 px-4 py-1.5 text-sm font-medium text-slate-600 ring-1 ring-slate-300/70">
          {variant.label} 디스플레이 {formatResolution(variant.resolution)}
        </span>
      </div>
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
      <div className="flex flex-wrap gap-2">
        {allowedVariants.map((v) => (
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
      </div>
      {showMapDesigns && (
        <div className="flex flex-wrap gap-2">
          {MAP_DESIGNS.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => onMapDesignChange(d.key)}
              className={[
                'rounded-full px-4 py-1.5 text-sm font-semibold transition',
                mapDesign === d.key
                  ? 'bg-orange-500 text-white'
                  : 'bg-white/70 text-slate-600 ring-1 ring-slate-300/70 hover:bg-white',
              ].join(' ')}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}
      {showRouteDesigns && (
        <div className="flex flex-wrap gap-2">
          {ROUTE_DESIGNS.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => onRouteDesignChange(d.key)}
              className={[
                'rounded-full px-4 py-1.5 text-sm font-semibold transition',
                routeDesign === d.key
                  ? 'bg-orange-500 text-white'
                  : 'bg-white/70 text-slate-600 ring-1 ring-slate-300/70 hover:bg-white',
              ].join(' ')}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}
      <SignboardCanvas
        resolution={variant.resolution}
        orientation={variant.orientation}
        modeKey={modeKey}
        variantKey={variant.key}
        routeDesign={routeDesign}
        mapDesign={mapDesign}
        statusOverrides={statusOverrides}
        paused={paused}
      />
    </div>
  );
}
