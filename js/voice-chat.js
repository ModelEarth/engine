/*!
 * voice-chat.js — talk to Claude by voice from any static page.
 *
 *   <div id="stage"> ...your content... </div>
 *   <script src="/engine/js/voice-chat.js" data-target="#stage" defer></script>
 *
 * Say "Ok Claude" (optionally followed by your question) to start. Claude keeps answering
 * until you say "Thanks". The target div's background becomes a living canvas whose colours
 * and patterns follow the mood and topic of the conversation.
 *
 * Script attributes (all optional):
 *   data-target        CSS selector of the div to animate (default: the script's parent div, else <body>)
 *   data-endpoint      API URL (default: local bridge on localhost, else /api/voice-chat on the site this script came
 *                      from, such as neighborhood.org for a page on another site that loads localsite from there)
 *   data-bridge-port   port of server/local-bridge.mjs (default 3703)
 *   data-lang          speech language (default: page lang or en-US)
 *   data-voice         part of a preferred TTS voice name, e.g. "Samantha" or "Google UK English Female"
 *   data-voice-mode    "chosen", "random" (new voice each conversation) or "response" (new voice each reply, suited
 *                      to it). Default: "chosen" when data-voice is set, else "response". The ⚙ panel overrides both
 *                      and remembers the choice in this browser.
 *   data-ui            "full" (status pill + captions), "minimal" (pill only) or "none"
 *   data-ui-place      "corner" (the target's lower right, default) or "side" (fixed at the window's right side, below
 *                      the middle, clear of controls in the target's lower right, such as the Earth map's)
 *   data-ui-bottom     px between the controls and the bottom edge (default 16)
 *                      The controls (.voice-chat-ui) carry a data-open attribute while anything shows above their row
 *                      (captions, the typing box, settings or the opened play pill), so the page can make room for it.
 *                      An element a page appends to them with slot="above" shows just over the row (the fly-through's
 *                      controls, project/goals/world/flythru.js). It doesn't count for data-open.
 *                      data-conversation is on them too while the Conversation box, its ⋯ menu or a past conversation
 *                      shows (flythru.js hides its controls then, in this page or in a frame within it).
 *   data-idle-timeout  seconds of silence before a conversation ends on its own (default 120)
 *   data-agent-name    the agent's name as shown, or a comma-separated list ("Little Bird, Sparrow") whose first is shown
 *                      ("I'm listening for “Ok Little Bird”") and any of which starts a conversation (default Claude). localsite.js
 *                      sets it from agent_name in the site's support/site/config.yaml entry.
 *   data-play-button   CSS selector of a page button (such as the Earth map's play button) to move to the right end of the
 *                      controls. Hovering over it shows Audio and Motion toggles above it, in one pill with it. During a
 *                      conversation (and while Claude is paused), a click on it pauses or resumes Claude's voice, motion and
 *                      listening; otherwise it does its own job.
 *   data-words         "false" to skip the keywords that float over the target while Claude speaks
 *   data-words-replace CSS selector of content to fade out while keywords show (default: the target's own content,
 *                      except elements marked data-words-stay, such as a scene picture behind the words, and scenes:
 *                      a canvas, iframe or video, or an element holding one, such as a 3D world).
 *                      An element with data-words-dim="0.7" fades only to that opacity instead, staying in view and clickable.
 *                      Words keep clear of the target's own controls (positioned, with a z-index above 1) and of elements
 *                      anywhere on the page marked data-words-avoid. Words that end up behind the widget's captions or
 *                      panels, as these grow, fade to 10% until they're clear.
 *   data-words-unless  CSS selector of displays that keep the floating words out of sight (localsite: the Earth map):
 *                      while one is visible, the words are still made as Claude replies, but hidden, and the page's
 *                      content is left as it is. They show once it closes, and hide again when one opens.
 *   data-text-output   the ⚙ panel's Text Output choices that start on, separated by spaces or commas: conversation
 *                      (captions of what you and Claude say), important (the key fact of each reply, in a line of its own),
 *                      align (the caption boxes all as wide as the widest, so their left sides line up as well as their
 *                      right), words (the keywords floating over the target) and sets (Claude marks word groups, such as
 *                      "interest rates", so they float as one). Default: "conversation align words sets". The panel overrides
 *                      this and remembers the choices in this browser.
 *   data-autostart    "false" to wait for a click even when the mic is already allowed
 * The ⚙ panel's Listening choices, remembered in this browser (voice-chat:listening): Hear Me While Claude Speaks (on
 * by default) keeps the mic on while Claude talks, leaving out Claude's own words as the mic hears them, so what you say
 * at the same time is kept and Claude listens until you stop (not while speech to text goes through Whisper, which records
 * whole turns: the setting is greyed out, with a note on why and on the Cloudflare quota); End of Your Turn, the pause that sends what you said
 * (0.8 s by default); and Mic Back After Claude, how long the mic waits after Claude speaks when it's off meanwhile.
 *   data-mic-level     "false" to skip the mic-level glow (if your device can't share the mic)
 * One talking tab: voice is on in one of the site's tabs at a time (BroadcastChannel). Turning it on in a tab turns it
 * off in the others, which show "Voice is on in another tab" and take it back when tapped, or by themselves when they're
 * in sight again with the mic allowed, unless the other tab is in a conversation.
 * The ⚙ panel's Finding This Tab choices (voice-chat:tab): when Claude starts to answer while its tab is out of sight,
 * Bring This Tab Forward (on by default) has the local bridge switch to the tab and bring its window to the front (on a
 * Mac, POST .../focus), and Notify Me (off by default) shows a notification whose click brings the tab forward.
 *
 * No keys live in this file. It talks only to your own endpoint (local bridge or Cloudflare Worker).
 * When the Worker asks for the site's passphrase (TEAM_PASSPHRASE), a field for it shows. The passphrase is kept in
 * this browser's localStorage and sent with each request, so it's entered once for every tab on the site.
 * When the site's keys can't answer (or no passphrase was entered), an AI key saved on the /keys page in this browser
 * (Claude, Gemini, OpenAI, xAI, Groq, Perplexity or Pollinations, tried in that order) is used instead; without one,
 * the note says it can be added there, and the Large Words ask for one, with a "Set My Keys" button that opens the
 * /keys page's list of keys on this page (keys/key-manager.js, loaded then). edit=keys in the page's hash (edit can list
 * several, comma-separated) opens that list too, and the Keys button in the settings panel's Agent section adds it.
 * The Agent section also shows which access is in use (the Team Passkey or the visitor's own key), and its Signoff
 * Agent button removes that from this browser.
 * The Conversation box (Important Text) has a ⋯ menu: Expand shows the last reply in full again (Shrink hides it), and
 * Choose lists past conversations, or Show All for every one's text at once. They're kept in this browser's localStorage
 * (voice-chat:conversations, the last 50), apart from the page's own framing of a question it asks (ask's context).
 * The box shows while Claude is paused, even with Important Text off. A small light bulb in the reply's upper right shows
 * the reply's extras above its text, in the same box: Claude's thinking (when the model thinks), tags the agent opened
 * with, the mood header, tool calls written into the reply as text (taken out of what's shown and said), the tools used
 * and the summary words. A click on a summary word, there or in the summary line among the large words, adds it to the
 * typing box. Each reply's extras are kept with it (thinking cut to its first 2,000 characters), so replies chosen from
 * the ⋯ menu have their own light bulbs. Choosing a conversation brings back the mood of its last reply (the colors
 * and motion), and a reply's light bulb brings back that reply's mood.
 * API: window.VoiceChat.{start, stop, say, ask, consult, focusInput, hideText, end, interrupt, setMood, clearWords, pauseAudio, pauseMotion, openKeys, on}
 * Events (voice-chat:<type> on the widget's host, or VoiceChat.on(type)): state, start, reply, mood, end, closed (the
 * Conversation box's X closed all of the conversation), elsewhere
 * (another tab turned voice on, so it's off here), and pause
 * ({ audio, motion, listening }: which are paused, after the pause button or a change to listening's pause).
 * Scene sound: a page (or a scene's same-site frame in it) may set window.sceneSound = { name, on, toggle(),
 * analysers() } (as project/goals/world/flythru.js does). While what's said becomes text, its level then shows in red
 * above the mic's green, with a button beside them that stops or plays it.
 */
(function () {
  'use strict';
  if (window.VoiceChat) return;

  // ------------------------------------------------------------------ config
  const script = document.currentScript || document.querySelector('script[src*="voice-chat"]');
  const ds = (script && script.dataset) || {};
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.hostname.endsWith('.localhost');
  const bridgePort = String(ds.bridgePort || 3703);
  const scriptOrigin = (() => { try { return new URL(script.src).origin; } catch (e) { return location.origin; } })();
  const cfg = {
    endpoint: ds.endpoint || (isLocal && location.port !== bridgePort
      ? `http://127.0.0.1:${bridgePort}/api/voice-chat`
      : (scriptOrigin === location.origin ? '' : scriptOrigin) + '/api/voice-chat'),
    lang: ds.lang || document.documentElement.lang || 'en-US',
    voice: ds.voice || '',
    voiceMode: ds.voiceMode || '',
    ui: ds.ui || 'full',
    idleTimeout: Number(ds.idleTimeout || 120) * 1000,
    autostart: ds.autostart !== 'false',
    micLevel: ds.micLevel !== 'false',
    maxHistory: 24,
  };
  // The agent's names: data-agent-name, a comma-separated list (agent_name in the site's entry in support/site/config.yaml,
  // passed by localsite.js), such as "Little Bird, Sparrow". The first is the name shown ("I'm listening for “Ok Little Bird”") and any
  // of them starts a conversation. Claude without one. VoiceChat.setNames() changes them once the widget is up.
  const parseNames = (v) => String(v || '').split(',').map((n) => n.trim()).filter(Boolean);
  let agentNames = parseNames(ds.agentName);
  if (!agentNames.length) agentNames = ['Claude'];
  const shownName = () => agentNames[0];

  const reducedMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const now = () => performance.now();

  // ------------------------------------------------------------------ colour (OKLab tweening keeps fades smooth)
  const toLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  function hexToLab(hex) {
    let h = String(hex).replace('#', '').trim();
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    const r = toLin(parseInt(h.slice(0, 2), 16) / 255), g = toLin(parseInt(h.slice(2, 4), 16) / 255), b = toLin(parseInt(h.slice(4, 6), 16) / 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const lab = [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
    // Gentle limits: no neon, no blinding white.
    const C = Math.hypot(lab[1], lab[2]);
    if (C > 0.2) { lab[1] *= 0.2 / C; lab[2] *= 0.2 / C; }
    lab[0] = clamp(lab[0], 0.08, 0.93);
    return lab;
  }
  function labToRgb([L, A, B]) {
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s]
      .map((c) => Math.round(clamp(toSrgb(clamp(c, 0, 1)), 0, 1) * 255));
  }

  const MOODS = {
    idle:       { palette: ['#0e1424', '#25304f', '#7d8fb8'], pattern: 'orbs',   energy: 0.12 },
    listening:  { palette: ['#13203a', '#2f4f7f', '#9cc2e8'], pattern: 'orbs',   energy: 0.25 },
    calm:       { palette: ['#10283a', '#2f6a7e', '#a6d8d4'], pattern: 'waves',  energy: 0.2 },
    curious:    { palette: ['#1d1638', '#4b3f8f', '#b7a8f0'], pattern: 'spiral', energy: 0.4 },
    joyful:     { palette: ['#3a1d2c', '#c0574f', '#ffd28a'], pattern: 'petals', energy: 0.6 },
    playful:    { palette: ['#2a1640', '#a3478f', '#ffc7e4'], pattern: 'sparks', energy: 0.65 },
    focused:    { palette: ['#0f1a24', '#28506a', '#8fc1d9'], pattern: 'grid',   energy: 0.35 },
    excited:    { palette: ['#2b0f1c', '#d1453b', '#ffcc66'], pattern: 'sparks', energy: 0.9 },
    tense:      { palette: ['#1a0f12', '#6b2430', '#d98a6e'], pattern: 'rain',   energy: 0.6 },
    melancholy: { palette: ['#121722', '#3a4b63', '#9aa9bd'], pattern: 'rain',   energy: 0.2 },
    awe:        { palette: ['#070b1f', '#2a2f7a', '#c7c9ff'], pattern: 'stars',  energy: 0.3 },
    warm:       { palette: ['#2a1810', '#a2553a', '#f4c48f'], pattern: 'orbs',   energy: 0.3 },
  };
  const PATTERN_NAMES = ['orbs', 'waves', 'stars', 'rain', 'sparks', 'spiral', 'grid', 'petals'];

  // ------------------------------------------------------------------ scene
  function Scene(host) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'voice-chat-canvas';
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: '-1', pointerEvents: 'none', borderRadius: 'inherit', display: 'block' });
    const cs = getComputedStyle(host);
    if (cs.position === 'static') host.style.position = 'relative';
    host.style.isolation = 'isolate';
    if (host === document.body) Object.assign(canvas.style, { position: 'fixed' });
    host.prepend(canvas);
    const ctx = canvas.getContext('2d');

    const S = {
      w: 1, h: 1, t: 0, dpr: 1,
      cur: MOODS.idle.palette.map(hexToLab), tgt: MOODS.idle.palette.map(hexToLab), rgb: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
      energy: 0.1, energyTgt: MOODS.idle.energy,
      activity: 'idle', dim: 0.35, dimTgt: 0.35,
      pulse: 0, level: 0, levelFn: null,
      layers: [], pattern: null,
    };

    function resize() {
      const r = host === document.body ? { width: innerWidth, height: innerHeight } : host.getBoundingClientRect();
      S.dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      if (w === S.w && h === S.h) return;
      S.w = w; S.h = h;
      canvas.width = Math.round(w * S.dpr); canvas.height = Math.round(h * S.dpr);
      S.layers.forEach((L) => L.init());
    }
    new ResizeObserver(resize).observe(host === document.body ? document.documentElement : host);
    resize();

    const col = (i, a) => `rgba(${S.rgb[i][0]},${S.rgb[i][1]},${S.rgb[i][2]},${a})`;
    const area = () => (S.w * S.h) / (1280 * 720);

    // --- pattern layers -------------------------------------------------
    const factories = {
      orbs() {
        let p = [];
        return {
          init() { p = Array.from({ length: Math.round(clamp(16 * area(), 8, 34)) }, () => ({ x: rand(0, S.w), y: rand(0, S.h), r: rand(24, 130), vx: rand(-8, 8), vy: rand(-14, -3), ph: rand(0, 6.28) })); },
          draw(a, tempo, dt) {
            ctx.globalCompositeOperation = 'lighter';
            for (const o of p) {
              o.x += o.vx * tempo * dt; o.y += o.vy * tempo * dt;
              if (o.y < -o.r) { o.y = S.h + o.r; o.x = rand(0, S.w); }
              if (o.x < -o.r) o.x = S.w + o.r; else if (o.x > S.w + o.r) o.x = -o.r;
              const tw = 0.6 + 0.4 * Math.sin(S.t * 0.8 * tempo + o.ph);
              const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
              g.addColorStop(0, col(2, 0.22 * tw * a)); g.addColorStop(0.5, col(1, 0.08 * tw * a)); g.addColorStop(1, col(1, 0));
              ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.283); ctx.fill();
            }
            ctx.globalCompositeOperation = 'source-over';
          },
        };
      },
      waves() {
        let ph = 0;
        return {
          init() {},
          draw(a, tempo, dt) {
            ph += dt * tempo;
            const n = 7, amp = S.h * (0.035 + S.energy * 0.05);
            for (let i = 0; i < n; i++) {
              const base = S.h * (0.25 + i * 0.09), f1 = 0.004 + i * 0.0007, f2 = 0.011 - i * 0.0006;
              ctx.beginPath();
              for (let x = -10; x <= S.w + 10; x += 14) {
                const y = base + Math.sin(x * f1 + ph * (0.6 + i * 0.12) + i) * amp + Math.sin(x * f2 - ph * 0.9) * amp * 0.4 + S.pulse * Math.sin(x * 0.03 + ph * 4) * 6;
                x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
              }
              ctx.strokeStyle = col(i % 2 ? 2 : 1, (0.12 + 0.18 * (i / n)) * a * (1.4 - S.dim));
              ctx.lineWidth = 1.2 + (i % 3);
              ctx.stroke();
            }
          },
        };
      },
      stars() {
        let p = [], shoot = [];
        return {
          init() { p = Array.from({ length: Math.round(clamp(140 * area(), 50, 260)) }, () => ({ x: rand(0, S.w), y: rand(0, S.h), r: rand(0.4, 1.8), ph: rand(0, 6.28), sp: rand(0.5, 2.2) })); shoot = []; },
          draw(a, tempo, dt) {
            for (const s of p) {
              s.x -= 3 * tempo * dt; if (s.x < 0) s.x += S.w;
              const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(S.t * s.sp * tempo + s.ph));
              ctx.fillStyle = col(2, tw * a * 0.9);
              ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
            }
            if (Math.random() < dt * (0.04 + S.energy * 0.9) * a) shoot.push({ x: rand(S.w * 0.2, S.w * 1.1), y: rand(-20, S.h * 0.4), life: 1 });
            ctx.lineCap = 'round';
            shoot = shoot.filter((s) => {
              s.x -= 520 * dt * (0.6 + tempo * 0.4); s.y += 260 * dt * (0.6 + tempo * 0.4); s.life -= dt * 1.2;
              const g = ctx.createLinearGradient(s.x, s.y, s.x + 90, s.y - 45);
              g.addColorStop(0, col(2, s.life * a)); g.addColorStop(1, col(2, 0));
              ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + 90, s.y - 45); ctx.stroke();
              return s.life > 0;
            });
          },
        };
      },
      rain() {
        let p = [];
        const drop = (top) => ({ x: rand(-50, S.w + 50), y: top ? rand(-S.h, 0) : rand(0, S.h), len: rand(10, 28), v: rand(380, 640), w: rand(0.6, 1.5) });
        return {
          init() { p = Array.from({ length: Math.round(clamp(150 * area(), 60, 300)) }, () => drop(false)); },
          draw(a, tempo, dt) {
            const slant = 0.18 + S.energy * 0.25, active = Math.round(p.length * (0.45 + S.energy * 0.55));
            ctx.lineCap = 'round';
            for (let i = 0; i < active; i++) {
              const d = p[i];
              d.y += d.v * dt * (0.45 + tempo * 0.45); d.x += d.v * slant * dt * 0.4;
              if (d.y > S.h + 30) Object.assign(d, drop(true), { y: rand(-60, -10) });
              ctx.strokeStyle = col(2, 0.28 * a); ctx.lineWidth = d.w;
              ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.len * slant, d.y - d.len); ctx.stroke();
            }
          },
        };
      },
      sparks() {
        let p = [], acc = 0;
        return {
          init() { p = []; },
          draw(a, tempo, dt) {
            acc += dt * (0.5 + S.energy * 7 + S.pulse * 4) * a;
            while (acc > 1 && p.length < 900) {
              acc -= 1;
              const cx = rand(S.w * 0.08, S.w * 0.92), cy = rand(S.h * 0.15, S.h * 0.85), n = Math.round(rand(12, 26 + S.energy * 20));
              for (let i = 0; i < n; i++) {
                const ang = rand(0, 6.283), sp = rand(40, 220) * (0.6 + S.energy);
                p.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: rand(0.7, 1.8), max: 0, c: Math.random() < 0.6 ? 2 : 1, r: rand(0.8, 2.4) });
              }
            }
            if (Math.random() < dt * 14 * a) p.push({ x: rand(0, S.w), y: S.h + 5, vx: rand(-10, 10), vy: rand(-90, -40), life: rand(2, 4), max: 0, c: 2, r: rand(0.8, 1.8) });
            ctx.globalCompositeOperation = 'lighter';
            const k = Math.min(1, dt * 1.6);
            p = p.filter((s) => {
              if (!s.max) s.max = s.life;
              s.vx -= s.vx * k; s.vy -= s.vy * k; s.vy += 40 * dt;
              s.x += s.vx * dt * (0.7 + tempo * 0.3); s.y += s.vy * dt * (0.7 + tempo * 0.3); s.life -= dt;
              const f = clamp(s.life / s.max, 0, 1);
              ctx.fillStyle = col(s.c, f * 0.85 * a);
              ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (0.6 + f), 0, 6.283); ctx.fill();
              return s.life > 0;
            });
            ctx.globalCompositeOperation = 'source-over';
          },
        };
      },
      spiral() {
        let rot = 0;
        return {
          init() {},
          draw(a, tempo, dt) {
            rot += dt * 0.18 * tempo;
            const cx = S.w / 2, cy = S.h / 2, arms = 5, R = Math.hypot(S.w, S.h) * 0.55, N = 70;
            for (let arm = 0; arm < arms; arm++) {
              for (let i = 1; i < N; i++) {
                const f = i / N, ang = rot + arm * (6.283 / arms) + f * 5.2 + Math.sin(S.t * 0.4 + f * 6) * 0.08;
                const r = f * R, x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
                ctx.fillStyle = col(f < 0.5 ? 2 : 1, (1 - f) * 0.5 * a);
                ctx.beginPath(); ctx.arc(x, y, 0.8 + f * 3.2 + S.pulse * 2, 0, 6.283); ctx.fill();
              }
            }
          },
        };
      },
      grid() {
        let cx = 0, cy = 0, tx = 0, ty = 0, ph = 0;
        return {
          init() { cx = tx = S.w / 2; cy = ty = S.h / 2; },
          draw(a, tempo, dt) {
            ph += dt * (1 + tempo * 1.4);
            if (Math.random() < dt * 0.25) { tx = rand(0, S.w); ty = rand(0, S.h); }
            cx += (tx - cx) * dt * 0.4; cy += (ty - cy) * dt * 0.4;
            const step = 34;
            for (let y = step / 2; y < S.h; y += step) {
              for (let x = step / 2; x < S.w; x += step) {
                const d = Math.hypot(x - cx, y - cy);
                const v = 0.08 + 0.55 * Math.max(0, Math.sin(d * 0.018 - ph)) ** 3 + S.pulse * 0.25;
                ctx.fillStyle = col(2, v * a);
                ctx.fillRect(x - 1, y - 1, 2.2, 2.2);
              }
            }
            const sy = ((S.t * 60 * tempo) % (S.h + 200)) - 100;
            const g = ctx.createLinearGradient(0, sy - 60, 0, sy + 2);
            g.addColorStop(0, col(1, 0)); g.addColorStop(1, col(2, 0.12 * a));
            ctx.fillStyle = g; ctx.fillRect(0, sy - 60, S.w, 62);
          },
        };
      },
      petals() {
        let p = [];
        const petal = (top) => ({ x: rand(-20, S.w + 20), y: top ? rand(-80, -10) : rand(0, S.h), s: rand(5, 13), rot: rand(0, 6.28), vr: rand(-1.4, 1.4), v: rand(18, 46), sw: rand(0, 6.28), c: Math.random() < 0.65 ? 2 : 1 });
        return {
          init() { p = Array.from({ length: Math.round(clamp(30 * area(), 14, 60)) }, () => petal(false)); },
          draw(a, tempo, dt) {
            for (const q of p) {
              q.y += q.v * dt * tempo; q.x += Math.sin(S.t * 0.9 + q.sw) * 22 * dt * tempo; q.rot += q.vr * dt * tempo;
              if (q.y > S.h + 20) Object.assign(q, petal(true));
              ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
              ctx.fillStyle = col(q.c, 0.45 * a);
              ctx.beginPath(); ctx.ellipse(0, 0, q.s, q.s * 0.48, 0, 0, 6.283); ctx.fill();
              ctx.restore();
            }
          },
        };
      },
    };

    function setPattern(name) {
      if (!factories[name] || S.pattern === name) return;
      S.pattern = name;
      let L = S.layers.find((l) => l.name === name);
      if (!L) { L = Object.assign(factories[name](), { name, alpha: 0 }); L.init(); S.layers.push(L); }
    }

    function setPalette(hexes) {
      const labs = (hexes || []).map(hexToLab).filter(Boolean);
      if (labs.length < 3) return false;
      labs.sort((x, y) => x[0] - y[0]); // dark -> light keeps foreground text readable
      S.tgt = labs.slice(0, 3);
      return true;
    }

    // --- frame loop -----------------------------------------------------
    let last = now(), raf = 0, paused = false;
    function frame() {
      const t1 = now(), dt = Math.min(0.05, (t1 - last) / 1000); last = t1;
      S.t += dt;
      // ease colours (~3.5 s), energy (~2 s), dim (~1.2 s)
      const kc = 1 - Math.exp(-dt / 1.2), ke = 1 - Math.exp(-dt / 0.8), kd = 1 - Math.exp(-dt / 0.5);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) S.cur[i][j] += (S.tgt[i][j] - S.cur[i][j]) * kc;
      S.rgb = S.cur.map(labToRgb);
      S.energy += (S.energyTgt - S.energy) * ke;
      S.dim += (S.dimTgt - S.dim) * kd;
      S.pulse *= Math.exp(-dt * 3.2);
      if (S.levelFn) S.level += (S.levelFn() - S.level) * Math.min(1, dt * 10);
      const tempo = (0.3 + S.energy * 2.4) * (reducedMotion ? 0.35 : 1);

      const { w, h } = S;
      ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      // base gradient + drifting aurora blobs
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, col(0, 1)); g.addColorStop(0.55, `rgb(${S.rgb[0].map((c, i) => Math.round(c * 0.7 + S.rgb[1][i] * 0.3)).join(',')})`); g.addColorStop(1, col(0, 1));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const bt = S.t * 0.05 * (0.6 + tempo * 0.5);
      [[0.3, 0.35, 1, 0.55], [0.72, 0.6, 1, 0.45], [0.5, 0.85, 2, 0.22]].forEach(([fx, fy, c, al], i) => {
        const x = w * (fx + 0.18 * Math.sin(bt * (1 + i * 0.37) + i * 2)), y = h * (fy + 0.15 * Math.cos(bt * (0.8 + i * 0.29) + i));
        const r = Math.max(w, h) * (0.45 + 0.08 * Math.sin(bt * 2 + i));
        const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, col(c, al)); rg.addColorStop(1, col(c, 0));
        ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
      });

      // patterns cross-fade (~2 s)
      const kp = 1 - Math.exp(-dt / 0.9);
      S.layers = S.layers.filter((L) => {
        L.alpha += ((L.name === S.pattern ? 1 : 0) - L.alpha) * kp;
        if (L.alpha > 0.005) L.draw(L.alpha, tempo, dt);
        return L.name === S.pattern || L.alpha > 0.005;
      });

      // activity overlays
      if (S.activity === 'listening' || S.activity === 'thinking' || S.activity === 'speaking') {
        const lvl = S.activity === 'listening' ? S.level : 0;
        const rg = ctx.createRadialGradient(w / 2, h * 1.05, 0, w / 2, h * 1.05, h * (0.55 + lvl * 0.5));
        rg.addColorStop(0, col(2, 0.1 + lvl * 0.35)); rg.addColorStop(1, col(2, 0));
        ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
      }
      if (S.activity === 'thinking') {
        const a = S.t * 1.3, x = w / 2 + Math.cos(a) * w * 0.22, y = h / 2 + Math.sin(a) * h * 0.18;
        const rg = ctx.createRadialGradient(x, y, 0, x, y, Math.min(w, h) * 0.35);
        rg.addColorStop(0, col(2, 0.16)); rg.addColorStop(1, col(2, 0));
        ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
      }
      if (S.pulse > 0.01 && !reducedMotion) {
        const rg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.6);
        rg.addColorStop(0, col(2, S.pulse * 0.18)); rg.addColorStop(1, col(2, 0));
        ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
      }
      // dim when idle, plus soft vignette
      const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      vg.addColorStop(0, `rgba(0,0,0,${S.dim * 0.5})`); vg.addColorStop(1, `rgba(0,0,0,${0.25 + S.dim * 0.4})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);

      // expose palette as CSS variables for the page's own styling
      host.style.setProperty('--cv-c1', col(0, 1)); host.style.setProperty('--cv-c2', col(1, 1)); host.style.setProperty('--cv-c3', col(2, 1));
      host.style.setProperty('--cv-energy', S.energy.toFixed(3));
      raf = paused ? 0 : requestAnimationFrame(frame);
    }
    setPattern('orbs');
    raf = requestAnimationFrame(frame);

    return {
      applyMood(m) {
        const preset = MOODS[m && m.mood] || null;
        if (!setPalette(m && m.palette) && preset) setPalette(preset.palette);
        const pat = m && PATTERN_NAMES.includes(m.pattern) ? m.pattern : preset && preset.pattern;
        if (pat) setPattern(pat);
        const e = Number(m && m.energy);
        S.energyTgt = Number.isFinite(e) ? clamp(e, 0, 1) : preset ? preset.energy : S.energyTgt;
      },
      setActivity(a) {
        S.activity = a;
        S.dimTgt = a === 'idle' ? 0.35 : a === 'off' ? 0.5 : 0;
      },
      pulse(v) { S.pulse = Math.min(1, S.pulse + v); },
      setLevelSource(fn) { S.levelFn = fn; },
      /** Holds the canvas still (motion paused) or lets it move again, picking up where it stopped. */
      setPaused(p) {
        paused = !!p;
        if (paused) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = now(); raf = requestAnimationFrame(frame); }
      },
      get state() { return { pattern: S.pattern, energy: S.energy, palette: S.rgb }; },
    };
  }

  // ------------------------------------------------------------------ voices
  // When several voices are on (or none, leaving it to the browser's best), they take turns: response = a new one each
  // reply, suited to its mood; random = a new one each conversation. "chosen" is from earlier versions, which had one
  // chosen voice: it becomes a pool of that voice (voicePool) and response.
  const VOICE_MODES = ['chosen', 'random', 'response'];
  // Voices that suit each style Claude names in its mood header. Keep the keys in step with VOICE_STYLES in shared/voice-prompt.js.
  const VOICE_STYLES = {
    warm: ['Ava', 'Emma', 'Samantha', 'Jenny', 'Moira', 'Susan', 'Karen', 'Andrew'],
    bright: ['Zoe', 'Aria', 'Allison', 'Tessa', 'Jenny', 'Google US English', 'Emma'],
    calm: ['Evan', 'Serena', 'Ava', 'Nathan', 'Fiona', 'Daniel', 'Guy'],
    authoritative: ['Andrew', 'Brian', 'Guy', 'Daniel', 'Tom', 'Oliver', 'Google UK English Male'],
    playful: ['Zoe', 'Aria', 'Allison', 'Lee', 'Rishi', 'Jamie', 'Google UK English Female'],
    storyteller: ['Serena', 'Oliver', 'Daniel', 'Kate', 'Moira', 'Matilda', 'Brian'],
  };
  // Rough quality order for the voices browsers expose: neural/premium first, novelty voices last.
  const VOICE_TIERS = ['Best', 'Very good', 'Standard', 'Robotic', 'Novelty'];
  const FAVOURITE_VOICES = ['Ava', 'Andrew', 'Emma', 'Brian', 'Jenny', 'Aria', 'Guy', 'Zoe', 'Evan', 'Nathan', 'Allison', 'Samantha', 'Tom', 'Susan',
    'Serena', 'Daniel', 'Kate', 'Oliver', 'Jamie', 'Matilda', 'Karen', 'Lee', 'Moira', 'Fiona', 'Tessa', 'Rishi',
    'Google US English', 'Google UK English Female', 'Google UK English Male'];
  const ROBOTIC_RE = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|fred|kathy|ralph|junior|albert)\b/i;
  const NOVELTY_RE = /^(bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox)\b/i;
  const EN_REGIONS = { US: 'US', GB: 'UK', AU: 'Australia', CA: 'Canada', IE: 'Ireland', IN: 'India', NZ: 'New Zealand', ZA: 'South Africa',
    SG: 'Singapore', HK: 'Hong Kong', PH: 'Philippines', NG: 'Nigeria', KE: 'Kenya', TZ: 'Tanzania', SC: 'Scotland' };

  function shortVoiceName(v) {
    return v.name.replace(/^Microsoft\s+/i, '').replace(/\s+Online\s+\(Natural\)/i, ' (Natural)').replace(/\s+-\s+.*$/, '').replace(/\s*\(English \([^)]*\)\)/i, '').trim();
  }
  function voiceTier(v) {
    const n = shortVoiceName(v);
    if (NOVELTY_RE.test(n)) return 4;
    if (ROBOTIC_RE.test(n)) return 3;
    if (/natural|neural|premium/i.test(v.name)) return 0;
    if (/enhanced/i.test(v.name) || /^google\s/i.test(v.name)) return 1;
    return 2;
  }
  function rankVoices(list) {
    const fav = (v) => { const n = shortVoiceName(v).toLowerCase(); const i = FAVOURITE_VOICES.findIndex((f) => n.startsWith(f.toLowerCase())); return i < 0 ? 99 : i; };
    const region = (v) => (/^en-us/i.test(v.lang) ? 0 : /^en-gb/i.test(v.lang) ? 1 : 2);
    return list.map((v) => ({ v, t: voiceTier(v), f: fav(v), r: region(v) }))
      .sort((a, b) => a.t - b.t || a.f - b.f || a.r - b.r || a.v.name.localeCompare(b.v.name))
      .map((x) => x.v);
  }
  function voiceLabel(v) {
    const r = (v.lang.split(/[-_]/)[1] || '').toUpperCase();
    return `${shortVoiceName(v)} · ${EN_REGIONS[r] || r || 'English'}`;
  }
  // A voice's greeting when it's turned on, as usual for its language and region ("Hi, I’m Heart."), English by default.
  const GREETINGS = {
    'en-US': 'Hi, I’m {n}.', 'en-CA': 'Hi, I’m {n}.', 'en-GB': 'Hello, I’m {n}.', 'en-IE': 'Hiya, I’m {n}.', 'en-SC': 'Hiya, I’m {n}.',
    'en-AU': 'G’day, I’m {n}.', 'en-NZ': 'Kia ora, I’m {n}.', 'en-IN': 'Namaste, I’m {n}.', 'en-ZA': 'Howzit, I’m {n}.', en: 'Hello, I’m {n}.',
    es: '¡Hola, soy {n}!', fr: 'Bonjour, je suis {n}.', de: 'Hallo, ich bin {n}.', it: 'Ciao, sono {n}.', pt: 'Olá, eu sou {n}.',
    ja: 'こんにちは、{n}です。', hi: 'नमस्ते, मैं {n} हूँ।', zh: '你好，我是{n}。',
  };
  function greetingFor(v) {
    const [base, region] = String(v.lang || 'en-US').split(/[-_]/);
    return (GREETINGS[`${(base || '').toLowerCase()}-${(region || '').toUpperCase()}`] || GREETINGS[(base || '').toLowerCase()] || GREETINGS.en).replace('{n}', v.name);
  }

  // ------------------------------------------------------------------ spoken keywords
  // While Claude speaks, keywords from each sentence float into the target in widely varied sizes and transparencies,
  // some passing through, the rest staying after the reply (and after the conversation ends) beside a small statement
  // of the summary Claude gave (the <summary> tag that ends each reply). Words avoid overlapping; the lighter one gives way.
  const STOP_WORDS = new Set((
    'a about above actually after again against all almost also although always am among an and another any anything are around as at ' +
    'be because been before being below between both but by can cannot could did do does doing done down during each either else enough even ever every ' +
    'few for from further get gets getting give go goes going gone got had has have having he her here hers herself him himself his how however i if in ' +
    'into is it its itself just keep kind least less let like likely lot lots made make makes many may maybe me might more most mostly much must my myself ' +
    'neither never no nor not nothing now of off often oh ok okay on once one ones only onto or other others otherwise our ours ourselves out over own ' +
    'per perhaps put quite rather really right said same say says see seem seems several shall she should since so some something sometimes sort still ' +
    'such sure take than that the their theirs them themselves then there therefore these they thing things think this those though through thus to ' +
    'together too toward towards under until up upon us use used uses using usually very via want was way ways we well were what whatever when where ' +
    'whether which while who whole whom whose why will with within without would yes yet you your yours yourself yourselves ' +
    "i'm i've i'd i'll you're you've you'd you'll we're we've we'd we'll they're they've they'd they'll " +
    "don't doesn't didn't can't couldn't won't wouldn't shouldn't isn't aren't wasn't weren't hasn't haven't hadn't " +
    'honestly basically simply generally literally definitely certainly probably absolutely exactly pretty great good question'
  ).split(/\s+/));

  // Precise word sets: Claude marks word groups that belong together [[like this]] (the "sets" rules in shared/voice-prompt.js).
  // The marks are kept for the word field and taken out of what's spoken and shown as captions.
  const unmark = (s) => s.replace(/\[\[|\]\]/g, '');
  // Some agents open a reply with a tag of their own, such as <thinking_mode>…</thinking_mode>, that isn't meant to be
  // seen or said. Leading ones are dropped (not the reply's own mood, important or summary tags): this gives the text
  // after them, or null while one is still arriving. found, when given, gets each dropped tag's { name, text }.
  const OWN_TAGS = ['mood', 'important', 'summary'];
  // Tool-call markup an agent sometimes writes into its reply instead of making the call, such as
  // <parameter name="limit">60</parameter>. stripStray takes it out of what's shown and said, and gathers it into calls
  // ({ tool, params }) for the light bulb. It gives the text before any such markup still arriving (out), and that markup
  // (rest) to try again with the next chunk; final: nothing is held back.
  const STRAY_TAGS = ['parameter', 'invoke', 'function_calls'];
  const STRAY_RE = /^<(\/?)(?:[\w-]+:)?(parameter|invoke|function_calls)\b([^<>]*)>/i;
  function stripStray(s, calls, final) {
    let out = '';
    for (;;) {
      const lt = s.indexOf('<');
      if (lt < 0) return { out: out + s, rest: '' };
      out += s.slice(0, lt); s = s.slice(lt);
      const m = s.match(STRAY_RE);
      if (m) {
        const [tag, closing, kind, attrs] = m;
        const name = (attrs.match(/name="([^"]*)"/) || [])[1] || '';
        if (kind.toLowerCase() === 'parameter' && !closing) {
          const end = s.search(/<\/(?:[\w-]+:)?parameter>/i);
          if (end < 0) {
            if (!final && s.length < 4000) return { out, rest: s };
            return { out: out + s, rest: '' };
          }
          if (!calls.length || calls[calls.length - 1].done) calls.push({ tool: '', params: {} });
          calls[calls.length - 1].params[name] = s.slice(tag.length, end).trim();
          s = s.slice(end).replace(/^<\/[^>]*>/, '');
        } else {
          if (kind.toLowerCase() === 'invoke' && !closing) calls.push({ tool: name, params: {} });
          else if (kind.toLowerCase() === 'invoke' && calls.length) calls[calls.length - 1].done = true;
          s = s.slice(tag.length);
        }
        continue;
      }
      // Possibly the start of such markup, still arriving.
      if (!final && !s.includes('>') && s.length < 400
        && (/^<\/?[\w:-]*$/.test(s) || /^<\/?(?:[\w-]+:)?(?:parameter|invoke|function_calls)\b[^<>]*$/i.test(s))) return { out, rest: s };
      out += '<'; s = s.slice(1);
    }
  }
  // The page's tools (window.pageTools, localsite.js registerPageTool()): MCP tools with execute(input), which Claude
  // picks with an action tag in its reply (shared/voice-prompt.js actionRules).
  const pageTools = () => (Array.isArray(window.pageTools) ? window.pageTools : [])
    .filter((t) => t && typeof t.name === 'string' && typeof t.execute === 'function');
  function dropLeadTags(s, found) {
    for (;;) {
      s = s.trimStart();
      if (!s.startsWith('<')) return s;
      const open = s.match(/^<([a-z][\w-]*)[^<>]*>/i);
      if (!open) return /^<(?:[a-z][^<>]*)?$/i.test(s) && s.length < 200 ? null : s; // a tag still arriving, or a "<" of the reply's
      const name = open[1].toLowerCase();
      if (OWN_TAGS.includes(name) || STRAY_TAGS.includes(name.replace(/^[\w-]+:/, ''))) return s;
      const close = s.toLowerCase().indexOf(`</${name}>`, open[0].length);
      if (close < 0) return s.length < 4000 ? null : s;
      if (found) found.push({ name, text: s.slice(open[0].length, close).trim() });
      s = s.slice(close + name.length + 3);
    }
  }
  /** The marked word groups of a sentence, each with its position in the sentence once the marks are taken out. */
  function wordSetsOf(marked) {
    const sets = [], re = /\[\[([^\]]+?)\]\]/g;
    let m, removed = 0;
    while ((m = re.exec(marked))) {
      const text = m[1].trim();
      if (text) sets.push({ text, index: m.index - removed, end: m.index - removed + m[1].length });
      removed += 4;
    }
    return sets;
  }

  /** The few words of a sentence most worth showing: marked word groups, then longer words, names and numbers, not ones already shown. */
  function keywordsOf(marked, seen) {
    const found = [];
    const sentence = unmark(marked), sets = wordSetsOf(marked);
    sets.forEach((st) => {
      const lower = st.text.toLowerCase().replace(/’/g, "'");
      if (found.some((f) => f.lower === lower)) return;
      found.push({ word: st.text, lower, index: st.index, score: 1.2 + Math.min(st.text.split(/\s+/).length, 4) * 0.1 - (seen.has(lower) ? 1 : 0) });
    });
    const re = /\d[\d,.:]*%?|[A-Za-z][A-Za-z'’-]*/g;
    let m, first = true;
    while ((m = re.exec(sentence))) {
      const word = m[0].replace(/’/g, "'").replace(/[.,:]+$/, '').replace(/'s$/i, '').replace(/^-+|-+$/g, '');
      const lower = word.toLowerCase(), isFirst = first, isNum = /\d/.test(word);
      first = false;
      if (sets.some((st) => m.index >= st.index && m.index < st.end)) continue; // already shown within its group
      if (!word || STOP_WORDS.has(lower) || (word.length < 3 && !isNum) || found.some((f) => f.lower === lower)) continue;
      let score = Math.min(word.length, 12) / 12;
      if (isNum) score += 0.8;
      else if (/^[A-Z]/.test(word) && !isFirst) score += 0.6; // a capital mid-sentence is usually a name
      if (seen.has(lower)) score -= 1;
      found.push({ word, lower, index: m.index, score });
    }
    const k = clamp(Math.ceil(sentence.split(/\s+/).length / 3), 1, 6);
    return found.sort((a, b) => b.score - a.score).slice(0, k).filter((f) => f.score > 0.2).sort((a, b) => a.index - b.index);
  }

  // Parts of a finished reply that aren't said, for the light bulb: the agent's own leading tags and the mood header
  // (parsed, or as it came when it isn't JSON).
  function replyExtras(raw) {
    const tags = [];
    let s = dropLeadTags(raw, tags) || '', mood = null;
    const m = s.match(/^<mood>([\s\S]*?)<\/mood>/);
    if (m) {
      try { mood = JSON.parse(m[1]); } catch (e) { mood = m[1].trim(); }
      dropLeadTags(s.slice(m[0].length), tags);
    }
    return { tags: tags.filter((t) => t.name !== 'action'), mood };
  }

  function parseSummary(s) {
    if (!s) return null;
    s = s.replace(/<\/summary>[\s\S]*$/, '').trim();
    let list;
    try { list = JSON.parse(s); } catch (e) { list = s.replace(/^\[|\]$/g, '').split(','); }
    return Array.isArray(list) ? list.map((w) => String(w).replace(/^["'\s]+|["'\s]+$/g, '')).filter(Boolean).slice(0, 10) : null;
  }

  function WordField(host) {
    if (ds.words === 'false') return { begin() {}, sentence() {}, summary() {}, phrases() {}, finish() {}, clear() {}, setPaused() {}, setEnabled() {}, setBlur() {}, setCovers() {}, setPick() {}, off: true };
    const MAX_LIVE = 28;
    const WORDS_WAIT = 3000; // ms a sentence's words wait for its speech to start (sentence())
    // Size steps as fractions of the target's span, from whisper to headline; each word lands on one at random, nudged up by its score.
    const SIZE_STEPS = [0.02, 0.032, 0.05, 0.078, 0.115, 0.16];
    const PAD = 18; // clear space kept around each word, a little more than its drift
    const TOP = 90; // words and the statement stay this far below the target's top, clear of headers and controls there
    const layer = document.createElement('div');
    layer.className = 'voice-chat-words';
    // Each word and statement is aria-hidden, since the captions already carry them for screen readers. A button among
    // them (phrases()) isn't.
    // z-index 1: over content without one, such as a map's iframe (data-words-stay), and under its controls, which have their own.
    Object.assign(layer.style, { position: host === document.body ? 'fixed' : 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden', zIndex: '1' });
    host.appendChild(layer);
    const root = layer.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { all: initial; }
        .w, .stmt { position: absolute; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; text-shadow: 0 2px 28px rgba(0,0,0,.45); }
        .w { white-space: nowrap; line-height: 1; letter-spacing: -0.02em; color: color-mix(in srgb, var(--cv-c3, #fff) 45%, #fff); }
        .w span, .stmt span { display: inline-block; white-space: pre; }
        .stmt { line-height: 1.6; font-weight: 400; letter-spacing: .02em; word-spacing: .3em; color: #fff; opacity: .85; }
        .stmt .sep { margin: 0 .6em; opacity: .55; }
        /* A click on a summary word puts it in the typing box (setPick). It looks the same; only the cursor shows it. */
        .stmt .pick { pointer-events: auto; cursor: pointer; }
        .stmt.amid { text-align: center; }
        .stmt.tr { text-align: right; }
        .w.act { pointer-events: auto; cursor: pointer; border: 0; margin: 0; padding: .3em .7em .36em; border-radius: .45em; color: #fff;
                 background: color-mix(in srgb, var(--cv-c3, #2563eb) 55%, #1d4ed8); box-shadow: 0 10px 40px rgba(0,0,0,.35); text-shadow: none; }
        .w.act:hover { filter: brightness(1.12); }
        .w.act:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }
      </style>
      <div class="field"></div>`;
    const field = root.querySelector('.field');
    let live = [], stmt = null, seen = new Set(), summaryList = null, keyWords = new Set(), active = false, timers = [], pageTimer = null, still = false;
    let pinned = false; // phrases() is showing words of the widget's own, which stay until the next reply
    let enabled = true; // Large Words in the settings panel's Text Output

    // Words and the statement behind the widget's captions and panels (covers(), from setCovers) fade to COVERED_OPACITY,
    // and come back once they're clear. Checked each frame while any show, since captions grow and words drift.
    // Words still being placed (hidden) are skipped, since placing sets their own opacity.
    const COVERED_OPACITY = 0.1;
    let covers = () => [], coverFrame = 0;
    let pick = null; // setPick: what a click on a summary word does
    function dimCovered() {
      syncAway();
      const boxes = covers(), els = [...field.querySelectorAll('.w, .stmt')];
      els.forEach((el) => {
        if (el.style.visibility === 'hidden') return;
        const r = el.getBoundingClientRect();
        const hit = boxes.some((b) => r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom);
        if ((el.dataset.covered === '1') === hit) return;
        if (hit) { el.dataset.base = el.style.opacity; el.style.opacity = String(COVERED_OPACITY); } else el.style.opacity = el.dataset.base || '';
        el.dataset.covered = hit ? '1' : '';
        el.style.transition = 'opacity .3s ease';
      });
      coverFrame = els.length ? requestAnimationFrame(dimCovered) : 0;
    }
    const watchCovers = () => { if (!coverFrame) coverFrame = requestAnimationFrame(dimCovered); };

    // The target's own content (e.g. the demo's heading) steps aside while words are showing. A scene stays in view
    // behind the words, as with data-words-stay, rather than leaving the mood canvas in its place: a canvas, iframe or
    // video, or an element holding one (project/goals/world's 3D worlds and episodes).
    const isScene = (c) => c.matches('canvas, iframe, video') || !!c.querySelector('canvas, iframe, video');
    const pageEls = () => (ds.wordsReplace ? [...document.querySelectorAll(ds.wordsReplace)]
      : host === document.body ? []
      : [...host.children].filter((c) => c !== layer && c.tagName !== 'SCRIPT' && !c.hasAttribute('data-words-stay')
        && !/\bvoice-chat-/.test(c.getAttribute('class') || '') && !isScene(c)));
    const showPage = (on) => pageEls().forEach((c) => { c.style.transition = 'opacity .6s ease'; c.style.opacity = on ? '' : (c.dataset.wordsDim || '0'); });
    const span = () => Math.min(layer.clientWidth, layer.clientHeight * 1.6);
    // While motion is paused, words still come and go, but without moving: entrances and exits jump to their end, and the drift holds.
    const hold = (anims) => { if (still) anims.forEach((a) => (a.effect.getTiming().iterations === Infinity ? a.pause() : a.finish())); };
    // Another display (data-words-unless) is showing in the target, so the words are kept out of sight rather than hide
    // it, and the page content stays. Checked as each reply starts and each frame while words show (dimCovered).
    const otherDisplay = () => !!ds.wordsUnless && [...document.querySelectorAll(ds.wordsUnless)]
      .some((d) => d.getClientRects().length > 0 && getComputedStyle(d).visibility !== 'hidden');
    let away = false;
    function syncAway() {
      const now = otherDisplay();
      if (now === away) return;
      away = now;
      layer.style.visibility = away ? 'hidden' : '';
      if (live.length || stmt) { clearTimeout(pageTimer); showPage(away); }
    }
    // How much a word (or word group) matters: its keyword score, plus a lift once Claude's summary names it.
    const weightOf = (o) => o.score + (o.lower.split(/\s+/).some((w) => keyWords.has(w)) ? 1.5 : 0);

    function makeWord(text, tag = 'div') {
      const el = document.createElement(tag);
      el.className = 'w';
      [...text].forEach((ch) => { const s = document.createElement('span'); s.textContent = ch; el.appendChild(s); });
      return el;
    }
    // Three entrances, picked at random: pieces rise into place, zoom in from close up, or converge from a scatter.
    function reveal(el, delay = 0, step = 38) {
      if (reducedMotion) return el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay, fill: 'both' });
      const spans = [...el.children], kind = Math.floor(Math.random() * 3);
      spans.forEach((s, i) => {
        const from = kind === 0 ? { transform: 'translateY(.6em) rotate(8deg)', filter: 'blur(8px)', opacity: 0 }
          : kind === 1 ? { transform: 'scale(2.4)', filter: 'blur(10px)', opacity: 0 }
          : { transform: `translate(${((i - spans.length / 2) * 0.45).toFixed(2)}em, -.4em)`, filter: 'blur(6px)', opacity: 0 };
        s.animate([from, { transform: 'none', filter: 'blur(0px)', opacity: 1 }],
          { duration: 650, delay: delay + i * step, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
      });
    }
    // Fades from whatever transparency the element has now.
    function fadeOut(el, delay = 0) {
      const a = el.animate([{ opacity: 0, filter: 'blur(10px)', transform: 'translateY(-18px) scale(.92)' }],
        { duration: reducedMotion ? 300 : 900, delay, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = () => el.remove();
      hold([a]);
    }
    function drop(o, delay = 0) {
      if (!live.includes(o)) return;
      live = live.filter((x) => x !== o);
      fadeOut(o.el, delay);
    }
    const overlap = (a, b) => a.x - PAD < b.x + b.w && b.x < a.x + a.w + PAD && a.y - PAD < b.y + b.h && b.y < a.y + a.h + PAD;
    // Controls laid over the target, such as a map's buttons and panels and this widget's own captions: positioned, with
    // a z-index above the words. Words keep clear of them. Found again as each word is placed, since captions and notes
    // grow; anything covering most of the target is a container rather than a control, so it doesn't count. Elements
    // anywhere on the page marked data-words-avoid, such as a page's own control over the target, count too.
    let obstacles = [];
    function findObstacles() {
      if (host === document.body) return [];
      const L = layer.getBoundingClientRect();
      const marked = [...document.querySelectorAll('[data-words-avoid]')].filter((el) => !host.contains(el) && getComputedStyle(el).visibility !== 'hidden');
      return [...host.querySelectorAll('*')].filter((el) => {
        if (el === layer) return false;
        const cs = getComputedStyle(el);
        return cs.position !== 'static' && parseInt(cs.zIndex, 10) > 1 && cs.visibility !== 'hidden';
      }).concat(marked).map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.height > 0 && r.width * r.height < L.width * L.height * 0.4)
        .map((r) => ({ x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height }));
    }
    // Of the spots offered, keeps the first clear one, otherwise the one covering the fewest and lightest words.
    function findSpot(w, h, spots) {
      let best = null;
      for (const s of spots) {
        const box = { x: Math.max(0, s.x), y: Math.max(TOP, s.y), w, h };
        if (obstacles.some((b) => overlap(box, b))) continue;
        if (stmt && stmt.box && overlap(box, stmt.box)) continue;
        const under = live.filter((o) => overlap(box, o.box));
        const cost = under.reduce((a, o) => a + 1 + weightOf(o), 0);
        if (!best || cost < best.cost) best = { box, under, cost, kind: s.kind };
        if (!cost) break;
      }
      return best;
    }
    const scatter = (w, h, n) => {
      const W = layer.clientWidth, H = layer.clientHeight;
      return Array.from({ length: n }, () => ({ x: (W - w) * rand(0.03, 0.97), y: TOP + Math.max(0, H - h - TOP) * rand(0, 0.78) }));
    };
    function show(k) {
      if (!active) return;
      const imp = clamp(k.score / 1.8, 0, 1);
      // Mostly minor words pass through: they fade away while the rest are still arriving.
      const o = { ...k, transient: !k.keep && Math.random() < 0.45 - imp * 0.3 };
      let step = k.step ?? clamp(Math.round(imp * 2 + rand(-1.5, 3.6)), 0, SIZE_STEPS.length - 1);
      const jitter = rand(0.88, 1.12), el = makeWord(k.word, k.action ? 'button' : 'div');
      if (k.action) {
        el.classList.add('act');
        el.type = 'button';
        el.addEventListener('click', k.action);
      } else el.setAttribute('aria-hidden', 'true');
      obstacles = findObstacles();
      el.style.visibility = 'hidden';
      field.appendChild(el);
      watchCovers();
      // Try one size smaller rather than crowd; if there's still no clear spot, the lighter of this word and those in the way gives way.
      // Kept words (phrases()) never push each other out: they shrink further to find a spot clear of controls and of each
      // other, and otherwise overlap.
      let spot;
      for (let shrunk = 0; ; shrunk++) {
        el.style.fontSize = clamp(span() * SIZE_STEPS[step] * jitter, 13, 200) + 'px';
        el.style.fontWeight = step >= 4 ? 750 : step <= 1 ? 450 : 620;
        // A long word group at a large size could be wider than the target: it shrinks to fit.
        const room = layer.clientWidth * 0.9;
        if (el.offsetWidth > room) el.style.fontSize = Math.max(13, parseFloat(el.style.fontSize) * room / el.offsetWidth) + 'px';
        spot = findSpot(el.offsetWidth, el.offsetHeight, scatter(el.offsetWidth, el.offsetHeight, o.keep ? 160 : 60));
        if (step <= (k.minStep || 0) || (spot && !spot.cost)) break;
        if (!o.keep && (!spot || shrunk)) break;
        if (o.keep && spot && shrunk && !spot.under.some((u) => u.keep)) break;
        step--;
      }
      if (!spot || (!o.keep && spot.under.some((u) => weightOf(u) > weightOf(o)))) { el.remove(); return; }
      spot.under.filter((u) => !(o.keep && u.keep)).forEach((u) => drop(u));
      Object.assign(el.style, { left: spot.box.x + 'px', top: spot.box.y + 'px', visibility: '' });
      // Transparency varies, from faint to solid; weightier words lean solid.
      el.style.opacity = k.action ? '1' : clamp(rand(0.3, 0.8) + imp * 0.35, 0.3, 1).toFixed(2);
      reveal(el);
      if (!reducedMotion) el.animate([{ translate: '0 0' }, { translate: `${rand(-16, 16).toFixed(1)}px ${rand(-12, 12).toFixed(1)}px` }],
        { duration: rand(5000, 9000), direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
      hold(el.getAnimations({ subtree: true }));
      Object.assign(o, { el, box: spot.box });
      live.push(o);
      seen.add(k.lower);
      if (o.transient) setTimeout(() => drop(o), rand(2200, 4500));
      while (live.length > MAX_LIVE) drop(live.filter((x) => x !== o).reduce((a, b) => (weightOf(b) < weightOf(a) ? b : a)));
    }
    // The summary as small text, usually one line, set among the big words or tucked into a corner (not bottom-right, where the controls are).
    function showStatement(picks) {
      const el = document.createElement('div');
      el.className = 'stmt';
      el.setAttribute('aria-hidden', 'true');
      el.style.fontSize = clamp(span() * 0.015, 12, 17) + 'px';
      picks.forEach((p, i) => {
        if (i) { const sep = document.createElement('span'); sep.className = 'sep'; sep.textContent = '·'; el.appendChild(sep); }
        const s = document.createElement('span'); s.textContent = p; el.appendChild(s);
        if (pick) { s.className = 'pick'; s.addEventListener('click', () => pick(p, s)); }
      });
      Object.assign(el.style, { left: '0', top: '0', visibility: 'hidden' });
      field.appendChild(el);
      watchCovers();
      obstacles = findObstacles();
      const W = layer.clientWidth, H = layer.clientHeight;
      if (el.offsetWidth > W * 0.9) el.style.maxWidth = W * 0.6 + 'px'; // a long summary wraps into a narrower block
      else el.style.whiteSpace = 'nowrap';
      const w = el.offsetWidth, h = el.offsetHeight;
      const corners = [{ kind: 'tl', x: W * 0.05, y: TOP }, { kind: 'tr', x: W * 0.95 - w, y: TOP }, { kind: 'bl', x: W * 0.05, y: H * 0.91 - h }]
        .sort(() => Math.random() - 0.5);
      const amid = Array.from({ length: 40 }, () => ({ kind: 'amid', x: (W - w) * rand(0.2, 0.8), y: (H - h) * rand(0.2, 0.7) }));
      // The statement always shows: of the spots, the clearest wins (amid or a corner first, at random) and any words under it make way.
      const spot = findSpot(w, h, Math.random() < 0.4 ? [...amid, ...corners] : [...corners, ...amid]);
      spot.under.forEach((u) => drop(u));
      el.classList.add(spot.kind);
      Object.assign(el.style, { left: spot.box.x + 'px', top: spot.box.y + 'px', visibility: '' });
      reveal(el, 250, 90);
      hold(el.getAnimations({ subtree: true }));
      stmt = { el, box: spot.box };
    }
    function clear() {
      active = false; pinned = false; summaryList = null;
      timers.forEach(clearTimeout); timers = [];
      [...live.map((o) => o.el), ...(stmt ? [stmt.el] : [])].forEach((el, i) => fadeOut(el, i * 40));
      live = []; stmt = null;
      clearTimeout(pageTimer); pageTimer = setTimeout(() => showPage(true), 700);
    }

    return {
      /** A reply is starting: the last reply's words and statement make way, and the page content steps aside. */
      begin() {
        timers.forEach(clearTimeout); timers = [];
        live.forEach((o, i) => fadeOut(o.el, i * 30));
        if (stmt) fadeOut(stmt.el);
        live = []; stmt = null; pinned = false;
        seen = new Set(); summaryList = null; keyWords = new Set(); active = enabled;
        syncAway();
        if (active && !away) { clearTimeout(pageTimer); showPage(false); }
      },
      /** Show a sentence's keywords as they are spoken: on the engine's word boundaries, or on estimated timing when it sends none.
          The sentence may hold marked word groups ([[like this]]); positions are in the spoken text, without the marks.
          They're made whether or not they can be seen now, and whether or not the sentence is heard: speech that fails
          (blocked before the page has had a click, say) shows them at once, and speech that hasn't started within
          WORDS_WAIT (the voice paused, or an engine that never starts) shows them on estimated timing. */
      sentence(marked, u) {
        if (!active) return;
        const ks = keywordsOf(marked, seen), text = unmark(marked);
        if (!ks.length) return;
        const shown = new Set();
        const showOnce = (k) => { if (!shown.has(k)) { shown.add(k); show(k); } };
        const schedule = () => {
          const ms = text.split(/\s+/).length * 360; // rough speaking time
          ks.forEach((k) => timers.push(setTimeout(() => showOnce(k), ms * k.index / Math.max(1, text.length))));
        };
        if (!u) return schedule();
        let started = false;
        const begin = (fn) => () => { if (!started) { started = true; fn(); } };
        u.addEventListener('start', begin(schedule));
        u.addEventListener('error', begin(() => ks.forEach(showOnce)));
        timers.push(setTimeout(begin(schedule), WORDS_WAIT));
        u.addEventListener('boundary', (ev) => ks.forEach((k) => { if (ev.charIndex >= k.index) showOnce(k); }));
      },
      summary(list) {
        summaryList = list;
        keyWords = new Set((list || []).join(' ').toLowerCase().replace(/’/g, "'").replace(/'s\b/g, '').split(/[^a-z0-9']+/).filter(Boolean));
      },
      /** Words of the widget's own, such as what to do while a key is needed: shown large, one after another, and kept
          until the next reply (or clear). action: { label, onClick }, a button shown large among them, second, while
          there's still room for it at a size that reads as one. */
      phrases(list, action) {
        this.begin();
        if (!active) return;
        pinned = true;
        const items = list.map((text, i) => ({ word: text, step: i ? 3 : 4, minStep: 1 }));
        if (action) items.splice(1, 0, { word: action.label, step: 1, minStep: 0, action: action.onClick }); // a button, sized as a smaller word
        items.forEach((k, i) => timers.push(setTimeout(() => show({ ...k, lower: k.word.toLowerCase(), index: 0, score: 2, keep: true }), 200 + i * 900)));
      },
      /** Blurred (true) behind a panel laid over them, such as the keys panel; its button can't be clicked meanwhile. */
      setBlur(on) {
        layer.style.transition = 'filter .4s ease';
        layer.style.filter = on ? 'blur(10px)' : '';
        field.inert = !!on;
      },
      /** The reply has been spoken (or cut short): the big words stay, and the summary joins them as a small statement. */
      finish() {
        if (!active || pinned) return;
        active = false;
        timers.forEach(clearTimeout); timers = [];
        const picks = summaryList || [];
        summaryList = null;
        if (picks.length) showStatement(picks);
        else if (!live.length) clear();
      },
      clear,
      /** Large Words off: the words and statement go, and the next replies show none. */
      /** fn: the boxes (client rects) that words behind fade under, such as the widget's captions. */
      setCovers(fn) { covers = fn; },
      /** fn(word): called on a click on one of the summary's words. */
      setPick(fn) { pick = fn; },
      setEnabled(on) {
        enabled = !!on;
        if (!enabled && (live.length || stmt || active)) clear();
      },
      /** Motion paused: every word holds where it is. Resumed: they carry on. */
      setPaused(p) {
        still = !!p;
        root.getAnimations().forEach((a) => {
          if (still && a.playState === 'running') a.pause();
          else if (!still && a.playState === 'paused') a.play();
        });
      },
    };
  }

  // ------------------------------------------------------------------ UI (shadow DOM so page CSS never collides)
  function UI(host, actions) {
    if (cfg.ui === 'none') return { setState() {}, user() {}, claude() {}, setStop() {}, extras() {}, important() {}, note() {}, fade() {}, showInput() {}, askPassphrase() {}, setVoices() {}, setVoiceMode() {}, setVoiceInfo() {}, setVoiceGroups() {}, setSpeakingVoice() {}, setTextOutput() {}, setListening() {}, setTabs() {}, setPaused() {}, setAgent() {}, setAccess() {}, addInput() {}, hideText() {}, closeAll() {}, meter() {}, listening() {}, openSettings() {}, otherTabs() {}, rename() {}, boxes: () => [], play: null };
    let play = ds.playButton ? document.querySelector(ds.playButton) : null;
    const el = document.createElement('div');
    el.className = 'voice-chat-ui';
    // At the side, the controls go in <body> so they show even where the target is covered or hidden.
    if (ds.uiPlace === 'side') host = document.body;
    Object.assign(el.style, { position: host === document.body ? 'fixed' : 'absolute', right: '16px', bottom: ds.uiPlace === 'side' ? '30vh' : `${Number(ds.uiBottom) || 16}px`, zIndex: '2147483000', maxWidth: 'min(440px, calc(100% - 32px))' });
    const root = el.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
        .wrap { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; max-width: 100%; }
        .cap { max-width: 100%; padding: 10px 14px; border-radius: 14px; font-size: 15px; line-height: 1.45; color: #f4f6fb;
               background: rgba(10, 12, 20, .42); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
               border: 1px solid rgba(255,255,255,.12); transition: opacity .6s ease; max-height: 30vh; overflow: auto; }
        .cap:empty { display: none; }
        /* The notice ("I'm listening."), with the mic's level to its right while what's said is turned into text: green bars
           from low to high pitch, the height of one line of the notice. When the scene plays music (window.sceneSound,
           from flythru.js), its level shows in red above them, each half as tall, and a button to their right stops or
           plays it, as M does. While listening or waiting for "Ok Claude" (not paused), "I'm listening." stays, coming back after any other notice.
           The row takes no room when both are hidden. */
        .note-row { display: flex; align-items: stretch; justify-content: flex-end; gap: 8px; max-width: 100%; }
        .note-row:has(> .notice:empty):has(> .meter[hidden]) { display: none; }
        .note-row > .notice { min-width: 0; }
        .meter { flex: none; display: flex; align-items: center; gap: 9px; min-height: calc(15px * 1.45 + 20px); padding: 6px 12px; }
        .meter[hidden], .meter [hidden] { display: none; }
        .meter .bars { display: flex; flex-direction: column; justify-content: center; gap: 3px; }
        .meter .bars > span { display: flex; align-items: center; gap: 3px; }
        .meter i { display: block; width: 4px; height: 21px; border-radius: 2px; background: #3ddc84; transform: scaleY(.12); transform-origin: center;
                   box-shadow: 0 0 6px rgba(61, 220, 132, .45); }
        .meter.two i { height: 10px; }
        .meter .scene i { background: #ff5a52; box-shadow: 0 0 6px rgba(255, 90, 82, .45); }
        .meter .hush, .notice .unlisten { flex: none; display: grid; place-items: center; width: 30px; height: 30px; margin: 0 -4px 0 0; padding: 0; border-radius: 50%;
                       border: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.08); color: #f4f6fb; cursor: pointer; }
        .meter .hush:hover, .meter .hush:focus-visible, .notice .unlisten:hover, .notice .unlisten:focus-visible { background: rgba(255,255,255,.18); }
        /* "I'm listening." with a round button after it that stops listening (voice off, the mic let go) */
        .notice.listening { display: flex; align-items: center; gap: 10px; padding-top: 6px; padding-bottom: 6px; padding-right: 8px; min-height: calc(15px * 1.45 + 20px); box-sizing: border-box; }
        .notice .unlisten svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
        .meter .hush[aria-pressed="true"] { color: #ff8a84; border-color: rgba(255, 90, 82, .55); }
        .meter .hush svg { width: 17px; height: 17px; fill: currentColor; stroke: currentColor; stroke-width: 0; stroke-linecap: round; }
        .meter .hush .off { display: none; stroke-width: 2.2; fill: none; }
        .meter .hush[aria-pressed="true"] .off { display: inline; }
        /* A notice with a close X in its upper right (note's close), such as "Microphone access was blocked" */
        .notice.closable { position: relative; padding-right: 38px; }
        .notice .note-x { position: absolute; top: 7px; right: 7px; display: flex; align-items: center; justify-content: center; width: 26px; height: 26px;
                          padding: 0; border: 0; border-radius: 50%; color: inherit; background: none; backdrop-filter: none; -webkit-backdrop-filter: none; opacity: .75; cursor: pointer; }
        .notice .note-x:hover { opacity: 1; background: rgba(255,255,255,.14); }
        .notice .note-x:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
        .notice .note-x svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
        .user { font-style: italic; opacity: .85; font-size: 14px; }
        /* The reply, with a small light bulb in its upper right that shows its extras in a box above it. */
        .claude { position: relative; }
        .claude:has(.claude-text:empty) { display: none; }
        .claude { padding-right: 30px; } /* room for the light bulb, and the close X below it */
        .claude .bulb { position: absolute; top: 6px; right: 6px; }
        /* The reply's close X, in a circle, below the light bulb (or in its place without one): the reply and your words go */
        .claude .reply-x { position: absolute; top: 30px; right: 5px; display: flex; align-items: center; justify-content: center; width: 22px; height: 22px;
                           padding: 0; border: 0; border-radius: 50%; background: none; color: inherit; opacity: .5; cursor: pointer; }
        .claude:has(.bulb[hidden]) .reply-x { top: 5px; }
        .claude .reply-x:hover { opacity: 1; background: rgba(255,255,255,.12); }
        .claude .reply-x:focus-visible { outline: 2px solid #fff; outline-offset: 1px; opacity: 1; }
        .claude .reply-x svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; }
        .bulb { width: 20px; height: 20px; padding: 0; justify-content: center; border: 0;
                border-radius: 50%; background: none; backdrop-filter: none; -webkit-backdrop-filter: none; opacity: .5; }
        .bulb:hover { opacity: 1; background: rgba(255,255,255,.12); }
        .bulb[aria-expanded="true"] { opacity: 1; color: #f6d36b; }
        .claude .bulb[hidden] { display: none; }
        .bulb svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
        /* Only the start of a reply is read aloud: a tall cursor line where the reading stopped, and in the reply's lower
           right a back arrow that moves the cursor before the sentence and a play triangle that reads on from it
           (setStop), kept in view as the reply scrolls. */
        .claude .stop { display: inline-block; width: 2px; height: 1.6em; margin: 0 3px; vertical-align: -0.4em; border-radius: 1px; background: #6fc8ff; }
        .claude .reading { position: sticky; bottom: 0; display: flex; width: fit-content; gap: 2px; margin: 2px -8px -6px auto; padding: 1px;
                           border-radius: 999px; background: rgba(10,12,20,.72); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
        /* The sentences the play triangle is reading, until the speech stops. */
        .claude mark.now { color: inherit; background: rgba(111,200,255,.24); border-radius: 3px; padding: 0 2px; margin: 0 -2px;
                           box-decoration-break: clone; -webkit-box-decoration-break: clone; }
        .claude .reading[hidden] { display: none; }
        .reading button { display: flex; width: 22px; height: 22px; padding: 0; justify-content: center; border: 0; border-radius: 50%;
                          background: none; backdrop-filter: none; -webkit-backdrop-filter: none; opacity: .75; }
        .reading button:hover { opacity: 1; background: rgba(255,255,255,.12); }
        .reading button[hidden] { display: none; }
        .reading svg { width: 10px; height: 10px; fill: currentColor; }
        .extras { margin: 0 0 21px; font-size: 13px; }
        .claude:has(.extras:not([hidden])) { max-height: 60vh; }
        .extras .think { white-space: pre-wrap; font-style: italic; opacity: .85; }
        /* Key-value pairs, such as a tool call's parameters, each with a note on what it means where one helps. */
        .extras dl { display: grid; grid-template-columns: max-content 1fr; gap: 3px 10px; margin: 0 0 9px; }
        .extras dl:last-child { margin-bottom: 0; }
        .extras dt { font-family: ui-monospace, Menlo, monospace; font-size: 12px; opacity: .65; padding-top: 1px; }
        .extras dt::after { content: ":"; }
        .extras dd { margin: 0; overflow-wrap: anywhere; }
        .extras dd small { display: block; font-size: 12px; opacity: .65; }
        .extras .pick { cursor: pointer; }
        .extras h4 { margin: 0 0 3px; font-size: 11px; font-weight: 500; letter-spacing: .08em; text-transform: uppercase; opacity: .6; }
        .extras p { margin: 0 0 9px; }
        .extras p:last-child { margin-bottom: 0; }
        .extras .sw { display: inline-block; width: 13px; height: 13px; margin: 0 4px 0 0; border-radius: 4px; vertical-align: -2px; border: 1px solid rgba(255,255,255,.3); }
        .extras .hex { margin-right: 10px; font-family: ui-monospace, Menlo, monospace; font-size: 12px; opacity: .8; }
        .important { font-size: 16px; font-weight: 600; }
        /* The box's title, with a ⋯ menu at its far right. The box doesn't scroll, so the menu can hang outside it; its text does. */
        .important { position: relative; z-index: 1; overflow: visible; max-height: none; }
        .important-text { display: block; max-height: 30vh; overflow: auto; }
        .important-text:empty { display: none; }
        .imp-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 3px; font-size: 11px; font-weight: 500; letter-spacing: .08em; text-transform: uppercase; }
        .imp-head span { opacity: .6; }
        /* The ⋯ and, after it, an X in a circle that closes all of the conversation (closeConversation) */
        .imp-head .dots { margin-left: auto; margin-right: 0; }
        .imp-x { display: flex; align-items: center; justify-content: center; flex: none; width: 22px; height: 22px; margin-right: -6px; padding: 0; border: 0;
                 border-radius: 50%; color: inherit; background: none; backdrop-filter: none; -webkit-backdrop-filter: none; opacity: .7; cursor: pointer; }
        .imp-x:hover { opacity: 1; background: rgba(255,255,255,.14); }
        .imp-x:focus-visible { outline: 2px solid #fff; outline-offset: 1px; opacity: 1; }
        .imp-x svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; }
        .important .dots { margin-right: -6px; width: 24px; height: 18px; padding: 0; justify-content: center; border-radius: 9px; border: 0; background: none;
                           backdrop-filter: none; -webkit-backdrop-filter: none; opacity: .7; }
        .important .dots:hover, .important .dots[aria-expanded="true"] { opacity: 1; background: rgba(255,255,255,.14); }
        .dots svg { width: 16px; height: 16px; fill: currentColor; }
        /* It opens upward, above the ⋯, since the controls sit at the bottom. */
        .menu { position: absolute; bottom: calc(100% + 4px); right: 6px; display: flex; flex-direction: column; width: max-content; min-width: 170px;
                max-width: min(340px, calc(100vw - 44px)); max-height: 45vh; overflow: auto; padding: 4px; border-radius: 12px;
                font-size: 14px; font-weight: 400; background: rgba(10,12,20,.88); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
                border: 1px solid rgba(255,255,255,.16); box-shadow: 0 6px 20px rgba(0,0,0,.35); }
        .menu[hidden] { display: none; }
        .menu button { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 7px 12px; border-radius: 8px; border: 0;
                       background: none; backdrop-filter: none; -webkit-backdrop-filter: none; line-height: 1.3; }
        .menu button:hover:not(:disabled) { background: rgba(255,255,255,.12); }
        .menu button:disabled { opacity: .45; cursor: default; }
        /* Show All, with an X on its right that closes the menu */
        .menu .top { display: flex; align-items: center; gap: 2px; margin-bottom: 3px; border-bottom: 1px solid rgba(255,255,255,.12); }
        .menu .top button.all { flex: 1; border-radius: 8px 8px 0 0; }
        .menu .top button.x { flex: none; width: 30px; height: 30px; padding: 0; align-items: center; justify-content: center; border-radius: 50%; }
        .menu .top button.x svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
        .menu small { font-size: 12px; opacity: .6; }
        /* A past conversation (or all of them), chosen from the menu. */
        .past { max-height: 45vh; font-size: 15px; }
        .past section + section { margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.12); }
        .past h4 { margin: 0 0 4px; font-size: 11px; font-weight: 500; letter-spacing: .08em; text-transform: uppercase; opacity: .6; }
        .past p { margin: 0 0 6px; }
        .past p.you { font-style: italic; opacity: .85; font-size: 14px; }
        .past .reply { position: relative; padding-right: 26px; }
        .past .reply .bulb { position: absolute; top: 0; right: 0; }
        .past .reply .extras { margin-bottom: 12px; }
        /* Text Output choices that are off. Hidden captions still update, and Claude keeps listening; notes (errors and status) still show. */
        /* Align Conversation: every box above the controls as wide as the widest, so their left sides line up too. */
        .align .cap { align-self: stretch; }
        .no-conversation .user, .no-conversation .claude, .no-important .important:not(.pinned) { display: none; }
        .cap[hidden] { display: none; }
        /* The settings panel opens above the captions, which stay in view below it. */
        .panel { order: -1; }
        .row { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; align-items: center; }
        .panel { display: none; flex-direction: column; gap: 10px; width: min(450px, 100%); padding: 12px 14px; border-radius: 14px; color: #f4f6fb;
                 font-size: 13px; background: rgba(10,12,20,.55); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
                 border: 1px solid rgba(255,255,255,.14); }
        .panel.on { display: flex; }
        .panel { position: relative; }
        .panel .shut { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; padding: 0; justify-content: center; border: 0;
                       border-radius: 50%; background: none; backdrop-filter: none; -webkit-backdrop-filter: none; opacity: .6; }
        .panel .shut:hover { opacity: 1; background: rgba(255,255,255,.12); }
        .panel .shut svg { width: 10px; height: 10px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; }
        /* fitPanel() caps its height so its top stays PANEL_TOP below the window's top, clear of the page's search filters; the rest scrolls. */
        .panel { overflow-y: auto; overscroll-behavior: contain; }
        .panel > * { flex-shrink: 0; }
        .panel label { display: flex; flex-direction: column; gap: 5px; }
        .panel [hidden] { display: none; }
        .hint { font-size: 12px; line-height: 1.4; opacity: .75; }
        /* Voices: toggles grouped by source (setVoiceGroups), the same pool as the buttons below a Talk Circle. */
        .voices { display: flex; flex-direction: column; gap: 9px; }
        .voices .head { font-weight: 600; }
        .vgroups { display: flex; flex-direction: column; gap: 9px; }
        .vg { display: flex; flex-direction: column; gap: 5px; }
        .vg-head { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 6px; }
        .vg-head small { font-size: 11.5px; opacity: .7; }
        .vg > small { font-size: 11.5px; line-height: 1.35; opacity: .75; }
        .vbtns { display: flex; flex-wrap: wrap; gap: 5px; }
        .panel .vbtn { padding: 3px 10px; font-size: 12px; line-height: 1.4; backdrop-filter: none; -webkit-backdrop-filter: none; border-color: rgba(255,255,255,.28); background: none; }
        .panel .vbtn:hover { background: rgba(255,255,255,.12); }
        .panel .vbtn[aria-pressed="true"] { background: #f4f6fb; color: #121622; border-color: #f4f6fb; }
        /* The voice speaking now (setSpeakingVoice): a border around its button. */
        .panel .vbtn.speaking { outline: 2px solid #6fc8ff; outline-offset: 2px; }
        /* A setting changed on its own after starting: Speech to Text handed over to the bridge, or a voice set aside. Amber until
           chosen again; the ⚙ button shows a dot until the panel is opened. */
        .panel .vbtn.failed { text-decoration: line-through; border-color: #f0b43c; color: #f6cf7a; background: rgba(240,180,60,.14); }
        .panel .vbtn.failed[aria-pressed="true"] { background: rgba(240,180,60,.3); color: #f6cf7a; border-color: #f0b43c; }
        .panel label.auto-changed { margin: 0 -8px; padding: 6px 8px 7px; border-radius: 10px; background: rgba(240,180,60,.14); box-shadow: inset 3px 0 0 #f0b43c; }
        .panel label.auto-changed select { border-color: #f0b43c; }
        .listen label > small.auto-note:not([hidden]) { display: block; margin-top: 1px; color: #f6cf7a; opacity: 1; }
        .gear { position: relative; }
        .gear.auto-changed::after { content: ''; position: absolute; top: 3px; right: 3px; width: 8px; height: 8px; border-radius: 50%; background: #f0b43c; box-shadow: 0 0 0 2px rgba(10,12,20,.55); }
        .text-out, .agent, .listen, .tabs { display: flex; flex-direction: column; gap: 8px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.14); }
        .text-out .head, .agent .head, .listen .head, .tabs .head { display: flex; justify-content: space-between; align-items: center; font-weight: 600; }
        /* "Details" shows each choice's description under its one-line label. .btn-sm as in localsite's base.css, which can't reach in here. */
        .panel .btn-sm { display: inline-flex; padding: .2rem .55rem; font-size: .75rem; font-weight: 400; line-height: 1.2; border-radius: 2rem;
                         border: 1px solid rgba(255,255,255,.3); background: none; backdrop-filter: none; -webkit-backdrop-filter: none; }
        .panel .btn-sm:hover { background: rgba(255,255,255,.1); }
        .panel .btn-sm[aria-expanded="true"] { color: #8a93a8; }
        .panel a.btn-sm { color: #f4f6fb; text-decoration: none; }
        /* Agent: what answers, what it's doing now (from the bridge or Worker) and what the last reply used. */
        .agent { gap: 4px; }
        .agent .head { margin-bottom: 2px; }
        .agent .hint:empty { display: none; }
        /* "Details" at the end of the usage line shows how the agent reaches files (or which key it uses) on that line. */
        .panel button.link { display: inline; padding: 0; border: 0; border-radius: 0; background: none; backdrop-filter: none; -webkit-backdrop-filter: none;
                             font-size: inherit; color: #9cc2e8; text-decoration: underline; text-underline-offset: 2px; }
        .panel button.link[aria-expanded="true"] { color: #8a93a8; }
        .panel button.link[hidden] { display: none; }
        .agent-status { opacity: .9; }
        /* How this browser reaches the agent (the Team Passkey or the visitor's own key), and Signoff Agent to remove it. */
        .access { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px; }
        .panel .signoff[hidden] { display: none; }
        .panel label.check { flex-direction: row; align-items: flex-start; gap: 8px; cursor: pointer; }
        .check input { flex: none; width: 16px; height: 16px; margin: 1px 0 0; accent-color: #9cc2e8; cursor: pointer; }
        .check small { display: none; margin-top: 2px; font-size: 12px; line-height: 1.35; opacity: .7; }
        .text-out.open .check small, .listen.open .check small, .tabs.open .check small { display: block; }
        .tabs .check small.notify-note:not([hidden]) { display: block; opacity: .85; } /* why Notify Me is off */
        .tabs .check small.notify-note[hidden] { display: none; }
        .tabs > small.sub { margin-top: -6px; font-size: 12px; line-height: 1.35; opacity: .7; } /* under Finding This Tab, shown without Details */
        /* In place of Hear Me While Claude Speaks while speech goes through the bridge: why it's not there, and with Details, more */
        .listen .bridge-note { margin: 0; font-size: 13px; line-height: 1.4; opacity: .85; }
        .listen .bridge-note[hidden], .listen .bridge-opt[hidden] { display: none; }
        .listen .check small.warn:not([hidden]) { display: block; margin-top: 3px; color: #f6cf7a; opacity: 1; } /* shown without Details, once it's chosen */
        .listen .check small.warn[hidden] { display: none; }
        /* Through the bridge, I'm Using Headphones and Filter Claude's Voice sit under Hear Me While Claude Speaks, shown once it's checked */
        .listen .bridge-opt { margin-left: 24px; }
        .listen .check small.choose:not([hidden]) { display: block; margin-top: 3px; color: #9cc2e8; opacity: 1; }
        .listen .check small.choose[hidden] { display: none; }
        .listen .bridge-note small { display: none; margin-top: 1em; font-size: 12px; line-height: 1.35; opacity: .8; }
        .listen.open .bridge-note small:not(:empty) { display: block; }
        .listen label:not(.check) > small { display: none; margin-top: -1px; font-size: 12px; line-height: 1.35; opacity: .7; }
        .listen.open label:not(.check) > small { display: block; }
        .check:has(input:disabled) { opacity: .45; cursor: default; }
        /* Same height as the row's buttons; the custom arrow sits in the extra right padding. */
        select { appearance: none; -webkit-appearance: none; width: 100%; height: 38px; margin: 0; padding: 0 32px 0 14px; border-radius: 999px;
                 color: #f4f6fb; font-size: 14px; line-height: normal; cursor: pointer; outline: none; text-overflow: ellipsis;
                 background: rgba(10,12,20,.5) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23f4f6fb' stroke-width='1.5'/%3E%3C/svg%3E") no-repeat right 14px center;
                 backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,.16); }
        /* The Voice, End of Your Turn and Mic Back choices: small, as wide as their text, at the far right of their label's line. A label's description
           (Details) wraps to the line below. No display here, so .panel [hidden] still hides the Mic Back line. */
        .panel label.inline { flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: space-between; column-gap: 10px; }
        .panel label.inline > small { flex-basis: 100%; }
        select.vmode, select.voice, .listen select { width: auto; max-width: 100%; height: auto; margin-left: auto; padding: 2px 24px 2px 10px; font-size: 12px; line-height: 1.5;
                                       background-position: right 9px center; }
        /* In a narrow panel, More Browser Voices and Speech to Text sit on their own line, at the left. */
        .voices { container: cv-voices / inline-size; }
        .listen { container: cv-listen / inline-size; }
        @container cv-voices (max-width: 250px) { select.voice { margin-left: 0; } }
        .panel label.inline.stt { justify-content: flex-start; } /* Speech to Text: its choice right after its name, on the left */
        .listen .stt select { margin-left: 0; }
        select:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
        option, optgroup { color: #111; background: #fff; }
        button { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px; border-radius: 999px;
                 color: #f4f6fb; font-size: 14px; background: rgba(10,12,20,.5); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
                 border: 1px solid rgba(255,255,255,.16); }
        button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
        .dot { width: 10px; height: 10px; border-radius: 50%; background: #8a93a8; flex: none; }
        [data-s="wake"] .dot { background: #8fb4ff; animation: breathe 3s ease-in-out infinite; }
        [data-s="listening"] .dot { background: #5ee0a0; animation: breathe 1.4s ease-in-out infinite; }
        [data-s="thinking"] .dot { background: #f6c66b; animation: spin 0.9s linear infinite; border-radius: 3px; }
        [data-s="speaking"] .dot { background: #ff9fb4; animation: breathe .6s ease-in-out infinite; }
        [data-s="error"] .dot { background: #ff6b6b; }
        @keyframes breathe { 50% { transform: scale(1.45); opacity: .6; } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .dot { animation: none !important; } }
        /* One height for the row; icon buttons are circles of that size. */
        .row button { height: 38px; padding: 0 14px; }
        .row .kb { width: 38px; padding: 0; justify-content: center; }
        .kb svg { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
        form { display: none; width: min(440px, 100%); }
        form.on { display: flex; gap: 6px; }
        input[type="text"], input[type="password"] { flex: 1; min-width: 0; padding: 9px 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,.2);
                background: rgba(10,12,20,.55); color: #fff; font-size: 14px; outline: none; }
        .minimal .cap { display: none; }
        /* The page's play button (data-play-button), or this widget's own when the page has none, at the row's right end, in a pill that grows upward over the
           captions on hover, showing the Audio and Motion toggles above it. A paused toggle turns grey. */
        .ctl { position: relative; z-index: 2; width: 38px; height: 38px; flex: none; } /* Above the Conversation box (.important, z-index 1) it grows over */
        .ctl-pill { position: absolute; right: 0; bottom: 0; width: 38px; display: flex; flex-direction: column; align-items: flex-end; border-radius: 19px; overflow: hidden; transition: width .2s ease;
                    background: rgba(10,12,20,.5); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,.16); }
        .more { display: flex; flex-direction: column; align-items: flex-end; max-height: 0; overflow: hidden; transition: max-height .2s ease; width: 100%; }
        .ctl:hover .more, .ctl:focus-within .more { max-height: 76px; }
        .ctl:hover .ctl-pill, .ctl:focus-within .ctl-pill { width: 112px; }
        .row .ctl-pill .kb { box-sizing: border-box; width: 100%; height: 36px; flex: none; border: 0; border-radius: 18px; background: none; backdrop-filter: none; -webkit-backdrop-filter: none; display: flex; align-items: center; justify-content: space-between; padding: 0 10px 0 12px; gap: 8px; white-space: nowrap; }
        .row .ctl-pill .ctl-label { font-size: 12px; font-weight: 500; letter-spacing: .02em; opacity: .9; white-space: nowrap; color: #f4f6fb; }
        /* The play button's row: a Play label, shrunk to nothing while the pill is closed, then the button. Hovering the row highlights it like the rows above. */
        .play-row { display: flex; align-items: center; width: 100%; height: 36px; border-radius: 18px; }
        .play-label { flex: 1 1 0; min-width: 0; overflow: hidden; cursor: pointer; }
        .play-label .ctl-label { display: block; margin-left: 12px; }
        .row .ctl-pill .play-row .kb { width: 36px; padding: 0; justify-content: center; }
        .ctl-pill .more .kb:hover, .play-row:hover { background: rgba(255,255,255,.12); }
        /* In light mode (the page's body without .dark, see syncLight), hovers darken the row's buttons instead of lightening them. */
        .light .row > button:hover { background: rgba(10,12,20,.8); }
        .light .ctl-pill .more .kb:hover, .light .play-row:hover { background: rgba(0,0,0,.4); }
        .ctl-pill .kb:focus-visible { outline-offset: -2px; }
        .ctl-pill .kb[aria-pressed="true"] { color: #7d8597; }
        .ctl-pill .playPauseButton[aria-pressed="true"] { color: #f4f6fb; }
        /* The talk circle's icon (engine/js/talk-circle.js dock), when it's sent to the lower right, goes in slot "talk" before the gear, styled by talk-circle.css. */
        ::slotted([slot="talk"]) { flex: none; }
        ::slotted([slot="play"]) { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 50%;
                                   color: #f4f6fb; cursor: pointer; outline: none; }
        ::slotted([slot="play"]:focus-visible) { outline: 2px solid #fff; outline-offset: -2px; }
      </style>
      <div class="wrap ${cfg.ui === 'minimal' ? 'minimal' : ''}" data-s="off">
        <div class="cap important" hidden>
          <div class="imp-head"><span>Conversation</span><button type="button" class="dots" aria-haspopup="menu" aria-expanded="false" title="Conversation options" aria-label="Conversation options"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button><button type="button" class="imp-x" title="Close the conversation" aria-label="Close the conversation"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8"/></svg></button></div>
          <span class="important-text" aria-live="polite"></span>
          <div class="menu" role="menu" hidden></div>
        </div>
        <div class="cap past" hidden></div>
        <div class="cap user" aria-live="polite"></div>
        <div class="cap claude"><button type="button" class="bulb" aria-expanded="false" title="Show the reply's extras" aria-label="Show the reply's extras" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.6.5.8 1.2.8 1.9V16h6v-.5c0-.7.2-1.4.8-1.9A6 6 0 0 0 12 3z"/></svg></button><button type="button" class="reply-x" title="Close the reply" aria-label="Close the reply"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8"/></svg></button><div class="extras" hidden></div><span class="claude-text" aria-live="polite"></span><div class="reading" hidden><button type="button" class="read-back" title="Back a sentence" aria-label="Back a sentence" hidden><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M8 1L1 5l7 4z"/></svg></button><button type="button" class="read-on" title="Hear the rest" aria-label="Hear the rest" hidden><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg></button></div></div>
        <div class="note-row"><div class="cap notice" role="status"></div><div class="cap meter" hidden><div class="bars" aria-hidden="true"><span class="scene" hidden><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="mic"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></div><button type="button" class="hush" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5a2.7 2.7 0 1 1-1.6-2.5V5.2l11-2.2v12.4a2.7 2.7 0 1 1-1.6-2.5V7.3L9 8.9z"/><path class="off" d="M3.5 3.5l17 17"/></svg></button></div></div>
        <div class="panel" id="cv-settings" role="group" aria-label="Voice settings">
          <button type="button" class="shut" title="Close settings" aria-label="Close settings"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg></button>
          <div class="voices" role="group" aria-labelledby="cv-voices">
            <div class="head"><span id="cv-voices">Voices</span></div>
            <div class="vgroups"></div>
            <label class="inline turns">Take Turns
              <select class="vmode">
                <option value="response">Each reply, by mood</option>
                <option value="random">Each conversation</option>
              </select>
            </label>
            <label class="pick">More Browser Voices<select class="voice"></select></label>
            <div class="hint"></div>
          </div>
          <div class="text-out" role="group" aria-labelledby="cv-text-out">
            <div class="head"><span id="cv-text-out">Text Output</span><button class="details btn-sm" type="button" aria-expanded="false">Details</button></div>
            <label class="check"><input type="checkbox" name="conversation"><span>Conversation Text<small>Captions of what you and Claude say. Claude still listens while they're hidden.</small></span></label>
            <label class="check"><input type="checkbox" name="important"><span>Important Text<small>The key fact of each reply, in fewer words than the conversation.</small></span></label>
            <label class="check"><input type="checkbox" name="align"><span>Align Conversation<small>All panels are the same width.</small></span></label>
            <label class="check"><input type="checkbox" name="words"><span>Large Words<small>Keywords float over the page, large and small, as Claude speaks.</small></span></label>
            <label class="check"><input type="checkbox" name="sets"><span>Precise Word Sets<small>Claude marks words that belong together, such as "interest rates", so they show as one.</small></span></label>
          </div>
          <div class="listen" role="group" aria-labelledby="cv-listen">
            <div class="head"><span id="cv-listen">Listening</span><button class="details btn-sm" type="button" aria-expanded="false">Details</button></div>
            <label class="inline stt">Speech to Text<select name="stt"><option value="auto">Automatic</option><option value="bridge">Bridge</option><option value="browser">Browser</option></select><small>Automatic uses the browser's own speech input, and the bridge where that's missing or isn't hearing you. The bridge records what you say and turns it into text on this computer (whisper.cpp) or with a cloud service. Browser uses the browser's own, with the bridge off; in a browser without one (Brave), it's Voice input off, and you type to Claude.</small><small class="auto-note" hidden></small></label>
            <p class="bridge-note" hidden><span></span><small></small></p>
            <label class="check overlap"><input type="checkbox" name="overlap"><span>Hear Me While Claude Speaks<small>The mic stays on while Claude talks. Claude's own words are left out of what it hears, so what you say at the same time is kept, and Claude listens until you stop.</small><small class="choose" hidden>Select one or both</small></span></label>
            <label class="check bridge-opt headphones" hidden><input type="checkbox" name="headphones"><span>I'm Using Headphones<small>The mic doesn't hear Claude through headphones, so the bridge can go on listening while Claude speaks.</small><small class="warn" hidden>Only with headphones on. Through speakers the mic records Claude's voice too, and Claude takes its own words as yours.</small></span></label>
            <label class="check bridge-opt echo-filter" hidden><input type="checkbox" name="echoFilter"><span>Filter Claude's Voice<small>The bridge goes on listening while Claude speaks, and Claude's own words are taken out of what whisper.cpp hears, as they are from the browser's speech input. Only with whisper.cpp on this computer.</small><small class="warn" hidden><span class="moot" hidden>Not needed with headphones. </span>Expect some words to be misheard. Your computer's echo cancellation has to quiet Claude's voice first: whisper.cpp then runs while Claude talks, your words said over Claude's can come out garbled, and some of Claude's can still get through.</small></span></label>
            <label class="inline">End of Your Turn<select name="endPause"><option value="500">0.5 seconds</option><option value="800">0.8 seconds</option><option value="1000">1 second</option><option value="1500">1.5 seconds</option><option value="2500">2.5 seconds</option></select><small>How long a pause in your speaking sends what you said.</small></label>
            <label class="inline mic-back">Mic Back After Claude<select name="micBack"><option value="250">0.25 seconds</option><option value="700">0.7 seconds</option><option value="1200">1.2 seconds</option></select><small>When Hear Me While Claude Speaks is off or not active, the mic is off while Claude talks and comes back this long after, once the echo has faded. Longer if Claude hears the end of its own words.</small></label>
          </div>
          <div class="tabs" role="group" aria-labelledby="cv-tabs">
            <div class="head"><span id="cv-tabs">Finding This Tab</span><button class="details btn-sm" type="button" aria-expanded="false">Details</button></div>
            <small class="sub">When answering while this tab is out of sight...</small>
            <label class="check raise"><input type="checkbox" name="raise"><span>Bring This Tab Forward<small>When Claude starts to answer while this tab is out of sight, the local bridge switches to it and brings its window to the front (on a Mac, with the bridge running). The first time, macOS asks whether the bridge's app may control the browser.</small></span></label>
            <label class="check notify"><input type="checkbox" name="notify"><span>Notify Me<small>When Claude starts to answer while this tab is out of sight, a notification shows. Clicking it brings this tab to the front. The browser asks once whether to allow notifications.</small><small class="notify-note" hidden></small></span></label>
            <small class="hint one-tab">Turning voice input on here will turn off voice input in your other tabs using this website.</small>
          </div>
          <div class="agent" role="group" aria-labelledby="cv-agent">
            <div class="head"><span id="cv-agent">Agent</span><a class="btn-sm keys" href="#edit=keys" title="Set My Keys">Keys</a></div>
            <div class="agent-name"></div>
            <div class="access"><span class="access-text hint"></span><button class="btn-sm signoff" type="button" hidden>Signoff Agent</button></div>
            <div class="agent-status hint" aria-live="polite"></div>
            <div class="hint"><span class="agent-usage"></span> <button class="link agent-more" type="button" aria-expanded="false">Details</button><span class="agent-via" hidden></span></div>
          </div>
        </div>
        <form><input type="text" placeholder="Type to Claude…" aria-label="Message Claude"><button type="submit">Send</button></form>
        <form class="pass"><input type="password" placeholder="Site passphrase" aria-label="Site passphrase" autocomplete="current-password"><button type="submit">Unlock</button></form>
        <slot name="above"></slot>
        <div class="row">
          <slot name="talk"></slot>
          <button class="kb gear" type="button" title="Voice settings" aria-label="Voice settings" aria-expanded="false" aria-controls="cv-settings">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          </button>
          <button class="kb type" type="button" title="Type to Claude" aria-label="Type to Claude">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01M10 12.5h.01M14 12.5h.01M18 12.5h.01M7 16h10"/></svg>
          </button>
          <button class="pill" type="button"><span class="dot"></span><span class="label">Enable voice input</span></button>
          <div class="ctl"><div class="ctl-pill">
            <div class="more">
              <button class="kb audio" type="button" title="Pause voice" aria-label="Pause voice" aria-pressed="false">
                <span class="ctl-label">Audio</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>
              </button>
              <button class="kb motion" type="button" title="Pause motion" aria-label="Pause motion" aria-pressed="false">
                <span class="ctl-label">Motion</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="15.5" cy="12" r="5.5"/><path d="M2 8.5h5M3.5 12H7M2 15.5h5"/></svg>
              </button>
            </div>
            <div class="play-row">
              <span class="play-label" aria-hidden="true"><span class="ctl-label">Play</span></span>
              <slot name="play"><button class="kb playPauseButton" type="button" title="Nothing playing" aria-label="Nothing playing" aria-pressed="false">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>
              </button></slot>
            </div>
          </div></div>
        </div>
      </div>`;
    host.appendChild(el);
    // The page's play button stays in the page's DOM, so its own scripts still find and run it. Until it's slotted
    // (some pages add it only once their map loads, others never do), the widget's own .playPauseButton fills the slot,
    // so the Audio and Motion buttons above it can always be reached.
    const adopt = (b) => { play = b; b.slot = 'play'; el.appendChild(b); actions.playAdopted(); };
    if (play) { play.slot = 'play'; el.appendChild(play); }
    else if (ds.playButton) {
      const watch = new MutationObserver(() => { const b = document.querySelector(ds.playButton); if (b && !el.contains(b)) { watch.disconnect(); adopt(b); } });
      watch.observe(document.documentElement, { childList: true, subtree: true });
    }
    const $ = (s) => root.querySelector(s);
    const wrap = $('.wrap'), label = $('.label'), userCap = $('.user'), claudeCap = $('.claude'), claudeText = $('.claude-text'), readRow = $('.claude .reading'), moreBtn = $('.claude .read-on'), backBtn = $('.claude .read-back'), importantCap = $('.important'), noticeCap = $('.notice'), meterCap = $('.meter'), pastCap = $('.past'), form = $('form'), input = $('form input');
    // Light mode: the page's body without .dark (localsite), which the row's hovers follow (.light in the styles)
    const syncLight = () => wrap.classList.toggle('light', !document.body.classList.contains('dark'));
    syncLight();
    new MutationObserver(syncLight).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    $('.pill').addEventListener('click', actions.pill);
    moreBtn.addEventListener('click', (e) => { e.stopPropagation(); actions.playRest(); });
    backBtn.addEventListener('click', (e) => { e.stopPropagation(); actions.readBack(); });
    const typeBtn = $('.type');
    typeBtn.addEventListener('click', () => { form.classList.toggle('on'); if (form.classList.contains('on')) input.focus(); fitPanel(); });
    const panel = $('.panel'), gear = $('.gear'), modeSel = $('.vmode'), pick = $('.pick'), voiceSel = $('.voice'), hint = $('.voices .hint'), turns = $('.turns'), vgroups = $('.vgroups');
    let speakingVoice = ''; // The voice speaking now (setSpeakingVoice), outlined in Voices
    // While the panel shows, the column keeps the width it had, so the panel's own width doesn't widen the typing box and Send under it.
    const showPanel = (on) => {
      if (on !== panel.classList.contains('on')) wrap.style.width = on ? `${wrap.getBoundingClientRect().width}px` : '';
      panel.classList.toggle('on', on); wrap.classList.toggle('settings-open', on); gear.setAttribute('aria-expanded', String(on));
      if (on) { actions.panelOpened(); fitPanel(); markAutoChanges(); } else panel.style.paddingBottom = ''; // room kept by keepInPlace
    };
    // The ⚙ button's dot: an automatic change (.auto-changed, a .failed voice) the panel hasn't been opened to see yet.
    let autoSeen = '';
    const markAutoChanges = () => {
      const now = [...panel.querySelectorAll('label.auto-changed .auto-note, .vbtn.failed')].map((el) => el.title || el.textContent).join('|');
      if (panel.classList.contains('on') || !now) autoSeen = now;
      gear.classList.toggle('auto-changed', !!now && now !== autoSeen);
    };
    // The panel's top (its Voice and Chosen voice lines) stays at least PANEL_TOP from the window's top, so it isn't behind
    // the page's search filters. When it's taller than the room, its height is capped there and its contents scroll.
    // Again whenever what's in or below it changes, and when the window is resized.
    // Below the page's fixed header bar (#main-header in localsite) when one shows at the top over the panel, and below
    // the search filters' row along the header's bottom (localsite's #mapFilters) while it shows there.
    const PANEL_TOP = 48, PANEL_GAP = 8, BAR_ROW = 16;
    let barWatched = false;
    function panelTopLimit() {
      const p = panel.getBoundingClientRect();
      const over = (r) => r.width > 0 && r.height > 0 && r.left < p.right && r.right > p.left;
      let edge = 0;
      document.querySelectorAll('#main-header, body > header').forEach((el) => {
        const pos = getComputedStyle(el).position;
        if (pos !== 'fixed' && pos !== 'sticky') return;
        const r = el.getBoundingClientRect();
        if (r.top <= 1 && over(r)) edge = Math.max(edge, r.bottom);
      });
      const bar = document.getElementById('mapFilters');
      if (bar && !barWatched) {
        barWatched = true;
        new MutationObserver(() => requestAnimationFrame(fitPanel)).observe(bar, { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); // Fixed at the top, shown or hidden
      }
      if (bar) {
        const top = edge;
        bar.querySelectorAll('*').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.top <= top + BAR_ROW && r.bottom > top && over(r)) edge = Math.max(edge, r.bottom);
        });
      }
      return Math.max(PANEL_TOP, edge ? edge + PANEL_GAP : 0);
    }
    function fitPanel() {
      if (!panel.classList.contains('on')) return;
      const scrolled = panel.scrollTop; // Uncapped for a moment, the panel loses its scroll: a checkbox clicked lower down kept jumping it to the top
      panel.style.maxHeight = '';
      const top = panel.getBoundingClientRect().top, limit = panelTopLimit();
      if (top < limit) panel.style.maxHeight = `${Math.max(120, panel.offsetHeight - (limit - top))}px`;
      if (scrolled) panel.scrollTop = scrolled;
    }
    window.addEventListener('resize', fitPanel);
    window.addEventListener('scroll', () => requestAnimationFrame(fitPanel), { passive: true }); // The search filters scrolling away, or fixed at the top (localsite, on scroll too)
    if (window.ResizeObserver) { const capsResize = new ResizeObserver(() => fitPanel()); root.querySelectorAll('.cap').forEach((c) => capsResize.observe(c)); } // Captions growing below it
    panel.addEventListener('click', () => requestAnimationFrame(fitPanel)); // Details, which show the choices' descriptions
    panel.addEventListener('change', () => requestAnimationFrame(fitPanel)); // Chosen voice, shown or hidden by the Voice choice
    // Keys: edit=keys in this page's hash, which opens the keys panel here.
    $('.agent .keys').addEventListener('click', (e) => { e.preventDefault(); showPanel(false); actions.keys(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); showPanel(false); const v = input.value.trim(); if (v) { input.value = ''; actions.typed(v); } });
    const passForm = $('.pass'), passInput = $('.pass input');
    passForm.addEventListener('submit', (e) => { e.preventDefault(); const v = passInput.value.trim(); if (v) { passInput.value = ''; passForm.classList.remove('on'); actions.passphrase(v); } });
    // A click anywhere off the panel closes it, Send included, except on its ⚙ button, which toggles it, and the keyboard button,
    // which opens and closes the typing box under it and leaves the panel as it is.
    // Captured on window, so the page's own handlers can't stop it. On click rather than pointerdown, so the click lands where it was aimed.
    window.addEventListener('click', (e) => {
      if (!panel.classList.contains('on')) return;
      const path = e.composedPath();
      if (!path.includes(panel) && !path.includes(gear) && !path.includes(typeBtn)) showPanel(false);
    }, true);
    $('.panel .shut').addEventListener('click', () => { showPanel(false); gear.focus(); });
    gear.addEventListener('click', () => { showPanel(!panel.classList.contains('on')); if (panel.classList.contains('on')) (panel.querySelector('.vbtn') || modeSel).focus(); });
    root.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !panel.classList.contains('on')) return;
      e.stopPropagation(); showPanel(false); gear.focus(); // don't also interrupt Claude
    });
    modeSel.addEventListener('change', () => actions.voiceMode(modeSel.value));
    voiceSel.addEventListener('change', () => { const v = voiceSel.value; voiceSel.value = ''; if (v) actions.voice(v); });
    const textOutBox = $('.text-out'), detailsBtn = $('.text-out .details');
    detailsBtn.addEventListener('click', () => detailsBtn.setAttribute('aria-expanded', String(textOutBox.classList.toggle('open'))));
    const checks = [...root.querySelectorAll('.text-out input')];
    checks.forEach((c) => c.addEventListener('change', () => actions.textOutput(c.name, c.checked)));
    const listenBox = $('.listen'), listenDetails = $('.listen .details');
    listenDetails.addEventListener('click', () => listenDetails.setAttribute('aria-expanded', String(listenBox.classList.toggle('open'))));
    const listenInputs = [...root.querySelectorAll('.listen input, .listen select')];
    // A choice that shows or hides lines (the bridge's note above Hear Me While Claude Speaks, its options below) keeps
    // the clicked one where it was on screen. Lines gone from the bottom would pull the panel back up, so the space they
    // took stays (padding) while the panel is open.
    const keepInPlace = (c, change) => {
      const at = () => c.getBoundingClientRect().top, was = at(); change();
      const by = at() - was; if (!by || !panel.classList.contains('on')) return;
      const short = panel.scrollTop + by - (panel.scrollHeight - panel.clientHeight);
      if (short > 0) panel.style.paddingBottom = `${parseFloat(getComputedStyle(panel).paddingBottom) + short}px`;
      panel.scrollTop += by;
    };
    listenInputs.forEach((c) => c.addEventListener('change', () => {
      keepInPlace(c, () => actions.listening(c.name, c.type === 'checkbox' ? c.checked : c.name === 'stt' ? c.value : Number(c.value)));
      if (c.name === 'stt' && c.value !== 'browser') showPanel(false); // Automatic or the bridge: listening goes on, and the settings close
    }));
    const tabsBox = $('.tabs'), tabsDetails = $('.tabs .details');
    tabsDetails.addEventListener('click', () => tabsDetails.setAttribute('aria-expanded', String(tabsBox.classList.toggle('open'))));
    const tabInputs = [...root.querySelectorAll('.tabs input')];
    tabInputs.forEach((c) => c.addEventListener('change', () => actions.tabs(c.name, c.checked)));
    const audioBtn = $('.audio'), motionBtn = $('.motion'), ownPlay = $('.playPauseButton');
    audioBtn.addEventListener('click', actions.audio);
    motionBtn.addEventListener('click', actions.motion);
    ownPlay.addEventListener('click', actions.hold);
    // The Play label presses the slotted play button: the page's (data-play-button), or this widget's own
    $('.play-label').addEventListener('click', () => ($('slot[name="play"]').assignedElements()[0] || ownPlay).click());
    const agentName = $('.agent-name'), agentVia = $('.agent-via'), agentStatus = $('.agent-status'), agentUsage = $('.agent-usage'), agentMore = $('.agent-more');
    agentMore.addEventListener('click', () => { agentVia.hidden = !agentVia.hidden; agentMore.setAttribute('aria-expanded', String(!agentVia.hidden)); });
    const accessText = $('.access-text'), signoffBtn = $('.signoff');
    signoffBtn.addEventListener('click', actions.signoff);
    // data-open on the controls while anything shows above their row, for the page's own CSS (see the header)
    const ctl = $('.ctl');
    let ctlOpen = false;
    const showing = (c) => !!c.textContent && c.style.opacity !== '0' && c.getClientRects().length > 0; // not hidden by a Text Output choice
    // data-conversation while the Conversation box, its ⋯ menu or a past conversation shows (see the header)
    const convMenu = $('.menu'), shown = (c) => !c.hidden && c.getClientRects().length > 0;
    const syncOpen = () => {
      el.toggleAttribute('data-open', ctlOpen || panel.classList.contains('on') || form.classList.contains('on') || passForm.classList.contains('on')
        || [userCap, claudeCap, importantCap, noticeCap, pastCap].some(showing) || !meterCap.hidden);
      el.toggleAttribute('data-conversation', [importantCap, pastCap, convMenu].some(shown));
    };
    new MutationObserver(syncOpen).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    {
      let hover = false, focus = false;
      const inside = (n) => !!n && (ctl.contains(n) || (play && play.contains(n))); // The page's play button is slotted, so it's in the page's DOM
      const set = () => { ctlOpen = hover || focus; syncOpen(); };
      ctl.addEventListener('pointerenter', () => { hover = true; set(); });
      // Leaving it closes it, even after a click left focus on one of its buttons. Focus from the keyboard keeps it open.
      ctl.addEventListener('pointerleave', () => {
        hover = false;
        const f = root.activeElement || document.activeElement;
        if (f && inside(f) && !f.matches(':focus-visible')) f.blur();
        set();
      });
      ctl.addEventListener('focusin', () => { focus = true; set(); });
      ctl.addEventListener('focusout', (e) => { focus = inside(e.relatedTarget); set(); });
    }
    const toggleLabel = (btn, paused, what) => {
      const t = `${paused ? 'Resume' : 'Pause'} ${what}`;
      btn.setAttribute('aria-pressed', String(paused)); btn.title = t; btn.setAttribute('aria-label', t);
    };
    let fadeTimer, noteTimer;
    let meterAn = null, meterOn = false, meterRaf = 0, meterBins = null, scene = null, sceneOn = null;
    let listenText = ''; // what the notice says while listening ("I'm listening.", or for the wake phrase), or '' when not
    // "I'm listening." in the notice, with its button that stops listening
    const showListening = () => {
      clearTimeout(noteTimer); noticeCap.classList.remove('closable'); noticeCap.textContent = listenText; noticeCap.style.opacity = 1; noticeCap.classList.add('listening');
      const b = make('button', 'unlisten'); b.type = 'button'; b.title = 'Stop listening'; b.setAttribute('aria-label', 'Stop listening');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M4 4l16 16"/></svg>';
      b.addEventListener('click', () => actions.stopListening());
      noticeCap.appendChild(b);
    }; // the mic level beside the notice (meter), and the scene's music
    const micRow = meterCap.querySelector('.mic'), meterBars = [...micRow.children], meterLevels = new Float32Array(meterBars.length);
    const sceneRow = meterCap.querySelector('.scene'), sceneBars = [...sceneRow.children], sceneLevels = new Float32Array(sceneBars.length), hush = meterCap.querySelector('.hush');
    // What the scene plays (window.sceneSound, flythru.js), here or in a scene's frame on this page
    const findScene = () => {
      if (window.sceneSound) return window.sceneSound;
      for (const f of document.querySelectorAll('iframe')) try { if (f.contentWindow?.sceneSound) return f.contentWindow.sceneSound; } catch { } // another site's frame
      return null;
    };
    const showHush = () => {
      sceneOn = !!scene?.on;
      const t = `${sceneOn ? 'Stop' : 'Play'} the scene's ${scene?.name || 'sound'} (M)`;
      hush.title = t; hush.setAttribute('aria-label', t); hush.setAttribute('aria-pressed', String(!sceneOn));
    };
    hush.addEventListener('click', () => { try { scene?.toggle(); } catch { } showHush(); });
    // Each bar a band of pitch from 250 Hz to 4 kHz, its loudest point in any of the analysers, rising at once, falling back gently
    const meterTops = new Uint8Array(meterBars.length);
    const meterBands = (ans, bars, levels) => {
      const n = bars.length; meterTops.fill(0);
      for (const an of ans) {
        if (!meterBins || meterBins.length !== an.frequencyBinCount) meterBins = new Uint8Array(an.frequencyBinCount);
        an.getByteFrequencyData(meterBins);
        const hz = an.context.sampleRate / an.fftSize;
        for (let b = 0; b < n; b++) {
          const i0 = Math.max(1, Math.floor(250 * 16 ** (b / n) / hz)), i1 = Math.max(i0 + 1, Math.ceil(250 * 16 ** ((b + 1) / n) / hz));
          for (let i = i0; i < i1 && i < meterBins.length; i++) if (meterBins[i] > meterTops[b]) meterTops[b] = meterBins[i];
        }
      }
      for (let b = 0; b < n; b++) {
        const v = clamp((meterTops[b] - 95) / 115, 0, 1);
        levels[b] = v > levels[b] ? v : levels[b] * .82 + v * .18;
        bars[b].style.transform = `scaleY(${(.12 + .88 * levels[b]).toFixed(3)})`;
      }
    };
    // A hidden reply leaves the layout once it has faded out, so the important box moves down into its place.
    // instant: hidden at once, without the fade, as when Shrink hides it.
    let replyText = '', collapseTimer;
    // The reply's text with the cursor where its reading stopped (setStop), found by that sentence's start in the text.
    // canBack: there's a sentence before the cursor (or before the reply's end) to move it back to.
    // readFrom: the first sentence the play triangle is reading, highlighted from there to the cursor (or the end).
    let stopAt = '', stopPlay = false, stopBack = false, readFrom = '';
    function showText(t, fromChanged) {
      const at = stopAt && !asideShown ? findStop(t, stopAt) : -1;
      const from = readFrom && !asideShown ? findStop(t, readFrom) : -1;
      const parts = []; let i = 0, now = null;
      if (from >= 0 && (at < 0 || from < at)) {
        i = at < 0 ? t.length : at;
        now = Object.assign(document.createElement('mark'), { className: 'now', textContent: t.slice(from, i).trimEnd() });
        parts.push(t.slice(0, from), now);
      }
      if (at < 0) parts.push(t.slice(i));
      else parts.push(t.slice(i, at).trimEnd(), Object.assign(document.createElement('span'), { className: 'stop' }), ' ' + t.slice(at));
      claudeText.replaceChildren(...parts);
      if (now && fromChanged) {
        const r = now.getBoundingClientRect(), b = claudeCap.getBoundingClientRect();
        if (r.top < b.top || r.bottom > b.bottom - 26) claudeCap.scrollTop += r.top - b.top - 8;
      }
      moreBtn.hidden = at < 0 || !stopPlay;
      backBtn.hidden = asideShown || !stopPlay || !stopBack || (!!stopAt && at < 0);
      readRow.hidden = moreBtn.hidden && backBtn.hidden;
    }
    function findStop(t, sentence) {
      const s = sentence.trim();
      for (const part of [s, s.slice(0, 40), s.slice(0, 16)]) { const i = part ? t.indexOf(part) : -1; if (i >= 0) return i; }
      return -1;
    }
    const showReply = (on, instant) => {
      clearTimeout(collapseTimer);
      if (on) claudeCap.hidden = false;
      else showExtras(false);
      claudeCap.style.opacity = on ? 1 : 0;
      if (!on && instant) claudeCap.hidden = true;
      else if (!on) collapseTimer = setTimeout(() => { claudeCap.hidden = true; }, 600); // the caption's opacity transition
    };
    // The light bulb: the last reply's extras, shown above its text in the same box. Hidden while the caption holds a line
    // of the widget's own instead of the reply.
    const bulb = $('.bulb'), extrasCap = $('.extras');
    let extras = null, asideShown = false;
    // What a tool call's parameters mean, shown under their values. limit, for a file read, is how many lines it reads.
    const PARAM_NOTES = {
      file_path: () => 'The file to read.',
      limit: (v, p) => `How many lines to read: ${p.offset ? `${v}, starting at line ${p.offset}` : `only the first ${v}`}, not the whole file.`,
      offset: () => 'The line to start reading at.',
      pattern: () => 'What to search for.',
      path: () => 'Where to look.',
    };
    const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
    const bulbSvg = bulb.innerHTML;
    const setBulb = (b, on) => {
      b.setAttribute('aria-expanded', String(on));
      const t = on ? "Hide the reply's extras" : "Show the reply's extras";
      b.title = t; b.setAttribute('aria-label', t);
    };
    function showExtras(on) {
      on = !!(on && extras);
      setBulb(bulb, on);
      extrasCap.hidden = !on;
      extrasCap.replaceChildren(...(on ? extrasParts(extras) : []));
    }
    // The headed parts of a reply's extras: the last reply's, or a past one's (logged with it).
    function extrasParts(extras) {
      const parts = [];
      const add = (head, body) => parts.push(make('h4', '', head), body);
      const pairs = (list) => {
        const dl = make('dl');
        list.forEach(([k, v, note]) => { const dd = make('dd', '', v); if (note) dd.append(make('small', '', note)); dl.append(make('dt', '', k), dd); });
        return dl;
      };
      if (extras.thinking) add('Thinking', make('p', 'think', extras.thinking.trim()));
      // A tag whose text is a JSON object, and the mood, as "key: value" lines: lists joined with commas, and colors with a swatch
      const plain = (v) => (Array.isArray(v) ? v.map(plain).join(', ') : v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k}: ${plain(x)}`).join(', ') : String(v).replace(/^#(?=[0-9a-f]{3,8}$)/i, ''));
      const objectOf = (t) => { try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
      const fields = (o) => {
        const dl = pairs(Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, plain(v)]));
        const colors = Array.isArray(o.palette) ? o.palette.map((c) => String(c).trim()).filter((c) => /^#?[0-9a-f]{3,8}$/i.test(c)) : [];
        const dd = colors.length && [...dl.children].find((n) => n.tagName === 'DT' && n.textContent === 'palette')?.nextElementSibling;
        if (dd) { dd.textContent = ''; colors.forEach((c, i) => { const sw = make('span', 'sw'); sw.style.background = c.startsWith('#') ? c : `#${c}`; dd.append(...(i ? [' '] : []), sw, make('span', 'hex', c.replace(/^#/, '') + (i < colors.length - 1 ? ',' : ''))); }); }
        return dl;
      };
      extras.tags.forEach((x) => { const o = objectOf(x.text); add(x.name.replace(/[_-]+/g, ' ').replace(/^./, (c) => c.toUpperCase()), o ? fields(o) : make('p', '', x.text || '(empty)')); });
      const m = extras.mood;
      if (m && typeof m === 'object') add('Mood', fields(m));
      else if (m) add('Mood', make('p', '', m));
      extras.calls.forEach((c) => {
        const tool = c.tool || (c.params.file_path ? 'Read' : 'Tool call');
        add(`${tool}, written in the reply (not run)`, pairs(Object.entries(c.params).map(([k, v]) => [k, v, PARAM_NOTES[k] && PARAM_NOTES[k](v, c.params)])));
      });
      if (extras.tools.length) add('Tools used', pairs(extras.tools.map((t) => [t.name, t.target || ''])));
      if (extras.words.length) {
        const p = make('p');
        extras.words.forEach((w, i) => { const s = make('span', 'pick', w); s.addEventListener('click', () => addInput(w, s)); p.append(...(i ? [' · ', s] : [s])); });
        add('Summary words', p);
      }
      return parts;
    }
    // A summary word, clicked (from: its element): added to the end of the typing box, which opens with the cursor after it.
    // Clicked again, while what it added is still there, one instance of it comes out instead (the last), and a third click
    // adds it again.
    function addInput(t, from) {
      form.classList.add('on');
      const at = from && from.dataset.added ? lastPhrase(input.value, t) : -1;
      if (at >= 0) {
        input.value = `${input.value.slice(0, at).trimEnd()} ${input.value.slice(at + t.length).trimStart()}`.trim();
        delete from.dataset.added;
      } else {
        input.value = input.value.trim() ? `${input.value.trimEnd()} ${t}` : t;
        if (from) from.dataset.added = '1';
      }
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    // Where the last whole instance of phrase is in text (not inside a longer word), or -1
    function lastPhrase(text, phrase) {
      for (let i = text.lastIndexOf(phrase); i >= 0; i = i ? text.lastIndexOf(phrase, i - 1) : -1) {
        const before = text[i - 1], after = text[i + phrase.length];
        if ((!before || /[\s,.;:!?]/.test(before)) && (!after || /[\s,.;:!?]/.test(after))) return i;
      }
      return -1;
    }
    bulb.addEventListener('click', () => showExtras(bulb.getAttribute('aria-expanded') !== 'true'));
    const importantText = $('.important-text'), dots = $('.dots'), menu = $('.menu');
    $('.imp-x').addEventListener('click', () => actions.closeConversation());
    // The reply's X: the reply (its extras too) and your words above it go, until the next reply
    $('.reply-x').addEventListener('click', () => { clearTimeout(fadeTimer); userCap.textContent = ''; showReply(false); });
    // The Conversation box's ⋯ menu. Expand shows the last reply again once its captions have faded, and Shrink hides it
    // (or a past conversation). Choose lists past conversations, newest first, under Show All.
    const when = (at) => new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const item = (text, fn, sub) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = text;
      if (sub) { const sm = document.createElement('small'); sm.textContent = sub; b.appendChild(sm); }
      if (fn) b.addEventListener('click', fn); else b.disabled = true;
      return b;
    };
    // focus: its first item takes the focus, as when it's opened from the keyboard (a click's detail is 0).
    const showMenu = (items, focus) => {
      menu.replaceChildren(...(items || []));
      menu.hidden = !items;
      dots.setAttribute('aria-expanded', String(!!items));
      if (items) menu.scrollTop = 0;
      if (items && focus) { const first = menu.querySelector('button:not(:disabled)'); if (first) first.focus(); }
    };
    // list: the conversations to show, oldest first; null closes the view.
    const showPast = (list) => {
      showMenu(null);
      pastCap.hidden = !list;
      if (!list) return pastCap.replaceChildren();
      showReply(false, true);
      pastCap.replaceChildren(...list.map((c) => {
        const sec = document.createElement('section'), h = document.createElement('h4');
        h.textContent = `${c.title || 'Conversation'} · ${when(c.at)}`;
        sec.appendChild(h);
        (c.turns || []).forEach((t) => {
          const para = document.createElement('p');
          if (t.who === 'you') { para.className = 'you'; para.textContent = `“${t.text}”`; } else para.textContent = t.text;
          if (!t.x) return sec.appendChild(para);
          // A reply with its extras: its own light bulb, which shows them above it and brings back its mood.
          const reply = make('div', 'reply'), b = make('button', 'bulb'), box = make('div', 'extras');
          b.type = 'button'; b.innerHTML = bulbSvg; setBulb(b, false); box.hidden = true;
          b.addEventListener('click', () => {
            const on = b.getAttribute('aria-expanded') !== 'true';
            setBulb(b, on); box.hidden = !on;
            box.replaceChildren(...(on ? extrasParts(t.x) : []));
            if (on && t.x.mood && typeof t.x.mood === 'object') actions.mood(t.x.mood);
          });
          reply.append(b, box, para);
          sec.appendChild(reply);
        });
        return sec;
      }));
      pastCap.scrollTop = list.length > 1 ? pastCap.scrollHeight : 0; // Show All opens at the latest
    };
    const expanded = () => !pastCap.hidden || (!claudeCap.hidden && claudeCap.style.opacity !== '0' && !!claudeText.textContent);
    const expand = () => { showPast(null); asideShown = false; showText(replyText); bulb.hidden = !extras; clearTimeout(fadeTimer); showReply(true); };
    const shrink = () => { showPast(null); showReply(false, true); };
    // A chosen conversation's colors and motion: those of its last reply with a mood.
    const lastMood = (c) => {
      const m = (c.turns || []).map((t) => t.x && t.x.mood).filter((x) => x && typeof x === 'object').pop();
      if (m) actions.mood(m);
    };
    // Show All in a row with an X, which closes the menu
    const top = (all) => {
      const row = make('div', 'top'), x = item('', () => { showMenu(null); dots.focus(); });
      x.className = 'x'; x.title = 'Close'; x.setAttribute('aria-label', 'Close');
      x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      row.append(all, x);
      return row;
    };
    const choose = (e) => {
      const log = actions.log();
      showMenu(log.length
        ? [top(Object.assign(item('Show All', () => showPast(log.slice().reverse())), { className: 'all' })),
          ...log.map((c) => item(c.title || 'Conversation', () => { showPast([c]); lastMood(c); }, when(c.at)))]
        : [item('No past conversations yet')], !e.detail);
    };
    dots.addEventListener('click', (e) => showMenu(menu.hidden
      ? [expanded() ? item('Shrink', shrink) : item('Expand', replyText ? expand : null), item('Choose', choose)]
      : null, !e.detail));
    // A click off the menu, or Escape, closes it. On window in the capture phase, like the settings panel's.
    window.addEventListener('click', (e) => {
      if (menu.hidden) return;
      const path = e.composedPath();
      if (!path.includes(menu) && !path.includes(dots)) showMenu(null);
    }, true);
    menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); showMenu(null); dots.focus(); } });
    // Where the controls name the agent (Claude, as written above): text, and title, label and placeholder attributes.
    // rename() puts the agent's shown name there (shownName), kept from these originals so it can change again.
    const nameSpots = [];
    {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (n.nodeType === Node.TEXT_NODE) { if (/\bClaude\b/.test(n.data) && n.parentNode.nodeName !== 'STYLE') nameSpots.push({ n, text: n.data }); continue; }
        for (const a of ['title', 'aria-label', 'placeholder']) { const v = n.getAttribute(a); if (v && /\bClaude\b/.test(v)) nameSpots.push({ n, a, text: v }); }
      }
    }
    return {
      rename(name) {
        for (const spot of nameSpots) { const v = spot.text.replace(/\bClaude\b/g, name); if (spot.a) spot.n.setAttribute(spot.a, v); else spot.n.data = v; }
      },
      setState(s, text) { wrap.dataset.s = s; label.textContent = text; },
      user(t) { userCap.textContent = t ? `“${t}”` : ''; },
      /** aside: a line of the widget's own, such as the farewell, which the menu's Expand doesn't bring back.
       *  A new reply closes a past conversation shown from the menu. */
      claude(t, aside) {
        if (!aside) { replyText = t; if (!t) { extras = null; if (!pastCap.hidden) showPast(null); } }
        asideShown = !!aside; bulb.hidden = asideShown || !extras;
        if (asideShown) showExtras(false);
        showText(t); showReply(true); clearTimeout(fadeTimer);
      },
      /** Where the reading of the reply stopped: the first sentence not read aloud ('' when all of it was), and whether
       *  the play triangle can read on from there now (during a conversation). */
      setStop(sentence, canPlay, canBack, from) {
        const fromChanged = (from || '') !== readFrom;
        stopAt = sentence || ''; stopPlay = !!canPlay; stopBack = !!canBack; readFrom = from || '';
        showText(asideShown ? claudeText.textContent : replyText, fromChanged);
      },
      /** The finished reply's extras (replyExtras), for the light bulb. */
      extras(x) { extras = x && (x.thinking || x.tags.length || x.mood || x.calls.length || x.tools.length || x.words.length) ? x : null; bulb.hidden = asideShown || !extras; },
      important(t) { importantText.textContent = t; importantCap.hidden = !t && !importantCap.classList.contains('pinned'); if (!t) showMenu(null); },
      /** Status and errors, in a box of their own so a reply streaming into the captions can't overwrite them. close: a close X in
       *  its upper right, for one that stays a while (the microphone blocked). */
      note(t, ms = 6000, close = false) {
        noticeCap.textContent = t; noticeCap.style.opacity = 1; clearTimeout(noteTimer); noticeCap.classList.remove('listening');
        const gone = () => {
          noticeCap.style.opacity = 0;
          noteTimer = setTimeout(() => { if (listenText) return showListening(); noticeCap.classList.remove('closable'); noticeCap.textContent = ''; noticeCap.style.opacity = 1; }, 600); // back to "I'm listening." while listening
        };
        noticeCap.classList.toggle('closable', !!(close && t));
        if (close && t) {
          const x = make('button', 'note-x'); x.type = 'button'; x.title = 'Close'; x.setAttribute('aria-label', 'Close');
          x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
          x.addEventListener('click', () => { clearTimeout(noteTimer); gone(); });
          noticeCap.appendChild(x);
        }
        noteTimer = setTimeout(gone, ms);
      },
      /** "I'm listening." (text) stays while listening, and goes when it stops ('') unless another notice is showing. */
      listening(text) {
        if (text === listenText) return;
        const was = listenText; listenText = text;
        const shown = was && noticeCap.textContent === was;
        if (text && (shown || !noticeCap.textContent || noticeCap.style.opacity === '0')) showListening();
        if (!text && shown) { clearTimeout(noteTimer); noticeCap.style.opacity = 0; noteTimer = setTimeout(() => { if (!listenText) { noticeCap.textContent = ''; noticeCap.classList.remove('listening'); } }, 600); }
      },
      /** The mic's level beside the notice, from an AnalyserNode on the mic (an), while listening (on); off hides it. Each bar is a band of pitch from 250 Hz to 4 kHz (spaced evenly in pitch, each its own at the mic analyser's
       *  94 Hz steps). When the scene plays music (window.sceneSound), its level shows in red above, so it's plain when
       *  it's loud enough to get in the way of what's heard, with a button to stop it (as M does). */
      meter(an, on = !!an) {
        an = (on && an) || null;
        if (on === meterOn && an === meterAn) return;
        meterOn = on; meterAn = an; cancelAnimationFrame(meterRaf);
        scene = on ? findScene() : null; // the scene's music and its button show without the mic's level too
        micRow.hidden = !an; sceneRow.hidden = hush.hidden = !scene; meterCap.classList.toggle('two', !!(an && scene));
        meterCap.hidden = !an && !scene;
        if (meterCap.hidden) return;
        if (scene) showHush();
        meterLevels.fill(0); sceneLevels.fill(0);
        const tick = () => {
          if (!meterOn) return;
          meterRaf = requestAnimationFrame(tick);
          if (meterAn) meterBands([meterAn], meterBars, meterLevels);
          if (!scene) return;
          let ans = []; try { ans = scene.on ? scene.analysers().filter((an) => an.context.state === 'running') : []; } catch { } // a suspended one keeps its last levels
          meterBands(ans, sceneBars, sceneLevels);
          if (!!scene.on !== sceneOn) showHush(); // M in the scene
        };
        tick();
      },
      fade(ms = 8000) { clearTimeout(fadeTimer); fadeTimer = setTimeout(() => { showReply(false); userCap.textContent = ''; }, ms); },
      showInput(focus) { form.classList.add('on'); fitPanel(); if (focus) input.focus(); },
      /** Opens the ⚙ panel at its Listening settings, as when the browser keeps "Enable voice input" from listening. */
      /** n: how many other tabs of this site have the widget open, or null where that can't be told (no BroadcastChannel). */
      otherTabs(n) {
        $('.one-tab').textContent = `Turning voice input on here will turn off voice input in ${n === 1 ? 'the other tab' : n > 1 ? `the other ${n} tabs` : 'your other tabs'} using this website.`;
      },
      openSettings() {
        showPanel(true);
        const toListening = () => { if (!listenBox.hidden && panel.classList.contains('on')) panel.scrollTop += listenBox.getBoundingClientRect().top - panel.getBoundingClientRect().top - 8; };
        requestAnimationFrame(toListening); setTimeout(toListening, 450); // again once it has grown to its height
      },
      addInput,
      /** The typing box and the captions above the controls close (notes stay), as when a page's own panel opens
       *  there. Claude keeps listening, and the next reply shows as usual. */
      hideText() {
        form.classList.remove('on'); showMenu(null); showPast(null); showReply(false, true); userCap.textContent = '';
        if (!importantCap.classList.contains('pinned')) importantCap.hidden = true;
      },
      /** All of the conversation off the screen: the Conversation box (pinned or not), its menu, a past conversation, the
       *  captions, the typing box and the notice (closeConversation). */
      closeAll() {
        form.classList.remove('on'); showMenu(null); showPast(null); showReply(false, true); showExtras(false); userCap.textContent = '';
        importantCap.classList.remove('pinned'); importantText.textContent = ''; importantCap.hidden = true;
        clearTimeout(noteTimer); noticeCap.textContent = ''; noticeCap.classList.remove('closable', 'listening');
      },
      askPassphrase() { passForm.classList.add('on'); passInput.focus(); },
      /** More Browser Voices: all the browser's English voices, by quality tier; choosing one turns it on. */
      setVoices(list) {
        const groups = [];
        list.forEach((v) => { const t = voiceTier(v); (groups[t] = groups[t] || []).push(v); });
        voiceSel.replaceChildren(new Option('Add a browser voice…', ''));
        groups.forEach((vs, t) => {
          const g = document.createElement('optgroup');
          g.label = VOICE_TIERS[t];
          vs.forEach((v) => g.appendChild(new Option(voiceLabel(v), v.voiceURI)));
          voiceSel.appendChild(g);
        });
        voiceSel.value = '';
        pick.hidden = !list.length;
      },
      setVoiceMode(m) { modeSel.value = m === 'random' ? 'random' : 'response'; },
      /** count: how many voices are on. name: the one speaking now. */
      setVoiceInfo(m, name, count) {
        turns.hidden = count === 1;
        hint.textContent = count === 1 ? `${name} speaks each reply.`
          : `${count ? 'They take turns' : 'With none on, the browser’s best voices take turns'}, ${m === 'random' ? 'a new one each conversation' : 'each reply’s mood picking one'}.${name ? ` Now: ${name}.` : ''}`;
      },
      /** The voices, grouped by source: [{ title, note, voices: [{ id, name, note, on, failed }], keys, remove }]. */
      setVoiceGroups(groups) {
        requestAnimationFrame(markAutoChanges);
        vgroups.replaceChildren(...groups.map((g) => {
          const box = make('div', 'vg'), head = make('div', 'vg-head');
          head.append(make('span', '', g.title));
          if (g.note) head.append(make('small', '', g.note));
          box.append(head);
          if (g.voices.length) {
            const row = make('div', 'vbtns');
            g.voices.forEach((v) => {
              const b = make('button', `vbtn${v.failed ? ' failed' : ''}`, v.name);
              b.type = 'button';
              b.setAttribute('aria-pressed', String(!!v.on));
              b.dataset.voice = v.id;
              b.classList.toggle('speaking', v.id === speakingVoice);
              b.title = v.failed ? `Not speaking: ${v.failed}` : v.note || '';
              b.addEventListener('click', () => actions.toggleVoice(v.id));
              row.append(b);
            });
            box.append(row);
          }
          if (g.detail) box.append(make('small', '', g.detail));
          if (g.keys || g.remove) {
            const a = make('button', 'link', g.keys ? 'Add a key' : g.remove);
            a.type = 'button';
            a.addEventListener('click', () => { if (g.keys) { showPanel(false); actions.keys(); } else actions.removeKokoro(); });
            box.append(a);
          }
          return box;
        }));
        fitPanel();
      },
      /** id: the voice speaking now, outlined in Voices while it speaks, or '' once speech stops. */
      setSpeakingVoice(id) {
        speakingVoice = id || '';
        vgroups.querySelectorAll('.vbtn').forEach((b) => b.classList.toggle('speaking', !!speakingVoice && b.dataset.voice === speakingVoice));
      },
      /** Text Output: { conversation, important, align, words, sets } as booleans. noWords: the page turned the floating words off (data-words). */
      /** Listening: { overlap, endPause, micBack }; noSR: no speech recognition here, so the section is hidden. */
      // stt: the bridge's speech to text ({ name, model, local }), or null where there's none. Without the browser's own
      // speech input (noSR), only the Speech to Text and End of Your Turn lines apply. recording: speech goes through stt
      // now (viaBridgeStt), recorded a turn at a time, so Hear Me While Claude Speaks can't apply and says why.
      // switched: why Automatic handed over to the bridge, or '' (highlighted at Speech to Text and the line it turned off).
      setListening(o, noSR, stt, recording, switched) {
        listenBox.hidden = noSR && !stt;
        listenInputs.forEach((c) => { if (c.type === 'checkbox') c.checked = !!o[c.name]; else c.value = String(o[c.name]); });
        $('.stt').hidden = !stt;
        const sttSel = $('[name="stt"]');
        // Automatic, which says when it has picked the bridge, then the bridge, then Browser, which turns the bridge off. In
        // a browser without speech input of its own (Brave), Browser is Voice input off (speechOff), and what's about
        // speaking goes: Hear Me While Claude Speaks, End of Your Turn and Mic Back After Claude
        const inputOff = noSR && o.stt === 'browser';
        const off = !inputOff && !!(stt && (recording || noSR || o.stt === 'bridge')), overlap = $('label.overlap'), note = $('.bridge-note');
        if (stt) {
          sttSel.querySelector('[value="bridge"]').textContent = `${stt.name} bridge`;
          sttSel.querySelector('[value="auto"]').textContent = o.stt === 'auto' && off ? 'Automatic (bridge now)' : 'Automatic';
        }
        sttSel.querySelector('[value="browser"]').textContent = noSR ? 'Voice input off' : off ? 'Browser (bridge off)' : 'Browser';
        $('[name="endPause"]').closest('label').hidden = inputOff;
        // Hear Me While Claude Speaks can't apply to a recording by itself, so while the bridge is in use, checking it shows
        // "Select one or both" and, under it, I'm Using Headphones and Filter Claude's Voice (whisper.cpp on this computer
        // only). A line above says why, until one of them is on (bridgeOK).
        const local = !!(stt && stt.local), bridgeOK = off && !!o.overlap && (!!o.headphones || (!!o.echoFilter && local));
        overlap.hidden = !off && noSR;
        const choose = overlap.querySelector('.choose');
        choose.hidden = !off || !o.overlap; choose.textContent = local ? 'Select one or both' : 'Select the option below';
        note.hidden = !off; // why the bridge is in use stays true with an option on; only what it can't do then goes
        $('.bridge-opt.headphones').hidden = !off || !o.overlap;
        $('.bridge-opt.echo-filter').hidden = !off || !local || !o.overlap;
        $('.bridge-opt.headphones .warn').hidden = !o.headphones;
        $('.bridge-opt.echo-filter .warn').hidden = !o.echoFilter;
        $('.bridge-opt.echo-filter .moot').hidden = !o.headphones; // With headphones on too, the filter isn't used (turnDone)
        if (off) {
          const cloudflare = /cloudflare/i.test(stt.name);
          note.firstChild.textContent = `${stt.name} bridge in use${noSR ? ` because ${browserName || 'this browser'} does not support voice input` : ''}${bridgeOK ? '' : `, simultaneous speaking and listening not available${o.overlap ? ` until you select ${local ? 'one' : 'the option'} below` : ` unless Hear Me While ${shownName()} Speaks is on`}`}.`
            + (noSR ? ' Choose Voice input off above to type instead.' : '');
          note.lastChild.textContent = bridgeOK ? `With ${o.headphones ? "I'm Using Headphones" : `Filter ${shownName()}'s Voice`} on, the bridge goes on recording while ${shownName()} speaks.`
            + (noSR ? ' This browser has no speech input of its own, so without the bridge there is no listening.' : '')
            + (stt.local ? '' : ` That sends the audio of ${shownName()}'s turns to ${cloudflare ? "Whisper, on the site's Cloudflare Workers AI quota" : `${stt.name}, which bills for each minute of audio`}, along with yours.`)
            : `The bridge takes a recording of each turn, and ${shownName()}'s own voice can't be taken out of a recording as it is from the browser's word-by-word speech input, so the mic is off while ${shownName()} speaks.`
            + (noSR ? ' This browser has no speech input of its own, so without the bridge there is no listening.' : ` Choose Browser above to turn the bridge off and use Hear Me While ${shownName()} Speaks by itself.`)
            + (cloudflare ? ` Listening over ${shownName()} would also send that voice to Whisper, on the site's Cloudflare Workers AI quota: 10,000 neurons a day free (about 3.5 hours of audio), then billed by Cloudflare on its paid plan. That's apart from the Claude API usage, which Anthropic bills.`
              : stt.local ? '' : ` Listening over ${shownName()} would also send that voice to ${stt.name}, which bills for each minute of audio.`);
        }
        $('.mic-back').hidden = inputOff || (off ? bridgeOK : !!o.overlap || noSR); // shown whenever the mic is off while Claude speaks
        const autoNote = $('.stt .auto-note');
        autoNote.hidden = !switched; autoNote.textContent = switched || '';
        $('.stt').classList.toggle('auto-changed', !!switched);
        markAutoChanges();
      },
      /** Finding This Tab: { raise, notify }. canRaise: the bridge can bring tabs forward here; canNotify: this browser
       *  shows notifications; notifyNote: why Notify Me is off, or ''. */
      setTabs(o, canRaise, canNotify, notifyNote) {
        tabInputs.forEach((c) => { c.checked = !!o[c.name]; });
        $('.raise').hidden = !canRaise;
        $('.notify').hidden = !canNotify;
        const note = $('.notify-note');
        note.hidden = !notifyNote; note.textContent = notifyNote || '';
      },
      setTextOutput(o, noWords) {
        checks.forEach((c) => {
          c.checked = !!o[c.name];
          if (c.name === 'words' || c.name === 'sets') c.closest('label').hidden = noWords;
        });
        root.querySelector('[name="sets"]').disabled = !o.words; // word groups only show as Large Words
        wrap.classList.toggle('no-conversation', !o.conversation);
        wrap.classList.toggle('no-important', !o.important);
        wrap.classList.toggle('align', !!o.align);
      },
      setPaused(audio, motion, listening) {
        toggleLabel(audioBtn, audio, 'voice'); toggleLabel(motionBtn, motion, 'motion');
        const held = audio || motion || listening;
        // While paused, the Conversation box shows (even with Important Text off), so its ⋯ menu can be reached.
        importantCap.classList.toggle('pinned', held);
        importantCap.hidden = !held && !importantText.textContent;
        if (!held) showMenu(null);
      },
      /** The widget's own play button: pause while Claude is listening, thinking or speaking ('playing'), play while
       *  that's paused ('held'), and play when nothing is under way ('idle'), where a click does nothing. */
      setPlay(state) {
        const t = state === 'playing' ? `Pause ${shownName()}` : state === 'held' ? `Resume ${shownName()}` : 'Nothing playing';
        ownPlay.setAttribute('aria-pressed', String(state === 'held')); ownPlay.title = t; ownPlay.setAttribute('aria-label', t);
        ownPlay.querySelector('path').setAttribute('d', state === 'playing' ? 'M9 6v12M15 6v12' : 'M8 5.5v13l10.5-6.5z');
      },
      /** The settings panel's Agent section, a line each: which agent, how it answers, what it's doing, what it used. */
      setAgent(name, via, status, usage) {
        agentName.textContent = name; agentStatus.textContent = status; agentUsage.textContent = usage;
        agentVia.textContent = ` ${via}`; agentMore.hidden = !via;
      },
      /** The Agent section's access line, and whether Signoff Agent shows. */
      setAccess(text, signedIn) {
        accessText.textContent = text; signoffBtn.hidden = !signedIn;
      },
      /** The captions and panels showing now, as client rects, which large words behind them fade under. */
      boxes: () => [...root.querySelectorAll('.cap, .panel.on, form.on')]
        .filter((c) => c.getClientRects().length > 0 && c.style.opacity !== '0').map((c) => c.getBoundingClientRect()),
      get play() { return play; },
    };
  }

  // ------------------------------------------------------------------ phrases
  const KNOWN_NAMES = '(?:claude|claud|clawed|cloud|clode|clyde|klaud|cloudy|claudia|georgia|sade|sha[\\s-]?day|shaa[\\s-]?day|izzy|izzie|sparrow|little\\s+bird|senara|senera)';
  // Any of the agent's names (agentNames) wakes it too, along with the names it's often heard as (KNOWN_NAMES).
  let WAKE_RE, THANKS_RE;
  function nameRes() {
    const own = agentNames.map((n) => n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'));
    const AGENT_NAME = `(?:${[KNOWN_NAMES, ...own].join('|')})`;
    WAKE_RE = new RegExp(`\\b(?:ok(?:ay)?|o\\.?\\s?k\\.?)[\\s,.!]+${AGENT_NAME}\\b[\\s,.!?:]*`, 'i');
    THANKS_RE = new RegExp(`(?:^|\\b)(?:thanks|thank\\s+you|thank\\s+u|thx|cheers)(?:\\s+(?:so\\s+much|very\\s+much|a\\s+lot|again|${AGENT_NAME}))*[\\s.!,]*$`, 'i');
  }
  nameRes();
  const FAREWELLS = ["You're welcome.", 'Any time.', 'Happy to help.', 'My pleasure.'];
  function isThanks(text) {
    const m = text.match(THANKS_RE);
    if (!m) return false;
    const rest = text.slice(0, m.index).replace(/[^\w\s']/g, ' ').trim();
    return rest.split(/\s+/).filter(Boolean).length <= 4; // "great, thanks" ends; "tell me about Mars, thanks" is a question
  }
  const forSpeech = (s) => s.replace(/```[\s\S]*?```/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/https?:\/\/\S+/g, 'a link')
    .replace(/[*_#`>~|]/g, '').replace(/^\s*[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();

  // ------------------------------------------------------------------ controller
  const host = (ds.target && document.querySelector(ds.target)) || (script && script.parentElement && script.parentElement.tagName === 'DIV' ? script.parentElement : document.body);
  const scene = Scene(host);
  const wordField = WordField(host);
  const listeners = {};
  const emit = (type, detail) => {
    (listeners[type] || []).forEach((fn) => { try { fn(detail); } catch (e) { console.error(e); } });
    host.dispatchEvent(new CustomEvent('voice-chat:' + type, { detail }));
  };
  // The voice speaking now, or '' once speech stops: outlined in the ⚙ panel's Voices, and the speaker event for the
  // Talk Circle's agent circles (talk-circle.js).
  let speakerId = '';
  function speakerNow(id) {
    id = id || '';
    if (id === speakerId) return;
    speakerId = id;
    ui.setSpeakingVoice(id);
    emit('speaker', { id });
  }

  // Brave exposes SpeechRecognition but disables the service behind it, so every attempt ends in a "network" error.
  // Chrome on Mac (tested Nov 2026, Chrome 157 on macOS) counts as able to listen, and its recognition starts and reaches
  // Google's service with no "network" error, but it hasn't heard speech: speech input didn't work for the site's owner,
  // and in a test with a spoken WAV as Chrome's fake microphone (--use-fake-device-for-media-stream with
  // --use-file-for-fake-audio-capture, plus --disable-features=AudioServiceSandbox so the audio service can read the
  // file), getUserMedia got the sound at full level but recognition always ended in "no-speech". So recognition seems
  // to take the real microphone, which needs macOS to allow Chrome (System Settings > Privacy & Security > Microphone);
  // that wasn't confirmed. Soon after, Chrome's speech input did work for the owner, with no change to this code, so
  // project/goals has CHROME_SPEECH (true) to say whether Chrome is asked for spoken answers and suggested for them.
  // On iPhone and iPad, every browser other than Safari (Chrome: CriOS, Firefox: FxiOS, Edge: EdgiOS, Opera: OPiOS) runs
  // on Apple's WKWebView, which has webkitSpeechRecognition but not the permission for it, so recognition fails with
  // "service-not-allowed". Those are treated as having none: they suggest Safari, or the keyboard's dictation mic,
  // which works in every iOS browser, into the typing box.
  const isBrave = !!navigator.brave;
  const isIosOther = /CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
  // This browser's name, for "...because Brave browser does not support voice input", or '' when it isn't known
  const browserName = (() => {
    const ua = navigator.userAgent, on = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? ' on iPad' : /iPhone|iPod/.test(ua) ? ' on iPhone' : '';
    const name = isBrave ? 'Brave' : /CriOS/.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /EdgiOS|Edg\//.test(ua) ? 'Edge' : /OPiOS|OPR\//.test(ua) ? 'Opera'
      : /Vivaldi/.test(ua) ? 'Vivaldi' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /DuckDuckGo/.test(ua) ? 'DuckDuckGo' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
    return name && `${name} browser${on}`;
  })();
  const SR = isBrave || isIosOther ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
  const noSrNote = () => (isBrave
    ? `Brave blocks the speech recognition this needs. Use Chrome, Edge or Safari to talk, or type to ${shownName()} here.`
    : isIosOther
      ? `For voice input on iPhone or iPad, use Safari. Here, tap the mic on your keyboard to dictate, or type to ${shownName()}.`
      : `This browser has no speech recognition (try Chrome, Edge or Safari). You can type to ${shownName()} instead.`);
  // What each recognition error points to, logged to the console (onerror in startRecognition) to tell them apart.
  const REC_ERRORS = {
    'not-allowed': 'the microphone was blocked for this site (the address bar\'s site settings)',
    'service-not-allowed': 'the browser won\'t allow its speech service here (on iOS: a browser other than Safari)',
    'network': 'the browser couldn\'t reach its speech service (connection)',
    'no-speech': 'nothing was heard: a quiet room, or silence from the mic (on a Mac, System Settings > Privacy & Security > Microphone for this browser)',
    'audio-capture': 'no microphone was found',
    'aborted': 'stopped by this page (Claude speaking, a pause, or the end of the conversation)',
    'language-not-supported': 'the recognition language isn\'t supported',
  };
  const tts = window.speechSynthesis;
  let rec = null, wantListening = false, recRunning = false, restartDelay = 250, networkErrors = 0, noSpeechWarned = false;
  let mode = 'off';            // off | wake | listening | thinking | speaking
  let history = [], pending = '', sendTimer = null, idleTimer = null, abortCtl = null, queuedTurn = '';
  // Only the start of a reply is spoken (SPOKEN_SENTENCES, or fewer once SPOKEN_WORDS is passed); the screen shows all of it, and the rest waits in unspoken.
  const SPOKEN_SENTENCES = 2, SPOKEN_WORDS = 40;
  let unspoken = [], spokenN = 0, spokenW = 0, said = []; // said: the reply's sentences given to the voice, in order
  let readingFrom = ''; // the first sentence speakRest is reading, highlighted in the reply until the speech stops
  let speakQueue = [], speaking = null, streamDone = true, ttsUnlocked = false, voice = null, currentSentence = '';
  // Server voices (shared/tts/, js/voice-audio.js): the voice speaking now, its player, and the Audio element it plays
  // through, unlocked at the page's first tap. kokoroWebState, for Kokoro in this browser: '', agreed (in an earlier
  // visit), ready, gone (its files were removed) or declined.
  let curVoice = null, player = null, playerReady = null, kokoroWeb = null, kokoroWebState = '', kokoroWebSlow = false, serverAudioUnlocked = false;
  const serverAudio = typeof Audio === 'function' ? new Audio() : null;
  const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  let audioPaused = false, motionPaused = false, listenPaused = false;
  let voiceBlockNoted = false; // a "voice was blocked" note shows once, until speech works again
  let elsewhere = false;   // voice was turned off here when another of the site's tabs turned it on (one talking tab)
  let lookedHere = false;  // this reply has already brought its tab forward, or notified (lookHere)

  const ui = UI(host, {
    log: readLog,
    // The Conversation box's X: a conversation going on ends, with no goodbye, and stops speaking; anything paused goes on;
    // and all of it leaves the screen, the large words too. "closed" then tells the page, so the fly-through's controls
    // come back (project/goals/world/flythru.js).
    closeConversation() {
      if (mode === 'listening' || mode === 'thinking' || mode === 'speaking') { interrupt(); endConversation(false); }
      if (audioPaused || motionPaused || listenPaused) hold(false);
      wordField.clear(); ui.closeAll();
      emit('closed');
    },
    // The round button after "I'm listening.": a conversation ends without a goodbye, and voice goes off, letting go of the
    // mic, until "Enable voice input"
    stopListening() {
      if (mode === 'listening' || mode === 'thinking' || mode === 'speaking') { interrupt(); endConversation(false); }
      stop(); releaseMic();
    },
    mood(m) { scene.applyMood(m); scene.pulse(0.35); },
    pill() {
      unlockAudio();
      if (mode === 'off' || mode === 'error') { emit('enable'); return start(); } // "Enable voice input" (talk-circle.js opens the circle), or again after "Voice unavailable"
      if (mode === 'speaking' || mode === 'thinking') return holdReply();
      if (mode === 'listening') return endConversation(false);
      if (mode === 'wake') return beginConversation('');
    },
    playRest() { // The reply's play triangle (setStop)
      unlockAudio();
      if (unspoken.length && (mode === 'listening' || mode === 'speaking')) speakRest();
    },
    readBack() { // The reply's back arrow (setStop)
      unlockAudio();
      readBack();
    },
    typed(text) {
      unlockAudio();
      if (mode === 'off' || mode === 'wake' || mode === 'error') return beginConversation(text, true);
      if (mode === 'speaking' || mode === 'thinking') interrupt();
      handleUtterance(text);
    },
    passphrase(value) {
      const t = lockedText; lockedText = '';
      submitPassphrase(value).then(() => { if (t) this.typed(t); }); // ask again the question that waited for it
    },
    voiceMode(m) {
      voiceMode = m;
      store(MODE_KEY, m);
      showVoices();
    },
    voice(uri) { toggleVoice(`browser:${uri}`, true); }, // More Browser Voices
    toggleVoice: (id) => toggleVoice(id),
    removeKokoro: () => removeKokoroWeb(),
    audio() { setAudioPaused(!audioPaused); },
    motion() { setMotionPaused(!motionPaused); },
    hold() { if (playForClaude()) hold(!(audioPaused || motionPaused || listenPaused)); }, // the widget's own play button, idle with nothing under way
    playAdopted() { syncPlayButton(); },
    panelOpened() { checkAgent(); loadVoices(); showAccess(); countTabs(); checkLocalFocus(); },
    signoff: () => signoff(),
    keys: setMyKeys,
    textOutput(name, on) {
      textOut[name] = on;
      store(TEXT_KEY, JSON.stringify(textOut));
      applyTextOutput();
    },
    listening(name, value) {
      listenOpt[name] = value;
      store(LISTEN_KEY, JSON.stringify(listenOpt));
      if (name === 'stt') { srBroken = false; srMisses = 0; sttSwitch = ''; } // a choice made here gives the browser another try
      showListening();
      if (name === 'stt') applyStt();
      if (name === 'overlap') micHold(mode === 'speaking'); // Turned on while Claude speaks, the mic comes back now
    },
    tabs(name, value) {
      tabOpt[name] = value;
      store(TAB_KEY, JSON.stringify(tabOpt));
      if (name === 'notify' && value) askToNotify(); else showTabs();
    },
  });

  // The mic hears Claude through the speakers. With Hear Me While Claude Speaks (listenOpt.overlap) it stays on, and Claude's
  // own words are taken out of what it hears (heard()). Otherwise it's switched off while Claude speaks and back on
  // listenOpt.micBack after (the tail of the echo). Tap or Escape interrupts.
  let micHeld = false, micTimer;
  function micHold(on) {
    clearTimeout(micTimer);
    if (on && listenOpt.overlap) on = false;
    if (on) { micHeld = true; if (rec && recRunning) try { rec.abort(); } catch (e) { /* ignore */ } }
    else if (micHeld) micTimer = setTimeout(() => { micHeld = false; if (wantListening && !recRunning && !listenPaused) try { rec.start(); } catch (e) { /* already starting */ } }, listenOpt.micBack);
  }
  // "I'm listening." (ui.listening) and the mic level beside it (ui.meter): while listening, and while waiting for "Ok
  // Claude" (the pill says so: wake, heard by voice), then "I'm listening for “Ok Claude”", unless listening is paused.
  // The mic's bars need the mic level's analyser (data-mic-level isn't "false"); the scene's music shows either way.
  const syncMeter = () => {
    const waking = mode === 'wake' && !elsewhere && wakeByVoice(), on = !listenPaused && (!!SR || viaBridgeStt) && (mode === 'listening' || waking);
    ui.listening(!on ? '' : waking ? `I’m listening for “Ok ${shownName()}”` : 'I’m listening.'); ui.meter(micAn, on);
  };
  function setMode(m) {
    if (m === 'speaking' && mode !== 'speaking' && Date.now() >= echoUntil) { echoWords = []; echoStarts = new Set(); } // a new stretch of Claude's voice
    if (mode === 'speaking' && m !== 'speaking') { echoUntil = Date.now() + ECHO_TAIL; micBackAt = Date.now() + listenOpt.micBack; }
    if (m === 'speaking' && mode !== 'speaking') lookHere();
    if (mode === 'speaking' && m !== 'speaking') readingFrom = '';
    mode = m; micHold(m === 'speaking');
    if (unspoken.length || said.length) markStop(); // The back arrow and play triangle show only during a conversation
    if (m !== 'speaking') speakerNow('');
    showState(); syncMeter();
    scene.setActivity(m === 'wake' ? 'idle' : m === 'off' ? 'off' : m);
    syncPlayButton();
    emit('state', { state: m });
  }

  const LABELS = { off: 'Enable voice input', get wake() { return wakeByVoice() ? 'Begin conversation' : viaBridgeStt ? 'Tap to talk' : 'Type to start'; }, listening: 'Listening… say “Thanks” to finish', thinking: 'Thinking…', speaking: 'Speaking… tap to interrupt', error: 'Voice unavailable' };
  function showState() {
    ui.setState(mode, mode === 'off' && elsewhere ? 'Voice is on in another tab'
      : (audioPaused || motionPaused) && (mode === 'speaking' || mode === 'thinking') ? 'Click play to resume.'
      : listenPaused && SR && mode !== 'off' && mode !== 'error' ? 'Listening paused' : LABELS[mode] || mode);
    syncMeter(); // the pill's "Begin conversation", while waiting for "Ok Claude", shows with "I'm listening for “Ok Claude”" above it
  }

  // --- pausing: Claude's voice holds mid-word (and later replies wait), and its motion freezes, until resumed. The pause
  // button (hold) also stops listening, words you were partway through included, and starts it again on resume.
  const replying = () => mode === 'speaking' || mode === 'thinking';
  const playForClaude = () => replying() || mode === 'listening' || listenPaused;
  function setAudioPaused(p) {
    audioPaused = !!p;
    if (audioPaused) speakQueue.filter((it) => it.showWords).forEach((it) => { wordField.sentence(it.text, null); it.showWords = false; }); // as in enqueueSpeech
    if (tts) { if (audioPaused) tts.pause(); else tts.resume(); }
    if (player) { if (audioPaused) player.pause(); else player.resume(); }
    showState();
    ui.setPaused(audioPaused, motionPaused, listenPaused); syncPlayButton();
  }
  function setMotionPaused(p) {
    motionPaused = !!p;
    scene.setPaused(motionPaused); wordField.setPaused(motionPaused);
    showState();
    ui.setPaused(audioPaused, motionPaused, listenPaused); syncPlayButton();
  }
  function setListenPaused(p) {
    listenPaused = !!p;
    if (listenPaused) {
      clearTimeout(sendTimer); clearTimeout(idleTimer); pending = ''; consumedUpTo = -1;
      if (rec && recRunning) try { rec.abort(); } catch (e) { /* ignore */ }
    } else {
      if (wantListening && !micHeld && rec && !recRunning) try { rec.start(); } catch (e) { /* already starting */ }
      if (mode === 'listening') resetIdle();
    }
    showState(); syncMeter();
    ui.setPaused(audioPaused, motionPaused, listenPaused); syncPlayButton();
    emit('pause', { audio: audioPaused, motion: motionPaused, listening: listenPaused });
  }
  function hold(p) { setAudioPaused(p); setMotionPaused(p); setListenPaused(p); }
  // During a conversation (listening, thinking or speaking), or while listening is paused, the page's play button
  // (data-play-button) shows pause or play for Claude, and a click on it pauses or resumes Claude (hold), ahead of the
  // page's own listeners. Afterwards its icon and
  // label go back to the page's, including any change the page made to them meanwhile.
  let ownPlay = null, pagePlay = null;
  function syncPlayButton() {
    const active = playForClaude(), paused = audioPaused || motionPaused || listenPaused;
    ui.setPlay?.(!active ? 'idle' : paused ? 'held' : 'playing'); // The widget's own, when the page has none
    const btn = ui.play, icon = btn && btn.querySelector('.material-icons');
    if (!icon) return;
    if (!ownPlay || icon.textContent !== ownPlay.icon || btn.title !== ownPlay.title) pagePlay = { icon: icon.textContent, title: btn.title, label: btn.getAttribute('aria-label') };
    if (playForClaude()) {
      const held = audioPaused || motionPaused || listenPaused;
      ownPlay = { icon: held ? 'play_arrow' : 'pause', title: `${held ? 'Resume' : 'Pause'} ${shownName()}` };
      icon.textContent = ownPlay.icon; btn.title = ownPlay.title; btn.setAttribute('aria-label', ownPlay.title);
    } else if (ownPlay) {
      ownPlay = null;
      icon.textContent = pagePlay.icon; btn.title = pagePlay.title;
      if (pagePlay.label === null) btn.removeAttribute('aria-label'); else btn.setAttribute('aria-label', pagePlay.label);
    }
  }
  {
    const onPlay = (e) => {
      if (!playForClaude() || !ui.play || !ui.play.contains(e.target)) return;
      if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault(); e.stopImmediatePropagation();
      hold(!(audioPaused || motionPaused || listenPaused));
    };
    window.addEventListener('click', onPlay, true); // Capturing on window runs before the page's listeners, even capturing ones on document
    window.addEventListener('keydown', onPlay, true);
  }

  // --- audio unlock & mic level
  function unlockAudio() {
    if (!ttsUnlocked && tts) { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; tts.speak(u); ttsUnlocked = true; } catch (e) { /* ignore */ } }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    // The server voices' Audio element, played once from a tap so it may play later without one (Safari, iOS).
    if (serverAudio && !serverAudioUnlocked) {
      serverAudioUnlocked = true;
      serverAudio.src = SILENT_WAV;
      serverAudio.play().then(() => { if (serverAudio.src === SILENT_WAV) serverAudio.pause(); }, () => { serverAudioUnlocked = false; });
    }
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => document.addEventListener(ev, unlockAudio, { once: true, capture: true }));

  let audioCtx = null, micStream = null; // micStream: the mic level's, which the bridge's recorder (bridgeRec) shares
  // How long (ms) the mic has picked up sound at speaking level while waiting for the wake phrase or listening, since the
  // browser's recognition last heard words or reported silence. Chrome reports "no-speech" every few seconds in a quiet room,
  // so only one that follows sound means its recognition isn't hearing you. Sampled ten times a second, apart from the
  // scene's drawing, which pauses while hidden. micAn is null without the mic level (data-mic-level="false").
  let micAn = null, soundMs = 0, soundTimer = 0;
  const SOUND_RMS = 0.02, SOUND_MS = 400;
  function watchSound(an) {
    micAn = an; syncMeter();
    clearInterval(soundTimer);
    const buf = new Float32Array(an.fftSize);
    soundTimer = setInterval(() => {
      if (!recRunning || viaBridgeStt || micHeld || (mode !== 'wake' && mode !== 'listening')) return;
      an.getFloatTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      if (Math.sqrt(sum / buf.length) > SOUND_RMS) soundMs += 100;
    }, 100);
  }
  async function startMicLevel() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      micStream = stream;
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const an = audioCtx.createAnalyser(); an.fftSize = 512;
      audioCtx.createMediaStreamSource(stream).connect(an);
      const data = new Uint8Array(an.fftSize);
      scene.setLevelSource(() => {
        an.getByteTimeDomainData(data);
        let sum = 0; for (let i = 0; i < data.length; i += 4) { const v = (data[i] - 128) / 128; sum += v * v; }
        return clamp(Math.sqrt(sum / (data.length / 4)) * 4, 0, 1);
      });
      watchSilentMic(an);
      watchSound(an);
      return true;
    } catch (err) {
      return err && (err.name === 'NotAllowedError' || err.name === 'SecurityError') ? 'denied' : false;
    }
  }

  // A microphone the system won't let this browser use (on a Mac, System Settings > Privacy & Security > Microphone)
  // still opens, but every sample is exactly zero, where a working one always picks up some noise. Then neither the
  // browser's speech input nor the bridge's recording can hear anything, so a note says how to allow it. Checked over
  // two seconds once the audio is running (it starts at the page's first tap), once per page.
  function watchSilentMic(an) {
    const buf = new Float32Array(an.fftSize);
    let checks = 0, heard = false;
    const look = () => {
      if (!audioCtx || micStream === null) return;
      if (audioCtx.state !== 'running') { audioCtx.addEventListener('statechange', look, { once: true }); return; }
      an.getFloatTimeDomainData(buf);
      for (let i = 0; i < buf.length && !heard; i++) if (buf[i] !== 0) heard = true;
      if (heard) return;
      if (++checks < 20) { setTimeout(look, 100); return; }
      const mac = /mac/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');
      const where = mac ? 'System Settings > Privacy & Security > Microphone' : 'your system’s privacy settings';
      const browser = isBrave ? 'Brave' : /Edg\//.test(navigator.userAgent) ? 'Edge' : /Chrome\//.test(navigator.userAgent) ? 'Chrome' : 'this browser';
      console.warn(`[voice-chat] the microphone gives only silence: the system isn't letting ${browser} use it (${where})`);
      ui.note(`${browser} gets only silence from the microphone. Turn on ${browser} in ${where}, then quit and reopen ${browser}. You can type to ${shownName()} meanwhile.`, 20000);
      ui.showInput();
    };
    look();
  }

  // The settings panel's choices are remembered in this browser and win over data-voice / data-voice-mode.
  // voice-chat:pool, the voices turned on (setVoicePool), replaced voice-chat:voice, one chosen browser voice, which
  // becomes a pool of that one voice. data-voice names a voice to start with until one is chosen here.
  const VOICE_KEY = 'voice-chat:voice', MODE_KEY = 'voice-chat:voice-mode', POOL_KEY = 'voice-chat:pool';
  let voiceMode = VOICE_MODES.includes(cfg.voiceMode) ? cfg.voiceMode : 'response';
  let currentURI = '', voicePool = null;
  try {
    const m = localStorage.getItem(MODE_KEY), v = localStorage.getItem(VOICE_KEY), p = JSON.parse(localStorage.getItem(POOL_KEY) || 'null');
    if (VOICE_MODES.includes(m)) voiceMode = m;
    if (Array.isArray(p)) voicePool = p.filter((id) => typeof id === 'string').slice(0, 40);
    else if (v && v !== 'random' && m === 'chosen') voicePool = [`browser:${v}`];
  } catch (e) { /* storage blocked */ }
  if (voiceMode === 'chosen') voiceMode = 'response';
  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ } }

  // The site's passphrase, when its Worker asks for one (TEAM_PASSPHRASE): kept in this browser for every tab on the site.
  // The team's passphrase (shared/passphrase.js) is traded once for a cookie that page scripts can't read, so it isn't
  // kept in this browser. Only where that cookie can't be used (the local bridge, or a browser that blocks it for
  // another site) is it held in memory for this page, and sent as a header.
  const PASS_KEY = 'team-passphrase'; // where older versions kept it in plain text: traded for the cookie, then removed
  const PASS_SET_KEY = 'team-passphrase-set'; // "1" once this browser has the cookie (not the passphrase)
  const viaBridge = !ds.endpoint && isLocal && location.port !== bridgePort;
  const passphraseURL = (() => {
    try { return viaBridge ? '' : new URL('/api/team-passphrase', new URL(cfg.endpoint, location.href)).href; } catch (e) { return ''; }
  })();
  let passInMemory = '';
  let passJustTraded = false; // traded for the cookie, with no reply since to show the cookie works
  let passCookieFailed = false; // traded, yet refused: this browser doesn't send the cookie here
  let lockedText = ''; // the question that waited for the passphrase
  function passphrase() { return passInMemory; }
  function hasPassphrase() {
    if (passInMemory) return true;
    try { return localStorage.getItem(PASS_SET_KEY) === '1'; } catch (e) { return false; }
  }
  async function tradePassphrase(value) {
    if (!passphraseURL) return false;
    try {
      const res = await fetch(passphraseURL, { method: 'POST', credentials: 'include',
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ passphrase: value }) });
      return res.status === 204;
    } catch (e) { return false; }
  }
  async function submitPassphrase(value) {
    const cookie = !passCookieFailed && await tradePassphrase(value);
    passInMemory = cookie ? '' : value;
    passJustTraded = cookie;
    if (cookie) store(PASS_SET_KEY, '1');
    showAccess();
  }
  function forgetPassphrase() {
    passInMemory = ''; passJustTraded = false;
    try { localStorage.removeItem(PASS_SET_KEY); } catch (e) { /* storage blocked */ }
    showAccess();
  }
  // A passphrase an older version left in plain text: trade it for the cookie and remove it.
  (() => {
    let old = '';
    try { old = localStorage.getItem(PASS_KEY) || ''; localStorage.removeItem(PASS_KEY); } catch (e) { /* storage blocked */ }
    if (old) submitPassphrase(old);
  })();

  // The visitor's own AI key from the /keys page (keys/key-manager.js), for when the site's keys can't answer. If one
  // fails, the next saved one is tried. That page keeps keys in localStorage "settings_api-keys", either plain or encrypted with an AES key it keeps
  // in IndexedDB ("km-store"). "rsa:" ones only the server can read, so they're sent as they are.
  const KEYS_PAGE = (scriptOrigin === location.origin ? '' : scriptOrigin) + '/keys/'; // on the site this script came from
  const KEY_PHRASES = ['Please enter your LLM Key', 'Get Started', 'One Big Adventure']; // floated as Large Words while a key is needed
  // The /keys page's provider ids that can hold a conversation (worker/voice-chat-api.js OWN_PROVIDERS), in order.
  const OWN_LABEL = { anthropic: 'Claude', google: 'Gemini', openai: 'OpenAI', xai: 'xAI', groq: 'Groq', perplexity: 'Perplexity', pollinations: 'Pollinations' };
  let ownKey = null;              // { name, key } while this page answers with the visitor's own key
  const failedOwnKeys = new Set(); // saved keys that already failed, so they aren't tried again until changed

  // The Agent section's access line: the visitor's own key while one answers, else the Team Passkey (the passphrase).
  function showAccess() {
    if (ownKey) ui.setAccess(`Access: your ${OWN_LABEL[ownKey.name]} key from the Keys page`, true);
    else if (hasPassphrase()) ui.setAccess('Access: Team Passkey', true);
    else ui.setAccess('Access: no Team Passkey or agent key yet', false);
  }
  // Signoff Agent: removes the key in use from this browser (as the Keys page does), else the Team Passkey's cookie.
  async function signoff() {
    if (ownKey) {
      const { name } = ownKey;
      ownKey = null;
      if (window.KeyManager && typeof window.KeyManager.remove === 'function') window.KeyManager.remove(name);
      else {
        try {
          const saved = JSON.parse(localStorage.getItem('settings_api-keys') || '{}');
          delete saved[name];
          localStorage.setItem('settings_api-keys', JSON.stringify(saved));
        } catch (e) { /* storage blocked */ }
      }
      ui.note(`Signed off. Your ${OWN_LABEL[name]} key is removed from this browser.`, 8000);
    } else if (hasPassphrase()) {
      forgetPassphrase();
      if (passphraseURL) await fetch(passphraseURL, { method: 'DELETE', credentials: 'include' }).catch(() => {});
      ui.note('Signed off. The Team Passkey is removed from this browser.', 8000);
    }
    showAccess();
  }
  // names: the /keys page ids to look for, in order (the conversation's by default, OWN_LABEL).
  async function savedKey(names = Object.keys(OWN_LABEL)) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem('settings_api-keys') || '{}'); } catch (e) { return null; }
    for (const name of names) {
      const v = saved && saved[name];
      if (typeof v !== 'string' || !v) continue;
      const key = !v.startsWith('rsa:') && /^[A-Za-z0-9+/]+=*:[A-Za-z0-9+/]+=*$/.test(v) ? await decryptSavedKey(v).catch(() => '') : v;
      if (key && !failedOwnKeys.has(key)) return { name, key };
    }
    return null;
  }
  function decryptSavedKey(v) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('km-store', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('keys'); // as key-manager.js opens it
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result, get = db.transaction('keys', 'readonly').objectStore('keys').get('browser-key');
        get.onerror = () => { db.close(); reject(get.error); };
        get.onsuccess = () => { db.close(); if (get.result) resolve(get.result); else reject(new Error('No browser key')); };
      };
    }).then((cryptoKey) => {
      const [iv, data] = v.split(':').map((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv }, cryptoKey, data);
    }).then((plain) => new TextDecoder().decode(plain));
  }

  // "Set My Keys", the button among the Large Words while a key is needed, opens the /keys page's list of keys
  // (keys/key-manager.js, its providers.js and style.css, loaded the first time) on the left of this page, with the words
  // blurred behind it. A page can hold it in its own column, after an element marked data-keys-after (project/goals: its
  // #left-panel, with the tabs, whose content steps aside, goals.css). Elsewhere it's laid over the target's left 2/3,
  // lined up as project/goals' #goalsMain is.
  let keysPanel = null;
  const loadScriptOnce = (src, loaded) => (loaded() ? Promise.resolve() : new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`The Keys page’s ${src.split('/').pop()} didn’t load.`));
    document.head.appendChild(s);
  }));
  function addKeysStyles() {
    if (!document.querySelector(`link[href="${KEYS_PAGE}style.css"]`)) {
      document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: KEYS_PAGE + 'style.css' }));
    }
    if (document.getElementById('voice-chat-keys-style')) return;
    const style = document.createElement('style');
    style.id = 'voice-chat-keys-style';
    style.textContent = `
      .voice-chat-keys { box-sizing: border-box; padding: 16px 18px 20px; border-radius: 12px; overflow: auto;
        background: var(--key-bg, #fff); color: var(--key-text, #111827); font-family: var(--key-font, system-ui, sans-serif);
        box-shadow: 0 12px 48px rgba(0, 0, 0, .35); }
      .voice-chat-keys.over { position: absolute; z-index: 2147482000; top: 24px; max-height: calc(100% - 96px);
        left: max(16px, calc((100% - 1120px) / 2 + 16px)); width: calc((min(100%, 1120px) - 32px) * 2 / 3); }
      body > .voice-chat-keys.over { position: fixed; top: 80px; max-height: calc(100vh - 160px); }
      .voice-chat-keys.inpage { margin-bottom: var(--gap, 16px); }
      @media (max-width: 700px) { .voice-chat-keys.over { width: calc(100% - 32px); } }
      .voice-chat-keys-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
      .voice-chat-keys-head h2 { margin: 0; padding: 0; border: 0; font-size: 22px; font-weight: 650; line-height: 1.25; color: inherit; }
      .voice-chat-keys-head p { margin: 4px 0 0; font-size: 14px; color: var(--key-text-muted, #6b7280); }
      .voice-chat-keys-close { flex: none; width: 34px; height: 34px; border: 1px solid var(--key-border, #e5e7eb); border-radius: 50%;
        background: var(--key-bg-subtle, #f9fafb); color: inherit; font-size: 20px; line-height: 1; cursor: pointer; }
      .voice-chat-keys-close:hover { background: var(--key-bg-hover, #f3f4f6); }`;
    document.head.appendChild(style);
  }
  async function openKeysPanel() {
    if (keysPanel) { keysPanel.querySelector('.voice-chat-keys-close').focus(); return; }
    const after = document.querySelector('[data-keys-after]');
    const panel = keysPanel = document.createElement('section');
    panel.className = 'voice-chat-keys ' + (after ? 'inpage' : 'over');
    panel.setAttribute('aria-label', 'Set My Keys');
    panel.innerHTML = `
      <div class="voice-chat-keys-head">
        <div><h2>Set My Keys</h2><p>Add an AI key (Claude, Gemini, OpenAI and others) to talk here. Your keys stay in this browser.</p></div>
        <button type="button" class="voice-chat-keys-close" aria-label="Close" title="Close">×</button>
      </div>
      <div class="voice-chat-keys-list">Loading…</div>`;
    const close = panel.querySelector('.voice-chat-keys-close'), list = panel.querySelector('.voice-chat-keys-list');
    close.addEventListener('click', closeKeysPanel);
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeKeysPanel(); } });
    addKeysStyles();
    if (after) after.after(panel); else host.appendChild(panel);
    wordField.setBlur(true);
    close.focus({ preventScroll: true });
    // Once the page has made room for it (project/goals raises its column), and only when it's out of view.
    if (after) setTimeout(() => {
      const r = panel.getBoundingClientRect();
      if (r.top < 0 || r.top > innerHeight - 160) window.scrollBy({ top: r.top - innerHeight * 0.3, behavior: reducedMotion ? 'auto' : 'smooth' });
    }, 350);
    try {
      await loadScriptOnce(KEYS_PAGE + 'providers.js', () => window.KeyManagerProviders);
      await loadScriptOnce(KEYS_PAGE + 'key-manager.js', () => window.KeyManager);
      if (keysPanel !== panel) return; // closed while loading
      window.KeyManager.migrateFromLegacy();
      window.KeyManager.init(list);
    } catch (e) {
      list.textContent = `${e.message} Add your key on the Keys page (${KEYS_PAGE}) instead.`;
    }
  }
  // Once a key that can talk here is saved, the words asking for one go.
  async function closeKeysPanel() {
    if (!keysPanel) return;
    keysPanel.remove();
    keysPanel = null;
    wordField.setBlur(false);
    setHashEdits(hashEdits().filter((e) => e !== 'keys'));
    const own = await savedKey();
    if (own) {
      wordField.clear();
      ui.note(`Your ${OWN_LABEL[own.name]} key is set. Ask again to talk with it.`, 8000);
    }
  }
  // edit=keys in the page's hash (edit is a comma-separated list, e.g. #edit=keys) opens the keys panel too, once the
  // page has loaded, so a page's own place for it (data-keys-after) is in place. Closing the panel takes keys out of the list, without
  // a history entry (localsite's goHashQuiet() when it's loaded).
  function hashEdits() {
    const m = location.hash.match(/[#&]edit=([^&]*)/);
    return m ? decodeURIComponent(m[1]).split(',').map((e) => e.trim().toLowerCase()).filter(Boolean) : [];
  }
  function setHashEdits(list) {
    if (hashEdits().join(',') === list.join(',')) return;
    if (typeof window.goHashQuiet === 'function') return window.goHashQuiet(list.length ? { edit: list.join(',') } : {}, list.length ? [] : ['edit']);
    const rest = location.hash.slice(1).split('&').filter((p) => p && !p.startsWith('edit='));
    if (list.length) rest.push('edit=' + list.join(','));
    history.replaceState(history.state, '', location.pathname + location.search + (rest.length ? '#' + rest.join('&') : ''));
  }
  const keysFromHash = () => { if (hashEdits().includes('keys') && !keysPanel) openKeysPanel(); };
  // Set My Keys (the Large Words' button, the settings panel's Keys): edit=keys in the hash, and the keys panel.
  function setMyKeys() { if (!hashEdits().includes('keys')) setHashEdits([...hashEdits(), 'keys']); openKeysPanel(); }
  if (document.readyState === 'complete') setTimeout(keysFromHash);
  else window.addEventListener('load', () => setTimeout(keysFromHash));
  window.addEventListener('hashchange', keysFromHash);
  ui.setVoiceMode(voiceMode);

  // Text Output, also in the settings panel: which kinds of text show (data-text-output, then this browser's choices).
  // Important Text and Precise Word Sets each add rules to Claude's prompt (shared/voice-prompt.js), so they're asked for only when on.
  const TEXT_KEY = 'voice-chat:text-output', TEXT_KINDS = ['conversation', 'important', 'align', 'words', 'sets'];
  const textOut = (() => {
    const on = ds.textOutput === undefined ? ['conversation', 'align', 'words', 'sets'] : ds.textOutput.toLowerCase().split(/[\s,]+/);
    return Object.fromEntries(TEXT_KINDS.map((k) => [k, on.includes(k)]));
  })();
  try {
    const saved = JSON.parse(localStorage.getItem(TEXT_KEY) || 'null');
    if (saved) TEXT_KINDS.forEach((k) => { if (typeof saved[k] === 'boolean') textOut[k] = saved[k]; });
  } catch (e) { /* storage blocked or unreadable */ }
  function applyTextOutput() {
    ui.setTextOutput(textOut, !!wordField.off);
    wordField.setEnabled(textOut.words);
  }
  applyTextOutput();

  // Speech to text through the bridge (bridgeRec, below): what the bridge offers (transcriber, from .../status: { name,
  // model, local }), whether it's listening that way now, and whether the browser's own recognition has failed here.
  let transcriber = null, viaBridgeStt = false, srBroken = false, srMisses = 0;
  let sttSwitch = ''; // why and when Automatic handed over to the bridge, shown highlighted at Speech to Text
  const bridgeSttReady = () => !!transcriber && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const wakeByVoice = () => (viaBridgeStt ? !!(transcriber && transcriber.local) : !!SR);

  // Listening, also in the settings panel (the header's notes): remembered in this browser.
  const LISTEN_KEY = 'voice-chat:listening';
  const listenOpt = { overlap: true, endPause: 800, micBack: 250, stt: 'auto', headphones: false, echoFilter: false };
  try {
    const saved = JSON.parse(localStorage.getItem(LISTEN_KEY) || 'null');
    if (saved) Object.keys(listenOpt).forEach((k) => { if (typeof saved[k] === typeof listenOpt[k]) listenOpt[k] = saved[k]; });
    if (saved && saved.micBack === 700) listenOpt.micBack = 250; // 0.7 seconds was the default, saved with any other choice here
  } catch (e) { /* storage blocked or unreadable */ }
  if (!['auto', 'browser', 'bridge'].includes(listenOpt.stt)) listenOpt.stt = 'auto';
  const showListening = () => ui.setListening(listenOpt, !SR, transcriber, viaBridgeStt, viaBridgeStt ? sttSwitch : '');
  showListening();

  wordField.setCovers(ui.boxes);
  wordField.setPick(ui.addInput);

  function englishVoices() { return tts ? rankVoices(tts.getVoices().filter((v) => /^en/i.test(v.lang || ''))) : []; }

  // --- voices: the browser's own (speechSynthesis), and natural ones from the bridge or Worker (.../voices,
  // shared/tts/index.js): Kokoro, Aura, Grok, ElevenLabs, OpenAI, Google, and Kokoro in this browser (kokoro-web,
  // js/voice-kokoro.js). Each has an id, "source:voice" ("kokoro:af_heart", "browser:<voiceURI>"). The pool is the voices
  // turned on, below a Talk Circle or in the ⚙ panel's Voices: one speaks every reply, and several take turns
  // (voiceMode). Until a pool is chosen, it's data-voice's voice, else the default source's first voice (Kokoro on the
  // bridge, Aura on the Worker), else the browser's best, changing with each reply as before. A voice that can't speak
  // (no key, out of credits, offline) hands its sentence to the best browser voice, with a note saying why, once.
  const VOICES_URL = cfg.endpoint.replace(/\/?$/, '/voices'), SPEAK_URL = cfg.endpoint.replace(/\/?$/, '/speak');
  const OWN_VOICE_KEYS = ['xai', 'elevenlabs', 'openai', 'google-tts']; // /keys page ids a voice source can use
  const SERVER_WAIT_MS = 9000; // a server voice not playing by then hands that sentence to the browser's voice
  // Kokoro in a browser without WebGPU takes about twice a sentence's length to make it (js/voice-kokoro.js), so it's given longer.
  const waitFor = (v) => (v.inBrowser && kokoroWebSlow ? 30000 : SERVER_WAIT_MS);
  const kokoroWebSupported = typeof Worker === 'function' && typeof WebAssembly === 'object' && 'caches' in window && window.isSecureContext;
  let voiceSources = [], defaultSource = 'browser', kokoroInstall = '', voicesReady = null;
  const failedSources = new Map(), failCounts = new Map(), notedSources = new Set(); // source → why it can't speak on this page
  const moduleURL = (name) => { try { return new URL(name, script.src).href; } catch (e) { return `/engine/js/${name}`; } };

  function loadVoices() {
    if (voicesReady) return voicesReady;
    voicesReady = (async () => {
      let own = [];
      try { const saved = JSON.parse(localStorage.getItem('settings_api-keys') || '{}'); own = OWN_VOICE_KEYS.filter((n) => typeof saved[n] === 'string' && saved[n]); } catch (e) { /* none */ }
      // The bridge starts loading Kokoro's model now when it's likely to speak (about 12 seconds the first time).
      const warm = viaBridge && (!voicePool || !voicePool.length || voicePool.some((id) => id.startsWith('kokoro:')));
      try {
        const res = await fetch(`${VOICES_URL}?own=${own.join(',')}${warm ? '&warm=kokoro' : ''}`, { cache: 'no-store', credentials: viaBridge ? 'same-origin' : 'include' });
        if (!res.ok) throw new Error(String(res.status));
        const j = await res.json();
        voiceSources = (Array.isArray(j.sources) ? j.sources : []).filter((src) => !(src.browser && (!kokoroWebSupported || j.sources.some((o) => o.id === 'kokoro' && o.voices))));
        defaultSource = j.defaultSource || 'browser';
        kokoroInstall = j.install || '';
      } catch (e) { voiceSources = []; } // an older server, or none: the browser's voices
      try { kokoroWebState = localStorage.getItem('voice-chat:kokoro') === 'agreed' ? 'agreed' : ''; } catch (e) { /* storage blocked */ }
      curVoice = null;
      pickVoice();
    })();
    return voicesReady;
  }

  function browserVoice(v) {
    return { id: `browser:${v.voiceURI}`, voiceId: v.voiceURI, name: shortVoiceName(v).replace(/\s*\(.*$/, ''), source: 'browser', label: 'Browser', lang: v.lang, browser: v, tier: voiceTier(v) };
  }
  const serverVoices = () => voiceSources.flatMap((src) => (src.voices || []).map((v) => ({ ...v, id: `${src.id}:${v.id}`, voiceId: v.id, source: src.id, label: src.label, inBrowser: !!src.browser })));
  const allVoices = () => serverVoices().concat(englishVoices().map(browserVoice));
  const voiceById = (id) => allVoices().find((v) => v.id === id) || null;
  const shownVoice = (v) => (v ? (v.source === 'browser' ? v.name : `${v.name} (${v.label})`) : '');
  function poolIds() {
    if (voicePool) return voicePool;
    if (cfg.voice) {
      const n = cfg.voice.toLowerCase();
      const v = allVoices().find((x) => x.name.toLowerCase() === n || (x.browser && x.browser.name.toLowerCase().includes(n)));
      if (v) return [v.id];
    }
    const src = voiceSources.find((x) => x.id === defaultSource && x.voices && x.voices.length);
    return src ? [`${src.id}:${src.voices[0].id}`] : [];
  }
  // A voice that can speak now: a server one whose source hasn't failed here, and Kokoro in this browser once agreed to.
  const usableVoice = (v) => !!v && (v.source === 'browser' || (!failedSources.has(v.source) && (!v.inBrowser || kokoroWebState === 'agreed' || kokoroWebState === 'ready')));
  const suitsStyle = (v, style) => v.style === style || (v.browser && (VOICE_STYLES[style] || []).some((n) => shortVoiceName(v.browser).toLowerCase().startsWith(n.toLowerCase())));
  function bestBrowserVoice(lang) {
    const vs = tts ? tts.getVoices() : [];
    const l = String(lang || cfg.lang).toLowerCase().slice(0, 2);
    return rankVoices(vs.filter((v) => v.lang && v.lang.toLowerCase().startsWith(l)))[0] || englishVoices()[0] || null;
  }
  function useVoice(v) {
    curVoice = v;
    voice = v.browser || bestBrowserVoice(v.lang); // a server voice's sentences fall back to this one
    if (v.browser) currentURI = v.browser.voiceURI;
    ui.setVoiceInfo(voiceMode, shownVoice(v), poolIds().length);
  }

  // For Claude's prompt (shared/voice-prompt.js voiceRules): the voice speaking now, the voices on, and whether Claude
  // picks the next one (its header's speaker, as "George (Kokoro)").
  function voiceContext() {
    const desc = (v) => v && { name: v.name, label: v.label, lang: v.lang, gender: v.gender || '', style: v.style || '' };
    const on = poolIds().map(voiceById).filter(usableVoice);
    return { now: desc(curVoice), on: on.map(desc), choose: voiceMode === 'response' && on.length > 1 };
  }
  function speakerVoice(name) {
    name = String(name || '').trim().toLowerCase();
    if (!name) return null;
    const on = poolIds().map(voiceById).filter(usableVoice);
    const full = (v) => (v.source === 'browser' ? v.name : `${v.name} (${v.label})`).toLowerCase();
    const named = on.filter((v) => v.name.toLowerCase() === name.replace(/\s*\(.*$/, ''));
    return on.find((v) => full(v) === name) || (named.length === 1 ? named[0] : null);
  }

  // The next voice: from the pool, the one suiting the reply's style (from Claude's mood header), never the one just
  // used; with none on, a new top browser voice, the style narrowing it to voices that suit the reply.
  function rollVoice(style) {
    const pool = poolIds().map(voiceById).filter(usableVoice);
    if (pool.length) {
      const fresh = pool.filter((v) => !curVoice || v.id !== curVoice.id);
      const suits = style ? fresh.filter((v) => suitsStyle(v, String(style).toLowerCase())) : [];
      const list = suits.length ? suits : fresh.length ? fresh : pool;
      return useVoice(list[Math.floor(Math.random() * list.length)]);
    }
    const english = englishVoices();
    const fresh = (list) => list.filter((v) => v.voiceURI !== currentURI);
    const best = english.filter((v) => voiceTier(v) === 0);
    const top = best.length >= 3 ? best : english.filter((v) => voiceTier(v) <= 1).concat(english.slice(0, 5));
    let list = [];
    const names = style && VOICE_STYLES[String(style).toLowerCase()];
    if (names) {
      const suits = english.filter((v) => voiceTier(v) <= 2 && names.some((n) => shortVoiceName(v).toLowerCase().startsWith(n.toLowerCase())));
      const floor = suits.length ? Math.max(voiceTier(suits[0]), 1) : 0; // english is ranked, so suits[0] is the best match
      list = fresh(suits.filter((v) => voiceTier(v) <= floor));
      if (!list.length) list = fresh(suits); // a fitting standard voice beats an unfitting premium one
    }
    if (!list.length) list = fresh(top);
    if (!list.length) list = top;
    const v = list[Math.floor(Math.random() * list.length)] || bestBrowserVoice();
    if (v) useVoice(browserVoice(v));
  }

  // Keeps the voice speaking now when it's still on, else picks one; shows the voices in the ⚙ panel.
  function pickVoice() {
    if (tts) ui.setVoices(englishVoices());
    const ids = poolIds();
    if (!curVoice || (ids.length ? !ids.includes(curVoice.id) : curVoice.source !== 'browser') || !usableVoice(curVoice)) rollVoice();
    showVoices();
  }

  // The ⚙ panel's Voices, by source, and the event the Talk Circle's buttons follow.
  function showVoices() {
    const on = new Set(poolIds());
    const item = (v) => ({ id: v.id, name: v.name, note: v.note || voiceLabel(v.browser || { name: v.name, lang: v.lang || 'en-US' }), on: on.has(v.id), failed: failedSources.get(v.source) || '' });
    const groups = voiceSources.map((src) => {
      const g = { title: src.label, note: src.browser ? 'in this browser' : src.local ? 'on this computer' : src.id === 'aura' ? 'Deepgram, on Cloudflare' : '', voices: (src.voices || []).map((v) => item({ ...v, id: `${src.id}:${v.id}`, source: src.id })) };
      if (src.browser) {
        g.detail = kokoroInstall ? `Faster from the bridge: ${kokoroInstall}` : 'A one-time download of 115 to 350 MB, after you agree.';
        if (kokoroWebState === 'agreed' || kokoroWebState === 'ready') g.remove = 'Remove Kokoro files';
      }
      return g;
    }).filter((g) => g.voices.length);
    const browserTop = englishVoices().filter((v) => voiceTier(v) <= 1).slice(0, 8).map(browserVoice);
    const browserOn = [...on].filter((id) => id.startsWith('browser:') && !browserTop.some((v) => v.id === id)).map(voiceById).filter(Boolean);
    if (browserTop.length + browserOn.length) groups.push({ title: 'Browser', note: 'built in', voices: browserTop.concat(browserOn).map(item) });
    // Sources needing a key, in one line: a key from the Keys page adds their voices.
    const keyed = voiceSources.filter((src) => src.needsKey && !src.voices).map((src) => src.name);
    if (keyed.length) groups.push({ title: 'With an audio key', voices: [], keys: true,
      detail: `${keyed.length > 1 ? `${keyed.slice(0, -1).join(', ')} and ${keyed[keyed.length - 1]}` : keyed[0]} voices, with your own key from the Keys page.` });
    ui.setVoiceGroups(groups);
    ui.setVoiceMode(voiceMode);
    ui.setVoiceInfo(voiceMode, shownVoice(curVoice), on.size);
    emit('voices', { choices: voiceChoices(), pool: [...on] });
    registerVoiceTool();
  }

  // set_voices, a page action (localsite.js registerPageTool, else window.pageTools; run from an action tag in Claude's
  // reply): turns voices on or off by name, as the ⚙ panel's Voices do. Its names are the panel's voices that can speak
  // here, "Name (Source)", registered again whenever they or the ones on change.
  function registerVoiceTool() {
    const on = poolIds();
    const list = serverVoices().filter(usableVoice)
      .concat(englishVoices().filter((v) => voiceTier(v) <= 1).slice(0, 8).map(browserVoice))
      .concat(on.filter((id) => id.startsWith('browser:')).map(voiceById).filter(Boolean));
    const voices = [...new Map(list.map((v) => [v.id, v])).values()].slice(0, 80);
    if (!voices.length) return;
    const named = (v) => `${v.name} (${v.label || 'Browser'})`;
    const names = voices.map(named);
    const onNow = on.map(voiceById).filter(Boolean).map(named);
    let description = `Turns the voices that speak your replies on or off, as the person asks ("Use Bella", "Add a British voice", "Just George", "Turn off Eve"). Several can be on, taking turns. Your next sentences are in the new voice. On now: ${onNow.join(', ') || 'none'}.`;
    for (const v of voices) {
      const line = v.note ? ` ${named(v)}: ${v.note}.` : '';
      if (line && description.length + line.length < 1450) description += line;
    }
    const register = typeof window.registerPageTool === 'function' ? window.registerPageTool
      : (t) => { window.pageTools = (Array.isArray(window.pageTools) ? window.pageTools : []).filter((x) => x.name !== t.name).concat(t); };
    register({
      name: 'set_voices',
      description,
      inputSchema: {
        type: 'object',
        properties: {
          on: { type: 'array', items: { type: 'string', enum: names }, description: 'Voices to turn on' },
          off: { type: 'array', items: { type: 'string', enum: names }, description: 'Voices to turn off' },
          only: { type: 'boolean', description: 'true: the voices in on become the only ones on' },
        },
        additionalProperties: false,
      },
      execute: async (input = {}) => {
        const find = (n) => {
          const s = String(n).trim().toLowerCase();
          return voices.find((v) => named(v).toLowerCase() === s) || voices.find((v) => v.name.toLowerCase() === s);
        };
        const ids = (list) => (Array.isArray(list) ? list : list ? [list] : []).map((n) => {
          const v = find(n);
          if (!v) throw new Error(`Unknown voice "${n}". Use one of: ${names.join(', ')}`);
          return v.id;
        });
        const turnOn = ids(input.on), turnOff = ids(input.off), before = poolIds();
        const pool = input.only ? turnOn : before.filter((id) => !turnOff.includes(id)).concat(turnOn.filter((id) => !before.includes(id)));
        await setVoicePool(pool);
        const now = poolIds().map(voiceById).filter(Boolean).map(named);
        return now.length ? `Voices on now: ${now.join(', ')}.` : 'No voices are on, so the browser’s best voices take turns.';
      },
    });
  }

  // 2 to 10 quality voices for the buttons below a Talk Circle: the default source's best, a couple from each other
  // source, Kokoro in the browser, the browser's best Premium, Enhanced, Natural or Google voices, and any others on.
  function voiceChoices(max = 10) {
    const on = new Set(poolIds()), out = [];
    const add = (v) => { if (v && out.length < max && !out.some((x) => x.id === v.id)) out.push(v); };
    const server = serverVoices();
    server.filter((v) => v.source === defaultSource).slice(0, 4).forEach(add);
    voiceSources.filter((src) => src.id !== defaultSource && src.voices).forEach((src) => server.filter((v) => v.source === src.id).slice(0, 2).forEach(add));
    englishVoices().filter((v) => voiceTier(v) <= 1).slice(0, 2).map(browserVoice).forEach(add);
    [...on].map(voiceById).forEach(add);
    return out.map((v) => ({ id: v.id, name: v.name, label: v.label, source: v.source, lang: v.lang, note: v.note || '', on: on.has(v.id), failed: failedSources.get(v.source) || '' }));
  }

  // Turns voices on (the pool), and greets with the one just turned on. Kokoro in this browser asks first (its download).
  async function setVoicePool(ids, greet = true) {
    await loadVoices();
    ids = [...new Set((Array.isArray(ids) ? ids : [ids]).map(String))].filter((id) => voiceById(id)).slice(0, 40);
    const before = new Set(poolIds());
    const added = ids.filter((id) => !before.has(id));
    for (const id of added) {
      const v = voiceById(id);
      failedSources.delete(v.source); failCounts.delete(v.source); notedSources.delete(v.source); // chosen again, so it gets another try
      if (v.inBrowser && !(await kokoroWebReady(true))) ids = ids.filter((x) => x !== id);
    }
    voicePool = ids;
    store(POOL_KEY, JSON.stringify(ids));
    const last = voiceById(added.filter((id) => ids.includes(id)).pop());
    if (last) useVoice(last); else if (!curVoice || !ids.includes(curVoice.id)) { curVoice = null; rollVoice(); }
    showVoices();
    if (last && greet) previewVoice(last);
  }
  function toggleVoice(id, on) {
    const ids = poolIds().slice(), i = ids.indexOf(id);
    if (on === undefined) on = i < 0;
    if (on && i < 0) ids.push(id);
    if (!on && i >= 0) ids.splice(i, 1);
    return setVoicePool(ids);
  }

  // A greeting in that voice, from the talk circle's voice buttons and the ⚙ panel's Voices, but not over a reply.
  // While listening, the mic is held during it (as while Claude speaks), so the recogniser doesn't take it as something you said.
  const GREET_HOLD_MS = 10000; // the longest the mic stays held, and the voice highlighted, for a greeting that never ends
  let greetSeq = 0; // the latest greeting, the only one that lets the mic go
  async function previewVoice(v) {
    v = v || curVoice;
    if (!v || !(mode === 'off' || mode === 'wake' || mode === 'error' || mode === 'listening')) return;
    const text = greetingFor(v);
    if (tts) tts.cancel();
    if (player) player.stop();
    const seq = ++greetSeq;
    let held = false, holdTimer;
    const hold = () => {
      holdTimer = setTimeout(release, GREET_HOLD_MS);
      speakerNow(v.id);
      if (mode !== 'listening') return;
      held = true; micHold(true); echoSpoken(text);
    };
    function release() {
      clearTimeout(holdTimer);
      if (held && seq === greetSeq && mode === 'listening') micHold(false);
      held = false;
      if (seq === greetSeq && mode !== 'thinking' && mode !== 'speaking') speakerNow('');
    }
    if (v.source !== 'browser') {
      if (!usableVoice(v)) return voiceFailed(v, { error: failedSources.get(v.source) || 'it isn’t ready yet' }, true);
      const p = await audioPlayer().catch(() => null);
      if (!p || mode === 'thinking' || mode === 'speaking') return;
      if (seq !== greetSeq) return; // another voice was picked while the player loaded
      hold();
      const u = p.speak(text, (signal) => fetchSpeech(v, text, signal), `${v.id}|${text}`);
      u.addEventListener('end', release);
      u.addEventListener('error', (e) => { release(); voiceFailed(v, e, true); showVoices(); });
      return;
    }
    if (!tts || !v.browser) return;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v.browser; u.lang = v.browser.lang; u.rate = 1.02;
    u.onend = release; u.onerror = release;
    hold();
    tts.speak(u);
  }
  // Hears a voice (its greeting, as when it's turned on in the ⚙ panel) without changing which are on, from the Talk
  // Circle's agent circles. As in setVoicePool, one that failed gets another try, and Kokoro in this browser asks first.
  async function hearVoice(id) {
    await loadVoices();
    const v = voiceById(String(id));
    if (!v) return;
    failedSources.delete(v.source); failCounts.delete(v.source); notedSources.delete(v.source);
    if (v.inBrowser && !(await kokoroWebReady(true))) return;
    return previewVoice(v);
  }
  if (tts) { pickVoice(); tts.addEventListener && tts.addEventListener('voiceschanged', pickVoice); }

  // --- server voices: js/voice-audio.js plays them, imported the first time one speaks
  function audioPlayer() {
    if (!playerReady) playerReady = import(moduleURL('voice-audio.js')).then((m) => (player = m.createPlayer(serverAudio || new Audio())), (err) => { playerReady = null; throw err; });
    return playerReady;
  }
  // One sentence as { blob, words } from the bridge or Worker (.../speak), or from Kokoro in this browser.
  async function fetchSpeech(v, text, signal) {
    if (v.inBrowser) {
      if (kokoroWebState !== 'ready' && !(await kokoroWebReady(false))) {
        kokoroWebState = 'gone';
        throw Object.assign(new Error('Kokoro’s files are no longer in this browser. Turn a Kokoro voice on again to download them'), { needsKey: true });
      }
      const k = await kokoroModule();
      let timer;
      const slow = new Promise((resolve, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('Kokoro is still getting ready in this browser.'), { slow: true })), waitFor(v) - 500); });
      return Promise.race([k.speak(text, v.voiceId, signal), slow]).finally(() => clearTimeout(timer));
    }
    const src = voiceSources.find((x) => x.id === v.source);
    const own = src && src.needsKey && src.own ? await savedKey([src.own]) : null;
    const res = await fetch(SPEAK_URL, { method: 'POST', signal, credentials: viaBridge ? 'same-origin' : 'include',
      headers: { 'content-type': 'application/json',
        ...(own && { 'x-provider-name': own.name, 'x-provider-key': own.key }),
        ...(passphrase() && { 'x-team-passphrase': passphrase() }) },
      body: JSON.stringify({ source: v.source, voice: v.voiceId, text, lang: v.lang || cfg.lang }) });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw Object.assign(new Error(j.error || `${viaBridge ? 'The bridge' : 'The server'} answered ${res.status}.`), { status: res.status, passphrase: !!j.passphrase, needsKey: !!j.needsKey });
    }
    let words = null;
    try { words = JSON.parse(res.headers.get('x-voice-words') || 'null'); } catch (e) { /* estimated instead */ }
    return { blob: await res.blob(), words };
  }
  // Why a server voice didn't speak, said once per source. A missing key, a refusal or a second failure sets the
  // source aside for this page (until it's chosen again); a slow start only hands over that one sentence.
  function voiceFailed(v, err, always) {
    const why = String((err && (err.error || err.message)) || 'it didn’t answer').replace(/\.$/, '');
    if (err && err.error === 'not-allowed') return noteVoiceBlocked();
    if (!err || !err.slow) {
      const n = (failCounts.get(v.source) || 0) + 1;
      failCounts.set(v.source, n);
      if (n >= 2 || err.needsKey || err.passphrase || [401, 402, 403, 429, 501].includes(err.status)) failedSources.set(v.source, why);
    }
    if (always || !notedSources.has(v.source)) {
      notedSources.add(v.source);
      ui.note(`${v.label} couldn’t speak${always ? '' : ', so a browser voice is speaking instead'}: ${why}.`, 9000);
    }
    if (failedSources.has(v.source) && curVoice && curVoice.source === v.source) rollVoice();
  }
  function noteVoiceBlocked() {
    if (voiceBlockNoted) return;
    voiceBlockNoted = true;
    ui.note(`${isBrave ? 'Brave' : 'Your browser'} blocked ${shownName()}’s voice. Click anywhere on the page, or allow Autoplay for this site in the site settings (left of the address).`, 15000);
  }
  // The next sentence, fetched while this one plays.
  function prefetchNext() {
    const next = speakQueue[0], v = curVoice;
    if (!next || !player || !v || v.source === 'browser' || !usableVoice(v)) return;
    const text = unmark(next.text);
    player.prefetch(text, speechFetcher(v, text), `${v.id}|${text}`);
  }

  // A page's question, made ready to speak now in the voice that will say it (a server voice or Kokoro), so that
  // askAloud starts speaking it at once rather than waiting seconds for it, such as a trivia question during its clip's
  // lead, or before it's asked at all. Kept apart from the player's cache (the sentence playing and the next), so a
  // reply's sentences don't push it out, until it's spoken (speechFetcher) or PREPARED_MAX newer ones are made.
  // freeOnly: only in a voice with no fee for its use, Kokoro on this computer (the bridge's) or in this browser, for
  // a question that may never be asked.
  const prepared = new Map(); // `${voice id}|${text}` → Promise of { blob, words }
  const PREPARED_MAX = 4;
  const freeVoice = (v) => !!v && (v.inBrowser || !!voiceSources.find((x) => x.id === v.source)?.local);
  function prepareSpeech(text, { freeOnly = false } = {}) {
    const v = curVoice, spoken = unmark(String(text || '').trim());
    if (!spoken || !v || v.source === 'browser' || !usableVoice(v)) return;
    if (freeOnly && !freeVoice(v)) return;
    if (v.inBrowser && kokoroWebState !== 'ready') return; // Not loaded yet: fetchSpeech would load or ask for it
    const key = `${v.id}|${spoken}`;
    if (prepared.has(key)) return;
    const made = fetchSpeech(v, spoken);
    made.catch(() => { if (prepared.get(key) === made) prepared.delete(key); });
    prepared.set(key, made);
    while (prepared.size > PREPARED_MAX) prepared.delete(prepared.keys().next().value);
  }
  // How the player gets a sentence's speech: what prepareSpeech made for it, else fetched now.
  const speechFetcher = (v, text) => (signal) => {
    const key = `${v.id}|${text}`, made = prepared.get(key);
    if (!made) return fetchSpeech(v, text, signal);
    prepared.delete(key);
    return made.catch(() => fetchSpeech(v, text, signal));
  };

  // --- Kokoro in this browser (js/voice-kokoro.js): agreed to once in its dialog, which shows again if its files are gone.
  function kokoroModule() {
    if (!kokoroWeb) kokoroWeb = import(moduleURL('voice-kokoro.js')).catch((err) => { kokoroWeb = null; throw err; });
    return kokoroWeb;
  }
  // Whether Kokoro can speak here: its files cached (loaded now, in the background), or downloaded after the dialog when ask.
  async function kokoroWebReady(ask) {
    if (!kokoroWebSupported) return false;
    if (kokoroWebState === 'ready') return true;
    let k;
    try { k = await kokoroModule(); kokoroWebSlow = !!(await k.setup()).slow; } catch (e) { ui.note('Kokoro couldn’t load in this browser.', 8000); return false; }
    if (await k.cached()) { kokoroWebState = 'ready'; k.load().catch((err) => voiceFailed({ source: 'kokoro-web', label: 'Kokoro' }, err)); return true; }
    if (!ask) return false;
    const ok = await k.confirm({ name: 'Kokoro' });
    kokoroWebState = ok ? 'ready' : kokoroWebState === 'agreed' ? '' : 'declined';
    showVoices();
    return ok;
  }
  async function removeKokoroWeb() {
    const k = await kokoroModule().catch(() => null);
    if (k) await k.remove();
    kokoroWebState = '';
    const pool = poolIds().filter((id) => !id.startsWith('kokoro-web:'));
    voicePool = pool; store(POOL_KEY, JSON.stringify(pool));
    if (curVoice && curVoice.inBrowser) { curVoice = null; rollVoice(); }
    showVoices();
    ui.note('Kokoro’s files were removed from this browser.', 5000);
  }

  // --- speech recognition
  function startRecognition() {
    wantListening = true;
    if (!SR || recRunning || listenPaused || viaBridgeStt) return;
    if (!rec) {
      rec = new SR();
      rec.continuous = true; rec.interimResults = true; rec.lang = cfg.lang; rec.maxAlternatives = 1;
      rec.onstart = () => { recRunning = true; consumedUpTo = -1; echoResults.clear(); };
      rec.onresult = onResult;
      rec.onerror = (e) => {
        // "aborted" is this page stopping it, so it's only a debug line; "no-speech", which comes every few seconds in a
        // quiet room, is warned of once until something is heard again (onResult).
        const why = `[voice-chat] speech recognition error: ${e.error}${e.message ? ` (${e.message})` : ''} - ${REC_ERRORS[e.error] || 'unknown'}`;
        if (e.error === 'aborted') console.debug(why);
        else if (e.error !== 'no-speech' || !noSpeechWarned) console.warn(why);
        if (e.error === 'no-speech') noSpeechWarned = true;
        // Where the bridge can listen instead (Speech to Text: Automatic), a failing service hands over to it: one that isn't
        // allowed or doesn't know the language, one that can't be reached, or one that twice in a row reports silence after
        // the mic picked up sound (watchSound), where there's a mic level to tell. Local transcription also takes over a wake
        // phrase the browser never hears; cloud transcription waits for a conversation, so idle audio isn't sent to the cloud.
        const handOver = () => sttFailed(`${isBrave ? 'Brave' : 'This browser'}’s speech input isn’t hearing you`);
        if (e.error === 'service-not-allowed' || e.error === 'language-not-supported') { if (handOver()) return; }
        if (e.error === 'no-speech') {
          const missed = !micAn || soundMs >= SOUND_MS;
          soundMs = 0;
          const canHandOverSilence = mode === 'listening' || (mode === 'wake' && transcriber && transcriber.local);
          if (missed && canHandOverSilence && ++srMisses >= 2 && handOver()) return;
        }
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          wantListening = false; setMode('error'); ui.note('Microphone access was blocked. Allow it in the address bar, then tap the button. You can also type.', 12000, true); ui.showInput(); ui.openSettings();
        } else if (e.error === 'audio-capture') {
          wantListening = false; setMode('error'); ui.note('No microphone was found. Connect one, then tap the button. You can also type.', 12000); ui.showInput(); ui.openSettings();
        } else if (e.error === 'network') {
          // A few in a row with nothing heard means the speech service is unreachable, not a blip.
          if (++networkErrors >= 3 && handOver()) return;
          if (networkErrors >= 3) { wantListening = false; setMode('error'); ui.note(`Speech recognition can’t reach its service in this browser. Try Chrome, Edge or Safari, or type to ${shownName()} here.`, 12000); ui.showInput(); }
          else restartDelay = Math.min(8000, restartDelay * 2);
        }
      };
      rec.onend = () => {
        recRunning = false;
        if (wantListening && !micHeld && !listenPaused && !viaBridgeStt) {
          setTimeout(() => {
            if (wantListening && !recRunning && !micHeld && !listenPaused && !viaBridgeStt) {
              try { rec.start(); } catch (e) { /* already starting */ }
            }
          }, restartDelay);
        }
      };
    }
    try { rec.start(); } catch (e) { /* already running */ }
  }
  function stopRecognition() { wantListening = false; if (rec && recRunning) try { rec.abort(); } catch (e) { /* ignore */ } }

  // --- speech to text through the bridge, for a browser whose own speech input is missing (Brave, Firefox, iOS browsers
  // other than Safari) or isn't working (sttFailed). What you say is recorded from the mic (the mic level's stream), cut
  // into turns where you pause (End of Your Turn, at least BRIDGE_PAUSE) and posted a turn at a time to the bridge's
  // .../transcribe as a 16 kHz WAV, which it turns into text with whisper.cpp on this computer or a cloud service
  // (server/local-bridge.mjs). The text goes on as a spoken turn does. On the deployed site the Worker does the same with
  // Whisper on Cloudflare (worker/voice-chat-api.js, its AI binding), with the team passphrase or the visitor's own key.
  // Only where the bridge or Worker says it can (transcriber, from .../status). Speech to Text in the settings panel: Automatic (the
  // browser's own, and the bridge where that's missing or fails), Browser or Bridge.
  // It doesn't listen while Claude speaks or thinks, or for ECHO_TAIL after, since Claude's own voice isn't taken out of
  // it. Waiting for "Ok Claude" it listens only when the transcriber is on this computer; with a cloud service, a tap starts.
  const TRANSCRIBE_URL = cfg.endpoint.replace(/\/?$/, '/transcribe');
  const BRIDGE_PAUSE = 700, BRIDGE_PRE = 300, BRIDGE_MIN_SPEECH = 250, BRIDGE_MAX = 30000; // ms
  // Whether to listen through the bridge, by the Speech to Text choice.
  const wantBridgeStt = () => bridgeSttReady() && (listenOpt.stt === 'bridge' || (listenOpt.stt === 'auto' && (!SR || srBroken)));
  const bridgeRec = (() => {
    let ctx = null, ownCtx = false, src = null, node = null, stream = null, ownStream = false, on = false;
    let pre = [], chunks = [], inSpeech = false, speechMs = 0, silentMs = 0, totalMs = 0, floor = 0.004;
    let queue = Promise.resolve();
    // Claude's voice can't be taken out of a recording, so it starts listenOpt.micBack after Claude stops (micBackAt),
    // unless Hear Me While Claude Speaks is on with headphones or Filter Claude's Voice (bridgeOverlap): then it goes on
    // while Claude speaks. echoed: this turn was recorded while Claude's voice was about, so its text is filtered.
    let echoed = false;
    const canHear = () => {
      if (listenPaused) return false;
      const over = bridgeOverlap();
      if (!over && Date.now() < micBackAt) return false;
      return mode === 'listening' || (mode === 'speaking' && over) || (mode === 'wake' && wakeByVoice());
    };
    function reset() { pre = []; chunks = []; inSpeech = false; speechMs = 0; silentMs = 0; totalMs = 0; echoed = false; }
    function onAudio(e) {
      const d = e.inputBuffer.getChannelData(0), ms = (d.length / ctx.sampleRate) * 1000;
      if (!canHear()) { if (inSpeech || pre.length) reset(); return; }
      let sum = 0;
      for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
      // Speech: well above the room's own level (floor, which follows the quiet between words).
      const rms = Math.sqrt(sum / d.length), loud = rms > Math.max(0.012, floor * 3);
      const copy = new Float32Array(d);
      if (echoNear()) echoed = true;
      if (!inSpeech) {
        if (!loud) floor = floor * 0.9 + rms * 0.1;
        pre.push(copy); // a moment before the first loud part, so the first word's start isn't cut
        while (pre.length > Math.ceil(BRIDGE_PRE / ms) + 1) pre.shift();
        if (loud) { inSpeech = true; chunks = pre; pre = []; speechMs = ms; silentMs = 0; totalMs = chunks.length * ms; }
        return;
      }
      chunks.push(copy); totalMs += ms;
      if (loud) { speechMs += ms; silentMs = 0; if (mode === 'listening') resetIdle(); } else silentMs += ms;
      if (silentMs >= Math.max(BRIDGE_PAUSE, listenOpt.endPause) || totalMs >= BRIDGE_MAX) turnDone();
    }
    // A turn: sent unless it was only a click or a cough. Turns are turned into text one after another, in order.
    function turnDone() {
      const got = chunks, rate = ctx.sampleRate, enough = speechMs >= BRIDGE_MIN_SPEECH, filter = echoed && listenOpt.echoFilter && !listenOpt.headphones;
      reset();
      if (!enough) return;
      const wav = toWav(got, rate);
      queue = queue.then(() => transcribe(wav)).then((text) => bridgeHeard(filter && text ? stripEcho(text).trim() : text)).catch((err) => {
        console.warn('[voice-chat] speech to text through the bridge failed:', err.message);
        if (mode === 'listening') ui.user('');
        if (err.passphrase) { // The Worker's: once it's entered, what's said next goes through
          forgetPassphrase();
          ui.note(err.message, 12000);
          ui.askPassphrase();
        } else ui.note(`Couldn’t turn what you said into text: ${err.message}`, 8000);
      });
    }
    async function start() {
      if (on) return true;
      try {
        stream = micStream; ownStream = !stream;
        if (!stream) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        ctx = audioCtx; ownCtx = !ctx;
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {}); // or at the page's first tap (unlockAudio)
        src = ctx.createMediaStreamSource(stream);
        node = ctx.createScriptProcessor(4096, 1, 1);
        node.onaudioprocess = onAudio;
        src.connect(node); node.connect(ctx.destination); // it only runs connected; what it passes on is silence
        reset(); on = true;
        return true;
      } catch (err) {
        console.warn('[voice-chat] recording for the bridge failed:', err.name, err.message);
        return err && (err.name === 'NotAllowedError' || err.name === 'SecurityError') ? 'denied' : false;
      }
    }
    function stop() {
      if (!on) return;
      on = false; reset();
      node.onaudioprocess = null;
      try { src.disconnect(); node.disconnect(); } catch (e) { /* already */ }
      if (ownStream) stream.getTracks().forEach((t) => t.stop());
      if (ownCtx) ctx.close().catch(() => {});
      ctx = src = node = stream = null;
    }
    return { start, stop };
  })();
  // A turn's sound as a 16 kHz, 16-bit mono WAV, which whisper.cpp reads as it is and cloud services take too.
  function toWav(chunks, rate) {
    const n = chunks.reduce((t, c) => t + c.length, 0), all = new Float32Array(n);
    let o = 0;
    for (const c of chunks) { all.set(c, o); o += c.length; }
    const ratio = rate / 16000, len = Math.floor(n / ratio), pcm = new Int16Array(len);
    for (let i = 0; i < len; i++) { // each sample the average of those it stands for
      const a = Math.floor(i * ratio), b = Math.min(n, Math.floor((i + 1) * ratio));
      let t = 0;
      for (let j = a; j < b; j++) t += all[j];
      pcm[i] = Math.max(-1, Math.min(1, b > a ? t / (b - a) : all[a] || 0)) * 0x7fff;
    }
    const buf = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(buf);
    const str = (at, s) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true);
    v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, pcm.length * 2, true);
    new Int16Array(buf, 44).set(pcm);
    return new Blob([buf], { type: 'audio/wav' });
  }
  // On the deployed site the Worker transcribes (Whisper on Cloudflare), with the team passphrase or the visitor's own
  // key, as a conversation needs. A refusal asks for the passphrase.
  async function transcribe(wav) {
    const res = await fetch(`${TRANSCRIBE_URL}?lang=${encodeURIComponent(cfg.lang)}&tab=${tabId}`, { method: 'POST', body: wav,
      credentials: viaBridge ? 'same-origin' : 'include', // the passphrase's cookie
      headers: { 'content-type': 'audio/wav',
        ...(ownKey && { 'x-provider-name': ownKey.name, 'x-provider-key': ownKey.key }),
        ...(passphrase() && { 'x-team-passphrase': passphrase() }) } });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(j.error || `${viaBridge ? 'the bridge' : 'the server'} answered ${res.status}`), { passphrase: res.status === 401 && j.passphrase });
    return String(j.text || '').trim();
  }
  // What the bridge heard, taken as the browser's recognition takes a final result (onFinal), but sent at once.
  function bridgeHeard(text) {
    if (!text) { if (mode === 'listening' && !pending) ui.user(''); return; }
    if (mode === 'wake') { const m = text.match(WAKE_RE); if (m) beginConversation(text.slice(m.index + m[0].length).trim()); return; }
    if (mode === 'thinking') { if (isThanks(text)) { interrupt(); endConversation(true); } else queuedTurn = (queuedTurn + ' ' + text).trim(); return; }
    if (mode === 'speaking') { // heard over Claude (bridgeOverlap): "Thanks" ends it, and the wake phrase interrupts, as onFinal does
      if (isThanks(text)) { interrupt(); endConversation(true); return; }
      const m = text.match(WAKE_RE);
      if (m) { interrupt(); const rest = text.slice(m.index + m[0].length).trim(); if (rest) handleUtterance(rest); return; }
    }
    if (mode === 'listening' || mode === 'speaking') { const t = text.replace(WAKE_RE, ' ').trim(); if (t) deliver(t); }
  }
  // Hear Me While Claude Speaks through the bridge, which records a turn at a time: with I'm Using Headphones (the mic
  // doesn't hear Claude), or Filter Claude's Voice, only with the bridge's whisper.cpp on this computer (a cloud service
  // would bill for Claude's voice too). Both are off at first.
  function bridgeOverlap() { return listenOpt.overlap && (listenOpt.headphones || (listenOpt.echoFilter && !!(transcriber && transcriber.local))); }
  // Listening through the bridge (on) or the browser's recognition, while the widget is on.
  async function listenVia(bridge, note) {
    if (mode === 'off' || mode === 'error') { viaBridgeStt = false; return true; }
    if (bridge === viaBridgeStt) return true;
    if (bridge) {
      stopRecognition();
      viaBridgeStt = true;
      // The mic level first, if "Enable voice input" didn't start it (as with Voice input off then), so the recorder shares
      // its mic and the meter beside "I'm listening" has its level
      const level = cfg.micLevel && !micStream ? await startMicLevel() : true;
      const ok = level === 'denied' ? 'denied' : await bridgeRec.start();
      if (ok !== true) {
        viaBridgeStt = false;
        if (ok === 'denied') { setMode('error'); ui.note('Microphone access was blocked. Allow it in the address bar, then tap the button. You can also type.', 12000, true); ui.showInput(); ui.openSettings(); }
        else { ui.note(`The microphone couldn’t be recorded here. You can type to ${shownName()} instead.`, 10000); ui.showInput(); }
        showListening(); showState(); emit('stt', { via: 'none' });
        return false;
      }
      if (note) ui.note(note, 9000);
      console.info(`[voice-chat] speech to text through the bridge: ${transcriber.name} (${transcriber.model})`);
    } else {
      bridgeRec.stop(); viaBridgeStt = false;
      if (SR) startRecognition();
    }
    showListening(); showState(); emit('stt', { via: viaBridgeStt ? transcriber.name : 'browser' });
    return true;
  }
  // The browser's recognition failed: with Speech to Text on Automatic and the bridge able to, it listens instead.
  function sttFailed(why) {
    if (listenOpt.stt !== 'auto' || !bridgeSttReady() || viaBridgeStt) return false;
    srBroken = true;
    const at = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    sttSwitch = `Switched to Bridge (${transcriber.name}) at ${at}: ${why}. Choose Browser to try it again.`;
    listenVia(true, `${why}, so ${shownName()} now listens through the bridge (${transcriber.name}).`);
    return true;
  }
  // The Speech to Text choice, changed in the settings panel.
  function applyStt() { listenVia(wantBridgeStt() || (!SR && bridgeSttReady() && !speechOff())); }
  // Speech to Text on Browser where the browser has no speech input of its own (Brave): no listening, only typing
  function speechOff() { return !SR && listenOpt.stt === 'browser'; }

  // A pause of listenOpt.endPause (0.8 seconds unless changed) without new words means you've finished. The recogniser's
  // own "final" result can lag well behind that, so the pause is timed from the last interim words and acted on without
  // waiting for the final.
  let lastHeard = 0, consumedUpTo = -1; // consumedUpTo: results already acted on from interim text, whose late finals are skipped

  // Claude's own voice, as the mic hears it, taken out of what's recognized while Hear Me While Claude Speaks is on.
  // echoWords: the words Claude has spoken since its voice last started after a quiet spell, and echoStarts where each
  // of its sentences begins in them. A result first heard while Claude speaks, or within ECHO_TAIL after, is checked
  // against them (to its final, even once that's later). A run of Claude's words in Claude's order is Claude's when it
  // matches ECHO_RUN or more of them, or 2 from the start of a sentence or where the last run ended, or the whole result.
  // Words count as matching when near enough ("grew" for "grow"), and a run can pass over one word heard wrong
  // ("go up" for "grow up"), starting with the same letter, when the next one matches. What's left is yours; shorter matches stay, since answers
  // often repeat a question's words.
  const ECHO_TAIL = 1500, ECHO_RUN = 3;
  let echoWords = [], echoStarts = new Set(), echoUntil = 0, micBackAt = 0;
  const echoResults = new Set(); // indexes of this recognition session's results first heard with the echo about
  const echoNear = () => mode === 'speaking' || Date.now() < echoUntil;
  const plain = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, '');
  function sameWord(a, b) {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 3 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, edits = 0; // at most one letter added, dropped or changed
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }
  // The run of Claude's words from echoWords[a] heard from words[t]: { len (words of the result), hits (matched) }.
  function echoRun(words, t, a) {
    let len = 0, hits = 0;
    while (t + len < words.length && a + len < echoWords.length) {
      if (sameWord(words[t + len], echoWords[a + len])) { len++; hits++; continue; }
      const next = t + len + 1;
      if (hits && next < words.length && a + len + 1 < echoWords.length && words[t + len][0] === echoWords[a + len][0]
        && sameWord(words[next], echoWords[a + len + 1])) { len++; continue; }
      break;
    }
    return { len, hits };
  }
  function heard(text, i) {
    if (!listenOpt.overlap || !echoWords.length) return text;
    if (echoNear()) echoResults.add(i);
    if (!echoResults.has(i)) return text;
    return stripEcho(text);
  }
  // Claude's own words taken out of what was heard: runs of them, in Claude's order (heard(), and the bridge's turns with
  // Filter Claude's Voice)
  function stripEcho(text) {
    if (!echoWords.length) return text;
    const said = text.split(/\s+/).filter(Boolean), words = said.map(plain);
    const kept = [];
    let after = -1; // where the last run of Claude's words ended in echoWords
    for (let t = 0; t < words.length;) {
      let best = { len: 0, hits: 0 }, at = 0;
      for (let a = 0; a < echoWords.length; a++) {
        const run = echoRun(words, t, a);
        const need = echoStarts.has(a) || a === after ? 2 : ECHO_RUN;
        if (run.len > best.len && (run.hits >= need || run.len === words.length)) { best = run; at = a; }
      }
      if (best.len) { t += best.len; after = at + best.len; } else kept.push(said[t++]);
    }
    return kept.join(' ');
  }
  function echoSpoken(text) {
    const add = text.split(/\s+/).map(plain).filter(Boolean);
    if (add.length) echoStarts.add(echoWords.length);
    echoWords = echoWords.concat(add);
  }
  // What you said, once you've stopped: sent now, or while Claude is still speaking (heard over it), after it finishes.
  function deliver(t) {
    if (mode === 'speaking') { queuedTurn = (queuedTurn + ' ' + t).trim(); return; }
    handleUtterance(t);
  }

  function onResult(e) {
    restartDelay = 250; networkErrors = 0; noSpeechWarned = false; srMisses = 0; soundMs = 0;
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (i <= consumedUpTo) continue;
      const r = e.results[i], text = heard(r[0].transcript.trim(), i);
      if (!text) continue;
      if (r.isFinal) onFinal(text); else interim += text + ' ';
    }
    interim = interim.trim();
    if (!interim) return;
    lastHeard = Date.now();
    const upTo = e.results.length - 1;
    const afterPause = (fn) => { clearTimeout(sendTimer); sendTimer = setTimeout(() => { consumedUpTo = upTo; fn(); }, listenOpt.endPause); };
    if (mode === 'listening' || (mode === 'speaking' && listenOpt.overlap)) {
      ui.user((pending + ' ' + interim).trim());
      resetIdle();
      afterPause(() => { const t = (pending + ' ' + interim.replace(WAKE_RE, ' ')).trim(); pending = ''; deliver(t); });
    } else if (mode === 'thinking') {
      ui.user((pending + ' ' + interim).trim());
      resetIdle();
    } else if (mode === 'wake' && WAKE_RE.test(interim)) {
      scene.pulse(0.2); // instant visual acknowledgement
      afterPause(() => {
        if (mode !== 'wake') return; // the final already started the conversation
        const m = interim.match(WAKE_RE);
        beginConversation(interim.slice(m.index + m[0].length).trim());
      });
    }
  }

  function onFinal(text) {
    if (mode === 'wake') {
      const m = text.match(WAKE_RE);
      if (m) beginConversation(text.slice(m.index + m[0].length).trim());
      return;
    }
    if (mode === 'speaking') {
      // "Thanks" or the wake phrase while Claude talks. Anything else is kept (below) with Hear Me While Claude Speaks,
      // its own words already taken out; without it, it's probably Claude's own voice.
      if (!listenOpt.overlap && /thank/i.test(currentSentence)) return;
      if (isThanks(text)) { interrupt(); endConversation(true); return; }
      if (WAKE_RE.test(text)) { interrupt(); const rest = text.slice(text.match(WAKE_RE).index + text.match(WAKE_RE)[0].length).trim(); if (rest) handleUtterance(rest); return; }
      if (!listenOpt.overlap) return;
    }
    if (mode === 'thinking') {
      if (isThanks(text)) { interrupt(); endConversation(true); } else queuedTurn = (queuedTurn + ' ' + text).trim();
      return;
    }
    if (mode === 'listening' || mode === 'speaking') {
      const cleaned = text.replace(WAKE_RE, ' ').trim(); // "Ok Claude" again mid-conversation is harmless
      if (!cleaned) return;
      pending = (pending + ' ' + cleaned).trim();
      ui.user(pending);
      resetIdle();
      clearTimeout(sendTimer);
      const wait = Math.max(0, listenOpt.endPause - (Date.now() - lastHeard)); // the pause already started at your last words
      sendTimer = setTimeout(() => { const t = pending; pending = ''; deliver(t); }, wait);
    }
  }

  // --- past conversations, for the Conversation box's menu: newest first, each with its title (the first thing said) and
  // its turns as shown. Read again before each save, so other tabs' conversations are kept.
  const LOG_KEY = 'voice-chat:conversations', LOG_MAX = 50;
  let logged = null; // this conversation's entry, made at its first turn
  function readLog() {
    try { const l = JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); return Array.isArray(l) ? l.filter((c) => c && Array.isArray(c.turns)) : []; } catch (e) { return []; }
  }
  // x: a reply's extras (ui.extras), kept with it for its light bulb in the ⋯ menu's past conversations. Thinking is cut
  // to its first THINK_KEEP characters, since it can run long and the browser keeps about 5 MB per site.
  const THINK_KEEP = 2000;
  function logTurn(who, text, x) {
    if (!text) return;
    if (!logged) logged = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), title: text.length > 70 ? `${text.slice(0, 68).replace(/\s+\S*$/, '')}…` : text, turns: [] };
    const turn = { who, text };
    if (x && (x.thinking || x.tags.length || x.mood || x.calls.length || x.tools.length || x.words.length)) {
      turn.x = { ...x, thinking: x.thinking && x.thinking.length > THINK_KEEP ? `${x.thinking.slice(0, THINK_KEEP).replace(/\s+\S*$/, '')}…` : x.thinking };
    }
    logged.turns.push(turn);
    const log = [logged, ...readLog().filter((c) => c.id !== logged.id)];
    // When the browser's storage is full, the oldest go.
    for (let n = Math.min(log.length, LOG_MAX); n > 0; n = Math.floor(n / 2)) {
      try { localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, n))); return; } catch (e) { /* full or blocked */ }
    }
  }

  // --- conversation
  function beginConversation(firstUtterance, typed) {
    claimVoice();
    history = []; pending = ''; queuedTurn = ''; logged = null;
    // Kokoro in this browser: its model loads now, or, if its files are gone, the dialog asks before downloading them
    // again. The browser's voice speaks until it's ready.
    loadVoices().then(() => {
      if (poolIds().some((id) => id.startsWith('kokoro-web:')) && kokoroWebState !== 'ready' && kokoroWebState !== 'declined') kokoroWebReady(true).then(() => pickVoice());
    });
    if (voiceMode === 'random') rollVoice();
    scene.applyMood(MOODS.listening);
    scene.pulse(0.5);
    emit('start', {});
    setMode('listening');
    resetIdle();
    if (firstUtterance) handleUtterance(firstUtterance);
  }

  // A page's question, such as from a prompt on screen: Claude says it, then listens for the answer, which goes to Claude
  // with the question before it. context, when given, is sent first as the person's own framing for a new conversation,
  // since the conversation has to start with them (sanitizeMessages, shared/voice-prompt.js). note, when given, goes just
  // before this question in any conversation, unspoken and not logged, such as a trivia question's answer (engine/js/trivia.js).
  async function askAloud(question, context, note) {
    question = String(question || '').trim();
    if (!question) return;
    unlockAudio();
    if (mode === 'off' || mode === 'error') await start();
    if (mode === 'speaking' || mode === 'thinking') interrupt();
    if (mode !== 'listening') beginConversation('', true);
    clearTimeout(sendTimer); pending = ''; queuedTurn = '';
    if (context && !history.length) history.push({ role: 'user', content: String(context) });
    if (note) history.push({ role: 'user', content: String(note) });
    history.push({ role: 'assistant', content: question });
    logTurn('claude', question);
    lookedHere = false;
    ui.claude(question, true);
    streamDone = true;
    enqueueSpeech(question);
  }

  // A one-off question for Claude that isn't spoken, shown or kept in the conversation, such as a song's mood for a page
  // playing music (engine/js/trivia.js). tools: the names of the page's tools it may pick from (pageTools()). Resolves to
  // { mood, actions, text }: the reply's mood header (null without one), its action tags ({ name, input }, not run) and
  // the rest of its text. Resolves to null when there's no answer, as without the site's passphrase.
  // o.onText(text) is called with the reply so far as it's written, and o.signal (an AbortSignal) stops it.
  async function consult(prompt, tools, { onText, signal } = {}) {
    const offered = pageTools().filter((t) => !tools || tools.includes(t.name)).map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
    let raw = '';
    try {
      const res = await fetch(cfg.endpoint, {
        method: 'POST', credentials: viaBridge ? 'same-origin' : 'include',
        headers: { 'content-type': 'application/json',
          ...(ownKey && { 'x-provider-name': ownKey.name, 'x-provider-key': ownKey.key }),
          ...(passphrase() && { 'x-team-passphrase': passphrase() }) }, signal,
        body: JSON.stringify({ messages: [{ role: 'user', content: String(prompt) }], page: location.pathname + location.hash, tab: tabId,
          voice: voiceContext(), output: { conversation: false, important: false, sets: false }, ...(offered.length && { tools: offered }) }),
      });
      if (!res.ok || !res.body) return null;
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop();
        for (const line of lines) {
          let evt; try { evt = JSON.parse(line); } catch { continue; }
          if (evt.t === 'text') { raw += evt.v; try { onText?.(raw); } catch { } }
          else if (evt.t === 'error') return null;
        }
      }
    } catch (err) { if (err?.name !== 'AbortError') console.warn('[voice-chat] consult', err); return null; }
    let mood = null;
    const head = raw.match(/<mood>([\s\S]*?)<\/mood>/);
    try { mood = head ? JSON.parse(head[1]) : null; } catch (err) { /* a bad header: no mood */ }
    const actions = [];
    for (const m of raw.matchAll(/<action[^<>]*>([\s\S]*?)<\/action>/g)) {
      try { const call = JSON.parse(m[1].trim()); if (call && typeof call.name === 'string') actions.push({ name: call.name, input: call.input && typeof call.input === 'object' ? call.input : {} }); } catch (err) { /* not JSON */ }
    }
    const text = raw.replace(/<(mood|action|important|summary)\b[^>]*>[\s\S]*?<\/\1>/g, '').trim();
    return { mood, actions, text };
  }

  function endConversation(sayGoodbye) {
    clearTimeout(sendTimer); clearTimeout(idleTimer);
    if (abortCtl) abortCtl.abort();
    pending = ''; queuedTurn = '';
    const done = () => { setMode('wake'); scene.applyMood(MOODS.idle); ui.fade(4000); wordField.finish(); emit('end', { history: history.slice() }); };
    if (sayGoodbye) {
      const bye = FAREWELLS[Math.floor(Math.random() * FAREWELLS.length)];
      ui.claude(bye, true);
      speakQueue = []; streamDone = true;
      enqueueSpeech(bye, done);
    } else done();
  }

  function resetIdle() {
    clearTimeout(idleTimer);
    if (listenPaused) return; // started again on resume
    idleTimer = setTimeout(() => { if (mode === 'listening') { ui.note(`Conversation ended after a quiet spell. Say “Ok ${shownName()}” to start again.`, 6000); endConversation(false); } }, cfg.idleTimeout);
  }

  // --- Places: a request naming a US state, a country or a county goes into the page's hash with localsite's goHash(),
  // so the page shows it, and Claude (sent the page's hash) answers about it. States and countries are 2-character codes,
  // and a county is geo=US plus its 5-digit FIPS, e.g. #state=AK&geo=US02290. The names come from localsite's location
  // filter files and its getState(). Pages without localsite are left as they are.
  const PLACE_ASK_RE = /\b(show|go|switch|change|set|select|choose|pick|open|view|display|zoom|jump|move|take me|navigate|load|use|look at|focus|filter|try|what about|how about|let'?s see)\b/i;
  const COUNTY_WORDS = ['county', 'parish', 'borough', 'census area', 'city and borough', 'municipality', 'planning region', 'city'];
  // Lowercase words with a space at each end, so ` ${name} ` only matches whole words ("india" isn't in "indiana").
  const plainWords = (s) => ` ${String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\bsaint\b/g, 'st').trim()} `;
  const PLACE_ALIASES = [['state', 'DC', 'washington dc'], ['state', 'DC', 'washington d c'], ['country', 'US', 'usa'],
    ['country', 'US', 'united states of america'], ['country', 'GB', 'uk'],
    ['country', 'GB', 'britain'], ['country', 'GB', 'great britain'], ['country', 'GB', 'england']];
  let placeData = null;
  function loadPlaces() {
    const file = (name) => fetch(localsitePath(`info/data/map-filters/${name}`)).then((r) => (r.ok ? r.text() : '')).catch(() => '');
    const rows = (csv) => csv.trim().split(/\r?\n/).slice(1).map((line) => line.split(','));
    placeData = placeData || Promise.all([file('us-counties.csv'), file('countries.csv')]).then(([counties, countries]) => {
      const states = {}, countyList = [], places = [];
      rows(counties).forEach(([st, fips, name]) => {
        if (!/^\d{5}$/.test(fips || '')) return;
        if (!states[st]) { states[st] = true; const n = getState(st); if (n) places.push({ kind: 'state', code: st, key: plainWords(n) }); }
        const key = plainWords(name);
        const suffix = COUNTY_WORDS.find((w) => key.endsWith(` ${w} `));
        countyList.push({ st, fips, key, base: suffix ? key.slice(0, -suffix.length - 1) : key });
      });
      rows(countries).forEach(([code, name]) => { if (/^[A-Z]{2}$/.test(code) && name) places.push({ kind: 'country', code, key: plainWords(name) }); });
      PLACE_ALIASES.forEach(([kind, code, name]) => places.push({ kind, code, key: plainWords(name) }));
      places.sort((a, b) => b.key.length - a.key.length);
      countyList.sort((a, b) => b.base.length - a.base.length || a.fips.localeCompare(b.fips));
      return { places, countyList };
    });
    return placeData;
  }
  // The place a request names: { state }, { country } or { state, geo }, or null.
  function findPlace(text, { places, countyList }) {
    let t = plainWords(text);
    const countyAfter = (i) => COUNTY_WORDS.some((w) => t.startsWith(` ${w} `, i - 1));
    // A state's name that's followed by "county" is a county's name (Iowa County, Iowa), so it's passed over.
    const at = (key) => { for (let i = t.indexOf(key); i >= 0; i = t.indexOf(key, i + 1)) if (!countyAfter(i + key.length)) return i; return -1; };
    const wantsCountry = / (country|nation) /.test(t);
    const pick = (kind) => places.find((p) => p.kind === kind && at(p.key) >= 0);
    let found = wantsCountry ? pick('country') || pick('state') : pick('state') || pick('country');
    if (found) { const i = at(found.key); t = t.slice(0, i) + ' | ' + t.slice(i + found.key.length); } // so a county doesn't match it again
    // Counties: their name with "county" (or parish, borough...) after it, or a name of two or more words, such as Yukon Koyukuk.
    const said = (c) => COUNTY_WORDS.some((w) => t.includes(`${c.base}${w} `)) || (c.base.trim().includes(' ') && t.includes(c.base));
    const cityWanted = / city /.test(t);
    const matchIn = (list) => {
      const hits = list.filter(said);
      if (!hits.length) return null;
      const same = hits.filter((c) => c.st === hits[0].st && c.base === hits[0].base); // Baltimore County and Baltimore city
      return (cityWanted && same.find((c) => c.fips.slice(2) >= '500')) || same[0];
    };
    const hashState = (getHash().state || '').split(',')[0].toUpperCase();
    const inState = found && found.kind === 'state' ? found.code : (!found ? hashState : '');
    let county = inState ? matchIn(countyList.filter((c) => c.st === inState)) : null;
    if (!county && !found) {
      // No state named or matching: a county name that's in only one state, or only one with the word said after it
      // (Orleans Parish, not Orleans County in New York or Vermont)
      const hits = countyList.filter(said);
      const exact = hits.filter((c) => c.key !== c.base && t.includes(c.key));
      const pool = exact.length ? exact : hits;
      const hit = matchIn(pool);
      if (hit && !pool.some((c) => c.st !== hit.st && c.base === hit.base)) county = hit;
    }
    if (county) return { state: county.st, geo: `US${county.fips}` };
    if (!found) return null;
    return found.kind === 'state' ? { state: found.code } : { country: found.code };
  }
  // A promise that's done once any place in the request is in the hash, or null when the request can't be about one.
  function placeFromText(text) {
    if (['goHash', 'getHash', 'localsitePath', 'getState'].some((f) => typeof window[f] !== 'function')) return null;
    if (!PLACE_ASK_RE.test(text) && text.split(/\s+/).length > 4) return null; // a request, or only a place's name
    return loadPlaces().then((data) => {
      const place = findPlace(text, data);
      if (!place) return;
      // A new state or country drops the county; a county sets its state too.
      window.goHash(place, place.geo ? [] : ['geo']);
    }).catch((err) => console.warn('[voice-chat] place', err));
  }

  function handleUtterance(text) {
    text = text.trim();
    if (!text) return;
    if (isThanks(text)) return endConversation(true);
    if (unspoken.length && CONTINUE_RE.test(text)) { ui.user(text); return speakRest(); }
    ui.user(text);
    history.push({ role: 'user', content: text });
    logTurn('you', text);
    if (history.length > cfg.maxHistory) history = history.slice(-cfg.maxHistory);
    // A state, country or county asked for goes into the hash first, so Claude is sent the page as it now is.
    const place = placeFromText(text);
    if (place) place.then(askClaude); else askClaude();
  }

  const pageNameNow = () => { try { return typeof window.pageTabName === 'function' ? String(window.pageTabName() || '') : ''; } catch (e) { return ''; } };
  const localTimeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
  async function askClaude() {
    clearTimeout(idleTimer);
    lookedHere = false;
    setMode('thinking');
    abortCtl = new AbortController();
    const ctl = abortCtl;
    let raw = '', spokenText = '', moodDone = false, sentenceBuf = '';
    streamDone = false; unspoken = []; spokenN = 0; spokenW = 0; said = []; readingFrom = ''; markStop();
    ui.claude(''); ui.important('');
    wordField.begin();
    // "Change for response": pick this reply's voice once the mood header is in, before the first sentence is spoken.
    // Claude names the reply's speaker in its header when several voices are on (voiceContext), say a British one for a
    // question about England. Without one it names, the reply's style picks.
    const voiceForReply = (style, speaker) => { if (voiceMode !== 'response') return; const v = speakerVoice(speaker); if (v) useVoice(v); else rollVoice(style); };

    const feedSpeech = (chunk) => {
      spokenText += chunk;
      ui.claude(unmark(forSpeech(spokenText)).replace(/\[$/, '')); // a mark may be half arrived
      sentenceBuf += chunk;
      let m;
      // speak each complete sentence as soon as it arrives
      while ((m = sentenceBuf.match(/^([\s\S]*?[.!?…](?:["')\]]*))(\s+)/))) {
        const s = forSpeech(m[1]);
        sentenceBuf = sentenceBuf.slice(m[0].length);
        if (s) enqueueSpeech(s, null, true);
      }
    };
    // The reply ends with <important>...</important> (when Important Text is on) and <summary>[...]</summary>, which go
    // to the screen instead of being spoken. A possible start of either tag at the end of a chunk waits for the next chunk.
    const TAGS = ['<important>', '<summary>'];
    let tailRaw = null, held = '', importantShown = false;
    const showImportant = (last) => {
      if (importantShown || tailRaw === null) return;
      const m = tailRaw.match(last ? /<important>([\s\S]*?)(?:<\/important>|<summary>|$)/ : /<important>([\s\S]*?)<\/important>/);
      if (m && m[1].trim()) { importantShown = true; ui.important(unmark(m[1]).trim()); }
    };
    let bodyLead = ''; // the body's start, held until it's past any tag of the agent's own (dropLeadTags); null after
    let strayHeld = ''; // tool-call markup still arriving (stripStray)
    const calls = [], toolList = [];
    let thinking = '';
    // Page actions (pageTools()): <action>{"name":...,"input":{...}}</action>, usually right after the mood header, is run
    // as it arrives, and taken out of what's shown and said. Each runs once, wherever in the reply it comes.
    const ran = new Set();
    const runAction = (text) => {
      if (ran.has(text)) return;
      ran.add(text);
      let call;
      try { call = JSON.parse(text); } catch (e) { return console.warn('[voice-chat] action isn’t JSON', text); }
      const input = call && call.input && typeof call.input === 'object' ? call.input : {};
      const tool = pageTools().find((t) => call && t.name === call.name);
      if (!tool) return console.warn('[voice-chat] no page action named', call && call.name);
      toolList.push({ name: tool.name, target: JSON.stringify(input) });
      Promise.resolve().then(() => tool.execute(input))
        .then((result) => emit('action', { name: tool.name, input, result }))
        .catch((err) => { console.warn('[voice-chat] action', tool.name, err); ui.note(`${tool.name}: ${err.message}`, 10000); });
    };
    const runLeadActions = (found) => found.forEach((t) => { if (t.name === 'action') runAction(t.text); });
    // A mood header that comes later in the reply, as when the agent says a line before it looks at the site's files, is
    // applied as the reply's mood and taken out of what's shown and said. The light bulb shows it (lateMood).
    let moodHeld = '', lateMood = null;
    const pullMoods = (s, final) => {
      s = moodHeld + s; moodHeld = '';
      for (;;) {
        const at = s.indexOf('<mood');
        if (at < 0) break;
        const end = s.indexOf('</mood>', at);
        if (end < 0) { if (!final) { moodHeld = s.slice(at); s = s.slice(0, at); } return s; }
        const text = s.slice(s.indexOf('>', at) + 1, end).trim();
        try { const mood = JSON.parse(text); scene.applyMood(mood); scene.pulse(0.35); emit('mood', mood); lateMood = mood; } catch (err) { lateMood = text; }
        s = s.slice(0, at) + ' ' + s.slice(end + 7).replace(/^[ \t]*\n/, '');
      }
      const lt = s.lastIndexOf('<');
      if (!final && lt >= 0 && '<mood'.startsWith(s.slice(lt))) { moodHeld = s.slice(lt); s = s.slice(0, lt); }
      return s;
    };
    let actionHeld = ''; // an action tag still arriving
    const pullActions = (s, final) => {
      s = actionHeld + s; actionHeld = '';
      for (;;) {
        const at = s.indexOf('<action');
        if (at < 0) break;
        const end = s.indexOf('</action>', at);
        if (end < 0) { if (!final) { actionHeld = s.slice(at); s = s.slice(0, at); } return s; }
        runAction(s.slice(s.indexOf('>', at) + 1, end).trim());
        s = s.slice(0, at) + s.slice(end + 9).replace(/^[ \t]*\n/, '');
      }
      const lt = s.lastIndexOf('<');
      if (!final && lt >= 0 && '<action'.startsWith(s.slice(lt))) { actionHeld = s.slice(lt); s = s.slice(0, lt); }
      return s;
    };
    const feedBody = (chunk, final) => {
      if (bodyLead !== null) {
        const found = [];
        const rest = dropLeadTags(bodyLead + chunk, found);
        if (rest !== null) runLeadActions(found);
        if (!rest) { bodyLead = rest === null ? bodyLead + chunk : ''; return; }
        bodyLead = null; chunk = rest;
      }
      if (tailRaw !== null) { tailRaw += chunk; return showImportant(); }
      chunk = pullActions(pullMoods(chunk, final), final);
      const st = stripStray(strayHeld + chunk, calls, final);
      strayHeld = st.rest; chunk = st.out;
      let s = held + chunk; held = '';
      const at = Math.min(...TAGS.map((t) => { const i = s.indexOf(t); return i < 0 ? Infinity : i; }));
      if (at < Infinity) { tailRaw = s.slice(at); s = s.slice(0, at); showImportant(); }
      else { const lt = s.lastIndexOf('<'); if (lt >= 0 && TAGS.some((t) => t.startsWith(s.slice(lt)))) { held = s.slice(lt); s = s.slice(0, lt); } }
      if (s) feedSpeech(s);
    };
    const take = (chunk) => {
      raw += chunk;
      if (moodDone) return feedBody(chunk);
      const found = [];
      const head = dropLeadTags(raw, found);
      if (head === null) return;
      runLeadActions(found);
      if (head.length >= 6 && !head.startsWith('<mood')) { moodDone = true; voiceForReply(); return feedBody(head); }
      const end = head.indexOf('</mood>');
      if (end >= 0) {
        moodDone = true;
        let style = null, speaker = null;
        try {
          const mood = JSON.parse(head.slice(head.indexOf('>') + 1, end));
          scene.applyMood(mood); scene.pulse(0.35);
          style = mood.voice; speaker = mood.speaker;
          emit('mood', mood);
        } catch (err) { /* bad header: keep current visuals */ }
        voiceForReply(style, speaker);
        const rest = head.slice(end + 7).replace(/^\s+/, '');
        if (rest) feedBody(rest);
      } else if (head.length > 600) { moodDone = true; voiceForReply(); feedBody(head); }
    };

    const thisRun = startRun();
    let retry = false; // with the visitor's own key, once the site's keys couldn't answer
    try {
      if (window.pageToolsLoading) await Promise.race([window.pageToolsLoading, new Promise((r) => setTimeout(r, 1500))]);
      const tools = pageTools().map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
      if (ctl.signal.aborted) return;
      const res = await fetch(cfg.endpoint, {
        method: 'POST', signal: ctl.signal, credentials: viaBridge ? 'same-origin' : 'include', // the passphrase's cookie
        headers: { 'content-type': 'application/json',
          ...(ownKey && { 'x-provider-name': ownKey.name, 'x-provider-key': ownKey.key }),
          // With their own key too, so a Worker that gives Claude tools (such as reading the site's code) can tell it's the team.
          ...(passphrase() && { 'x-team-passphrase': passphrase() }) },
        // page: where the person is on the site, so Claude can tell what they're looking at. tools: what it can change there.
        // timeZone: the browser's (such as America/New_York), for the local time of day and dates (voice-prompt.js clockRules).
        // pageName: the page's short name (localsite.js pageTabName(), as on the mini nav pill's first tab), such as "Trade Flows".
        body: JSON.stringify({ messages: history, page: location.pathname + location.hash, pageName: pageNameNow(), timeZone: localTimeZone(), tab: tabId, voice: voiceContext(), output: { conversation: textOut.conversation, important: textOut.important, sets: textOut.words && textOut.sets && !wordField.off }, ...(tools.length && { tools }) }),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw Object.assign(new Error(body.error || `Endpoint replied ${res.status}`), { passphrase: res.status === 401 && body.passphrase, keys: !!body.keys });
      }
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
          if (!line) continue;
          let evt; try { evt = JSON.parse(line); } catch { continue; }
          if (evt.t === 'text') take(evt.v);
          else if (evt.t === 'error') throw Object.assign(new Error(evt.v), { keys: !!evt.keys }); // keys: the site's keys all failed
          else if (evt.t === 'note') ui.note(evt.v, 15000); // e.g. why Gemini is answering instead of Claude
          else if (evt.t === 'agent') { agent = evt.v; showAgent(); }
          else if (evt.t === 'thinking') thinking += evt.v;
          else if (evt.t === 'tool') { toolList.push(evt.v); thisRun.tools++; thisRun.activity = `${evt.v.name} ${evt.v.target || ''}`.trim(); showAgent(); }
          else if (evt.t === 'usage') { thisRun.usage = evt.v; showAgent(); }
        }
      }
      if (!moodDone && raw) { moodDone = true; voiceForReply(); feedBody(raw.trimStart()); }
      if (bodyLead) { const rest = bodyLead; bodyLead = null; feedBody(rest); } // a tag that never closed: shown as it came
      if (strayHeld) feedBody('', true);
      if (held) { feedSpeech(held); held = ''; }
      showImportant(true);
      for (const m of raw.matchAll(/<action[^<>]*>([\s\S]*?)<\/action>/g)) runAction(m[1].trim());
      const sum = tailRaw && tailRaw.match(/<summary>([\s\S]*)/);
      const words = parseSummary(sum && sum[1]);
      wordField.summary(words);
      const x = { ...replyExtras(raw), thinking, calls, tools: toolList, words: words || [] };
      if (!x.mood && lateMood) x.mood = lateMood;
      ui.extras(x);
      const tail = forSpeech(sentenceBuf); sentenceBuf = '';
      if (tail) enqueueSpeech(tail, null, true);
      if (raw.trim()) history.push({ role: 'assistant', content: (dropLeadTags(raw) || raw).trim() }); // so Claude doesn't see its stray tag and repeat it
      const said = unmark(forSpeech(spokenText));
      logTurn('claude', said, x);
      emit('reply', { text: said });
      endRun(thisRun, 'done');
      passJustTraded = false;
    } catch (err) {
      if (ctl.signal.aborted) return;
      console.warn('[voice-chat]', err);
      let msg = /Failed to fetch|NetworkError|Load failed/i.test(err.message)
        ? (isLocal ? 'I can’t reach the local bridge. Start it with: node engine/server/local-bridge.mjs' : 'I can’t reach the server right now.')
        : err.message;
      const ownFailed = ownKey;
      if (ownFailed) { failedOwnKeys.add(ownFailed.key); ownKey = null; showAccess(); }
      // The site's keys all failed, this visitor has no passphrase, or their own key failed: answer with their (next)
      // saved key from the Keys page.
      const own = ownFailed || err.keys || (err.passphrase && !hasPassphrase()) ? await savedKey() : null;
      endRun(thisRun, 'error', msg);
      if (own) {
        ownKey = own;
        showAccess();
        ui.note(err.passphrase ? `Using your ${OWN_LABEL[own.name]} key from the Keys page.` : `${msg} Trying your ${OWN_LABEL[own.name]} key from the Keys page.`, 12000);
        retry = true;
      } else {
        if (ownFailed) msg += ` Update it on the Keys page (${KEYS_PAGE}).`;
        else if (err.keys || err.passphrase) msg += ` ${err.passphrase ? 'Or add' : 'You can add'} your own AI key (Claude, Gemini, OpenAI and others) on the Keys page (${KEYS_PAGE}).`;
        if (ownFailed || err.keys || err.passphrase) wordField.phrases(KEY_PHRASES, { label: 'Set My Keys', onClick: setMyKeys }); // a key is needed: say so in the Large Words too
        const asked = history.pop();
        ui.note(msg, 12000);
        if (err.passphrase) {
          // The passphrase (if any) didn't work: forget it, and ask the question again once a new one is entered. Refused
          // right after a trade means the cookie isn't sent here, so the next one is kept in memory instead.
          if (passJustTraded) passCookieFailed = true;
          forgetPassphrase();
          lockedText = asked && asked.role === 'user' ? asked.content : '';
          ui.askPassphrase();
        } else enqueueSpeech(`Sorry, I couldn’t reach ${shownName()} just then.`);
      }
    } finally {
      if (abortCtl === ctl) abortCtl = null;
      streamDone = true;
      if (!retry && !speaking && !speakQueue.length) afterSpeech();
    }
    if (retry) return askClaude(); // the question is still the last in history
  }

  // --- the settings panel's Agent section: which agent answers (sent with each reply, and by the local bridge's
  // .../status), what it's doing while it answers, and what the last reply used. After Stop, it asks the bridge
  // whether any Claude process is still running, so a reply that kept going in the background would show.
  const STATUS_URL = cfg.endpoint.replace(/\/?$/, '/status');
  let agent = null, run = null, server = null, agentTick = null;
  const secs = (ms) => (ms < 10000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms / 1000)}s`);
  const num = (n) => Number(n || 0).toLocaleString();
  const looks = (n) => (n ? `${n} file look${n === 1 ? '' : 's'}` : '');
  function usageText(u, tools) {
    if (!u) return looks(tools);
    const cached = (u.cacheRead || 0) + (u.cacheWrite || 0);
    return [`${num((u.input || 0) + cached)} tokens in${u.cacheRead ? ` (${num(u.cacheRead)} cached)` : ''}`, `${num(u.output)} out`,
      typeof u.costUsd === 'number' && `$${u.costUsd.toFixed(4)}`, u.turns > 1 && `${u.turns} turns`, looks(tools)].filter(Boolean).join(' · ');
  }
  function showAgent() {
    const name = agent ? [agent.name, agent.model].filter(Boolean).join(' · ') : 'Not known until Claude first answers';
    const via = agent ? agent.files || (agent.detail && `Uses ${agent.detail}`) : '';
    const others = server && server.running && !(run && run.state === 'running') ? server.running : [];
    let status = '', usage = '';
    if (run) {
      status = run.state === 'running' ? `Running ${secs(Date.now() - run.started)}${run.activity ? ` · ${run.activity}` : ''}`
        : run.state === 'stopping' ? 'Stopping…'
        : run.state === 'stopped' ? (server ? (others.length ? '' : 'Stopped. No Claude process is running.') : 'Stopped. The reply was cancelled.')
        : run.state === 'error' ? `Error: ${run.error}`
        : `Finished in ${secs(run.ms)}`;
      usage = usageText(run.usage, run.tools);
    } else if (server && server.last) {
      status = `Last request ${server.last.outcome === 'done' ? 'finished' : server.last.outcome} in ${secs(server.last.ms)}`;
      usage = usageText(server.last.usage, server.last.tools);
    } else status = 'Idle';
    if (others.length) status = `Still running: ${others.map((r) => `${r.pid ? `process ${r.pid}, ` : ''}${r.seconds}s, ${r.activity}`).join('; ')}`;
    ui.setAgent(name, via, status, usage);
  }
  function startRun() {
    run = { started: Date.now(), state: 'running', activity: '', tools: 0, usage: null };
    server = null;
    clearInterval(agentTick); agentTick = setInterval(showAgent, 1000);
    showAgent();
    return run;
  }
  function endRun(r, state, error) {
    if (r !== run || r.state !== 'running') return;
    Object.assign(r, { state, error, ms: Date.now() - r.started });
    clearInterval(agentTick);
    showAgent();
  }
  function stoppingRun() {
    if (!run || run.state !== 'running') return;
    Object.assign(run, { state: 'stopping', ms: Date.now() - run.started });
    clearInterval(agentTick);
    showAgent();
    // Asks again, a few times, while the bridge still lists a process (it ends the CLI on Stop, which can take a moment).
    const r = run;
    const check = (tries) => checkAgent().then(() => {
      if (run === r && r.state === 'stopping') { r.state = 'stopped'; showAgent(); }
      if (tries > 1 && server && server.running && server.running.length) setTimeout(() => check(tries - 1), 2000);
    });
    setTimeout(() => check(5), 1500);
  }
  // The bridge's view, which includes replies from other tabs. The Worker's tells only whether it can turn speech into
  // text (worker: true), which leaves the status as this page saw it.
  async function checkAgent() {
    try {
      const res = await fetch(STATUS_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      server = await res.json();
      if (server.agent) agent = server.agent;
      if ('transcribe' in server && JSON.stringify(server.transcribe || null) !== JSON.stringify(transcriber)) {
        transcriber = server.transcribe || null;
        showListening(); showState(); emit('stt', { via: viaBridgeStt ? transcriber && transcriber.name : SR ? 'browser' : 'none' });
      }
      if ('focus' in server && !!server.focus !== bridgeFocus) { bridgeFocus = !!server.focus; showTabs(); } // the bridge's (the Worker's has none)
      if (server.worker) server = null; // The deployed Worker's: only speech to text, no view of running replies
    } catch (e) { server = null; }
    showAgent();
  }
  showAgent();
  // Asked once at load too, for whether the bridge can turn speech into text (transcriber). start() waits for it.
  const statusReady = checkAgent();

  // --- text to speech (own queue so we can pulse visuals, interrupt, and recover from stuck engines)
  // While Claude's voice is paused, a reply's sentences wait to be spoken, but their large words show as they arrive.
  function enqueueSpeech(text, onDone, showWords) {
    if (showWords) { // a sentence of Claude's reply
      const w = unmark(text).split(/\s+/).length;
      if (spokenN >= SPOKEN_SENTENCES || (spokenN && spokenW + w > SPOKEN_WORDS)) { unspoken.push(text); wordField.sentence(text, null); if (unspoken.length === 1) markStop(); return; }
      spokenN++; spokenW += w; said.push(text);
    }
    if (showWords && audioPaused) { wordField.sentence(text, null); showWords = false; }
    speakQueue.push({ text, onDone, showWords });
    if (!speaking) speakNext(); else if (speakQueue.length === 1) prefetchNext();
  }
  function speakNext() {
    const item = speakQueue.shift();
    if (!item) { speaking = null; currentSentence = ''; speakerNow(''); if (streamDone) afterSpeech(); return; }
    if (mode !== 'speaking') setMode('speaking');
    const spoken = unmark(item.text); // item.text may hold marked word groups, for the word field
    currentSentence = spoken;
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true; clearTimeout(watchdog);
      if (item.onDone) { speaking = null; currentSentence = ''; return item.onDone(); }
      speakNext();
    };
    const words = spoken.split(/\s+/).length;
    // Engines sometimes never fire onend. While the voice is paused, the wait starts over.
    let watchdog;
    const arm = (ms) => { clearTimeout(watchdog); watchdog = setTimeout(() => (audioPaused ? arm(ms) : finish()), ms); };
    speaking = item;
    const v = curVoice;
    if (v && v.source !== 'browser' && usableVoice(v)) { arm(waitFor(v) + 2500 + words * 520); return speakServer(item, spoken, v, finish, () => arm(2500 + words * 620)); }
    arm(2500 + words * 520);
    speakBrowser(item, spoken, finish);
  }
  // A sentence in a server voice (js/voice-audio.js). If it can't speak, or hasn't started within SERVER_WAIT_MS, the
  // browser's voice says it instead. started: re-arms speakNext's watchdog for the sentence's length.
  function speakServer(item, spoken, v, finish, started) {
    let begun = false, u = null, wait = 0;
    const fallback = (err) => {
      clearTimeout(wait);
      if (speaking !== item || begun) return;
      begun = true;
      if (u) u.cancel();
      if (err) voiceFailed(v, err);
      speakBrowser({ ...item, showWords: false }, spoken, finish); // the word field already has this sentence
    };
    audioPlayer().then((p) => {
      if (speaking !== item) return;
      u = p.speak(spoken, speechFetcher(v, spoken), `${v.id}|${spoken}`);
      if (item.showWords) wordField.sentence(item.text, u);
      wait = setTimeout(() => fallback({ error: `${v.label} took too long`, slow: true }), audioPaused ? 1e9 : waitFor(v));
      u.addEventListener('boundary', () => scene.pulse(0.06 + 0.12 * (scene.state.energy || 0)));
      u.addEventListener('start', () => { clearTimeout(wait); begun = true; voiceBlockNoted = false; speakerNow(v.id); scene.pulse(0.15); echoSpoken(spoken); started(); });
      u.addEventListener('end', () => { if (speaking === item) finish(); });
      u.addEventListener('error', (e) => {
        if (begun) return finish();
        if (e.error === 'not-allowed') { clearTimeout(wait); begun = true; noteVoiceBlocked(); return finish(); }
        fallback(e);
      });
      prefetchNext();
    }, (err) => fallback({ error: `the player didn’t load (${err.message})` }));
  }
  // A sentence in the browser's own voice (speechSynthesis).
  function speakBrowser(item, spoken, finish) {
    const words = spoken.split(/\s+/).length;
    if (!tts) { if (item.showWords) wordField.sentence(item.text, null); setTimeout(finish, 400 + words * 60); return; }
    const u = new SpeechSynthesisUtterance(spoken);
    if (item.showWords) wordField.sentence(item.text, u);
    if (voice) u.voice = voice;
    u.lang = (voice && voice.lang) || cfg.lang; u.rate = 1.02; u.pitch = 1;
    u.onboundary = (ev) => { if (ev.name === 'word' || ev.name === undefined) scene.pulse(0.06 + 0.12 * (scene.state.energy || 0)); };
    let started = false;
    u.onstart = () => { started = true; voiceBlockNoted = false; speakerNow(u.voice ? `browser:${u.voice.voiceURI}` : ''); scene.pulse(0.15); echoSpoken(spoken); };
    u.onend = finish;
    u.onerror = (e) => {
      // Browsers refuse to speak ("not-allowed") until the page has had a click or key press, and when the site's
      // Autoplay setting blocks sound. Without this note the reply would go by in silence.
      if (e.error === 'not-allowed') noteVoiceBlocked();
      finish();
    };
    // Brave (and other Chromium browsers) can leave speech stuck: a silent or finished utterance that still counts as
    // speaking, or the engine left paused, holds every later one in silence until a pause and resume. Clearing and
    // resuming before each sentence, and nudging it once if it hasn't started, keeps the voice going.
    if (!audioPaused) {
      if (tts.speaking || tts.pending) tts.cancel();
      tts.resume();
    }
    tts.speak(u);
    if (!audioPaused) setTimeout(() => { if (!started && currentSentence === spoken && !audioPaused) tts.resume(); }, 1000);
  }
  function afterSpeech() {
    wordField.finish();
    if (mode !== 'speaking' && mode !== 'thinking') return;
    setMode('listening');
    resetIdle();
    if (unspoken.length) ui.note('Say “continue” to hear more.', 6000);
    if (queuedTurn) { const t = queuedTurn; queuedTurn = ''; handleUtterance(t); }
  }
  // "Continue" (or go on, the rest, more) speaks the next of what wasn't said, briefly and with no call to Claude. With nothing left it goes to Claude as usual.
  const CONTINUE_RE = /^\s*(?:[a-z']{1,6}[\s,]+){0,2}(?:contin\w*|conversation|go on|go ahead|keep going|carry on|resume|next|yes|yeah|yep|sure|ok(?:ay)?|please|the rest|more|(?:tell me|say) (?:the rest|more))[\s.!]*$/i;
  function speakRest() {
    const rest = unspoken; unspoken = []; spokenN = 0; spokenW = 0;
    if (rest.length && (mode !== 'speaking' || !readingFrom)) readingFrom = unmark(rest[0]);
    rest.forEach((t) => enqueueSpeech(t, null, true)); // the same limits apply, so what's still over goes back to unspoken
    markStop();
  }
  // The reply's caption marks where its reading stopped, with a play triangle that reads on (speakRest) during a conversation.
  function markStop() {
    const live = mode === 'listening' || mode === 'speaking' || mode === 'thinking';
    ui.setStop(unspoken.length ? unmark(unspoken[0]) : '', live, said.length > 0, readingFrom);
  }
  // The back arrow: while a sentence is being read, the reading stops with the cursor before it (holdReply); after
  // that, each click moves the cursor back one more sentence. The play triangle reads on from the cursor.
  function readBack() {
    if (mode === 'speaking' || mode === 'thinking') return holdReply();
    if (mode !== 'listening' || !said.length) return;
    unspoken.unshift(said.pop()); spokenN = 0; spokenW = 0;
    markStop();
  }
  function holdReply() {
    const back = [speaking, ...speakQueue].filter((it) => it && it.showWords).map((it) => it.text);
    said = said.slice(0, Math.max(0, said.length - back.length));
    unspoken = back.concat(unspoken);
    interrupt();
    markStop();
    if (unspoken.length) ui.note('Paused. Say “continue” to hear the rest.', 5000);
  }
  function interrupt() {
    if (abortCtl) { abortCtl.abort(); stoppingRun(); }
    speakQueue = []; streamDone = true;
    const s = speaking; speaking = null; currentSentence = '';
    if (tts) tts.cancel();
    if (player) player.stop();
    wordField.finish();
    if (s && s.onDone) return s.onDone();
    if (mode === 'speaking' || mode === 'thinking') { setMode('listening'); resetIdle(); }
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (mode === 'speaking' || mode === 'thinking')) holdReply(); });

  // --- one talking tab: voice is on in one of the site's tabs at a time (same origin, same browser). Turning it on in a
  // tab (start, or a conversation begun there) turns it off in the others, which say so and take it back when tapped.
  // A tab out of sight keeps it until another takes it. A tab whose voice went elsewhere takes it back by itself when
  // it's in sight again (with the mic already allowed), unless the other tab is in a conversation.
  const tabId = Math.random().toString(36).slice(2);
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('voice-chat') : null;
  let otherBusy = false;
  const inConversation = () => mode === 'listening' || mode === 'thinking' || mode === 'speaking';
  function claimVoice() {
    if (elsewhere) { elsewhere = false; showState(); }
    if (channel) channel.postMessage({ t: 'claim', id: tabId });
  }
  function yieldVoice() {
    if (mode === 'off') return;
    stop(); releaseMic();
    elsewhere = true; showState();
    emit('elsewhere', {});
  }
  function releaseMic() {
    if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
    clearInterval(soundTimer); micAn = null; soundMs = 0; syncMeter();
    if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
    scene.setLevelSource(null);
  }
  // The site's other tabs with the widget open (otherTabs), counted for Finding This Tab's line on voice going off in them.
  // Each says hello when it opens and bye when it goes; opening the ⚙ panel asks again (roll), dropping any tab that
  // went without saying bye.
  const otherTabs = new Set();
  const showTabCount = () => ui.otherTabs(channel ? otherTabs.size : null);
  function countTabs() {
    if (!channel) return showTabCount();
    otherTabs.clear(); channel.postMessage({ t: 'roll', id: tabId });
    setTimeout(showTabCount, 250);
  }
  if (channel) {
    channel.postMessage({ t: 'hello', id: tabId });
    window.addEventListener('pagehide', () => channel.postMessage({ t: 'bye', id: tabId }));
    window.addEventListener('pageshow', (e) => { if (e.persisted) channel.postMessage({ t: 'hello', id: tabId }); }); // back from the back-forward cache
  }
  if (channel) channel.onmessage = ({ data: d }) => {
    if (!d || d.id === tabId) return;
    if (d.t === 'hello' || d.t === 'roll') { channel.postMessage({ t: 'here', id: tabId, to: d.id }); if (d.t === 'hello') { otherTabs.add(d.id); showTabCount(); } }
    else if (d.t === 'here') { if (d.to === tabId) { otherTabs.add(d.id); showTabCount(); } }
    else if (d.t === 'bye') { otherTabs.delete(d.id); showTabCount(); }
    else if (d.t === 'claim') yieldVoice();
    else if (d.t === 'who' && inConversation()) channel.postMessage({ t: 'busy', id: tabId, to: d.id });
    else if (d.t === 'busy' && d.to === tabId) otherBusy = true;
  };
  function otherTabBusy() {
    if (!channel) return Promise.resolve(false);
    otherBusy = false;
    channel.postMessage({ t: 'who', id: tabId });
    return new Promise((r) => setTimeout(() => r(otherBusy), 250));
  }
  async function autoStart() {
    if (await otherTabBusy()) { elsewhere = true; showState(); return; }
    start();
  }
  const micGranted = () => (navigator.permissions && navigator.permissions.query
    ? navigator.permissions.query({ name: 'microphone' }).then((p) => p.state === 'granted').catch(() => false) : Promise.resolve(false));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { if (shown) { shown.close(); shown = null; } }
    if (!document.hidden && elsewhere && mode === 'off' && cfg.autostart && SR) micGranted().then((ok) => { if (ok && elsewhere && !document.hidden) autoStart(); });
  });

  // --- finding the talking tab: when Claude starts to answer (once a reply) while this tab is out of sight, the local
  // bridge brings it to the front (Bring This Tab Forward, on a Mac), or else a notification shows (Notify Me), and
  // clicking it brings the tab forward: a page can only bring itself forward from a notification's click.
  const TAB_KEY = 'voice-chat:tab';
  const tabOpt = { raise: true, notify: false };
  try {
    const saved = JSON.parse(localStorage.getItem(TAB_KEY) || 'null');
    if (saved) Object.keys(tabOpt).forEach((k) => { if (typeof saved[k] === 'boolean') tabOpt[k] = saved[k]; });
  } catch (e) { /* storage blocked or bad JSON */ }
  const canNotify = 'Notification' in window && window.isSecureContext;
  let notifyNote = '', bridgeFocus = false, shown = null;
  const showTabs = () => ui.setTabs(tabOpt, bridgeFocus && !!FOCUS_APP, canNotify, notifyNote);
  // The app the bridge talks to (by its name on a Mac). Others, such as Firefox and Arc, can't be brought forward this way.
  const FOCUS_APP = (() => {
    const ua = navigator.userAgent, brands = ((navigator.userAgentData && navigator.userAgentData.brands) || []).map((b) => b.brand);
    if (!/Macintosh/.test(ua)) return '';
    if (isBrave) return 'Brave Browser';
    if (brands.includes('Microsoft Edge')) return 'Microsoft Edge';
    if (brands.includes('Google Chrome')) return 'Google Chrome';
    if (!navigator.userAgentData && /Version\/[\d.]+ Safari\//.test(ua)) return 'Safari';
    return '';
  })();
  // On a deployed page, the bridge on this computer is asked only with the site's Access Local setting Enabled (#accesslocal
  // in its Settings menu, localsite.js shouldAccessLocalhost), and only to bring this tab forward. Otherwise a page
  // reaches the bridge only from localhost (viaBridge).
  const accessLocal = () => !viaBridge && !isLocal && typeof window.shouldAccessLocalhost === 'function' && !!window.shouldAccessLocalhost();
  const FOCUS_URL = viaBridge ? cfg.endpoint.replace(/\/?$/, '/focus') : `http://127.0.0.1:${bridgePort}/api/voice-chat/focus`;
  async function checkLocalFocus() {
    if (viaBridge || isLocal) return; // the bridge's status says (checkAgent)
    const on = accessLocal() && !!FOCUS_APP && await fetch(FOCUS_URL, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).then((r) => !!r.focus).catch(() => false);
    if (on !== bridgeFocus) { bridgeFocus = on; showTabs(); }
  }
  document.addEventListener('accesslocalChanged', () => checkLocalFocus()); // localsite.js, when Access Local changes
  setTimeout(checkLocalFocus, 1500);
  async function askToNotify() {
    notifyNote = '';
    let p = Notification.permission;
    if (p === 'default') p = await Notification.requestPermission().catch(() => 'denied');
    if (p !== 'granted') {
      tabOpt.notify = false; store(TAB_KEY, JSON.stringify(tabOpt));
      notifyNote = 'Notifications are blocked for this site. Allow them in the address bar’s site settings, then turn this on again.';
    }
    showTabs();
  }
  // A mark of zero-width characters, added to the title for the moment, so the bridge can tell this tab from others
  // on the same page.
  const makeMark = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => '​‌‍⁠'[n & 3]).join('');
  async function raiseTab() {
    const mark = makeMark();
    document.title += mark;
    try {
      const res = await fetch(FOCUS_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ app: FOCUS_APP, url: location.href, mark }) });
      const r = await res.json().catch(() => ({}));
      if (!r.ok) console.warn('[voice-chat] bringing this tab forward:', r.error || res.status);
      return !!r.ok;
    } catch (e) { return false; } finally { document.title = document.title.split(mark).join(''); }
  }
  function notifyHere() {
    if (!canNotify || Notification.permission !== 'granted') return;
    try {
      if (shown) shown.close();
      const n = shown = new Notification(`${shownName()} is answering`, { body: document.title || location.pathname, tag: 'voice-chat', silent: true });
      n.onclick = () => { window.focus(); n.close(); };
      n.onclose = () => { if (shown === n) shown = null; };
    } catch (e) { /* not allowed here */ }
  }
  async function lookHere() {
    if (lookedHere) return;
    lookedHere = true;
    if (!document.hidden) return;
    if (tabOpt.raise && bridgeFocus && FOCUS_APP && await raiseTab()) return;
    if (tabOpt.notify) notifyHere();
  }
  showTabs();

  // --- reporting this tab to the local bridge every 10 seconds, so http://localhost/ (desktop/localhost.mjs) can list the
  // tabs using it in every browser, and turn the widget off in one of them: the bridge's reply then says to stop.
  const PRESENCE_URL = cfg.endpoint.replace(/\/?$/, '/presence');
  const BROWSER = isBrave ? 'Brave' : (() => {
    const ua = navigator.userAgent;
    return /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  })();
  function reportTab(gone) {
    const track = micStream && micStream.getAudioTracks()[0];
    const body = new Blob([JSON.stringify(gone ? { id: tabId, gone: true } : {
      id: tabId, url: location.href, title: document.title.replace(/[\u200b\u200c\u200d\u2060]/g, ''), browser: BROWSER, app: FOCUS_APP,
      mic: track && track.readyState === 'live' ? track.label : '', state: elsewhere && mode === 'off' ? 'elsewhere' : mode,
      paused: audioPaused || motionPaused || listenPaused, hidden: document.hidden, automated: !!navigator.webdriver,
    })], { type: 'text/plain' });
    if (gone) { try { navigator.sendBeacon(PRESENCE_URL, body); } catch (e) { /* closing */ } return; }
    fetch(PRESENCE_URL, { method: 'POST', body }).then((r) => r.json()).then((r) => {
      if (r && r.stop && mode !== 'off') { stop(); releaseMic(); ui.note('Voice was turned off in this tab from http://localhost/.', 10000); }
    }).catch(() => { /* bridge not running */ });
  }
  if (viaBridge) {
    setTimeout(reportTab, 1000);
    setInterval(reportTab, 10000);
    document.addEventListener('visibilitychange', () => reportTab());
    window.addEventListener('pagehide', () => reportTab(true));
  }

  // --- lifecycle
  async function start() {
    if (mode !== 'off' && mode !== 'error') return;
    loadVoices();
    await statusReady; // whether the bridge can turn speech into text (transcriber)
    if (!SR && (!bridgeSttReady() || speechOff())) {
      setMode('wake');
      if (!speechOff()) ui.note(noSrNote(), 10000);
      ui.showInput(); ui.openSettings(); // the Listening settings: the bridge, or speech input turned back on
      return;
    }
    const mic = cfg.micLevel ? await startMicLevel() : true;
    if (mic === 'denied') { setMode('error'); ui.note('Microphone access was blocked. Allow it in the address bar, then tap the button. You can also type.', 12000, true); ui.showInput(); ui.openSettings(); return; }
    claimVoice();
    setMode('wake');
    if (wantBridgeStt() || !SR) listenVia(true); else startRecognition();
  }
  function stop() {
    interrupt(); stopRecognition(); bridgeRec.stop(); viaBridgeStt = false; clearTimeout(idleTimer);
    setMode('off'); scene.applyMood(MOODS.idle);
  }

  // The agent's names (agentNames): shown in the controls, and listened for. Empty goes back to Claude.
  function setNames(list) {
    agentNames = parseNames(Array.isArray(list) ? list.join(',') : list);
    if (!agentNames.length) agentNames = ['Claude'];
    nameRes();
    ui.rename(shownName());
    ui.setPaused(audioPaused, motionPaused, listenPaused); showState(); syncPlayButton();
  }
  if (shownName() !== 'Claude') ui.rename(shownName());

  setMode('off');
  if (cfg.autostart && SR && navigator.permissions && navigator.permissions.query) {
    micGranted().then((ok) => { if (ok) autoStart(); });
  }

  window.VoiceChat = {
    start, stop, interrupt,
    /** The words, summary and important text stay up after a conversation ends, until the next reply; this clears them sooner. */
    clearWords: () => { wordField.clear(); ui.important(''); },
    /** Pause (true) or resume (false) Claude's voice, or its motion: the canvas and floating words. */
    pauseAudio: (p = true) => setAudioPaused(p),
    pauseMotion: (p = true) => setMotionPaused(p),
    /** Open the /keys page's list of keys on this page, as the "Set My Keys" button does. */
    openKeys: () => setMyKeys(),
    end: () => endConversation(true),
    /** Stops what Claude is saying, or replying, now; the conversation goes on, listening. Such as a page's question cut
        short for the next one (engine/js/trivia.js). */
    stop: () => { if (mode === 'speaking' || mode === 'thinking') interrupt(); },
    /** Resumes Claude after the pause button held it (voice, motion and listening), as the play button does. */
    resume: () => { if (audioPaused || motionPaused || listenPaused) hold(false); },
    /** Asks Claude something unspoken, outside the conversation: resolves to { mood, actions, text } or null. tools: page tool names it may pick. */
    consult: (prompt, tools, o) => consult(prompt, tools, o),
    /** Feed text as if it were spoken (useful for testing and for custom inputs). */
    /** Claude asks this question aloud, then listens for the answer. context: optional framing sent first in a new conversation.
        note: optional framing for this question only, sent unspoken just before it, such as its answer. */
    ask: (question, context, note) => askAloud(question, context, note),
    /** Makes a question ready to speak, so a later ask() of the same text starts at once. { freeOnly: true }: only in a
        voice with no fee for its use (Kokoro), for a question that may never be asked. */
    prepare: (question, opts) => prepareSpeech(question, opts),
    /** Show the typing box and put the cursor in it, for an answer typed rather than spoken. */
    focusInput: () => ui.showInput(true),
    /** The agent's names, as a list or comma-separated ("Little Bird, Sparrow"): the first is shown, and any starts a conversation. Empty for Claude. */
    setNames,
    get names() { return agentNames.slice(); },
    /** Closes the typing box and the captions, such as for a page's panel opening where they show. */
    hideText: () => ui.hideText(),
    /** Whether this browser can hear speech (not Brave, which turns the service off, and not one without it). */
    get canListen() { return !!SR || bridgeSttReady(); },
    say(text) { if (mode === 'off' || mode === 'wake' || mode === 'error') { const m = text.match(WAKE_RE); if (m) return beginConversation(text.slice(m.index + m[0].length).trim()); return beginConversation(text, true); } if (mode === 'speaking' || mode === 'thinking') interrupt(); handleUtterance(text); },
    setMood: (m) => scene.applyMood(typeof m === 'string' ? MOODS[m] || { mood: m } : m),
    on(type, fn) { (listeners[type] = listeners[type] || []).push(fn); return () => { listeners[type] = listeners[type].filter((f) => f !== fn); }; },
    get state() { return mode; },
    /** Whether listening is paused (the pause button), so a page's "I'm listening" can go. */
    get listenPaused() { return listenPaused; },
    /** The voices to offer as buttons (2 to 10, below a Talk Circle): [{ id, name, label, source, lang, note, on, failed }].
        The "voices" event (voice-chat:voices) tells when they, or which are on, change. */
    voices: () => loadVoices().then(() => voiceChoices()),
    /** Every voice available here, by id, including those not offered as buttons. */
    allVoices: () => loadVoices().then(() => allVoices().map((v) => ({ id: v.id, name: v.name, label: v.label, source: v.source, lang: v.lang }))),
    /** Turns on these voices (ids from voices()); several take turns. Each one newly on greets you. */
    setVoicePool: (ids) => setVoicePool(ids),
    toggleVoice: (id, on) => toggleVoice(id, on),
    /** Plays a voice's greeting, as when it's turned on, without turning it on or off. Not over a reply. */
    hearVoice: (id) => hearVoice(id),
    get voicePool() { return poolIds().slice(); },
    /** The voice speaking now: { id, name, label }. */
    get voice() { return curVoice && { id: curVoice.id, name: curVoice.name, label: curVoice.label }; },
    /** Whether voice is off here because another of the site's tabs turned it on. */
    get elsewhere() { return elsewhere; },
    get history() { return history.slice(); },
    config: cfg,
    moods: Object.keys(MOODS),
  };
})();
