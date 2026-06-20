/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Surah } from '../data/quranData';
import { MappingMode } from '../types';

interface WalkthroughProps {
  lat: number;
  lng: number;
  mode: MappingMode;
  surah: Surah;
  verseNumber: number;
  surahPercent: number;
  versePercent: number;
}

export default function Walkthrough({
  lat,
  lng,
  mode,
  surah,
  verseNumber,
  surahPercent,
  versePercent,
}: WalkthroughProps) {
  const isLonToSurah = mode === 'lon-to-surah';

  return (
    <div className="space-y-6" id="walkthrough-container">
      <div className="border-l-4 border-amber-500 pl-4 py-1">
        <h3 className="font-display text-base font-bold text-white uppercase tracking-wider">
          Mapping Explanation
        </h3>
        <p className="text-xs text-slate-500 font-mono mt-0.5 uppercase tracking-widest text-[9px]">
          Linear Interpolation Ratio formula
        </p>
      </div>

      <div className="space-y-4 text-sm text-slate-300">
        {/* Step 1: Mapping the Chapter */}
        <motion.div 
          key={`step-1-${mode}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#16191F]/65 border border-[#2D3139] rounded p-4 space-y-3"
          id="walkthrough-step-1"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500/80 font-mono">
              Step 1: Map Chapter
            </span>
            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[10px] font-bold uppercase tracking-wider rounded-full font-mono">
              {isLonToSurah ? 'Longitude' : 'Latitude'} ➔ Surah
            </span>
          </div>

          <p className="text-xs text-slate-350 leading-relaxed">
            We map the {isLonToSurah ? 'Longitude' : 'Latitude'} value of{' '}
            <strong className="font-mono text-white">
              {(isLonToSurah ? lng : lat).toFixed(6)}°
            </strong>{' '}
            from its natural range of{' '}
            <span className="font-mono text-amber-500/70">
              {isLonToSurah ? '[-180°, 180°]' : '[-90°, 90°]'}
            </span>{' '}
            onto a normalized percentage <strong className="font-mono text-amber-500">P</strong> between 0 and 100%.
          </p>

          <div className="my-3 py-3 bg-[#0F1218] rounded border border-[#2D3139] flex flex-col items-center justify-center font-mono text-xs text-slate-300 space-y-2">
            <div className="flex items-center space-x-2">
              <span>P =</span>
              <div className="flex flex-col items-center text-center">
                <span className="border-b border-[#2D3139] px-1 text-slate-400">
                  Coord - Min
                </span>
                <span>Max - Min</span>
              </div>
              <span>=</span>
              <div className="flex flex-col items-center text-center">
                <span className="border-b border-[#2D3139] px-1 text-slate-400">
                  {(isLonToSurah ? lng : lat).toFixed(4)} - ({isLonToSurah ? '-180' : '-90'})
                </span>
                <span>{isLonToSurah ? '360' : '180'}</span>
              </div>
            </div>
            <div className="text-amber-500 font-semibold border-t border-[#2D3139] pt-2 w-11/12 text-center">
              P = {(surahPercent * 100).toFixed(4)}%
            </div>
          </div>

          <p className="text-xs text-slate-355 leading-relaxed">
            Now, we apply this percentage to the <strong>114 Surahs</strong> of the Quran:
          </p>

          <div className="py-3 bg-[#0F1218] rounded border border-[#2D3139] flex flex-col items-center justify-center font-mono text-xs text-slate-300">
            <span className="text-slate-500">Index = ⌊P × 114⌋</span>
            <span className="font-semibold text-white mt-1 text-sm bg-[#16191F] px-3 py-1 border border-[#2D3139] rounded">
              ⌊{(surahPercent).toFixed(6)} × 114⌋ = {Math.floor(surahPercent * 114)}
            </span>
            <span className="text-xs text-amber-500 font-sans mt-2 tracking-wide">
              Selected Surah #{surah.number}: <span className="font-semibold">{surah.englishName}</span> ({surah.name})
            </span>
          </div>
        </motion.div>

        {/* Step 2: Mapping the Verse */}
        <motion.div 
          key={`step-2-${mode}-${surah.number}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-[#16191F]/65 border border-[#2D3139] rounded p-4 space-y-3"
          id="walkthrough-step-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500/80 font-mono">
              Step 2: Map Verse
            </span>
            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[10px] font-bold uppercase tracking-wider rounded-full font-mono">
              {isLonToSurah ? 'Latitude' : 'Longitude'} ➔ Verse
            </span>
          </div>

          <p className="text-xs text-slate-350 leading-relaxed">
            Since <strong className="text-amber-400">{surah.englishName}</strong> contains unique{' '}
            <strong className="text-white font-mono">{surah.numberOfAyahs} verses</strong>, we map the secondary coordinate of{' '}
            <strong className="font-mono text-white">
              {(isLonToSurah ? lat : lng).toFixed(6)}°
            </strong>{' '}
            from its range of{' '}
            <span className="font-mono text-amber-500/70">
              {isLonToSurah ? '[-90°, 90°]' : '[-180°, 180°]'}
            </span>{' '}
            onto a normalized percentage <strong className="font-mono text-amber-500">Q</strong>.
          </p>

          <div className="my-3 py-3 bg-[#0F1218] rounded border border-[#2D3139] flex flex-col items-center justify-center font-mono text-xs text-slate-300 space-y-2">
            <div className="flex items-center space-x-2">
              <span>Q =</span>
              <div className="flex flex-col items-center text-center">
                <span className="border-b border-[#2D3139] px-1 text-slate-400">
                  Coord - Min
                </span>
                <span>Max - Min</span>
              </div>
              <span>=</span>
              <div className="flex flex-col items-center text-center">
                <span className="border-b border-[#2D3139] px-1 text-slate-400">
                  {(isLonToSurah ? lat : lng).toFixed(4)} - ({isLonToSurah ? '-90' : '-180'})
                </span>
                <span>{isLonToSurah ? '180' : '360'}</span>
              </div>
            </div>
            <div className="text-amber-500 font-semibold border-t border-[#2D3139] pt-2 w-11/12 text-center">
              Q = {(versePercent * 100).toFixed(4)}%
            </div>
          </div>

          <p className="text-xs text-slate-355 leading-relaxed">
            We map percentage <strong className="font-mono text-amber-500">Q</strong> onto the{' '}
            <span className="font-mono text-white font-semibold">{surah.numberOfAyahs}</span> available verses:
          </p>

          <div className="py-3 bg-[#0F1218] rounded border border-[#2D3139] flex flex-col items-center justify-center font-mono text-xs text-slate-300">
            <span className="text-slate-500">Verse = ⌊Q × {surah.numberOfAyahs}⌋ + 1</span>
            <span className="font-semibold text-white mt-1 text-sm bg-[#16191F] px-3 py-1 border border-[#2D3139] rounded">
              ⌊{(versePercent).toFixed(6)} × {surah.numberOfAyahs}⌋ + 1 = {verseNumber}
            </span>
            <span className="text-[11px] text-amber-400 font-sans mt-2 tracking-wide">
              Selected Verse: <span className="font-bold text-white">Ayah {verseNumber}</span> of {surah.numberOfAyahs}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
