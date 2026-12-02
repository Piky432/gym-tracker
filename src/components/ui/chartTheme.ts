/** Shared Recharts styling so every chart in the app looks the same. */
export const chart = {
  accent: '#a3e635',
  accentSoft: 'rgba(163, 230, 53, 0.35)',
  secondary: '#38bdf8',
  muted: '#a1a1aa',
  grid: '#2a2a30',
  tick: { fill: '#a1a1aa', fontSize: 11 },
  tooltip: {
    contentStyle: { background: '#1f1f23', border: '1px solid #2a2a30', borderRadius: 12, color: '#f4f4f5' },
    labelStyle: { color: '#a1a1aa' },
    itemStyle: { color: '#f4f4f5' },
  },
} as const;
