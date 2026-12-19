// SISHNA WORLD — Arcade mini-games
// Fourteen self-contained, fully playable games with a shared shell.
'use client';
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { audio } from './audio';

export interface GameProps { onComplete: (score: number) => void; onExit: () => void; }

// ============ shared helpers ============
function useRaf(cb: (dt: number) => void, active = true) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      ref.current(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ============ 1. Memory Match ============
export function MemoryMatch({ onComplete }: GameProps) {
  const emojis = ['🌺', '🐠', '⭐', '🍹', '🌴', '🐚', '🌞', '🦜'];
  const [deck, setDeck] = useState(() => shuffle([...emojis, ...emojis].map((e, i) => ({ id: i, e, flipped: false, done: false }))));
  const [busy, setBusy] = useState(false);
  const [moves, setMoves] = useState(0);

  const click = (id: number) => {
    if (busy) return;
    audio.click();
    const card = deck.find(c => c.id === id)!;
    if (card.flipped || card.done) return;
    const open = deck.filter(c => c.flipped && !c.done);
    const next = deck.map(c => c.id === id ? { ...c, flipped: true } : c);
    setDeck(next);
    if (open.length === 1) {
      setMoves(m => m + 1);
      setBusy(true);
      const a = open[0], b = card;
      setTimeout(() => {
        setDeck(cur => {
          if (a.e === b.e) {
            audio.pickup();
            const done = cur.map(c => c.e === a.e ? { ...c, done: true, flipped: false } : c);
            if (done.every(c => c.done)) setTimeout(() => onComplete(Math.max(20, 120 - moves * 5)), 400);
            return done;
          }
          audio.wrong();
          return cur.map(c => (c.e === a.e && c.done) || (c.e === b.e && c.done) ? c : { ...c, flipped: false });
        });
        setBusy(false);
      }, 700);
    }
  };
  return (
    <div className="mini-game">
      <p className="mini-sub">Moves: {moves} — find all pairs!</p>
      <div className="mem-grid">
        {deck.map(c => (
          <button key={c.id} className={`mem-card ${c.flipped || c.done ? 'open' : ''} ${c.done ? 'done' : ''}`} onClick={() => click(c.id)}>
            {c.flipped || c.done ? c.e : '❔'}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============ 2. Whack-a-Mole ============
export function WhackAMole({ onComplete }: GameProps) {
  const [active, setActive] = useState<number>(-1);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [missed, setMissed] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTime(x => { if (x <= 1) { clearInterval(t); return 0; } return x - 1; }), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (time === 0) onComplete(score); }, [time]);
  useEffect(() => {
    const spawn = setInterval(() => {
      setActive(Math.floor(Math.random() * 9));
      setTimeout(() => setActive(-1), 850);
    }, 1100);
    return () => clearInterval(spawn);
  }, []);
  const bop = (i: number) => {
    if (i === active) { setScore(s => s + 10); audio.pop(); setActive(-1); }
    else { setMissed(m => m + 1); audio.wrong(); }
  };
  return (
    <div className="mini-game">
      <p className="mini-sub">Time: {time}s — Score: {score}</p>
      <div className="mole-grid">
        {Array.from({ length: 9 }).map((_, i) => (
          <button key={i} className={`mole-hole ${active === i ? 'up' : ''}`} onClick={() => bop(i)}>
            <span>{active === i ? '🐹' : '🕳️'}</span>
          </button>
        ))}
      </div>
      <p className="mini-note">Missed: {missed}</p>
    </div>
  );
}

// ============ 3. Reaction Test ============
export function ReactionTest({ onComplete }: GameProps) {
  const [state, setState] = useState<'wait' | 'go' | 'clicked' | 'early'>('wait');
  const [times, setTimes] = useState<number[]>([]);
  const startAt = useRef(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (times.length >= 5) {
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      onComplete(Math.max(10, Math.round(1600 - avg)));
    }
  }, [times]);

  const begin = () => {
    if (state === 'wait' || state === 'early') {
      setState('wait');
      const delay = 1200 + Math.random() * 2500;
      timer.current = window.setTimeout(() => { startAt.current = performance.now(); setState('go'); }, delay);
    } else if (state === 'go') {
      const ms = performance.now() - startAt.current;
      audio.pickup();
      setTimes(t => [...t, ms]);
      setState('wait');
      timer.current = window.setTimeout(() => { startAt.current = performance.now(); setState('go'); }, 1200 + Math.random() * 2500);
    }
  };
  const clickEarly = () => {
    if (state === 'wait') {
      if (timer.current) window.clearTimeout(timer.current);
      audio.wrong();
      setState('early');
    }
  };
  return (
    <div className="mini-game">
      <p className="mini-sub">Round {times.length + 1} / 5 — click as soon as it turns GREEN</p>
      <button
        className={`reaction-pad ${state}`}
        onClick={() => state === 'go' ? begin() : clickEarly()}
      >
        {state === 'go' ? 'CLICK NOW!' : state === 'early' ? 'Too early! Click to retry' : state === 'clicked' ? '' : 'Wait for green...'}
        {times.length > 0 && <span className="mini-note">{times.map(t => Math.round(t)).join(' ms, ')}</span>}
      </button>
    </div>
  );
}

// ============ 4. Number Puzzle (8-puzzle) ============
export function NumberPuzzle({ onComplete }: GameProps) {
  const solved = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  const scramble = () => {
    const arr = [...solved];
    for (let i = 0; i < 200; i++) {
      const zero = arr.indexOf(0);
      const opts = [zero - 1, zero + 1, zero - 3, zero + 3].filter(o => o >= 0 && o < 9 && !(Math.abs((zero % 3) - (o % 3)) > 1 && zero % 3 !== o % 3));
      const pick = opts[Math.floor(Math.random() * opts.length)];
      [arr[zero], arr[pick]] = [arr[pick], arr[zero]];
    }
    return arr;
  };
  const [board, setBoard] = useState<number[]>(scramble);
  const [moves, setMoves] = useState(0);
  const click = (i: number) => {
    const zero = board.indexOf(0);
    const valid = (Math.abs(i - zero) === 1 && Math.floor(i / 3) === Math.floor(zero / 3)) || Math.abs(i - zero) === 3;
    if (!valid) return;
    audio.click();
    const b = [...board];
    [b[i], b[zero]] = [b[zero], b[i]];
    setBoard(b);
    setMoves(m => m + 1);
    if (b.every((v, idx) => v === solved[idx])) { audio.reward(); setTimeout(() => onComplete(Math.max(30, 140 - moves * 2)), 350); }
  };
  return (
    <div className="mini-game">
      <p className="mini-sub">Moves: {moves} — arrange 1-8 in order</p>
      <div className="num-grid">
        {board.map((v, i) => (
          <button key={i} className={`num-tile ${v === 0 ? 'empty' : ''}`} onClick={() => click(i)}>{v || ''}</button>
        ))}
      </div>
    </div>
  );
}

// ============ 5. Word Guess ============
const WORDS = ['ISLAND', 'BEACH', 'PARADISE', 'LAGOON', 'PALMTREE', 'SUNSET', 'TROPICAL', 'LIGHHTOUSE'.replace('HH', 'HH'), 'SEASHELL', 'WATERFALL', 'CARNIVAL', 'FRIENDSHIP'];
export function WordGuess({ onComplete }: GameProps) {
  const word = useRef(WORDS[Math.floor(Math.random() * WORDS.length)].replace('HH', 'H')).current;
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState(0);
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const display = word.split('').map(c => guessed.has(c) ? c : '_').join(' ');
  useEffect(() => {
    if (word.split('').every(c => guessed.has(c))) { audio.reward(); setTimeout(() => onComplete(Math.max(30, 110 - wrong * 8)), 400); }
    else if (wrong >= 6) setTimeout(() => onComplete(10), 500);
  }, [guessed, wrong]);
  return (
    <div className="mini-game">
      <p className="mini-sub">Guess the word! ({wrong}/6 mistakes)</p>
      <div className="word-display">{display}</div>
      <div className="word-keys">
        {letters.split('').map(L => (
          <button key={L} disabled={guessed.has(L)} className={`word-key ${word.includes(L) && guessed.has(L) ? 'hit' : ''} ${!word.includes(L) && guessed.has(L) ? 'miss' : ''}`}
            onClick={() => {
              audio.click();
              setGuessed(g => new Set([...g, L]));
              if (!word.includes(L)) { setWrong(w => w + 1); audio.wrong(); }
            }}>{L}</button>
        ))}
      </div>
    </div>
  );
}

// ============ 6. Maze Escape ============
const MAZE = [
  '#########################',
  '#S..#.......#.....#.....#',
  '#.#.#.#####.#.###.#.###.#',
  '#.#.......#...#.#...#...#',
  '#.#######.#####.#####.###',
  '#.....#.......#.....#...#',
  '###.#.#.#######.###.###.#',
  '#...#.....#...#.#...#...#',
  '#.#######.#.#.#.#.###.###',
  '#.#.....#...#...#.....#E#',
  '#.#.###.#########.###.#.#',
  '#...#.......#.....#...#.#',
  '#########################'
];
export function MazeEscape({ onComplete }: GameProps) {
  const [pos, setPos] = useState<[number, number]>(() => {
    for (let y = 0; y < MAZE.length; y++) { const x = MAZE[y].indexOf('S'); if (x >= 0) return [x, y]; }
    return [1, 1];
  });
  const [steps, setSteps] = useState(0);
  const move = (dx: number, dy: number) => {
    const [x, y] = pos;
    const nx = x + dx, ny = y + dy;
    if (MAZE[ny]?.[nx] && MAZE[ny][nx] !== '#') {
      audio.click();
      setPos([nx, ny]);
      setSteps(s => s + 1);
      if (MAZE[ny][nx] === 'E') { audio.reward(); setTimeout(() => onComplete(Math.max(30, 150 - steps)), 350); }
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp') move(0, -1);
      if (e.code === 'ArrowDown') move(0, 1);
      if (e.code === 'ArrowLeft') move(-1, 0);
      if (e.code === 'ArrowRight') move(1, 0);
      e.preventDefault();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });
  return (
    <div className="mini-game">
      <p className="mini-sub">Steps: {steps} — arrows to move (or buttons below)</p>
      <div className="maze-grid">
        {MAZE.map((row, y) => row.split('').map((c, x) => (
          <span key={`${x}-${y}`} className={`maze-cell ${c === '#' ? 'wall' : ''} ${pos[0] === x && pos[1] === y ? 'me' : ''} ${c === 'E' ? 'exit' : ''}`}>{pos[0] === x && pos[1] === y ? '🧝‍♀️' : c === 'E' ? '🚪' : ''}</span>
        )))}
      </div>
      <div className="maze-pad">
        <button onClick={() => move(0, -1)}>⬆</button>
        <div><button onClick={() => move(-1, 0)}>⬅</button><button onClick={() => move(0, 1)}>⬇</button><button onClick={() => move(1, 0)}>➡</button></div>
      </div>
    </div>
  );
}

// ============ 7. Bubble Pop ============
interface Bubble { id: number; x: number; y: number; s: number; vx: number; color: string }
export function BubblePop({ onComplete }: GameProps) {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const idRef = useRef(0);
  useEffect(() => {
    const t = setInterval(() => setTime(x => { if (x <= 1) { clearInterval(t); return 0; } return x - 1; }), 1000);
    const sp = setInterval(() => {
      setBubbles(b => [...b, {
        id: idRef.current++, x: Math.random() * 84 + 4, y: 100, s: 0.7 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 4, color: ['#6bd5ff', '#ff8ab5', '#ffd166', '#9dff6b'][Math.floor(Math.random() * 4)]
      }]);
    }, 420);
    return () => { clearInterval(t); clearInterval(sp); };
  }, []);
  useRaf((dt) => {
    setBubbles(b => b.map(x => ({ ...x, y: x.y - 9 * x.s * dt * 4, x: x.x + x.vx * dt }))
      .filter(x => x.y > -8));
  });
  useEffect(() => { if (time === 0) onComplete(score); }, [time]);
  return (
    <div className="mini-game bubble-arena">
      <p className="mini-sub">Time: {time}s — Score: {score}</p>
      <div className="bubble-field">
        {bubbles.map(b => (
          <button key={b.id} className="bubble" style={{ left: `${b.x}%`, top: `${b.y}%`, transform: `scale(${b.s})`, background: `radial-gradient(circle at 35% 30%, #ffffffaa, ${b.color})` }}
            onClick={() => { audio.pop(); setScore(s => s + 5); setBubbles(bs => bs.filter(x => x.id !== b.id)); }} />
        ))}
      </div>
    </div>
  );
}

// ============ 8. Flappy Flying ============
export function FlappyFly({ onComplete }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ y: 50, vy: 0, pipes: [] as { x: number; gapY: number; scored?: boolean }[], score: 0, over: false, t: 0 });
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    const cv = canvasRef.current!;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    const W = cv.width, H = cv.height;
    const loop = () => {
      const s = state.current;
      if (started.current && !s.over) {
        s.t += 0.016;
        s.vy += 480 * 0.016;
        s.y += s.vy * 0.016 * 60 / 60;
        s.y = Math.max(10, Math.min(H - 10, s.y));
        if (s.pipes.length === 0 || s.pipes[s.pipes.length - 1].x < W - 190) {
          s.pipes.push({ x: W + 30, gapY: 80 + Math.random() * (H - 220) });
        }
        for (const p of s.pipes) p.x -= 130 * 0.016 * 60;
        s.pipes = s.pipes.filter(p => p.x > -60);
        for (const p of s.pipes) {
          if (Math.abs(p.x - 100) < 34 && (s.y < p.gapY - 45 || s.y > p.gapY + 45)) {
            s.over = true; setOver(true); audio.wrong();
            setTimeout(() => onComplete(s.score * 10), 800);
          }
          if (!p.scored && p.x < 100) { p.scored = true; s.score++; setScore(s.score); audio.pickup(); }
        }
      }
      // draw
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#7ec8ff'); grad.addColorStop(1, '#d9f2ff');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#2f9e44';
      ctx.fillRect(0, H - 22, W, 22);
      for (const p of s.pipes) {
        ctx.fillStyle = '#5fb862';
        ctx.fillRect(p.x, 0, 52, p.gapY - 45);
        ctx.fillRect(p.x, p.gapY + 45, 52, H);
      }
      // bird
      ctx.font = '28px serif';
      ctx.fillText('🕊️', 86, s.y + 10);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const flap = () => {
    if (over) return;
    started.current = true;
    state.current.vy = -180;
    audio.jump();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); flap(); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  return (
    <div className="mini-game">
      <p className="mini-sub">Score: {score} — tap/click or press Space to flap</p>
      <canvas ref={canvasRef} width={480} height={360} className="game-canvas" onPointerDown={flap} />
      {!started.current && !over && <p className="mini-note">Tap to start flying!</p>}
    </div>
  );
}

// ============ 9. Match Three ============
const GEMS = ['💎', '🔶', '🟢', '🔵', '🟣'];
export function MatchThree({ onComplete }: GameProps) {
  const N = 8;
  const genCell = () => ({ g: GEMS[Math.floor(Math.random() * GEMS.length)] });
  const [grid, setGrid] = useState(() => Array.from({ length: N * N }, genCell));
  const [sel, setSel] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(10);

  const findMatches = (g: { g: string }[]) => {
    const toClear = new Set<number>();
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N - 2; c++) {
        const i = r * N + c;
        if (g[i].g === g[i + 1].g && g[i].g === g[i + 2].g) { toClear.add(i); toClear.add(i + 1); toClear.add(i + 2); }
      }
    }
    for (let c = 0; c < N; c++) {
      for (let r = 0; r < N - 2; r++) {
        const i = r * N + c;
        if (g[i].g === g[i + N].g && g[i].g === g[i + 2 * N].g) { toClear.add(i); toClear.add(i + N); toClear.add(i + 2 * N); }
      }
    }
    return toClear;
  };

  useEffect(() => {
    const m = findMatches(grid);
    if (m.size > 0) {
      audio.pickup();
      const t = setTimeout(() => {
        setGrid(cur => {
          const g = cur.map((c, i) => m.has(i) ? genCell() : c);
          return g;
        });
        setScore(s => s + m.size * 5);
      }, 250);
      return () => clearTimeout(t);
    }
  }, [grid]);

  useEffect(() => {
    if (moves <= 0) setTimeout(() => onComplete(score), 500);
  }, [moves]);

  const click = (i: number) => {
    if (sel === null) { setSel(i); audio.click(); return; }
    if (sel === i) { setSel(null); return; }
    const r1 = Math.floor(sel / N), c1 = sel % N, r2 = Math.floor(i / N), c2 = i % N;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) { setSel(i); return; }
    const g = [...grid];
    [g[sel], g[i]] = [g[i], g[sel]];
    if (findMatches(g).size === 0) { audio.wrong(); setSel(null); return; }
    audio.pop();
    setGrid(g);
    setSel(null);
    setMoves(m => m - 1);
  };
  return (
    <div className="mini-game">
      <p className="mini-sub">Moves left: {moves} — Score: {score}</p>
      <div className="m3-grid">
        {grid.map((c, i) => (
          <button key={i} className={`m3-cell ${sel === i ? 'sel' : ''}`} onClick={() => click(i)}>{c.g}</button>
        ))}
      </div>
    </div>
  );
}

// ============ 10. Treasure Hunt ============
export function TreasureHunt({ onComplete }: GameProps) {
  const SIZE = 6;
  const treasures = useRef(new Set(Array.from({ length: 6 }, () => Math.floor(Math.random() * SIZE * SIZE)))).current;
  const [dug, setDug] = useState<Set<number>>(new Set());
  const [found, setFound] = useState(0);
  const [tries, setTries] = useState(12);
  const dig = (i: number) => {
    if (dug.has(i) || tries <= 0) return;
    audio.click();
    const d = new Set(dug); d.add(i); setDug(d);
    if (treasures.has(i)) {
      audio.pickup();
      const f = found + 1;
      setFound(f);
      if (f === 6) setTimeout(() => onComplete(Math.max(40, 130 - (12 - tries) * 3)), 350);
    } else {
      audio.wrong();
      setTries(t => t - 1);
      if (tries <= 1) setTimeout(() => onComplete(Math.max(10, found * 10)), 400);
    }
  };
  return (
    <div className="mini-game">
      <p className="mini-sub">Found: {found}/6 — Tries left: {tries}</p>
      <div className="hunt-grid">
        {Array.from({ length: SIZE * SIZE }).map((_, i) => (
          <button key={i} className={`hunt-cell ${dug.has(i) ? 'dug' : ''}`} onClick={() => dig(i)}>
            {dug.has(i) ? (treasures.has(i) ? '💰' : '🌊') : '🏝️'}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============ 11. Endless Runner ============
export function EndlessRunner({ onComplete }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ y: 0, vy: 0, obstacles: [] as { x: number; w: number; h: number }[], speed: 3.4, dist: 0, over: false });
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const started = useRef(false);
  const GROUND = 300;
  useEffect(() => {
    const cv = canvasRef.current!;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    const loop = () => {
      const s = state.current;
      const W = cv.width;
      if (started.current && !s.over) {
        s.dist += s.speed * 0.016 * 60;
        s.speed = 3.4 + s.dist / 900;
        if (s.obstacles.length === 0 || s.obstacles[s.obstacles.length - 1].x < W - 160 - Math.random() * 160) {
          const h = Math.random() < 0.5 ? 34 : 54;
          s.obstacles.push({ x: W + 30, w: 30 + Math.random() * 24, h });
        }
        for (const o of s.obstacles) o.x -= s.speed;
        s.obstacles = s.obstacles.filter(o => o.x > -70);
        s.vy -= 1550 * 0.016;
        s.y += s.vy * 0.016;
        if (s.y < 0) { s.y = 0; s.vy = 0; }
        for (const o of s.obstacles) {
          if (o.x < 118 && o.x + o.w > 66 && s.y < o.h) {
            s.over = true; setOver(true); audio.wrong();
            setTimeout(() => onComplete(Math.round(s.dist)), 800);
          }
        }
        setScore(Math.round(s.dist));
      }
      // draw
      const grad = ctx.createLinearGradient(0, 0, 0, cv.height);
      grad.addColorStop(0, '#ffd89b'); grad.addColorStop(1, '#ff9a76');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, cv.height);
      ctx.fillStyle = '#c98a5e'; ctx.fillRect(0, GROUND, W, cv.height - GROUND);
      ctx.fillStyle = '#2f9e44';
      for (let i = 0; i < 8; i++) ctx.fillRect(((i * 90 - (s.dist * 1.2) % 90) + 90) % (W + 90) - 45, GROUND - 8, 50, 8);
      for (const o of s.obstacles) {
        ctx.fillStyle = '#5a4632';
        ctx.fillRect(o.x, GROUND - o.h, o.w, o.h);
      }
      ctx.font = '34px serif';
      ctx.fillText(s.vy !== 0 || s.y > 0 ? '🤸' : '🏃', 70, GROUND - s.y - 6);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const jump = () => {
    if (over) return;
    started.current = true;
    const s = state.current;
    if (s.y === 0) { s.vy = 560; audio.jump(); }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); jump(); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  return (
    <div className="mini-game">
      <p className="mini-sub">Distance: {score} — Space / tap to jump</p>
      <canvas ref={canvasRef} width={480} height={340} className="game-canvas" onPointerDown={jump} />
    </div>
  );
}

// ============ 12. Rhythm Tap ============
export function RhythmTap({ onComplete }: GameProps) {
  const LANES = 4;
  const KEYS = ['D', 'F', 'J', 'K'];
  const [notes, setNotes] = useState<{ id: number; lane: number; y: number; hit: boolean }[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [time, setTime] = useState(35);
  const idRef = useRef(0);
  useEffect(() => {
    const t = setInterval(() => setTime(x => { if (x <= 1) { clearInterval(t); return 0; } return x - 1; }), 1000);
    const sp = setInterval(() => {
      setNotes(n => [...n, { id: idRef.current++, lane: Math.floor(Math.random() * LANES), y: -8, hit: false }]);
    }, 480);
    return () => { clearInterval(t); clearInterval(sp); };
  }, []);
  useRaf((dt) => {
    setNotes(ns => ns.map(n => ({ ...n, y: n.y + 90 * dt })).filter(n => n.y < 100 && !n.hit));
  });
  useEffect(() => { if (time === 0) onComplete(score); }, [time]);
  const hit = (lane: number) => {
    const target = notes.find(n => n.lane === lane && n.y > 76 && n.y < 98 && !n.hit);
    if (target) {
      audio.pop();
      setScore(s => s + 10 + combo);
      setCombo(c => c + 1);
      setNotes(ns => ns.map(n => n.id === target.id ? { ...n, hit: true } : n));
    } else {
      audio.wrong();
      setCombo(0);
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const i = KEYS.indexOf(e.key.toUpperCase());
      if (i >= 0) hit(i);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });
  return (
    <div className="mini-game">
      <p className="mini-sub">Time: {time}s — Score: {score} — Combo: {combo} (keys {KEYS.join(' ')})</p>
      <div className="rhythm-field">
        {[0, 1, 2, 3].map(l => (
          <div key={l} className="rhythm-lane" onPointerDown={() => hit(l)}>
            {notes.filter(n => n.lane === l && !n.hit).map(n => (
              <span key={n.id} className={`rhythm-note ${n.y > 76 && n.y < 98 ? 'zone' : ''}`} style={{ top: `${n.y}%` }}>🎵</span>
            ))}
            <span className="rhythm-key">{KEYS[l]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ 13. Island Bowling ============
export function Bowling({ onComplete }: GameProps) {
  const [phase, setPhase] = useState<'aim' | 'power' | 'roll' | 'done'>('aim');
  const [aim, setAim] = useState(0);
  const [power, setPower] = useState(0);
  const [pins, setPins] = useState(10);
  const [rolls, setRolls] = useState(2);
  const rafRef = useRef<number>(0);
  useEffect(() => {
    if (phase !== 'power') return;
    let dir = 1;
    const t = setInterval(() => {
      setPower(p => {
        const n = p + dir * 2.4;
        if (n >= 100) dir = -1;
        if (n <= 5) dir = 1;
        return n;
      });
    }, 16);
    return () => clearInterval(t);
  }, [phase]);
  const throwBall = () => {
    if (phase !== 'power') { setPhase('power'); return; }
    setPhase('roll');
    audio.jump();
    // simulate
    const accuracy = 1 - Math.min(1, Math.abs(aim) / 60);
    const pw = power / 100;
    const knock = Math.round((accuracy * 0.85 + pw * 0.5) * pins * (0.9 + Math.random() * 0.25));
    const felled = Math.max(0, Math.min(pins, knock));
    let t = 0;
    const anim = () => {
      t += 0.016;
      setAim(a => a);
      if (t > 1.6) {
        cancelAnimationFrame(rafRef.current);
        setPins(p => Math.max(0, p - felled));
        audio.reward();
        const r = rolls - 1;
        setRolls(r);
        if (r === 0 || pins - felled === 0) {
          setPhase('done');
          const score = Math.round((10 - Math.max(0, pins - felled)) * 10 + (pins - felled === 0 ? 50 : 0));
          setTimeout(() => onComplete(score), 700);
        } else {
          setPhase('aim');
          setPower(0);
        }
      } else rafRef.current = requestAnimationFrame(anim);
    };
    rafRef.current = requestAnimationFrame(anim);
  };
  return (
    <div className="mini-game">
      <p className="mini-sub">Pins standing: {pins} — Rolls left: {rolls}</p>
      <div className="bowl-lane">
        <div className="bowl-pins">{'🎳'.repeat(Math.max(0, pins)).slice(0, 20)}</div>
        {phase === 'roll' && <div className="bowl-ball roll">⚪</div>}
        {phase !== 'roll' && <div className="bowl-ball" style={{ marginLeft: `${aim}px` }}>⚪</div>}
        {phase === 'power' && <div className="power-bar"><div className="power-fill" style={{ width: `${power}%` }} /></div>}
      </div>
      <div className="bowl-controls">
        <input type="range" min={-60} max={60} value={aim} onChange={e => setAim(+e.target.value)} disabled={phase === 'roll'} />
        <button className="gbtn gbtn-primary" onClick={throwBall} disabled={phase === 'roll'}>{phase === 'aim' ? 'LOCK AIM' : phase === 'power' ? 'THROW!' : '...'}</button>
      </div>
    </div>
  );
}

// ============ 14. Penalty Shootout ============
export function PenaltyShootout({ onComplete }: GameProps) {
  const [shot, setShot] = useState(0);
  const [goals, setGoals] = useState(0);
  const [dir, setDir] = useState<number | null>(null);
  const [keeper, setKeeper] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const zones = ['⬅️ LEFT', '⬆️ CENTER', 'RIGHT ➡️'];
  const shoot = (d: number) => {
    setDir(d);
    const k = Math.floor(Math.random() * 3);
    setKeeper(k);
    const scored = d !== k;
    audio.jump();
    setTimeout(() => {
      setResult(scored ? 'GOAL! 🎉' : 'Saved! 😅');
      if (scored) { setGoals(g => g + 1); audio.reward(); } else audio.wrong();
      setTimeout(() => {
        setResult(null); setDir(null);
        const s = shot + 1;
        setShot(s);
        if (s >= 5) onComplete(goals * 20 + (goals === 5 ? 30 : 0));
      }, 1100);
    }, 900);
  };
  return (
    <div className="mini-game">
      <p className="mini-sub">Shot {shot + 1}/5 — Goals: {goals}</p>
      <div className={`goal-net ${dir !== null ? 'shooting' : ''}`}>
        <div className={`keeper k${dir !== null ? keeper : 'x'}`}>🧍</div>
        <div className="ball-flying" style={{ display: dir !== null ? 'block' : 'none' }}>⚽</div>
        {result && <div className="shoot-result">{result}</div>}
      </div>
      <div className="shoot-controls">
        {zones.map((z, i) => (
          <button key={i} className="gbtn gbtn-secondary" disabled={dir !== null} onClick={() => shoot(i)}>{z}</button>
        ))}
      </div>
    </div>
  );
}
