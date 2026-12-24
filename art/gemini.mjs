/**
 * npm run art:gemini -- <sheet> [<sheet>…]   (or --all for every sheet that is not in art/gemini yet)
 *
 * Sends the style picture, the guide and the prompt to the Gemini API and saves art/gemini/<sheet>.png.
 * Every picture is billed to the owner of GEMINI_API_KEY, so nothing is ever retried automatically.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SHEETS, layout, prompt } from './sheets.mjs';

const here = import.meta.dirname, model = process.env.GEMINI_MODEL ?? 'gemini-3-pro-image';
const args = process.argv.slice(2), dest = (id) => path.join(here, 'gemini', `${id}.png`);
const todo = args.includes('--all') ? Object.keys(SHEETS).filter((id) => !fs.existsSync(dest(id))) : args;
if (!todo.length) { console.log(`Name one or more sheets, or --all:\n${Object.keys(SHEETS).join(' ')}`); process.exit(); }
const unknown = todo.filter((id) => !SHEETS[id]);
if (unknown.length) { console.error(`no such sheet: ${unknown.join(', ')}`); process.exit(1); }
if (!process.env.GEMINI_API_KEY) { console.error('Set GEMINI_API_KEY first.'); process.exit(1); }
fs.mkdirSync(path.join(here, 'gemini'), { recursive: true });

const file = (p, mimeType) => ({ inlineData: { mimeType, data: fs.readFileSync(path.join(here, p)).toString('base64') } });
async function paint(id) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [file('style.jpg', 'image/jpeg'), file(`guides/${id}.jpg`, 'image/jpeg'), { text: prompt(id) }] }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: layout(id).ratio, imageSize: '2K' } },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${body.error?.message ?? ''}`);
  const image = body.candidates?.[0]?.content?.parts?.findLast((p) => p.inlineData && !p.thought);
  if (!image) throw new Error(`no picture came back (${body.candidates?.[0]?.finishReason ?? body.promptFeedback?.blockReason ?? 'unknown'})`);
  fs.writeFileSync(dest(id), Buffer.from(image.inlineData.data, 'base64'));
  console.log(`painted ${id}`);
}
const queue = [...todo];
let failed = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  while (queue.length) { const id = queue.shift(); await paint(id).catch((e) => { failed += 1; console.error(`${id}: ${e.message}`); }); }
}));
process.exit(failed ? 1 : 0);
