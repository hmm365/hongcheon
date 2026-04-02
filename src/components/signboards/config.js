export const SIZE_OPTIONS = [
  {
    key: 'small',
    label: '소형',
    title: '소형 전광판',
    variants: [
      { key: 'small-1', label: '소1', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-2', label: '소2', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-3', label: '소3', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-4', label: '소4', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-5', label: '소5', orientation: 'landscape', resolution: { width: 168, height: 84 } },
      { key: 'small-6', label: '소6', orientation: 'portrait', resolution: { width: 84, height: 168 } },
    ],
  },
  {
    key: 'medium',
    label: '중형',
    title: '중형 전광판',
    variants: [
      { key: 'medium-1', label: '중1', orientation: 'landscape', resolution: { width: 512, height: 320 } },
      { key: 'medium-2', label: '중2', orientation: 'landscape', resolution: { width: 512, height: 320 } },
    ],
  },
  {
    key: 'large',
    label: '대형',
    title: '대형 전광판',
    variants: [
      { key: 'large-1', label: '대1', orientation: 'landscape', resolution: { width: 768, height: 448 } },
      { key: 'large-2', label: '대2', orientation: 'landscape', resolution: { width: 768, height: 448 } },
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

  if (sizeKey === 'small' && modeKey === 'map') {
    return [];
  }

  if (sizeKey === 'small' && modeKey === 'route') {
    return sizeConfig.variants.filter((variant) => variant.orientation === 'portrait');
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
