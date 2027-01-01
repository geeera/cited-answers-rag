const STOP_WORDS = new Set(
  'a an and are as at be bring by can do does for from get how i if in is it me my of on or the there to was what when where which will with you your have has long much many'.split(' '),
);

/** Words that visitors use and the documents do not. */
const SYNONYMS: Readonly<Record<string, string>> = {
  bike: 'bicycle', cycle: 'bicycle', pet: 'animal', suitcase: 'bag', baggage: 'luggage', kid: 'child', children: 'child',
  delay: 'late', cancel: 'refund', return: 'refund', reschedul: 'change', charg: 'socket', wifi: 'internet', meal: 'food',
  restaurant: 'dining', noise: 'quiet', shower: 'shower', money: 'refund',
};

/** Light suffix stripping. It only has to be consistent between a question and a document. */
function stem(word: string): string {
  if (word.length <= 3) return word;
  return word.replace(/(?:ies)$/, 'y').replace(/(?:ing|ed|es|s)$/, '').replace(/e$/, '');
}

const stemmedSynonyms = new Map(Object.entries(SYNONYMS).map(([from, to]) => [stem(from), stem(to)]));

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((word) => !STOP_WORDS.has(word))
    .map((word) => {
      const base = stem(word);
      return stemmedSynonyms.get(base) ?? base;
    });
}
