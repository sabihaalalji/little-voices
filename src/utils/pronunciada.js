import { toARPABET } from "phonemize";

let scorer = null;

const phonemeMap = {
  AA: "ɑ", AE: "æ", AH: "ʌ", AO: "ɔ",
  AW: "aʊ", AY: "aɪ", EH: "ɛ", ER: "ɝ",
  EY: "eɪ", IH: "ɪ", IY: "i", OW: "oʊ",
  OY: "ɔɪ", UH: "ʊ", UW: "u",
  B: "b", CH: "tʃ", D: "d", DH: "ð",
  F: "f", G: "ɡ", HH: "h", JH: "dʒ",
  K: "k", L: "l", M: "m", N: "n",
  NG: "ŋ", P: "p", R: "ɹ", S: "s",
  SH: "ʃ", T: "t", TH: "θ", V: "v",
  W: "w", Y: "j", Z: "z", ZH: "ʒ",
  EL: "ɫ"
};

const vowels = new Set([
  "AA", "AE", "AH", "AO", "AW", "AY",
  "EH", "ER", "EY", "IH", "IY", "OW",
  "OY", "UH", "UW"
]);

function createTarget(word) {
  const phonemes = toARPABET(word)
    .trim()
    .split(/\s+/)
    .map((item) => {
      const match = item.match(/^([A-Z]+)([012])?$/);

      if (!match || !phonemeMap[match[1]]) {
        return null;
      }

      return {
        symbol: match[1],
        ipa: phonemeMap[match[1]],
        stress: Number(match[2] || 0),
        nucleus: vowels.has(match[1])
      };
    })
    .filter(Boolean);

  if (!phonemes.some((phone) => phone.nucleus)) {
    throw new Error("Could not generate pronunciation for this word.");
  }

  const syllables = [];
  let currentSyllable = {
    text: "",
    stress: 0,
    tone: null,
    tone_lexical: null,
    tone_alts: [],
    phones: []
  };

  phonemes.forEach((phone) => {
    currentSyllable.phones.push({
      ipa: phone.ipa,
      nucleus: phone.nucleus,
      alts: [],
      tense: null,
      length: null
    });

    if (phone.nucleus) {
      currentSyllable.stress = phone.stress;
    }

    if (phone.nucleus && currentSyllable.phones.filter(
      (item) => item.nucleus
    ).length > 1) {
      const lastPhone = currentSyllable.phones.pop();

      syllables.push(currentSyllable);

      currentSyllable = {
        text: "",
        stress: phone.stress,
        tone: null,
        tone_lexical: null,
        tone_alts: [],
        phones: [lastPhone]
      };
    }
  });

  if (currentSyllable.phones.length) {
    syllables.push(currentSyllable);
  }

  return {
    format: "pronunciada-target",
    version: 1,
    lang: "en",
    text: word,
    warnings: [],
    words: [
      {
        text: word,
        char_span: [0, word.length],
        syllables,
        alternatives: [],
        uncertain: true,
        oov: false
      }
    ]
  };
}

async function loadBytes(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Could not load ${url}`);
  }

  return new Uint8Array(await response.arrayBuffer());
}

export async function initializePronunciada() {
  if (scorer) return;

  await window.pronunciadaReady;

  const [model, bundle] = await Promise.all([
    loadBytes("/pronunciada/models/model.onnx"),
    loadBytes("/pronunciada/models/pronunciada-en.bin")
  ]);

  scorer = window.createPronunciationScorer(
    window.Module,
    model,
    bundle
  );
}

export function assessPronunciation(samples, targetWord) {
  if (!scorer) {
    throw new Error("Pronunciada has not been initialized.");
  }

  if (!targetWord || !targetWord.trim()) {
    throw new Error("No practice word was assigned.");
  }

  const target = createTarget(targetWord.trim());

  return scorer.score(
    samples,
    16000,
    JSON.stringify(target),
    0.5
  );
}

export function cleanupPronunciada() {
  if (scorer) {
    scorer.free();
    scorer = null;
  }
}
