import {speechReady} from './speech-profile.mjs';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:net';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createBackend} from '../../backend/server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const python = fileURLToPath(new URL('../../.speech-venv/Scripts/python.exe', import.meta.url));
const hasLocalStt = process.env.DISABLE_LOCAL_AI !== '1' && existsSync(python) && existsSync(speechReady);
const ports = hasLocalStt ? [4180, 4181] : [4180];

for (const port of ports) {
  await new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', () => reject(Error('Cong ' + port + ' dang duoc su dung. Dong cua so chay cu truoc.')));
    probe.listen(port, '127.0.0.1', () => probe.close(resolve));
  });
}

if (hasLocalStt) {
  process.env.VU_VOICE_KEY = randomBytes(32).toString('hex');
}

const app = await createBackend();
app.server.on('error', e => {
  console.error(e.message);
  process.exit(1);
});
await new Promise(resolve => app.server.listen(4180, '127.0.0.1', resolve));
console.log('Dashboard Doanh thu + Vu Voice + OCR Local (1 trang duy nhat): http://127.0.0.1:4180/');
process.once('exit', () => app.db.close());

if (hasLocalStt) {
  const child = spawn(python, ['scripts/runtime/speech-server.py'], {
    cwd: root,
    env: process.env,
    stdio: ['ignore', 'inherit', 'inherit'],
    windowsHide: true
  });
  child.on('error', e => console.error('Khong khoi dong duoc PhoWhisper offline:', e.message));
  process.on('exit', () => child.kill());
  process.on('SIGINT', () => process.exit(0));
  process.on('SIGTERM', () => process.exit(0));
} else {
  console.log('Che do nhe cho may van phong (khong can GPU): Vu Voice dung Cloud Voice-Only ngay tren http://127.0.0.1:4180/.');
}
