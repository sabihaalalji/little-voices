
import { toIPA } from "phonemize";

let scorer = null;
let initializationPromise = null;

const vowels = new Set([
  "i", "ɪ", "e", "ɛ", "æ", "ɑ", "ɒ", "ɔ",
  "ʊ", "u", "ʌ", "ə", "ɜ", "ɐ",
  "a", "o", "aɪ", "aʊ", "eɪ", "ɔɪ", "oʊ",
  "ɪə", "eə", "ʊə"
]);

const ipaSymbols = [
  "t͡ʃ", "d͡ʒ", "tʃ", "dʒ",
  "aɪ", "aʊ", "eɪ", "ɔɪ", "oʊ",
  "ɪə", "eə", "ʊə",
  "ɜ˞",
  "p", "b", "t", "d", "k", "ɡ",
  "f", "v", "θ", "ð", "s", "z",
  "ʃ", "ʒ", "h", "m", "n", "ŋ",
  "l", "ɫ", "ɹ", "r", "w", "j",
  "i", "ɪ", "e", "ɛ", "æ", "ɑ",
  "ɒ", "ɔ", "ʊ", "u", "ʌ", "ə",
  "ɜ", "ɐ", "a", "o", "ɾ", "ʍ"
].sort((a, b) => b.length - a.length);

function parseIPA(ipa) {
  const phones = [];
  let index = 0;
  let pendingStress = 0;

  while (index < ipa.length) {
    const remaining = ipa.slice(index);

    if (remaining.startsWith("ˈ")) {
      pendingStress = 1;
      index++;
      continue;
    }

    if (remaining.startsWith("ˌ")) {
      pendingStress = 2;
      index++;
      continue;
    }

    if (/^[\s.ːˑ,!?;:'-]/.test(remaining)) {
      index++;
      continue;
    }

    const symbol = ipaSymbols.find((item) =>
      remaining.startsWith(item)
    );

    if (!symbol) {
      throw new Error(
        `Unsupported pronunciation sound: ${remaining.slice(0, 5)}`
      );
    }

    const nucleus = vowels.has(symbol);

    phones.push({
      ipa: symbol === "ɫ" ? "l" : symbol === "ɡ" ? "g" : symbol,
      nucleus,
      stress: nucleus ? pendingStress : 0
    });

    if (nucleus) {
      pendingStress = 0;
    }

    index += symbol.length;
  }

  if (!phones.some((phone) => phone.nucleus)) {
    throw new Error("No vowel sounds were found in the assigned word.");
  }

  return phones;
}

function splitSyllables(phones) {
  const syllables = [];

  let current = {
    text: "",
    stress: 0,
    tone: null,
    tone_lexical: null,
    tone_alts: [],
    phones: []
  };

  for (const phone of phones) {
    if (
      phone.nucleus &&
      current.phones.some((item) => item.nucleus)
    ) {
      syllables.push(current);

      current = {
        text: "",
        stress: 0,
        tone: null,
        tone_lexical: null,
        tone_alts: [],
        phones: []
      };
    }

    current.phones.push({
      ipa: phone.ipa,
      nucleus: phone.nucleus,
      alts: [],
      tense: null,
      length: null
    });

    if (phone.nucleus) {
      current.stress = phone.stress;
    }
  }

  if (current.phones.length) {
    syllables.push(current);
  }

  return syllables;
}

function createTarget(word) {
  const displayWord = word.trim();
  const cleanWord = displayWord.toLowerCase();

  if (!/^[a-z]+(?:['’-][a-z]+)*$/i.test(displayWord)) {
    throw new Error("Please assign one English word at a time.");
  }

  const ipa = toIPA(cleanWord, "en-US").trim();

  if (!ipa) {
    throw new Error("Could not generate the word pronunciation.");
  }

  const normalizedIPA = ipa
    .replaceAll("ɝ", "ɜr")
    .replaceAll("ɚ", "ər");

  const phones = parseIPA(normalizedIPA);
  const syllables = splitSyllables(phones);

  if (!syllables.length) {
    throw new Error("Could not divide the word into syllables.");
  }

  return {
    format: "pronunciada-target",
    version: 1,
    lang: "en",
    text: displayWord,
    warnings: [],
    words: [
      {
        text: displayWord,
        char_span: [0, displayWord.length],
        syllables,
        alternatives: [],
        uncertain: true,
        oov: false
      }
    ]
  };
}

async function loadBytes(path) {
  const url = `${import.meta.env.BASE_URL}pronunciada/${path}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Could not load ${url}: ${response.status}`);
  }

  return new Uint8Array(await response.arrayBuffer());
}

export async function initializePronunciada() {
  if (scorer) return;

  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    if (!window.pronunciadaReady) {
      throw new Error("Pronunciada WASM has not been loaded.");
    }

    await window.pronunciadaReady;

    if (typeof window.createPronunciationScorer !== "function") {
      throw new Error("Pronunciada scorer is unavailable.");
    }

    const [model, bundle] = await Promise.all([
  loadBytes("models/model.onnx"),
  loadBytes("models/pronunciada-en.bin")
]);

    scorer = window.createPronunciationScorer(
      window.Module,
      model,
      bundle
    );
  })();

  try {
    await initializationPromise;
  } catch (error) {
    initializationPromise = null;
    throw error;
  }
}

export function assessPronunciation(samples, targetWord) {
  if (!scorer) {
    throw new Error("Pronunciada has not been initialized.");
  }

  if (!targetWord || !targetWord.trim()) {
    throw new Error("No practice word was assigned.");
  }

  if (!(samples instanceof Float32Array) || samples.length === 0) {
    throw new Error("The recording contains no valid audio samples.");
  }

  const target = createTarget(targetWord);

  const result = scorer.score(
    samples,
    16000,
    JSON.stringify(target),
    0.5
  );

  if (!result || result.error) {
    throw new Error(
      result?.error || "Pronunciada could not assess this recording."
    );
  }

  const rawScore = result.prob ?? result.words?.[0]?.prob;
  const probability = Number(rawScore);

  if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
    throw new Error("Pronunciada did not return a valid pronunciation score.");
  }

  return {
    ...result,
    prob: probability
  };
}

export function cleanupPronunciada() {
  if (scorer) {
    scorer.free();
    scorer = null;
  }

  initializationPromise = null;
}
