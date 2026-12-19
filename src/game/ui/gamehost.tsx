'use client';
// Arcade game host — wraps each mini-game with the shared shell + rewards
import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { audio } from '../audio';
import { ARCADE_GAMES } from '../data/world';
import {
  GameProps,
  MemoryMatch, WhackAMole, ReactionTest, NumberPuzzle, WordGuess, MazeEscape,
  BubblePop, FlappyFly, MatchThree, TreasureHunt, EndlessRunner, RhythmTap, Bowling, PenaltyShootout
} from '../minigames';
import { BackButton } from './shared';

const GAMES: Record<string, React.ComponentType<GameProps>> = {
  memory: MemoryMatch,
  mole: WhackAMole,
  reaction: ReactionTest,
  numbers: NumberPuzzle,
  word: WordGuess,
  maze: MazeEscape,
  bubble: BubblePop,
  flappy: FlappyFly,
  match3: MatchThree,
  treasure: TreasureHunt,
  runner: EndlessRunner,
  rhythm: RhythmTap,
  bowling: Bowling,
  penalty: PenaltyShootout
};

export function GameHost() {
  const activeGame = useStore(s => s.activeGame);
  const setScreen = useStore(s => s.setScreen);
  const patchSave = useStore(s => s.patchSave);
  const award = useStore(s => s.award);
  const showToast = useStore(s => s.showToast);
  const [finished, setFinished] = useState<{ score: number; coins: number; high: boolean } | null>(null);
  const def = ARCADE_GAMES.find(g => g.id === activeGame);
  const Game = activeGame ? GAMES[activeGame] : null;

  useEffect(() => {
    if (!def) return;
    award('arcade_1');
    patchSave(s => {
      s.scores[def.id] = { high: s.scores[def.id]?.high ?? 0, plays: (s.scores[def.id]?.plays ?? 0) + 1 };
    });
    if (Object.keys(useStore.getState().save.scores).length >= 5) award('arcade_5');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGame]);

  const finish = (score: number) => {
    if (!def) return;
    const prev = useStore.getState().save.scores[def.id]?.high ?? 0;
    const isHigh = score > prev;
    const coins = Math.max(5, Math.round(score / 8) + (isHigh ? 10 : 0));
    patchSave(s => {
      s.scores[def.id] = { high: Math.max(prev, score), plays: (s.scores[def.id]?.plays ?? 0) + 1 };
      s.profile.coins += coins;
      s.profile.xp += coins;
    });
    if (score >= 100) award('arcade_win');
    audio.achievement();
    setFinished({ score, coins, high: isHigh });
  };

  if (!def || !Game) {
    return (
      <div className="screen">
        <p>Game not found.</p>
        <BackButton onClick={() => setScreen('arcade')} />
      </div>
    );
  }

  return (
    <div className="game-shell">
      <div className="game-shell-head">
        <BackButton onClick={() => setScreen('arcade')} label="ARCADE" />
        <div style={{ fontWeight: 800, color: 'var(--gold)', fontSize: 18, letterSpacing: 1 }}>
          {def.icon} {def.name}
        </div>
        <div style={{ width: 110 }} />
      </div>

      {!finished && <Game onComplete={finish} onExit={() => setScreen('arcade')} />}

      {finished && (
        <div className="panel" style={{ textAlign: 'center' }}>
          <h2>GAME OVER</h2>
          <p style={{ fontSize: 40, margin: '6px 0', fontWeight: 800 }} className="gold-text">{finished.score}</p>
          {finished.high && <p className="teal-text" style={{ fontWeight: 800 }}>🏆 NEW HIGH SCORE!</p>}
          <p>You earned <b className="gold-text">+{finished.coins} coins</b></p>
          <div className="surprise-btns">
            <button className="gbtn gbtn-primary" onClick={() => { setFinished(null); }}>PLAY AGAIN</button>
            <button className="gbtn gbtn-secondary" onClick={() => setScreen('arcade')}>BACK TO ARCADE</button>
          </div>
        </div>
      )}
    </div>
  );
}
