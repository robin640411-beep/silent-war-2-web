import React from 'react';
import { BASES, OP_AREAS } from '../engine/mapData';
import { GameState, Submarine } from '../engine/types';

interface FleetPanelProps {
  state: GameState;
  selectedSubId: string | null;
  filterLocationId: string | null;
  onClearFilter: () => void;
  onSelectSub: (subId: string) => void;
  onSearchContact: (subId: string) => void;
  onBypassRtb: (subId: string) => void;
}

export const FleetPanel: React.FC<FleetPanelProps> = ({
  state,
  selectedSubId,
  filterLocationId,
  onClearFilter,
  onSelectSub,
  onSearchContact,
  onBypassRtb,
}) => {
  const subs = state.subs.filter((s) => {
    if (s.status === 'withdrawn') return false;
    if (filterLocationId && s.locationId !== filterLocationId) return false;
    return true;
  });

  const operating = subs.filter((s) => s.status === 'patrol' || (s.status === 'transit' && s.rtb === 'none'));
  const ready = subs.filter((s) => s.status === 'ready');
  const doneOrRtb = subs.filter((s) => s.status === 'done' || (s.status === 'transit' && s.rtb !== 'none'));
  const inBase = subs.filter((s) => ['broom', 'pierside', 'repair1', 'repair2', 'repair3', 'hold'].includes(s.status));
  const sunk = subs.filter((s) => s.status === 'sunk');

  const locName = (id: string) => OP_AREAS[id]?.zhName ?? BASES[id]?.zhName ?? id;

  const renderCard = (sub: Submarine) => {
    const isSel = selectedSubId === sub.id;
    const canMove = sub.status === 'ready' || sub.status === 'patrol' || (sub.status === 'transit' && sub.rtb === 'none');
    return (
      <div key={sub.id} className={`sub-card ${isSel ? 'active-sub' : ''}`}>
        <div className="sub-card-top">
          <img
            src={sub.status === 'patrol' ? sub.imgFront : sub.imgBack}
            alt={sub.name}
            className="counter-thumb sub-wide"
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
              <span style={{ fontWeight: 800, fontSize: 14 }}>{sub.name}</span>
              <span style={{ fontSize: 11, color: '#e2b04a', fontWeight: 700 }}>{locName(sub.locationId)}</span>
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
              {sub.subClass}級 · 攻{sub.attack}/防{sub.defense}/戰{sub.tactical} · 速{sub.speed}/程{sub.range} · 續航{sub.endurance}
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
              {sub.skipper && (
                <span className="stat-pill gold" style={{ padding: '1px 5px', fontSize: 10 }}>
                  ⭐ {sub.skipper.name} +{sub.skipper.rating}
                </span>
              )}
              {sub.spotted && (
                <span className="stat-pill red" style={{ padding: '1px 5px', fontSize: 10 }}>
                  👁️ 被發現
                </span>
              )}
              {sub.damage > 0 && (
                <span className="stat-pill red" style={{ padding: '1px 5px', fontSize: 10 }}>
                  ⚠️ 受損 x{sub.damage}
                </span>
              )}
              {sub.rtb !== 'none' && (
                <span className="stat-pill cyan" style={{ padding: '1px 5px', fontSize: 10 }}>
                  ↩️ 返航中 (自動)
                </span>
              )}
              {sub.shipsSunk > 0 && (
                <span className="stat-pill green" style={{ padding: '1px 5px', fontSize: 10 }}>
                  擊沉 {sub.shipsSunk} ({sub.tonnageSunk}t)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        {(canMove || sub.status === 'patrol') && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {sub.status === 'patrol' && (
              <button className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => onSearchContact(sub.id)}>
                🎯 搜索接觸
              </button>
            )}
            {canMove && (
              <button
                className={isSel ? 'btn-cyan' : 'btn-secondary'}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => onSelectSub(sub.id)}
              >
                {isSel ? '📍 請點地圖綠色海域' : sub.status === 'ready' ? '🚢 出航部署' : '🧭 移動海域'}
              </button>
            )}
            {sub.status === 'patrol' && (
              <button className="btn-secondary" onClick={() => onBypassRtb(sub.id)} title="跳過搜索並自願返航">
                ↩️ 返航
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      {filterLocationId && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(226, 176, 74, 0.14)',
            border: '1px solid rgba(226, 176, 74, 0.4)',
            borderRadius: 8,
            padding: '6px 10px',
            marginBottom: 10,
            fontSize: 12,
          }}
        >
          <span>篩選位置：<strong>{locName(filterLocationId)}</strong></span>
          <button className="btn-secondary" style={{ padding: '3px 8px', fontSize: 11 }} onClick={onClearFilter}>
            顯示全部
          </button>
        </div>
      )}

      {operating.length > 0 && (
        <>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#34d399', margin: '6px 0' }}>
            🌊 海上待命作戰 ({operating.length})
          </div>
          {operating.map(renderCard)}
        </>
      )}

      {ready.length > 0 && (
        <>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#e2b04a', margin: '10px 0 6px' }}>
            ⚓ 基地待命出航 ({ready.length})
          </div>
          {ready.map(renderCard)}
        </>
      )}

      {doneOrRtb.length > 0 && (
        <>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#8aa4c2', margin: '10px 0 6px' }}>
            ✅ 本回合已行動 / 返航中 ({doneOrRtb.length})
          </div>
          {doneOrRtb.map(renderCard)}
        </>
      )}

      {inBase.length > 0 && (
        <>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#64748b', margin: '10px 0 6px' }}>
            🔧 基地整備 / 維修中 ({inBase.length})
          </div>
          {inBase.map(renderCard)}
        </>
      )}

      {sunk.length > 0 && (
        <>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#f87171', margin: '10px 0 6px' }}>
            💀 陣亡名錄 ({sunk.length})
          </div>
          {sunk.map(renderCard)}
        </>
      )}

      {subs.length === 0 && (
        <div style={{ textAlign: 'center', color: '#64748b', padding: 24, fontSize: 13 }}>
          此區域目前沒有潛艇。
        </div>
      )}
    </div>
  );
};
