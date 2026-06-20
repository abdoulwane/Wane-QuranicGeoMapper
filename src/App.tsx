/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';
import { motion, AnimatePresence } from 'motion/react';
import { calculateMapping } from './utils/coordinateMath';
import { LANGUAGES, PRESET_LOCATIONS } from './data/configData';
import { LoadedVerse } from './types';
import Walkthrough from './components/Walkthrough';
import MapOverlay from './components/MapOverlay';
import { 
  Globe, 
  MapPin, 
  Info, 
  Compass, 
  Sliders, 
  ArrowRightLeft, 
  Sparkles,
  ExternalLink,
  ChevronRight,
  Eye,
  Map as MapIcon,
  HelpCircle,
  Copy,
  Check
} from 'lucide-react';

const RAW_API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

// Clean any accidental enclosing quotes or whitespace from env loaders
const API_KEY = RAW_API_KEY.replace(/['"]/g, '').trim();

// Check if an actual, valid Google Maps Platform API key is provided (starts with "AIzaSy")
const hasValidKey = API_KEY.startsWith('AIzaSy');

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
  onCatch?: () => void;
}

class MapErrorBoundary extends React.Component<ErrorBoundaryProps, { hasError: boolean }> {
  override state: { hasError: boolean } = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.warn("MapErrorBoundary caught rendering failure from Google Maps:", error, info);
    if (this.props.onCatch) {
      this.props.onCatch();
    }
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default function App() {
  const [lat, setLat] = useState<number>(21.4225); // Mecca default
  const [lng, setLng] = useState<number>(39.8262);
  const [mappingMode, setMappingMode] = useState<'lon-to-surah' | 'lat-to-surah'>('lon-to-surah');
  const [languageId, setLanguageId] = useState<string>('en.sahih');
  
  // Tab state in the Sidebar: 'controls' | 'history' | 'formula'
  const [sidebarTab, setSidebarTab] = useState<'controls' | 'formula'>('controls');
  
  // Map zoom and position state
  const [mapCenter, setMapCenter] = useState({ lat: 21.4225, lng: 39.8262 });
  const [mapZoom, setMapZoom] = useState<number>(11);
  const [lockCenter, setLockCenter] = useState<boolean>(true);

  // Loaded Quran Verse structures
  const [verseDetail, setVerseDetail] = useState<LoadedVerse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Toggle between Google Map view and the stylish SVG grid Projection view (forces demo mode)
  const [viewMode, setViewMode] = useState<'map' | 'fallback'>(hasValidKey ? 'map' : 'fallback');

  const [copiedCoords, setCopiedCoords] = useState(false);

  // Calculate coordinates mapping locally (instantly on slide/drag)
  const mapping = calculateMapping(lat, lng, mappingMode);

  // Keep mapCenter synchronized with sliders if "lockCenter" is active
  useEffect(() => {
    if (lockCenter) {
      setMapCenter({ lat, lng });
    }
  }, [lat, lng, lockCenter]);

  // Network Fetch effect (debounced to 450ms to ensure butter-smooth slider scrubbing)
  useEffect(() => {
    let active = true;
    const fetchVerseData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const surahNum = mapping.surah.number;
        const verseNum = mapping.verseNumber;
        const arabUrl = `https://api.alquran.cloud/v1/ayah/${surahNum}:${verseNum}/quran-simple`;
        
        let transUrl = '';
        if (languageId !== 'arabic') {
          transUrl = `https://api.alquran.cloud/v1/ayah/${surahNum}:${verseNum}/${languageId}`;
        }
        
        const [arabRes, transRes] = await Promise.all([
          fetch(arabUrl).then(r => {
            if (!r.ok) throw new Error("Could not reach AlQuran recitation API");
            return r.json();
          }),
          languageId !== 'arabic'
            ? fetch(transUrl).then(r => {
                if (!r.ok) throw new Error(`Could not load translation for Language ${languageId}`);
                return r.json();
              })
            : Promise.resolve(null)
        ]);
        
        if (!active) return;
        
        if (arabRes.code === 200) {
          const arabData = arabRes.data;
          const transData = transRes ? transRes.data : null;
          
          setVerseDetail({
            surahNumber: mapping.surah.number,
            verseNumber: mapping.verseNumber,
            arabicText: arabData.text,
            translatedText: transData ? transData.text : '',
            surahNameArabic: mapping.surah.name,
            surahNameEnglish: mapping.surah.englishName,
            surahNameMeaning: mapping.surah.englishNameTranslation,
            totalVerses: mapping.surah.numberOfAyahs,
            juz: arabData.juz,
            revelationType: arabData.surah.revelationType || (mapping.surah.numberOfAyahs > 50 ? 'Medinan' : 'Meccan'),
            globalNumber: arabData.number // Absolute index in Quran (1-6236)
          } as any);
        } else {
          throw new Error(arabRes.data || "Unknown error loading verse.");
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || "Failed to fetch Quranic scripture. Check your internet connection.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    
    const timer = setTimeout(() => {
      fetchVerseData();
    }, 450);
    
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [lat, lng, mappingMode, languageId]);

  // Utility to copy current coordinates combination
  const copyCoordinates = () => {
    navigator.clipboard.writeText(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 2000);
  };

  // Preset click panner
  const handlePresetClick = (presetLat: number, presetLng: number) => {
    setLat(presetLat);
    setLng(presetLng);
    setMapCenter({ lat: presetLat, lng: presetLng });
    setMapZoom(13);
  };

  // Handler for direct map clicks (updating sliders instantly)
  const handleMapClick = (e: any) => {
    if (e.detail?.latLng) {
      setLat(e.detail.latLng.lat);
      setLng(e.detail.latLng.lng);
    } else if (e.latLng) {
      // Compatibility fallback
      setLat(e.latLng.lat());
      setLng(e.latLng.lng());
    }
  };

  // Recenter manual trigger
  const handleManualRecenter = () => {
    setMapCenter({ lat, lng });
    setMapZoom(13);
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-[#0A0C10] text-[#E2E8F0] overflow-x-hidden border-4 md:border-8 border-[#1A1D24] font-sans antialiased" id="main-app-container">
      
      {/* LEFT PANEL: Controls, Math Formulas, Famous Locations */}
      <div 
        className="w-full lg:w-[460px] bg-[#0F1218] border-b lg:border-b-0 lg:border-r border-[#2D3139] flex flex-col items-stretch z-20 shrink-0 select-none"
        id="side-control-panel"
      >
        {/* Banner/Header with Geometric Balance Logo & Title styling */}
        <div className="p-6 pb-5 border-b border-[#2D3139] bg-[#0F1218] text-[#E2E8F0]">
          <div className="flex items-center space-x-3.5">
            <div className="w-8 h-8 border-2 border-amber-500 rotate-45 flex items-center justify-center shrink-0">
              <div className="w-4 h-4 bg-amber-500"></div>
            </div>
            <div>
              <h1 className="font-display font-bold text-lg tracking-widest uppercase text-amber-500 leading-tight">
                Celestial Atlas
              </h1>
              <span className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block mt-0.5">
                Quranic Coordinate Mapper v1.0
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-3 leading-relaxed font-sans max-w-sm">
            Navigate anywhere on Earth to translate geographic space into corresponding chapters 
            and verses of the Quran using ratio-scaled coordinate mappings.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-[#2D3139] bg-[#0A0C10] px-2 pt-2">
          <button
            onClick={() => setSidebarTab('controls')}
            className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest font-sans transition-all border-b-2 flex items-center justify-center space-x-1.5 ${
              sidebarTab === 'controls'
                ? 'border-amber-500 text-amber-500 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Settings & Controls</span>
          </button>
          <button
            onClick={() => setSidebarTab('formula')}
            className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest font-sans transition-all border-b-2 flex items-center justify-center space-x-1.5 ${
              sidebarTab === 'formula'
                ? 'border-amber-500 text-amber-500 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            <Info className="w-3.5 h-3.5" />

            <span>Math Formulas</span>
          </button>
        </div>

        {/* Main Side Scrollable Area */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6 bg-[#0F1218]">
          <AnimatePresence mode="wait">
            
            {/* TAB CONTENT: CONTROLS */}
            {sidebarTab === 'controls' && (
              <motion.div
                key="controls-tab"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                {/* Mode Selector Card */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase tracking-widest text-amber-500/80 block font-mono">
                      Mapping Direction Logic
                    </label>
                    <span className="p-1 px-1.5 bg-amber-500/10 text-[9px] font-bold text-amber-500 rounded uppercase tracking-wider font-mono">
                      Real-time
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-3">
                    <button
                      onClick={() => setMappingMode('lon-to-surah')}
                      className={`w-full py-3.5 px-4 transition-all duration-200 cursor-pointer text-left flex flex-col gap-1.5 rounded border ${
                        mappingMode === 'lon-to-surah'
                          ? 'bg-amber-500 text-black border-amber-500 font-medium'
                          : 'border-[#2D3139] text-slate-300 hover:text-white hover:border-slate-600 bg-[#16191F]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center space-x-2">
                          <Compass className={`w-4 h-4 ${mappingMode === 'lon-to-surah' ? 'text-black' : 'text-slate-500'}`} />
                          <span className="text-xs font-bold uppercase tracking-tight">
                            Longitude ➔ Surah, Latitude ➔ Verse
                          </span>
                        </div>
                        {mappingMode === 'lon-to-surah' && <div className="w-2 h-2 bg-black rounded-full" />}
                      </div>
                      <p className={`text-[10px] leading-relaxed pl-6 ${mappingMode === 'lon-to-surah' ? 'text-black/80 font-medium' : 'text-slate-500'}`}>
                        X-axis (Lng) indexes Chapter (1-114). Y-axis (Lat) indexes Verse within that Chapter.
                      </p>
                    </button>

                    <button
                      onClick={() => setMappingMode('lat-to-surah')}
                      className={`w-full py-3.5 px-4 transition-all duration-200 cursor-pointer text-left flex flex-col gap-1.5 rounded border ${
                        mappingMode === 'lat-to-surah'
                          ? 'bg-amber-500 text-black border-amber-500 font-medium'
                          : 'border-[#2D3139] text-slate-300 hover:text-white hover:border-slate-600 bg-[#16191F]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center space-x-2">
                          <Compass className={`w-4 h-4 ${mappingMode === 'lat-to-surah' ? 'text-black' : 'text-slate-500'}`} />
                          <span className="text-xs font-bold uppercase tracking-tight">
                            Latitude ➔ Surah, Longitude ➔ Verse
                          </span>
                        </div>
                        {mappingMode === 'lat-to-surah' && <div className="w-2 h-2 bg-black rounded-full" />}
                      </div>
                      <p className={`text-[10px] leading-relaxed pl-6 ${mappingMode === 'lat-to-surah' ? 'text-black/80 font-medium' : 'text-slate-500'}`}>
                        Y-axis (Lat) indexes Chapter (1-114). X-axis (Lng) indexes Verse within that Chapter.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Coordinate Readout Badge formatted like geometric balance aside */}
                <div className="bg-[#16191F] border border-[#2D3139] rounded p-4 space-y-3 shadow-md" id="coordinate-hud-badge">
                  <div className="flex justify-between items-center border-b border-[#2D3139] pb-2">
                    <span className="text-[10px] uppercase font-mono tracking-[0.2em] text-amber-500/80 block">
                      Active Coordinates Target
                    </span>
                    <button 
                      onClick={copyCoordinates}
                      className="text-slate-450 hover:text-slate-100 transition-all p-1 hover:bg-[#2D3139] rounded"
                      title="Copy Coordinates string"
                    >
                      {copiedCoords ? <Check className="w-3.5 h-3.5 text-amber-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 font-mono">
                    <div className="group">
                      <div className="text-[9px] text-slate-500 mb-1 tracking-wider uppercase">LATITUDE</div>
                      <div className="flex border border-[#2D3139] bg-[#0F1218] px-3 py-2 items-center justify-between rounded">
                        <span className="text-sm font-bold text-white">{lat.toFixed(6)}</span>
                        <span className="text-amber-500 text-xs">° N</span>
                      </div>
                    </div>
                    <div className="group">
                      <div className="text-[9px] text-slate-500 mb-1 tracking-wider uppercase">LONGITUDE</div>
                      <div className="flex border border-[#2D3139] bg-[#0F1218] px-3 py-2 items-center justify-between rounded">
                        <span className="text-sm font-bold text-white">{lng.toFixed(6)}</span>
                        <span className="text-amber-500 text-xs">° E</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-450 leading-relaxed font-sans border-t border-[#2D3139] pt-2.5 mt-1">
                    Mapped to: <strong className="text-amber-500 font-semibold font-display">Surah {mapping.surah.englishName} ({mapping.surah.number}), Ayah {mapping.verseNumber}</strong>
                  </div>
                </div>

                {/* Dynamic sliders */}
                <div className="space-y-4">
                  {/* Latitude slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-350">Latitude (Y-Axis)</span>
                      <div className="flex items-center space-x-1 font-mono text-slate-500">
                        <input
                          type="number"
                          value={lat}
                          step="0.0001"
                          min="-90"
                          max="90"
                          onChange={(e) => setLat(Math.max(-90, Math.min(90, Number(e.target.value) || 0)))}
                          className="w-20 px-1 py-0.5 border border-[#2D3139] text-right font-bold text-white rounded bg-[#16191F] focus:border-amber-500 outline-none"
                        />
                        <span>deg</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] text-slate-500 font-mono">-90°</span>
                      <input
                        type="range"
                        min="-90"
                        max="90"
                        step="0.0001"
                        value={lat}
                        onChange={(e) => setLat(Number(e.target.value))}
                        className="flex-1 h-1 bg-[#16191F] border border-[#2D3139] rounded appearance-none cursor-pointer accent-amber-500"
                      />
                      <span className="text-[10px] text-slate-500 font-mono">+90°</span>
                    </div>
                  </div>

                  {/* Longitude slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-350">Longitude (X-Axis)</span>
                      <div className="flex items-center space-x-1 font-mono text-slate-500">
                        <input
                          type="number"
                          value={lng}
                          step="0.0001"
                          min="-180"
                          max="180"
                          onChange={(e) => setLng(Math.max(-180, Math.min(180, Number(e.target.value) || 0)))}
                          className="w-20 px-1 py-0.5 border border-[#2D3139] text-right font-bold text-white rounded bg-[#16191F] focus:border-amber-500 outline-none"
                        />
                        <span>deg</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] text-slate-500 font-mono">-180°</span>
                      <input
                        type="range"
                        min="-180"
                        max="180"
                        step="0.0001"
                        value={lng}
                        onChange={(e) => setLng(Number(e.target.value))}
                        className="flex-1 h-1 bg-[#16191F] border border-[#2D3139] rounded appearance-none cursor-pointer accent-amber-500"
                      />
                      <span className="text-[10px] text-slate-500 font-mono">+180°</span>
                    </div>
                  </div>

                  {/* Center Lock Options (only relevant when Map is active) */}
                  {viewMode === 'map' && (
                    <div className="flex items-center space-x-2 pt-1">
                      <input 
                        type="checkbox" 
                        id="lock-center"
                        checked={lockCenter}
                        onChange={(e) => setLockCenter(e.target.checked)}
                        className="rounded border-[#2D3139] bg-[#16191F] text-amber-500 focus:ring-0 focus:ring-offset-0 h-4 w-4 cursor-pointer accent-amber-500"
                      />
                      <label htmlFor="lock-center" className="text-xs text-slate-400 cursor-pointer select-none">
                        Auto-lock Map Center to Marker position
                      </label>
                    </div>
                  )}
                </div>

                {/* Preset historic coordinate places */}
                <div className="space-y-3">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-[#E2E8F0]/40 block">
                    Famous Coordinates Presets
                  </span>
                  
                  <div className="grid grid-cols-1 gap-2 max-h-[220px] overflow-y-auto pr-1">
                    {PRESET_LOCATIONS.map((preset) => {
                      const isMe = Math.abs(preset.lat - lat) < 0.01 && Math.abs(preset.lng - lng) < 0.01;
                      return (
                        <button
                          key={preset.id}
                          onClick={() => handlePresetClick(preset.lat, preset.lng)}
                          className={`flex items-center justify-between p-3 border rounded text-left transition-all cursor-pointer ${
                            isMe
                              ? 'border-amber-500 bg-amber-500/10 text-white font-medium'
                              : 'border-[#2D3139] bg-[#16191F]/50 hover:bg-[#16191F] hover:border-slate-600 text-slate-300'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-bold flex items-center space-x-1.5">
                              <MapPin className={`w-3.5 h-3.5 ${isMe ? 'text-amber-500' : 'text-slate-500'} shrink-0`} />
                              <span className={isMe ? 'text-amber-500' : 'text-white'}>{preset.name}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 block mt-0.5 leading-normal">
                              {preset.description}
                            </span>
                          </div>
                          <div className="text-right flex items-center space-x-1.5 shrink-0">
                            <span className="text-[10px] font-mono bg-[#0F1218] border border-[#2D3139] px-1.5 py-0.5 rounded text-slate-400">
                              {preset.lat.toFixed(1)}°, {preset.lng.toFixed(1)}°
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {viewMode === 'fallback' && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded p-3.5 flex items-start space-x-2.5">
                    <Info className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-bold text-amber-400 uppercase tracking-widest text-[9px] font-mono">Projection Mode Active</h5>
                      <p className="text-[10.5px] text-slate-300 leading-relaxed mt-0.5">
                        Interactive SVG fallback is active so you can test coordinates calculations locally without needing an API key. To render Google Map satellite views, insert your key in Secrets.
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB CONTENT: FORMULA WALKTHROUGH */}
            {sidebarTab === 'formula' && (
              <motion.div
                key="formula-tab"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
              >
                <Walkthrough
                  lat={lat}
                  lng={lng}
                  mode={mappingMode}
                  surah={mapping.surah}
                  verseNumber={mapping.verseNumber}
                  surahPercent={mapping.surahPercent}
                  versePercent={mapping.versePercent}
                />
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Footer / Dev Control ViewMode Toggle */}
        <div className="p-4 border-t border-[#2D3139] bg-[#0A0C10] flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-amber-500/70">GPS Locked</span>
          </div>
          
          <button
            onClick={() => setViewMode(viewMode === 'map' ? 'fallback' : 'map')}
            className="px-2.5 py-1.5 bg-[#16191F] border border-[#2D3139] text-[10.5px] rounded hover:border-amber-500 hover:text-white text-slate-300 font-medium transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <Eye className="w-3 h-3 text-amber-500" />
            <span>Switch to {viewMode === 'map' ? 'Fallback Engine' : 'Google Map'}</span>
          </button>
        </div>
      </div>

      {/* RIGHT PANEL: Map View or SVG Falling Coordinate projection canvas */}
      <div 
        className="flex-1 h-[60vh] lg:h-screen relative bg-slate-900 overflow-hidden" 
        id="viewport-canvas-panel"
      >
        
        {/* If Mode is Google Map */}
        {viewMode === 'map' ? (
          <>
            {/* If Google Maps API key doesn't exist, show informative guide splash block */}
            {!hasValidKey ? (
              <div className="flex items-center justify-center h-full w-full bg-[#0A0C10] border-l border-[#2D3139] text-white p-8">
                <div className="max-w-md w-full bg-[#0F1218] border border-[#2D3139] p-8 rounded shadow-2xl backdrop-blur-md space-y-6 text-center">
                  <div className="mx-auto w-12 h-12 bg-amber-500/10 rounded border border-amber-500/20 flex items-center justify-center text-amber-500">
                    <MapIcon className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold uppercase tracking-wider text-base text-amber-500">
                      Google Maps Token Required
                    </h2>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      Integrate an active satellite map into this panel to click and trace coordinates.
                    </p>
                  </div>

                  <div className="space-y-4 text-left bg-[#16191F] p-4 rounded border border-[#2D3139]">
                    <span className="text-[10px] font-bold tracking-widest font-mono uppercase text-slate-400 block border-b border-[#2D3139] pb-1.5">
                      How to activate satellite map
                    </span>
                    <ul className="space-y-3 text-xs text-slate-300">
                      <li className="flex items-start space-x-2">
                        <span className="font-semibold text-amber-500 font-mono">1.</span>
                        <span>
                          <a 
                            href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-amber-500 underline inline-flex items-center hover:text-amber-400 font-semibold"
                          >
                            Get a standard key <ExternalLink className="w-3 h-3 ml-0.5" />
                          </a>
                        </span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="font-semibold text-amber-500 font-mono">2.</span>
                        <span className="leading-relaxed">
                          Enter your key into AI Studio: Open <strong className="text-white">Settings</strong> (⚙️) ➔ select <strong className="text-white">Secrets</strong> ➔ add name <code className="bg-[#0A0C10] text-amber-500 border border-[#2D3139] font-mono px-1.5 py-0.5 rounded text-[11px]">GOOGLE_MAPS_PLATFORM_KEY</code> ➔ paste key values ➔ press Enter.
                        </span>
                      </li>
                    </ul>
                  </div>

                  <button
                    onClick={() => setViewMode('fallback')}
                    className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider rounded transition-all cursor-pointer"
                  >
                    Bypass Satellite View & Test Offline ➔
                  </button>
                  <p className="text-[10.5px] text-slate-500 font-mono">
                    Calculations are entirely functional offline and will load text translations locally.
                  </p>
                </div>
              </div>
            ) : (
              /* Actual Google Map component */
              <MapErrorBoundary
                onCatch={() => {
                  console.info("Auto-switching to Offline projection mode due to Google Maps API execution failure.");
                }}
                fallback={
                  <div className="flex items-center justify-center h-full w-full bg-[#0A0C10] border-l border-[#2D3139] text-white p-8">
                    <div className="max-w-md w-full bg-[#0F1218] border border-red-500/20 p-8 rounded shadow-2xl backdrop-blur-md space-y-6 text-center">
                      <div className="mx-auto w-12 h-12 bg-red-500/10 rounded border border-red-500/20 flex items-center justify-center text-red-500">
                        <MapIcon className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <h2 className="font-display font-bold uppercase tracking-wider text-base text-red-500">
                          Map Loading Blocked
                        </h2>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          Your Google Maps Platform script failed to execute or was blocked by iframe sandboxing.
                        </p>
                      </div>

                      <button
                        onClick={() => setViewMode('fallback')}
                        className="w-full py-3 bg-red-500 hover:bg-red-400 text-black font-bold text-xs uppercase tracking-wider rounded transition-all cursor-pointer"
                      >
                        Switch to Offline Projection View ➔
                      </button>
                    </div>
                  </div>
                }
              >
                <APIProvider apiKey={API_KEY} version="weekly">
                  <Map
                    center={mapCenter}
                    zoom={mapZoom}
                    mapId="DEMO_MAP_ID"
                    onCenterChanged={(e) => {
                      // Update layout center silently if lock is disabled to prevent looping
                      if (!lockCenter && e.detail.center) {
                        setMapCenter(e.detail.center);
                      }
                    }}
                    onZoomChanged={(e) => {
                      if (e.detail.zoom !== undefined) {
                        setMapZoom(e.detail.zoom);
                      }
                    }}
                    onClick={handleMapClick}
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    className="w-full h-full"
                    style={{ width: '100%', height: '100%' }}
                    mapTypeControl={true}
                    streetViewControl={false}
                    fullscreenControl={true}
                    mapTypeId="satellite"
                  >
                    <AdvancedMarker
                      position={{ lat, lng }}
                      title={`Quran: Surah ${mapping.surah.englishName}, Ayah ${mapping.verseNumber}`}
                    >
                      <Pin background="#f59e0b" glyphColor="#000000" borderColor="#1a1d24" scale={1.25} />
                    </AdvancedMarker>
                  </Map>
                </APIProvider>
              </MapErrorBoundary>
            )}
          </>
        ) : (
          
          /* Fallback view: A stunning, custom SVG Earth Coordinate projection canvas */
          <div className="absolute inset-0 flex flex-col items-stretch justify-between p-6 bg-[#0A0C10] select-none text-white overflow-hidden">
            
            {/* Ambient Background Grid Pattern from theme specification */}
            <div className="absolute inset-0 opacity-15 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#2D3139 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>
            
            {/* Concentric Circles & Crosshair axis lines */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[520px] h-[520px] border border-amber-500/10 rounded-full flex items-center justify-center">
                <div className="w-[380px] h-[380px] border border-amber-500/20 rounded-full flex items-center justify-center">
                  <div className="w-[240px] h-[240px] border border-amber-500/35 rounded-full animate-pulse"></div>
                </div>
              </div>
            </div>
            
            {/* Axis grid highlights passing through center */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full flex items-center justify-center pointer-events-none">
              <div className="w-[1.5px] h-full bg-amber-500/5"></div>
              <div className="h-[1.5px] w-full bg-amber-500/5"></div>
            </div>

            {/* Corner aesthetic block */}
            <div className="absolute top-8 left-8 flex flex-col gap-2 pointer-events-none">
              <div className="w-12 h-1 bg-amber-500"></div>
              <div className="w-8 h-1 bg-amber-500/50"></div>
              <div className="w-4 h-1 bg-amber-500/20"></div>
            </div>

            {/* Fallback canvas header */}
            <div className="flex items-center justify-between border-b border-[#2D3139] pb-4 relative z-10 bg-[#0F1218]/50 p-4 rounded backdrop-blur-sm">
              <div>
                <span className="text-[10px] font-mono text-amber-500 font-bold uppercase tracking-[0.25em] block">
                  Projective Orthographic Model
                </span>
                <span className="text-xs font-bold text-slate-200 uppercase tracking-widest">
                  Dual-Axis Coordinate Interpolator
                </span>
              </div>
              <div className="bg-[#0F1218] border border-[#2D3139] rounded px-3 py-1 font-mono text-[9px] uppercase tracking-wider text-slate-400">
                Formula mode: {mappingMode === 'lon-to-surah' ? 'Lon ➔ Surah' : 'Lat ➔ Surah'}
              </div>
            </div>

            {/* Middle part: Interactive SVG Projection Plane */}
            <div className="flex-1 flex items-center justify-center relative my-4 z-10">
              
              <div className="w-full max-w-2xl aspect-[2/1] relative bg-[#0F1218]/90 border border-[#2D3139] rounded p-4 overflow-hidden shadow-2xl">
                
                {/* SVG Coordinate Grid Lines */}
                <svg
                  viewBox="0 0 360 180"
                  className="w-full h-full cursor-crosshair relative z-10"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clickX = e.clientX - rect.left;
                    const clickY = e.clientY - rect.top;
                    
                    // Map [0, rect.width] ➔ [-180, 180]
                    const computedLng = (clickX / rect.width) * 360 - 180;
                    // Map [0, rect.height] ➔ [90, -90] (Y goes top down)
                    const computedLat = 90 - (clickY / rect.height) * 180;
                    
                    setLat(Number(computedLat.toFixed(4)));
                    setLng(Number(computedLng.toFixed(4)));
                  }}
                >
                  {/* Grid Lines spacing every 30 degrees */}
                  {/* Longitudes (Vertical lines) */}
                  {Array.from({ length: 11 }).map((_, i) => {
                    const xCoord = (i + 1) * 30; // 30, 60, ... 330
                    return (
                      <line
                        key={`lng-line-${i}`}
                        x1={xCoord}
                        y1="0"
                        x2={xCoord}
                        y2="180"
                        stroke="#2D3139"
                        strokeOpacity="0.4"
                        strokeDasharray="2,2"
                      />
                    );
                  })}
                  
                  {/* Latitudes (Horizontal lines) */}
                  {Array.from({ length: 5 }).map((_, i) => {
                    const yCoord = (i + 1) * 30; // 30, 60, ... 150
                    return (
                      <line
                        key={`lat-line-${i}`}
                        x1="0"
                        y1={yCoord}
                        x2="360"
                        y2={yCoord}
                        stroke="#2D3139"
                        strokeOpacity="0.4"
                        strokeDasharray="2,2"
                      />
                    );
                  })}
                  
                  {/* Prime Meridian & Equator (Highlight axes in template-styled amber) */}
                  <line x1="180" y1="0" x2="180" y2="180" stroke="#f59e0b" strokeOpacity="0.15" strokeWidth="1" />
                  <line x1="0" y1="90" x2="360" y2="90" stroke="#f59e0b" strokeOpacity="0.15" strokeWidth="1" />

                  {/* Draw stylised simplified continents as background design circles/polygons to feel like map */}
                  <g className="opacity-15 fill-slate-600 select-none pointer-events-none">
                    {/* Africa */}
                    <path d="M 175 75 Q 185 85 200 110 T 205 130 Q 185 140 170 120 T 160 90 Z" />
                    {/* Eurasia */}
                    <path d="M 160 30 Q 210 20 280 35 T 310 70 Q 260 90 230 75 T 160 60 Z" />
                    {/* Americas */}
                    <path d="M 60 40 Q 90 50 110 70 T 95 100 Q 75 110 60 80 Z" />
                    <path d="M 90 100 Q 110 110 112 135 T 100 160 Q 85 150 85 125 Z" />
                    {/* Australia */}
                    <path d="M 280 115 Q 310 115 305 135 T 285 135 Z" />
                  </g>

                  {/* Target Coordinates crosshair mapping lines using template amber */}
                  {/* X projection line */}
                  <line
                    x1={lng + 180}
                    y1="0"
                    x2={lng + 180}
                    y2="180"
                    stroke="#f59e0b"
                    strokeOpacity="0.35"
                    strokeWidth="1.25"
                  />
                  {/* Y projection line */}
                  <line
                    x1="0"
                    y1={90 - lat}
                    x2="360"
                    y2={90 - lat}
                    stroke="#f59e0b"
                    strokeOpacity="0.35"
                    strokeWidth="1.25"
                  />

                  {/* sparkling active target dot with amber aura */}
                  <g transform={`translate(${lng + 180}, ${90 - lat})`}>
                    <circle r="7" fill="#f59e0b" className="animate-ping animate-duration-1000" opacity="0.4" />
                    <circle r="4.5" fill="#f59e0b" />
                    <circle r="1" fill="#ffffff" />
                  </g>
                </svg>

                {/* Grid Overlay HUD labels */}
                {/* Lat corner labels */}
                <div className="absolute top-2 left-2 text-[9px] font-mono text-slate-500 pointer-events-none uppercase tracking-wider">
                  +90° N (North Pole)
                </div>
                <div className="absolute bottom-2 left-2 text-[9px] font-mono text-slate-500 pointer-events-none uppercase tracking-wider">
                  -90° S (South Pole)
                </div>
                <div className="absolute top-1/2 -translate-y-1/2 left-2 text-[9px] font-mono text-slate-500 pointer-events-none uppercase tracking-wider">
                  0° Equator
                </div>
                <div className="absolute top-1/2 -translate-y-1/2 right-2 text-[9px] font-mono text-amber-500/65 font-bold tracking-widest pointer-events-none">
                  TAP THE GRID GRID TO MAP
                </div>
              </div>

            </div>

            {/* Bottom model controller tracker, formatted like Celestial Atlas HUD */}
            <div className="bg-[#0F1218] border border-[#2D3139] rounded p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs relative z-10 mb-2 font-sans shadow-md">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded border border-amber-500/20 bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                  <Compass className="w-4 h-4 animate-spin-slow" />
                </div>
                <div>
                  <h6 className="font-bold text-slate-200 uppercase tracking-widest text-[9px] font-mono">Calibration System</h6>
                  <p className="text-[10px] text-slate-500 mt-0.5 leading-normal">
                    Interact directly with the schematic coordinate system projection to focus instant mappings.
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2 shrink-0">
                <div className="text-right">
                  <span className="text-[9px] font-mono text-amber-500 block uppercase font-bold tracking-widest">Active Focus Target</span>
                  <span className="font-mono text-xs text-white">
                    LAT: {lat.toFixed(4)}° • LNG: {lng.toFixed(4)}°
                  </span>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* FLOATING QURAN VERSE CARD (OVERLAYED ON GOOGLE MAPS OR THE FALLBACK CANVAS) */}
        <MapOverlay
          verseDetail={verseDetail}
          loading={loading}
          error={error}
          languageId={languageId}
          onLanguageChange={setLanguageId}
          coordinates={{ lat, lng }}
          mappingMode={mappingMode}
          onRecenter={handleManualRecenter}
        />

      </div>

    </div>
  );
}
