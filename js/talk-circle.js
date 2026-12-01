/* Talk circle: a large see-through circle that pulses slowly and shows one brief question at a time in large
   type, for people to answer by voice, such as seniors and people living with dementia. A tap or click on it has
   the voice widget (engine/js/voice-chat.js) ask the question aloud and listen for the answer, and Claude replies
   warmly with a gentle follow-up. Without the voice widget, the browser just reads the question aloud. The left and
   right arrow keys move through the questions (arrowKeys), or the songs while music plays.
   Styles are in engine/css/talk-circle.css. Used by project/goals (above its tabs), project/care
   (centered), engine/index.html, profile/footprint (data-talk on its #fullscreen, localsite.js initFullscreenTalk) and any
   page whose #fullscreen localsite adds when the Earth map opens (insertFullscreen). TALK_ALL_PAGES in localsite.js
   adds it to every page's #fullscreen.

   Each folder has its own questions. Two ways to add the circle:
   - Declared: <div data-talk-circle="talk-circle.yaml"></div>, centered in that div, with the questions (and an
     optional context for Claude) from the .yaml file beside the page. Add data-talk-local to show it only on
     localhost and the sites with a backend for Claude's replies, such as cloud.model.earth (engine/index.html). The page links css/talk-circle.css for its styles:
       context: "How Claude replies..."   (optional, else TALK_CONTEXT below)
       questions:
         - text: "What's a song you love?"
   - From a page's script: TalkCircle.init({ parent, place, show, side, avoid, context }), then TalkCircle.setQuestions(list).
     place(area) positions the circle's area (a fixed area, say) and sets --talk-d, its diameter, returning whether
     it shows. Without it, the circle is centered in its area, as large as fits, up to 440px. show() says whether it
     shows there. side() returns a free box on the page ({ top, left, width, height }, in the window, and min, the
     smallest diameter it shows at there, else TALK_MIN) or null: while it returns one, the circle is centered in that
     box instead, as beside open page tabs (placeSide).

   When the widget's large words start (a reply being spoken), the circle shrinks to 40% and moves to a clear part
   of its area, which the words then keep clear of (data-words-avoid). Meanwhile it shows only the start of the
   next question ("What was your…"): Claude's follow-up question once the reply has it, else the next one in the
   list. A tap stops the reply and asks that question. Once the reply has been spoken, the circle comes back and
   shows the question in full. Large words the circle crosses fade to TALK_DIM, so its question stays readable.
   When the conversation ends ("Thanks"), the question showing then stays, and the list moves on after TALK_MS.
   While localsite's lower-left panel (#beanPanel, opened by the bean or the Earth map's tune circle) is open, the
   circle moves up above it, smaller if it has to be, and its voice buttons hide (liftAbove).

   Before a conversation begins, a row of 2 to 10 voices from the widget (VoiceChat.voices()) shows below the circle as
   toggles: several can be on, and they take turns. Each greets you when it's turned on. The row is one line of up to
   VOICES_ROW (fewer when they don't fit), with those turned on among them, and a + at its right end that shows the rest
   (and then a − to go back to one line), and an ⓘ after it that shows the voice commands. Once a conversation begins
   (a tap on the circle, speech or typing), the row hides, and voices change in the widget's ⚙ panel instead, which
   shares the same choice. Claude can bring the row back (show_voices) until the conversation ends.

   The ⓘ opens the commands on their Voices tab (info=voices in the hash): Weather, Voices, Locations and Music tabs over
   the left 2/3 of #fullscreen (localsite's page tabs, localsite/js/page-tabs.js), each a README from info/ beside this
   folder, also opened when the person says "Show commands" and closed by the ⓘ, the tabs' × or "Hide commands". With
   #info=voices (or another tab) in the hash, they open on load, and otherwise they start in localsite's mini nav pill,
   as its expand icon. While they're open, the circle moves to the space at their right (placeSide).

   Music trivia (TRIVIA): questions from feed/music beside this folder, asked aloud with a clip of each song (js/trivia.js).
   The Music tab shows the question under way above its commands and feed/music/README.md, and opens as a quiz starts.
   With the tabs closed, the question shows at the bottom of the left 2/3 instead (syncFloat).
   Its Play Music button closes the tabs and plays every clip in turn. Meanwhile the circle moves to its right position
   and shows the song's image (the CSV's Image, credited in its tooltip, as during a trivia question) behind its title, with its artist and year below, and round arrows near its bottom (in a fixed place, with the clip's source between them)
   step back and forward through the songs, as the left and right arrow keys do (arrowKeys). A tap pauses and resumes.

   Location Impacts (the Locations tab): the Impact Map fills #fullscreen in place of the Earth map, and the impact tables
   open in page tabs in front of it, where the commands were (profile/footprint/js/footprint-layout.js FootprintStage).
   The tab has a button for each above its README. A page without the footprint layout (engine/ and profile/footprint/
   have it) gets it, hidden, the first time one is asked for.

   Moving it (on any page with #fullscreen, not where the page places it): a swipe on the circle sends it the way it went, to the right
   half of #fullscreen, back to the center, or into a corner as a small talk icon: the upper left, the lower left, or
   the lower right before the voice widget's ⚙ (its slot "talk"). The swipe icon after "Tap the circle, then answer out
   loud" sends it to the right and back. A tap on the talk icon brings the circle back, and a swipe on it moves it to
   another corner. Where it is stays for the next visit (localStorage). Pages can make room: profile/footprint's map
   panel moves down below the icon in the upper left (footprint-map.css).
   A page where the circle isn't large at first starts with the icon: data-talk-icon on the circle's div or on
   #fullscreen names the corner, lower-right when empty (profile/trade/advantage/, by localsite.js initFullscreenTalk).
   The widget's "Enable voice" (its voice-chat:enable event) then brings the circle back, as a tap on the icon does.

   Page actions (localsite.js registerPageTool, run from an action tag in Claude's reply): show_voices, hide_voices,
   show_commands, hide_commands, move_talk_circle, show_impact_map, hide_impact_map, show_impact_tables and hide_impact_tables. set_voices, which turns voices on or off, is the widget's own (voice-chat.js), and
   trivia_question, trivia_answer and trivia_end are trivia.js's. */
(function () {
  "use strict";
  if (window.TalkCircle) return;
  const SCRIPT = document.currentScript?.src || "";

  const TALK_MS = 20000; // Each question stays this long
  const TALK_SMALL = 0.4; // The circle's size while the large words show
  const TALK_DIM = 0.15; // The opacity of large words under the circle
  const TALK_MAX = 440, TALK_MIN = 220; // The circle's largest diameter, and the smallest it shows at
  const TALK_CONTEXT = "I'm talking with you through the page's conversation circle, which asks brief, friendly questions for older adults, including people living with dementia. It's asking me the question that follows. When I answer, reply warmly in one or two short, simple sentences. Never correct me, quiz me or ask what I remember. Then ask one easy, open question about what I said. If I seem confused or upset, reassure me and gently change the subject.";
  const HINTS = {
    idle: () => (answerAloud() ? "Tap the circle, then answer out loud" : typeof window.VoiceChat?.ask === "function" ? "Tap the circle, then type your answer below." + (speechBrowsers() && `\nFor speech input use\n${speechBrowsers()}.`) : "Tap the circle to hear the question"),
    listening: () => (answerAloud() ? "I'm listening…" : "Type to respond…"),
    thinking: () => "One moment…",
    speaking: () => "",
    error: () => "Voice isn't available in this browser",
  };

  // Whether Chrome's speech input works. It does once the microphone is allowed (engine/js/voice-chat.js, by SR):
  // then Chrome is asked for a spoken answer and suggested to browsers without speech input. False treats Chrome
  // on Mac as typing only (a typed answer, with Safari suggested), though the widget still listens there.
  const CHROME_SPEECH = true;
  // A browser whose speech input works on this device, for when this one's doesn't (Firefox has none, and Brave
  // turns off the service behind it): Safari on Mac, iPhone and iPad, Edge on Windows, and Chrome with CHROME_SPEECH.
  // Elsewhere, as on Linux without CHROME_SPEECH, no browser is suggested.
  function speechBrowsers() {
    const ua = navigator.userAgent, platform = navigator.userAgentData?.platform || navigator.platform || "";
    if (/iPhone|iPad|iPod/.test(ua) || (/mac/i.test(platform) && navigator.maxTouchPoints > 1)) return "Safari";
    if (/mac/i.test(platform)) return CHROME_SPEECH ? "Safari or Chrome" : "Safari";
    if (/win/i.test(platform)) return CHROME_SPEECH ? "Edge or Chrome" : "Edge";
    return CHROME_SPEECH && /android|linux|cros|chrome os/i.test(ua + platform) ? "Chrome" : "";
  }
  // The voice widget's answer when it's loaded. Brave has SpeechRecognition but turns off the service behind it, and
  // iOS browsers other than Safari have it without the permission to use it.
  const canListen = () => (typeof window.VoiceChat?.canListen === "boolean" ? window.VoiceChat.canListen : !navigator.brave && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent) && !!(window.SpeechRecognition || window.webkitSpeechRecognition));
  // Whether the circle asks for a spoken answer: where the browser can listen, except Chrome on Mac without CHROME_SPEECH.
  const chromeMac = (() => {
    const brands = navigator.userAgentData?.brands;
    const chrome = brands ? brands.some((b) => b.brand === "Google Chrome") : /Chrome\//.test(navigator.userAgent) && !/Edg\/|OPR\/|Vivaldi/.test(navigator.userAgent);
    return chrome && /mac/i.test(navigator.userAgentData?.platform || navigator.platform || "") && navigator.maxTouchPoints < 2;
  })();
  const answerAloud = () => canListen() && (CHROME_SPEECH || !chromeMac);
  const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  let opts = {}, area = null, slot = null, zone = null;
  let questions = [], at = 0, timer = null, talking = false;
  let text = "", asked = "", small = false, spot = null, wordsField = null, dimFrame = 0;
  let held = ""; // the question showing while the widget listens, kept when the conversation ends ("Thanks")
  let voicesRow = null, voicesDone = false; // the voice buttons, and whether a conversation has begun (they're gone)
  let voiceList = [], voicesMore = false; // the voices for the row, and whether the + has shown them all
  const VOICES_ROW = 5; // the most voice buttons in the row before the + shows the rest
  let voicesAsked = false; // Claude showed the row during a conversation (show_voices), so it stays until the conversation ends
  let infoTabs = null; // The commands' page tabs, once opened
  const INFO = SCRIPT ? new URL("../info/", SCRIPT).href : "/engine/info/";
  const INFO_TABS = [["weather", "Weather"], ["voices", "Voices"], ["locations", "Locations"], ["music", "Music"]];
  const FEED = SCRIPT ? new URL("../../feed/", SCRIPT).href : "/feed/";
  // Trivia sets (js/trivia.js), each shown in a commands tab above its commands and its own README.
  const TRIVIA = [{
    id: "georgia-music", title: "Georgia Music", about: "Georgia music", tab: "music", group: "City", groupPlural: "Georgia cities",
    csv: `${FEED}music/georgia-music-trivia-all.csv`, readme: `${FEED}music/README.md`,
    reveal: ["Artist (Musician/Band)", "Song", "Year", "Georgia Connection"],
  }];
  let trivia = null; // js/trivia.js, loading or loaded
  let music = null; // The song playing (Trivia.music), while the circle shows it
  let arrows = null; // The song arrows, with the clip's source between them
  // Where the circle is in #fullscreen (moveTo): center, right, or a small talk icon (dock) in a corner. fullPos is
  // where a tap on the icon brings it back to. swipeIcon: the button after the hint that sends it right and back.
  // A corner is kept for the next page load, but the right isn't: the circle starts centered, and goes right on its
  // own only while the bean's panel or page tabs (#infoTabs) are open, returning to the center as they close.
  const POSITIONS = ["center", "right", "upper-left", "lower-left", "lower-right"];
  const CORNERS = ["upper-left", "lower-left", "lower-right"];
  const POS_KEY = "talkCirclePosition";
  let pos = "center", fullPos = "center", dock = null, swipeIcon = null;
  try {
    const saved = JSON.parse(localStorage.getItem(POS_KEY) || "{}");
    if (CORNERS.includes(saved.pos)) pos = saved.pos;
  } catch (e) { /* Not kept in this browser */ }

  function el(tag, attrs = {}, ...children) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) k === "text" ? (e.textContent = v) : e.setAttribute(k, v);
    e.append(...children);
    return e;
  }
  // While a conversation from the circle is on, html.talk-circle-talking hides what's marked .talk-circle-hide (talk-circle.css).
  function setTalking(on) {
    talking = on;
    document.documentElement.classList.toggle("talk-circle-talking", on);
  }
  const part = (name) => zone?.querySelector(`.talk-circle-${name}`);

  // Options: parent (where the area goes, else the body), area (an element to use as the area instead), place
  // (see above), show (whether the circle may show now, else only its talk icon in a corner, as project/goals while its
  // tabs are open), avoid (a selector for what the small circle keeps clear of, besides the large words), context
  // (for Claude) and questions.
  function init(options = {}) {
    if (zone) return api;
    opts = { avoid: ".voice-chat-ui", context: TALK_CONTEXT, ...options };
    // A div acting as a button, so the swipe icon in its hint can be a button of its own.
    zone = el("div", { role: "button", tabindex: "0", class: "talk-circle", "data-state": "idle", "data-words-avoid": "" },
      el("span", { class: "talk-circle-question" }), el("span", { class: "talk-circle-hint" }), el("span", { class: "talk-circle-links" }));
    zone.addEventListener("click", ask);
    zone.addEventListener("keydown", (e) => {
      if (e.target !== zone || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      ask();
    });
    swipeable(zone);
    swipeIcon = el("button", { type: "button", class: "talk-circle-swipe" });
    swipeIcon.innerHTML = `<svg viewBox="0 0 34 20" width="34" height="20" aria-hidden="true"><circle cx="8" cy="10" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M17 10h13M25 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    swipeIcon.addEventListener("click", (e) => { e.stopPropagation(); moveTo(pos === "right" ? "center" : "right"); });
    dock = el("button", { type: "button", class: "talk-circle-dock", "aria-label": "Talk circle", title: "Tap to bring back the talk circle, or swipe to move it" });
    dock.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 10.5v2M12 9v5M15 10.5v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    dock.hidden = true;
    dock.addEventListener("click", () => moveTo(fullPos));
    swipeable(dock);
    area = opts.area || el("div");
    area.classList.add("talk-circle-area");
    area.hidden = true;
    // The circle's slot keeps its full size while the circle shrinks inside it, so what's beside it in the area
    // (project/care: the title below it) stays put. It goes first, before what the page put in the area.
    const arrow = (dir, label, d) => {
      const b = el("button", { type: "button", class: "talk-circle-arrow", "aria-label": label, title: label });
      b.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      b.addEventListener("click", (e) => { e.stopPropagation(); window.Trivia?.step(dir); });
      return b;
    };
    arrows = el("div", { class: "talk-circle-arrows" },
      arrow(-1, "Previous song", "M15 5l-7 7 7 7"), el("span", { class: "talk-circle-source" }), arrow(1, "Next song", "M9 5l7 7-7 7"));
    arrows.hidden = true;
    slot = el("div", { class: "talk-circle-slot" }, zone, arrows);
    voicesRow = el("div", { class: "talk-circle-voices", role: "group", "aria-label": "Voices" });
    voicesRow.hidden = true;
    area.prepend(slot, voicesRow);
    // With info in the hash, its tab opens. Otherwise the commands start closed in localsite's mini nav pill, as its expand icon.
    if (/(^|[#&])info=/.test(location.hash)) commands().catch(() => {});
    else commands().then((set) => { if (!set.isOpen()) window.miniNavClosed?.(set.el); }).catch(() => {});
    loadTrivia().catch((e) => console.warn("[talk-circle] trivia", e));
    if (!area.isConnected) (opts.parent || document.body).append(area);
    // Starting as the talk icon (data-talk-icon), whatever this browser last chose; a move from it is kept as usual.
    const startIcon = area.dataset.talkIcon ?? fullscreenOf()?.dataset.talkIcon;
    if (startIcon != null && movable()) pos = CORNERS.includes(startIcon) ? startIcon : "lower-right";
    // The voice widget's events don't bubble up from its target (#fullscreen), so they're heard capturing.
    document.addEventListener("voice-chat:state", (e) => {
      const st = e.detail?.state;
      watchWords();
      registerTools(); // Again once localsite.js has registerPageTool, which also offers them to WebMCP
      if (docked() && dock.slot !== "talk") placeDock(!dock.hidden); // Into the widget's row, once it's there
      if (!voicesRow?.childElementCount) showVoices(); // The widget has loaded
      showLinks(); // Not needed once the widget has loaded
      if (st !== "speaking") setSmall(false); // The reply has been spoken, or cut short
      if (!talking) return;
      if (st === "listening") held = text;
      if (st === "off" || st === "error") { setTalking(false); setState(st === "error" ? "error" : "idle"); syncTimer(); }
      else if (HINTS[st]) setState(st);
      // Without voice input, the cursor goes in the widget's typing box for the answer.
      if (st === "listening" && !answerAloud() && typeof window.VoiceChat?.focusInput === "function") window.VoiceChat.focusInput();
    }, true);
    document.addEventListener("voice-chat:reply", (e) => {
      if (!talking) return;
      const q = (String(e.detail?.text || "").match(/[^.!?]*\?/g) || []).pop()?.trim();
      if (q && q.length <= 140) showText(q);
    }, true);
    // Once the widget knows whether it can listen through the bridge (speech to text for browsers without their own),
    // the hint asks for a spoken or typed answer to match.
    document.addEventListener("voice-chat:stt", () => { if (!talking) setState("idle"); }, true);
    // While the widget's pause button holds listening, the circle doesn't say it's listening.
    document.addEventListener("voice-chat:pause", () => { if (zone?.dataset.state === "listening") setState("listening"); }, true);
    document.addEventListener("voice-chat:voices", (e) => showVoices(e.detail?.choices), true);
    document.addEventListener("voice-chat:start", endVoices, true);
    document.addEventListener("voice-chat:enable", () => { if (docked()) moveTo(fullPos); }, true); // "Enable voice"
    document.addEventListener("voice-chat:end", () => { if (voicesAsked) { voicesAsked = false; endVoices(); } }, true);
    // The question showing when the conversation ended stays, in full, rather than the one the farewell's small circle
    // offered. A fresh TALK_MS passes before the next one.
    document.addEventListener("voice-chat:end", () => {
      if (!talking) return;
      setTalking(false);
      setState("idle");
      if (held) showText(held, true);
      held = "";
      if (timer) { clearInterval(timer); timer = null; }
      syncTimer();
    }, true);
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", () => { renderVoices(); place(); });
    // The lower-left panel opening, closing, or moving or resizing while open (beanPanel)
    let watched = null;
    const watchPanel = () => {
      const panel = document.getElementById("beanPanel");
      if (panel && panel !== watched) { watched = panel; new MutationObserver(place).observe(panel, { attributes: true, attributeFilter: ["style", "class"] }); }
    };
    let wasBean = document.documentElement.classList.contains("beanPanelOpen");
    new MutationObserver(() => {
      const now = document.documentElement.classList.contains("beanPanelOpen");
      if (now === wasBean) return;
      wasBean = now; watchPanel(); renderVoices(); place();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("hashchange", showLinks);
    document.addEventListener("visibilitychange", syncTimer);
    document.addEventListener("keydown", arrowKeys);
    if (opts.questions) setQuestions(opts.questions);
    else place();
    registerTools();
    showVoices();
    if (document.readyState !== "complete") window.addEventListener("load", () => showVoices(), { once: true }); // The widget may load after the circle
    return api;
  }

  // Without the voice widget (no backend for the page's site), the circle can only read its question aloud, so
  // below its hint it links to where Claude can answer. On a local page, that's the same page on the local CloudRoot
  // Worker on port 3701 when it's running (AGENTS.md), and neighborhood.org, or else neighborhood.org and
  // cloud.model.earth. On a public site without a backend (localsite.js agentsBackend()), it's cloud.model.earth.
  const LOCAL_PORT = 3701;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.hostname.endsWith(".localhost");
  const backend = () => typeof window.agentsBackend === "function" ? window.agentsBackend()
    : ["cloud.model.earth", "neighborhood.org"].includes(location.hostname.replace(/^www\./, ""));
  let portUp = null;
  function portCheck() {
    if (portUp) return portUp;
    portUp = location.port === String(LOCAL_PORT) ? Promise.resolve(false)
      : fetch(`http://${location.hostname}:${LOCAL_PORT}/`, { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(2000) })
        .then(() => true, () => false);
    return portUp;
  }
  function showLinks() {
    const links = part("links");
    if (!links) return;
    if (zone.dataset.state !== "idle" || (music && !talking) || typeof window.VoiceChat?.ask === "function" || (!local && backend())) { links.replaceChildren(); return; }
    const path = location.pathname + location.search + location.hash;
    // A tap on a link follows it, without the circle asking its question too.
    const link = (origin, label, href = origin + path) => {
      const a = el("a", { href, text: label });
      a.addEventListener("click", (e) => e.stopPropagation());
      return a;
    };
    if (!local) { links.replaceChildren("Visit ", link("", "cloud.model.earth", "https://cloud.model.earth"), " to interact"); return; }
    portCheck().then((up) => {
      if (zone.dataset.state !== "idle" || typeof window.VoiceChat?.ask === "function") return;
      links.replaceChildren(...(up
        ? ["Interact on ", link(`http://${location.hostname}:${LOCAL_PORT}`, String(LOCAL_PORT)), " or ", link("https://neighborhood.org", "Neighborhood.org")]
        : ["Interact at ", link("https://neighborhood.org", "Neighborhood.org"), " or ", link("https://cloud.model.earth", "cloud.model.earth")]));
    });
  }

  // The voice buttons below the circle, until a conversation begins. choices: from the widget's voices event, else asked for.
  function showVoices(choices) {
    if (!voicesRow || voicesDone) return;
    const vc = window.VoiceChat;
    if (typeof vc?.voices !== "function") return;
    if (!voicesAsked && ["listening", "thinking", "speaking"].includes(vc.state)) return endVoices();
    if (!choices) { vc.voices().then((c) => showVoices(c), () => {}); return; }
    const had = !voicesRow.hidden;
    voiceList = choices;
    voicesRow.hidden = choices.length < 2;
    renderVoices();
    if (had !== !voicesRow.hidden) place();
  }
  function voiceButton(v) {
    const b = el("button", { type: "button", class: `talk-circle-voice${v.failed ? " failed" : ""}`, "aria-pressed": String(!!v.on),
      title: v.failed ? `Not speaking: ${v.failed}` : [v.note, v.on ? "Tap to turn off" : "Tap to hear this voice and turn it on"].filter(Boolean).join(". ") },
      el("span", { text: v.name }), el("small", { text: v.source === "browser" ? "Browser" : v.label }));
    b.addEventListener("click", (e) => { e.stopPropagation(); window.VoiceChat?.toggleVoice(v.id); });
    return b;
  }
  // One line of up to VOICES_ROW voices, those turned on first to be kept, in the list's order, and one fewer at a time
  // until they fit with the + after them. With the + pressed, all of them, and a − to go back.
  function renderVoices() {
    if (!voicesRow) return;
    for (let limit = VOICES_ROW; ; limit--) {
      let shown = voiceList;
      if (!voicesMore && voiceList.length > limit) {
        const keep = new Set(voiceList.filter((v) => v.on).slice(0, limit));
        for (const v of voiceList) { if (keep.size >= limit) break; keep.add(v); }
        shown = voiceList.filter((v) => keep.has(v));
      }
      const buttons = shown.map(voiceButton);
      if (voiceList.length > shown.length || (voicesMore && voiceList.length > VOICES_ROW)) {
        const more = el("button", { type: "button", class: "talk-circle-voice talk-circle-more", "aria-expanded": String(voicesMore),
          title: voicesMore ? "Fewer voices" : "More voices", "aria-label": voicesMore ? "Fewer voices" : "More voices" });
        more.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${voicesMore ? "M5 12h14" : "M12 5v14M5 12h14"}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
        more.addEventListener("click", (e) => { e.stopPropagation(); voicesMore = !voicesMore; renderVoices(); place(); });
        buttons.push(more);
      }
      const info = el("button", { type: "button", class: "talk-circle-voice talk-circle-more talk-circle-info", title: "Commands",
        "aria-label": "Commands", "aria-controls": "infoTabs", "aria-expanded": String(commandsShown()) });
      info.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="7" r="1.6" fill="currentColor"/><path d="M12 11v7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
      info.addEventListener("click", (e) => { e.stopPropagation(); if (commandsShown()) hideCommands(); else showVoicesTab().catch((err) => console.warn(err.message)); });
      buttons.push(info);
      voicesRow.replaceChildren(...buttons);
      const first = voicesRow.firstElementChild;
      if (voicesMore || limit <= 1 || !first?.offsetHeight || voicesRow.offsetHeight <= first.offsetHeight * 1.5) break;
    }
  }
  function endVoices() {
    if (voicesDone || !voicesRow) return;
    voicesDone = true;
    voicesAsked = false;
    voicesRow.hidden = true;
    place();
  }
  // The row again, during a conversation too, for show_voices. Resolves to its voices, or throws why it can't show.
  async function revealVoices() {
    const vc = window.VoiceChat;
    if (!voicesRow || typeof vc?.voices !== "function") throw new Error("The voice buttons aren't on this page");
    if (area.hidden) throw new Error("The talk circle isn't showing on this page now");
    const choices = await vc.voices();
    if (choices.length < 2) throw new Error("Only one voice is available here");
    voicesDone = false;
    voicesAsked = true;
    showVoices(choices);
    return choices;
  }

  // The commands' tabs (localsite/js/page-tabs.js, loaded by localsite.js's loadPageTabs the first time), made once.
  async function commands() {
    if (infoTabs) return infoTabs;
    const tabs = window.PageTabs || (typeof window.loadPageTabs === "function" ? await window.loadPageTabs() : null);
    if (!tabs) throw new Error("The commands need localsite (localsite/js/page-tabs.js)");
    infoTabs ||= tabs.create({ id: "infoTabs", label: "Commands", hash: "info", onChange: syncInfo, onClose: syncInfo,
      tabs: INFO_TABS.map(([name, label]) => {
        const set = TRIVIA.find((t) => t.tab === name);
        if (set) return { name, label, render: (panel) => triviaPanel(panel, set, `${INFO}${name}.md`) };
        if (name === "locations") return { name, label, render: (panel) => locationsPanel(panel, `${INFO}${name}.md`) };
        return { name, label, readme: `${INFO}${name}.md` };
      }) });
    syncInfo();
    return infoTabs;
  }
  // A README into a commands panel (loadMarkdown, else as plain text).
  function readmeInto(panel, path, id) {
    const md = el("div", { class: "pagetabs-readme", id });
    panel.append(md);
    if (typeof window.loadMarkdown === "function") window.loadMarkdown(path, md.id, "_parent", 1);
    else fetch(path).then((r) => (r.ok ? r.text() : "")).then((text) => md.append(el("pre", { text })));
    return md;
  }
  // A trivia tab: the question under way (Trivia.card), then the tab's commands and the set's README.
  function triviaPanel(panel, set, readme) {
    const cardSlot = el("div");
    panel.append(cardSlot);
    loadTrivia().then((t) => t.card(cardSlot, set.id)).catch(() => {});
    [readme, set.readme].forEach((path, i) => {
      const md = readmeInto(panel, path, `infoTabs-${set.tab}-md${i}`);
      if (i) md.style.marginTop = "28px";
    });
  }

  // Location Impacts: the Impact Map filling #fullscreen and the impact tables in page tabs in front of it
  // (profile/footprint/js/footprint-layout.js FootprintStage). A page without the footprint layout loads that script the
  // first time, and its first command adds the layout, hidden, for the map and tables (FootprintStage.ready).
  const IMPACTS_JS = SCRIPT ? new URL("../../profile/footprint/js/footprint-layout.js", SCRIPT).href : "/profile/footprint/js/footprint-layout.js";
  const IMPACT_TABS = [["industries", "Industries"], ["impacts", "Impacts"], ["suppliers", "Suppliers and Buyers"], ["factors", "Emission Factors"]];
  let impactsLoading = null;
  function impacts() {
    if (!document.getElementById("fullscreen")) return Promise.reject(new Error("The Location Impacts need the page's #fullscreen"));
    impactsLoading ||= (window.FootprintStage ? Promise.resolve() : new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = IMPACTS_JS;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`${s.src} didn't load`));
      document.head.append(s);
    })).then(() => window.FootprintStage);
    impactsLoading.catch(() => { impactsLoading = null; });
    return impactsLoading;
  }
  const impactMapShown = () => !!window.FootprintStage?.mapShown();
  // The tables take the commands' place over the left of #fullscreen.
  async function showImpactTables(tab) {
    const stage = await impacts();
    hideCommands();
    return stage.showTables(tab);
  }
  // The Locations tab: a button for the map and each table above its README. Impact Map shows pressed while it's shown.
  function locationsPanel(panel, readme) {
    const mapButton = el("button", { type: "button", class: "talk-impacts-map", "aria-pressed": String(impactMapShown()), text: "Impact Map" });
    const fail = (e) => console.warn("talk-circle:", e.message);
    mapButton.addEventListener("click", async () => {
      mapButton.disabled = true;
      await impacts().then((stage) => (stage.mapShown() ? stage.hideMap() : stage.showMap())).catch(fail);
      mapButton.disabled = false;
      mapButton.setAttribute("aria-pressed", String(impactMapShown()));
    });
    const row = el("div", { class: "talk-impacts", role: "group", "aria-label": "Location Impacts" }, mapButton);
    for (const [name, label] of IMPACT_TABS) {
      const b = el("button", { type: "button", text: label });
      b.addEventListener("click", () => showImpactTables(name).catch(fail));
      row.append(b);
    }
    // Kept in step when the map shows or hides another way (the section menu, or Claude)
    new MutationObserver(() => mapButton.setAttribute("aria-pressed", String(impactMapShown())))
      .observe(document.getElementById("fullscreen") || document.body, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
    if (document.getElementById("fullscreen")) panel.append(el("div", { class: "talk-impacts-label", text: "Location Impacts" }), row);
    readmeInto(panel, readme, "infoTabs-locations-md");
  }
  // js/trivia.js, loaded once, with TRIVIA's sets. A question asked opens its set's tab.
  function loadTrivia() {
    trivia ||= (window.Trivia ? Promise.resolve() : new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT ? new URL("trivia.js", SCRIPT).href : "/engine/js/trivia.js";
      s.onload = resolve;
      s.onerror = () => reject(new Error(`${s.src} didn't load`));
      document.head.append(s);
    })).then(() => {
      TRIVIA.forEach((t) => window.Trivia.add(t));
      document.addEventListener("trivia:change", (e) => {
        const quiz = e.detail?.quiz;
        const set = e.detail?.question && quiz?.at === 0 && !quiz.q?.again && TRIVIA.find((t) => t.id === quiz.set?.id);
        if (set && (!commandsShown() || infoTabs.selected !== set.tab)) showCommands(set.tab).catch(() => {});
        if (e.detail?.music === "start") hideCommands();
        showMusic();
        place();
      });
      return window.Trivia;
    });
    trivia.catch(() => { trivia = null; });
    return trivia;
  }
  const commandsShown = () => !!infoTabs?.isOpen() && !document.documentElement.classList.contains("mapoverlayHidden");
  function syncInfo() {
    voicesRow?.querySelector(".talk-circle-info")?.setAttribute("aria-expanded", String(commandsShown()));
    syncFloat();
  }
  // While trivia is under way (or music plays) and the commands are closed, the trivia card shows at the bottom of the
  // left 2/3 (trivia.css .trivia-float), where the page tabs go (PageTabs.box), with a × that ends it, and the circle
  // in the space at their right (placeSide). html.trivia-floating hides project/goals' tabs and hero meanwhile.
  let float = null, floating = false;
  function syncFloat() {
    const t = window.Trivia;
    if (!t) return;
    const quiz = t.quiz;
    floating = (!!t.music || !!(quiz?.q && !quiz.ended)) && !commandsShown();
    if (floating && !float) {
      const set = TRIVIA.find((s) => s.id === (t.music?.set || quiz?.set?.id)) || TRIVIA[0];
      const close = el("button", { type: "button", class: "trivia-float-close", "aria-label": "End trivia", title: "End trivia" }, "×");
      close.addEventListener("click", () => { t.stopMusic(); t.end(); });
      float = el("div", { class: "trivia-float", role: "region", "aria-label": "Trivia" }, close);
      document.body.append(float);
      t.card(float, set.id);
    }
    if (float) float.hidden = !floating;
    document.documentElement.classList.toggle("trivia-floating", floating);
    const b = floating && window.PageTabs?.box?.();
    if (!b) return;
    float.style.setProperty("--tf-left", `${Math.round(b.left)}px`);
    float.style.setProperty("--tf-width", `${Math.round(b.width)}px`);
    float.style.setProperty("--tf-bottom", `${Math.round(window.innerHeight - b.top - b.height)}px`);
  }
  async function showCommands(tab) {
    const set = await commands();
    window.FootprintStage?.hideTables(); // In the same place, over the left of #fullscreen
    set.open(tab);
    syncInfo();
    return set;
  }
  // The ⓘ: info=voices in the hash (localsite.js goHash), which opens the Voices tab.
  async function showVoicesTab() {
    const set = await commands();
    window.FootprintStage?.hideTables();
    if (typeof window.goHash === "function") window.goHash({ info: "voices" });
    if (!commandsShown() || set.selected !== "voices") set.open("voices");
    syncInfo();
  }
  // Closed, they stay in localsite's mini nav pill, as its expand icon.
  function hideCommands() {
    if (infoTabs?.isOpen()) { infoTabs.close(); window.miniNavClosed?.(infoTabs.el); }
    syncInfo();
  }

  // The page actions for the voice buttons and the commands, as MCP tools that Claude runs from an action tag in its
  // reply (localsite.js registerPageTool, else window.pageTools directly). Registering again replaces them.
  function registerTools() {
    const register = typeof window.registerPageTool === "function" ? window.registerPageTool
      : (t) => { window.pageTools = (Array.isArray(window.pageTools) ? window.pageTools : []).filter((x) => x.name !== t.name).concat(t); };
    const none = { type: "object", properties: {}, additionalProperties: false };
    const named = (v) => `${v.name} (${v.source === "browser" ? "Browser" : v.label})`;
    register({
      name: "show_voices",
      description: "Shows the voice buttons below the talk circle, where the person taps a voice to hear it and turn it on. Several can be on, taking turns. Use when they ask to see, hear, choose or change voices. To turn voices on or off yourself, use set_voices.",
      inputSchema: none,
      execute: async () => {
        const choices = await revealVoices();
        const on = choices.filter((v) => v.on).map(named);
        return `The voice buttons show below the circle: ${choices.map(named).join(", ")}.${on.length ? ` On now: ${on.join(", ")}.` : ""}`;
      },
    });
    register({
      name: "hide_voices",
      description: "Hides the voice buttons below the talk circle, as for \"Hide the voices\".",
      inputSchema: none,
      execute: () => { voicesAsked = false; endVoices(); return "The voice buttons are hidden."; },
    });
    window.Trivia?.registerTools();
    register({
      name: "show_commands",
      description: "Shows what the person can ask the page to do, in tabs over the left of the page: Weather (the Earth map's wind, temperatures, ocean currents and more), Voices (choosing who speaks), Locations (the Impact Map and the impact tables for a place) and Music (Georgia music trivia). Use for \"Show commands\", \"What can I say?\", \"Help\" or similar, with the tab that fits what they asked about.",
      inputSchema: { type: "object", properties: { tab: { type: "string", enum: INFO_TABS.map(([name]) => name), description: "The tab to show. Leave it out for the one shown last, else Weather." } }, additionalProperties: false },
      execute: async ({ tab } = {}) => {
        const set = await showCommands(tab);
        return `The commands show in tabs over the left of the page, on ${set.selected}.`;
      },
    });
    register({
      name: "hide_commands",
      description: "Closes the commands' tabs (Weather, Voices, Locations, Music), as for \"Hide commands\" or \"Close the commands\".",
      inputSchema: none,
      execute: () => { hideCommands(); return "The commands are closed."; },
    });
    register({
      name: "move_talk_circle",
      description: "Moves the talk circle: center, right (the right half of the page's background), or a small talk icon in a corner: upper-left, lower-left or lower-right (beside the voice settings). A tap on the icon brings the circle back. Use for \"Move the circle to the right\", \"Put the circle in the corner\", \"Bring back the circle\" or similar.",
      inputSchema: { type: "object", properties: { position: { type: "string", enum: POSITIONS } }, required: ["position"], additionalProperties: false },
      execute: ({ position } = {}) => {
        if (!moveTo(position)) throw new Error("The talk circle can't move on this page");
        return `The talk circle is ${CORNERS.includes(position) ? `a small icon in the ${position} corner` : position === "right" ? "on the right" : "in the center"}.`;
      },
    });
    registerImpactTools(register, none);
  }

  // Location Impacts (FootprintStage), on every page with the talk circle, loading the footprint layout when it's needed,
  // or at once for a link with #impacts=<tab> in its hash (footprint-layout.js then opens that tab).
  function registerImpactTools(register, none) {
    if (new URLSearchParams(location.hash.slice(1)).get("impacts")) impacts().catch(() => {});
    register({
      name: "show_impact_map",
      description: "Shows the Impact Map, a world map of greenhouse gas emission factors by country, world region or US state, filling the page's background behind the talk circle (in place of the Earth map). Use for \"Show the impact map\", \"Show emissions by country\" or similar.",
      inputSchema: none,
      execute: async () => { await (await impacts()).showMap(); return "The Impact Map fills the page's background."; },
    });
    register({
      name: "hide_impact_map",
      description: "Hides the Impact Map, bringing back the background under it (the Earth map or the large words), as for \"Close the impact map\".",
      inputSchema: none,
      execute: async () => { await (await impacts()).hideMap(); return "The Impact Map is hidden."; },
    });
    register({
      name: "show_impact_tables",
      description: "Shows a location's impact tables in tabs over the left of the page, in front of the Impact Map or Earth map: industries (the top industries, from the UN's Exiobase or the EPA's model), impacts (the impacts chart for the place or an industry), suppliers (the treemap and matrix of suppliers and buyers) or factors (Cornerstone emission factors by sector). Use for \"Show Georgia's top industries\", \"Show the impacts\", \"Who are the suppliers?\" or similar.",
      inputSchema: { type: "object", properties: { tab: { type: "string", enum: IMPACT_TABS.map(([name]) => name), description: "The table to show. Leave it out for the one shown last, else industries." } }, additionalProperties: false },
      execute: async ({ tab } = {}) => {
        const shown = await showImpactTables(tab);
        return `The ${IMPACT_TABS.find(([name]) => name === shown)?.[1] || shown} table shows over the left of the page.`;
      },
    });
    register({
      name: "hide_impact_tables",
      description: "Closes the impact tables' tabs, as for \"Hide the tables\".",
      inputSchema: none,
      execute: () => { window.FootprintStage?.hideTables(); return "The impact tables are closed."; },
    });
  }

  // The large words (.w) arriving in the voice widget's word layer shrink the circle. The layer is
  // the widget's own, in #fullscreen, found once the widget's first event shows it's loaded.
  function watchWords() {
    const field = document.querySelector("#fullscreen > .voice-chat-words")?.shadowRoot?.querySelector(".field");
    if (!field || field === wordsField) return;
    wordsField = field;
    new MutationObserver((list) => {
      if (!list.some((m) => [...m.addedNodes].some((n) => n.classList?.contains("w")))) return;
      if (window.VoiceChat?.state === "speaking") setSmall(true);
      if (!dimFrame) dimFrame = requestAnimationFrame(dimWords);
    }).observe(field, { childList: true });
  }
  // Large words that the circle (a true circle, not its box) crosses fade to TALK_DIM, and come back
  // once it's clear of them. Checked each frame while any show, since the circle moves and grows and
  // the words drift. A filter, so the widget's own opacity and animations on the words are left alone.
  function dimWords() {
    const words = [...(wordsField?.querySelectorAll(".w") || [])];
    let c = null;
    if (zone && !area.hidden) {
      const z = zone.getBoundingClientRect();
      c = { x: z.left + z.width / 2, y: z.top + z.height / 2, r: z.width / 2 };
    }
    for (const w of words) {
      const r = w.getBoundingClientRect();
      const hit = !!c && Math.hypot(c.x - Math.max(r.left, Math.min(c.x, r.right)), c.y - Math.max(r.top, Math.min(c.y, r.bottom))) < c.r;
      if ((w.dataset.zoneDim === "1") === hit) continue;
      w.dataset.zoneDim = hit ? "1" : "";
      w.style.transition = "filter 0.3s ease";
      w.style.filter = hit ? `opacity(${TALK_DIM})` : "";
    }
    dimFrame = words.length ? requestAnimationFrame(dimWords) : 0;
  }

  // A list of items with text, or of strings.
  function setQuestions(list) {
    const qs = (Array.isArray(list) ? list : []).map((q) => String(typeof q === "string" ? q : q?.text || "").trim()).filter(Boolean);
    if (qs.join("\n") === questions.join("\n")) return place();
    questions = qs;
    at = Math.floor(Math.random() * qs.length);
    if (qs.length && !talking) showText(qs[at], true);
    place();
  }
  // Questions (and an optional context for Claude) from a .yaml file, read with localsite's YAML parser (loaded if needed).
  async function load(url) {
    if (!window.YAML?.parse) await new Promise((resolve, reject) => {
      const s = el("script", { src: "/localsite/js/yaml.js" });
      s.onload = resolve;
      s.onerror = () => reject(new Error("Can't load /localsite/js/yaml.js"));
      document.head.append(s);
    });
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    const data = window.YAML.parse(await res.text()) || {};
    if (data.context) opts.context = String(data.context).trim();
    setQuestions(Array.isArray(data) ? data : data.questions);
  }
  const question = () => text || questions[at] || "";
  function nextQuestion() {
    if (!questions.length) return;
    at = (at + 1) % questions.length;
    showText(questions[at]);
  }
  // The left and right arrow keys move back and forward through the questions, around the list either way, so back
  // from the first goes to the last. Only while the circle shows, and while the focus is on the page itself or in the
  // circle's area, so the keys still work as usual in the page's controls and the voice widget's typing box.
  function arrowKeys(e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!area || area.hidden || (!music && questions.length < 2)) return;
    const focus = document.activeElement;
    if (focus && focus !== document.body && focus !== document.documentElement && !area.contains(focus)) return;
    e.preventDefault();
    if (music) { window.Trivia?.step(e.key === "ArrowRight" ? 1 : -1); return; }
    at = (at + (e.key === "ArrowRight" ? 1 : -1) + questions.length) % questions.length;
    showText(questions[at], true); // At once, without the fade
    // A fresh TALK_MS before the next change on its own.
    if (timer) { clearInterval(timer); timer = null; }
    syncTimer();
  }
  // The start of a question, for the small circle: its first three words (fewer for a short one) and "…".
  function teaser(t) {
    const words = t.split(/\s+/);
    return `${words.slice(0, Math.max(1, Math.min(3, words.length - 1))).join(" ")}…`;
  }
  function showText(t, now = false) {
    text = t;
    renderText(now);
  }
  // Fades the question out and the new one in, or swaps it at once with reduced motion.
  // now: at once, as for the arrow keys, stopping any fade under way so the question shows fully.
  function renderText(now = false) {
    const q = part("question");
    if (!q) return;
    const shown = small ? teaser(text) : text;
    if (now && q.getAnimations) q.getAnimations().forEach((a) => a.cancel());
    if (q.textContent === shown) return;
    if (now || calm() || area.hidden || !q.animate) { q.textContent = shown; return; }
    q.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: "ease-in" }).finished.then(() => {
      q.textContent = small ? teaser(text) : text; // As it is by now
      q.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" });
    }, () => {}); // Cancelled by an arrow key, which shows its question itself
  }
  function setState(state) {
    if (!zone) return;
    zone.dataset.state = state;
    const hint = part("hint");
    hint.textContent = music && !talking ? [[music.artist, music.year].filter(Boolean).join(" · "), music.paused && music.src ? "Paused · tap to play" : ""].filter(Boolean).join("\n")
      : state === "listening" && window.VoiceChat?.listenPaused ? "" : HINTS[state]();
    if (state === "idle" && !music && hint.textContent && movable()) { syncSwipe(); hint.append(swipeIcon); }
    if (dock) dock.dataset.state = state;
    showLinks();
  }
  // Small while a reply's large words show, at a clear spot (placeSpot); back home at full size after.
  // Small during a conversation from the circle, it offers a new question rather than the one just asked.
  function setSmall(on) {
    if (!area || on === small || (on && area.hidden)) return;
    small = on;
    if (on && talking && text === asked && questions.length > 1) {
      at = (at + 1) % questions.length;
      text = questions[at];
    }
    spot = null;
    if (on) placeSpot();
    zone.classList.toggle("talk-circle-small", on);
    renderText();
  }
  // A fixed area keeps the small circle's spot in the window; one in the page keeps it in the area, as the page scrolls.
  const areaFixed = () => getComputedStyle(area).position === "fixed";
  // Of spots across the area, away from where the circle is now, the one covering the least of the large words,
  // the voice widget's controls and captions and what else opts.avoid names, picked at random among the clearest.
  function placeSpot() {
    const r = area.getBoundingClientRect(), s = slot.getBoundingClientRect();
    const d = parseFloat(area.style.getPropertyValue("--talk-d")) * TALK_SMALL;
    const home = { x: s.left + s.width / 2, y: s.top + s.height / 2 };
    const taken = [...(wordsField?.querySelectorAll(".w, .stmt") || [])].map((w) => ({ r: w.getBoundingClientRect(), weight: 1 }));
    if (opts.avoid) for (const a of document.querySelectorAll(opts.avoid)) taken.push({ r: a.getBoundingClientRect(), weight: 6 });
    const cover = (c) => taken.reduce((sum, t) => {
      const w = Math.min(c.x + d / 2, t.r.right) - Math.max(c.x - d / 2, t.r.left);
      const h = Math.min(c.y + d / 2, t.r.bottom) - Math.max(c.y - d / 2, t.r.top);
      return sum + (w > 0 && h > 0 ? w * h * t.weight : 0);
    }, 0);
    const x0 = Math.max(16, r.left) + d / 2, x1 = Math.min(window.innerWidth - 16, r.right) - d / 2;
    const y0 = Math.max(0, r.top) + d / 2, y1 = Math.min(window.innerHeight, r.bottom) - d / 2;
    const spots = [];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
      const c = { x: x0 + Math.max(0, x1 - x0) * (i + Math.random() * 0.6 + 0.2) / 7, y: y0 + Math.max(0, y1 - y0) * (j + Math.random() * 0.6 + 0.2) / 4 };
      if (Math.hypot(c.x - home.x, c.y - home.y) > d) spots.push({ ...c, cost: cover(c) });
    }
    if (!spots.length) return;
    const least = Math.min(...spots.map((s) => s.cost));
    const clear = spots.filter((s) => s.cost <= least * 1.1 + 1);
    const pick = clear[Math.floor(Math.random() * clear.length)];
    spot = areaFixed() ? pick : { dx: pick.x - home.x, dy: pick.y - home.y };
    moveZone();
  }
  function moveZone() {
    if (!spot) { area.style.removeProperty("--talk-dx"); area.style.removeProperty("--talk-dy"); return; }
    const r = slot.getBoundingClientRect();
    const dx = spot.dx ?? spot.x - r.left - r.width / 2, dy = spot.dy ?? spot.y - r.top - r.height / 2;
    area.style.setProperty("--talk-dx", `${Math.round(dx)}px`);
    area.style.setProperty("--talk-dy", `${Math.round(dy)}px`);
  }
  // The song playing, in place of the question: its title, its artist and year as the hint, and the arrows. When the
  // music stops, the question comes back.
  function showMusic() {
    const m = window.Trivia?.music || null;
    const was = music;
    music = m;
    if (!zone) return;
    zone.toggleAttribute("data-music", !!m);
    showImage();
    arrows.hidden = !m;
    if (m) {
      showText(m.title, true);
      const source = arrows.querySelector(".talk-circle-source");
      const src = m.src;
      source.replaceChildren(src?.link ? el("a", { href: src.link, target: "_blank", rel: "noopener", class: src.kind === "apple" ? "talk-circle-badge" : "",
        title: src.kind === "apple" ? "Preview courtesy of Apple Music" : "Public domain recording" },
        ...(src.kind === "apple" ? [el("small", { text: "Listen on" }), "Apple Music"] : [src.label])) : "");
    } else if (was) {
      showText(questions[at] || "", true);
    }
    setState(zone.dataset.state);
    if (!!m !== !!was) place();
    syncTimer();
  }
  // The song's image (the CSV's Image) behind the circle's words, credited in its tooltip: the song playing, else the
  // trivia question under way.
  function showImage() {
    const quiz = window.Trivia?.quiz;
    const q = music || (quiz && !quiz.over ? quiz.q : null);
    zone.toggleAttribute("data-image", !!q?.image);
    if (q?.image) zone.style.setProperty("--talk-img", `url("${q.image}")`);
    else zone.style.removeProperty("--talk-img");
    if (q?.image && q.credit) zone.title = `Image: ${q.credit}`;
    else zone.removeAttribute("title");
  }
  function ask() {
    if (music) { window.Trivia?.toggleMusic(); return; }
    const q = question();
    if (!q) return;
    if (typeof window.VoiceChat?.ask === "function") {
      setTalking(true);
      asked = q;
      syncTimer();
      setSmall(false);
      window.VoiceChat.ask(q, opts.context); // Stops a reply under way
    } else if (window.speechSynthesis) {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(q));
    }
  }
  // Centered in its area, as large as fits with 16px around it, up to TALK_MAX. What else the page put in the area
  // (project/care: the title) is stacked below it and centered with it, so it keeps its place beside the circle.
  const placeCentered = () => centered() >= TALK_MIN;
  function centered() {
    const r = area.getBoundingClientRect();
    const rest = [...area.children].reduce((h, c) => {
      const box = c === slot ? 0 : c.getBoundingClientRect().height;
      if (!box) return h;
      const cs = getComputedStyle(c);
      return h + box + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
    }, 0);
    const d = Math.round(Math.min(r.width - 32, r.height - 32 - rest, TALK_MAX));
    area.style.setProperty("--talk-d", `${d}px`);
    area.classList.toggle("talk-circle-compact", d < TALK_MIN);
    // On the right: centered in the right half when there's room, else as far right as it fits with the voice buttons.
    // Also while the lower-left panel is open (beanRight), music plays or the trivia card floats, without changing its own position.
    let shift = 0;
    if ((pos === "right" || beanRight || music || floating) && movable() && !area.classList.contains("talk-circle-side")) {
      const row = shows(voicesRow) ? voicesRow.offsetWidth : 0;
      shift = Math.max(0, Math.min(r.width / 4, (r.width - 32 - Math.max(d, row)) / 2));
    }
    area.style.setProperty("--talk-shift", `${Math.round(shift)}px`);
    return d;
  }
  // In an area the page sized (opts.place), the voice buttons take their room from the circle, down to TALK_MIN, or
  // else they hide. placeCentered counts them already, with what else is in the area.
  const shows = (e) => !!e?.isConnected && !e.hidden && e.offsetHeight > 0;
  function fitVoices() {
    if (!opts.place || pageTabsOpen()) return true;
    const row = shows(voicesRow) ? voicesRow.offsetHeight + 22 : 0;
    const h = area.clientHeight;
    const d = parseFloat(area.style.getPropertyValue("--talk-d")) || 0;
    if (!row || !h || d + row <= h) return true;
    if (h - row >= TALK_MIN) area.style.setProperty("--talk-d", `${Math.floor(h - row)}px`);
    else if (shows(voicesRow)) voicesRow.hidden = true;
    return true;
  }
  // While page tabs are open over the left 2/3 (localsite/js/page-tabs.js), the circle's area is fixed in the space at
  // their right (PageTabs.side()), centered there as large as fits. On narrow windows there's no room, and it hides.
  const pageTabsOpen = () => !!window.PageTabs?.isOpen();
  function placeSide(box) {
    const s = box || window.PageTabs.side();
    area.style.setProperty("--talk-top", `${Math.round(s.top)}px`);
    area.style.setProperty("--talk-left", `${Math.round(s.left)}px`);
    area.style.setProperty("--talk-w", `${Math.round(s.width)}px`);
    area.style.setProperty("--talk-h", `${Math.round(s.height)}px`);
    const min = box?.min || TALK_MIN;
    return s.width > min && centered() >= min;
  }
  // The lower-left panel (#beanPanel, localsite.js), while it's open over the page (<html> .beanPanelOpen): its box.
  // The circle goes to its right position meanwhile (beanRight, placeCentered), and back once the panel closes. Where
  // it can't move (a page that places it, opts.place), or the panel still reaches under it on the right (narrow
  // windows), it moves up to clear the panel instead (liftAbove), with its voice buttons hidden (talk-circle.css).
  let beanRight = false;
  function beanPanel() {
    const panel = document.documentElement.classList.contains("beanPanelOpen") && document.getElementById("beanPanel");
    const r = panel && panel.getBoundingClientRect();
    return r && r.height > 0 && r.top < window.innerHeight ? r : null;
  }
  // Whether the circle, where placeCentered put it, is within 16px of the panel's right edge. Its place before the
  // translate (offsetLeft and --talk-shift), since the translate is still moving.
  function overPanel(panel) {
    const base = area.offsetParent?.getBoundingClientRect();
    if (!base) return true;
    const d = parseFloat(area.style.getPropertyValue("--talk-d")) || slot.offsetHeight;
    const shift = parseFloat(area.style.getPropertyValue("--talk-shift")) || 0;
    return base.left + area.offsetLeft + area.offsetWidth / 2 + shift - d / 2 < panel.right + 16;
  }
  // Up, by --talk-lift, until the circle and what's stacked below it (project/care: the title) are 16px above the open
  // panel, and the circle smaller, down to TALK_MIN, when there isn't room for them above the panel in the area.
  function liftAbove(panel) {
    const limit = panel.top - 16;
    const bottom = () => Math.max(...[...area.children].filter((c) => c.getClientRects().length).map((c) => c.getBoundingClientRect().bottom));
    if (bottom() <= limit) return;
    const top = Math.max(area.getBoundingClientRect().top, 0) + 8;
    const over = bottom() - slot.getBoundingClientRect().top - (limit - top);
    const d = parseFloat(area.style.getPropertyValue("--talk-d")) || slot.offsetHeight;
    if (over > 0) area.style.setProperty("--talk-d", `${Math.max(TALK_MIN, Math.floor(d - over))}px`);
    const lift = Math.max(0, Math.min(bottom() - limit, slot.getBoundingClientRect().top - top));
    if (lift) area.style.setProperty("--talk-lift", `${Math.round(lift)}px`);
  }
  // Shows the circle when it has questions and room (opts.place, else placeCentered). The page's place is asked
  // either way, since it may do more, such as project/goals marking its up/down arrow.
  function place() {
    if (!area) return;
    const panel = beanPanel();
    area.style.removeProperty("--talk-lift");
    const corner = docked();
    syncFloat();
    const tabsSide = (pageTabsOpen() || (floating && !!window.PageTabs)) && !corner;
    const pageBox = !corner && !tabsSide && opts.side?.() || null;
    const side = tabsSide || !!pageBox;
    beanRight = !!panel && !corner && !side && movable();
    const lift = !!panel && !beanRight;
    area.classList.toggle("talk-circle-bean", lift);
    area.classList.toggle("talk-circle-side", side);
    area.classList.toggle("talk-circle-movable", movable());
    syncInfo();
    const room = !corner && (side || !opts.show || opts.show()) && (side ? () => placeSide(pageBox) : opts.place || placeCentered)(area) && (lift || fitVoices());
    if (room && beanRight && overPanel(panel)) {
      area.classList.add("talk-circle-bean");
      liftAbove(panel);
    } else if (room && lift) liftAbove(panel);
    const on = !!room && questions.length > 0;
    placeDock(corner && questions.length > 0);
    if (on) {
      if (area.hidden) setState(talking ? zone.dataset.state : "idle");
      moveZone();
    }
    area.hidden = !on;
    if (!on) setSmall(false);
    syncTimer();
  }
  // Moving the circle within #fullscreen (see the top): the one it's in, else the page's (project/care, project/goals).
  // Pages that place the circle themselves (opts.place) keep it there.
  const fullscreenOf = () => area?.closest("#fullscreen") || (area && document.getElementById("fullscreen"));
  const movable = () => !!area && !opts.place && !!fullscreenOf();
  const docked = () => movable() && CORNERS.includes(pos);
  function moveTo(p) {
    if (!POSITIONS.includes(p) || !movable()) return false;
    pos = p;
    if (!CORNERS.includes(p)) fullPos = p;
    try { localStorage.setItem(POS_KEY, JSON.stringify({ pos, full: fullPos })); } catch (e) { /* Not kept */ }
    if (docked()) setSmall(false);
    place();
    syncSwipe();
    return true;
  }
  // The swipe icon points the way a tap sends the circle.
  function syncSwipe() {
    if (!swipeIcon) return;
    const back = pos === "right";
    swipeIcon.dataset.dir = back ? "left" : "right";
    swipeIcon.title = back ? "Move the circle back to the middle, or swipe the circle to move it" : "Move the circle to the right, or swipe the circle to move it, or into a corner";
    swipeIcon.setAttribute("aria-label", back ? "Move the circle to the middle" : "Move the circle to the right");
  }
  // The talk icon in its corner of #fullscreen, or in the lower right before the voice widget's ⚙ (its slot "talk").
  function placeDock(show) {
    if (!dock) return;
    dock.hidden = !show;
    dock.dataset.pos = pos;
    const row = show && pos === "lower-right" && document.querySelector(".voice-chat-ui");
    const home = row || fullscreenOf();
    if (row) dock.slot = "talk";
    else dock.removeAttribute("slot");
    if (home && dock.parentElement !== home) home.append(dock);
  }
  // The point each position stands for in #fullscreen's box, for where a swipe goes.
  function anchor(p, r) {
    const x = { "upper-left": 0, "lower-left": 0, center: 0.5, right: 0.75, "lower-right": 1 }[p];
    const y = { "upper-left": 0, "lower-left": 1, center: 0.5, right: 0.5, "lower-right": 1 }[p];
    return { x: r.left + r.width * x, y: r.top + r.height * y };
  }
  // Where a swipe of (dx, dy) sends the circle: the position most in line with it from where it is, within about 50°.
  // A swipe to the left from the center, between the two left corners, goes to the lower left.
  function swipeTarget(dx, dy) {
    const r = fullscreenOf().getBoundingClientRect(), from = anchor(pos, r), len = Math.hypot(dx, dy);
    let best = null, most = 0.64;
    for (const p of ["lower-left", "upper-left", "lower-right", "right", "center"]) {
      if (p === pos) continue;
      const to = anchor(p, r), vx = to.x - from.x, vy = to.y - from.y, d = Math.hypot(vx, vy);
      const cos = d && (vx * dx + vy * dy) / (d * len);
      if (cos > most) { best = p; most = cos; }
    }
    return best;
  }
  // A swipe on the circle or the talk icon: a press that moves 40px or more before it lets go, wherever it lets go
  // (heard on the window, capturing, so the map under it can't keep it). The click that follows is dropped, so the
  // circle doesn't ask its question, nor the icon bring it back.
  function swipeable(target) {
    let swiped = false;
    target.addEventListener("pointerdown", (e) => {
      if (!movable() || e.button > 0) return;
      const x = e.clientX, y = e.clientY, id = e.pointerId;
      swiped = false;
      const end = (u) => {
        if (u.pointerId !== id) return;
        removeEventListener("pointerup", end, true);
        removeEventListener("pointercancel", end, true);
        const dx = u.clientX - x, dy = u.clientY - y;
        if (u.type !== "pointerup" || Math.hypot(dx, dy) < 40) return;
        swiped = true;
        setTimeout(() => { swiped = false; }, 400); // No click follows a release away from where it started
        const to = swipeTarget(dx, dy);
        if (to) moveTo(to);
      };
      addEventListener("pointerup", end, true);
      addEventListener("pointercancel", end, true);
    });
    target.addEventListener("click", (e) => {
      if (!swiped) return;
      swiped = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  }

  // The questions change every TALK_MS while the circle shows, the tab is in view and no conversation is on.
  function syncTimer() {
    const run = !!area && !area.hidden && !talking && !music && !document.hidden && questions.length > 1;
    if (run && !timer) timer = setInterval(nextQuestion, TALK_MS);
    else if (!run && timer) { clearInterval(timer); timer = null; }
  }

  const api = {
    init, setQuestions, load, place, ask,
    /** The voice buttons again (resolves to the voices, or rejects with why not), or hidden. */
    showVoices: revealVoices,
    hideVoices: () => { voicesAsked = false; endVoices(); },
    /** A Markdown file in the panel below the voice buttons (the voice commands by default), or the panel closed. */
    showCommands, hideCommands,
    /** Moves the circle: center, right, upper-left, lower-left or lower-right (a small icon in the corners). */
    moveTo,
    get position() { return pos; },
    get count() { return questions.length; },
    get state() { return zone?.dataset.state || ""; },
  };
  window.TalkCircle = api;

  // A div marked data-talk-circle="<file>.yaml" gets the circle, centered, with that file's questions. With
  // data-talk-local too, only on localhost, with view=local in the URL, in localsite's dev mode (the devmode cookie, set in
  // Settings), or on a site with a backend for Claude's replies, as localsite.js agentsLocal() allows the voice widget.
  const localView = () => typeof window.agentsLocal === "function" ? window.agentsLocal()
    : location.host.includes("localhost") || backend() || [location.search, location.hash].some((p) => new URLSearchParams(p.slice(1)).get("view") === "local");
  const UNIVERSAL = SCRIPT ? new URL("../talk-circle.yaml", SCRIPT).href : new URL("/engine/talk-circle.yaml", location.href).href;
  function auto() {
    const host = document.querySelector("[data-talk-circle]");
    if (!host || zone) return;
    if (host.hasAttribute("data-talk-local") && !localView()) { host.remove(); return; }
    init({ area: host });
    // A page's own questions take the place of the universal ones (engine/talk-circle.yaml), which show if they can't be read.
    const file = new URL(host.dataset.talkCircle || "talk-circle.yaml", location.href).href;
    load(file).catch((err) => {
      console.warn("Talk circle:", err.message);
      if (file !== UNIVERSAL) return load(UNIVERSAL);
    }).catch((err) => console.warn("Talk circle:", err.message));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto);
  else auto();
})();
