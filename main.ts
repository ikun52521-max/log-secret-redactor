// Log secret redactor: mask API keys, email addresses and card numbers.
//
// The brief fixes both the patterns and the order they are applied in:
// keys first, then emails on the text with keys already replaced, then
// cards on the text with both replaced. Each pattern is a JavaScript
// regular expression applied to the whole text with the g flag, so the
// faithful implementation is three replace passes over the decoded
// input. Working on the decoded string (rather than bytes or chunks)
// keeps multi-byte UTF-8 characters intact wherever they fall, and
// writing the result back as UTF-8 reproduces every untouched byte:
// line endings, CR characters and trailing spaces included.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Grading mounts the single test case at /input/<id>.in and expects the
// answer at /output/<id>.out. grade-local's process driver instead
// hands over real directories through these environment variables.
const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const name = readdirSync(inputDir).find((entry) => entry.endsWith('.in'));
const text = readFileSync(`${inputDir}/${name}`, 'utf8');

const redacted = text
  .replace(/(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]')
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
  .replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');

writeFileSync(`${outputDir}/${name.slice(0, -3)}.out`, redacted);
