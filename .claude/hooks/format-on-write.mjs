// Пост-хук Claude Code (PostToolUse на Write|Edit): после каждой правки
// .ts/.tsx-файла прогоняет eslint --fix и prettier --write по этому файлу.
// Хук никогда не блокирует работу: любые ошибки инструментов глотаются,
// выход всегда 0 (неисправимые lint-ошибки всплывут на npm run lint).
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
    // eslint выходит с кодом 1, если остались неисправимые ошибки — не повод падать
  }
};

run(`npx eslint --fix "${file}"`);
run(`npx prettier --write "${file}"`);
