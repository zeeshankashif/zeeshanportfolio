import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import './App.css';
import './cats.css';
import SleepyCat from './SleepyCat';
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { useRepeatableIntersect } from './hooks/useRepeatableIntersect';
import { useMotionValue, useSpring } from 'framer-motion';
// 1. Re-imported Lenis for desktop premium scroll physics
import { ReactLenis } from 'lenis/react';
// ThumbHash placeholders (Projects section only)
import { thumbHashToDataURL } from 'thumbhash';
import PROJECT_THUMBHASHES from './projectThumbhashes';

// Skeleton timing (ms)
const SKELETON_DELAY_MS = 150;   // hero ready before this -> skeleton never appears (e.g. cached refresh)
const SKELETON_MIN_MS = 900;     // once shown, stays at least this long so it never flashes
const HERO_MAX_WAIT_MS = 10000;  // safety net: reveal the page even if something hangs

// Google Apps Script web app that writes names to the Google Sheet
const NAME_SHEET_URL =
  'https://script.google.com/macros/s/AKfycbxVKAGqceW-FxCVyeWfagK_kxKutZPlZZK8TIZZtouLd6hnmKH_USGLF9RXmqHjtmB9/exec';

// Silent, best-effort IP geolocation (no permission prompt, unlike
// navigator.geolocation). Tries several free providers in order and resolves
// to '' only if all of them fail, so it never breaks the name submission.
const LOCATION_TIMEOUT_MS = 4000;
const LOCATION_PROVIDERS = [
  {
    url: 'https://get.geojs.io/v1/ip/geo.json',
    parse: (d) => [d.city, d.region, d.country].filter(Boolean).join(', '),
  },
  {
    url: 'https://ipwho.is/',
    parse: (d) => [d.city, d.region, d.country].filter(Boolean).join(', '),
  },
  {
    url: 'https://ipapi.co/json/',
    parse: (d) => [d.city, d.region, d.country_name].filter(Boolean).join(', '),
  },
];

async function fetchApproxLocation() {
  for (const provider of LOCATION_PROVIDERS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LOCATION_TIMEOUT_MS);
    try {
      const res = await fetch(provider.url, { signal: controller.signal });
      const data = await res.json();
      const loc = provider.parse(data);
      if (loc) return loc;
    } catch (err) {
      // try the next provider
    } finally {
      clearTimeout(timer);
    }
  }
  return '';
}

// One lookup per page load, shared by the visit logger and the name form.
let locationPromise = null;
function getApproxLocation() {
  if (!locationPromise) locationPromise = fetchApproxLocation();
  return locationPromise;
}

// Remembers a visitor's name in their own browser (only if they typed it in
// the form before), so later visits can be logged with it automatically.
const VISITOR_NAME_KEY = 'zx_visitor_name';
const VISIT_LOGGED_KEY = 'zx_visit_logged';

const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'experience', label: 'Skills' },
  { id: 'work', label: 'Work' },
  { id: 'projects', label: 'Projects' },
  { id: 'grading', label: 'Grading' },
  { id: 'about', label: 'About' },
];

const EXPERIENCE = [
  { label: 'Web Development ( newbie )', value: 35, years: '10+ months' },
  { label: 'WordPress', value: 80, years: 'Intermediate level' },
  { label: 'AI Utilization', value: 85, years: 'Advanced level' },
  { label: 'UI/UX Design', value: 82, years: 'Intermediate level' },
  { label: 'Github & Vercel', value: 85, years: 'Advanced level' },
  { label: 'Adobe Lightroom', value: 90, years: 'Expert level' },
];

const WORK_ITEMS = [
  { title: 'Project Engineering', detail: 'I utilize AI to optimize production timelines and enhance output quality. A standard approach for high-level professional work in 2026.' },
  { title: 'Design Systems', detail: 'By leveraging advanced prompting techniques, I can rapidly iterate on complex designs, ensuring a more efficient workflow without compromising on quality.' },
  { title: 'Collaboration', detail: "Sure ! Let me give you a chance to unlock your full potential by collaborating with me. I promise you won't regret it." },
];

const PROJECTS = [
  { name: 'Real Estate', tag: 'Modern', blurb: 'Minimal and Clean', href: 'https://realestatezexan.vercel.app/', image: 'real.avif', },
  { name: 'Toasty', tag: 'Cooking Site', blurb: 'AI Powered Cooking App.', href: 'https://toasty-zexan.vercel.app/', image: 'toasty.avif', },
  { name: 'Sneaky', tag: 'E-Commerce Website', blurb: 'Cool and Stylish', href: 'https://sneaky-zexan.vercel.app/', image: 'sneaky.avif', },
  { name: 'BMW M4', tag: 'Digital Showroom', blurb: 'Tuned by ZEXAN MENCY', href: 'https://bmw-zexan.vercel.app/', image: 'bmw.avif', },
];

const MOTION = [
  { name: 'BLOOM', tag: '', blurb: 'MOTION BALL', href: 'https://bloom-zexan.vercel.app/', image: '011.avif', backgroundPosition: 'center' },
  { name: 'KATANA', tag: '', blurb: 'SWORD IN MOTION', href: 'https://katana-zexan.vercel.app/', image: 'model.avif', backgroundPosition: 'center 100%' },
  { name: 'ARTIMIZE', tag: '', blurb: 'MUSEUM GALLERY', href: 'https://artimize-zexan.vercel.app/', image: 'image.avif', backgroundPosition: 'center 0%' },
  { name: 'OVERCAST', tag: '', blurb: 'WEATHER INFO', href: 'https://overcast-zexan.vercel.app/', image: '112.avif', backgroundPosition: 'center 14%' },
];
const MAK = [
  { name: 'ORIGINAL SITE', tag: '', blurb: 'MAK DEVELOPERS.NET', href: 'https://makdevelopers.net/', image: 'mako.avif', backgroundPosition: 'center', backgroundSize: '150%', backgroundRepeat: 'no-repeat' },
  { name: 'REDESIGNED SITE', tag: '', blurb: 'BY ZEXAN', href: 'https://mak-zexan.vercel.app/', image: 'makr.avif', backgroundPosition: 'center', backgroundSize: '150%', backgroundRepeat: 'no-repeat' },

];

const COLOR_GRADING = [
  { id: 1, title: 'Orange Car', before: 'org.avif', after: 'orgs.avif' },
  { id: 2, title: 'Cars', before: 'cat.avif', after: 'cts.avif' },
  { id: 3, title: 'Alcedo Atthis', before: 'bir.avif', after: 'birs.avif' },
  { id: 4, title: 'BMW M4 G82', before: 'm482.avif', after: 'm482s.avif' },
  { id: 5, title: 'Porsche 911 GT3 RS', before: 'pit.avif', after: 'pits.avif' },
  { id: 6, title: 'BMW WRT RACING', before: 'wr.avif', after: 'wrs.avif' },
  { id: 7, title: '911 vs 296', before: '911.avif', after: '911s.avif' },
  { id: 8, title: 'VENOM HAZE', before: 'uy.avif', after: 'er.avif' }, 
  { id: 9, title: 'ROXY DINO', before: 'rox.avif', after: 'roxs.avif' },
  { id: 10,title: 'Nature', before: 'nat.avif', after: 'nats.avif' },
  { id: 11,title: 'Yellow Warbler', before: 'yell.avif', after: 'yells.avif' },
  { id: 12,title: 'V4', before: 'hom.avif', after: 'homs.avif' },
];

// Running logo marquee (above the Color Grading section).
// Drop monochrome PNG/SVG files into the public/logos folder using these
// exact names, or change `file` below to point anywhere else in /public.
// Logos render as single-color masks, so any transparent-background mark
// works — color is controlled entirely by CSS (see .logo-marquee__mark).
const MARQUEE_LOGOS = [
  { name: 'Porsche', file: 'porsche.png' },
  { name: 'ZEXAN', file: 'zxn.png' },
  { name: 'BMW M', file: 'm.png' },
  { name: 'NFS MW', file: 'nfs.png' },
  { name: 'Aprilia', file: 'aprilia.png' },
  { name: 'Kunos Simulazioni', file: 'kunos.png' },
  { name: 'Assetto Corsa Competizione', file: 'assetto.png' },
  { name: 'F1', file: 'f1.png' },
  { name: 'Red Bull', file: 'redbull.png' },
  { name: 'IMSA', file: 'imsa.png' },
  { name: 'Nürburgring', file: 'nurburgring.png' },
  { name: 'AMG', file: 'amg.png' },

];


// Lenis settings for desktop only (phones use native scrolling)
const DESKTOP_LENIS_OPTIONS = { lerp: 0.14, duration: 1.2, syncTouch: false };

// Exact unchanged scroll function as explicitly requested
function scrollToId(id) {
  if (id === 'home') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

// Placeholder shown in place of the hero while the real hero (avatar image +
// copy) is still loading. Lives OUTSIDE app-entrance-wrapper on purpose: that
// wrapper is opacity:0 while loading, so anything inside it stays invisible —
// this sits on top of it instead and fades itself out once heroReady flips.
//
// Phones keep the original hand-tuned bars. Desktop/tablet reuse the real
// hero's own elements and classes with the text made transparent and a
// shimmer painted on top (.skeleton-ghost in App.css), so every size matches
// the real hero exactly and stays matched when the hero CSS changes.
function HeroSkeleton({ hidden, phone }) {
  if (phone) {
    return (
      <div className={`hero hero-skeleton ${hidden ? 'hero-skeleton--hidden' : ''}`} aria-hidden="true">
        <div className="hero-inner">
          <div className="hero-visual">
            <div className="hero-avatar-frame skeleton-shimmer" />
          </div>
          <div className="hero-copy">
            <span className="skeleton-shimmer skeleton-line skeleton-line--eyebrow" />
            <span className="skeleton-shimmer skeleton-line skeleton-line--title-a" />
            <span className="skeleton-shimmer skeleton-line skeleton-line--title-b" />
            <span className="skeleton-shimmer skeleton-line skeleton-line--sub" />
            <div className="hero-ctas">
              <span className="skeleton-shimmer skeleton-pill" />
              <span className="skeleton-shimmer skeleton-pill" />
              <span className="skeleton-shimmer skeleton-pill skeleton-pill--wide" />
              <span className="skeleton-shimmer skeleton-pill skeleton-pill--mobile-only" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`hero hero-skeleton ${hidden ? 'hero-skeleton--hidden' : ''}`} aria-hidden="true">
      <div className="hero-inner">
        <div className="hero-visual">
          <div className="hero-avatar-frame skeleton-shimmer" />
        </div>
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow skeleton-ghost skeleton-ghost--text">Portfolio</p>
          <div className="hero-title skeleton-ghost skeleton-ghost--text">Zeeshan Kashif</div>
          <p className="hero-sub skeleton-ghost skeleton-ghost--text">&quot; I DEVELOPE TO DOMINATE &quot;</p>
          <div className="hero-ctas">
            <span className="pill pill--solid skeleton-ghost">Experience</span>
            <span className="pill pill--solid skeleton-ghost">Projects</span>
            <span className="pill pill--ghost skeleton-ghost">LinkedIn</span>
            <span className="pill pill--ghost skeleton-ghost">View CV</span>
            <span className="pill pill--solidd skeleton-ghost">HOVER ON THE PHOTO TO ILLUMINATE MY DREAM !</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------
   LIQUID PRISM GLASS NAVBAR
   Everything under the bar is physically refracted through a thick,
   curved lens (SVG displacement map), so content is stretched and warped
   across the whole pane, not just blurred or tinted.
   - Chromium (Chrome / Edge / Brave / Opera / Android Chrome):
     real refraction via backdrop-filter: url(#filter)
   - Safari / Firefox can't run SVG filters in backdrop-filter, so they get
     a clear-glass fallback (light blur + hairline edge).
   Tweak the whole look from this one object:
------------------------------------------------------------ */
const GLASS = {
  refraction: 55,   // max px the scene is pulled at the rim (bigger = more stretch / warp)
  bezel: 10,        // depth of the curved lens in px (auto-capped to half the nav height)
  bulge: 0.3,       // extra magnification across the whole pane (0 = rim only)
  dispersion: 0.06, // thin colour fringe on contours (0 = none, 0.2 = very rainbow)
  frost: 0.4,       // softening only, keeps the glass clear
};
const GLASS_FILTER_ID = 'zx-real-glass';

function supportsRealGlass() {
  if (typeof navigator === 'undefined' || typeof CSS === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const chromium = /Chrome\/|Chromium\/|Edg\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return chromium && CSS.supports('backdrop-filter', 'url(#a)');
}

// Paints the displacement map for a rounded rectangle.
// R = horizontal shift, G = vertical shift, 128 = no shift.
// Convex-lens profile: the pull is strongest at the edge and eases to the
// centre, plus a gentle pane-wide magnification, so letters under the glass
// get stretched and melted the way a thick lens bends them.
function buildDisplacementMap(w, h, radius, bezel, bulge) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const px = img.data;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(radius, cx, cy);
  const ix = cx - r;
  const iy = cy - r;
  const clamp = (v) => Math.max(-1, Math.min(1, v));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const qx = Math.abs(dx) - ix;
      const qy = Math.abs(dy) - iy;
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const outside = Math.hypot(ox, oy);
      const depth = -(outside + Math.min(Math.max(qx, qy), 0) - r); // px from edge, inward

      let nx = 0;
      let ny = 0; // outward surface normal
      if (outside > 0) {
        nx = (Math.sign(dx) * ox) / outside;
        ny = (Math.sign(dy) * oy) / outside;
      } else if (qx > qy) {
        nx = Math.sign(dx);
      } else {
        ny = Math.sign(dy);
      }

      // rim lens: steep at the edge, flat in the middle
      let mag = 0;
      if (depth > 0 && depth < bezel) {
        const t = depth / bezel;
        mag = Math.pow(1 - t, 1.6);
      }
      // pane-wide magnification toward the centre line (vertical stretch)
      const by = dy / cy;
      const vx = -nx * mag;
      const vy = -ny * mag - by * bulge * (1 - mag);

      const i = (y * w + x) * 4;
      px[i] = 128 + clamp(vx) * 127;
      px[i + 1] = 128 + clamp(vy) * 127;
      px[i + 2] = 128;
      px[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

function Navbar({ theme, onToggleTheme }) {
  const navRef = useRef(null);
  const [realGlass] = useState(supportsRealGlass);
  const [glass, setGlass] = useState(null);

  // Light theme only: the brand, the nav links and the theme toggle are dark text.
  // For each one separately: when whatever sits behind it is a dark photo/video,
  // flip it to white; on light areas keep the original color. The result is written
  // straight to a data-over attribute (no React re-render on every scroll).
  useEffect(() => {
    const NAV_ITEMS = '.nav-brand, .nav-links a, .nav-theme-toggle';
    const clearAll = () => {
      if (!navRef.current) return;
      navRef.current.querySelectorAll(NAV_ITEMS).forEach((n) => n.removeAttribute('data-over'));
    };
    if (theme !== 'light') { clearAll(); return undefined; }
    const GRID = 24;
    const cache = new Map(); // src -> { data, w, h } | null
    const lumOf = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

    const gridFor = (el, key) => {
      if (cache.has(key)) return cache.get(key);
      let out = null;
      try {
        const nw = el.naturalWidth || el.videoWidth;
        const nh = el.naturalHeight || el.videoHeight;
        if (nw && nh && (el.tagName !== 'IMG' || el.complete)) {
          const c = document.createElement('canvas');
          c.width = GRID; c.height = GRID;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(el, 0, 0, GRID, GRID);
          out = ctx.getImageData(0, 0, GRID, GRID).data;
        }
      } catch (err) { out = null; }
      // videos change every frame, never cache them; images only once decoded
      if (el.tagName === 'IMG' && out) cache.set(key, out);
      return out;
    };

    const parseRgb = (str) => {
      const m = str && str.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat);
      return { r, g, b, a };
    };

    // ---- CSS background-image support (project / motion / MAK cards use these) ----
    const bgImgs = new Map(); // url -> 'loading' | { grid, w, h }
    const splitTop = (str) => {
      const out = [];
      let depth = 0;
      let cur = '';
      for (const ch of str) {
        if (ch === '(') depth += 1;
        if (ch === ')') depth -= 1;
        if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
      }
      if (cur.trim()) out.push(cur.trim());
      return out;
    };
    const urlGrid = (url) => {
      const hit = bgImgs.get(url);
      if (hit) return hit === 'loading' ? null : hit;
      bgImgs.set(url, 'loading');
      const im = new Image();
      im.onload = () => {
        let grid = null;
        try {
          const c = document.createElement('canvas');
          c.width = GRID; c.height = GRID;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(im, 0, 0, GRID, GRID);
          grid = ctx.getImageData(0, 0, GRID, GRID).data;
        } catch (err) { grid = null; }
        bgImgs.set(url, { grid, w: im.naturalWidth, h: im.naturalHeight });
        schedule(); // re-measure now that this picture is known
      };
      im.onerror = () => bgImgs.set(url, { grid: null, w: 0, h: 0 });
      im.src = url;
      return null;
    };
    // Brightness of an element's CSS background-image under (x, y), or null if none applies.
    const bgImageLum = (el, cs, x, y) => {
      const imgsStr = cs.backgroundImage;
      if (!imgsStr || imgsStr === 'none' || imgsStr.indexOf('url(') === -1) return null;
      const layers = splitTop(imgsStr);
      const sizes = splitTop(cs.backgroundSize || 'auto');
      const poss = splitTop(cs.backgroundPosition || '50% 50%');
      const reps = splitTop(cs.backgroundRepeat || 'repeat');
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return null;
      for (let i = 0; i < layers.length; i += 1) {
        const m = layers[i].match(/^url\((['"]?)(.*)\1\)$/);
        if (!m) continue; // gradients etc.
        const info = urlGrid(m[2]);
        if (!info || !info.grid || !info.w || !info.h) continue;

        const size = sizes[i % sizes.length];
        let w; let h;
        if (size === 'cover' || size === 'contain') {
          const a = box.width / info.w;
          const b = box.height / info.h;
          const sc = size === 'cover' ? Math.max(a, b) : Math.min(a, b);
          w = info.w * sc; h = info.h * sc;
        } else {
          const parts = size.split(/\s+/);
          const toPx = (v, total) => (!v || v === 'auto' ? null : v.endsWith('%') ? (parseFloat(v) / 100) * total : parseFloat(v));
          w = toPx(parts[0], box.width);
          h = toPx(parts[1], box.height);
          if (w === null && h === null) { w = info.w; h = info.h; }
          else if (w === null) w = (h * info.w) / info.h;
          else if (h === null) h = (w * info.h) / info.w;
        }

        const pp = poss[i % poss.length].split(/\s+/);
        const off = (v, free) => (v.endsWith('%') ? (parseFloat(v) / 100) * free : parseFloat(v));
        const ox = off(pp[0], box.width - w);
        const oy = off(pp[1] || pp[0], box.height - h);

        let u = (x - box.left - ox) / w;
        let v = (y - box.top - oy) / h;
        if (reps[i % reps.length] === 'no-repeat') {
          if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        } else {
          u -= Math.floor(u); v -= Math.floor(v);
        }
        const gx = Math.min(GRID - 1, Math.max(0, Math.floor(u * GRID)));
        const gy = Math.min(GRID - 1, Math.max(0, Math.floor(v * GRID)));
        const k = (gy * GRID + gx) * 4;
        if (info.grid[k + 3] < 20) continue;
        return lumOf(info.grid[k], info.grid[k + 1], info.grid[k + 2]);
      }
      return null;
    };

    const measureOne = (item) => {
      const rect = item.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      // .ty-grass-img has pointer-events:none, so elementsFromPoint skips it. Add it by hand.
      const grassHits = Array.from(document.querySelectorAll('.ty-grass-img')).filter((g) => {
        const b = g.getBoundingClientRect();
        return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
      });
      const stack = [...grassHits, ...document.elementsFromPoint(x, y)];
      let lum = null;

      for (const el of stack) {
        if (el.closest('header.nav-shell')) continue;
        const tag = el.tagName;

        if (tag === 'IMG' || tag === 'VIDEO') {
          const box = el.getBoundingClientRect();
          const grid = gridFor(el, tag === 'IMG' ? el.currentSrc || el.src : null);
          if (!grid || !box.width || !box.height) continue;
          const nw = el.naturalWidth || el.videoWidth;
          const nh = el.naturalHeight || el.videoHeight;
          let u = (x - box.left) / box.width;
          let v = (y - box.top) / box.height;
          const fit = getComputedStyle(el).objectFit;
          if (fit === 'cover' && nw && nh) {
            const sc = Math.max(box.width / nw, box.height / nh);
            u = 0.5 + ((x - box.left - box.width / 2) / (nw * sc));
            v = 0.5 + ((y - box.top - box.height / 2) / (nh * sc));
          }
          const gx = Math.min(GRID - 1, Math.max(0, Math.floor(u * GRID)));
          const gy = Math.min(GRID - 1, Math.max(0, Math.floor(v * GRID)));
          const k = (gy * GRID + gx) * 4;
          if (grid[k + 3] < 20) continue; // transparent pixel -> look further down the stack
          lum = lumOf(grid[k], grid[k + 1], grid[k + 2]);
          break;
        }

        const cs = getComputedStyle(el);
        const bgLum = bgImageLum(el, cs, x, y);
        if (bgLum !== null) { lum = bgLum; break; }
        const bg = parseRgb(cs.backgroundColor);
        if (bg && bg.a > 0.6) { lum = lumOf(bg.r, bg.g, bg.b); break; }
      }

      if (lum === null) lum = 1; // nothing opaque found: page background is light
      const next = lum < 0.6 ? 'dark' : 'light';
      if (item.getAttribute('data-over') !== next) item.setAttribute('data-over', next);
    };

    const measure = () => {
      if (!navRef.current) return;
      navRef.current.querySelectorAll(NAV_ITEMS).forEach(measureOne);
    };

    let raf = 0;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; measure(); }); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const poll = setInterval(measure, 400); // catches videos, late-loading images, entrance animations
    measure();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      clearInterval(poll);
      if (raf) cancelAnimationFrame(raf);
      clearAll();
    };
  }, [theme]);

  // Rebuild the displacement map whenever the nav changes size
  // (resize, mobile 2-row layout, fonts loading, etc.)
  useLayoutEffect(() => {
    if (!realGlass) return undefined;
    const el = navRef.current;
    if (!el) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (!w || !h) return;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 20;
      setGlass((prev) => {
        if (prev && prev.w === w && prev.h === h && prev.radius === radius) return prev;
        const bezel = Math.min(GLASS.bezel, h / 2, w / 2);
        return { w, h, radius, url: buildDisplacementMap(w, h, radius, bezel, GLASS.bulge) };
      });
    };
    const ro = new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(update); });
    ro.observe(el);
    update();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [realGlass]);

  const mode = realGlass && glass ? 'real' : 'clear';
  const S = GLASS.refraction * 2; // feDisplacementMap maps 0..255 to +/- scale/2

  return (
    <header className="nav-shell">
      {realGlass && glass && (
        <svg className="nav-glass-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <filter id={GLASS_FILTER_ID} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feImage href={glass.url} x="0" y="0" width={glass.w} height={glass.h} preserveAspectRatio="none" result="map" />

              {/* One refraction pass per colour channel, each a hair stronger/weaker = thin prism fringe */}
              <feDisplacementMap in="SourceGraphic" in2="map" scale={S * (1 + GLASS.dispersion)} xChannelSelector="R" yChannelSelector="G" result="dispR" />
              <feColorMatrix in="dispR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="chanR" />

              <feDisplacementMap in="SourceGraphic" in2="map" scale={S} xChannelSelector="R" yChannelSelector="G" result="dispG" />
              <feColorMatrix in="dispG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="chanG" />

              <feDisplacementMap in="SourceGraphic" in2="map" scale={S * (1 - GLASS.dispersion)} xChannelSelector="R" yChannelSelector="G" result="dispB" />
              <feColorMatrix in="dispB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="chanB" />

              <feComposite in="chanR" in2="chanG" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
              <feComposite in="rg" in2="chanB" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rgb" />
              <feGaussianBlur in="rgb" stdDeviation={GLASS.frost} />
            </filter>
          </defs>
        </svg>
      )}

      <nav
        ref={navRef}
        className="nav glass-panel nav-glass"
        data-glass={mode}
        aria-label="Primary"
      >
        <button className="nav-brand" onClick={() => scrollToId('home')}>
          ZEXAN
        </button>
        <ul className="nav-links">
          {NAV.map(({ id, label }) => (
            <li key={id}>
              <a href={`#${id}`} onClick={(e) => { e.preventDefault(); scrollToId(id); }}>
                {label}
              </a>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="nav-theme-toggle pill pill--ghosts"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? 'Dark mode' : 'Light mode'}
        </button>
      </nav>
    </header>
  );
}

function ExperienceSection() {
  const [ref, active] = useRepeatableIntersect(0.18, '0px 0px -8% 0px', true);
  return (
    <section id="experience" className="section section--tight" ref={ref}>
      <div className={`section-inner reveal ${active ? 'reveal--in' : ''}`}>
        <p className="eyebrow">Experience</p>
        <h2 className="section-title"><span>Skills in Motion</span></h2>
        <div className="chart-card glass-panel">
          <div className="bar-chart" role="list">
            {EXPERIENCE.map((row) => (
              <div className="bar-row" key={row.label} role="listitem">
                <div className="bar-meta">
                  <span className="bar-label">{row.label}</span>
                  <span className="bar-years">{row.years}</span>
                </div>
                <div className="bar-track" aria-hidden="true">
                  <div
                    className={`bar-fill ${active ? 'bar-fill--grow' : ''}`}
                    style={{ '--target': `${row.value}%` }}
                  />
                </div>
                <span className="bar-value">{row.value}%</span>
              </div>
            ))}
          </div>
          <div className="mini-stats" aria-label="Highlights">
            <div className={`mini-stat ${active ? 'mini-stat--in' : ''}`} style={{ '--d': '0ms' }}>
              <span className="mini-stat__num">10+ months</span>
              <span className="mini-stat__cap">of being a Developer</span>
            </div>
            <div className={`mini-stat ${active ? 'mini-stat--in' : ''}`} style={{ '--d': '80ms' }}>
              <span className="mini-stat__num">21+ years</span>
              <span className="mini-stat__cap">of Age</span>
            </div>
            <div className={`mini-stat ${active ? 'mini-stat--in' : ''}`} style={{ '--d': '160ms' }}>
              <span className="mini-stat__num">90%</span>
              <span className="mini-stat__cap">Effectiveness</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function WorkSection() {
  const [ref, active] = useRepeatableIntersect(0.15, '0px 0px -8% 0px', true);
  return (
    <section id="work" className="section" ref={ref}>
      <div className={`section-inner reveal ${active ? 'reveal--in' : ''}`}>
        <p className="eyebrow">Work</p>
        <h2 className="section-title"><span>How I build</span></h2>
        <div className="card-grid">
          {WORK_ITEMS.map((item, i) => (
            <article
              key={item.title}
              className={`work-card glass-panel lift ${active ? 'lift--in' : ''}`}
              style={{ '--i': `${i * 70}ms` }}
            >
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// Decodes a base64 ThumbHash into a tiny blurred data URL (cached per image).
const thumbCache = {};
function getThumbUrl(image) {
  if (thumbCache[image] !== undefined) return thumbCache[image];
  let url = null;
  const hash = PROJECT_THUMBHASHES[image];
  if (hash) {
    try {
      const bytes = Uint8Array.from(atob(hash), c => c.charCodeAt(0));
      url = thumbHashToDataURL(bytes);
    } catch (e) { url = null; }
  }
  thumbCache[image] = url;
  return url;
}

function ProjectsSection({ restUnlocked }) {
  const [ref, active] = useRepeatableIntersect(0.12, '0px 0px -4% 0px', true);
  return (
    <section id="projects" className="section" ref={ref}>
      <div className={`section-inner reveal ${active ? 'reveal--in' : ''}`}>
        <p className="eyebrow">Projects</p>
        <h2 className="section-title"><span>Platforms</span></h2>
        <p className="section-leadd">Better Experience on Desktop</p>
        <div className="project-grid">
          {PROJECTS.map((p, i) => (
            <a
              key={p.name}
              className={`project-block lift ${active ? 'lift--in' : ''}`}
              style={{ '--i': `${i * 90}ms` }}
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <div
                className="project-block__media"
                style={{
                  // real image on top; ThumbHash blur shows underneath until it loads
                  backgroundImage: restUnlocked
                    ? (getThumbUrl(p.image)
                      ? `url(${p.image}), url(${getThumbUrl(p.image)})`
                      : `url(${p.image})`)
                    : (getThumbUrl(p.image) ? `url(${getThumbUrl(p.image)})` : 'none')
                }}
                aria-hidden="true"
              />
              <div className="project-block__scrim" aria-hidden="true" />
              <div className="project-block__body">
                <span className="project-block__tag">{p.tag}</span>
                <h3 className="project-block__title">{p.name}</h3>
                <p className="project-block__text">{p.blurb}</p>
                <span className="project-block__cta">Visit site →</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function MotionSection({ restUnlocked }) {
  const [ref, active] = useRepeatableIntersect(0.12, '0px 0px -4% 0px', true);
  return (
    <section id="motion" className="section" ref={ref}>
      <div className={`section-inner reveal ${active ? 'reveal--in' : ''}`}>
        <p className="eyebrows">SCROLL TRIGGER</p>

        <h2 className="section-titles"><span>ANIMATED SITES</span></h2>
        <div className="motion-grid">
          {MOTION.map((p, i) => (
            <a
              key={p.name}
              className={`motion-block lift ${active ? 'lift--in' : ''}`}
              style={{ '--i': `${i * 90}ms` }}
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <div
                className="motion-block__media"
                style={{
                  backgroundImage: restUnlocked ? `url(${p.image})` : 'none',
                  backgroundPosition: p.backgroundPosition || 'center'
                }}
                aria-hidden="true"
              />
              <div className="motion-block__scrim" aria-hidden="true" />
              <div className="motion-block__body">
                {p.tag && <span className="motion-block__tag">{p.tag}</span>}
                <h3 className="motion-block__title">{p.name}</h3>
                <p className="motion-block__text">{p.blurb}</p>
                <span className="motion-block__cta">View 3D Motion Site →</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
function MAKSection({ restUnlocked }) {
  const [ref, active] = useRepeatableIntersect(0.12, '0px 0px -4% 0px', true);
  return (
    <section id="mak" className="section" ref={ref}>
      <div className={`section-inner reveal ${active ? 'reveal--in' : ''}`}>
        <p className="eyebrows">BEFORE VS AFTER</p>

        <h2 className="section-titles"><span>Website Redesign</span></h2>
        <div className="mak-grid">
          {MAK.map((p, i) => (
            <a
              key={p.name}
              className={`motion-block lift ${active ? 'lift--in' : ''}`}
              style={{ '--i': `${i * 90}ms` }}
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <div
                className="motion-block__media"
                style={{
                  backgroundImage: restUnlocked ? `url(${p.image})` : 'none',
                  backgroundPosition: p.backgroundPosition || 'center',
                  backgroundSize: p.backgroundSize || 'cover',
                  backgroundRepeat: p.backgroundRepeat || 'no-repeat'
                }}
                aria-hidden="true"
              />
              <div className="motion-block__scrim" aria-hidden="true" />
              <div className="motion-block__body">
                {p.tag && <span className="motion-block__tag">{p.tag}</span>}
                <h3 className="motion-block__title">{p.name}</h3>
                <p className="motion-block__text">{p.blurb}</p>
                <span className="motion-block__cta">View Website →</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function ColorGradeCard({ item, index, active, forceShowAfter }) {
  const [showAfter, setShowAfter] = useState(false);
  // The GRADED <img> is only mounted the first time it's wanted, and only
  // becomes visible once it has fully loaded AND decoded.
  const [afterRequested, setAfterRequested] = useState(false);
  const [afterReady, setAfterReady] = useState(false);

  useEffect(() => {
    setShowAfter(forceShowAfter);
  }, [forceShowAfter]);

  useEffect(() => {
    if (showAfter) setAfterRequested(true);
  }, [showAfter]);

  const beforeSrc = `${process.env.PUBLIC_URL}/${item.before}`;
  const afterSrc = `${process.env.PUBLIC_URL}/${item.after}`;

  // Instant swap: no opacity transition, only the hover-zoom transform transition.
  const layerTransition = 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)';

  return (
    <article
      className={`grading-card glass-panel lift ${active ? 'lift--in' : ''}`}
      style={{ '--i': `${index * 120}ms` }}
      onClick={() => setShowAfter(!showAfter)}
    >
      <div
        className="photo-card-body"
        style={{
          overflow: 'hidden',
          position: 'relative',
          transform: 'translateZ(0)',
          WebkitMaskImage: '-webkit-radial-gradient(white, black)'
        }}
      >
        {/* RAW: always mounted, never swapped, so it is ALWAYS on screen underneath. */}
        <img
          src={beforeSrc}
          alt={item.title}
          loading="lazy"
          decoding="async"
          style={{ width: '100%', height: 'auto', objectFit: 'cover', display: 'block' }}
        />

        {/* GRADED: stacked on top. Stays invisible until loaded + decoded, so the
            RAW photo keeps showing and there is never a blank frame. */}
        {afterRequested && (
          <img
            src={afterSrc}
            alt={`${item.title} (graded)`}
            decoding="async"
            onLoad={(e) => {
              const el = e.currentTarget;
              const done = () => setAfterReady(true);
              if (el.decode) el.decode().then(done, done);
              else done();
            }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              opacity: showAfter && afterReady ? 1 : 0,
              transition: layerTransition,
              pointerEvents: 'none'
            }}
          />
        )}

        <div className="button-container">
          <button className="button-before" style={{ fontSize: '0.8rem', padding: '6px 20px' }}>
            {showAfter ? 'GRADED' : 'RAW'}
          </button>
        </div>
        <div className="photo-overlay">
          <div className="overlay-content">
            <h3>{item.title}</h3>
            <span className="status-tag">{showAfter ? 'AFTER' : 'BEFORE'}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

// Single logo. Rendered as a CSS mask (not a plain <img>) so its color can
// follow the theme (white/#181818) and flip to var(--accent) on hover.
// A hidden <img> just probes whether the file in /public actually exists —
// if it 404s, we fall back to a plain text wordmark instead of a blank box.
function LogoMark({ name, file }) {
  const [status, setStatus] = useState('loading');
  const src = `${process.env.PUBLIC_URL}/${file}`;

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => { if (!cancelled) setStatus('ok'); };
    img.onerror = () => {
      if (!cancelled) {
        setStatus('error');
        console.warn(`Logo image not found: ${src}`);
      }
    };
    img.src = src;
    return () => { cancelled = true; };
  }, [src]);

  if (status === 'error') {
    return <span className="logo-marquee__fallback">{name}</span>;
  }

  return (
    <span
      className="logo-marquee__mark"
      style={{ '--logo-src': `url(${src})` }}
      role="img"
      aria-label={name}
    />
  );
}

// Continuous right-to-left logo strip. The track is the logo list rendered
// twice back to back and animated exactly -50% via CSS (see App.css); since
// both halves are identical, the loop point is invisible and the motion
// never stutters or resets.
function LogoMarquee() {
  const loopLogos = [...MARQUEE_LOGOS, ...MARQUEE_LOGOS];
  const rootRef = useRef(null);
  const trackRef = useRef(null);
  const drag = useRef(null);
  const inertiaFrame = useRef(0);

  // Pause the scroll animation while the strip is off screen (saves CPU/GPU)
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => el.classList.toggle('is-offscreen', !entry.isIntersecting),
      { rootMargin: '100px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(inertiaFrame.current), []);

  // The track's own CSS animation. Dragging scrubs its timeline, so the
  // normal loop, speed and offscreen pausing are all unchanged.
  const getAnim = () => (trackRef.current && trackRef.current.getAnimations
    ? trackRef.current.getAnimations()[0] || null
    : null);

  // Move the strip by `px` (positive = left) by changing the animation time.
  const shiftBy = (anim, px) => {
    const half = trackRef.current.offsetWidth / 2;
    const duration = anim.effect.getTiming().duration;
    let t = (anim.currentTime || 0) + (px * duration) / half;
    t = ((t % duration) + duration) % duration; // the loop is periodic
    anim.currentTime = t;
  };

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const anim = getAnim();
    if (!anim) return; // reduced motion: there is no timeline to scrub
    cancelAnimationFrame(inertiaFrame.current);
    anim.pause();
    drag.current = { id: e.pointerId, lastX: e.clientX, lastT: performance.now(), velocity: 0 };
    rootRef.current.classList.add('is-dragging');
    try { rootRef.current.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const anim = getAnim();
    if (!anim) return;
    const dx = e.clientX - d.lastX;
    const now = performance.now();
    const dt = Math.max(now - d.lastT, 1);
    d.velocity = d.velocity * 0.6 + (dx / dt) * 0.4; // px per ms, right = positive
    d.lastX = e.clientX;
    d.lastT = now;
    shiftBy(anim, -dx);
  };

  const endDrag = (e) => {
    const d = drag.current;
    if (!d || (e && e.pointerId !== d.id)) return;
    drag.current = null;
    rootRef.current.classList.remove('is-dragging');
    try { rootRef.current.releasePointerCapture(d.id); } catch (err) { /* ignore */ }

    const anim = getAnim();
    if (!anim) return;

    // Resume the normal loop, unless the strip is off screen
    const resume = () => {
      if (!rootRef.current.classList.contains('is-offscreen')) anim.play();
    };

    // Flick momentum: keep moving and slow down, then resume the loop
    let v = -d.velocity; // px per ms, left = positive
    const coast = () => {
      if (Math.abs(v) < 0.005) return resume();
      shiftBy(anim, v * 16);
      v *= 0.94;
      inertiaFrame.current = requestAnimationFrame(coast);
    };
    if (Math.abs(v) < 0.005) resume();
    else inertiaFrame.current = requestAnimationFrame(coast);
  };

  return (
    <div
      ref={rootRef}
      className="logo-marquee"
      aria-label="Brands and racing partners"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="logo-marquee__fade logo-marquee__fade--left" aria-hidden="true" />
      <div className="logo-marquee__fade logo-marquee__fade--right" aria-hidden="true" />
      <div ref={trackRef} className="logo-marquee__track">
        {loopLogos.map((logo, i) => (
          <div className="logo-marquee__item" key={`${logo.name}-${i}`}>
            <LogoMark name={logo.name} file={logo.file} />
          </div>
        ))}
      </div>
    </div>
  );
}

function GradingSection({ restUnlocked }) {
  const [sectionRef, sectionActive] = useRepeatableIntersect(0.05, '0px 0px -4% 0px', true);
  const [gridRef, gridActive] = useRepeatableIntersect(0.1, '0px 0px -1% 0px', true);

  const [globalShowAfter, setGlobalShowAfter] = useState(false);
  const toggleAll = () => setGlobalShowAfter(!globalShowAfter);

  return (
    <section id="grading" className="section" ref={sectionRef}>
      <div className={`section-inner reveal ${sectionActive ? 'reveal--in' : ''}`}>
        <p className="eyebrow">here i&apos;ve showcased my side skill</p>
        <div className="flex items-center gap-3">
          <h2 className="section-title"><span>Color Grading</span></h2>
          {restUnlocked && (
            <video autoPlay loop muted playsInline className="video-element">
              <source src="video.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          )}
        </div>
        <p className="section-lead">Tap or click on the photos to toggle between RAW and GRADED shots independently.</p>
        <p className="section-note">Note : The Color-Graded previews may take a moment to load on &quot;GRADED MODE&quot;.</p>
        <p className="section-note">Tip : View in Dark Mode for better comparison of Graded Images.</p>
        <p className="section-note">Software : Adobe Lightroom <span className="lr-logo">Lr</span></p>

        <div
          ref={gridRef}
          className={`card-grid reveal ${gridActive ? 'reveal--in' : ''}`}
          style={{ marginTop: '30px' }}
        >
          {COLOR_GRADING.map((item, i) => (
            <ColorGradeCard
              key={item.id}
              item={item}
              index={i}
              active={gridActive}
              forceShowAfter={globalShowAfter}
            />
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'left', marginTop: '20px', marginBottom: '-50px' }}>
          <button className="pill pill--solid pill--toggle-all" onClick={toggleAll}>
            {globalShowAfter ? 'RAW THEM ALL' : 'GRADE THEM ALL'}
          </button>
        </div>
      </div>
    </section>
  );
}

// Name form -> grass reveal. The name is sent to the Google Sheet on submit,
// then the form swaps out and the grass stage takes its place with the name on it.
function ThankYouSection() {
  const [sectionRef, sectionActive] = useRepeatableIntersect(0.2, '0px 0px -8% 0px', true);
  const [stage, setStage] = useState('form'); // 'form' -> 'closing' -> 'reveal'
  const [revealedIn, setRevealedIn] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [displayName, setDisplayName] = useState('');
  const closingTimeoutRef = useRef(null);
  const locationPromiseRef = useRef(null);

  // Look the visitor's approximate location up as soon as the page loads,
  // so it is already resolved by the time they press "Reveal".
  useEffect(() => {
    locationPromiseRef.current = getApproxLocation();
  }, []);

  useEffect(() => {
    return () => {
      if (closingTimeoutRef.current) clearTimeout(closingTimeoutRef.current);
    };
  }, []);

  // Once the grass stage mounts, flip to the "in" state on the next frame
  // so the opacity/transform transitions actually animate instead of
  // snapping straight to their end values.
 useEffect(() => {
  if (stage !== 'reveal') return undefined;
  setRevealedIn(false);
  let cancelled = false;
  const img = new Image();
  img.src = `${process.env.PUBLIC_URL}/grass.png`;
  const start = () => {
    if (cancelled) return;
    requestAnimationFrame(() => requestAnimationFrame(() => setRevealedIn(true)));
  };
  (img.decode ? img.decode() : Promise.resolve())
    .catch(() => console.warn('grass.png failed to load'))
    .then(start);
  return () => { cancelled = true; };
}, [stage]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed || stage !== 'form') return;

    // Send in the background; the thank-you message shows straight away.
    // The location lookup started on page load, so this usually resolves
    // instantly. If it failed, an empty location is sent and the name is
    // still saved.
    const locationPromise = locationPromiseRef.current || getApproxLocation();
    locationPromise
      .catch(() => '')
      .then((location) => {
        fetch(NAME_SHEET_URL, {
          method: 'POST',
          mode: 'no-cors',
          body: new URLSearchParams({ name: trimmed, location: location || '' }),
        }).catch(() => {});
      });

    setDisplayName(trimmed);
    try { localStorage.setItem(VISITOR_NAME_KEY, trimmed); } catch (err) { /* storage blocked */ }
    setStage('closing');
    closingTimeoutRef.current = setTimeout(() => {
      setStage('reveal');
    }, 420);
  };

  // Name size in vw so it scales with the full-width grass. Up to 7 letters = 15vw; longer names
  // shrink to fit. Everything else (gap to the greeting, how deep the letters sit in the grass)
  // is derived from this one value in CSS, so every name length keeps the same proportions.
  const nameFontSize = `clamp(2rem, ${Math.min(15, 110 / Math.max(displayName.length, 1)).toFixed(2)}vw, 18rem)`;

  return (
    <section id="thank-you" className={`ty-section ${stage === 'reveal' ? 'ty-section--revealed' : ''}`} ref={sectionRef}>
      <div className={`ty-inner reveal ${sectionActive ? 'reveal--in' : ''}`}>
        <div className="ty-card">
          <div className="ty-swap">
            {stage !== 'reveal' && (
              <div className={`ty-form ${stage === 'closing' ? 'ty-form--leaving' : ''}`}>
              
                <h2 className="section-title"><span>ENTER YOUR GOOD NAME</span></h2>
                <p className="ty-form-sub">TO REVEAL YOUR THANK-YOU MESSAGE</p>
                <form className="ty-name-form" onSubmit={handleSubmit}>
                  <input
                    type="text"
                    className="ty-input"
                    placeholder="Your name"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={24}
                    aria-label="Your name"
                    spellCheck="false"
                    autoCorrect="off"
                    autoCapitalize="off"
                  />
                  <button type="submit" className="pill pill--solid" disabled={!nameInput.trim()}>
                    Reveal
                  </button>
                </form>
                <p className="ty-hint">Tip : Align your screen bottom with the line below.</p>
              </div>
            )}

            {stage === 'reveal' && (
              <div className={`ty-reveal ${revealedIn ? 'ty-reveal--in' : ''}`}>
                <p className="ty-greeting">I APPRECIATE YOUR VISIT</p>
                <div className="ty-grass-stage" style={{ '--ty-fs': nameFontSize }}>
                  <h2 className="ty-name">{displayName}</h2>
                  <img
                    src={`${process.env.PUBLIC_URL}/grass.png`}
                    alt=""
                    className="ty-grass-img"
                    aria-hidden="true"
                    draggable="false"
                  />
                </div>
                <div className="ty-actions">
                  
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function AboutSection({ onOpenCv, installPrompt, onInstallClick, onDismissInstall, isInstallClosing }) {
  const [ref, active] = useRepeatableIntersect(0.2, '0px 0px -8% 0px', true);

  const isFreelancer = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('source') === 'freelancer';

  return (
    <section id="about" className="section section--footer" ref={ref}>
      <div className={`section-inner reveal ${active ? 'reveal--in' : ''}`}>
        <p className="eyebrow">About</p>
        <h2 className="section-titlez">
          Zeeshan Kashif
          <span className="flag-container">
            <img
              src="flag.avif"
              alt="PK"
              className="name-flag"
            />
          </span>
        </h2>
        <p className="about-text">I Love everything that goes FAST & BOOM</p>

        {!isFreelancer && (
          <>
            <p className="about-text" >Email : zexan.one@gmail.com</p>
            <p className="about-text" >Github/Vercel : @zeeshankashif</p>
          </>
        )}

        <div className="about-actions">
          {isFreelancer ? (
            <>
              <a
                className="pill pill--solid"
                href="https://www.freelancer.pk/u/zeeshankashiff"
                target="_blank"
                rel="noopener noreferrer"
              >
                Hire Me
              </a>
              <a
                className="pill pill--solid"
                href="#experience"
                onClick={(e) => { e.preventDefault(); scrollToId('experience'); }}
              >
                Experience
              </a>
            </>
          ) : (
            <>
              <a className="pill pill--solidn" href="mailto:zexan.one@gmail.com">Email Me</a>
              <a className="pill pill--solidn" href="https://github.com/zeeshankashif">Github</a>
            </>
          )}

          <a href="https://www.linkedin.com/in/zeeshankashif-linked-in" target="_blank" rel="noopener noreferrer" className="pill pill--ghost">LinkedIn</a>
          <button type="button" className="pill pill--ghost" onClick={onOpenCv}>View CV</button>
        </div>
      </div>
      <footer className="site-footer has-sleepy-cat">
        <SleepyCat />
        <span>©{new Date().getFullYear()} <span className="brand-font">ZEXAN </span></span>
        <span> - Verified<span className="verified-badge" role="img" aria-label="Verified" /></span>

        
      </footer>
      {installPrompt && (
          <div className={`install-banner mobile-only-install ${isInstallClosing ? 'install-banner--closing' : ''}`}>
            <span>Get the App</span>
            <div className="banner-btns">
              <button onClick={onInstallClick} className="pill pill--ghostt">Install</button>
              <button onClick={onDismissInstall} className="close-btn">✕</button>
            </div>
          </div>
        )}
    </section>
  );
}

/* ------------------------------------------------------------
   Custom scrollbar (desktop only — CSS hides it on touch/mobile).
   Replaces the native bar so locking scroll (CV popup) can't
   shift the layout. Colour follows the theme via App.css.
------------------------------------------------------------ */
function CustomScrollbar() {
  const trackRef = useRef(null);
  const thumbRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;

    const MIN_THUMB = 40;
    let raf = 0;
    let drag = null;

    const metrics = () => {
      const doc = document.documentElement;
      const viewH = doc.clientHeight;
      const scrollable = doc.scrollHeight - viewH;
      const trackH = track.clientHeight;
      const thumbH = Math.max(MIN_THUMB, (viewH / doc.scrollHeight) * trackH);
      return { scrollable, trackH, thumbH, maxTop: trackH - thumbH };
    };

    const update = () => {
      raf = 0;
      const { scrollable, thumbH, maxTop } = metrics();
      if (scrollable <= 0) {
        track.style.opacity = '0';
        track.style.pointerEvents = 'none';
        return;
      }
      track.style.opacity = '';
      track.style.pointerEvents = '';
      const top = (window.scrollY / scrollable) * maxTop;
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translate3d(0, ${top}px, 0)`;
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const scrollToY = (y) => window.scrollTo({ top: y, behavior: 'instant' });

    // Drag the thumb
    const onThumbDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      drag = { startY: e.clientY, startScroll: window.scrollY };
      thumb.setPointerCapture(e.pointerId);
      thumb.classList.add('is-dragging');
    };
    const onThumbMove = (e) => {
      if (!drag) return;
      const { scrollable, maxTop } = metrics();
      if (maxTop <= 0) return;
      const delta = (e.clientY - drag.startY) / maxTop;
      scrollToY(drag.startScroll + delta * scrollable);
    };
    const onThumbUp = (e) => {
      drag = null;
      thumb.classList.remove('is-dragging');
      if (thumb.hasPointerCapture(e.pointerId)) thumb.releasePointerCapture(e.pointerId);
    };

    // Click the empty track to jump there
    const onTrackDown = (e) => {
      if (e.target !== track) return;
      const { scrollable, thumbH, maxTop } = metrics();
      if (maxTop <= 0) return;
      const rect = track.getBoundingClientRect();
      const top = Math.min(Math.max(e.clientY - rect.top - thumbH / 2, 0), maxTop);
      scrollToY((top / maxTop) * scrollable);
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    thumb.addEventListener('pointerdown', onThumbDown);
    thumb.addEventListener('pointermove', onThumbMove);
    thumb.addEventListener('pointerup', onThumbUp);
    thumb.addEventListener('pointercancel', onThumbUp);
    track.addEventListener('pointerdown', onTrackDown);

    // Page height changes as images/sections load
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    ro.observe(document.documentElement);
    update();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      thumb.removeEventListener('pointerdown', onThumbDown);
      thumb.removeEventListener('pointermove', onThumbMove);
      thumb.removeEventListener('pointerup', onThumbUp);
      thumb.removeEventListener('pointercancel', onThumbUp);
      track.removeEventListener('pointerdown', onTrackDown);
    };
  }, []);

  return (
    <div className="custom-scrollbar" ref={trackRef} aria-hidden="true">
      <div className="custom-scrollbar__thumb" ref={thumbRef} />
    </div>
  );
}

function App() {


  // Starts in dark mode (visitors can still switch with the nav toggle).
  const [theme, setTheme] = useState('dark');
  const [heroRef, heroActive] = useRepeatableIntersect(0.08, '0px', true);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstallClosing, setIsInstallClosing] = useState(false);
  const installClosingRef = useRef(false);
  const [isMobile, setIsMobile] = useState(false);
  // Decided once on load: phones skip Lenis entirely and use native scrolling.
  const [isPhoneLayout] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
  const [heroImageLoaded, setHeroImageLoaded] = useState(false);
  const [heroAssetsLoaded, setHeroAssetsLoaded] = useState(false); // both hero photos preloaded
  // Becomes true only after hero photos AND the CV are loaded; below-the-fold images wait for it.
  const [restUnlocked, setRestUnlocked] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [forceReady, setForceReady] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const skeletonShownAtRef = useRef(0);
  // Becomes true only once the blur/opacity reveal transition has actually
  // finished playing, so we can strip filter/transform/will-change and hand
  // the hero buttons back as plain, un-composited elements (see App.css).
  const [entranceSettled, setEntranceSettled] = useState(false);
  // Everything the hero needs: intersect + visible photo + hover photo + fonts.
  const heroLoaded = forceReady || (heroActive && heroImageLoaded && heroAssetsLoaded && fontsLoaded);
  const heroLoadedRef = useRef(false);
  heroLoadedRef.current = heroLoaded;
  // heroReady latches: once the page has been revealed it never goes back to
  // "loading", so the skeleton can't reappear while scrolling.
  const [heroReady, setHeroReady] = useState(false);

  // Skeleton only appears if the hero is still not ready after a short delay.
  // On a refresh where everything is cached, the hero is ready almost instantly
  // and the skeleton is skipped entirely.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!heroLoadedRef.current) {
        skeletonShownAtRef.current = Date.now();
        setShowSkeleton(true);
      }
    }, SKELETON_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  // Reveal the hero once loaded. If the skeleton is on screen, keep it for at
  // least SKELETON_MIN_MS so it doesn't flash.
  useEffect(() => {
    if (!heroLoaded || heroReady) return;
    const shownAt = skeletonShownAtRef.current;
    const wait = shownAt ? Math.max(0, SKELETON_MIN_MS - (Date.now() - shownAt)) : 0;
    const t = setTimeout(() => setHeroReady(true), wait);
    return () => clearTimeout(t);
  }, [heroLoaded, heroReady]);

  // Unmount the skeleton after its fade-out (stops the shimmer animation too).
  useEffect(() => {
    if (!heroReady || !showSkeleton) return;
    const t = setTimeout(() => setShowSkeleton(false), 700);
    return () => clearTimeout(t);
  }, [heroReady, showSkeleton]);

  // Safety net so a failed asset can never leave the page blank forever.
  useEffect(() => {
    const t = setTimeout(() => setForceReady(true), HERO_MAX_WAIT_MS);
    return () => clearTimeout(t);
  }, []);

  // Wait for the hero's web fonts so the text doesn't swap after the reveal.
  useEffect(() => {
    let cancelled = false;
    const done = () => { if (!cancelled) setFontsLoaded(true); };
    if (!document.fonts || !document.fonts.load) { done(); return undefined; }
    Promise.race([
      Promise.all([
        document.fonts.load('1em Michroma'),
        document.fonts.load('600 1em Montserrat'),
        document.fonts.ready,
      ]),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]).then(done, done);
    return () => { cancelled = true; };
  }, []);

  // If the hero ever goes back to "loading" (e.g. useRepeatableIntersect
  // replays it), drop the settled flag so it can properly re-settle once
  // the next reveal finishes. Also include a fallback timer so mobile devices
  // always release the full-page GPU composite layer after the entrance.
  useEffect(() => {
    if (!heroReady) {
      setEntranceSettled(false);
      return undefined;
    }
    const fallback = setTimeout(() => setEntranceSettled(true), 1550);
    return () => clearTimeout(fallback);
  }, [heroReady]);

  // CV popup state (open + closing, so the exit animation can play)
  const [isCvOpen, setIsCvOpen] = useState(false);
  const [isCvClosing, setIsCvClosing] = useState(false);
  const cvClosingRef = useRef(false);

  // Plays the ease-out fade, THEN unmounts the overlay.
  // The 300ms must match `cv-overlay-fade-out` duration in App.css.
  const closeCv = useCallback(() => {
    if (cvClosingRef.current) return; // ignore repeat clicks while closing
    cvClosingRef.current = true;
    setIsCvClosing(true);
    setTimeout(() => {
      setIsCvOpen(false);
      setIsCvClosing(false);
      cvClosingRef.current = false;
    }, 300);
  }, []);

  const maskContainerRef = useRef(null);
  const [isHeroHovered, setIsHeroHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 35, stiffness: 140, mass: 1.0 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const maskSizeValue = useMotionValue(0);
  const smoothSize = useSpring(maskSizeValue, { damping: 40, stiffness: 120 });

  const [dreamyMask, setDreamyMask] = useState("");

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    let cancelled = false;

    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    const publicPath = process.env.PUBLIC_URL || '';

    const coreHeroAssets = [
      `${publicPath}/zeezee.avif`,
      `${publicPath}/zexan.avif`
    ];

    const cvAsset = `${publicPath}/cv.avif`;

    const restOfPhotoAssets = [
  `${publicPath}/grass.png`,   // moved to the top
  ...PROJECTS.map(p => p.image),
  ...MOTION.map(p => p.image),
  ...MAK.map(p => p.image),
  ...COLOR_GRADING.flatMap(item => [
    `${publicPath}/${item.before}`,
    `${publicPath}/${item.after}`
  ]),
];

    const preloadSingleImage = (url) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = url;
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    };

    const executeQueueBatches = async (urls, batchSize = 6) => {
      for (let i = 0; i < urls.length; i += batchSize) {
        const batch = urls.slice(i, i + batchSize);
        await Promise.all(batch.map(url => preloadSingleImage(url)));

        await new Promise(resolve => {
          if ('requestIdleCallback' in window) {
            window.requestIdleCallback(() => resolve(), { timeout: 150 });
          } else {
            setTimeout(resolve, 30);
          }
        });
      }
    };

    // Phase 1: hero photos load in parallel, at full priority, with nothing else competing for bandwidth.
    const heroPreload = Promise.all(coreHeroAssets.map(url => preloadSingleImage(url)));
    heroPreload.then(() => { if (!cancelled) setHeroAssetsLoaded(true); });
    heroPreload
      .then(async () => {
        // Phase 2: the instant the hero is ready to reveal, grab the CV quickly, before anything else.
        await preloadSingleImage(cvAsset);
        if (cancelled) return;
        // Phase 3: only now may the below-the-fold images/video start. Everything else
        // — grass first, then projects, motion, MAK, and grading — streams in after that.
        setRestUnlocked(true);
        await executeQueueBatches(restOfPhotoAssets, 6);
      });

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      cancelled = true;
      document.body.removeAttribute('data-theme');
      window.removeEventListener('resize', checkMobile);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  // Log every visit (time + approximate location + name if known) to the
  // "Visits" tab. Runs once per browser session, so refreshes don't spam it.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(VISIT_LOGGED_KEY) === '1') return;
      sessionStorage.setItem(VISIT_LOGGED_KEY, '1');
    } catch (err) { /* storage blocked: just log */ }

    let savedName = '';
    try { savedName = localStorage.getItem(VISITOR_NAME_KEY) || ''; } catch (err) { /* ignore */ }

    getApproxLocation()
      .catch(() => '')
      .then((location) => {
        fetch(NAME_SHEET_URL, {
          method: 'POST',
          mode: 'no-cors',
          body: new URLSearchParams({ type: 'visit', name: savedName, location: location || '' }),
        }).catch(() => {});
      });
  }, []);

  useEffect(() => {
    maskSizeValue.set(isHeroHovered ? 260 : 0);
  }, [isHeroHovered, maskSizeValue]);

  // CV popup: lock page scroll while it's open, close on Escape (with animation)
  useEffect(() => {
    if (!isCvOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeCv();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCvOpen, closeCv]);

  useEffect(() => {
    const updateHeroMask = () => {
      const size = smoothSize.get();
      const featherStart = size * 0.40;
      const maskString = `radial-gradient(circle ${size}px at ${smoothX.get()}px ${smoothY.get()}px, black ${featherStart}px, transparent 100%)`;
      setDreamyMask(maskString);
    };

    const unsubX = smoothX.on("change", updateHeroMask);
    const unsubSize = smoothSize.on("change", updateHeroMask);
    const unsubYReal = smoothY.on("change", updateHeroMask);

    return () => {
      unsubX();
      unsubSize();
      unsubYReal();
    };
  }, [smoothX, smoothY, smoothSize]);

  const handleHeroMouseMove = (e) => {
    const container = maskContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  // Plays the 0.3s collapse (see .mobile-only-install in App.css), THEN
  // removes the banner, so the footer eases down instead of the page
  // jumping the instant the banner leaves the DOM.
  const handleDismissInstall = useCallback(() => {
    if (installClosingRef.current) return; // ignore repeat clicks while closing
    installClosingRef.current = true;
    setIsInstallClosing(true);
    setTimeout(() => {
      setInstallPrompt(null);
      setIsInstallClosing(false);
      installClosingRef.current = false;
    }, 300);
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const page = (
    <>
      <div className="page" data-theme={theme} style={{ overflowX: 'hidden', width: '100%' }}>
        {!isPhoneLayout && <CustomScrollbar />}
        <Navbar theme={theme} onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))} />
        <main style={{ width: '100%', position: 'relative', overflow: 'hidden' }}>
          {showSkeleton && <HeroSkeleton hidden={heroReady} phone={isPhoneLayout} />}
          <div
            className={`app-entrance-wrapper ${heroReady ? 'entrance-ready' : 'entrance-loading'} ${entranceSettled ? 'entrance-settled' : ''}`}
            style={{ width: '100%' }}
            onTransitionEnd={(e) => {
              // Only react to the wrapper's own transition (not a bubbled
              // one from a button/child), and only once it's done.
              if (e.target === e.currentTarget && e.propertyName === 'filter' && heroReady) {
                setEntranceSettled(true);
              }
            }}
          >
            <section id="home" className="hero" ref={heroRef}>
              <div className={`hero-inner reveal ${heroReady ? 'reveal--in' : ''}`}>
                <div ref={maskContainerRef} onMouseMove={handleHeroMouseMove} onMouseEnter={() => setIsHeroHovered(true)} onMouseLeave={() => setIsHeroHovered(false)} className="hero-visual" style={{ position: 'relative' }}>
                  <div className="hero-avatar-frame">
                    <div style={{ position: 'absolute', inset: 0, opacity: 1, zIndex: 1, transition: 'opacity 0.7s ease' }}>
                      <img
                        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%' }}
                        src={`${process.env.PUBLIC_URL}/zeezee.avif`}
                        alt="Zeeshan Kashif Genuine"
                        fetchPriority="high"
                        onLoad={(e) => {
                          // Wait for the decode too, so the photo doesn't pop in after the reveal
                          const el = e.currentTarget;
                          const decoded = el.decode ? el.decode().catch(() => { }) : Promise.resolve();
                          decoded.then(() => setHeroImageLoaded(true));
                        }}
                        onError={() => setHeroImageLoaded(true)}
                      />
                    </div>
                    <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none', maskImage: dreamyMask, WebkitMaskImage: dreamyMask, opacity: isHeroHovered ? 1 : 0, filter: isHeroHovered ? "blur(0px) contrast(100%)" : "blur(40px)", transition: 'opacity 0.7s ease, filter 0.7s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                      <img style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%' }} src={`${process.env.PUBLIC_URL}/zexan.avif`} fetchPriority="high" alt="ZEXAN Brand Reveal Overlay" />
                    </div>
                    <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', zIndex: 3, border: '1px solid rgba(255,255,255,0.12)', pointerEvents: 'none', opacity: isHeroHovered ? 1 : 0.4, transition: 'opacity 0.5s ease' }} />
                  </div>
                </div>
                <div className="hero-copy">
                  <p className="eyebrow hero-eyebrow">Portfolio</p>
                  <h1 className="hero-title">Zeeshan Kashif</h1>
                  <p className="hero-sub">&quot;  I DEVELOPE TO DOMINATE &quot;</p>
                  <div className="hero-ctas">
                    <button type="button" className="pill pill--solid" onClick={() => scrollToId('experience')}>Experience</button>
                    <button type="button" className="pill pill--solid" onClick={() => scrollToId('projects')}>Projects</button>

                    <a href="https://www.linkedin.com/in/zeeshankashif-linked-in" target="_blank" rel="noopener noreferrer" className="pill pill--ghost">LinkedIn</a>
                    <button type="button" className="pill pill--ghost" onClick={() => setIsCvOpen(true)}>View CV</button>

                    {!isMobile && (<p className="pill pill--solidd">HOVER ON THE PHOTO TO ILLUMINATE MY DREAM !</p>)}
                  </div>
                </div>
              </div>
            </section>

            <ExperienceSection />
            <WorkSection />
            <ProjectsSection restUnlocked={restUnlocked} />
            <MotionSection restUnlocked={restUnlocked} />

            <MAKSection restUnlocked={restUnlocked} />
            <LogoMarquee />
            <GradingSection restUnlocked={restUnlocked} />
            <ThankYouSection />
            <div className="section-divider" aria-hidden="true" />
            <AboutSection
              onOpenCv={() => setIsCvOpen(true)}
              installPrompt={installPrompt}
              onInstallClick={handleInstallClick}
              onDismissInstall={handleDismissInstall}
              isInstallClosing={isInstallClosing}
            />
          </div>
        </main>

        {isCvOpen && (
          <div
            className={`cv-overlay ${isCvClosing ? 'is-closing' : ''}`}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="CV preview"
            onClick={closeCv}
          >
            <div className="cv-overlay__panel" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="cv-overlay__close"
                aria-label="Close CV"
                onClick={closeCv}
              >
                ✕
              </button>
              <img
                src={`${process.env.PUBLIC_URL}/cv.avif`}
                alt="Zeeshan Kashif CV"
                className="cv-overlay__image"
              />
            </div>
          </div>
        )}
      </div>
      <Analytics />
      <SpeedInsights />
    </>
  );

  if (isPhoneLayout) return page;

  return (
    <ReactLenis root options={DESKTOP_LENIS_OPTIONS}>
      {page}
    </ReactLenis>
  );
}

export default App;