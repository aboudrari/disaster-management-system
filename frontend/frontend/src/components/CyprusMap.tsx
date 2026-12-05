import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Disaster, Location, Shelter } from '../types/database';
import { fnCoords } from '../store/DatabaseContext';

// Accurate geographic outline of Cyprus [lat, lng] clockwise from Akamas NW tip
const CYPRUS_COAST: [number, number][] = [
  [35.09, 32.28],
  [35.04, 32.42],
  [35.10, 32.49],
  [35.17, 32.55],
  [35.18, 32.72],
  [35.14, 32.86],
  [35.24, 32.92],
  [35.35, 32.91],
  [35.40, 32.94],
  [35.35, 33.16],
  [35.34, 33.32],
  [35.34, 33.54],
  [35.39, 33.76],
  [35.44, 33.94],
  [35.51, 34.11],
  [35.61, 34.34],
  [35.70, 34.58],
  [35.66, 34.59],
  [35.55, 34.39],
  [35.43, 34.16],
  [35.34, 34.01],
  [35.26, 33.92],
  [35.15, 33.94],
  [35.06, 33.99],
  [34.96, 34.08],
  [34.97, 33.97],
  [34.99, 33.80],
  [34.97, 33.68],
  [34.90, 33.64],
  [34.82, 33.60],
  [34.78, 33.48],
  [34.72, 33.32],
  [34.68, 33.12],
  [34.66, 33.04],
  [34.57, 33.01],
  [34.56, 32.95],
  [34.65, 32.91],
  [34.66, 32.73],
  [34.70, 32.56],
  [34.75, 32.41],
  [34.86, 32.34],
  [34.91, 32.30],
  [35.01, 32.29],
];

const VIEW_W = 560;
const VIEW_H = 300;
const MIN_LNG = 32.10;
const MAX_LNG = 34.76;
const MIN_LAT = 34.43;
const MAX_LAT = 35.84;

function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * VIEW_W;
  const y = VIEW_H - ((lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * VIEW_H;
  return { x, y };
}

const CITY_LABELS: { name: string; lat: number; lng: number; dx?: number; dy?: number }[] = [
  { name: 'NICOSIA', lat: 35.1856, lng: 33.3823, dx: 0, dy: -16 },
  { name: 'FAMAGUSTA', lat: 35.125, lng: 33.94, dx: 36, dy: 4 },
  { name: 'KYRENIA', lat: 35.335, lng: 33.3186, dx: 0, dy: -14 },
  { name: 'LIMASSOL', lat: 34.6708, lng: 33.0413, dx: -16, dy: 18 },
  { name: 'LARNACA', lat: 34.9167, lng: 33.6291, dx: 24, dy: 14 },
  { name: 'PAPHOS', lat: 34.76, lng: 32.42, dx: 4, dy: 16 },
];

export const CyprusMap: React.FC<{
  disasters: Disaster[];
  locations: Location[];
  shelters?: Shelter[];
  selectedDisasterId?: number | null;
  onSelectDisaster?: (disaster: Disaster) => void;
  variant?: 'hero' | 'dashboard';
  className?: string;
}> = ({
  disasters,
  locations,
  shelters = [],
  selectedDisasterId = null,
  onSelectDisaster,
  variant = 'dashboard',
  className = '',
}) => {
  const [hovered, setHovered] = useState<{
    title: string;
    sub: string;
    coords: string;
    x: number;
    y: number;
    color: string;
  } | null>(null);

  const islandPath = useMemo(() => {
    const pts = CYPRUS_COAST.map(([lat, lng]) => project(lat, lng));
    return (
      pts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ') + ' Z'
    );
  }, []);

  const nicosiaCenter = project(35.1856, 33.3823);

  const severityColor = (sev: Disaster['severity']) => {
    if (sev === 'Critical') return '#EF4444';
    if (sev === 'High') return '#EA580C';
    if (sev === 'Moderate') return '#F59E0B';
    return '#10B981';
  };

  const locMap = useMemo(() => {
    const m = new Map<number, Location>();
    locations.forEach((l) => m.set(l.location_id, l));
    return m;
  }, [locations]);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-[#0B1526] text-white ${
        variant === 'dashboard' ? 'border border-slate-800/80 shadow-lg' : ''
      } ${className}`}
    >
      {/* Subtle top-left badge */}
      {variant === 'dashboard' && (
        <div className="pointer-events-none absolute top-3 left-3.5 z-10 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-200 ring-1 ring-white/10 backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C] animate-pulse" />
            Live Operations Map
          </span>
        </div>
      )}

      {/* Legend */}
      {variant === 'dashboard' && (
        <div className="pointer-events-none absolute right-3.5 bottom-3 z-10 flex items-center gap-3 rounded-lg bg-black/35 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-xs ring-1 ring-white/8">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-red-500" /> Critical
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#EA580C]" /> High
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Moderate
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rotate-45 bg-emerald-400" /> Shelter
          </span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="h-full w-full select-none"
        role="img"
        aria-label="Interactive Cyprus disaster operations map"
      >
        <defs>
          <radialGradient id="sentinelOcean" cx="50%" cy="48%" r="65%">
            <stop offset="0%" stopColor="#152847" />
            <stop offset="100%" stopColor="#07101F" />
          </radialGradient>
          <linearGradient id="cyprusFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E365C" />
            <stop offset="100%" stopColor="#132440" />
          </linearGradient>
          <linearGradient id="radarBeam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(234,88,12,0.0)" />
            <stop offset="100%" stopColor="rgba(234,88,12,0.22)" />
          </linearGradient>
          <filter id="glowOrange" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background */}
        <rect width={VIEW_W} height={VIEW_H} fill="url(#sentinelOcean)" />

        {/* Latitude / Longitude graticule */}
        {[34.6, 34.9, 35.2, 35.5].map((lat) => {
          const { y } = project(lat, MIN_LNG);
          return (
            <g key={`lat-${lat}`}>
              <line
                x1={0}
                y1={y}
                x2={VIEW_W}
                y2={y}
                stroke="rgba(148,163,184,0.09)"
                strokeDasharray="3 5"
              />
              <text
                x={8}
                y={y - 3}
                fill="rgba(148,163,184,0.32)"
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
              >
                {lat.toFixed(1)}°N
              </text>
            </g>
          );
        })}
        {[32.5, 33.0, 33.5, 34.0, 34.5].map((lng) => {
          const { x } = project(MIN_LAT, lng);
          return (
            <g key={`lng-${lng}`}>
              <line
                x1={x}
                y1={0}
                x2={x}
                y2={VIEW_H}
                stroke="rgba(148,163,184,0.09)"
                strokeDasharray="3 5"
              />
              <text
                x={x + 3}
                y={VIEW_H - 6}
                fill="rgba(148,163,184,0.32)"
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
              >
                {lng.toFixed(1)}°E
              </text>
            </g>
          );
        })}

        {/* Concentric radar rings centered on Nicosia */}
        {[48, 96, 148].map((r) => (
          <circle
            key={r}
            cx={nicosiaCenter.x}
            cy={nicosiaCenter.y}
            r={r}
            fill="none"
            stroke="rgba(234,88,12,0.12)"
            strokeWidth="0.9"
            strokeDasharray={r === 96 ? '4 4' : undefined}
          />
        ))}

        {/* Rotating radar sweep wedge (SVG native animateTransform for exact cross-browser pivot) */}
        <g>
          <animateTransform
            attributeName="transform"
            type="rotate"
            from={`0 ${nicosiaCenter.x.toFixed(1)} ${nicosiaCenter.y.toFixed(1)}`}
            to={`360 ${nicosiaCenter.x.toFixed(1)} ${nicosiaCenter.y.toFixed(1)}`}
            dur="9s"
            repeatCount="indefinite"
          />
          <path
            d={`M ${nicosiaCenter.x} ${nicosiaCenter.y} L ${nicosiaCenter.x + 150} ${nicosiaCenter.y} A 150 150 0 0 1 ${nicosiaCenter.x + 122} ${nicosiaCenter.y + 88} Z`}
            fill="url(#radarBeam)"
            opacity={variant === 'hero' ? 0.85 : 0.48}
          />
        </g>

        {/* Cyprus Island Silhouette */}
        <motion.path
          d={islandPath}
          fill="url(#cyprusFill)"
          stroke="rgba(148,163,184,0.38)"
          strokeWidth="1.4"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Soft inner glow outline */}
        <path
          d={islandPath}
          fill="none"
          stroke="rgba(234,88,12,0.12)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Subtle city reference labels */}
        {CITY_LABELS.map((c) => {
          const p = project(c.lat, c.lng);
          return (
            <g key={c.name} className="pointer-events-none">
              <circle cx={p.x} cy={p.y} r="1.5" fill="rgba(226,232,240,0.35)" />
              <text
                x={p.x + (c.dx ?? 0)}
                y={p.y + (c.dy ?? 0)}
                textAnchor="middle"
                fill="rgba(203,213,225,0.48)"
                fontSize="7.5"
                fontWeight="600"
                letterSpacing="0.09em"
                fontFamily="Inter, sans-serif"
              >
                {c.name}
              </text>
            </g>
          );
        })}

        {/* Shelter diamond markers */}
        {shelters.map((s) => {
          const loc = locMap.get(s.location_id);
          if (!loc || loc.latitude === null || loc.longitude === null) return null;
          const p = project(loc.latitude, loc.longitude);
          // Slight offset so shelter marker doesn't directly cover disaster dot
          const ox = p.x + 9;
          const oy = p.y - 7;
          const fill = s.status === 'Full' ? '#F87171' : s.status === 'Open' ? '#34D399' : '#94A3B8';
          return (
            <g
              key={`shelter-${s.shelter_id}`}
              transform={`translate(${ox}, ${oy})`}
              className="cursor-pointer"
              onMouseEnter={() =>
                setHovered({
                  title: s.shelter_name,
                  sub: `${s.status} · ${s.current_occupancy}/${s.capacity} occupied`,
                  coords: fnCoords(loc.latitude, loc.longitude),
                  x: ox,
                  y: oy,
                  color: fill,
                })
              }
              onMouseLeave={() => setHovered(null)}
            >
              <rect
                x={-3.5}
                y={-3.5}
                width={7}
                height={7}
                rx={1}
                transform="rotate(45)"
                fill={fill}
                stroke="#0B1526"
                strokeWidth="1.2"
              />
            </g>
          );
        })}

        {/* Disaster pulsing epicenter markers */}
        {disasters.map((d, idx) => {
          const loc = locMap.get(d.location_id);
          if (!loc || loc.latitude === null || loc.longitude === null) return null;
          const p = project(loc.latitude, loc.longitude);
          const color = severityColor(d.severity);
          const isSelected = selectedDisasterId === d.disaster_id;
          const isActive = d.status === 'Active';
          const baseRadius = Math.max(4.5, Math.min(8.5, 4 + d.affected_people / 110));

          return (
            <motion.g
              key={`dis-${d.disaster_id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 + idx * 0.08, duration: 0.35 }}
              className={onSelectDisaster ? 'cursor-pointer' : ''}
              onClick={() => onSelectDisaster?.(d)}
              onMouseEnter={() =>
                setHovered({
                  title: d.title,
                  sub: `${d.severity} · ${d.status} · ${d.affected_people.toLocaleString()} affected`,
                  coords: fnCoords(loc.latitude, loc.longitude),
                  x: p.x,
                  y: p.y,
                  color,
                })
              }
              onMouseLeave={() => setHovered(null)}
            >
              {/* Animated shockwave rings using native SVG animation for exact center origin */}
              {isActive && (
                <>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={baseRadius + 2}
                    fill="none"
                    stroke={color}
                    strokeWidth="1.5"
                  >
                    <animate
                      attributeName="r"
                      from={String(baseRadius + 1)}
                      to={String(baseRadius + 18)}
                      dur="2.4s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      from="0.85"
                      to="0"
                      dur="2.4s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={baseRadius + 2}
                    fill={color}
                    opacity={0}
                  >
                    <animate
                      attributeName="r"
                      from={String(baseRadius + 1)}
                      to={String(baseRadius + 15)}
                      dur="2.4s"
                      begin="0.9s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      from="0.28"
                      to="0"
                      dur="2.4s"
                      begin="0.9s"
                      repeatCount="indefinite"
                    />
                  </circle>
                </>
              )}

              {/* Selection ring */}
              {isSelected && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={baseRadius + 7}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.6"
                  strokeDasharray="3 2"
                />
              )}

              {/* Core pin */}
              <motion.circle
                cx={p.x}
                cy={p.y}
                initial={{ r: 0 }}
                animate={{ r: baseRadius }}
                transition={{ delay: 0.18 + idx * 0.08, type: 'spring', stiffness: 320, damping: 20 }}
                fill={color}
                stroke="#ffffff"
                strokeWidth={isSelected ? 2 : 1.3}
                filter="url(#glowOrange)"
                opacity={d.status === 'Resolved' ? 0.55 : 1}
              />
            </motion.g>
          );
        })}
      </svg>

      {/* Crisp floating tooltip */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            style={{
              left: `${Math.min(72, Math.max(12, (hovered.x / VIEW_W) * 100))}%`,
              top: `${Math.max(12, (hovered.y / VIEW_H) * 100 - 18)}%`,
            }}
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-white/15 bg-[#060D19]/95 px-2.5 py-1.5 shadow-xl backdrop-blur-md whitespace-nowrap"
          >
            <div className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: hovered.color }}
              />
              <span className="text-[11px] font-bold text-white">{hovered.title}</span>
            </div>
            <p className="text-[10px] text-slate-300">{hovered.sub}</p>
            <p className="font-mono text-[9.5px] text-orange-300">{hovered.coords}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
