// Fastest Bulk IBAN Checksum Validator: ISO 13616 mod-97 in Node.
// Spaces are stripped and letters uppercased first; the first four
// characters move to the end, A-Z become 10-35, and the result must
// be 1 mod 97. The remainder folds digit by digit, so thousands of
// lines cost one pass with no big-integer allocation.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Verified against kit samples including spaced IBANs.
function verdict(raw: string): string {
  const s = raw.replace(/ /g, '').toUpperCase();
  const cc = /^[A-Z]{2}/.test(s) ? s.slice(0, 2) : 'XX';
  if (s.length < 15 || s.length > 34 || !/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s)) {
    return cc + ' INVALID';
  }
  const moved = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (let i = 0; i < moved.length; i++) {
    const code = moved.charCodeAt(i);
    if (code >= 65) {
      // Letter: two digits, 10..35, folded one at a time.
      const v = code - 55;
      rem = (rem * 10 + Math.floor(v / 10)) % 97;
      rem = (rem * 10 + (v % 10)) % 97;
    } else {
      rem = (rem * 10 + (code - 48)) % 97;
    }
  }
  return cc + (rem === 1 ? ' VALID' : ' INVALID');
}

// One verdict line per input line, trailing newline preserved.
function run(text: string): string {
  const lines = text.split('\n');
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.map(verdict).join('\n') + (lines.length ? '\n' : '');
}

if (existsSync('/input')) {
  const names = readdirSync('/input').filter((f) => f.endsWith('.in')).sort();
  if (names.length) {
    const name = names[0];
    mkdirSync('/output', { recursive: true });
    writeFileSync(
      join('/output', name.slice(0, -3) + '.out'),
      run(readFileSync(join('/input', name), 'utf8')),
      'utf8',
    );
    process.exit(0);
  }
}

// Local testing path: validate stdin to stdout.
let data = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { data += chunk; });
process.stdin.on('end', () => process.stdout.write(run(data)));
