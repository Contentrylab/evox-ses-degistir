// evoX "Ses Değiştir" eklentisi (T1 / trusted-node).
// Tuşa her basışta Windows'un varsayılan ses çıkışını, ayarlarda adı yazılan iki cihaz arasında değiştirir.
// Cihazlar adla eşleştirilir (büyük/küçük harf duyarsız, adın bir kısmı yeterli), böylece eklenti
// her bilgisayarda ve her evoX sürümünde aynı manifest ile çalışır.
import { execFile } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { EvoxPluginClient } from '@evoxapp/plugin-sdk';
import { createNodeProcessIpcPluginTransport } from '@evoxapp/plugin-sdk/node';

const ACTION_ID = 'ses-degistir';
const run = promisify(execFile);
const helper = join(dirname(fileURLToPath(import.meta.url)), 'bin', 'ses-cihazi.exe');

// manifest.json'daki sdkVersion ile birebir aynı olmalı.
const client = new EvoxPluginClient(createNodeProcessIpcPluginTransport(), { sdkVersion: '0.3.0' });

async function helperCall(...args) {
  const { stdout } = await run(helper, args, { encoding: 'utf8', windowsHide: true, timeout: 5000 });
  return stdout.trim();
}

/** Etkin ses çıkışları: [{ id, name }] */
async function listDevices() {
  const out = await helperCall('list');
  return out.split(/\r?\n/).filter(Boolean).map((line) => {
    const [id, ...rest] = line.split('\t');
    return { id, name: rest.join('\t').trim() };
  });
}

const norm = (s) => String(s || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

/** Ayar metnini cihaza çevirir: önce tam id, sonra tam ad, sonra adın içinde geçen metin. */
function findDevice(devices, query) {
  const q = norm(query);
  if (!q) return null;
  return devices.find((d) => norm(d.id) === q)
    || devices.find((d) => norm(d.name) === q)
    || devices.find((d) => norm(d.name).includes(q))
    || null;
}

// "Kulaklıklar (Arctis Nova 4)" -> "Arctis Nova 4", "Gigabyte M32Q (NVIDIA ...)" -> "Gigabyte M32Q"
function shortName(name = '') {
  const inner = name.match(/^(Kulaklıklar|Kulaklık|Hoparlör|Hoparlörler|Speakers|Headphones|Headset|Kulaklık Seti)\s*\((.+)\)$/i);
  if (inner) return inner[2].trim();
  return name.replace(/\s*\(.*\)\s*$/, '').trim() || name;
}

async function readSettings(event) {
  const fromEvent = event?.payload?.settings;
  if (fromEvent && typeof fromEvent === 'object') return fromEvent;
  const res = await client.getSettings(event.context.bindingInstanceId);
  if (res && typeof res === 'object' && res.settings && typeof res.settings === 'object') return res.settings;
  return res || {};
}

async function showCurrent(contextId) {
  try {
    const [current, devices] = await Promise.all([helperCall('get'), listDevices()]);
    const dev = devices.find((d) => d.id === current);
    await client.setTitle(contextId, shortName(dev?.name || ''));
  } catch { /* başlık gösterilemezse sessiz geç */ }
}

client.on('action.willAppear', async (event) => {
  if (event.context?.actionId !== ACTION_ID) return;
  await showCurrent(event.context.bindingInstanceId);
});

client.on('action.settingsChanged', async (event) => {
  if (event.context?.actionId !== ACTION_ID) return;
  await showCurrent(event.context.bindingInstanceId);
});

client.on('action.keyDown', async (event) => {
  if (event.context?.actionId !== ACTION_ID) return;
  const ctx = event.context.bindingInstanceId;
  try {
    const settings = await readSettings(event);
    const devices = await listDevices();
    const a = findDevice(devices, settings.deviceA);
    const b = findDevice(devices, settings.deviceB);
    if (!a || !b) {
      await client.setTitle(ctx, !settings.deviceA || !settings.deviceB ? 'Cihaz yaz' : `${!a ? '1' : '2'}. bulunamadı`);
      await client.showError(ctx);
      return;
    }
    const current = await helperCall('get');
    const target = current === a.id ? b : a;
    await helperCall('set', target.id);
    await client.setTitle(ctx, shortName(target.name));
    await client.showSuccess(ctx);
  } catch (error) {
    console.error('[ses-degistir]', error?.message || error);
    await client.showError(ctx).catch(() => {});
  }
});

await client.start();
