/**
 * 로마자 연습의 여러 표기 판정.
 *
 * 문항의 가나를 모라로 나누고, 각 모라는 훈령식·헵번식과 표에 적힌 다른 입력을 받는다.
 * 화면 가이드는 저장된 표기로 시작해서, 다른 허용 표기로 갈라지면 그 표기로 바뀐다.
 * 읽기와 저장된 로마자가 맞지 않는 문항은 fallback 으로 남긴다.
 */

const ROMAJI_BASE = {
  あ: ["a"], い: ["i"], う: ["u"], え: ["e"], お: ["o"],
  か: ["ka", "ca"], き: ["ki"], く: ["ku", "cu"], け: ["ke"], こ: ["ko"],
  さ: ["sa"], し: ["shi", "si", "ci"], す: ["su"], せ: ["se", "ce"], そ: ["so"],
  た: ["ta"], ち: ["chi", "ti"], つ: ["tsu", "tu"], て: ["te"], と: ["to"],
  な: ["na"], に: ["ni"], ぬ: ["nu"], ね: ["ne"], の: ["no"],
  は: ["ha"], ひ: ["hi"], ふ: ["fu", "hu"], へ: ["he"], ほ: ["ho"],
  ま: ["ma"], み: ["mi"], む: ["mu"], め: ["me"], も: ["mo"],
  や: ["ya"], ゆ: ["yu"], よ: ["yo"],
  ら: ["ra"], り: ["ri"], る: ["ru"], れ: ["re"], ろ: ["ro"],
  わ: ["wa"], を: ["wo", "o"],
  が: ["ga"], ぎ: ["gi"], ぐ: ["gu"], げ: ["ge"], ご: ["go"],
  ざ: ["za"], じ: ["ji", "zi"], ず: ["zu"], ぜ: ["ze"], ぞ: ["zo"],
  だ: ["da"], ぢ: ["di"], づ: ["du", "dzu"], で: ["de"], ど: ["do"],
  ば: ["ba"], び: ["bi"], ぶ: ["bu"], べ: ["be"], ぼ: ["bo"],
  ぱ: ["pa"], ぴ: ["pi"], ぷ: ["pu"], ぺ: ["pe"], ぽ: ["po"],
  ー: ["-"],
  ぁ: ["a", "xa", "la"], ぃ: ["i", "xi", "li"], ぅ: ["u", "xu", "lu"],
  ぇ: ["e", "xe", "le"], ぉ: ["o", "xo", "lo"],
  ゃ: ["ya", "xya", "lya"], ゅ: ["yu", "xyu", "lyu"], ょ: ["yo", "xyo", "lyo"],
};

const ROMAJI_COMBOS = {
  きゃ: ["kya"], きゅ: ["kyu"], きょ: ["kyo"],
  ぎゃ: ["gya"], ぎゅ: ["gyu"], ぎょ: ["gyo"],
  しゃ: ["sha", "sya"], しゅ: ["shu", "syu"], しょ: ["sho", "syo"],
  じゃ: ["ja", "jya", "zya"], じゅ: ["ju", "jyu", "zyu"], じょ: ["jo", "jyo", "zyo"],
  ちゃ: ["cha", "cya", "tya"], ちゅ: ["chu", "cyu", "tyu"], ちょ: ["cho", "cyo", "tyo"],
  にゃ: ["nya"], にゅ: ["nyu"], にょ: ["nyo"],
  ひゃ: ["hya"], ひゅ: ["hyu"], ひょ: ["hyo"],
  びゃ: ["bya"], びゅ: ["byu"], びょ: ["byo"],
  ぴゃ: ["pya"], ぴゅ: ["pyu"], ぴょ: ["pyo"],
  みゃ: ["mya"], みゅ: ["myu"], みょ: ["myo"],
  りゃ: ["rya"], りゅ: ["ryu"], りょ: ["ryo"],
  しぇ: ["she", "sye"],
  ちぇ: ["che", "tye"],
  じぇ: ["zye", "je", "ze", "jye"],
  てぃ: ["thi", "ti"],
  でぃ: ["di"],
  ふぁ: ["hua", "fua", "fa"],
  ふぃ: ["hui", "fi", "hi"],
  ふぇ: ["hue", "fe", "he"],
  ふぉ: ["huo", "fo", "ho"],
  うぃ: ["wi", "ui"],
  うぇ: ["we", "ue"],
};

const ROMAJI_PUNCT = new Set(["・", " ", "　", "、", "。", "！", "？", "!", "?", "「", "」", "『", "』", "（", "）", "(", ")"]);

function romajiUniq(list) {
  return [...new Set(list)];
}

function isKanaChar(ch) {
  const code = ch.codePointAt(0);
  return (code >= 0x3041 && code <= 0x3096) || (code >= 0x30a1 && code <= 0x30fa) || code === 0x30fc;
}

function toHiragana(text) {
  return [...text].map((ch) => {
    const code = ch.codePointAt(0);
    if (code >= 0x30a1 && code <= 0x30f6) return String.fromCodePoint(code - 0x60);
    return ch;
  }).join("");
}

function isKanji(ch) {
  const code = ch.codePointAt(0);
  return (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3400 && code <= 0x4dbf);
}

function readingFromRuby(item) {
  if (!item.ruby || !item.ruby.length) return null;
  const text = item.ruby.map((part) => (part.f || part.t)).join("");
  const kept = [...text].filter((ch) => !ROMAJI_PUNCT.has(ch)).join("");
  if (!kept || ![...kept].every(isKanaChar)) return null;
  return toHiragana(kept);
}

function readingFromItem(item) {
  const ja = item.ja || "";
  const fromJa = [...ja].filter((ch) => !ROMAJI_PUNCT.has(ch)).join("");
  const readings = [];
  if (fromJa && [...fromJa].every(isKanaChar)) readings.push(toHiragana(fromJa));

  if (item.ruby && item.ruby.length) {
    const kanjiParts = item.ruby.filter((part) => part.f);
    let partIndex = 0;
    let out = "";
    let mixedOk = true;
    const chars = [...ja];
    for (let i = 0; i < chars.length;) {
      if (ROMAJI_PUNCT.has(chars[i])) {
        i += 1;
        continue;
      }
      if (isKanji(chars[i])) {
        let run = "";
        while (i < chars.length && isKanji(chars[i])) {
          run += chars[i];
          i += 1;
        }
        const part = kanjiParts[partIndex];
        if (!part || part.t !== run) {
          mixedOk = false;
          break;
        }
        out += part.f;
        partIndex += 1;
        continue;
      }
      out += chars[i];
      i += 1;
    }
    if (mixedOk && partIndex === kanjiParts.length && out && [...out].every(isKanaChar)) {
      readings.push(toHiragana(out));
    }
    const rubyReading = readingFromRuby(item);
    if (rubyReading) readings.push(rubyReading);
  }
  return romajiUniq(readings);
}

function moraAt(hira, index) {
  const two = hira.slice(index, index + 2);
  if (ROMAJI_COMBOS[two]) return { kana: two, spellings: ROMAJI_COMBOS[two], size: 2 };
  const one = hira[index];
  if (ROMAJI_BASE[one]) return { kana: one, spellings: ROMAJI_BASE[one], size: 1 };
  return null;
}

function longestPrefix(spellings, text) {
  return [...spellings].sort((a, b) => b.length - a.length).find((spelling) => text.startsWith(spelling)) || null;
}

function startsNRow(hira, index) {
  if (index >= hira.length) return false;
  const two = hira.slice(index, index + 2);
  if (two === "にゃ" || two === "にゅ" || two === "にょ") return false;
  return "なにぬねの".includes(hira[index]);
}

/**
 * 읽기와 저장된 로마자를 모라로 맞춘다. 실패하면 null.
 * 각 모라의 display 는 데이터에 실제로 쓰인 표기이고, spellings 는 받을 수 있는 입력이다.
 */
function alignRomaji(hira, roma) {
  const morae = [];
  let index = 0;
  let at = 0;
  while (index < hira.length) {
    if (hira[index] === "っ") {
      const next = moraAt(hira, index + 1);
      if (!next) return null;
      const rest = roma.slice(at);
      const spelling = [...next.spellings]
        .sort((a, b) => b.length - a.length)
        .find((candidate) => rest.startsWith(candidate[0] + candidate));
      if (!spelling) return null;
      const consonant = spelling[0];
      morae.push({
        kana: "っ",
        display: consonant,
        spellings: romajiUniq([consonant, "xtu", "ltu", "xtsu"]),
      });
      morae.push({ kana: next.kana, display: spelling, spellings: romajiUniq(next.spellings) });
      index += 1 + next.size;
      at += consonant.length + spelling.length;
      continue;
    }

    if (hira[index] === "ん") {
      const rest = roma.slice(at);
      const next = moraAt(hira, index + 1);
      if (next && (next.kana === "にゃ" || next.kana === "にゅ" || next.kana === "にょ")) {
        const spelling = next.spellings.find((candidate) => rest.startsWith("n" + candidate));
        if (spelling) {
          morae.push({ kana: "ん", display: "n", spellings: ["n", "xn"] });
          index += 1;
          at += 1;
          continue;
        }
      }
      const nRow = startsNRow(hira, index + 1);
      let canonical = null;
      if (nRow) {
        if (rest.startsWith("n")) canonical = "n";
      } else if (rest.startsWith("nn")) {
        canonical = "nn";
      } else if (rest.startsWith("n")) {
        canonical = "n";
      }
      if (!canonical) return null;
      const spellings = nRow ? ["n", "xn"] : ["n", "nn", "xn"];
      morae.push({ kana: "ん", display: canonical, spellings });
      index += 1;
      at += canonical.length;
      continue;
    }

    const mora = moraAt(hira, index);
    if (!mora) return null;
    const spelling = longestPrefix(mora.spellings, roma.slice(at));
    if (!spelling) return null;
    morae.push({ kana: mora.kana, display: spelling, spellings: romajiUniq(mora.spellings) });
    index += mora.size;
    at += spelling.length;
  }
  if (at !== roma.length) return null;
  return morae;
}

function createRomajiSession(item) {
  const roma = (item && item.roma) || "";
  const readings = item ? readingFromItem(item) : [];
  for (const reading of readings) {
    const morae = alignRomaji(reading, roma);
    if (morae && morae.length) {
      return { fallback: false, morae, index: 0, buffer: "", extra: "" };
    }
  }
  return { fallback: true, morae: [], index: 0, buffer: "", extra: "" };
}

function shortestSpelling(spellings) {
  return spellings.reduce((best, spelling) => (spelling.length < best.length ? spelling : best));
}

function commitRomajiMora(session, spelling) {
  const mora = session.morae[session.index];
  mora.display = spelling;
  session.index += 1;
  session.buffer = "";
}

/**
 * 키 하나를 현재 세션에 반영한다.
 * ok: 허용된 입력이었는지
 * done: 모든 모라를 끝냈는지
 */
function inputRomajiKey(session, key) {
  if (!session || session.fallback) return { ok: false, done: false };
  if (session.index >= session.morae.length) return { ok: false, done: true };

  const mora = session.morae[session.index];
  const next = session.buffer + key;
  const matches = mora.spellings.filter((spelling) => spelling.startsWith(next));

  if (!matches.length) {
    if (session.buffer && mora.spellings.includes(session.buffer)) {
      commitRomajiMora(session, session.buffer);
      if (session.index >= session.morae.length) return { ok: false, done: true };
      return inputRomajiKey(session, key);
    }
    return { ok: false, done: false };
  }

  if (!mora.display.startsWith(next)) mora.display = shortestSpelling(matches);
  session.buffer = next;

  const exact = mora.spellings.includes(next);
  const longer = matches.some((spelling) => spelling.length > next.length);
  const last = session.index === session.morae.length - 1;
  if (exact && (!longer || last)) {
    const longerSpelling = matches.find((spelling) => spelling.length > next.length && spelling.startsWith(next));
    session.extra = last && longer && longerSpelling ? longerSpelling.slice(next.length) : "";
    commitRomajiMora(session, next);
    return { ok: true, done: session.index >= session.morae.length };
  }
  session.extra = "";
  return { ok: true, done: false };
}

function romajiGuideText(session) {
  return session.morae.map((mora) => mora.display).join("");
}

function romajiGuideCursor(session) {
  let cursor = 0;
  for (let i = 0; i < session.index; i += 1) cursor += session.morae[i].display.length;
  return cursor + session.buffer.length;
}

/** 문항을 끝낸 뒤 더 긴 표기(nn 등)의 남은 글자를 가이드에 붙인다. */
function extendRomajiGuide(session, key) {
  if (!session || session.fallback || !session.extra || session.extra[0] !== key) return false;
  const mora = session.morae[session.morae.length - 1];
  mora.display += key;
  session.extra = session.extra.slice(1);
  return true;
}
