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
