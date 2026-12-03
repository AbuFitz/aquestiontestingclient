export const CLOCK_PRESETS = [
  { key: 'start', label: 'Thu 3 Dec, 09:30 (start of the demo)', iso: '2026-12-03T09:30:00Z' },
  { key: 'noon', label: 'Thu 3 Dec, 12:00', iso: '2026-12-03T12:00:00Z' },
  { key: 'fri-morning', label: 'Fri 4 Dec, 09:30 (Casey’s 11:00 is inside 2 h)', iso: '2026-12-04T09:30:00Z' },
  { key: 'fri-12', label: 'Fri 4 Dec, 12:30 (booking at 14:00 is inside 2 h)', iso: '2026-12-04T12:30:00Z' },
  { key: 'fri-after', label: 'Fri 4 Dec, 14:30 (after the 14:00 slot)', iso: '2026-12-04T14:30:00Z' },
] as const;

