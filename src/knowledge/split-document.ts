export interface SourceDocument {
  readonly id: string;
  readonly title: string;
  readonly body: string;
}

export interface Passage {
  readonly id: string;
  readonly documentTitle: string;
  readonly heading: string;
  readonly text: string;
}

/** One passage per heading: short enough to quote, long enough to keep its conditions together. */
export function splitDocument({ id, title, body }: SourceDocument): Passage[] {
  return body
    .split(/^# /m)
    .filter((section) => section.trim() !== '')
    .map((section, index) => {
      const lineEnd = section.indexOf('\n');
      const text = lineEnd < 0 ? '' : section.slice(lineEnd + 1).trim();
      if (text === '') throw new Error(`Section ${index + 1} of "${id}" has no text`);
      return { id: `${id}-${index + 1}`, documentTitle: title, heading: section.slice(0, lineEnd).trim(), text };
    });
}
