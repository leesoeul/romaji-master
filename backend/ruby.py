"""Generate ruby (furigana) strings from Japanese text with MeCab/UniDic."""

from __future__ import annotations

import re
from functools import lru_cache
from typing import List, Optional

KANJI_RE = re.compile(r"[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF々〆ヵヶ]")
KANA_RE = re.compile(r"[ぁ-ゖァ-ヶーゝゞヽヾ]")


def _is_kanji(ch: str) -> bool:
    return bool(KANJI_RE.fullmatch(ch))


def _is_kana(ch: str) -> bool:
    return bool(KANA_RE.fullmatch(ch))


def kata_to_hira(text: str) -> str:
    out = []
    for ch in text:
        code = ord(ch)
        if 0x30A1 <= code <= 0x30F6:
            out.append(chr(code - 0x60))
        else:
            out.append(ch)
    return "".join(out)


def has_kanji(text: str) -> bool:
    return any(_is_kanji(ch) for ch in text)


@lru_cache(maxsize=1)
def _tagger():
    import unidic_lite
    from fugashi import Tagger

    return Tagger(f"-d {unidic_lite.DICDIR}")


def _token_reading(word) -> str:
    feature = word.feature
    for attr in ("kana", "pron"):
        value = getattr(feature, attr, None)
        if value and value not in ("*", ""):
            return kata_to_hira(value)
    return ""


def _align(surface: str, reading: str) -> List[str]:
    if not surface:
        return []
    if not has_kanji(surface):
        return [surface]
    if not reading:
        return [surface]
    if not any(_is_kana(ch) for ch in surface):
        return [f"{surface}:{reading}"]

    i = 0
    while i < len(surface) and _is_kana(surface[i]):
        i += 1
    if i:
        prefix = surface[:i]
        prefix_hira = kata_to_hira(prefix)
        if reading.startswith(prefix_hira):
            return [prefix] + _align(surface[i:], reading[len(prefix_hira) :])

    j = len(surface)
    while j > 0 and _is_kana(surface[j - 1]):
        j -= 1
    if j < len(surface):
        suffix = surface[j:]
        suffix_hira = kata_to_hira(suffix)
        if suffix_hira and reading.endswith(suffix_hira):
            rest = reading[: len(reading) - len(suffix_hira)]
            return _align(surface[:j], rest) + [suffix]

    start = next((k for k, ch in enumerate(surface) if _is_kana(ch)), None)
    if start is None:
        return [f"{surface}:{reading}"]

    end = start
    while end < len(surface) and _is_kana(surface[end]):
        end += 1
    kana_run = surface[start:end]
    kana_hira = kata_to_hira(kana_run)
    idx = reading.find(kana_hira)
    if idx == -1:
        return [f"{surface}:{reading}"]

    return (
        _align(surface[:start], reading[:idx])
        + [kana_run]
        + _align(surface[end:], reading[idx + len(kana_hira) :])
    )


def _merge_plain(chunks: List[str]) -> List[str]:
    merged: List[str] = []
    for chunk in chunks:
        if chunk and merged and ":" not in chunk and ":" not in merged[-1]:
            merged[-1] += chunk
        elif chunk:
            merged.append(chunk)
    return merged


def ruby_for_text(text: str) -> Optional[str]:
    """Return '漢字:かんじ|かな' or None when the line has no kanji."""
    ja = text.strip()
    if not ja or not has_kanji(ja):
        return None

    chunks: List[str] = []
    cursor = 0
    for word in _tagger()(ja):
        surface = word.surface
        idx = ja.find(surface, cursor)
        if idx == -1:
            idx = cursor
        if idx > cursor:
            chunks.append(ja[cursor:idx])
        if has_kanji(surface):
            chunks.extend(_align(surface, _token_reading(word)))
        else:
            chunks.append(surface)
        cursor = idx + len(surface)
    if cursor < len(ja):
        chunks.append(ja[cursor:])

    merged = _merge_plain(chunks)
    if not any(":" in part for part in merged):
        return None
    return "|".join(merged)
