/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageOption, PresetLocation } from '../types';

export const LANGUAGES: LanguageOption[] = [
  { id: 'en.sahih', name: 'English', localName: 'Sahih International', flag: '🇬🇧', direction: 'ltr' },
  { id: 'en.asad', name: 'English', localName: 'Muhammad Asad', flag: '🇺🇸', direction: 'ltr' },
  { id: 'fr.hamidullah', name: 'French', localName: 'Muhammad Hamidullah', flag: '🇫🇷', direction: 'ltr' },
  { id: 'id.indonesian', name: 'Indonesian', localName: 'Bahasa Indonesia', flag: '🇮🇩', direction: 'ltr' },
  { id: 'ur.ahmedali', name: 'Urdu', localName: 'Ahmed Ali', flag: '🇵🇰', direction: 'rtl' },
  { id: 'es.cortes', name: 'Spanish', localName: 'Julio Cortes', flag: '🇪🇸', direction: 'ltr' },
  { id: 'tr.yazir', name: 'Turkish', localName: 'Elmalili Hamdi Yazir', flag: '🇹🇷', direction: 'ltr' },
  { id: 'de.aburida', name: 'German', localName: 'Abu Rida', flag: '🇩🇪', direction: 'ltr' },
  { id: 'ru.kuliev', name: 'Russian', localName: 'Elmir Kuliev', flag: '🇷🇺', direction: 'ltr' },
  { id: 'arabic', name: 'Arabic Only', localName: 'العربية', flag: '🇸🇦', direction: 'rtl' }
];

export const PRESET_LOCATIONS: PresetLocation[] = [
  {
    id: 'kaaba',
    name: "Al-Masjid al-Haram",
    description: "Mecca, Saudi Arabia (The Kaaba)",
    lat: 21.4225,
    lng: 39.8262
  },
  {
    id: 'prophet_mosque',
    name: "Al-Masjid an-Nabawi",
    description: "Medina, Saudi Arabia",
    lat: 24.4672,
    lng: 39.6111
  },
  {
    id: 'alaqsa',
    name: "Al-Aqsa Mosque",
    description: "Jerusalem",
    lat: 31.7780,
    lng: 35.2354
  },
  {
    id: 'sina',
    name: "Mount Sinai",
    description: "Sinai Peninsula, Egypt",
    lat: 28.5392,
    lng: 33.9750
  },
  {
    id: 'djenne',
    name: "Great Mosque of Djenné",
    description: "Djenné, Mali",
    lat: 13.9114,
    lng: -4.5552
  },
  {
    id: 'alhambra',
    name: "The Alhambra",
    description: "Granada, Andalucia, Spain",
    lat: 37.1773,
    lng: -3.5899
  },
  {
    id: 'tajmahal',
    name: "Taj Mahal",
    description: "Agra, Uttar Pradesh, India",
    lat: 27.1751,
    lng: 78.0421
  }
];
