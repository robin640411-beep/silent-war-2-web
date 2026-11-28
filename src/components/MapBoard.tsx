import React, { useState } from 'react';
import { BASES, OP_AREAS } from '../engine/mapData';
import { GameState } from '../engine/types';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface MapBoardProps {
  state: GameState;
  selectedSubId: string | null;
  reachableOpIds: string[];
  selectedOpId: string | null;
  onSelectOpArea: (opId: string) => void;
  onSelectBase: (baseId: string) => void;
  onMoveToOpArea: (opId: string) => void;
}

const BASE_PANEL_Y: Record<string, { repairY: number; readyY: number }> = {
  manila:       { repairY: 6.5,  readyY: 12.2 },
  dutch_harbor: { repairY: 19.8, readyY: 25.5 },
  fremantle:    { repairY: 33.0, readyY: 38.7 },
  brisbane:     { repairY: 46.2, readyY: 51.9 },
  pearl_harbor: { repairY: 59.5, readyY: 65.2 },
};

export const MapBoard: React.FC<MapBoardProps> = ({
  state,
  selectedSubId,
  reachableOpIds,
  selectedOpId,
  onSelectOpArea,
  onSelectBase,
  onMoveToOpArea,
}) => {
  const [zoom, setZoom] = useState(1.0);
  const reachableSet = new Set(reachableOpIds);
  const restrictedSet = new Set(state.restrictedOpAreas);

  return (
    <div className="map-pane">
      <div
        className="map-canvas"
        style={{ width: `${Math.round(zoom * 100)}%`, minWidth: `${Math.round(zoom * 900)}px` }}
      >
        <img
          src="assets/boards/MainMap.webp"
          alt="Silent War 2.0 Pacific Map"
          className="map-img"
          draggable={false}
        />

        {/* === LIVE MAP TRACK MARKERS === */}
        {/* 1. War Period Track (W1..W4) */}
        <div
          className="map-track-marker"
          style={{ left: `${29.0 + (state.warPeriod - 1) * 2.55}%`, top: '7.1%' }}
          title={`目前戰爭階段：WP${state.warPeriod}`}
        >
          WP{state.warPeriod}
        </div>

        {/* 2. Torpedo Level Track (-2..+2) */}
        <div
          className="map-track-marker cyan"
          style={{ left: `${27.1 + (state.torpedoValue + 2) * 2.55}%`, top: '16.0%' }}
          title={`目前魚雷修正值：${state.torpedoValue >= 0 ? `+${state.torpedoValue}` : state.torpedoValue}`}
        >
          🚀 {state.torpedoValue >= 0 ? `+${state.torpedoValue}` : state.torpedoValue}
        </div>

        {/* 3. Date Tracks: Month (1..12), Year (1941..1945), Week (1..4) */}
        <div
          className="map-track-marker"
          style={{ left: `${39.7 + (state.month - 1) * 2.63}%`, top: '2.7%' }}
        >
          {state.month}月
        </div>
        <div
          className="map-track-marker"
          style={{ left: `${39.7 + Math.min(4, Math.max(0, state.year - 1941)) * 2.65}%`, top: '6.8%' }}
        >
          {state.year}
        </div>
        <div
          className="map-track-marker"
          style={{ left: `${60.7 + (state.week - 1) * 2.63}%`, top: '6.8%' }}
        >
          W{state.week}
        </div>

        {/* 4. Tonnage Sunk & Subs Lost Track (Far Left) */}
        <div
          className="map-track-marker"
          style={{ left: '2.4%', top: `${42.6 - Math.min(9, Math.floor(state.tonnageSunk / 1000)) * 3.7}%` }}
          title={`總擊沉噸位：${state.tonnageSunk.toLocaleString()},000 噸`}
        >
          {Math.floor(state.tonnageSunk / 1000)}M
        </div>
        <div
          className="map-track-marker cyan"
          style={{ left: '5.5%', top: `${42.6 - (Math.floor(state.tonnageSunk / 100) % 10) * 3.7}%` }}
        >
          {(Math.floor(state.tonnageSunk / 100) % 10) * 100}k
        </div>
        <div
          className="map-track-marker red"
          style={{ left: '11.4%', top: `${42.6 - Math.min(9, state.subsLost % 10) * 3.7}%` }}
          title={`損失潛艇：${state.subsLost} 艘`}
        >
          💀{state.subsLost}
        </div>

        {/* 5. Submarine Base Display Panel Badges (Far Right) */}
        {Object.entries(BASE_PANEL_Y).map(([baseId, pos]) => {
          if (!state.activeBases[baseId]) return null;
          const bSubs = state.subs.filter((s) => s.locationId === baseId && !['sunk', 'withdrawn', 'ctl'].includes(s.status));
          const ready = bSubs.filter((s) => s.status === 'ready').length;
          const pier = bSubs.filter((s) => s.status === 'pierside').length;
          const broom = bSubs.filter((s) => s.status === 'broom').length;
          const r3 = bSubs.filter((s) => s.status === 'repair3').length;
          const r2 = bSubs.filter((s) => s.status === 'repair2').length;
          const r1 = bSubs.filter((s) => s.status === 'repair1').length;
          const hold = bSubs.filter((s) => s.status === 'hold').length;
          return (
            <React.Fragment key={`panel_${baseId}`}>
              {ready > 0 && (
                <button className="base-box-badge" style={{ left: '87.6%', top: `${pos.readyY}%` }} onClick={() => onSelectBase(baseId)}>
                  待命 {ready}
                </button>
              )}
              {pier > 0 && (
                <button className="base-box-badge" style={{ left: '92.0%', top: `${pos.readyY}%` }} onClick={() => onSelectBase(baseId)}>
                  碼頭 {pier}
                </button>
              )}
              {broom > 0 && (
                <button className="base-box-badge" style={{ left: '96.3%', top: `${pos.readyY}%` }} onClick={() => onSelectBase(baseId)}>
                  整備 {broom}
                </button>
              )}
              {hold > 0 && (
                <button className="base-box-badge repair" style={{ left: '87.2%', top: `${pos.repairY}%` }} onClick={() => onSelectBase(baseId)}>
                  排隊 {hold}
                </button>
              )}
              {r3 > 0 && (
                <button className="base-box-badge repair" style={{ left: '90.6%', top: `${pos.repairY}%` }} onClick={() => onSelectBase(baseId)}>
                  修3:{r3}
                </button>
              )}
              {r2 > 0 && (
                <button className="base-box-badge repair" style={{ left: '93.5%', top: `${pos.repairY}%` }} onClick={() => onSelectBase(baseId)}>
                  修2:{r2}
                </button>
              )}
              {r1 > 0 && (
                <button className="base-box-badge repair" style={{ left: '96.4%', top: `${pos.repairY}%` }} onClick={() => onSelectBase(baseId)}>
                  修1:{r1}
                </button>
              )}
            </React.Fragment>
          );
        })}

        {/* Active Bases */}
        {Object.values(BASES).map((base) => {
          const isActive = state.activeBases[base.id];
          if (!isActive) return null;
          const subsHere = state.subs.filter(
            (s) => s.locationId === base.id && !['sunk', 'withdrawn', 'ctl'].includes(s.status)
          );
          const readyCount = subsHere.filter((s) => s.status === 'ready').length;
          return (
            <button
              key={base.id}
              className="map-pin base"
              style={{ left: `${base.x}%`, top: `${base.y}%` }}
              onClick={() => onSelectBase(base.id)}
              title={`${base.zhName} (${readyCount} 待命 / 共 ${subsHere.length} 艘)`}
            >
              ⚓ {base.zhName} ({readyCount}/{subsHere.length})
            </button>
          );
        })}

        {/* OpAreas */}
        {Object.values(OP_AREAS).map((area) => {
          const isRestricted = restrictedSet.has(area.id);
          if (isRestricted) return null;

          const subsHere = state.subs.filter(
            (s) => s.locationId === area.id && ['patrol', 'transit', 'done'].includes(s.status)
          );
          const isReachable = reachableSet.has(area.id);
          const isUltra = state.ultraAreas.includes(area.id);
          const weather = state.weather[area.id];
          const isSelected = selectedOpId === area.id;

          return (
            <button
              key={area.id}
              className={`map-pin ${isReachable ? 'reachable' : ''} ${isUltra ? 'ultra' : ''} ${isSelected ? 'selected' : ''}`}
              style={{ left: `${area.x}%`, top: `${area.y}%` }}
              onClick={() => {
                if (isReachable && selectedSubId) {
                  onMoveToOpArea(area.id);
                } else {
                  onSelectOpArea(area.id);
                }
              }}
              title={`${area.zhName} (${area.name})`}
            >
              {isUltra && <span>📡</span>}
              {weather === 'tropical_storm' && <span>🌧️</span>}
              {(weather === 'typhoon1' || weather === 'typhoon2') && <span>🌀</span>}
              <span>{area.zhName}</span>
              {subsHere.length > 0 && (
                <span
                  style={{
                    background: '#e2b04a',
                    color: '#06101b',
                    borderRadius: 999,
                    padding: '0 5px',
                    fontSize: 10,
                    fontWeight: 900,
                  }}
                >
                  {subsHere.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Floating Legend */}
      <div
        style={{
          position: 'fixed',
          bottom: 72,
          left: 12,
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap',
          zIndex: 18,
          pointerEvents: 'none',
        }}
      >
        <span className="stat-pill gold" style={{ background: 'rgba(6,16,27,0.88)', fontSize: 11 }}>⚓ 基地</span>
        <span className="stat-pill green" style={{ background: 'rgba(6,16,27,0.88)', fontSize: 11 }}>🟢 可部署海域</span>
        <span className="stat-pill cyan" style={{ background: 'rgba(6,16,27,0.88)', fontSize: 11 }}>📡 ULTRA 高機率</span>
      </div>

      {/* Floating Zoom Controls */}
      <div className="map-controls">
        <button className="btn-secondary" onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.25).toFixed(2)))} aria-label="Zoom in">
          <ZoomIn size={16} />
        </button>
        <button className="btn-secondary" onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))} aria-label="Zoom out">
          <ZoomOut size={16} />
        </button>
        <button className="btn-secondary" onClick={() => setZoom(1.0)} aria-label="Reset zoom">
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  );
};
