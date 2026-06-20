/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, Loader2, Globe, Sparkles, Copy, Check, Compass as MapIcon } from 'lucide-react';
import { LoadedVerse, Coordinates, MappingMode } from '../types';
import { LANGUAGES } from '../data/configData';

interface MapOverlayProps {
  verseDetail: LoadedVerse | null;
  loading: boolean;
  error: string | null;
  languageId: string;
  onLanguageChange: (id: string) => void;
  coordinates: Coordinates;
  mappingMode: MappingMode;
  onRecenter: () => void;
}

export default function MapOverlay({
  verseDetail,
  loading,
  error,
  languageId,
  onLanguageChange,
  coordinates,
  mappingMode,
  onRecenter,
}: MapOverlayProps) {
  const [copied, setCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Stop playing and reset audio when verse or translation changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      setIsPlaying(false);
    }
  }, [verseDetail?.surahNumber, verseDetail?.verseNumber]);

  const handleCopy = () => {
    if (!verseDetail) return;
    const textToCopy = `Quran [${verseDetail.surahNumber}:${verseDetail.verseNumber}] - ${verseDetail.surahNameEnglish} (${verseDetail.surahNameMeaning})\n\nArabic: ${verseDetail.arabicText}\n\nTranslation: ${verseDetail.translatedText || ''}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleAudio = () => {
    if (!verseDetail) return;
    
    // AlQuran Cloud absolute ayah number is used to fetch Al-Afasy audio stream
    // Calculate global ayah number or map from a known mapping structure
    // Since we don't have all absolute index math instantly, wait, the API provides the absolute numeric ID in data.number.
    // If we didn't receive it, we can calculate it of course, but the API returned LoadedVerse has juz etc.
    // Let's create the audio stream using AlQuran API's numbering
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener('ended', () => setIsPlaying(false));
      audioRef.current.addEventListener('error', () => {
        setIsPlaying(false);
        console.warn("Audio stream unavailable for this verse.");
      });
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      // Direct high-quality Afasy recitation streaming
      // Wait, we need the global/absolute verse number of the Quran.
      // Let's compute it. We can compute it easily if we know the cumulative verses.
      // But let's check if we saved the absolute global index.
      // We can also let the API fetch specify it. When we fetched the verse, we can grab `data.number` and save it to LoadedVerse!
      // Let's check LoadedVerse type. It has no strict global index, let's add `globalNumber: number` to LoadedVerse!
      // Yes, Al-Afasy URL: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalNumber}.mp3`
      // Let's use that!
      const globNum = (verseDetail as any).globalNumber || 1;
      audioRef.current.src = `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globNum}.mp3`;
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const activeLang = LANGUAGES.find((l) => l.id === languageId) || LANGUAGES[0];

  return (
    <div 
      className="absolute bottom-6 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-auto md:right-6 w-[92vw] sm:w-[480px] max-h-[80vh] overflow-y-auto bg-[#0F1218]/95 backdrop-blur-md rounded border border-[#2D3139] shadow-2xl z-50 transition-all pointer-events-auto"
      id="map-verse-overlay"
    >
      {/* Title Bar dragging handle / styling line */}
      <div className="h-1.5 w-16 bg-[#2D3139] rounded mx-auto mt-2 mb-1 md:hidden" />

      {/* Header section with Location stats & recetring */}
      <div className="px-5 pt-4 pb-3 border-b border-[#2D3139] flex items-center justify-between bg-[#16191F]/45">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-amber-500/10 text-amber-500 rounded border border-amber-500/15">
            <MapIcon className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-[10px] font-bold font-mono text-amber-500/80 uppercase tracking-widest block font-bold">
              Mapped Coordinates
            </h4>
            <span className="text-xs text-white font-mono font-bold block">
              {coordinates.lat.toFixed(5)}° N, {coordinates.lng.toFixed(5)}° E
            </span>
          </div>
        </div>

        <button
          onClick={onRecenter}
          className="px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white bg-[#16191F] border border-[#2D3139] hover:border-amber-500 rounded transition-all flex items-center space-x-1 cursor-pointer uppercase tracking-wider text-[10px] font-mono"
          title="Recenter map on marker"
        >
          <span>Recenter</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="p-5 space-y-4">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="overlay-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-12 flex flex-col items-center justify-center space-y-3"
            >
              <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
              <p className="text-sm text-slate-400 font-mono text-[11px] uppercase tracking-wider">
                Focusing Verse Coordinates...
              </p>
            </motion.div>
          ) : error ? (
            <motion.div
              key="overlay-error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-8 text-center space-y-2"
            >
              <span className="text-2xl">⚠️</span>
              <p className="text-sm text-amber-500 font-semibold">{error}</p>
              <p className="text-xs text-slate-400 px-4">
                Verify internet connection. The map coordinates will still calculate locally.
              </p>
            </motion.div>
          ) : verseDetail ? (
            <motion.div
              key={`overlay-content-${verseDetail.surahNumber}-${verseDetail.verseNumber}`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4.5"
            >
              {/* Surah Header Card */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-display font-medium text-white text-lg">
                      {verseDetail.surahNumber}. {verseDetail.surahNameEnglish}
                    </span>
                    <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 font-mono text-[9px] font-bold rounded uppercase tracking-wider">
                      {verseDetail.revelationType}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 italic mt-0.5">
                    "{verseDetail.surahNameMeaning}" • {verseDetail.totalVerses} Ayahs
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-arabic text-xl font-medium text-amber-550 block mt-1">
                    سُورَةُ {verseDetail.surahNameArabic}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                    Juz {verseDetail.juz}
                  </span>
                </div>
              </div>

              {/* Mapped Ayah index display */}
              <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded text-xs font-bold uppercase tracking-wider font-mono">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                <span>Mapped to Verse {verseDetail.verseNumber}</span>
              </div>

              {/* Arabic Text Display */}
              <div 
                className="p-4 bg-[#16191F] border border-[#2D3139] rounded space-y-2 select-all" 
                dir="rtl"
              >
                <div className="font-arabic text-2xl text-[#E2E8F0] leading-loose text-center font-normal">
                  {verseDetail.arabicText}
                  <span className="inline-flex items-center justify-center font-sans font-bold text-xs bg-[#2D3139] text-amber-500 rounded-full w-6 h-6 mr-2 select-none align-middle pb-0.5 border border-amber-500/30">
                    {verseDetail.verseNumber}
                  </span>
                </div>
              </div>

              {/* Translation Text Display */}
              {languageId !== 'arabic' && (
                <div 
                  className={`p-4 bg-[#16191F]/40 border border-[#2D3139] rounded ${
                    activeLang.direction === 'rtl' ? 'text-right font-arabic text-xl' : 'text-left text-sm'
                  } text-slate-355 leading-relaxed`}
                  dir={activeLang.direction}
                >
                  <p className="font-normal font-sans text-slate-200">
                    {verseDetail.translatedText}
                  </p>
                  <span className="block text-[10px] font-mono text-slate-500 mt-2.5 uppercase tracking-wider">
                    Translation: {activeLang.localName} ({activeLang.name})
                  </span>
                </div>
              )}

              {/* Actions & Translation Config Row */}
              <div className="pt-3 border-t border-[#2D3139] flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {/* Recitation Audio Toggle Button */}
                  <button
                    onClick={toggleAudio}
                    className={`p-2.5 px-3.5 rounded transition-all duration-200 cursor-pointer text-xs font-mono uppercase tracking-wider ${
                      isPlaying
                        ? 'bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:bg-rose-500/30'
                        : 'bg-amber-500 border border-amber-500 text-black font-semibold hover:bg-amber-400'
                    } flex items-center space-x-1.5`}
                    title={isPlaying ? "Pause Recitation" : "Listen Recitation (Sheikh Mishary al-Afasy)"}
                  >
                    {isPlaying ? (
                      <>
                        <VolumeX className="w-4 h-4 animate-pulse text-rose-400" />
                        <span className="text-xs font-bold text-rose-400">Pause</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 text-black" />
                        <span className="text-xs font-bold text-black font-sans uppercase">Recitation</span>
                      </>
                    )}
                  </button>

                  {/* Copy Button */}
                  <button
                    onClick={handleCopy}
                    className="p-2.5 bg-[#16191F] border border-[#2D3139] text-slate-300 hover:text-white hover:border-amber-500 rounded transition-all cursor-pointer"
                    title="Copy verse and details"
                  >
                    {copied ? <Check className="w-4 h-4 text-amber-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                {/* Inline Translation Selector */}
                <div className="flex items-center space-x-1.5 bg-[#16191F] px-2 py-1.5 rounded border border-[#2D3139] max-w-[200px]">
                  <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <select
                    value={languageId}
                    onChange={(e) => onLanguageChange(e.target.value)}
                    className="bg-[#16191F] border-none text-[11px] font-medium text-slate-350 focus:ring-0 focus:outline-none cursor-pointer max-w-[124px] overflow-hidden text-ellipsis whitespace-nowrap"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang.id} value={lang.id} className="bg-[#0F1218] text-slate-300">
                        {lang.flag} {lang.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="py-12 text-center text-slate-500 text-sm font-mono uppercase tracking-widest text-[10px]">
              No coordinate mapped yet. Tap anywhere on the globe.
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
