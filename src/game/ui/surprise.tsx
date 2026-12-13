'use client';
// ASWIN'S SPECIAL SURPRISE — "A Little Something Special, Made Just for You."
// Phases: invitation -> garden -> birthday room -> wish -> candles -> cake -> message -> bonus
import React, { useEffect, useRef, useState } from 'react';
import { SurpriseEngine, SurprisePhase } from '../surprise';
import { useStore } from '../store';
import { audio } from '../audio';
import { ASWIN_MESSAGE, GAME } from '../data/config';

export function SurpriseScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SurpriseEngine | null>(null);
  const save = useStore(s => s.save);
  const patchSave = useStore(s => s.patchSave);
  const setScreen = useStore(s => s.setScreen);
  const award = useStore(s => s.award);
  const showToast = useStore(s => s.showToast);
  const [phase, setPhase] = useState<SurprisePhase>('invitation');
  const [wishText, setWishText] = useState('');
  const [micReady, setMicReady] = useState<null | boolean>(null);
  const [blowPct, setBlowPct] = useState(0);
  const [candlesDone, setCandlesDone] = useState(false);
  const [cakeCut, setCakeCut] = useState(false);
  const [typed, setTyped] = useState('');
  const [messageDone, setMessageDone] = useState(false);
  const [discovery, setDiscovery] = useState<string | null>(null);
  const [exitAsk, setExitAsk] = useState(false);
  const voiceRef = useRef<HTMLAudioElement | null>(null);

  // boot engine once
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new SurpriseEngine(canvasRef.current, {
      onPrompt: () => { /* interactions are proximity based */ },
      onDiscovery: (id, message) => {
        setDiscovery(message);
        patchSave(s => { s.surprise.discoveries[id] = true; });
        setTimeout(() => setDiscovery(null), 2600);
      }
    });
    engineRef.current = engine;
    // start where she left off
    const startPhase = save.surprise.started && save.surprise.phase > 0
      ? (['invitation', 'garden', 'birthdayroom', 'wish', 'candles', 'cakecut', 'message', 'bonus'][Math.min(7, save.surprise.phase)] as SurprisePhase)
      : 'invitation';
    engine.setPhase(startPhase);
    setPhase(startPhase);
    return () => { engine.dispose(); engineRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // mark started
  useEffect(() => {
    patchSave(s => { s.surprise.started = true; s.surprise.phase = Math.max(s.surprise.phase, PHASES.indexOf(phase)); });
    engineRef.current?.setPhase(phase);
    audio.setMood(phase === 'birthdayroom' || phase === 'wish' || phase === 'candles' || phase === 'cakecut' ? 'birthday' : 'night');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // typewriter + Aswin's voice for the personal message
  useEffect(() => {
    if (phase !== 'message') return;
    setTyped('');
    setMessageDone(false);
    // play the recorded message softly
    try {
      const el = voiceRef.current;
      if (el) { el.currentTime = 0; el.volume = 0.9; void el.play().catch(() => { /* autoplay may be blocked until a gesture */ }); }
    } catch { /* ignore */ }
    let i = 0;
    const t = setInterval(() => {
      i += 2;
      setTyped(ASWIN_MESSAGE.slice(0, i));
      if (i % 6 === 0) audio.typewriter();
      if (i >= ASWIN_MESSAGE.length) {
        clearInterval(t);
        setMessageDone(true);
        patchSave(s => { s.surprise.completed = true; });
        award('surprise_done');
        audio.achievement();
      }
    }, 24);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // blow meter polling
  useEffect(() => {
    if (phase !== 'candles') return;
    const t = setInterval(() => {
      const pct = engineRef.current?.getBlowProgress() ?? 0;
      setBlowPct(Math.min(1, pct));
      if (engineRef.current?.candlesOut()) setCandlesDone(true);
    }, 120);
    return () => clearInterval(t);
  }, [phase]);

  React.useEffect(() => {
    if (phase !== 'message' && voiceRef.current) {
      try { voiceRef.current.pause(); } catch { /* ignore */ }
    }
  }, [phase]);

  const enableMic = async () => {
    const ok = await engineRef.current?.enableMicBlow();
    setMicReady(!!ok);
    if (ok) showToast('Microphone ready — blow towards the screen!', '🎤');
    else showToast('Microphone unavailable — use the touch button', '👆');
  };

  const touchBlow = () => {
    engineRef.current?.touchBlow(0.4);
    audio.blow();
  };

  const doCut = () => {
    engineRef.current?.cutCake();
    setCakeCut(true);
  };

  const makeWish = () => {
    patchSave(s => { s.surprise.wish = wishText; });
    audio.unlock();
    setPhase('candles');
  };

  const exitSurprise = () => setExitAsk(true);

  return (
    <div className="app-root">
      <audio ref={voiceRef} src="/assets/audio/aswin_message.mp3" preload="auto" className="sr-only" />
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />

      {/* top bar */}
      <div className="hud" style={{ pointerEvents: 'none' }}>
        <div className="hud-top">
          <div className="hud-chip hud-zone" style={{ pointerEvents: 'auto' }}>
            💝 Aswin's Special Surprise
          </div>
          <button className="gbtn gbtn-secondary" style={{ pointerEvents: 'auto', minHeight: 44, fontSize: 13 }} onClick={exitSurprise}>
            EXIT SPECIAL WORLD
          </button>
        </div>
      </div>

      {/* discovery toast */}
      {discovery && (
        <div className="toast" style={{ top: 80 }}>
          <span>🌟</span>
          <span>{discovery}</span>
        </div>
      )}

      {/* PHASE 1: MYSTERIOUS INVITATION */}
      {phase === 'invitation' && (
        <div className="surprise-veil">
          <div className="panel" style={{ textAlign: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/ui/icons/icon_envelope.webp" alt="invitation" style={{ width: 110, borderRadius: 16, margin: '0 auto 12px', display: 'block' }} />
            <h2>A MYSTERIOUS INVITATION</h2>
            <p className="surprise-text">{"Hey Sishna!\n\nI have hidden something special somewhere in this world.\n\nBut you cannot simply open it.\n\nYou'll have to find your way through a little adventure first.\n\nAre you ready?"}</p>
            <div className="surprise-btns">
              <button className="gbtn gbtn-primary" onClick={() => setPhase('garden')}>START MY SPECIAL ADVENTURE</button>
              <button className="gbtn gbtn-secondary" onClick={() => setScreen('menu')}>NOT YET</button>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 2: SECRET GARDEN */}
      {phase === 'garden' && (
        <div className="hud" style={{ pointerEvents: 'none' }}>
          <div className="hud-prompt" style={{ bottom: 90, pointerEvents: 'auto' }}>
            🦋 Follow the glowing butterflies • find 3 garden stars • open the chest
          </div>
          {/* virtual joystick */}
          <div className="joystick" ref={el => {
            if (!el) return;
            let active = false; let cx = 0, cy = 0;
            const start = (e: PointerEvent) => {
              active = true;
              const r = el.getBoundingClientRect();
              cx = r.left + r.width / 2; cy = r.top + r.height / 2;
              move(e);
            };
            const move = (e: PointerEvent) => {
              if (!active) return;
              const dx = e.clientX - cx, dy = e.clientY - cy;
              const dist = Math.min(46, Math.hypot(dx, dy));
              const ang = Math.atan2(dy, dx);
              const knob = el.querySelector('.knob') as HTMLElement;
              if (knob) knob.style.transform = `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px))`;
              engineRef.current?.setJoystick(Math.cos(ang) * (dist / 46), Math.sin(ang) * (dist / 46), true);
            };
            const end = () => {
              active = false;
              const knob = el.querySelector('.knob') as HTMLElement;
              if (knob) knob.style.transform = 'translate(-50%,-50%)';
              engineRef.current?.setJoystick(0, 0, false);
            };
            el.onpointerdown = start;
            window.onpointermove = move;
            window.onpointerup = end;
          }}>
            <div className="knob" />
          </div>
        </div>
      )}

      {/* PHASE 3: BIRTHDAY ROOM */}
      {phase === 'birthdayroom' && (
        <div className="surprise-veil">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2>THE SPECIAL BIRTHDAY ROOM</h2>
            <p className="surprise-text">{"Finally, Sishna!\n\nYou found your special place.\n\nBut wait... there's one more little thing to do."}</p>
            <div className="surprise-btns">
              <button className="gbtn gbtn-primary" onClick={() => setPhase('wish')}>LET'S CELEBRATE</button>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 4: MAKE A WISH */}
      {phase === 'wish' && (
        <div className="surprise-veil">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2>CLOSE YOUR EYES AND MAKE A WISH</h2>
            <p className="surprise-text">{"Take a deep breath.\n\nNow close your eyes for a moment.\n\nThink of something you really wish for.\n\nDon't tell anyone. Keep your wish a secret.\n\nOpen your eyes whenever you're ready."}</p>
            <input
              type="password"
              placeholder="Your secret wish (kept only on your device)"
              value={wishText}
              onChange={e => setWishText(e.target.value)}
              style={{
                width: 'min(80vw, 380px)', padding: '12px 16px', borderRadius: 12,
                border: '1px solid rgba(245,196,81,0.5)', background: 'rgba(255,243,217,0.08)',
                color: 'var(--cream)', fontSize: 15, textAlign: 'center'
              }}
            />
            <div className="surprise-btns">
              <button className="gbtn gbtn-primary" onClick={makeWish}>✨ MY WISH IS READY</button>
              <button className="gbtn gbtn-secondary" onClick={() => setPhase('candles')}>SKIP (no wish written)</button>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 5: CANDLE BLOWING */}
      {phase === 'candles' && !candlesDone && (
        <div className="surprise-veil" style={{ background: 'transparent', backdropFilter: 'none' }}>
          <div className="panel" style={{ textAlign: 'center', padding: '26px 30px' }}>
            <h2>BLOW THE CANDLES!</h2>
            <p className="mini-note">Two ways: blow into your microphone, or press & hold the button.</p>
            <div className="blow-meter"><div className="fill" style={{ width: `${blowPct * 100}%` }} /></div>
            {micReady === null && (
              <div className="surprise-btns">
                <button className="gbtn gbtn-primary" onClick={enableMic}>🎤 USE MY MICROPHONE</button>
                <button className="gbtn gbtn-secondary" onClick={() => setMicReady(false)}>USE TOUCH INSTEAD</button>
              </div>
            )}
            {micReady === false && (
              <button className="gbtn gbtn-primary" style={{ minHeight: 74, minWidth: 220, fontSize: 20 }}
                onPointerDown={() => {
                  const iv = setInterval(() => engineRef.current?.touchBlow(0.05), 50);
                  const up = () => { clearInterval(iv); window.removeEventListener('pointerup', up); };
                  window.addEventListener('pointerup', up);
                }}>
                PRESS & HOLD TO BLOW
              </button>
            )}
            {micReady === true && <p className="surprise-text">🎤 Listening... blow gently at your screen!</p>}
          </div>
        </div>
      )}

      {phase === 'candles' && candlesDone && (
        <div className="surprise-veil">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: 32 }}>YAYYYYY! YOU DID IT! 🎉</h2>
            <p>All candles are out. The room is glowing with celebration!</p>
            <div className="surprise-btns">
              <button className="gbtn gbtn-primary" onClick={() => setPhase('cakecut')}>CUT THE CAKE →</button>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 6: CAKE CUTTING */}
      {phase === 'cakecut' && (
        <div className="surprise-veil" style={{ background: 'transparent', backdropFilter: 'none' }}>
          <div className="panel" style={{ textAlign: 'center', padding: '22px 30px' }}>
            <h2>CUT THE CAKE</h2>
            {!cakeCut ? (
              <>
                <p>Grab the knife and make your cut!</p>
                <div className="cake-knife" onPointerDown={doCut} role="button" aria-label="cut the cake">🔪 → 🎂</div>
                <div className="surprise-btns">
                  <button className="gbtn gbtn-primary" onClick={doCut}>CUT IT!</button>
                </div>
              </>
            ) : (
              <>
                <p>Delicious! Pick your slice... and enjoy every bit of it.</p>
                <div className="surprise-btns">
                  <button className="gbtn gbtn-primary" onClick={() => setPhase('message')}>A MESSAGE FROM ASWIN →</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* PHASE 7: ASWIN'S PERSONAL MESSAGE */}
      {phase === 'message' && (
        <div className="surprise-veil">
          <div className="panel" style={{ maxWidth: 'min(94vw, 620px)' }}>
            <h2>A PERSONAL MESSAGE</h2>
            <div className="typewriter gold-text">{typed}{!messageDone && <span style={{ opacity: 0.8 }}>▌</span>}</div>
            {messageDone && (
              <div className="surprise-btns">
                <button className="gbtn gbtn-primary" onClick={() => setPhase('bonus')}>EXPLORE BONUS SECRETS →</button>
                <button className="gbtn gbtn-secondary" onClick={() => { setPhase('invitation'); }}>REPLAY MY SPECIAL SURPRISE</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PHASE 8: BONUS SECRETS */}
      {phase === 'bonus' && (
        <div className="surprise-veil">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2>BONUS SECRETS & TREATS</h2>
            <div className="panel-card" style={{ textAlign: 'left' }}>
              <h3 className="gold-text">🎂 Secret message behind the cake</h3>
              <p style={{ fontSize: 14 }}>&quot;You found everything. I am so proud of you. — Aswin&quot;</p>
            </div>
            <div className="panel-card" style={{ textAlign: 'left' }}>
              <h3 className="gold-text">🎁 Birthday wish generator</h3>
              <button className="gbtn gbtn-secondary" style={{ minHeight: 44, fontSize: 13 }} onClick={() => showToast(BONUS_WISHES[Math.floor(Math.random() * BONUS_WISHES.length)], '🎁')}>
                GENERATE A WISH
              </button>
            </div>
            <div className="panel-card" style={{ textAlign: 'left' }}>
              <h3 className="gold-text">😂 Random funny challenge from Aswin</h3>
              <button className="gbtn gbtn-secondary" style={{ minHeight: 44, fontSize: 13 }} onClick={() => showToast(FUNNY_CHALLENGES[Math.floor(Math.random() * FUNNY_CHALLENGES.length)], '😂')}>
                CHALLENGE ME
              </button>
            </div>
            <div className="panel-card" style={{ textAlign: 'left' }}>
              <h3 className="gold-text">🏆 Special birthday trophy</h3>
              <p style={{ fontSize: 14 }}>Awarded for completing the Special Surprise — check your achievements!</p>
            </div>
            <div className="surprise-btns">
              <button className="gbtn gbtn-primary" onClick={() => { setScreen('world'); }}>EXPLORE MY WORLD AGAIN</button>
              <button className="gbtn gbtn-secondary" onClick={() => setPhase('invitation')}>REPLAY MY SPECIAL SURPRISE</button>
            </div>
          </div>
        </div>
      )}

      {/* exit companion choice (doc section 27) */}
      {exitAsk && (
        <div className="surprise-veil">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2>Before you leave...</h2>
            <p>Would you like Aswin to accompany you outside?</p>
            <div className="surprise-btns">
              <button className="gbtn gbtn-primary" onClick={() => {
                patchSave(s => { s.companionAswin = true; });
                setScreen('world');
              }}>YES, COME WITH ME ❤️</button>
              <button className="gbtn gbtn-secondary" onClick={() => {
                patchSave(s => { s.companionAswin = false; });
                setScreen('menu');
              }}>SEE YOU SOON 👋</button>
            </div>
          </div>
        </div>
      )}

      <div className="credit-line" style={{ zIndex: 8 }}>{GAME.credit} — {GAME.tagline}</div>
    </div>
  );
}

const PHASES: SurprisePhase[] = ['invitation', 'garden', 'birthdayroom', 'wish', 'candles', 'cakecut', 'message', 'bonus'];

const BONUS_WISHES = [
  'May every little thing this year make you smile the way this world was made to.',
  'Wishing you adventures that feel like magic and days that feel like Golden Beach sunsets.',
  'May your year be full of stars — the kind you find and the kind you become.',
  'Here is to new memories, sweet surprises and endless little adventures!'
];

const FUNNY_CHALLENGES = [
  'Challenge: sing your favourite song... in whisper mode!',
  'Challenge: laugh for 10 seconds without smiling first. Impossible!',
  'Challenge: say "Sishna World" five times fast!',
  'Challenge: do your happy dance — the one nobody knows about.',
  'Challenge: blow an imaginary candle with your eyes closed. Practice for next year!'
];
