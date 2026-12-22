// 依題目裡的 kssRow 下載 KSS 真人音檔到 public/audio/listening/
// 用法（在 topik-exam 專案根目錄）：node scripts/fetch-listening-audio.mjs
// 需要 Node 18 以上；音檔來自 Hugging Face 上的 Bingsu/KSS_Dataset（CC BY-NC-SA 4.0）。
import { mkdir, writeFile, readFile } from 'node:fs/promises';

const files = ['src/data/questions_listening_topik1.ts', 'src/data/questions_listening_topik2.ts'];
const outDir = 'public/audio/listening';
const API = 'https://datasets-server.huggingface.co/rows?dataset=Bingsu/KSS_Dataset&config=default&split=train';

const jobs = [];
for (const f of files) {
  const src = await readFile(f, 'utf8');
  // audio('l1-01', 77, '...')  或  audio('l2-09', [6035, 6034], '...')
  for (const m of src.matchAll(/audio\('([\w-]+)',\s*(\[[\d,\s]+\]|\d+),\s*'([^']*)'\)/g)) {
    const rows = JSON.parse(m[2].startsWith('[') ? m[2] : `[${m[2]}]`);
    const texts = m[3].split(' / ');
    rows.forEach((row, i) => {
      const name = rows.length === 1 ? `${m[1]}.wav` : `${m[1]}-${i + 1}.wav`;
      jobs.push({ name, row, text: texts[i] ?? texts[0] });
    });
  }
}

await mkdir(outDir, { recursive: true });
for (const j of jobs) {
  const res = await fetch(`${API}&offset=${j.row}&length=1`);
  if (!res.ok) throw new Error(`row ${j.row}: HTTP ${res.status}`);
  const data = await res.json();
  const r = data.rows[0].row;
  const script = (r.original_script ?? '').trim();
  if (j.text && script !== j.text.trim()) {
    console.warn(`⚠ ${j.name}: 逐字稿不符（第 ${j.row} 列是「${script}」），已跳過`);
    continue;
  }
  const url = r.audio[0].src;
  const wav = Buffer.from(await (await fetch(url)).arrayBuffer());
  await writeFile(`${outDir}/${j.name}`, wav);
  console.log(`✓ ${j.name}  (KSS row ${j.row}, ${(wav.length / 1024).toFixed(0)} KB)`);
}
await writeFile(`${outDir}/LICENSE.txt`,
  'Audio: KSS Dataset by Kyubyong Park (2018), CC BY-NC-SA 4.0\n' +
  'https://huggingface.co/datasets/Bingsu/KSS_Dataset\n' +
  'https://creativecommons.org/licenses/by-nc-sa/4.0/\n' +
  'Non-commercial use only. Clips are unmodified single utterances.\n');
console.log(`完成：${jobs.length} 段`);
