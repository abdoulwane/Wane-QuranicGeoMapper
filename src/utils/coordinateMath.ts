/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SURAHS, Surah } from '../data/quranData';
import { MappingMode } from '../types';

export interface CalculatedMapping {
  surah: Surah;
  verseNumber: number;
  surahPercent: number;
  versePercent: number;
  steps: {
    surahAxis: 'latitude' | 'longitude';
    surahCoord: number;
    surahPercent: number;
    verseAxis: 'latitude' | 'longitude';
    verseCoord: number;
    versePercent: number;
  };
}

export function normalizeAndClampLng(lng: number): { value: number; percent: number } {
  // Wrap longitude to [-180, 180]
  let wrapped = ((lng + 180) % 360);
  if (wrapped < 0) {
    wrapped += 360;
  }
  wrapped -= 180;
  const percent = (wrapped + 180) / 360;
  return { value: Number(wrapped.toFixed(6)), percent };
}

export function normalizeAndClampLat(lat: number): { value: number; percent: number } {
  // Clamp latitude to [-90, 90]
  const clamped = Math.max(-90, Math.min(90, lat));
  const percent = (clamped + 90) / 180;
  return { value: Number(clamped.toFixed(6)), percent };
}

export function calculateMapping(lat: number, lng: number, mode: MappingMode): CalculatedMapping {
  const normLat = normalizeAndClampLat(lat);
  const normLng = normalizeAndClampLng(lng);

  let surahAxis: 'latitude' | 'longitude';
  let surahCoord: number;
  let surahPercent: number;

  let verseAxis: 'latitude' | 'longitude';
  let verseCoord: number;
  let versePercent: number;

  if (mode === 'lon-to-surah') {
    surahAxis = 'longitude';
    surahCoord = normLng.value;
    surahPercent = normLng.percent;

    verseAxis = 'latitude';
    verseCoord = normLat.value;
    versePercent = normLat.percent;
  } else {
    surahAxis = 'latitude';
    surahCoord = normLat.value;
    surahPercent = normLat.percent;

    verseAxis = 'longitude';
    verseCoord = normLng.value;
    versePercent = normLng.percent;
  }

  // Calculate Surah index
  let surahIdx = Math.floor(surahPercent * 114);
  if (surahIdx >= 114) {
    surahIdx = 113;
  }
  if (surahIdx < 0) {
    surahIdx = 0;
  }
  const surah = SURAHS[surahIdx];

  // Calculate Verse index
  const numVerses = surah.numberOfAyahs;
  let verseIdx = Math.floor(versePercent * numVerses);
  if (verseIdx >= numVerses) {
    verseIdx = numVerses - 1;
  }
  if (verseIdx < 0) {
    verseIdx = 0;
  }
  const verseNumber = verseIdx + 1;

  return {
    surah,
    verseNumber,
    surahPercent,
    versePercent,
    steps: {
      surahAxis,
      surahCoord,
      surahPercent,
      verseAxis,
      verseCoord,
      versePercent
    }
  };
}
