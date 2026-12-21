import type { GenderOption } from '../types';

export const GENDER_OPTIONS: GenderOption[] = [
  'male',
  'female',
  'other',
  'prefer_not_to_say',
];

export const NATIONALITY_CODES = [
  'TW',
  'HK',
  'MO',
  'CN',
  'JP',
  'KR',
  'SG',
  'MY',
  'VN',
  'US',
  'CA',
  'GB',
  'FR',
  'DE',
  'ES',
  'RU',
  'AU',
  'OTHER',
] as const;

export type NationalityCode = (typeof NATIONALITY_CODES)[number];
