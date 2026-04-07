import { PARKING_LOTS } from './useSignboardData';

const STATUS_OPTIONS = [
  { key: 'auto', label: '자동', color: '#94a3b8' },
  { key: 'available', label: '여유', color: '#22c55e' },
  { key: 'crowded', label: '혼잡', color: '#f59e0b' },
  { key: 'full', label: '만차', color: '#ef4444' },
];

export default function ParkingStatusControls({ statusOverrides, onStatusOverrideChange }) {
  const handleChange = (lotId, status) => {
    const next = { ...statusOverrides };
    if (status === 'auto') {
      delete next[lotId];
    } else {
      next[lotId] = status;
    }
    onStatusOverrideChange(next);
  };

  const handleAllChange = (status) => {
    if (status === 'auto') {
      onStatusOverrideChange({});
      return;
    }
    const next = {};
    PARKING_LOTS.forEach((lot) => {
      next[lot.id] = status;
    });
    onStatusOverrideChange(next);
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-white/60 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-700">주차장 상태 조절</h3>
        <div className="flex gap-1">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => handleAllChange(opt.key)}
              className="rounded-full px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-300/70 transition hover:bg-slate-100"
            >
              전체 {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-2">
        {PARKING_LOTS.map((lot) => {
          const current = statusOverrides[lot.id] ?? 'auto';
          return (
            <div
              key={lot.id}
              className="flex items-center gap-2"
            >
              <span className="min-w-[140px] text-xs font-medium text-slate-600">{lot.name}</span>
              <div className="flex gap-1">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleChange(lot.id, opt.key)}
                    className={[
                      'rounded-full px-3 py-1 text-xs font-semibold transition',
                      current === opt.key
                        ? 'text-white shadow-sm'
                        : 'bg-white/70 text-slate-500 ring-1 ring-slate-300/70 hover:bg-white',
                    ].join(' ')}
                    style={current === opt.key ? { backgroundColor: opt.color } : undefined}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
