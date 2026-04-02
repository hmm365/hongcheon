import SignboardCanvas from './SignboardCanvas';
import { MODE_OPTIONS, formatResolution, getAllowedVariants, getSizeConfig } from './config';

export default function SmallSignboard({ modeKey }) {
  const sizeConfig = getSizeConfig('small');
  const variants = getAllowedVariants('small', modeKey);
  const variant = variants[0] ?? sizeConfig.variants[0];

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
      <SignboardCanvas
        resolution={variant.resolution}
        orientation={variant.orientation}
        modeKey={modeKey}
        variantKey={variant.key}
      />
    </div>
  );
}
