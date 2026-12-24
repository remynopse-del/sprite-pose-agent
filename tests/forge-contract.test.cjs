const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const pages = [
  'shimeji-forge.html',
  'rig-editor.html',
  'part-mask-editor.html',
  'layer-exporter.html',
  'rig-preview.html',
  'shimeji-pack-exporter.html',
  'angel-cutout-importer.html',
  'angel-workflow.html'
];

test('all Forge page inline scripts parse', () => {
  for (const file of pages) {
    const html = read(file);
    const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
    assert.ok(scripts.length, file + ' should contain a script block');
    for (const script of scripts) {
      assert.doesNotThrow(() => new Function(script), file + ' inline script syntax');
    }
  }
});

test('mask editor exposes protected face and all articulated body segments', () => {
  const html = read('part-mask-editor.html');
  for (const id of ['face','hair','torso','armUpperL','armLowerL','handL','armUpperR','armLowerR','handR','legUpperL','legLowerL','footL','legUpperR','legLowerR','footR']) {
    assert.match(html, new RegExp('id:"' + id + '"'), 'missing mask region ' + id);
  }
  assert.match(html, /id:"face",name:"Face \(protected\)".*protected:true/);
});

test('rig preview maps articulated layers to the correct joints', () => {
  const html = read('rig-preview.html');
  const expected = {
    face: 'head', hair: 'head', torso: 'chest',
    armUpperL: 'shoulderL', armLowerL: 'elbowL', handL: 'wristL',
    armUpperR: 'shoulderR', armLowerR: 'elbowR', handR: 'wristR',
    legUpperL: 'hipL', legLowerL: 'kneeL', footL: 'ankleL',
    legUpperR: 'hipR', legLowerR: 'kneeR', footR: 'ankleR'
  };
  for (const [layer, joint] of Object.entries(expected)) {
    assert.match(html, new RegExp(layer + ':"' + joint + '"'), layer + ' should map to ' + joint);
  }
  assert.match(html, /face layer mapping must remain locked to head/i);
});

test('broad Angel fallback layers use IDs understood by the rig preview', () => {
  const importer = read('angel-cutout-importer.html');
  const rig = read('rig-preview.html');
  for (const id of ['face','torso','armUpperL','armUpperR','legUpperL','legUpperR']) {
    assert.match(importer, new RegExp('id:"' + id + '"'));
    assert.match(rig, new RegExp(id + ':"'));
  }
  for (const obsolete of ['armL','armR','legL','legR']) {
    assert.doesNotMatch(importer, new RegExp('id:"' + obsolete + '"'));
  }
});

test('layer and pack exporters retain expected schemas and Shimeji package paths', () => {
  const layers = read('layer-exporter.html');
  const pack = read('shimeji-pack-exporter.html');
  assert.match(layers, /shimeji-forge-layers\/1/);
  assert.match(pack, /shimeji-forge-layers\/1/);
  assert.match(pack, /shimeji-forge-rig\/1/);
  assert.match(pack, /shimeji-forge-animation\/1/);
  assert.match(pack, /conf\/actions\.xml/);
  assert.match(pack, /conf\/behaviors\.xml/);
  assert.match(pack, /validateGeneratedXml/);
  assert.match(pack, /EXPORT-REPORT\.json/);
  assert.match(pack, /verifyZip/);
  assert.match(pack, /Math\.min\(30,/);
  assert.match(pack, /zipIntegrityCheck/);
});

test('ZIP writer verifies stored entries and rejects corrupted payloads', async () => {
  const html = read('shimeji-pack-exporter.html');
  const script = html.match(/<script[^>]*>([\s\S]*?)<\/script>/i)?.[1];
  assert.ok(script, 'pack exporter inline script should exist');
  const start = script.indexOf('function crc32(bytes)');
  const end = script.indexOf('function canvasBlob(c)');
  assert.ok(start >= 0 && end > start, 'ZIP helper functions should exist');
  const context = vm.createContext({ Blob, TextEncoder, TextDecoder, Uint8Array, DataView });
  vm.runInContext(script.slice(start, end) + '\nglobalThis.__zip = { zip, verifyZip };', context);
  const entries = [
    { name: 'conf/actions.xml', data: new TextEncoder().encode('<Mascot/>') },
    { name: 'img/Angel/idle-001.png', data: new Uint8Array([137,80,78,71,13,10,26,10,1,2,3,4]) },
    { name: 'EXPORT-REPORT.json', data: new TextEncoder().encode('{"ok":true}') }
  ];
  const archive = context.__zip.zip(entries);
  const result = await context.__zip.verifyZip(archive, entries);
  assert.equal(result.ok, true);
  assert.equal(result.entries, entries.length);
  const corrupted = new Uint8Array(await archive.arrayBuffer());
  corrupted[30 + entries[0].name.length] ^= 1;
  await assert.rejects(context.__zip.verifyZip(new Blob([corrupted]), entries));
});

test('Angel workflow links every required build stage', () => {
  const html = read('angel-workflow.html');
  for (const file of ['part-mask-editor.html','layer-exporter.html','rig-editor.html','rig-preview.html','shimeji-pack-exporter.html']) {
    assert.ok(html.includes(file), 'workflow should link ' + file);
  }
  assert.match(html, /Angel master PNG/);
  assert.match(html, /ShimejiStudio2D/);
});
