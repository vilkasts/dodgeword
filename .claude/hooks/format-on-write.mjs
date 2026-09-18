// Claude Code post-hook (PostToolUse on Write|Edit): after every edit of a
// .ts/.tsx file, runs eslint --fix and prettier --write on that file.
// The hook never blocks work: all tool errors are swallowed, exit code is
// always 0 (unfixable lint errors will surface via npm run lint).
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let file = '';
try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  file = input?.tool_response?.filePath ?? input?.tool_input?.file_path ?? '';
} catch {
  process.exit(0);
}

if (!/\.(ts|tsx)$/i.test(file)) process.exit(0);

const run = (cmd) => {
  try {
    execSync(cmd, { stdio: 'ignore' });
  } catch {
    // eslint exits with code 1 when unfixable errors remain — not a reason to fail
  }
};

run(`npx eslint --fix "${file}"`);
run(`npx prettier --write "${file}"`);
