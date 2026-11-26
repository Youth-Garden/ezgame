import vocabDatasetRaw from "@/shared/data/vocab-dataset.json";

export interface VocabQuestion {
  id: string;
  word: string;
  partOfSpeech: string;
  prompt: string; // Vietnamese meaning
  options: string[]; // 4 options
  correctIndex: number;
}

interface VocabRawItem {
  w: string;
  p: string;
  m: string;
}

const vocabDataset: VocabRawItem[] = vocabDatasetRaw as VocabRawItem[];

/**
 * Dynamically generate a fresh set of randomized quiz questions from the 62,000+ words dictionary dataset.
 * Every match gets a unique selection of questions and shuffled choices!
 */
export function generateRandomVocabQuestions(
  count: number = 8,
): VocabQuestion[] {
  const selectedQuestions: VocabQuestion[] = [];
  const usedWordIndices = new Set<number>();
  const datasetLength = vocabDataset.length;

  if (datasetLength === 0) {
    return [];
  }

  let safetyCounter = 0;
  while (selectedQuestions.length < count && safetyCounter < count * 50) {
    safetyCounter++;
    const targetIdx = Math.floor(Math.random() * datasetLength);
    if (usedWordIndices.has(targetIdx)) continue;
    usedWordIndices.add(targetIdx);

    const target = vocabDataset[targetIdx];
    const distractorMeanings: string[] = [];
    const usedDistractorMeanings = new Set<string>([target.m]);

    let distractorAttempts = 0;
    while (distractorMeanings.length < 3 && distractorAttempts < 50) {
      distractorAttempts++;
      const randIdx = Math.floor(Math.random() * datasetLength);
      const randEntry = vocabDataset[randIdx];
      if (
        !usedDistractorMeanings.has(randEntry.m) &&
        randEntry.m.length >= 2 &&
        randEntry.m.length <= 40
      ) {
        usedDistractorMeanings.add(randEntry.m);
        distractorMeanings.push(randEntry.m);
      }
    }

    if (distractorMeanings.length === 3) {
      const correctPos = Math.floor(Math.random() * 4);
      const options = [...distractorMeanings];
      options.splice(correctPos, 0, target.m);

      selectedQuestions.push({
        id: `vocab_${target.w}_${Date.now()}_${selectedQuestions.length}`,
        word: target.w.charAt(0).toUpperCase() + target.w.slice(1),
        partOfSpeech: target.p,
        prompt: target.m,
        options,
        correctIndex: correctPos,
      });
    }
  }

  return selectedQuestions;
}

/**
 * Fallback static set for initial load before realtime sync.
 */
export const VOCAB_QUESTION_BANK: VocabQuestion[] =
  generateRandomVocabQuestions(8);
