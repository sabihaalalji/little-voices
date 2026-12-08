
let scorer = null;
let appleTarget = null;

async function loadBytes(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Could not load ${url}`);
  }

  return new Uint8Array(await response.arrayBuffer());
}

export async function initializePronunciada() {
  if (scorer && appleTarget) {
    return;
  }

  await window.pronunciadaReady;

  const [model, bundle, target] = await Promise.all([
    loadBytes("/pronunciada/models/model.onnx"),
    loadBytes("/pronunciada/models/pronunciada-en.bin"),
    fetch("/pronunciada/targets/apple.target.json").then((response) => {
      if (!response.ok) {
        throw new Error("Could not load Apple pronunciation target");
      }

      return response.json();
    }),
  ]);

  scorer = window.createPronunciationScorer(
    window.Module,
    model,
    bundle
  );

  appleTarget = target;
}

export function assessPronunciation(samples) {
  if (!scorer || !appleTarget) {
    throw new Error("Pronunciada has not been initialized");
  }

  return scorer.score(
    samples,
    16000,
    JSON.stringify(appleTarget),
    0.5
  );
}

export function cleanupPronunciada() {
  if (scorer) {
    scorer.free();
    scorer = null;
  }
}
