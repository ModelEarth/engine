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
     setQuestions(list, context) uses that context for Claude with these questions, and without one, the init or .yaml context.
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

   Near the circle's bottom, 10px above its edge, are three round buttons while it waits for a tap (syncTools): Agents,
   the swipe icon (see Moving it, below) and an ⓘ that shows the voice commands.
   Agents shows and hides a row of 2 to 10 voices from the widget (VoiceChat.voices()) below the circle, hidden on load, as
   toggles: several can be on, and they take turns. Each greets you when it's turned on. The row is one line of up to
   VOICES_ROW (fewer when they don't fit), with those turned on among them, and a + at its right end that shows the rest
   (and then a − to go back to one line). Once a conversation begins
   (a tap on the circle, speech or typing), the row hides, and voices change in the widget's ⚙ panel instead, which
   shares the same choice. Claude can bring the row back (show_voices) until the conversation ends.

   The ⓘ opens the commands on their Voices tab (info=voices in the hash): Weather, Voices, Locations and Music tabs over
   the left 2/3 of #fullscreen (localsite's page tabs, localsite/js/page-tabs.js), each a README from info/ beside this
   folder, also opened when the person says "Show commands" and closed by the ⓘ, the tabs' × or "Hide commands". With
   #info=voices (or another tab) in the hash, they open on load, and otherwise they start in localsite's mini nav pill,
   as its expand icon. While they're open, the circle moves to the space at their right (placeSide).

   The person icon on the circle's line at its lower left opens the Gesture motion view (project/motion, in an iframe with
   ?embed) in the center of the circle: the camera turns on, and lines or a character copy your movements over the page,
   as chosen on that page (toggleMotion). The question moves below it, and the circle still takes taps. The camera
   turns off when the icon is clicked again, or once the circle hides or closes into its talk icon.
   Meanwhile gestures apply to the page: they point, click and scroll there (project/motion/panels.js MotionPanels.surround),
   and a swipe sideways changes the question, as the arrow keys do. A menu button at the circle's lower right
   (toggleMotionMenu) opens that page's panels: Gestures, Eye pointer, Try it here along the bottom of the window, and
   About gestures. The circle moves to the space they leave (motionBox).
   Transend in that menu takes the character out of the circle to fill the window, over the page (transend). Meanwhile the
   circle waits small at the lower right, and its menu has In circle instead, which brings the character back.
   While the view is open, the hash holds what's chosen in it (motionHash), and a hash with any of these opens the view
   once the circle shows, as in #motion.character=santa&motion.zoom=2 (project/motion/panels.js lists the names).
   motion.view is circle, or full for Transend, and motion.panels the open panels. Closing the view clears them.

   Music trivia (TRIVIA): questions from feed/music beside this folder, asked aloud with a clip of each song (js/trivia.js).
   The Music tab shows the question under way above its commands and feed/music/README.md, and opens as a quiz starts
   (on narrow windows the tabs close instead, for the question across the top with the circle below it).
   With the tabs closed, the question shows at the bottom of the left 2/3 instead (syncFloat). On narrow windows it shows
   across the top, with the circle below it, and a back arrow by its × reopens the tabs: the tabs and the question are
   then two screens, one at a time.
   Its Play Music button closes the tabs and plays every clip in turn. Meanwhile the circle moves to its right position
   and shows the song's image (the CSV's Image, credited in its tooltip, as during a trivia question) behind its title, with its artist and year below, and round arrows near its bottom (in a fixed place, with the clip's source between them)
   step back and forward through the songs, as the left and right arrow keys do (arrowKeys). A tap pauses and resumes.

   Location Impacts (the Locations tab): the Impact Map fills #fullscreen in place of the Earth map, and the impact tables
   open in page tabs in front of it, where the commands were (profile/footprint/js/footprint-layout.js FootprintStage).
   The tab has a button for each above its README. A page without the footprint layout (engine/ and profile/footprint/
   have it) gets it, hidden, the first time one is asked for.

   Moving it (on any page with #fullscreen, not where the page places it): a swipe on the circle sends it the way it went, to the right
   half of #fullscreen, back to the center, or into a corner as a small talk icon: the upper left, the upper right (left
   of localsite's control stack there), the lower left, or the lower right before the voice widget's ⚙ (its slot "talk").
   The round swipe icon at the circle's bottom has a quadrant for each corner, whose arrowhead sends
   it there. Dragged, it carries the circle, which shrinks into a corner's talk icon as it nears it, and elsewhere stays where it's let go (draggable). A tap on the talk icon brings the circle back, and a swipe on it moves it to another corner. The × on the circle's line at its upper right closes it into the talk icon, in the corner it was last in, else the lower right (closeCircle). Where it is stays for the next visit (localStorage). Pages can make room: profile/footprint's map
   panel moves down below the icon in the upper left (footprint-map.css).
   A page where the circle isn't large at first starts with the icon: data-talk-icon on the circle's div or on
   #fullscreen names the corner, lower-right when empty (profile/trade/advantage/, by localsite.js initFullscreenTalk).
   A page whose circle should start large even where this browser last closed it has data-talk-open instead
   (project/goals/world/energy/).
   The widget's "Enable voice input" (its voice-chat:enable event) then brings the circle back, as a tap on the icon does.

   Page actions (localsite.js registerPageTool, run from an action tag in Claude's reply): show_voices, hide_voices,
   show_commands, hide_commands, move_talk_circle, show_impact_map, hide_impact_map, show_impact_tables and hide_impact_tables. set_voices, which turns voices on or off, is the widget's own (voice-chat.js), and
   trivia_question, trivia_answer and trivia_end are trivia.js's. */
(function () {
  "use strict";
  if (window.TalkCircle) return;
  const SCRIPT = document.currentScript?.src || "";

  const TALK_MS = 20000; // Each question stays this long
  const TALK_SMALL = 0.6; // The circle's size while the large words show (talk-circle.css .talk-circle-small)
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
  let baseContext = TALK_CONTEXT; // Claude's context from init or the .yaml file, which setQuestions(list, context) can set aside
  let questions = [], at = 0, timer = null, talking = false;
  let text = "", asked = "", small = false, spot = null, wordsField = null, dimFrame = 0;
  let held = ""; // the question showing while the widget listens, kept when the conversation ends ("Thanks")
  let voicesRow = null, voicesDone = false; // the voice buttons, and whether a conversation has begun (they're gone)
  let voiceList = [], voicesMore = false; // the voices for the row, and whether the + has shown them all
  let voicesOpen = false; // Agents (or show_voices) opened the row, which starts hidden
  // When the row opens, the circle says VOICES_PROMPT in place of its question for VOICES_PROMPT_MS, then goes on to
  // the next question (syncTools). voicesPromptSpent: it has, for this opening of the row.
  let voicesPrompt = false, voicesPromptSpent = false, voicesPromptTimer = null;
  const VOICES_PROMPT = "Select Agent Voices", VOICES_PROMPT_MS = 5000;
  let tools = null, agentsBtn = null, infoBtn = null; // the row near the circle's bottom: Agents, the swipe icon and the ⓘ
  const VOICES_ROW = 5; // the most voice buttons in the row before the + shows the rest
  let voicesAsked = false; // Claude showed the row during a conversation (show_voices), so it stays until the conversation ends
  let infoTabs = null; // The commands' page tabs, once opened
  const INFO = SCRIPT ? new URL("../info/", SCRIPT).href : "/engine/info/";
  const INFO_TABS = [["weather", "Weather"], ["voices", "Voices"], ["locations", "Locations"], ["music", "Music"]];
  const MOTION = SCRIPT ? new URL("../../project/motion/?embed", SCRIPT).href : "/project/motion/?embed";
  let motionBtn = null, motionView = null; // The person icon, and the Gesture motion view while it's open
  let transended = false; // Whether that view fills the window instead of the circle
  let motionMenuBtn = null, motionMenu = null; // The button for its panels, and their menu
  const MOTION_MIN = 60; // The smallest circle beside its panels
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
  // where a tap on the icon brings it back to. swipeIcon: the round button at the circle's bottom, whose quadrants send it to their corners.
  // A corner is kept for the next page load, but the right isn't: the circle starts centered, and goes right on its
  // own only while the bean's panel or page tabs (#infoTabs) are open, returning to the center as they close.
  const POSITIONS = ["center", "right", "upper-left", "upper-right", "lower-left", "lower-right"];
  const CORNERS = ["upper-left", "upper-right", "lower-left", "lower-right"];
  const POS_KEY = "talkCirclePosition";
  let pos = "center", fullPos = "center", dock = null, swipeIcon = null, centerBtn = null, closeBtn = null;
  // The corner the circle was last docked in, where its × sends it (closeCircle), kept for the next visit too.
  let lastCorner = "lower-right";
  // Where a drag let the circle go ("free"), away from the corners: its offset from its centered place, as shares of
  // #fullscreen's width and height, so it keeps its place as the window resizes. Like the right, it isn't kept for the next visit.
  let free = null;
  // The agents (the voices turned on, which take turns speaking) as circles under the talk icon's place in the upper
  // left, each with its name below, and the one speaking now (voice-chat.js's speaker event) highlighted. A click plays its greeting. They stay
  // while the circle is large (center or right), and step aside while it's docked in another corner. "Talk" is under
  // the icon while it's there. Only the first shows at first, with a triangle under it for the rest (agentsOpen), and the
  // list scrolls where it would go past #fullscreen's bottom.
  let agentCol = null, agentList = null, speakerId = "", agentsOpen = false;
  try {
    const saved = JSON.parse(localStorage.getItem(POS_KEY) || "{}");
    if (CORNERS.includes(saved.pos)) pos = saved.pos;
    if (CORNERS.includes(saved.corner)) lastCorner = saved.corner;
    else if (CORNERS.includes(saved.pos)) lastCorner = saved.pos;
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
    baseContext = opts.context;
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
    // Four quadrant buttons in a round group, each with an arrowhead to its corner. A drag that starts on them carries
    // the circle with it (draggable), and the click that follows is dropped.
    const quadrant = (corner, d) => {
      const name = corner.replace("-", " "), b = el("button", { type: "button", class: "talk-circle-quad", "data-corner": corner,
        title: `Move the circle to the ${name} corner`, "aria-label": `Move the circle to the ${name} corner` });
      b.innerHTML = `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
      b.addEventListener("click", (e) => { e.stopPropagation(); moveTo(corner); });
      return b;
    };
    swipeIcon = el("span", { class: "talk-circle-swipe", role: "group", "aria-label": "Move the circle to a corner" },
      quadrant("upper-left", "M7 7h6l-6 6z"), quadrant("upper-right", "M9 7H3l6 6z"),
      quadrant("lower-left", "M7 9h6L7 3z"), quadrant("lower-right", "M9 9H3l6-6z"));
    // Its center circle is a handle for swiping, and a tap there doesn't ask the question. On a page whose #fullscreen says
    // what a tap does (data-talk-center, such as "Show the fly-through controls"), it's a button for that: the tap
    // dispatches talk-circle:center on #fullscreen (project/goals/world/flythru.js opens its controls).
    centerBtn = el("button", { type: "button", class: "talk-circle-center", tabindex: "-1", "aria-hidden": "true" });
    const labelCenter = () => {
      const says = fullscreenOf()?.dataset.talkCenter || "";
      centerBtn.classList.toggle("talk-circle-center-button", !!says);
      centerBtn.title = says;
      if (says) { centerBtn.setAttribute("aria-label", says); centerBtn.removeAttribute("aria-hidden"); centerBtn.removeAttribute("tabindex"); }
    };
    centerBtn.addEventListener("pointerenter", labelCenter);
    centerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const fs = fullscreenOf();
      if (fs?.dataset.talkCenter) fs.dispatchEvent(new CustomEvent("talk-circle:center", { bubbles: true }));
    });
    swipeIcon.append(centerBtn);
    setTimeout(labelCenter, 4000); // once the page's own scripts have run
    draggable(swipeIcon);
    // Agents (a talk bubble) at the swipe icon's left shows and hides the voice buttons below the circle, and the ⓘ at its right the
    // commands. The three sit 10px above the circle's bottom edge (talk-circle.css .talk-circle-tools).
    agentsBtn = el("button", { type: "button", class: "talk-circle-voice talk-circle-more talk-circle-agents", title: "Agents",
      "aria-label": "Agents", "aria-expanded": "false" });
    // A talk bubble.
    agentsBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6.5 4.5h11a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H12l-4.5 3.5V17h-1a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
    agentsBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleVoices(); });
    infoBtn = el("button", { type: "button", class: "talk-circle-voice talk-circle-more talk-circle-info", title: "Commands",
      "aria-label": "Commands", "aria-controls": "infoTabs", "aria-expanded": "false" });
    // An info icon: an i in a circle.
    infoBtn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="8" r="1.3" fill="currentColor"/><path d="M12 11.5v5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    infoBtn.addEventListener("click", (e) => { e.stopPropagation(); if (commandsShown()) hideCommands(); else showVoicesTab().catch((err) => console.warn(err.message)); });
    tools = el("span", { class: "talk-circle-tools" }, agentsBtn, swipeIcon, infoBtn);
    zone.append(tools);
    // An × in a circle on the circle's line at its upper right, which closes it into its talk icon (closeCircle).
    closeBtn = el("button", { type: "button", class: "talk-circle-voice talk-circle-more talk-circle-close", title: "Close the talk circle",
      "aria-label": "Close the talk circle" });
    closeBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    closeBtn.addEventListener("click", (e) => { e.stopPropagation(); closeCircle(); });
    zone.append(closeBtn);
    // A person in a circle on the circle's line at its lower left, which opens the Gesture motion view in the circle's
    // center and closes it (toggleMotion). Not where the browser has no camera access, as on an http site.
    motionBtn = el("button", { type: "button", class: "talk-circle-voice talk-circle-more talk-circle-person" });
    motionBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="7.5" r="3.7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.8 20c.5-4.2 3.3-6.5 7.2-6.5s6.7 2.3 7.2 6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    motionBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleMotion(); });
    motionBtn.hidden = !navigator.mediaDevices?.getUserMedia;
    // Its panels' menu, in a circle on the line at the lower right, while the view is open.
    motionMenuBtn = el("button", { type: "button", class: "talk-circle-voice talk-circle-more talk-circle-panels", title: "Gesture panels",
      "aria-label": "Gesture panels", "aria-haspopup": "menu", "aria-expanded": "false" });
    motionMenuBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 7.5h14M5 12h14M5 16.5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    motionMenuBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleMotionMenu(); });
    labelMotion();
    zone.append(motionBtn, motionMenuBtn);
    document.addEventListener("pointerdown", (e) => { if (motionMenu && !motionMenu.contains(e.target) && !motionMenuBtn.contains(e.target)) toggleMotionMenu(false); });
    document.addEventListener("motion-panels:change", (e) => {
      area?.classList.toggle("talk-circle-follow", !!e.detail?.resizing); // Keeps up with a panel's edge as it's dragged
      place();
    });
    document.addEventListener("motion-panels:page", (e) => stepQuestion(e.detail.step));
    dock =el("button", { type: "button", class: "talk-circle-dock", "aria-label": "Talk circle", title: "Tap to bring back the talk circle, or swipe to move it" });
    dock.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 10.5v2M12 9v5M15 10.5v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    dock.hidden = true;
    dock.setAttribute("data-words-stay", "");
    dock.addEventListener("click", () => moveTo(fullPos));
    swipeable(dock);
    area = opts.area || el("div");
    area.classList.add("talk-circle-area");
    area.hidden = true;
    // The circle, its talk icon and the agents stay while the voice widget's large words fade the page's content
    // (data-words-stay, voice-chat.js): the circle shrinks aside for the words, and those it crosses fade (dimWords).
    area.setAttribute("data-words-stay", "");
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
    document.addEventListener("hashChangeEvent", openFromHash); // localsite.js
    window.addEventListener("hashchange", openFromHash);
    motionWanted = motionInHash();
    // Starting as the talk icon (data-talk-icon), whatever this browser last chose; a move from it is kept as usual.
    const startIcon = area.dataset.talkIcon ?? fullscreenOf()?.dataset.talkIcon;
    if (startIcon != null && movable()) pos = lastCorner = CORNERS.includes(startIcon) ? startIcon : "lower-right";
    // Starting large, whatever this browser last chose (data-talk-open, as project/goals/world/energy/ does)
    else if ((area.dataset.talkOpen ?? fullscreenOf()?.dataset.talkOpen) != null && movable()) pos = "center";
    // Large as well for the gesture view in the hash, which closes with the circle
    if (motionWanted && movable() && docked()) pos = "center";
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
    document.addEventListener("voice-chat:voices", (e) => { showVoices(e.detail?.choices); setAgents(e.detail?.choices); }, true);
    document.addEventListener("voice-chat:speaker", (e) => { speakerId = e.detail?.id || ""; markSpeaker(); }, true);
    document.addEventListener("voice-chat:start", endVoices, true);
    document.addEventListener("voice-chat:enable", () => { if (docked()) moveTo(fullPos); }, true); // "Enable voice input"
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
  // cloud.model.earth. On a public site without a backend (localsite.js agentsBackend()), it's neighborhood.org's project/goals.
  const LOCAL_PORT = 3701;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.hostname.endsWith(".localhost");
  const backend = () => typeof window.agentsBackend === "function" ? window.agentsBackend()
    : ["cloud.model.earth", "neighborhood.org", "dreamstudio.com", "membercommons.org"].includes(location.hostname.replace(/^www\./, "")); // as localsite.js AGENTS_BACKEND_HOSTS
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
    if (!local) { links.replaceChildren("Visit ", link("", "neighborhood.org", "https://neighborhood.org/project/goals/"), " to interact"); return; }
    portCheck().then((up) => {
      if (zone.dataset.state !== "idle" || typeof window.VoiceChat?.ask === "function") return;
      links.replaceChildren(...(up
        ? ["Interact on ", link(`http://${location.hostname}:${LOCAL_PORT}`, String(LOCAL_PORT)), " or ", link("https://neighborhood.org", "Neighborhood.org")]
        : ["Interact at ", link("https://neighborhood.org", "Neighborhood.org"), " or ", link("https://cloud.model.earth", "cloud.model.earth")]));
    });
  }

  // The voice buttons below the circle, while Agents has them open and until a conversation begins. choices: from the
  // widget's voices event, else asked for. The list is kept while they're hidden, for Agents to know there are voices.
  function showVoices(choices) {
    if (!voicesRow || voicesDone) return;
    const vc = window.VoiceChat;
    if (typeof vc?.voices !== "function") return;
    if (!voicesAsked && ["listening", "thinking", "speaking"].includes(vc.state)) return endVoices();
    if (!choices) { vc.voices().then((c) => showVoices(c), () => {}); return; }
    const had = !voicesRow.hidden;
    voiceList = choices;
    voicesRow.hidden = !voicesOpen || choices.length < 2;
    renderVoices();
    if (had !== !voicesRow.hidden) place();
    syncTools();
  }
  // Agents: the voice buttons below the circle, shown or hidden. They start hidden.
  function toggleVoices() {
    if (!voicesRow) return;
    if (voicesRow.hidden) {
      voicesOpen = true;
      voicesDone = false; // Again after a conversation
      showVoices();
    } else {
      voicesOpen = voicesAsked = false;
      voicesRow.hidden = true;
      place();
    }
    syncTools();
  }
  // The row near the circle's bottom shows while it waits for a tap (not while music plays): Agents once the widget
  // has voices to choose from, the swipe icon where the circle can move, and the ⓘ where localsite has page tabs.
  function syncTools() {
    const open = !!voicesRow && !voicesRow.hidden && !talking;
    if (!open) voicesPromptSpent = false;
    const prompt = open && !voicesPromptSpent;
    if (prompt !== voicesPrompt) {
      voicesPrompt = prompt;
      clearTimeout(voicesPromptTimer);
      if (prompt) voicesPromptTimer = setTimeout(() => { voicesPromptSpent = true; voicesPrompt = false; if (questions.length) nextQuestion(); else renderText(); }, VOICES_PROMPT_MS);
      renderText(true);
    }
    if (!tools) return;
    tools.hidden = zone.dataset.state !== "idle" || !!music;
    agentsBtn.hidden = typeof window.VoiceChat?.voices !== "function" || voiceList.length < 2;
    agentsBtn.setAttribute("aria-expanded", String(!!voicesRow && !voicesRow.hidden));
    swipeIcon.hidden = !movable();
    infoBtn.hidden = !window.PageTabs && typeof window.loadPageTabs !== "function";
    infoBtn.setAttribute("aria-expanded", String(commandsShown()));
    liftTools();
  }
  // The Gesture motion view in the center of the circle, behind its words, opened and closed by the person icon.
  // Removing the iframe turns its camera off.
  function labelMotion() {
    motionBtn.title = motionView ? "Turn off the gesture video" : "See yourself in motion, using your camera";
    motionBtn.setAttribute("aria-label", "Gesture video");
    motionBtn.setAttribute("aria-pressed", String(!!motionView));
    motionMenuBtn.hidden = !motionView || !window.MotionPanels;
  }
  function toggleMotion(on = !motionView) {
    if (!zone || on === !!motionView) return;
    if (on) {
      motionWanted = false;
      const view = motionView = el("iframe", { class: "talk-circle-motion", src: MOTION, title: "Gesture video", allow: "camera; fullscreen", tabindex: "-1" });
      // The panels first, so the view finds them here and its gestures apply to this page. Without them, only the view shows.
      let linked = null;
      loadMotionPanels().then((panels) => {
        if (motionView !== view) return;
        panels.surround(true, { top: motionTop, bottom: motionBottom });
        linked = panels.readHash();
        if (linked) panels.applyHash(linked);
        panels.linkHash(motionHash);
        labelMotion();
      }).catch((e) => console.warn("[talk-circle] gesture panels", e)).then(() => {
        if (motionView !== view) return;
        zone.prepend(view);
        if (linked) motionHash.apply(linked);
      });
    } else {
      window.MotionPanels?.unlinkHash();
      toggleMotionMenu(false);
      const out = transended;
      transended = false;
      motionView.remove();
      motionView = null;
      area.classList.remove("talk-circle-transended");
      window.MotionPanels?.surround(false);
      if (out) place(); // Back from the lower right
    }
    zone.classList.toggle("talk-circle-in-motion", on);
    labelMotion();
  }
  // Out of the circle to fill the window, over the page and below its header, the panels and the circle, or back in it.
  // The frame moves without reloading, so its camera stays on, except in browsers without moveBefore, where it restarts.
  function transend(on = !transended) {
    if (!motionView || on === transended) return;
    transended = on;
    const home = on ? document.body : zone, before = on ? null : zone.firstChild;
    try { home.moveBefore(motionView, before); } catch { home.insertBefore(motionView, before); }
    motionView.classList.toggle("talk-circle-transend", on);
    area.classList.toggle("talk-circle-transended", on);
    zone.classList.toggle("talk-circle-in-motion", !on);
    place();
    window.MotionPanels?.hashChanged();
  }
  // What the circle adds to the view's choices in the hash, which the panels keep up to date while it's open
  const motionHash = {
    extra() {
      const panels = window.MotionPanels.list().map((p) => p.name).filter((name) => window.MotionPanels.isOpen(name));
      return { view: transended ? "full" : "circle", ...(panels.length && { panels: panels.join(",") }) };
    },
    apply(values) {
      const names = (values.panels || "").split(",");
      for (const { name } of window.MotionPanels.list()) window.MotionPanels[names.includes(name) ? "open" : "close"](name);
      transend(values.view === "full");
    },
    cleared: () => toggleMotion(false),
  };
  const motionInHash = () => /(^#|&)motion\.[^=&]+=[^&]/.test(location.hash) && !motionBtn.hidden;
  let motionWanted = false; // Opens as the circle next shows (place)
  function openFromHash() {
    if (motionView || !motionInHash()) return;
    motionWanted = true;
    if (docked()) moveTo(fullPos); else place();
  }
  let motionLoading = null;
  function loadMotionPanels() {
    return motionLoading ||= new Promise((resolve, reject) => {
      if (window.MotionPanels) return resolve(window.MotionPanels);
      const script = document.createElement("script");
      script.src = new URL("panels.js", MOTION).href;
      script.onload = () => resolve(window.MotionPanels);
      script.onerror = () => { motionLoading = null; script.remove(); reject(new Error(`Couldn't load ${script.src}`)); };
      document.head.append(script);
    });
  }
  // The bottom of the page's header, while it's in view
  function motionTop() {
    const css = getComputedStyle(document.documentElement);
    return parseFloat(css.getPropertyValue("--headerbar-offset")) || 0;
  }
  // The voice controls along the window's bottom
  const motionBottom = () => (document.querySelector(".voice-chat-ui") ? 50 : 0);
  // The menu of its panels, over the circle's lower right. A choice opens or closes that panel. Below them are the view's
  // own controls, which its frame hides (motionControls).
  function toggleMotionMenu(on = !motionMenu) {
    if (on === !!motionMenu) return;
    motionMenuBtn.setAttribute("aria-expanded", String(on));
    if (!on) {
      const focused = motionMenu.contains(document.activeElement);
      motionMenu.remove();
      motionMenu = null;
      if (focused) motionMenuBtn.focus();
      return;
    }
    motionMenu = el("div", { class: "talk-circle-menu", role: "menu", "aria-label": "Gesture panels" });
    motionMenu.addEventListener("keydown", (e) => {
      const items = [...motionMenu.querySelectorAll("button:not(:disabled)")], step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus(); }
      else if (e.key === "Escape" && motionMenu.dataset.sub) fillMotionMenu();
      else if (e.key === "Escape" || e.key === "Tab") toggleMotionMenu(false);
    });
    slot.append(motionMenu);
    fillMotionMenu();
  }
  function motionItem(text, attrs, pick) {
    const b = el("button", { type: "button", role: "menuitem", ...attrs, text });
    b.addEventListener("click", pick);
    return b;
  }
  // The menu's list: the panels and the view's controls, or with sub, the items of one of the view's drop-downs, by its id.
  // focusAt: the item to focus, by its place in the list.
  function fillMotionMenu(sub = "", focusAt = -1) {
    const controls = motionControls();
    if (sub && !controls) sub = "";
    let items;
    if (sub) {
      items = [motionItem("Back", { class: "talk-circle-menu-back" }, () => { fillMotionMenu(); motionMenu.querySelector(`[data-opens="${sub}"]`)?.focus(); })];
      for (const o of controls.$(sub).children) {
        if (o.tagName === "HR") items.push(el("hr"));
        else if (o.classList.contains("menu-title")) items.push(el("p", { class: "talk-circle-menu-title", text: o.textContent }));
        else if (o.matches("[role^=menuitem]")) {
          const radio = o.getAttribute("role") === "menuitemradio";
          const b = motionItem(o.querySelector("span:last-child")?.firstChild?.textContent.trim() || o.textContent.trim(),
            { role: o.getAttribute("role"), "aria-checked": o.getAttribute("aria-checked") || "false" }, () => {
              o.click();
              if (radio) toggleMotionMenu(false);
              else fillMotionMenu(sub, items.indexOf(b));
            });
          items.push(b);
        }
      }
    } else {
      const panels = window.MotionPanels;
      items = panels.list().map(({ name, title }) => motionItem(title, { role: "menuitemcheckbox", "aria-checked": String(panels.isOpen(name)) }, () => {
        toggleMotionMenu(false);
        if (!panels.isOpen(name)) hideCommands(); // In the same place, over the left
        panels.toggle(name);
      }));
      const out = motionItem(transended ? "In circle" : "Transend",
        { title: transended ? "Return the character to the circle" : "Take the character out of the circle, to fill the window" },
        () => { toggleMotionMenu(false); transend(); });
      if (!controls) items.push(el("hr"), out);
      else {
        const { $ } = controls, pause = $("pause2"), full = $("fsBtn");
        const press = (btn) => () => { toggleMotionMenu(false); btn.click(); };
        items.push(el("hr"),
          motionItem($("linesBtn").textContent.trim(), { "aria-haspopup": "menu", "data-opens": "linesMenu" }, () => fillMotionMenu("linesMenu")),
          motionItem($("videoBtn").textContent.trim(), { "aria-haspopup": "menu", "data-opens": "videoMenu" }, () => fillMotionMenu("videoMenu")),
          motionItem(pause.textContent.trim(), pause.disabled ? { disabled: "" } : {}, press(pause)),
          out,
          motionItem("Full screen", { title: full.getAttribute("aria-label") }, press(full)));
      }
    }
    if (sub) motionMenu.dataset.sub = sub; else delete motionMenu.dataset.sub;
    motionMenu.setAttribute("aria-label", sub ? controls.$(sub).getAttribute("aria-label") : "Gesture panels");
    motionMenu.replaceChildren(...items);
    // It opens upward from the circle's lower right, so it stops below the header and scrolls past that.
    motionMenu.style.maxHeight = "";
    motionMenu.style.maxHeight = `${Math.max(160, motionMenu.getBoundingClientRect().bottom - motionTop() - 8)}px`;
    const buttons = items.filter((b) => b.tagName === "BUTTON" && !b.disabled);
    const focus = items[focusAt]?.tagName === "BUTTON" ? items[focusAt] : (sub && buttons.find((b) => b.getAttribute("aria-checked") === "true")) || buttons[0];
    focus?.focus({ preventScroll: true });
    if (focus && focus !== buttons[0]) focus.scrollIntoView({ block: "nearest" });
  }
  // The view's two drop-downs, Pause (which turns its camera off) and full screen (project/motion/index.html, under its
  // circle), which its frame doesn't show. Null until it has loaded, or where it's on another site.
  function motionControls() {
    let doc = null;
    try { doc = motionView?.contentDocument; } catch {}
    const $ = (id) => doc?.getElementById(id);
    return $("linesMenu") && $("videoMenu") && $("pause2") && $("fsBtn") ? { $ } : null;
  }
  // The space the open panels leave, for the circle (place), or null with none open. While the character fills the window
  // (transend), only the lower right of that space, TRANSEND_BOX across.
  const TRANSEND_BOX = 200;
  function motionBox() {
    let b = motionView && window.MotionPanels?.clearBox();
    if (transended) {
      const top = motionTop(), s = b || { left: 0, top, width: window.innerWidth, height: window.innerHeight - top - motionBottom() };
      const size = Math.min(TRANSEND_BOX, s.width, s.height);
      b = { left: s.left + s.width - size, top: s.top + s.height - size, width: size, height: size };
    }
    return b ? { ...b, min: MOTION_MIN } : null;
  }
  // The center icon's bottom is TOOLS_EDGE above the circle's bottom edge. Agents and the ⓘ at its sides rise with the
  // circle's curve (--talk-tools-lift, talk-circle.css), so their round edges are as far from it, which is more on a
  // smaller circle. The sizes and gap match talk-circle.css .talk-circle-tools.
  const TOOLS_EDGE = 10, TOOLS_CENTER = 46, TOOLS_SIDE = 34, TOOLS_GAP = 15;
  function liftTools() {
    if (!tools || !area) return;
    const r = (parseFloat(getComputedStyle(area).getPropertyValue("--talk-d")) || zone.offsetWidth) / 2;
    const c = r - TOOLS_EDGE - TOOLS_SIDE / 2; // From the circle's center to a side icon's center
    const x = TOOLS_CENTER / 2 + TOOLS_GAP + TOOLS_SIDE / 2; // A side icon's center from the circle's middle
    const lift = c > x ? c - Math.sqrt(c * c - x * x) : 0;
    area.style.setProperty("--talk-tools-lift", `${Math.round(lift * 10) / 10}px`);
    area.style.setProperty("--talk-person-angle", r < 135 ? "28deg" : "45deg"); // Clear of Agents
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
      voicesRow.replaceChildren(...buttons);
      const first = voicesRow.firstElementChild;
      if (voicesMore || limit <= 1 || !first?.offsetHeight || voicesRow.offsetHeight <= first.offsetHeight * 1.5) break;
    }
  }
  function endVoices() {
    if (voicesDone || !voicesRow) return;
    voicesDone = true;
    voicesAsked = voicesOpen = false;
    voicesRow.hidden = true;
    place();
    syncTools();
  }
  // The row again, during a conversation too, for show_voices. Resolves to its voices, or throws why it can't show.
  async function revealVoices() {
    const vc = window.VoiceChat;
    if (!voicesRow || typeof vc?.voices !== "function") throw new Error("The voice buttons aren't on this page");
    if (area.hidden) throw new Error("The talk circle isn't showing on this page now");
    const choices = await vc.voices();
    if (choices.length < 2) throw new Error("Only one voice is available here");
    voicesDone = false;
    voicesAsked = voicesOpen = true;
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
        // On narrow windows, where the commands take the whole width, they close as the quiz starts (as their × does),
        // so its card floats over the circle (syncFloat). Elsewhere they open on the set's tab.
        if (set && NARROW?.matches) hideCommands();
        else if (set && (!commandsShown() || infoTabs.selected !== set.tab)) showCommands(set.tab).catch(() => {});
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
    syncTools();
    syncFloat();
  }
  // While trivia is under way (or music plays) and the commands are closed, the trivia card shows at the bottom of the
  // left 2/3 (trivia.css .trivia-float), where the page tabs go (PageTabs.box), with a × that ends it, and the circle
  // in the space at their right (placeSide). html.trivia-floating hides project/goals' tabs and hero meanwhile.
  // On narrow windows (NARROW, as page-tabs.js), where the tabs take the frame's width, the card goes across the top of
  // the frame instead (.trivia-float-narrow), up to FLOAT_SHARE of its height, with the circle below it (belowFloat)
  // down to FLOAT_TALK_MIN across, and a back arrow by its × that reopens the commands on the card's tab.
  const NARROW = window.matchMedia?.("(max-width: 900px)");
  const FLOAT_SHARE = 0.6, FLOAT_TALK_MIN = 140;
  let float = null, floating = false;
  const narrowFloat = () => floating && !!NARROW?.matches && typeof window.PageTabs?.frame === "function";
  function belowFloat() {
    const b = window.PageTabs.box(), top = float.getBoundingClientRect().bottom + 16;
    return { top, left: b.left, width: b.width, height: Math.max(0, b.top + b.height - top), min: FLOAT_TALK_MIN };
  }
  function syncFloat() {
    const t = window.Trivia;
    if (!t) return;
    const quiz = t.quiz;
    floating = (!!t.music || !!(quiz?.q && !quiz.ended)) && !commandsShown();
    if (floating && !float) {
      const set = TRIVIA.find((s) => s.id === (t.music?.set || quiz?.set?.id)) || TRIVIA[0];
      const close = el("button", { type: "button", class: "trivia-float-close", "aria-label": "End trivia", title: "End trivia" }, "×");
      close.addEventListener("click", () => { t.stopMusic(); t.end(); });
      const back = el("button", { type: "button", class: "trivia-float-back", "aria-label": "Back to the commands", title: "Back to the commands" });
      back.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7.5 3.5L3 8l4.5 4.5"/></svg>';
      back.addEventListener("click", () => { showCommands(set.tab).then(place, () => {}); });
      float = el("div", { class: "trivia-float", role: "region", "aria-label": "Trivia" }, back, close);
      document.body.append(float);
      t.card(float, set.id);
      // The circle below it on narrow windows follows its height as the card changes.
      if (window.ResizeObserver) new ResizeObserver(() => { if (narrowFloat()) place(); }).observe(float);
    }
    if (float) float.hidden = !floating;
    document.documentElement.classList.toggle("trivia-floating", floating);
    const narrow = narrowFloat();
    float?.classList.toggle("trivia-float-narrow", narrow);
    if (narrow) {
      const f = window.PageTabs.frame(), b = window.PageTabs.box();
      float.style.setProperty("--tf-left", `${Math.round(f.left)}px`);
      float.style.setProperty("--tf-width", `${Math.round(f.right - f.left)}px`);
      float.style.setProperty("--tf-top", `${Math.round(f.top)}px`);
      float.style.setProperty("--tf-max-h", `${Math.round((b.top + b.height - f.top) * FLOAT_SHARE)}px`);
      return;
    }
    const b = floating && window.PageTabs?.box?.();
    if (!b) return;
    float.style.setProperty("--tf-left", `${Math.round(b.left)}px`);
    float.style.setProperty("--tf-width", `${Math.round(b.width)}px`);
    float.style.setProperty("--tf-bottom", `${Math.round(window.innerHeight - b.top - b.height)}px`);
  }
  async function showCommands(tab) {
    const set = await commands();
    if (motionView) window.MotionPanels?.close();
    window.FootprintStage?.hideTables(); // In the same place, over the left of #fullscreen
    set.open(tab);
    syncInfo();
    return set;
  }
  // The ⓘ: info=voices in the hash (localsite.js goHash), which opens the Voices tab.
  async function showVoicesTab() {
    const set = await commands();
    if (motionView) window.MotionPanels?.close();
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
      description: "Moves the talk circle: center, right (the right half of the page's background), or a small talk icon in a corner: upper-left, upper-right, lower-left or lower-right (beside the voice settings). A tap on the icon brings the circle back. Use for \"Move the circle to the right\", \"Put the circle in the corner\", \"Bring back the circle\" or similar.",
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

  // A list of items with text, or of strings. context, when given, is for Claude with these questions only (as a page's
  // search results); without it, the context from init or the .yaml file applies again.
  function setQuestions(list, context) {
    opts.context = context ?? baseContext;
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
    if (data.context) baseContext = String(data.context).trim();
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
    stepQuestion(e.key === "ArrowRight" ? 1 : -1);
  }
  // Forward (1) or back (-1) a question, or a song while music plays
  function stepQuestion(step) {
    if (!area || area.hidden || (!music && questions.length < 2)) return;
    if (music) { window.Trivia?.step(step); return; }
    at = (at + step + questions.length) % questions.length;
    showText(questions[at], true); // At once, without the fade
    // A fresh TALK_MS before the next change on its own.
    if (timer) { clearInterval(timer); timer = null; }
    syncTimer();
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
    const current = () => (voicesPrompt ? VOICES_PROMPT : text);
    const shown = current();
    if (now && q.getAnimations) q.getAnimations().forEach((a) => a.cancel());
    if (q.textContent === shown) return;
    if (now || calm() || area.hidden || !q.animate) { q.textContent = shown; return; }
    q.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: "ease-in" }).finished.then(() => {
      q.textContent = current(); // As it is by now
      q.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" });
    }, () => {}); // Cancelled by an arrow key, which shows its question itself
  }
  function setState(state) {
    if (!zone) return;
    zone.dataset.state = state;
    const hint = part("hint");
    hint.textContent = music && !talking ? [[music.artist, music.year].filter(Boolean).join(" · "), music.paused && music.src ? "Paused · tap to play" : ""].filter(Boolean).join("\n")
      : state === "listening" && window.VoiceChat?.listenPaused ? "" : HINTS[state]();
    syncTools();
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
    // Where a drag left it (free), it stays there instead.
    let shift = 0, fx = 0, fy = 0;
    const home = fullscreenOf()?.getBoundingClientRect();
    const loose = movable() && !area.classList.contains("talk-circle-side");
    if (loose && pos === "free" && free && home) {
      fx = free.x * home.width;
      fy = free.y * home.height;
    } else if (loose && (pos === "right" || beanRight || music || floating)) {
      const row = shows(voicesRow) ? voicesRow.offsetWidth : 0;
      shift = Math.max(0, Math.min(r.width / 4, (r.width - 32 - Math.max(d, row)) / 2));
    }
    area.style.setProperty("--talk-shift", `${Math.round(shift)}px`);
    area.style.setProperty("--talk-free-x", `${Math.round(fx)}px`);
    area.style.setProperty("--talk-free-y", `${Math.round(fy)}px`);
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
    else if (shows(voicesRow)) { voicesRow.hidden = true; syncTools(); }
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
    const pageBox = !corner && (narrowFloat() ? belowFloat() : !tabsSide && (motionBox() || opts.side?.())) || null;
    const side = tabsSide || !!pageBox;
    beanRight = !!panel && !corner && !side && movable();
    const lift = !!panel && !beanRight;
    area.classList.toggle("talk-circle-bean", lift);
    area.classList.toggle("talk-circle-side", side);
    area.classList.toggle("talk-circle-tight", !!motionView && side && pageBox?.height < 560); // No room for the page's title
    area.classList.toggle("talk-circle-movable", movable());
    closeBtn.hidden = !movable(); // Only where it has a talk icon to close into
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
    if (!on) { setSmall(false); toggleMotion(false); } // The camera goes off with the circle
    else if (motionWanted) toggleMotion(true);
    liftTools(); // For the circle's size now
    syncTimer();
  }
  // Moving the circle within #fullscreen (see the top): the one it's in, else the page's (project/care, project/goals).
  // Pages that place the circle themselves (opts.place) keep it there.
  const fullscreenOf = () => area?.closest("#fullscreen") || (area && document.getElementById("fullscreen"));
  const movable = () => !!area && !opts.place && !!fullscreenOf();
  const docked = () => movable() && CORNERS.includes(pos);
  function moveTo(p) {
    if (!(POSITIONS.includes(p) || (p === "free" && free)) || !movable()) return false;
    pos = p;
    if (!CORNERS.includes(p)) fullPos = p;
    else lastCorner = p;
    try { localStorage.setItem(POS_KEY, JSON.stringify({ pos, full: fullPos, corner: lastCorner })); } catch (e) { /* Not kept */ }
    if (docked()) setSmall(false);
    place();
    return true;
  }
  // The circle's ×: into its talk icon, in the corner it was last docked in, else the lower right before the voice widget's ⚙.
  function closeCircle() {
    return docked() || moveTo(lastCorner);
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
    placeAgents();
  }
  function setAgents(choices) {
    if (!Array.isArray(choices)) return;
    agentList = choices.filter((v) => v.on);
    renderAgents();
    placeAgents();
  }
  function renderAgents() {
    if (!agentCol) return;
    const list = agentList || [], parts = [el("span", { class: "talk-circle-dock-name", text: "Talk" }), el("div", { class: "talk-circle-agents-list" }, ...list.map(agentButton))];
    if (list.length > 1) {
      const more = el("button", { type: "button", class: "talk-circle-agents-more" });
      more.innerHTML = '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1h10L6 7z" fill="currentColor"/></svg>';
      more.addEventListener("click", (e) => { e.stopPropagation(); agentsOpen = !agentsOpen; renderAgents(); placeAgents(); });
      parts.push(more);
    }
    agentCol.replaceChildren(...parts);
    agentCol.classList.toggle("talk-circle-agents-open", agentsOpen);
    const more = agentCol.querySelector(".talk-circle-agents-more");
    if (more) {
      const t = agentsOpen ? "Show only the first agent" : `Show all ${list.length} agents`;
      more.title = t; more.setAttribute("aria-label", t); more.setAttribute("aria-expanded", String(agentsOpen));
    }
    markSpeaker();
  }
  // A click plays the voice's greeting, as the ⚙ panel's Voices do when one is turned on (voice-chat.js hearVoice).
  function agentButton(v) {
    const named = v.source === "browser" ? `${v.name} (Browser)` : `${v.name} (${v.label})`;
    const b = el("button", { type: "button", class: "talk-circle-agent", "data-voice": v.id, title: `Hear ${named}`, "aria-label": `Hear ${named}` },
      el("span", { class: "talk-circle-agent-dot", "aria-hidden": "true", text: v.name.charAt(0).toUpperCase() }),
      el("span", { class: "talk-circle-agent-name", text: v.name }));
    b.addEventListener("click", (e) => { e.stopPropagation(); window.VoiceChat?.hearVoice?.(v.id)?.catch((err) => console.warn(err.message)); });
    return b;
  }
  function markSpeaker() {
    agentCol?.querySelectorAll(".talk-circle-agent").forEach((a) => a.classList.toggle("speaking", !!speakerId && a.dataset.voice === speakerId));
  }
  // Below the upper left talk icon's place, lined up with it, once the voices are known (asked for the first time).
  function placeAgents() {
    const home = fullscreenOf();
    let show = !!dock && !!home && movable() && questions.length > 0 && ["upper-left", "center", "right", "free"].includes(pos);
    if (show && !agentList) {
      agentList = [];
      window.VoiceChat?.voices?.().then(setAgents, () => {});
    }
    show = show && !!agentList?.length;
    if (!show) { if (agentCol) agentCol.hidden = true; agentsMoved(); return; }
    if (!agentCol) {
      // Page tabs (#infoTabs, localsite/js/page-tabs.js) start right of it, so they don't cover the circles.
      agentCol = el("div", { class: "talk-circle-agents-col pagetabs-clear-left", role: "group", "aria-label": "Agents", "data-words-stay": "" });
      renderAgents();
    }
    if (agentCol.parentElement !== home) home.append(agentCol);
    agentCol.hidden = false;
    const iconShown = !dock.hidden && pos === "upper-left";
    agentCol.classList.toggle("talk-circle-dock-shown", iconShown);
    const box = iconShown ? dock : dockProbe("upper-left", home);
    // Under the talk icon with "Talk", or without it at the top, where the icon's top would be. Either way below the
    // page's own icons in the upper left (topLeft) where they're over the column.
    const left = box.offsetLeft, width = box.offsetWidth, h = home.getBoundingClientRect();
    let top = iconShown ? box.offsetTop + box.offsetHeight + 4 : box.offsetTop;
    if (box !== dock) box.remove();
    for (const t of [topLeft(home).getBoundingClientRect(), ...framedTopLefts(home)]) {
      if (t.height && t.left < h.left + left + width && t.right > h.left + left) top = Math.max(top, Math.round(t.bottom - h.top) + 10);
    }
    // On a fixed #fullscreen (behind localsite's header), the header's height is left to CSS, as for the talk icon and the
    // page's icons (talk-circle.css), so the column follows it as localsite sets it and as the header hides on scroll.
    const fixed = home.classList.contains("fullscreen-fixed");
    const headerVar = "var(--header-h, var(--headerbar-offset, 0px))";
    const header = fixed ? parseFloat(getComputedStyle(home).getPropertyValue("--header-h")) || parseFloat(getComputedStyle(home).getPropertyValue("--headerbar-offset")) || 0 : 0;
    agentCol.style.top = fixed ? `calc(${headerVar} + ${top - header}px)` : `${top}px`;
    agentCol.style.left = `${left}px`;
    agentCol.style.width = `${width}px`;
    agentCol.style.maxHeight = `${Math.max(0, agentsBottom(home) - agentCol.offsetTop - 12)}px`; // Its list scrolls past that
    agentsMoved();
  }
  // The page's own icons in the upper left of #fullscreen (project/goals: the tabs icon while the tabs are minimized,
  // world/panels.js #worldIcons) go in this one row (.talk-circle-topleft, talk-circle.css), right of the talk icon when
  // that's in the upper left, and in view while Claude's words show (data-words-stay). Pages make it as this does when they
  // get there first. A change in its size (an icon
  // showing or hiding) moves the agents.
  const watchedTopLeft = new WeakSet();
  function topLeft(home) {
    let row = home.querySelector(":scope > .talk-circle-topleft");
    if (!row) home.append(row = el("div", { class: "talk-circle-topleft", "data-words-stay": "" }));
    if (!watchedTopLeft.has(row) && window.ResizeObserver) { watchedTopLeft.add(row); new ResizeObserver(() => placeAgents()).observe(row); }
    return row;
  }
  // A scene in a frame in #fullscreen (the Goals plugin's, project/goals/world/economy's) has its own row of icons there
  // (world/panels.js), in the frame's own #fullscreen: its place in this page, for the column to go below it too. Each frame's
  // row is looked for until it's made, then watched from the frame's window, as topLeft watches this page's.
  const watchedFrames = new WeakSet();
  function framedTopLefts(home) {
    const rects = [];
    for (const f of home.querySelectorAll("iframe")) {
      if (!("talkCircleLoads" in f.dataset)) { f.dataset.talkCircleLoads = ""; f.addEventListener("load", () => placeAgents()); } // another scene in it
      let doc = null;
      try { doc = f.contentDocument; } catch { continue; } // another site's
      const row = doc?.querySelector(".talk-circle-topleft");
      if (row) {
        if (!watchedFrames.has(row) && f.contentWindow.ResizeObserver) { watchedFrames.add(row); new f.contentWindow.ResizeObserver(() => placeAgents()).observe(row); }
        const r = row.getBoundingClientRect(), o = f.getBoundingClientRect();
        rects.push({ height: r.height, left: o.left + f.clientLeft + r.left, right: o.left + f.clientLeft + r.right, bottom: o.top + f.clientTop + r.bottom });
      } else if (!watchedFrames.has(f)) {
        watchedFrames.add(f); let tries = 0;
        const look = setInterval(() => { // until the scene makes its row, and again when the frame loads another
          let found = null; try { found = f.contentDocument?.querySelector(".talk-circle-topleft"); } catch { /* gone */ }
          if (found || ++tries > 120 || !f.isConnected) { clearInterval(look); watchedFrames.delete(f); if (found) placeAgents(); }
        }, 500);
      }
    }
    return rects;
  }
  // Where the column ends, in home's box: its bottom, or within the window, and above a control under the column there,
  // such as localsite's #beanToggle in the lower left.
  function agentsBottom(home) {
    const h = home.getBoundingClientRect(), c = agentCol.getBoundingClientRect(), x = c.left + c.width / 2;
    const floor = Math.min(h.bottom, innerHeight);
    let bottom = floor;
    for (let y = floor - 4; y > floor - 120; y -= 8) {
      const hit = document.elementsFromPoint(x, y).map((e) => e.closest("button, a, [role=button]")).find((e) => e && !agentCol.contains(e));
      if (hit) bottom = Math.min(bottom, hit.getBoundingClientRect().top);
    }
    return bottom - h.top;
  }
  // Page tabs make room for the column (page-tabs.js .pagetabs-clear-left) when it shows, hides or changes size.
  let agentsAt = "";
  function agentsMoved() {
    const r = agentCol && !agentCol.hidden ? agentCol.getBoundingClientRect() : null;
    const at = r ? `${Math.round(r.left)},${Math.round(r.right)}` : "";
    if (at === agentsAt) return;
    agentsAt = at;
    window.PageTabs?.place?.();
  }
  // A hidden copy of the talk icon in a corner of home, to measure where it goes there. The caller removes it.
  function dockProbe(corner, home) {
    const probe = dock.cloneNode(true);
    probe.hidden = false;
    probe.style.visibility = "hidden";
    probe.style.transition = "none";
    probe.dataset.pos = corner;
    probe.removeAttribute("slot");
    home.append(probe);
    return probe;
  }
  // The point each position stands for in #fullscreen's box, for where a swipe goes.
  function anchor(p, r) {
    if (p === "free") {
      const z = zone.getBoundingClientRect();
      return { x: z.left + z.width / 2, y: z.top + z.height / 2 };
    }
    const x = { "upper-left": 0, "upper-right": 1, "lower-left": 0, center: 0.5, right: 0.75, "lower-right": 1 }[p];
    const y = { "upper-left": 0, "upper-right": 0, "lower-left": 1, center: 0.5, right: 0.5, "lower-right": 1 }[p];
    return { x: r.left + r.width * x, y: r.top + r.height * y };
  }
  // Where a swipe of (dx, dy) sends the circle: the position most in line with it from where it is, within about 50°.
  // A swipe to the left from the center, between the two left corners, goes to the lower left.
  function swipeTarget(dx, dy) {
    const r = fullscreenOf().getBoundingClientRect(), from = anchor(pos, r), len = Math.hypot(dx, dy);
    let best = null, most = 0.64;
    for (const p of ["lower-left", "upper-left", "lower-right", "upper-right", "right", "center"]) {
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

  // Dragging the swipe icon carries the whole circle with the pointer. Near a corner it shrinks toward that corner's talk
  // icon, reaching the icon's size and place at the icon's center (DOCK_REACH circle widths away it starts to shrink).
  // Let go within DOCK_SNAP of the way there and it docks in that corner; elsewhere it stays where it was let go (free),
  // its center kept within #fullscreen. A press that moves less than DRAG_START is left to the quadrant buttons' clicks.
  const DRAG_START = 6, DOCK_REACH = 1, DOCK_SNAP = 0.4;
  function draggable(handle) {
    handle.addEventListener("pointerdown", (e) => {
      if (!movable() || e.button > 0 || docked()) return;
      e.stopPropagation(); // Not a swipe as well (swipeable(zone))
      const x = e.clientX, y = e.clientY, id = e.pointerId;
      let drag = null;
      const move = (m) => {
        if (m.pointerId !== id) return;
        const dx = m.clientX - x, dy = m.clientY - y;
        if (!drag) {
          if (Math.hypot(dx, dy) < DRAG_START) return;
          drag = startDrag();
        }
        m.preventDefault();
        drag.to(dx, dy);
      };
      const end = (u) => {
        if (u.pointerId !== id) return;
        removeEventListener("pointermove", move, true);
        removeEventListener("pointerup", end, true);
        removeEventListener("pointercancel", end, true);
        if (!drag) return;
        dropClick();
        drag.drop(u.type === "pointerup");
      };
      addEventListener("pointermove", move, true);
      addEventListener("pointerup", end, true);
      addEventListener("pointercancel", end, true);
    });
  }
  // The click after a drag would ask the question or send the circle to a quadrant's corner, so it's dropped.
  function dropClick() {
    const drop = (c) => { c.preventDefault(); c.stopImmediatePropagation(); };
    addEventListener("click", drop, true);
    setTimeout(() => removeEventListener("click", drop, true), 400);
  }
  function startDrag() {
    const r0 = zone.getBoundingClientRect(), d0 = r0.width;
    const c0 = { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2 };
    const docks = CORNERS.map(dockSpot).filter(Boolean);
    const reach = d0 * DOCK_REACH;
    zone.classList.add("talk-circle-dragging");
    let near = null, scale = 1, shift = { x: 0, y: 0 };
    const apply = () => { zone.style.translate = `${shift.x}px ${shift.y}px`; zone.style.scale = String(scale); };
    return {
      to(dx, dy) {
        const cx = c0.x + dx, cy = c0.y + dy;
        near = null;
        let best = Infinity;
        for (const s of docks) {
          const d = Math.hypot(s.x - cx, s.y - cy);
          if (d < best) { best = d; near = s; }
        }
        const t = near ? Math.min(1, best / reach) : 1; // 0 at the icon, 1 at reach and beyond
        const small = near ? near.size / d0 : 1;
        scale = small + (1 - small) * t;
        near = near && t < DOCK_SNAP ? near : null;
        shift = { x: dx, y: dy };
        apply();
      },
      drop(done) {
        const from = zone.getBoundingClientRect();
        zone.classList.remove("talk-circle-dragging");
        zone.style.translate = zone.style.scale = "";
        if (!done) return;
        if (near) { moveTo(near.pos); return; }
        const r = fullscreenOf().getBoundingClientRect(), now = zone.getBoundingClientRect();
        if (!r.width || !r.height || !now.width) return;
        const inset = Math.min(24, r.width / 2, r.height / 2);
        const cx = Math.min(r.right - inset, Math.max(r.left + inset, from.left + from.width / 2));
        const cy = Math.min(r.bottom - inset, Math.max(r.top + inset, from.top + from.height / 2));
        const px = (name) => parseFloat(area.style.getPropertyValue(name)) || 0;
        free = {
          x: (cx - (now.left + now.width / 2) + px("--talk-free-x") + px("--talk-shift")) / r.width,
          y: (cy - (now.top + now.height / 2) + px("--talk-free-y")) / r.height,
        };
        area.style.transition = "none";
        moveTo("free");
        area.getBoundingClientRect();
        area.style.transition = "";
        glideFrom(from);
      },
    };
  }
  // Where a corner's talk icon goes (placeDock), measured with a hidden copy put there for a moment.
  function dockSpot(corner) {
    const probe = dock.cloneNode(true);
    probe.hidden = false;
    probe.style.visibility = "hidden";
    probe.style.transition = "none";
    probe.dataset.pos = corner;
    const row = corner === "lower-right" && document.querySelector(".voice-chat-ui");
    if (row) probe.slot = "talk";
    else probe.removeAttribute("slot");
    const home = row || fullscreenOf();
    if (!home) return null;
    home.append(probe);
    const r = probe.getBoundingClientRect();
    probe.remove();
    return r.width ? { pos: corner, x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width } : null;
  }
  // From where the drag let go to the circle's place, with no jump.
  function glideFrom(from) {
    if (area.hidden || calm()) return;
    const to = zone.getBoundingClientRect();
    if (!to.width) return;
    zone.style.transition = "none";
    zone.style.translate = `${from.left + from.width / 2 - (to.left + to.width / 2)}px ${from.top + from.height / 2 - (to.top + to.height / 2)}px`;
    zone.style.scale = String(from.width / to.width);
    zone.getBoundingClientRect();
    zone.style.transition = "translate 0.35s ease, scale 0.35s ease";
    zone.style.translate = zone.style.scale = "";
    setTimeout(() => { zone.style.transition = ""; }, 400);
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
    /** Moves the circle: center, right, upper-left, upper-right, lower-left or lower-right (a small icon in the corners). */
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
