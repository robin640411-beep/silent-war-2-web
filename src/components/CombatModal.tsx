import React, { useEffect, useState } from 'react';
import {
  calcRevealedAsw,
  calcTargetHitThreshold,
  getEligibleCols,
} from '../engine/gameEngine';
import { OP_AREAS } from '../engine/mapData';
import { getTdcImage } from '../engine/tables';
import { AttackPosture, GameState } from '../engine/types';

interface CombatModalProps {
  state: GameState;
  onPlaceSub: (col: number) => void;
  onChoosePosture: (posture: AttackPosture) => void;
  onRevealShip: (col: number, idx: number) => void;
  onPlaceTdc: (col: number, idx: number) => void;
  onSetAllocation: (col: number, idx: number, delta: number) => void;
  onExecuteAttack: () => void;
  onReattack: (newCol: number) => void;
  onWithdraw: () => void;
}

const COL_LABELS = ['A', 'B', 'C', 'D'];

export const CombatModal: React.FC<CombatModalProps> = ({
  state,
  onPlaceSub,
  onChoosePosture,
  onRevealShip,
  onPlaceTdc,
  onSetAllocation,
  onExecuteAttack,
  onReattack,
  onWithdraw,
}) => {
  const c = state.combat;
  const [visibleEvents, setVisibleEvents] = useState(0);

  useEffect(() => {
    if (!c || c.step !== 'reattack_choice' || c.roundEvents.length === 0) {
      setVisibleEvents(0);
      return;
    }
    setVisibleEvents(1);
    const total = c.roundEvents.length;
    if (total <= 1) return;
    const timer = window.setInterval(() => {
      setVisibleEvents((prev) => {
        if (prev >= total) {
          window.clearInterval(timer);
          return total;
        }
        return prev + 1;
      });
    }, 750);
    return () => window.clearInterval(timer);
  }, [c?.step, c?.round, c?.roundEvents.length]);

  if (!c) return null;
  const isAnimating = c.step === 'reattack_choice' && visibleEvents < c.roundEvents.length;
  const sub = state.subs.find((s) => s.id === c.subId)!;
  const area = OP_AREAS[c.opAreaId];
  const eligibleCols = getEligibleCols(c.subColumn);
  const revealedAsw = calcRevealedAsw(state, c);
  const maxAttack = c.attackHalved ? Math.floor(sub.attack / 2) : sub.attack;
  const usedAttack = c.columns.flat().reduce((sum, u) => sum + u.allocatedAttack, 0);
  const remainAttack = maxAttack - usedAttack;

  return (
    <div className="combat-overlay">
      <div className="combat-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src={sub.imgFront} alt={sub.name} className="counter-thumb" style={{ width: 42, height: 42 }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: '#e2b04a' }}>
              ⚔️ {sub.name} — {area?.zhName}（第 {c.round} 輪）
            </div>
            <div style={{ fontSize: 12, color: '#8aa4c2' }}>
              攻擊 {sub.attack} / 防禦 {sub.defense} / 戰術 {sub.tactical}
              {sub.skipper ? ` · ⭐ ${sub.skipper.name} (+${sub.skipper.rating})` : ''}
              {' · '}魚雷修正 {state.torpedoValue >= 0 ? `+${state.torpedoValue}` : state.torpedoValue}
              {' · '}已揭露反潛 ASW: {revealedAsw}
            </div>
          </div>
        </div>
        <div className="stat-pill gold">
          本戰擊沉：{c.totalCombatShipsSunk} 艘 / {c.totalCombatTonnageSunk},000t
        </div>
      </div>

      <div className="combat-body">
        {/* Step Instruction Banner */}
        <div
          style={{
            background: 'rgba(34, 211, 238, 0.12)',
            border: '1px solid rgba(34, 211, 238, 0.4)',
            borderRadius: 10,
            padding: '10px 12px',
            marginBottom: 12,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 14, color: '#22d3ee', marginBottom: 4 }}>
            {c.step === 'place_sub' && '步驟 1：選擇潛艇接敵欄位 (A–D)'}
            {c.step === 'choose_posture' && '步驟 2：選擇攻擊姿態 (Attack Posture)'}
            {c.step === 'reveal_ships' && `步驟 3：點擊本欄或相鄰欄位的敵艦進行識別（剩餘 ${c.revealsRemaining} 次）`}
            {c.step === 'place_tdc' && `步驟 4：點擊目標艦配置 TDC 射控解算（剩餘 ${c.tdcsRemaining} 個）`}
            {c.step === 'allocate_attack' && `步驟 5：分配攻擊點數（剩餘 ${remainAttack} / ${maxAttack} 點），完成後發射魚雷！`}
            {c.step === 'reattack_choice' && '步驟 6：本輪結算完成！選擇是否發動再次攻擊 (Re-Attack) 或撤離'}
          </div>
          <div style={{ fontSize: 12, color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {c.lastRoundLog.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
          <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(34, 211, 238, 0.2)', fontSize: 11, color: '#fef08a' }}>
            💡 {c.step === 'place_sub' && '新手提示：潛艇只能攻擊「同欄」與「相鄰欄」的敵艦，選 B 或 C 欄通常可涵蓋最多目標！'}
            {c.step === 'choose_posture' && '新手提示：初次遊玩建議選「標準」；想衝擊沉率選「激進」；敵艦護航強想保命選「謹慎」。'}
            {c.step === 'reveal_ships' && '新手提示：點擊有亮青色邊框的敵艦卡片即可翻開。商船旗多為好打的商船，軍艦旗可能是護航驅逐艦或主力艦。'}
            {c.step === 'place_tdc' && '新手提示：點擊目標艦放上 TDC 射控標記。TDC 數值越負越準（-3 最佳，+3 最差）！'}
            {c.step === 'allocate_attack' && '新手提示：按 + / - 分配攻擊點數，右側會自動算出「命中 %」。把點數集中到 TDC 負值且防禦低的商船最容易擊沉！'}
            {c.step === 'reattack_choice' && '新手提示：再次攻擊會讓所有 TDC 自動獲得 -1 優勢（更易命中），但日軍反潛反擊也會 +1 更危險。'}
          </div>
        </div>

        {/* Posture buttons */}
        {c.step === 'choose_posture' && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <button className="btn-cyan" onClick={() => onChoosePosture('cautious')}>
              🛡️ 謹慎 (TDC +1，反擊 -1)
            </button>
            <button className="btn-primary" onClick={() => onChoosePosture('standard')}>
              ⚖️ 標準 (無修正)
            </button>
            <button className="btn-danger" onClick={() => onChoosePosture('aggressive')}>
              🔥 激進 (TDC -1、命中 -1，反擊 +1、續航 +1)
            </button>
          </div>
        )}

        {/* Execute Attack Button */}
        {c.step === 'allocate_attack' && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
            <button
              className="btn-primary"
              onClick={onExecuteAttack}
              disabled={usedAttack === 0 && c.columns.flat().some((u) => u.tdc !== undefined && !u.sunk)}
              style={{ fontSize: 14, padding: '10px 18px' }}
            >
              🚀 發射魚雷並自動結算！({usedAttack}/{maxAttack} 點)
            </button>
            {usedAttack === 0 && (
              <button className="btn-secondary" onClick={onExecuteAttack}>
                跳過射擊（不發射魚雷）
              </button>
            )}
          </div>
        )}

        {/* Combat Animation & Dice Roll Stage */}
        {c.step === 'reattack_choice' && c.roundEvents.length > 0 && (
          <div className="combat-stage">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: '#e2b04a' }}>
                🎲 本輪戰鬥過程與擲骰結果 ({Math.min(visibleEvents, c.roundEvents.length)} / {c.roundEvents.length})
              </div>
              {isAnimating && (
                <button
                  className="btn-secondary"
                  style={{ padding: '4px 10px', fontSize: 11 }}
                  onClick={() => setVisibleEvents(c.roundEvents.length)}
                >
                  跳過動畫 ⏭️
                </button>
              )}
            </div>

            {isAnimating && (
              <div className="torpedo-track">
                <div className="torpedo-runner" />
                <span style={{ fontSize: 11, fontWeight: 700, color: '#22d3ee', position: 'relative', zIndex: 2 }}>
                  🚀 魚雷航行與戰鬥結算進行中...
                </span>
              </div>
            )}

            <div className="dice-event-list">
              {c.roundEvents.slice(0, visibleEvents).map((ev) => (
                <div key={ev.id} className={`dice-event-card ${ev.outcome}`}>
                  {ev.attackerImg && ev.defenderImg && (
                    <div className="duel-strip">
                      <div className="duel-unit">
                        <img src={ev.attackerImg} alt={ev.attackerLabel ?? 'Attacker'} />
                        <span>{ev.attackerLabel}</span>
                      </div>
                      <div className="duel-arrow">
                        <div className={`duel-arrow-line ${ev.kind === 'counterattack' ? 'counter' : ''}`} />
                        <span className="duel-projectile">
                          {ev.kind === 'counterattack' ? '💣' : ev.outcome === 'sunk' ? '💥' : '🚀'}
                        </span>
                      </div>
                      <div className="duel-unit" style={{ justifyContent: 'flex-end' }}>
                        <span>{ev.defenderLabel}</span>
                        <img src={ev.defenderImg} alt={ev.defenderLabel ?? 'Defender'} />
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="d10-badge">
                      <span className="d10-label">d10</span>
                      <span className="d10-num">{ev.rawDie}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 800, fontSize: 13 }}>{ev.title}</span>
                        <span className="stat-pill cyan" style={{ padding: '2px 6px', fontSize: 11 }}>
                          擲骰 {ev.rawDie}
                          {ev.modifier !== 0 ? ` ${ev.modifier > 0 ? `+${ev.modifier}` : ev.modifier}` : ''}
                          {' = '}
                          <strong>{ev.finalValue}</strong>
                          {ev.targetNeeded ? ` (需 ${ev.targetNeeded})` : ''}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#e2e8f0', marginTop: 3 }}>{ev.detail}</div>
                    </div>
                  </div>

                  {ev.formula && ev.formula.length > 0 && (
                    <div className="formula-box">
                      {ev.formula.map((line, i) => (
                        <div key={i}>{line}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Re-attack / Withdraw */}
        {c.step === 'reattack_choice' && !isAnimating && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            {c.canReattack &&
              eligibleCols.map((colIdx) => (
                <button key={colIdx} className="btn-primary" onClick={() => onReattack(colIdx)}>
                  🔄 再次攻擊 (移至 {COL_LABELS[colIdx]} 欄，TDC -1)
                </button>
              ))}
            <button className="btn-secondary" onClick={onWithdraw} style={{ padding: '10px 16px' }}>
              🏁 結束戰鬥並自動進行續航力檢定
            </button>
          </div>
        )}

        {/* 4 Combat Columns */}
        <div className="combat-columns">
          {c.columns.map((ships, colIdx) => {
            const isSubHere = c.step !== 'place_sub' && c.subColumn === colIdx;
            const isEligible = c.step !== 'place_sub' && eligibleCols.includes(colIdx);
            return (
              <div
                key={colIdx}
                className={`combat-col ${isSubHere ? 'sub-here' : ''} ${isEligible ? 'eligible' : ''}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: 13, color: '#e2b04a' }}>
                    欄位 {COL_LABELS[colIdx]}
                  </span>
                  {c.step === 'place_sub' && (
                    <button className="btn-primary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => onPlaceSub(colIdx)}>
                      部署此欄
                    </button>
                  )}
                  {isSubHere && <span style={{ fontSize: 11, color: '#34d399', fontWeight: 800 }}>⚓ 我艦</span>}
                </div>

                {ships.length === 0 && (
                  <div style={{ fontSize: 12, color: '#64748b', textAlign: 'center', padding: '16px 0' }}>
                    無敵艦
                  </div>
                )}

                {ships.map((u, idx) => {
                  const canReveal = c.step === 'reveal_ships' && isEligible && !u.revealed && !u.sunk;
                  const canPlaceTdc =
                    c.step === 'place_tdc' &&
                    isEligible &&
                    !u.sunk &&
                    !u.isAircraft &&
                    !u.isCombatEvent &&
                    u.tdc === undefined;
                  const canAllocate = c.step === 'allocate_attack' && u.tdc !== undefined && !u.sunk;
                  const threshold = canAllocate && u.allocatedAttack > 0 ? calcTargetHitThreshold(state, c, colIdx, u) : null;
                  const hitPct =
                    threshold === null
                      ? null
                      : threshold < 0
                        ? 0
                        : Math.min(100, (threshold + 1) * 10);

                  return (
                    <div
                      key={u.uid}
                      className={`ship-tile ${canReveal || canPlaceTdc ? 'clickable' : ''} ${u.sunk ? 'sunk' : ''}`}
                      onClick={() => {
                        if (canReveal) onRevealShip(colIdx, idx);
                        else if (canPlaceTdc) onPlaceTdc(colIdx, idx);
                      }}
                    >
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <img
                          src={u.revealed ? u.imgFront : u.imgBack}
                          alt={u.revealed ? u.name : 'Unrevealed'}
                          className="counter-thumb"
                          style={{ width: 42, height: 42 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {u.revealed ? u.name : u.isRisingSunBack ? '未識別 (軍艦旗)' : '未識別 (商船旗)'}
                          </div>
                          {u.revealed && !u.isCombatEvent && (
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>
                              {u.tonnage > 0 ? `${u.tonnage}t · ` : ''}防{u.defense} · ASW {u.asw}
                            </div>
                          )}
                          {u.sunk && <div style={{ fontSize: 11, color: '#f87171', fontWeight: 800 }}>💥 已擊沉</div>}
                          {!u.sunk && u.damaged && <div style={{ fontSize: 11, color: '#fb923c', fontWeight: 800 }}>🔥 受創</div>}
                        </div>
                        {u.tdc !== undefined && (
                          <img
                            src={u.tdcRevealed ? getTdcImage(u.tdc) : 'assets/counters/tdc/TDC_back.webp'}
                            alt="TDC"
                            style={{ width: 32, height: 32, borderRadius: 4 }}
                            title={u.tdcRevealed ? `TDC ${u.tdc}` : 'TDC'}
                          />
                        )}
                      </div>

                      {canAllocate && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, gap: 4 }}>
                          <div style={{ fontSize: 11, color: '#22d3ee', fontWeight: 700 }}>
                            TDC {u.tdc! >= 0 ? `+${u.tdc}` : u.tdc}
                            {hitPct !== null && (
                              <span style={{ marginLeft: 6, color: hitPct >= 50 ? '#34d399' : '#fb923c' }}>
                                命中 {hitPct}%
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <button
                              className="btn-secondary"
                              style={{ padding: '2px 8px', fontSize: 13 }}
                              onClick={(e) => { e.stopPropagation(); onSetAllocation(colIdx, idx, -1); }}
                              disabled={u.allocatedAttack <= 0}
                            >
                              -
                            </button>
                            <span style={{ minWidth: 18, textAlign: 'center', fontWeight: 800, fontSize: 13 }}>
                              {u.allocatedAttack}
                            </span>
                            <button
                              className="btn-primary"
                              style={{ padding: '2px 8px', fontSize: 13 }}
                              onClick={(e) => { e.stopPropagation(); onSetAllocation(colIdx, idx, 1); }}
                              disabled={remainAttack <= 0}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
