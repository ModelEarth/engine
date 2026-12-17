/* Trivia: multiple-choice questions from a CSV file, asked aloud by the voice widget (engine/js/voice-chat.js), with a
   clip of each question's song playing before and after the person guesses. Any page can add sets of questions. The talk
   circle (engine/js/talk-circle.js) adds Georgia music trivia, shown in its Music tab. Styles are in engine/css/trivia.css,
   which this loads.

     Trivia.add({ id: "georgia-music", title: "Georgia Music", csv: "/feed/music/georgia-music-trivia-all.csv", group: "City" });
     Trivia.card(parent);                       // The current question, its choices and the score, kept up to date
     Trivia.question({ set, group });  Trivia.question({ back: true });  Trivia.answer(choice);  Trivia.end();

   A set's CSV has a header row. Its columns (set.columns to rename them): Question, Possible Answers (separated by |) and
   Correct Answer, and optionally Audio Clip Lookup URL (the clip), Image (a picture of the song, by address or by path
   from the CSV, with its Image Credit) and the set's group column (City: "Ask me about Macon"). The other columns,
   except those in set.omit (by default Audio Source, Rights / License, Reference and Image Credit), are facts that
   Claude tells after the guess, and the card shows set.reveal of them (all, by default).

   Clips: an iTunes Search API address (itunes.apple.com/search) plays a 30-second preview of its best match, the original
   recording (the row's Artist and Song, not live, karaoke or a cover, nearest its Year), with an Apple Music link beside it
   as Apple's terms ask. An archive.org item, search or file, or any other audio file, plays as it is. The clip plays for
   LEAD_S before Claude asks the question, softening from DUCK_S as Claude starts (the question's speech is made ready
   while the clip plays, VoiceChat.prepare), softly under Claude's voice and while the person answers, and again from its
   start once they've guessed, after one of five sounds when the guess is wrong (playWrong). The voice widget's play-pause button pauses and resumes it. The first question is chosen
   as the card shows, and the next one while each is under way, so its clip is downloaded and, in a Kokoro voice (no fee
   for its use), its speech made before it's asked (readyAhead). A spinner shows where the Play Clip button goes until it plays.

   Music (Trivia.playMusic): every clip of a set in turn, from the card's Play Music button. Trivia.music is the song
   playing, with its image (loaded ahead, so it shows as the song starts: the first as the card shows, the rest, nearest
   first, as the music starts). Trivia.step(1) and step(-1) move through them, and Trivia.toggleMusic() pauses and
   resumes. While a card shows a question or music, the Left and Right arrow keys go back and forward (arrow). For each song, Claude is consulted unspoken (VoiceChat.consult) for a mood that fits it, which sets the voice widget's colors, and,
   when the song suits one, an Earth map view (show_earth) as its background, else the map closes (hide_earth).

   Claude asks each question aloud (VoiceChat.ask) with the answer and the facts sent unspoken beside it (ask's note), so it
   can say whether the guess is right. Without the voice widget, the card's choices and buttons run the questions.
   Page actions (localsite.js registerPageTool, run from an action tag in Claude's reply): trivia_question, trivia_answer
   and trivia_end. A "trivia:change" event on the document follows each change, with detail.question when one is asked. */
(function () {
  "use strict";
  if (window.Trivia) return;
  const SCRIPT = document.currentScript?.src || "";
  const CSS = SCRIPT ? new URL("../css/trivia.css", SCRIPT).href : "";
  if (CSS && !document.querySelector(`link[href="${CSS}"]`)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = CSS;
    document.head.append(link);
  }
  const LEAD_S = 3; // Seconds of the clip before the question is asked
  const DUCK_S = 3; // Seconds of the clip before it softens for the question, as Claude starts asking it
  const LOAD_MS = 8000; // How long a clip has to start before the question is asked without it
  const VOLUME = { lead: 1, speaking: 0.2, listening: 0.4 };
  const COLUMNS = { question: "Question", choices: "Possible Answers", answer: "Correct Answer", clip: "Audio Clip Lookup URL", image: "Image", credit: "Image Credit" };
  const OMIT = ["Audio Source", "Rights / License", "Reference", "Image Credit"];
  const NOT_ORIGINAL = /\b(live|karaoke|instrumental|remix|lullaby|tribute|re-?recorded|in the style|extended|acoustic|demo|cover)\b/i;

  const sets = new Map();
  const cards = new Set();
  let quiz = null; // { set, list, at, right, done, group, q, next, over }. next: the question after q, readied ahead
  // For each set, the order of a quiz and its first question, made as the set's card shows, so the first question's
  // clip and speech are ready (readyAhead) by the time Start is pressed. A quiz of one group shuffles its own.
  const upcoming = new Map(); // set → { list, q }
  let flow = 0; // The question being asked, so an older one's steps stop
  const audio = new Audio();
  audio.preload = "auto";
  let clip = null, phase = "", held = false, problem = "";
  let loading = false; // A clip being looked up or loaded: the card shows a spinner where its Play Clip button goes, until it plays
  let playlist = null; // { set, list, at, src }: every clip of a set, played in turn (playMusic)
  const MOOD_WAIT_MS = 1200; // A song plays this long before Claude is asked for its mood, so quick steps past it ask nothing

  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  };
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "text") e.textContent = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
    }
    e.append(...kids.filter((k) => k != null && k !== false));
    return e;
  };
  const vc = () => window.VoiceChat;
  const talking = () => ["listening", "thinking", "speaking"].includes(vc()?.state);

  function parseCSV(text) {
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const [head = [], ...body] = rows.filter((r) => r.some((c) => c.trim()));
    return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || "").trim()])));
  }

  // A set: { id, title, csv, group, columns, omit, reveal, about }. about: what Claude is told the set is, else its title.
  function add(opts) {
    const set = { ...opts, columns: { ...COLUMNS, ...opts.columns }, omit: opts.omit || OMIT, rows: null };
    sets.set(set.id, set);
    registerTools();
    render();
    return api;
  }
  async function rowsOf(set) {
    const c = set.columns;
    set.rows ||= fetch(set.csv)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`The ${set.title} questions didn't load (${r.status})`))))
      .then((text) => (set.loaded = parseCSV(text).filter((r) => r[c.question] && r[c.choices] && r[c.answer])));
    try { return await set.rows; } catch (e) { set.rows = null; throw e; }
  }
  const groupsOf = (set, rows) => (set.group ? [...new Set(rows.map((r) => r[set.group]).filter(Boolean))].sort() : []);

  // A row as a question: its choices shuffled, or in order when they're all numbers, with the answer among them.
  function questionOf(set, row) {
    const c = set.columns;
    let choices = [...new Set(row[c.choices].split("|").map((s) => s.trim()).filter(Boolean))];
    if (!choices.includes(row[c.answer])) choices.push(row[c.answer]);
    const num = (s) => parseFloat(s.replace(/,/g, ""));
    choices = choices.every((s) => /^-?[\d,.]+$/.test(s)) ? choices.sort((a, b) => num(a) - num(b)) : shuffle(choices);
    const skip = new Set([c.question, c.choices, c.answer, c.clip, c.image, c.credit, ...set.omit]);
    const facts = Object.entries(row).filter(([k, v]) => v && !skip.has(k));
    const image = row[c.image] ? new URL(row[c.image], new URL(set.csv, location.href)).href : "";
    return { row, text: row[c.question], choices, answer: row[c.answer], clip: row[c.clip] || "", image, credit: row[c.credit] || "", facts, picked: null };
  }

  // The next question: of the set (else the one under way, else the first added), and of group when given. back: the
  // one before the question showing, asked again, as is a question after it that was asked before. A question asked
  // again (q.again) doesn't count toward the score, since its first guess did.
  // now: from the card's buttons, so Claude stops saying the question (or reply) under way and asks this one, rather than
  // after its reply, as when Claude itself moves on (trivia_question).
  async function question({ set: id, group, now = false, back = false } = {}) {
    const set = sets.get(id) || quiz?.set || sets.values().next().value;
    if (!set) throw new Error("There's no trivia on this page");
    const rows = await rowsOf(set);
    if (back) {
      if (!quiz || quiz.at < 1) throw new Error("There's no earlier trivia question");
      quiz.at -= 2;
      quiz.over = false;
      quiz.ended = false;
    }
    const fresh = !back && (!quiz || quiz.over || quiz.set !== set || (group != null && norm(group) !== norm(quiz.group)));
    if (fresh) {
      let list = rows;
      if (group) {
        const g = norm(group);
        list = rows.filter((r) => norm(r[set.group]) === g);
        if (!list.length) list = rows.filter((r) => norm(r[set.group]).includes(g) || g.includes(norm(r[set.group])));
        if (!list.length) throw new Error(`There are no ${set.title} questions about ${group}. They're about ${groupsOf(set, rows).join(", ")}.`);
      }
      const up = !group && upcoming.get(set);
      upcoming.delete(set);
      quiz = { set, list: up ? up.list : shuffle(list.slice()), at: -1, reached: -1, right: 0, done: 0, group: group ? list[0][set.group] : "",
        q: null, next: up ? up.q : null, over: false };
    }
    if (quiz.at + 1 >= quiz.list.length) {
      quiz.over = true;
      stopClip();
      if (now) vc()?.stop?.();
      changed();
      return `That was the last ${set.title} question: ${quiz.right} of ${quiz.done} right. Asking again starts over.`;
    }
    const row = quiz.list[++quiz.at];
    quiz.q = quiz.next?.row === row ? quiz.next : questionOf(set, row); // As readied ahead, with its choices in the same order
    quiz.q.again = quiz.at <= quiz.reached;
    quiz.reached = Math.max(quiz.reached, quiz.at);
    playlist = null;
    const q = quiz.q, my = ++flow;
    changed({ question: q });
    stopClip();
    if (now) vc()?.stop?.();
    readyAhead(q); // Already, if it was readied as the next one; else its clip and speech get ready during Claude's reply
    ask(q, my).catch((e) => console.warn("[trivia]", e));
    quiz.next = quiz.list[quiz.at + 1] ? questionOf(set, quiz.list[quiz.at + 1]) : null;
    readyAhead(quiz.next);
    return `Question ${quiz.at + 1} of ${quiz.list.length}${quiz.group ? ` about ${quiz.group}` : ""} is shown and will be asked aloud after your reply.`;
  }

  // Once Claude's reply has been spoken, the clip plays for LEAD_S, then Claude asks the question.
  async function ask(q, my) {
    await replyDone();
    if (my !== flow) return;
    phase = "lead";
    const said = spokenOf(q);
    vc()?.prepare?.(said); // Its speech is made while the clip loads and plays (in any voice, since it's asked now), so Claude asks it as the clip softens
    if (q.clip) { loading = true; render(); }
    const src = await Promise.race([clipOf(q), new Promise((r) => setTimeout(() => r(null), LOAD_MS))]);
    if (my !== flow) return;
    if (!src && loading) { loading = false; render(); } // No clip found, or not in time
    if (src) await Promise.race([preload(src), new Promise((r) => setTimeout(r, LOAD_MS))]); // Its download, if under way
    if (my !== flow) return;
    if (src) {
      const soften = () => { if (phase === "lead" && audio.currentTime >= DUCK_S) { phase = "cue"; duck(); } };
      audio.addEventListener("timeupdate", soften);
      await play(src, my, LEAD_S);
      audio.removeEventListener("timeupdate", soften);
    }
    if (my !== flow) return;
    phase = "cue";
    duck();
    const v = vc();
    if (typeof v?.ask !== "function") { phase = "before"; duck(); return; }
    v.ask(said, null, note(q));
  }
  // What Claude says to ask a question: it, then its choices.
  function spokenOf(q) {
    const choices = q.choices.length > 1 ? `${q.choices.slice(0, -1).join(", ")}, or ${q.choices.at(-1)}?` : "";
    return `${q.text} ${choices}`.trim();
  }
  // A question to be asked soon, readied now: its clip found and its audio downloaded (preload), and, in a voice with no
  // fee for its use (Kokoro, VoiceChat.prepare's freeOnly), its speech made, since it may not be asked.
  function readyAhead(q) {
    if (!q) return;
    clipOf(q).then((src) => src && preload(src));
    preloadImage(q.image);
    vc()?.prepare?.(spokenOf(q), { freeOnly: true });
  }
  const replyDone = () => new Promise((resolve) => {
    const busy = () => ["thinking", "speaking"].includes(vc()?.state);
    if (!busy()) return resolve();
    const on = () => { if (!busy()) { document.removeEventListener("voice-chat:state", on, true); resolve(); } };
    document.addEventListener("voice-chat:state", on, true);
  });
  // What Claude is told beside the question, unspoken: the answer, the facts and how to reply.
  function note(q) {
    const set = quiz.set;
    const facts = q.facts.map(([k, v]) => `${k}: ${v}`).join("; ");
    return `(From the page, not spoken: a trivia question from ${set.about || set.title}, number ${quiz.at + 1} of ${quiz.list.length}${quiz.group ? `, about ${quiz.group}` : ""}. `
      + `The page shows it with its choices${q.clip ? " and plays a clip of it" : ""}. The answer is "${q.answer}". About it: ${facts}. `
      + `${q.again ? "It's asked again, so this guess doesn't change the score. " : ""}Score before this question: ${quiz.right} of ${quiz.done}. When I answer, say warmly in a sentence or two whether I'm right, `
      + `with the answer and one fact about it, and write the trivia_answer action with the choice I picked, exactly as listed. `
      + `Don't give the answer before I guess. If I ask to hear the question or the choices again, repeat them. Then ask whether I'd like `
      + `another; for yes, write the trivia_question action, and when I'm done, the trivia_end action and my score.)`;
  }

  // The guess: the choice it matches, else what was said. A question's first guess counts.
  function answer(choice) {
    const q = quiz?.q;
    if (!q || quiz.over) throw new Error("No trivia question is waiting for an answer");
    const said = norm(choice);
    const match = q.choices.find((c) => norm(c) === said)
      || (said && q.choices.filter((c) => norm(c).includes(said) || said.includes(norm(c))).length === 1
        && q.choices.find((c) => norm(c).includes(said) || said.includes(norm(c))));
    const first = !q.picked;
    if (first) {
      q.picked = match || String(choice || "").trim() || "—";
      if (!q.again) {
        quiz.done++;
        if (q.picked === q.answer) quiz.right++;
      }
    }
    const my = ++flow;
    phase = "after";
    changed();
    const wrong = first && q.picked !== q.answer;
    if (wrong) audio.pause();
    (wrong ? playWrong() : Promise.resolve()).then(() => clipOf(q))
      .then((src) => src && quiz?.q === q && my === flow && play(src, my, 0, true));
    return `${q.picked === q.answer ? "Right" : "Not quite"}: the answer is ${q.answer}. ${quiz.right} of ${quiz.done} right.`;
  }

  function end() {
    flow++;
    stopClip();
    playlist = null;
    if (!quiz) return "There's no trivia under way.";
    quiz.over = true;
    quiz.ended = true;
    changed();
    return `Trivia ended: ${quiz.right} of ${quiz.done} right.`;
  }

  // ---- The arrow keys: while a card shows on screen with a question under way, or with music playing, Left and Right go
  // back and forward, to the previous question and the next (the card's back arrow and Next question), or the previous
  // song and the next. arrow(by) is that step, also for a scene in a frame that has the keys (project/goals/world/
  // scene-nav.js), and gives true when it was taken; showing() says whether it would be.
  function showing() {
    if (!playlist && !(quiz?.q && !quiz.ended)) return false;
    for (const c of cards) if (c.isConnected && c.getClientRects().length) return true;
    return false;
  }
  function arrow(by) {
    if (!showing()) return false;
    if (playlist) step(by);
    else if (by < 0 ? quiz.at > 0 : !quiz.over) run(question({ set: quiz.set.id, now: true, back: by < 0 }));
    return true;
  }
  document.addEventListener("keydown", (e) => {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target?.closest?.('input, textarea, select, [contenteditable], [role="slider"], [role="tablist"]')) return;
    if (e.repeat ? showing() : arrow(e.key === "ArrowRight" ? 1 : -1)) { e.preventDefault(); e.stopPropagation(); } // held, it steps once
  }, true);

  // ---- Clips
  const clips = new Map(); // Lookup address: a promise of { src, kind, link, label }, or null
  const found = new Map(); // Lookup address: its clip, once found
  // A clip's audio downloaded ahead into memory (an object URL), so it plays at once rather than after seconds of
  // loading: the first question's as its card shows, and the next question's while this one is under way. Apple's
  // previews and archive.org allow it; a host that doesn't (CORS) streams as before. The last AUDIO_MAX are kept.
  const audioData = new Map(); // clip address (src.src) → { ready: Promise of the object URL, or null; url }
  const AUDIO_MAX = 3;
  function preload(src) {
    if (!src?.src) return Promise.resolve(null);
    let d = audioData.get(src.src);
    if (!d) {
      d = { url: "" };
      d.ready = fetch(src.src).then((r) => (r.ok ? r.blob() : null))
        .then((b) => (b && audioData.get(src.src) === d ? (d.url = URL.createObjectURL(b)) : null)).catch(() => null);
      audioData.set(src.src, d);
      for (const [k, old] of audioData) {
        if (audioData.size <= AUDIO_MAX) break;
        if (old === d || (old.url && audio.src === old.url)) continue; // This one, or the one playing
        if (old.url) URL.revokeObjectURL(old.url);
        audioData.delete(k);
      }
    }
    return d.ready;
  }
  function clipOf(q) {
    if (!q?.clip) return Promise.resolve(null);
    if (!clips.has(q.clip)) {
      clips.set(q.clip, lookup(q).then((src) => { if (src) found.set(q.clip, src); return src; })
        .catch((e) => { console.warn("[trivia] clip", q.clip, e); clips.delete(q.clip); return null; }));
    }
    return clips.get(q.clip);
  }
  const fact = (q, start) => (q.facts.find(([k]) => k.toLowerCase().startsWith(start)) || [])[1] || "";
  async function lookup(q) {
    const u = new URL(q.clip, location.href);
    if (/(^|\.)itunes\.apple\.com$/.test(u.hostname) && u.pathname === "/search") return itunes(u, q);
    if (/(^|\.)archive\.org$/.test(u.hostname)) return archive(u);
    const label = /wikimedia\.org$/.test(u.hostname) ? "Wikimedia Commons" : u.hostname.replace(/^www\./, "");
    return { src: u.href, kind: "file", link: u.href, label };
  }
  // The best of the search's songs: the row's artist and song, not live, karaoke or a cover, nearest its year.
  async function itunes(u, q) {
    u.searchParams.set("limit", "25");
    const r = await fetch(u.href);
    if (!r.ok) throw new Error(`iTunes search ${r.status}`);
    const results = ((await r.json()).results || []).filter((x) => x.previewUrl);
    const artist = fact(q, "artist").replace(/\s*\(.*?\)\s*/g, " ").trim();
    const artists = [artist, artist.split(/\s+(?:feat\.?|featuring|with)\s+/i)[0]].map(norm).filter(Boolean);
    const song = norm(fact(q, "song")), year = parseInt(fact(q, "year"), 10);
    const score = (x) => {
      const a = norm(x.artistName), t = norm(x.trackName);
      let s = 0;
      if (artists.some((w) => a.includes(w) || w.includes(a))) s += 4;
      if (song && (t.startsWith(song) || song.startsWith(norm(x.trackName.replace(/\s*[([].*$/, ""))))) s += 3;
      if (NOT_ORIGINAL.test(`${x.trackName} ${x.collectionName || ""}`)) s -= 3;
      if (year && x.releaseDate) s -= Math.min(2, Math.abs(parseInt(x.releaseDate, 10) - year) / 20);
      return s;
    };
    const best = results.map((x, i) => ({ x, s: score(x) - i / 1000 })).sort((a, b) => b.s - a.s)[0]?.x;
    return best ? { src: best.previewUrl, kind: "apple", link: best.trackViewUrl || "https://music.apple.com/", label: "Apple Music" } : null;
  }
  // An archive.org file as it is; an item's first MP3; a search's first audio item's.
  async function archive(u) {
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts[0] === "download" && parts.length > 2) return { src: u.href, kind: "archive", link: `https://archive.org/details/${parts[1]}`, label: "archive.org" };
    let id = (parts[0] === "details" || parts[0] === "download") && parts[1] ? decodeURIComponent(parts[1]) : "";
    if (!id) {
      const query = u.searchParams.get("query") || u.searchParams.get("q");
      if (!query) return null;
      const s = new URL("https://archive.org/advancedsearch.php");
      s.searchParams.set("q", `(${query}) AND mediatype:audio`);
      s.searchParams.append("fl[]", "identifier");
      s.searchParams.set("rows", "1");
      s.searchParams.set("output", "json");
      const r = await fetch(s.href);
      id = r.ok ? (await r.json()).response?.docs?.[0]?.identifier : "";
      if (!id) return null;
    }
    const r = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`);
    if (!r.ok) throw new Error(`archive.org ${r.status}`);
    const files = (await r.json()).files || [];
    const rank = ["VBR MP3", "MP3", "128Kbps MP3", "64Kbps MP3"];
    const file = files.filter((f) => rank.includes(f.format)).sort((a, b) => rank.indexOf(a.format) - rank.indexOf(b.format))[0];
    return file ? { src: `https://archive.org/download/${encodeURIComponent(id)}/${file.name.split("/").map(encodeURIComponent).join("/")}`, kind: "archive", link: `https://archive.org/details/${encodeURIComponent(id)}`, label: "archive.org" } : null;
  }

  // Plays the clip from its start (or where it is, for the same clip), resolving after `until` seconds, or when it ends,
  // fails or is stopped. restart: from the start even when it's the same clip.
  function play(src, my, until = 0, restart = false) {
    return new Promise((resolve) => {
      if (clip !== src || restart) {
        clip = src;
        const url = audioData.get(src.src)?.url || src.src; // Downloaded ahead (preload), else streamed
        if (audio.src !== url) audio.src = url;
        audio.currentTime = 0;
      }
      held = false;
      duck();
      const done = () => { audio.removeEventListener("timeupdate", tick); audio.removeEventListener("ended", done); audio.removeEventListener("error", done); clearInterval(check); resolve(); };
      const tick = () => { if (!until || audio.currentTime >= until) done(); };
      const check = setInterval(() => { if (my !== flow) done(); }, 250);
      audio.addEventListener("ended", done);
      audio.addEventListener("error", done);
      if (until) audio.addEventListener("timeupdate", tick);
      if (audio.paused) loading = true; // Until it's playing ("playing" below)
      const p = audio.play();
      changed();
      p?.then(() => { if (!until) done(); }, (e) => {
        loading = false;
        changed();
        done();
      });
    });
  }
  function stopClip() {
    audio.pause();
    loading = false;
    held = false;
    phase = "";
  }
  // Softer under Claude's voice and while the person answers; paused once they've answered, until their guess is in.
  function duck() {
    const st = vc()?.state;
    if (phase === "lead") audio.volume = VOLUME.lead;
    else if (phase === "cue") audio.volume = VOLUME.speaking;
    else if (st === "speaking" || st === "thinking") audio.volume = VOLUME.speaking;
    else audio.volume = talking() ? VOLUME.listening : VOLUME.lead;
  }
  document.addEventListener("voice-chat:state", (e) => {
    if (phase === "cue" && e.detail?.state === "speaking") phase = "before";
    duck();
    if (e.detail?.state === "thinking" && (phase === "before" || phase === "cue") && !audio.paused) audio.pause();
  }, true);
  // The widget's play-pause button: holding Claude's voice holds the clip, and resuming resumes it.
  document.addEventListener("voice-chat:pause", (e) => {
    if (e.detail?.audio) { if (!audio.paused) { audio.pause(); held = true; changed(); } }
    else if (held) { held = false; audio.play().catch(() => {}); changed(); }
  }, true);
  document.addEventListener("voice-chat:end", () => { if (phase === "song") return; flow++; stopClip(); changed(); }, true);
  for (const t of ["play", "pause"]) audio.addEventListener(t, () => (playlist ? changed() : render()));
  audio.addEventListener("playing", () => { if (loading) { loading = false; render(); } });
  audio.addEventListener("error", () => { if (loading) { loading = false; render(); } });
  audio.addEventListener("ended", () => (phase === "song" && playlist ? step(1) : render()));
  audio.addEventListener("error", () => { if (phase === "song" && playlist && audio.src) step(1); });

  // ---- Music: every clip of a set in turn, each once (rows sharing a clip play it once), from the first.
  const images = new Map(); // Image address → its Image, loaded ahead and kept, so it shows at once
  function preloadImage(url) {
    if (!url || images.has(url)) return;
    const img = new Image();
    img.src = url;
    images.set(url, img);
  }
  function songsOf(set, rows) {
    const seen = new Set();
    return rows.map((r) => questionOf(set, r)).filter((q) => q.clip && !seen.has(q.clip) && seen.add(q.clip));
  }
  async function playMusic({ set: id, at = 0 } = {}) {
    const set = sets.get(id) || quiz?.set || sets.values().next().value;
    if (!set) throw new Error("There's no music on this page");
    const list = songsOf(set, await rowsOf(set));
    if (!list.length) throw new Error(`The ${set.title} questions have no clips`);
    const n = list.length;
    for (let d = 0; d <= n / 2; d++) { preloadImage(list[(at + d) % n].image); preloadImage(list[(((at - d) % n) + n) % n].image); }
    playlist = { set, list, at: 0, src: null, skipped: 0 };
    changed({ music: "start" });
    song(at);
    return `Playing ${list.length} ${set.title} clips.`;
  }
  // The song at i (around the list either way), skipping those without a clip that plays.
  function song(i) {
    const p = playlist;
    if (!p) return;
    p.at = (i + p.list.length) % p.list.length;
    p.src = null;
    const q = p.list[p.at], my = ++flow;
    stopClip();
    phase = "song";
    changed({ music: "song" });
    clipOf(q).then((src) => {
      if (my !== flow || playlist !== p) return;
      if (!src) { if (++p.skipped < p.list.length) song(p.at + 1); return; }
      p.skipped = 0;
      p.src = src;
      play(src, my, 0, true);
      phase = "song";
      setTimeout(() => { if (my === flow && playlist === p) moodFor(q, my); }, MOOD_WAIT_MS);
    });
    const next = p.list[(p.at + 1) % p.list.length];
    clipOf(next); // Looked up ahead
    preloadImage(next.image);
  }
  function step(by) {
    if (playlist) song(playlist.at + by);
  }
  function stopMusic() {
    if (!playlist) return;
    flow++;
    stopClip();
    playlist = null;
    changed({ music: "stop" });
  }
  function toggleMusic() {
    if (!playlist) return;
    if (!audio.paused) { audio.pause(); held = false; }
    else if (playlist.src) play(playlist.src, flow);
  }
  // What's playing: { title, artist, year, genre, image, credit, at, count, src, paused }, or null.
  function music() {
    const p = playlist;
    if (!p) return null;
    const q = p.list[p.at];
    return { title: fact(q, "song") || q.answer, artist: fact(q, "artist"), year: fact(q, "year"), genre: fact(q, "genre"),
      image: q.image, credit: q.credit, at: p.at, count: p.list.length, src: p.src, paused: audio.paused, set: p.set.id };
  }
  // The song's mood from Claude, unspoken: the voice widget's colors, and the Earth map as its background when it suits
  // the song (show_earth), else closed (hide_earth) so the colors show. Kept for each song, so going back asks nothing.
  const moods = new Map();
  async function moodFor(q, my) {
    const v = vc();
    if (typeof v?.consult !== "function") return;
    const tools = ["show_earth", "hide_earth"];
    const facts = q.facts.map(([k, val]) => `${k}: ${val}`).join("; ");
    if (!moods.has(q.clip)) {
      moods.set(q.clip, v.consult(`(From the page, not spoken: it's playing a clip of a song. ${facts}.) Set the scene for this song from its mood and theme: `
        + `choose the mood header's mood, energy, palette and pattern to fit it. When the song is about weather, the sky, water, a river, `
        + `the sea, a season or a place, also show the Earth map as its background with the show_earth action, choosing an animation, `
        + `overlay and center that fit it. Otherwise write the hide_earth action, so the mood's colors show. Then say only the song's title.`, tools)
        .then((r) => (r?.mood ? r : (moods.delete(q.clip), null))));
    }
    const r = await moods.get(q.clip);
    if (!r || my !== flow) return;
    v.setMood(r.mood);
    const pageTools = Array.isArray(window.pageTools) ? window.pageTools : [];
    for (const call of r.actions) {
      const tool = pageTools.find((t) => t.name === call.name && tools.includes(t.name));
      try { await tool?.execute(call.input || {}); } catch (e) { console.warn("[trivia] mood action", call.name, e); }
    }
  }

  // ---- Wrong answers: one of WRONG_SOUNDS at random (not the last one again), from Wikimedia Commons, loaded ahead as a
  // card shows, before the clip plays again. Buzzer.ogg (public domain), Buzzer.wav (CC0), Sad Trombone by Joe Lamb
  // (CC BY 3.0), Error message.wav (CC BY-SA 4.0) and Error Sound 8 by Gravity Sound (CC BY 4.0).
  const COMMONS_MP3 = "https://upload.wikimedia.org/wikipedia/commons/transcoded/";
  const WRONG_SOUNDS = [
    "3/34/Buzzer.ogg/Buzzer.ogg.mp3",
    "5/55/Buzzer.wav/Buzzer.wav.mp3",
    "3/35/Sad_Trombone-Joe_Lamb-665429450.ogg/Sad_Trombone-Joe_Lamb-665429450.ogg.mp3",
    "7/7e/Error_message.wav/Error_message.wav.mp3",
    "c/c5/Error_Sound_8_%28Gravity_Sound%29.wav/Error_Sound_8_%28Gravity_Sound%29.wav.mp3",
  ].map((path) => COMMONS_MP3 + path);
  const WRONG_MAX_MS = 5000;
  let wrongSounds = null, lastWrong = -1;
  function preloadWrong() {
    wrongSounds ||= WRONG_SOUNDS.map((src) => {
      const a = new Audio();
      a.preload = "auto";
      a.volume = 0.7;
      a.src = src;
      return a;
    });
  }
  // Resolves once it has played, or couldn't, within WRONG_MAX_MS.
  function playWrong() {
    preloadWrong();
    let i;
    do i = Math.floor(Math.random() * wrongSounds.length); while (i === lastWrong && wrongSounds.length > 1);
    lastWrong = i;
    const a = wrongSounds[i];
    return new Promise((resolve) => {
      const done = () => { clearTimeout(timer); a.removeEventListener("ended", done); resolve(); };
      const timer = setTimeout(done, WRONG_MAX_MS);
      a.addEventListener("ended", done);
      a.currentTime = 0;
      a.play().catch(done);
    });
  }

  // ---- The card
  function changed(detail = {}) {
    render();
    document.dispatchEvent(new CustomEvent("trivia:change", { detail: { ...detail, quiz } }));
  }
  // The card for a set (or the first set), kept up to date in parent.
  function card(parent, id) {
    preloadWrong();
    const c = el("div", { class: "trivia-card", "data-set": id || "" });
    cards.add(c);
    parent.append(c);
    render();
    return c;
  }
  function render() {
    for (const c of cards) {
      if (!c.isConnected) { cards.delete(c); continue; }
      c.replaceChildren(...cardParts(sets.get(c.dataset.set) || sets.values().next().value).filter(Boolean));
    }
  }
  function cardParts(set) {
    if (!set) return [];
    const problemLine = problem && el("p", { class: "trivia-problem", text: problem });
    if (!quiz || quiz.set !== set || !quiz.q) {
      const rows = set.loaded;
      if (!rows) rowsOf(set).then(render, (e) => { problem = e.message; render(); });
      else if (!upcoming.has(set) && rows.length) {
        const list = shuffle(rows.slice());
        upcoming.set(set, { list, q: questionOf(set, list[0]) });
        readyAhead(upcoming.get(set).q);
        preloadImage(songsOf(set, rows)[0]?.image);
      }
      const groups = rows ? groupsOf(set, rows) : [];
      return [
        el("div", { class: "trivia-head" }, el("strong", { text: `${set.title} Trivia` })),
        el("p", { class: "trivia-q", text: rows ? `${rows.length} questions${groups.length ? ` about ${groups.length} ${set.groupPlural || "places"}` : ""}. Say "Ask me ${set.about || set.title} trivia", or:` : problem ? "" : "Loading the questions…" }),
        problemLine,
        rows && el("div", { class: "trivia-actions" },
          el("button", { type: "button", class: "trivia-btn trivia-primary", onclick: () => run(question({ set: set.id, now: true })) }, "Start"),
          playlist?.set === set
            ? el("button", { type: "button", class: "trivia-btn", onclick: () => stopMusic() }, "Stop Music")
            : el("button", { type: "button", class: "trivia-btn", onclick: () => run(playMusic({ set: set.id })) }, "Play Music")),
      ];
    }
    const q = quiz.q, shown = q.picked || quiz.over;
    const choices = el("ol", { class: "trivia-choices" }, ...q.choices.map((ch, i) => el("li", {},
      el("button", { type: "button", class: "trivia-choice", disabled: !!shown,
        "data-mark": shown ? (ch === q.answer ? "right" : ch === q.picked ? "wrong" : "") : "",
        onclick: () => pick(ch) }, el("span", { class: "trivia-letter", "aria-hidden": "true", text: String.fromCharCode(65 + i) }),
        el("span", { class: "trivia-choice-text", text: ch })))));
    const reveal = set.reveal ? q.facts.filter(([k]) => set.reveal.includes(k)) : q.facts;
    const playing = !audio.paused && clip === found.get(q.clip);
    const src = found.get(q.clip);
    return [
      el("div", { class: "trivia-head" },
        el("strong", { text: `${set.title}${quiz.group ? ` · ${quiz.group}` : ""}` }),
        el("span", { text: `Question ${quiz.at + 1} of ${quiz.list.length} · ${quiz.right} of ${quiz.done} right` })),
      el("p", { class: "trivia-q", text: q.text }),
      choices,
      q.picked && el("p", { class: "trivia-result", "data-mark": q.picked === q.answer ? "right" : "wrong",
        text: q.picked === q.answer ? "Right!" : `The answer is ${q.answer}.` }),
      q.picked && reveal.length && el("dl", { class: "trivia-facts" }, ...reveal.flatMap(([k, v]) => [el("dt", { text: k }), el("dd", { text: v })])),
      // One row: the clip's button (or its spinner), the card's buttons and, at the far right, Apple's badge for its
      // preview. Below them, while the clip is held with Claude's voice, "Paused with Claude" and a Resume link
      // (VoiceChat.resume, which resumes both), and a public domain recording's source.
      el("div", { class: "trivia-actions" },
        loading && q.clip && el("span", { class: "trivia-spinner", role: "status", title: "Loading the clip", "aria-label": "Loading the clip" }),
        src && el("button", { type: "button", class: "trivia-btn", onclick: () => toggleClip(),
          title: playing ? "Pause the clip" : "Play the clip" }, playing ? "❚❚ Pause Clip" : "▶ Play Clip"),
        quiz.over ? el("span", { class: "trivia-muted", text: `Done: ${quiz.right} of ${quiz.done} right.` }) : null,
        quiz.at > 0 && el("button", { type: "button", class: "trivia-btn trivia-back", title: "Previous question", "aria-label": "Previous question",
          onclick: () => run(question({ set: set.id, now: true, back: true })) }, backArrow()),
        el("button", { type: "button", class: "trivia-btn trivia-primary", onclick: () => run(question({ set: set.id, now: true })) }, quiz.over ? "Start over" : "Next question"),
        !quiz.over && el("button", { type: "button", class: "trivia-btn", onclick: () => end() }, "Stop"),
        src?.kind === "apple" && el("a", { class: "trivia-badge trivia-end", href: src.link, target: "_blank", rel: "noopener", title: "Preview courtesy of Apple Music" },
          el("small", { text: "Listen on" }), "Apple Music")),
      (held || (src?.kind !== "apple" && src?.link)) && el("div", { class: "trivia-clip" },
        held && el("span", { class: "trivia-muted" }, "Paused with Claude ",
          el("button", { type: "button", class: "trivia-link", onclick: () => vc()?.resume?.() }, "Resume")),
        src?.kind !== "apple" && src?.link && el("a", { class: "trivia-source", href: src.link, target: "_blank", rel: "noopener", text: `Public domain recording · ${src.label}` })),
      problemLine,
    ];
  }
  function backArrow() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<path d="M19 12H6M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    return svg;
  }
  // A card button's step, with what went wrong shown on the card.
  function run(p) {
    problem = "";
    p.catch((e) => { console.warn("[trivia]", e); problem = e.message; render(); });
  }
  // A tapped choice: said to Claude during a conversation, so it replies as to a spoken guess; else answered here.
  function pick(choice) {
    if (talking() && typeof vc()?.say === "function") vc().say(choice);
    else answer(choice);
  }
  function toggleClip() {
    if (!audio.paused) { audio.pause(); held = false; return render(); }
    clipOf(quiz?.q).then((src) => src && play(src, flow, 0, clip !== src));
  }

  // ---- Page actions, as MCP tools that Claude runs from an action tag in its reply. Registering again replaces them.
  function registerTools() {
    if (!sets.size) return;
    const register = typeof window.registerPageTool === "function" ? window.registerPageTool
      : (t) => { window.pageTools = (Array.isArray(window.pageTools) ? window.pageTools : []).filter((x) => x.name !== t.name).concat(t); };
    const list = [...sets.values()];
    const named = list.map((s) => `${s.id} (${s.title}${s.group ? `, by ${s.group.toLowerCase()}` : ""})`).join(", ");
    register({
      name: "trivia_question",
      description: `Shows the next multiple-choice trivia question (or with back, the one before) and has it asked aloud after your reply, with a clip playing. Use for "Ask me music trivia", "Quiz me about Macon", "Next question", "Another one" or, with back, "Go back" and "Previous question". Just say briefly that a question is coming; don't ask it yourself, since you'll be sent its answer with it. Sets: ${named}.`,
      inputSchema: { type: "object", properties: {
        set: { type: "string", enum: list.map((s) => s.id), description: "The set. Leave it out for the one under way, else the first." },
        group: { type: "string", description: "Only questions about this, such as a city, for \"Ask me about Athens\". Leave it out for all." },
        back: { type: "boolean", description: "True for the question before the one showing, asked again." },
      }, additionalProperties: false },
      execute: (input = {}) => question(input),
    });
    register({
      name: "trivia_answer",
      description: "Records the person's guess at the trivia question just asked, shows whether it's right and plays its clip again. Write it in your reply to their guess.",
      inputSchema: { type: "object", properties: { answer: { type: "string", description: "The choice they picked, exactly as listed, or what they said when it matched none." } }, required: ["answer"], additionalProperties: false },
      execute: ({ answer: a } = {}) => answer(a),
    });
    register({
      name: "trivia_end",
      description: "Ends the trivia and stops its clip, as for \"Stop the quiz\" or \"No more questions\".",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => end(),
    });
  }

  const api = { add, card, question, answer, end, registerTools, get quiz() { return quiz; }, sets,
    playMusic, stopMusic, toggleMusic, step, get music() { return music(); }, arrow, showing,
    /** A row's clip, looked up: { src, kind, link, label }, or null. */
    clip: (row, id) => clipOf(questionOf(sets.get(id) || sets.values().next().value, row)) };
  window.Trivia = api;
})();
