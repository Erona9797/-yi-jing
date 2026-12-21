import type { TimeControlId } from '../types';

export interface TimeControlPreset {
  id: TimeControlId;
  minutes: number;
  baseSeconds: number;
  incrementSeconds: number;
  shortLabel: string;
  labelKey: string;
  defaultLabel: string;
  subKey: string;
  defaultSub: string;
}

export const DEFAULT_TIME_CONTROL_ID: TimeControlId = '15+5';

export const TIME_CONTROL_PRESETS: TimeControlPreset[] = [
  {
    id: '5+0',
    minutes: 5,
    baseSeconds: 5 * 60,
    incrementSeconds: 0,
    shortLabel: '5+0',
    labelKey: 'timeControl.m5',
    defaultLabel: '5 分鐘',
    subKey: 'timeControl.noIncrement',
    defaultSub: '無加秒',
  },
  {
    id: '10+0',
    minutes: 10,
    baseSeconds: 10 * 60,
    incrementSeconds: 0,
    shortLabel: '10+0',
    labelKey: 'timeControl.m10',
    defaultLabel: '10 分鐘',
    subKey: 'timeControl.noIncrement',
    defaultSub: '無加秒',
  },
  {
    id: '15+5',
    minutes: 15,
    baseSeconds: 15 * 60,
    incrementSeconds: 5,
    shortLabel: '15+5',
    labelKey: 'timeControl.m15',
    defaultLabel: '15 分鐘',
    subKey: 'timeControl.inc5',
    defaultSub: '每步 +5 秒',
  },
  {
    id: '20+10',
    minutes: 20,
    baseSeconds: 20 * 60,
    incrementSeconds: 10,
    shortLabel: '20+10',
    labelKey: 'timeControl.m20',
    defaultLabel: '20 分鐘',
    subKey: 'timeControl.inc10',
    defaultSub: '每步 +10 秒',
  },
];

export function getTimeControlPreset(id?: TimeControlId): TimeControlPreset {
  return (
    TIME_CONTROL_PRESETS.find((p) => p.id === id) ??
    TIME_CONTROL_PRESETS.find((p) => p.id === DEFAULT_TIME_CONTROL_ID)!
  );
}
