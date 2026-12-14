import React, { useEffect, useRef, useState } from 'react';
import './SleepyCat.css';
// Change these two lines if your file names differ (they are case sensitive)
import catSleep from './assets/sitesleep.png';
import catAwake from './assets/siteawake.png';

// What the cat says when it wakes up. One is picked at random each time.
// Tip: keep them to about 13 letters or fewer so they fit over the cat.
const PHRASES = [
  'Let me eep',
  'shh, eeping',
  '5 more min',
  'Meow you!',
  'Snoozzzing...',
  "I'm Tired",
  "I'm no waky",
  'You Potato!',
  'Paw Off!',
  "I'k where u eep",
  'Send Snacks',
];

const ARC_TILT = 16;   // degrees the end letters lean (bigger = rounder curve)
const ARC_DROP = 0.5;  // how far the end letters sit lower, in em (bigger = deeper arch)

// Shuffles the phrase order (Fisher-Yates)
const shuffled = () => {
  const order = PHRASES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const k = Math.floor(Math.random() * (i + 1));
    [order[i], order[k]] = [order[k], order[i]];
  }
  return order;
};

export default function SleepyCat() {
  const [awake, setAwake] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const ref = useRef(null);
  const pointer = useRef(null);
  // phrases not shown yet in this round: "let me eep" (0) always goes first,
  // then the rest in random order
  const queue = useRef(null);
  if (queue.current === null) {
    queue.current = [0, ...shuffled().filter((i) => i !== 0)];
  }
  const lastShown = useRef(-1);

  // Pause all of the cat's animations while it is scrolled out of view.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Every phrase is shown once (in random order) before any repeats.
  const nextPhrase = () => {
    if (queue.current.length === 0) {
      queue.current = shuffled();
      // don't let a new round start with the phrase we just showed
      if (PHRASES.length > 1 && queue.current[0] === lastShown.current) {
        queue.current.push(queue.current.shift());
      }
    }
    lastShown.current = queue.current.shift();
    return lastShown.current;
  };

  const wake = () => {
    setPhraseIndex(nextPhrase());
    setAwake(true);
  };

  // Mouse: hover wakes the cat. Touch / keyboard: tap or Enter toggles it.
  const hover = (value) => (e) => {
    if (e.pointerType !== 'mouse') return;
    if (value) wake();
    else setAwake(false);
  };

  const phrase = PHRASES[phraseIndex];
  const mid = (phrase.length - 1) / 2;

  const classes = [
    'sleepy-cat',
    awake ? 'is-awake' : '',
    onScreen ? '' : 'is-offscreen',
  ].filter(Boolean).join(' ');

  return (
    <button
      ref={ref}
      type="button"
      className={classes}
      aria-label={awake ? 'Let the cat sleep' : 'Wake the cat'}
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      onPointerDown={(e) => { pointer.current = e.pointerType; }}
      onClick={() => {
        if (pointer.current !== 'mouse') {
          if (awake) setAwake(false);
          else wake();
        }
        pointer.current = null;
      }}
    >
      <span className="sleepy-cat__art">
        <span className="sleepy-cat__sleep">
          <img src={catSleep} alt="" draggable="false" />
        </span>
        <img className="sleepy-cat__awake" src={catAwake} alt="" draggable="false" />
      </span>

      <span className="sleepy-cat__zzz" aria-hidden="true">
        <span>z</span>
        <span>z</span>
        <span>z</span>
      </span>
      <span className="sleepy-cat__say" aria-hidden="true">
        {phrase.split('').map((letter, i) => {
          const t = (i - mid) / mid; // -1 (left end) ... 0 (middle) ... 1 (right end)
          return (
            <span
              key={`${phraseIndex}-${i}`}
              className="sleepy-cat__ch"
              style={{ '--rot': t * ARC_TILT, '--drop': t * t * ARC_DROP }}
            >
              <span
                className="sleepy-cat__glyph"
                style={{ '--i': phrase.length - 1 - i }}
              >
                {letter === ' ' ? '\u00A0' : letter}
              </span>
            </span>
          );
        })}
      </span>
    </button>
  );
}