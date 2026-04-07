export const SIZE_OPTIONS = [
  {
    key: 'large',
    label: '대형',
    title: '대형 전광판',
    variants: [
      { key: 'large-1', label: '홍천로 서동측', orientation: 'landscape', resolution: { width: 768, height: 448 } },
      { key: 'large-2', label: '홍천로 동서측', orientation: 'landscape', resolution: { width: 768, height: 448 } },
    ],
  },
  {
    key: 'medium',
    label: '중형',
    title: '중형 전광판',
    variants: [
      { key: 'medium-1', label: '마지기로 남북측', orientation: 'landscape', resolution: { width: 512, height: 320 } },
      { key: 'medium-2', label: '마지기로 북남측', orientation: 'landscape', resolution: { width: 512, height: 320 } },
      { key: 'medium-3', label: '꽃뫼로 서동측', orientation: 'landscape', resolution: { width: 512, height: 320 } },
    ],
  },
  {
    key: 'small',
    label: '소형',
    title: '소형 전광판',
    variants: [
      { key: 'small-1', label: '홍천로 5길', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-2', label: '홍천로 6길', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-3', label: '홍천로 7길', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-4', label: '홍천로 8길', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-5', label: '신장대로', orientation: 'portrait', resolution: { width: 84, height: 168 } },
      { key: 'small-6', label: '번영로', orientation: 'portrait', resolution: { width: 84, height: 168 } },
    ],
  },
];

export const MODE_OPTIONS = [
  { key: 'map', label: '맵형' },
  { key: 'route', label: '경로형' },
  { key: 'text', label: '텍스트형' },
];

export function getSizeConfig(sizeKey) {
  return SIZE_OPTIONS.find((item) => item.key === sizeKey) ?? SIZE_OPTIONS[1];
}

export function getAllowedVariants(sizeKey, modeKey) {
  const sizeConfig = getSizeConfig(sizeKey);

  if (sizeKey === 'large' && modeKey === 'text') {
    return sizeConfig.variants.filter((v) => v.key === 'large-1');
  }

  if (sizeKey === 'medium' && (modeKey === 'route' || modeKey === 'text')) {
    return sizeConfig.variants.filter((v) => v.key === 'medium-1');
  }

  if (sizeKey === 'small') {
    return sizeConfig.variants.filter((v) => v.key === 'small-1' || v.key === 'small-5');
  }

  return sizeConfig.variants;
}

export function isModeSupported(sizeKey, modeKey) {
  return getAllowedVariants(sizeKey, modeKey).length > 0;
}

export function getActiveMode(sizeKey, modeKey) {
  if (isModeSupported(sizeKey, modeKey)) {
    return modeKey;
  }

  return MODE_OPTIONS.find((item) => isModeSupported(sizeKey, item.key))?.key ?? 'text';
}

export function formatResolution({ width, height }) {
  return `${width} x ${height}`;
}
