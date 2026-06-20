/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MappingMode = 'lon-to-surah' | 'lat-to-surah';

export interface LanguageOption {
  id: string;
  name: string;
  localName: string;
  flag: string;
  direction: 'ltr' | 'rtl';
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface LoadedVerse {
  surahNumber: number;
  verseNumber: number;
  arabicText: string;
  translatedText: string;
  surahNameArabic: string;
  surahNameEnglish: string;
  surahNameMeaning: string;
  totalVerses: number;
  juz: number;
  revelationType: string;
}

export interface PresetLocation {
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
}
