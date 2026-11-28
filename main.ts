import fs from 'node:fs';
import { run } from './solve.js';

const cases = JSON.parse(fs.readFileSync('/input/cases.json', 'utf8'));
const answers = new Array(cases.length);
for (let i = 0; i < cases.length; i++) {
  answers[i] = run(cases[i].input);
}
fs.writeFileSync('/output/answers.json', JSON.stringify(answers));
