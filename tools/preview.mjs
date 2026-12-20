import { networkInterfaces } from 'node:os';
import { createServer } from 'vite';
import QRCode from 'qrcode';

const phone = process.argv.includes('--phone');
const parts = process.argv.includes('--parts');
const sound = process.argv.includes('--sound');
const room = '/lab/sound/near/' + (process.argv.includes('--fourth') ? '?round=4' : process.argv.includes('--third') ? '?round=3' : process.argv.includes('--second') ? '?round=2' : '');
const finish = process.argv.includes('--finish');
const mix = finish || process.argv.includes('--mix');
const cover = mix || process.argv.includes('--cover');
const home = cover || process.argv.includes('--home');
const relief = home || process.argv.includes('--relief');
const quiet = relief || process.argv.includes('--quiet');
const desk = quiet || process.argv.includes('--desk');
const controls = desk || process.argv.includes('--controls');
const refine = controls || process.argv.includes('--refine');
const machine = refine || process.argv.includes('--machine');
const lab = parts || sound || machine || process.argv.includes('--lab');
const testLab = lab && process.argv.includes('--test');
const path = parts ? '/lab/parts/' : sound ? room : finish ? '/lab/machine/cover/?tools=1&preset=e2' : mix ? '/lab/machine/cover/?tools=1&preset=d2' : cover ? '/lab/machine/cover/' : home ? '/lab/machine/home/' : relief ? '/lab/machine/relief/' : quiet ? '/lab/machine/quiet/' : desk ? '/lab/machine/desk/?method=slot' : controls ? '/lab/machine/controls/' : refine ? '/lab/machine/refine/' : machine ? '/lab/machine/' : lab ? '/lab/' : '/';
const addresses = Object.entries(networkInterfaces())
  .filter(([name]) => /^en\d+$/.test(name))
  .sort(([a], [b]) => a.localeCompare(b))
  .flatMap(([, configs]) => configs)
  .filter(({ internal, family, address }) =>
    !internal && family === 'IPv4' && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address))
  .map(({ address }) => address);

const host = phone ? (process.env.PHONE_IP || addresses[0]) : '127.0.0.1';
if (phone && !addresses.includes(host)) {
  console.error('找不到可用的區網位置。請連上可信任的 Wi-Fi，或用 npm run dev 在本機預覽。');
  process.exit(1);
}

const server = await createServer({
  // Use the same pinned modules as the mobile builds, even when restarting
  // the phone disconnects the Mac from its hotspot. Keep production intact.
  plugins: lab ? [{
    name: 'lab-offline-modules',
    transformIndexHtml() {
      const imports = {
        'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js': '/node_modules/three/build/three.module.js',
        'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js': '/node_modules/cannon-es/dist/cannon-es.js',
      };
      return [{ tag: 'script', attrs: { type: 'importmap' }, children: JSON.stringify({ imports }), injectTo: 'head-prepend' }];
    },
  }] : [],
  cacheDir: sound ? 'node_modules/.vite-sound-desk' : testLab ? 'node_modules/.vite-lab-test' : lab ? 'node_modules/.vite-lab' : undefined,
  server: {
    host, port: testLab ? 4183 : (parts ? 5195 : sound ? 5193 : lab ? 5183 : 5173) + Number(phone),
    strictPort: testLab,
    open: process.argv.includes('--open') ? path : false,
  },
  optimizeDeps: { entries: [parts ? 'lab/parts/index.html' : lab ? 'lab/index.html' : 'index.html'] },
});
await server.listen();
const url = 'http://' + host + ':' + server.httpServer.address().port + path;
console.log('\n' + (phone ? '手機預覽 · 請用同一個 Wi-Fi 掃碼' : '本機預覽') + '\n' + url);
if (phone) {
  console.log(await QRCode.toString(url, { type: 'terminal', small: true }));
  console.log('此區網可存取開發伺服器，請只在信任的網路上使用。');
}
console.log('按 Control + C 停止預覽。');
