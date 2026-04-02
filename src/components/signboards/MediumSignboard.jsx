import SignboardCanvas from './SignboardCanvas';
import { MODE_OPTIONS, formatResolution, getSizeConfig } from './config';

export default function MediumSignboard({ modeKey, expand = false, variantKey, onVariantChange }) {
  const sizeConfig = getSizeConfig('medium');
  const variant = sizeConfig.variants.find((v) => v.key === variantKey) ?? sizeConfig.variants[0];

  if (expand) {
    return (
      <SignboardCanvas
        resolution={variant.resolution}
        orientation={variant.orientation}
        modeKey={modeKey}
        variantKey={variant.key}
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
        {sizeConfig.variants.map((v) => (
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
      <SignboardCanvas
        resolution={variant.resolution}
        orientation={variant.orientation}
        modeKey={modeKey}
        variantKey={variant.key}
      />
    </div>
  );
}
