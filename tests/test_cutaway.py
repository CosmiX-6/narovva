"""The storybook cutaway: the director's set and beats are validated against the story, and staged as their own page."""
import copy
import json

from narovva.motion import render as render_module
from narovva.motion.cutaway import direct_cutaway, parse_cutaway
from narovva.motion.render import stage_project
from narovva.motion.sample import SAMPLE_CUTAWAY, SAMPLE_STORY_FIRST, sample_brief_and_article, sample_cutaway
from narovva.motion.story_first import FullSource, parse_story


def _story():
    brief, article = sample_brief_and_article()
    src = FullSource(brief, article)
    beats, _ = parse_story(SAMPLE_STORY_FIRST, src, brand="Context Unfiltered")
    return beats, src


def test_sample_validates_into_a_set_and_one_state_per_beat():
    beats, src = _story()
    world, states = parse_cutaway(SAMPLE_CUTAWAY, beats, src)
    assert [r["id"] for r in world["rooms"]] == ["lab", "dev", "rivals"]
    assert world["meter"]["label"] == "TOKEN PRICE" and world["tag"] == "AI PRICING"
    assert len(states) == len(beats)
    assert states[2]["route"]["to"] == "dev" and states[4]["props"] == {"rprice": "broken"}
    assert states[-1]["cta"] and all(a["act"] == "cheer" for a in states[-1]["acts"])


def test_invented_numbers_and_unknown_ids_are_dropped():
    beats, src = _story()
    raw = copy.deepcopy(SAMPLE_CUTAWAY)
    raw["set"]["meter"]["label"] = "Price per 1M"                       # "1" is not in the story
    raw["beats"][0]["headline"] = "Prices cut by 90%"                   # nor is 90%
    raw["beats"][1]["card"]["lines"] = ["Before: $15", "Now: $3"]       # nor $3
    raw["beats"][2]["route"]["to"] = "moon"
    raw["beats"][3]["acts"] = [{"who": "ghost", "act": "cheer"}]
    raw["beats"][4]["props"] = {"rprice": "exploded", "nope": "on"}
    world, states = parse_cutaway(raw, beats, src)
    assert world["meter"] is None
    assert states[0]["headline"] == "Prices cut by two-thirds."         # the writer's takeaway instead
    assert states[1]["card"]["lines"] == ["Before: $15"]
    assert "route" not in states[2] and states[3]["acts"] == [] and states[4]["props"] == {}


def test_a_set_that_cannot_hold_a_story_is_refused():
    beats, src = _story()
    one_room = copy.deepcopy(SAMPLE_CUTAWAY)
    one_room["set"]["rooms"] = one_room["set"]["rooms"][:1]
    assert parse_cutaway(one_room, beats, src) is None
    few = copy.deepcopy(SAMPLE_CUTAWAY)
    few["beats"] = few["beats"][:3]
    assert parse_cutaway(few, beats, src) is None


def test_the_first_frame_moves_the_gauge_when_the_hook_does_not():
    beats, src = _story()
    raw = copy.deepcopy(SAMPLE_CUTAWAY)
    raw["beats"][0].pop("meter")
    _, states = parse_cutaway(raw, beats, src)
    assert states[0]["meter"]["level"] == 33


def test_director_asks_again_and_gives_up_cleanly():
    beats, src = _story()
    replies = [{"set": {}}, SAMPLE_CUTAWAY]
    got = direct_cutaway(None, beats, src, brand="B", title="t", ask=lambda *a: replies.pop(0))
    assert got and not replies
    assert direct_cutaway(None, beats, src, brand="B", title="t", ask=lambda *a: {"set": {}}) is None

    def boom(*a):
        raise RuntimeError("down")
    assert direct_cutaway(None, beats, src, brand="B", title="t", ask=boom) is None


def test_staging_uses_the_cutaway_page_and_ships_the_set(tmp_path, monkeypatch):
    monkeypatch.setattr(render_module, "_prepare_audio", lambda audio, total, dest: dest.write_bytes(b"x"))
    specs, _, world = sample_cutaway()
    stage_project(tmp_path / "p", specs, accent="#3B82F6", handle="h", brand="B", logo_path="assets/logo/CU.png",
                  audio_bytes=b"mp3", template="cutaway", world=world)
    html = (tmp_path / "p" / "index.html").read_text(encoding="utf-8")
    assert "CUCutaway" in html and 'data-composition-id="cu-reel"' in html and "{{TOTAL}}" not in html
    text = (tmp_path / "p" / "deck.js").read_text(encoding="utf-8")
    deck = json.loads(text[len("window.CU_DECK = "):].rstrip().rstrip(";"))
    assert deck["cutaway"]["rooms"][0]["label"] == "OPENAI"
    assert [s["data"]["headline"] for s in deck["slides"]][:2] == ["Prices cut by two-thirds", "$15 is now $5"]
