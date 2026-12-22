import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import AdmZip from "adm-zip";

const root = process.cwd();
const html = fs.readFileSync(path.join(root, "animation-lab.html"));
const server = http.createServer((req, res) => {
  if (req.url === "/" || req.url === "/animation-lab.html") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }
  res.writeHead(404).end("Not found");
});
await new Promise(resolve => server.listen(4173, "127.0.0.1", resolve));

let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("http://127.0.0.1:4173/animation-lab.html");
  await page.locator("#sheetFile").setInputFiles({
    name: "combined-8x8.png",
    mimeType: "image/png",
    buffer: await makePng(page, 64, 64, 8, 8)
  });
  await page.locator("#slice").click();
  await page.waitForFunction(() => document.querySelectorAll("#frames .frame").length === 64);
  assert.match(await page.locator("#status").textContent(), /Sliced 64 frames into 8 animations/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true,
    "mobile viewport should not have horizontal overflow");

  await page.locator("#play").click();
  await page.waitForTimeout(250);
  await page.locator("#stop").click();
  const combinedExport = await exportAndInspect(page, "combined");

  const strips = [];
  for (let row = 0; row < 8; row++) {
    strips.push({
      name: `direction-${row + 1}.png`,
      mimeType: "image/png",
      buffer: await makePng(page, 64, 8, 8, 1, row)
    });
  }
  await page.locator("#sheetFile").setInputFiles(strips);
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Combined 8 directional strips"));
  await page.locator("#slice").click();
  await page.waitForFunction(() => document.querySelectorAll("#frames .frame").length === 64);
  assert.match(await page.locator("#status").textContent(), /Sliced 64 frames into 8 animations/);
  const stripExport = await exportAndInspect(page, "strips");
  assert.deepEqual(pageErrors, [], "browser must not report uncaught JavaScript errors");
  console.log(JSON.stringify({ result: "PASS", combinedExport, stripExport, pageErrors }, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

async function makePng(page, width, height, cols, rows, rowOffset = 0) {
  const dataUrl = await page.evaluate(({ width, height, cols, rows, rowOffset }) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);
    const cellW = width / cols;
    const cellH = height / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        ctx.fillStyle = `hsl(${(x * 37 + (y + rowOffset) * 29) % 360} 80% 55%)`;
        ctx.fillRect(x * cellW + 1, y * cellH + 1, cellW - 2, cellH - 2);
      }
    }
    return canvas.toDataURL("image/png");
  }, { width, height, cols, rows, rowOffset });
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

async function exportAndInspect(page, label) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export").click()
  ]);
  const zipPath = await download.path();
  assert.ok(zipPath, "export should produce a downloadable ZIP");
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries().map(entry => entry.entryName);
  const pngs = entries.filter(name => name.endsWith(".png"));
  assert.equal(pngs.length, 64, `${label}: expected 64 transparent frame PNGs`);
  assert.ok(entries.includes("SpritefyExport/SpriteFrames.tres"));
  assert.ok(entries.includes("SpritefyExport/SpritefyCharacter.tscn"));
  assert.ok(entries.includes("SpritefyExport/spritefy_character.gd"));
  assert.ok(entries.includes("SpritefyExport/manifest.json"));
  const manifest = JSON.parse(zip.readAsText("SpritefyExport/manifest.json"));
  assert.equal(manifest.animations.length, 8);
  assert.ok(manifest.animations.every(animation => animation.frame_count === 8));
  const resource = zip.readAsText("SpritefyExport/SpriteFrames.tres");
  assert.match(resource, /type="SpriteFrames"/);
  assert.match(resource, /"name": &"walk_south"/);
  const scene = zip.readAsText("SpritefyExport/SpritefyCharacter.tscn");
  assert.match(scene, /type="AnimatedSprite2D"/);
  const script = zip.readAsText("SpritefyExport/spritefy_character.gd");
  assert.match(script, /func play_directional/);
  return { label, pngCount: pngs.length, animationCount: manifest.animations.length, scene: true, controller: true };
}
