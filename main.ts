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
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Grading mounts the single test case at /input/<id>.in and expects the
// answer at /output/<id>.out. grade-local's process driver instead
// hands over real directories through these environment variables.
const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Pick the input deterministically: only regular files whose name has a
// non-empty stem before ".in" qualify (a stray directory or a bare
// ".in" file is not a test case), and sorting makes the choice stable
// across filesystems instead of depending on directory order. Failing
// loudly with the directory named beats a cryptic ENOENT on a path
// built from `undefined` when no case is mounted.
const candidates = readdirSync(inputDir, { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isFile() && entry.name.length > 3 && entry.name.endsWith('.in'),
  )
  .map((entry) => entry.name)
  .sort();
if (candidates.length === 0) {
  throw new Error(`no <id>.in test case found in ${inputDir}`);
}
const name = candidates[0];

const text = readFileSync(join(inputDir, name), 'utf8');

const redacted = text
  .replace(/(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]')
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
  .replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');

// The output directory is normally mounted ready-made, but create it
// if a local driver hands over a path that does not exist yet.
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, `${name.slice(0, -3)}.out`), redacted, 'utf8');
