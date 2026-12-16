"""Cutaway: the whole story told inside one storybook building, its rooms seen in cross-section (motion.story.mode
"cutaway").

Learned from the reshots-maker-pro animator's hand-built Shorts (battery drain, APK scam, phone hang); its grammar is
abstract and nothing of those videos is copied:

- ONE persistent set for the whole video: a building cut open, 2-4 labelled rooms, each the place where one player of
  the story lives (a company, a lab, the user's home, a regulator). The set never cuts; only what changes moves.
- A METAPHOR GAUGE on the roof (the battery as a water tank): the story's key quantity, whose level moves on the beat
  that changes it, and is already moving in the first frame (the first 2-3 s decide the swipe).
- RECURRING CHARACTERS that walk between rooms and react (point, cheer, shrug, worry), so cause and effect are
  acted, not listed.
- Per beat only: a headline at the top, one route between rooms (dotted, with what travels along it), at most one
  card, a mark on a room, and the props the beat names, each revealed on the spoken word.
- Keyword captions in a chip at the bottom, the key word in red.

The writer (Claude Opus first) designs the set and directs every beat as a change of state of it
(`direct_cutaway`); this module validates the reply strictly (closed vocabularies, known ids, every figure from the
story) and the template (templates/reel/cutaway.html + cutaway.js) draws and animates it. A reply that can't be used
falls back to the regular story-first pictures.
"""
from __future__ import annotations

import json
import logging
import re

from .storyboard import _icon, _words

logger = logging.getLogger(__name__)

KINDS = ("home", "office", "lab", "server", "bank", "shop", "factory", "hospital", "government", "school", "studio",
         "street")
TONES = ("sun", "cream", "sky", "rose", "slate", "mint", "night")
SHIRTS = ("red", "blue", "green", "amber", "violet", "grey")
HAIR = ("short", "long", "bun", "bald", "cap", "curly")
MOODS = ("neutral", "happy", "worried", "shocked", "angry", "thinking")
ACTS = ("idle", "talk", "point", "cheer", "shrug", "worry", "nod")
PROP_STATES = ("on", "off", "broken", "highlight", "gone")
ROUTES = ("flow", "money", "signal", "data", "people")
MARKS = ("check", "cross", "alert", "question", "lock", "up", "down")
CARD_TONES = ("info", "good", "bad")
MAX_ROOMS, MAX_ACTORS, MAX_PROPS = 4, 3, 6


def _system(brand: str) -> str:
    return (
        "You are the set designer and animation director of a news explainer Reel told as a STORYBOOK CUTAWAY: one "
        "building seen in cross-section, its rooms side by side and on two floors, little characters living in "
        "them. The story is written (below). Design ONE set that holds the whole story, then direct every beat as a "
        "change of that set. The set never cuts.\n\n"
        "THE SET\n"
        "- rooms (2-4): each is where one player of the story is -- a company, a lab, the user's home, a regulator, "
        "a market. Label it with the player's real name from the story (max 3 words). kind: " + ", ".join(KINDS)
        + " (draws its furniture). tone: " + ", ".join(TONES) + ". Order: top-left, top-right, then the bottom "
        "floor (with 2 rooms there is one per floor; with 3, the third room fills the bottom floor).\n"
        "- meter (optional but strongly preferred): ONE gauge on the roof for the story's key quantity -- the "
        "price, the share price, the users, the risk, the battery -- like a water tank whose level rises and "
        "falls. label max 2 words; start: its level 0-100 before the story.\n"
        "- actors (1-3): recurring characters (the user, a developer, a regulator, a founder). label max 2 words "
        "(a role or a real person named in the story), the room they start in, shirt (" + ", ".join(SHIRTS) + "), "
        "hair (" + ", ".join(HAIR) + ").\n"
        "- props (0-6): objects in rooms the story names (a chip, a phone, a contract, a server), drawn as an icon "
        "tile: id, room, icon (a Lucide icon name), label max 2 words. They appear on the beat that first uses them.\n"
        "- tag: 2-3 words for the corner, the topic (\"AI PRICING\", \"CHIP WAR\").\n\n"
        "EACH BEAT (one entry per beat, by index)\n"
        "- headline: max 7 words, the beat's point in plain words (its takeaway); a question is fine for the hook.\n"
        "- focus: the room the beat is about (the camera leans in, the others dim), or null.\n"
        "- meter: {\"level\": 0-100, \"text\": the figure shown, exactly as the story writes it (\"$5\", \"20%\"), or "
        "\"\"} when the quantity changes on this beat.\n"
        "- moves: [{\"who\": actor id, \"to\": room id}] -- someone goes somewhere because the story says so.\n"
        "- acts: [{\"who\": actor id, \"act\": " + "|".join(ACTS) + ", \"mood\": " + "|".join(MOODS)
        + ", \"line\": the spoken line it happens on (0-based)}].\n"
        "- props: {prop id: " + "|".join(PROP_STATES) + "} -- reveal, switch off, break, light up or remove props.\n"
        "- route: {\"from\": room or prop id, \"to\": room or prop id, \"label\": what travels, max 2 words (\"$1B\", "
        "\"data\", \"users\"), \"kind\": " + "|".join(ROUTES) + ", \"line\": 0} -- one flow between players, or null.\n"
        "- card: {\"title\": max 4 words, \"lines\": 1-3 lines of max 7 words, \"tone\": " + "|".join(CARD_TONES)
        + ", \"line\": 0} -- a note in the panel under the building, only when the beat has a detail worth reading "
        "(a rule, a list, a before/after), or null.\n"
        "- mark: {\"on\": room or prop id, \"kind\": " + "|".join(MARKS) + ", \"line\": 0} or null.\n\n"
        "CRAFT (from studied explainer Shorts)\n"
        "1. The first beat must already MOVE in its first second: the meter dropping or rising, someone reacting. "
        "Never a calm establishing shot.\n"
        "2. One idea per beat: a headline plus at most one route, one card and one mark. The set does the rest.\n"
        "3. Cause and effect are acted: the actor walks to the room that acts, the route carries what changes "
        "hands, the meter moves on the beat that moves it.\n"
        "4. Keep the same rooms and actors throughout; reuse them rather than adding new ones.\n"
        "5. Reveal things on the line that names them (\"line\").\n\n"
        "TRUTH: every name, label and figure comes from the story; figures exactly as written. The ask beats are a "
        "viewer's question (headline = the question); the last beat is the call to follow " + brand + " (headline "
        "\"Follow for more\", the actors cheer).\n\n"
        'Reply as JSON: {"tag": "...", "set": {"rooms": [{"id", "label", "kind", "tone"}], "meter": {"label", '
        '"start"} | null, "actors": [{"id", "label", "room", "shirt", "hair"}], "props": [{"id", "room", "icon", '
        '"label"}]}, "beats": [{"i": 0, "headline": "...", "focus": "room id" | null, "meter": {...} | null, '
        '"moves": [], "acts": [], "props": {}, "route": null, "card": null, "mark": null}, ...]}'
    )


def _user(beats: list[dict], title: str) -> str:
    rows = []
    for i, b in enumerate(beats):
        row = {"i": i, "part": b.get("part"), "lines": b.get("screens") or b.get("lines")}
        if b.get("facts"):
            row["facts"] = b["facts"]
        if b.get("show"):
            row["show"] = b["show"]
        if b.get("takeaway"):
            row["takeaway"] = " / ".join(b["takeaway"])
        rows.append(row)
    return f"Story: {title}\n\nBeats:\n{json.dumps(rows, ensure_ascii=False, indent=1)}"


# -- validation --------------------------------------------------------------------------------------------------------

def _id(value) -> str | None:
    v = re.sub(r"[^a-z0-9_-]", "", str(value or "").strip().lower())[:16]
    return v or None


def _pick(value, allowed: tuple[str, ...], default: str | None = None) -> str | None:
    v = str(value or "").strip().lower()
    return v if v in allowed else default


def _label(value, limit: int, src, upper: bool = True) -> str | None:
    t = _words(value, limit)
    if not t or not src.grounded(t):
        return None
    return t.upper() if upper else t


def _line_at(value, beat: dict) -> int:
    try:
        n = int(value or 0)
    except (TypeError, ValueError):
        n = 0
    return max(0, min(n, len(beat.get("screens") or beat.get("lines") or [""]) - 1))


def _level(value) -> float | None:
    try:
        v = float(value)
    except (TypeError, ValueError):
        return None
    return round(min(max(v, 0.0), 100.0), 1)


def parse_set(raw, src) -> dict | None:
    """The persistent set, cleaned, or None when it can't hold a story (fewer than 2 rooms or no actor)."""
    s = raw.get("set") if isinstance(raw, dict) else None
    if not isinstance(s, dict):
        return None
    rooms, seen = [], set()
    for k, r in enumerate(x for x in s.get("rooms") or [] if isinstance(x, dict)):
        rid, label = _id(r.get("id")), _label(r.get("label"), 3, src)
        if not rid or rid in seen or not label or len(rooms) == MAX_ROOMS:
            continue
        seen.add(rid)
        rooms.append({"id": rid, "label": label, "kind": _pick(r.get("kind"), KINDS, "office"),
                      "tone": _pick(r.get("tone"), TONES, TONES[k % len(TONES)])})
    if len(rooms) < 2:
        return None
    room_ids = {r["id"] for r in rooms}
    actors = []
    for k, a in enumerate(x for x in s.get("actors") or [] if isinstance(x, dict)):
        aid = _id(a.get("id"))
        if not aid or aid in seen or len(actors) == MAX_ACTORS:
            continue
        seen.add(aid)
        room = _id(a.get("room"))
        actors.append({"id": aid, "label": _label(a.get("label"), 2, src) or "",
                       "room": room if room in room_ids else rooms[k % len(rooms)]["id"],
                       "shirt": _pick(a.get("shirt"), SHIRTS, SHIRTS[k % len(SHIRTS)]),
                       "hair": _pick(a.get("hair"), HAIR, HAIR[k % len(HAIR)])})
    if not actors:
        return None
    props = []
    for p in (x for x in s.get("props") or [] if isinstance(x, dict)):
        pid, room = _id(p.get("id")), _id(p.get("room"))
        icon = _icon(p.get("icon"))
        if not pid or pid in seen or room not in room_ids or not icon or len(props) == MAX_PROPS:
            continue
        seen.add(pid)
        props.append({"id": pid, "room": room, "icon": icon, "label": _label(p.get("label"), 2, src) or ""})
    meter = None
    m = s.get("meter")
    if isinstance(m, dict) and _label(m.get("label"), 2, src):
        start = _level(m.get("start"))
        meter = {"label": _label(m.get("label"), 2, src), "start": 100.0 if start is None else start}
    return {"rooms": rooms, "actors": actors, "props": props, "meter": meter}


def parse_beat(e: dict, beat: dict, world: dict, src) -> dict:
    """One beat's change of the set. Anything unknown is dropped, never guessed."""
    rooms = {r["id"] for r in world["rooms"]}
    actors = {a["id"] for a in world["actors"]}
    props = {p["id"] for p in world["props"]}
    places = rooms | props
    out: dict = {}
    head = _words(e.get("headline"), 8)
    if head and src.grounded(head):
        out["headline"] = head
    elif beat.get("takeaway"):
        out["headline"] = " ".join(beat["takeaway"])
    else:
        out["headline"] = " ".join((beat.get("screens") or beat.get("lines") or [""])[0].split()[:7])
    focus = _id(e.get("focus"))
    out["focus"] = focus if focus in rooms else None
    m = e.get("meter")
    if world.get("meter") and isinstance(m, dict) and _level(m.get("level")) is not None:
        text = _words(m.get("text"), 2) or ""
        out["meter"] = {"level": _level(m.get("level")), "text": text if text and src.grounded(text) and
                        len(text) <= 10 else ""}
    out["moves"] = [{"who": w, "to": t} for w, t in
                    ((_id(x.get("who")), _id(x.get("to"))) for x in e.get("moves") or [] if isinstance(x, dict))
                    if w in actors and t in rooms][:MAX_ACTORS]
    acts = []
    for x in e.get("acts") or []:
        if isinstance(x, dict) and _id(x.get("who")) in actors:
            acts.append({"who": _id(x.get("who")), "act": _pick(x.get("act"), ACTS, "idle"),
                         "mood": _pick(x.get("mood"), MOODS, "neutral"), "line": _line_at(x.get("line"), beat)})
    out["acts"] = acts[:MAX_ACTORS]
    states = e.get("props") if isinstance(e.get("props"), dict) else {}
    out["props"] = {k: v for k, v in ((_id(k), _pick(v, PROP_STATES)) for k, v in states.items())
                    if k in props and v}
    r = e.get("route")
    if isinstance(r, dict) and _id(r.get("from")) in places and _id(r.get("to")) in places \
            and _id(r.get("from")) != _id(r.get("to")):
        out["route"] = {"from": _id(r.get("from")), "to": _id(r.get("to")),
                        "label": _label(r.get("label"), 2, src, upper=False) or "",
                        "kind": _pick(r.get("kind"), ROUTES, "flow"), "line": _line_at(r.get("line"), beat)}
    c = e.get("card")
    if isinstance(c, dict):
        title = _label(c.get("title"), 4, src, upper=False)
        lines = [t for t in (_words(x, 7) for x in (c.get("lines") or [])[:3]) if t and src.grounded(t)]
        if title and lines:
            out["card"] = {"title": title, "lines": lines, "tone": _pick(c.get("tone"), CARD_TONES, "info"),
                           "line": _line_at(c.get("line"), beat)}
    k = e.get("mark")
    if isinstance(k, dict) and _id(k.get("on")) in places and _pick(k.get("kind"), MARKS):
        out["mark"] = {"on": _id(k.get("on")), "kind": _pick(k.get("kind"), MARKS), "line": _line_at(k.get("line"), beat)}
    return out


def parse_cutaway(raw, beats: list[dict], src) -> tuple[dict, list[dict]] | None:
    """(the set, one state per beat) or None when the reply can't carry the story: no usable set, or fewer than half
    of the content beats directed."""
    world = parse_set(raw, src)
    if world is None:
        return None
    tag = _words(raw.get("tag"), 3) or ""
    world["tag"] = tag.upper() if tag and src.grounded(tag) else ""
    picks = {}
    for e in raw.get("beats") or []:
        if isinstance(e, dict):
            try:
                picks.setdefault(int(e.get("i")), e)
            except (TypeError, ValueError):
                continue
    content = [i for i, b in enumerate(beats) if b.get("part") not in ("ask", "cta")]
    if sum(1 for i in content if i in picks) * 2 < len(content):
        return None
    states = []
    for i, b in enumerate(beats):
        st = parse_beat(picks.get(i, {}), b, world, src)
        if b.get("part") == "ask":
            st["headline"], st["ask"] = (b.get("screens") or [""])[0], True
        elif b.get("part") == "cta":
            st.update(headline="Follow for more", cta=True, route=None, card=None, mark=None,
                      acts=[{"who": a["id"], "act": "cheer", "mood": "happy", "line": 0} for a in world["actors"]])
        states.append(st)
    first = states[0] if states else None
    if first is not None and world.get("meter") and "meter" not in first:
        # the first frame moves: the gauge falls or rises toward where the story starts
        nxt = next((s["meter"] for s in states if s.get("meter")), None)
        if nxt:
            first["meter"] = dict(nxt)
    return world, states


def direct_cutaway(llm, beats: list[dict], src, *, brand: str, title: str, ask) -> tuple[dict, list[dict]] | None:
    """Ask the writer chain for the set and the beats' changes (once more with the reason when unusable)."""
    def usable(raw):
        return None if parse_cutaway(raw, beats, src) else "no usable cutaway (needs 2+ rooms, an actor, most beats)"

    user = _user(beats, title)
    for attempt in range(2):
        try:
            raw = ask(llm, _system(brand), user, usable)
        except Exception as exc:
            logger.warning("cutaway director failed (%s)", exc)
            return None
        got = parse_cutaway(raw, beats, src)
        if got:
            world, states = got
            logger.info("cutaway: %d rooms (%s), %d actors, %d props, meter %s", len(world["rooms"]),
                        ", ".join(r["label"] for r in world["rooms"]), len(world["actors"]), len(world["props"]),
                        (world["meter"] or {}).get("label"))
            return got
        logger.warning("cutaway reply unusable (attempt %d)", attempt + 1)
        user += ("\n\nYOUR LAST REPLY COULD NOT BE USED: give 2-4 rooms with labels from the story, at least one "
                 "actor, and an entry for every beat.")
    return None
