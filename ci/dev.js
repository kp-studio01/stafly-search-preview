// dev.js: the hands and eyes of the tests. A real Android (an emulator) is tapped like a finger taps it (adb),
// the page inside the app is asked what it sees (the page engine's own debugging door), and the screen is photographed.
'use strict';
const { execSync, spawn } = require('child_process'), fs = require('fs'), http = require('http');
const WebSocket = require('ws'), { PNG } = require('pngjs'), jpeg = require('jpeg-js');

const NAME = process.argv[2] || 'phone';
const OUT = 'out/' + NAME; fs.mkdirSync(OUT, { recursive: true });
const PKG = 'com.stafly.app', ACT = PKG + '/.MainActivity';
const LINES = [];
let LOST = '';                                /* why the test phone no longer answers, once it does not (see below) */
const say = (s) => { if (LOST && /^\s*BAD /.test(s)) s = s.replace('BAD', 'so ') + '  [the test phone itself had fallen over by then]';
  LINES.push(s); console.log(s); fs.writeFileSync(OUT + '/report.txt', LINES.join('\n') + '\n'); };
const check = (ok, words) => { say(`  ${ok ? 'ok ' : 'BAD'} ${words}`); return !!ok; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* The test phone is an emulator, and an emulator can fall over or freeze by itself. That is not the app. Once it no longer
   answers, nothing more is asked of it (every call fails at once) until walk.js has started it again. */
const GONE = /device .*not found|no devices|device offline|device still|cannot connect|connection reset|protocol fault|error: closed/i;
const tell = (e) => String(e.stderr || '') + ' ' + String(e.message || ''), silent = (e) => !!e.signal || e.code === 'ETIMEDOUT';
function there() { for (let i = 0; i < 3; i++) { try { if (execSync('adb shell echo here', { encoding: 'utf8', timeout: 12000, stdio: ['ignore', 'pipe', 'pipe'] }).trim() === 'here') return true; } catch (_) {} try { execSync('sleep 2'); } catch (_) {} } return false; }
function lost(why) { if (!LOST && !there()) { LOST = String(why).trim().split('\n').pop().slice(0, 110) || 'no answer'; say(`  !! the test phone itself no longer answers (${LOST})`); } return !!LOST; }
const gone = () => LOST;
const adb = (c, o = {}) => { if (LOST) throw new Error('the test phone is gone');
  try { return execSync('adb ' + c, { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'], ...o }); }
  catch (e) { if (silent(e) || GONE.test(tell(e))) lost(silent(e) ? 'no answer to "adb ' + c.slice(0, 60) + '"' : String(e.stderr || e.message)); throw e; } };
const soft = (c, o) => { try { return adb(c, o).trim(); } catch (e) { return 'ERR ' + String(e.stderr || e.message).trim().split('\n').pop(); } };
const shell = (c) => soft('shell ' + JSON.stringify(c));          /* one line for the phone's own shell */

/* ---- what the app says (a test build writes down what it does) ---- */
const logs = () => soft('logcat -d -v time -s StaflyShell:V').split('\n').filter((l) => l.includes('StaflyShell'));
const logWords = (l) => l.replace(/^.*?StaflyShell\s*(\(\s*\d+\))?:\s?/, '');
const lastLog = (re) => { const all = logs().map(logWords).filter((l) => re.test(l)); return all.length ? all[all.length - 1] : ''; };
const logTime = (l) => { const m = l.match(/(\d\d):(\d\d):(\d\d)\.(\d\d\d)/); return m ? ((+m[1] * 60 + +m[2]) * 60 + +m[3]) * 1000 + +m[4] : 0; };
/* what fell over: our app (its own code) or the page engine that works for it. Other apps of the phone are left out */
const crashes = () => { const L = soft('logcat -d -v brief -s AndroidRuntime:E DEBUG:F libc:F').split('\n'), pids = new Set(), ours = /com\.stafly|webview|sandboxed_process|CrRendererMain/, out = []; let mine = false;
  for (const l of L) { const m = l.match(/^E\/AndroidRuntime\(\s*(\d+)\): Process: (\S+)/); if (m && m[2].startsWith(PKG)) pids.add(m[1]); }
  for (const l of L) { const m = l.match(/^E\/AndroidRuntime\(\s*(\d+)\)/);
    if (m) { if (pids.has(m[1]) && /FATAL|Process: |Exception|Error|Caused by|at com\.stafly/.test(l)) out.push(l.trim()); continue; }
    if (/Fatal signal/.test(l)) { if (ours.test(l)) out.push(l.trim()); continue; }
    if (/\*\*\* \*\*\* \*\*\*/.test(l)) { mine = false; continue; }
    if (/>>> .* <<</.test(l)) { mine = ours.test(l); if (mine) out.push(l.trim()); continue; }
    if (mine && /Abort message|signal \d+ \(|#0[0-3] pc/.test(l)) out.push(l.trim()); }
  return out.slice(0, 16); };
/* what the phone did to the app when it is gone: closed for memory, fallen over, or nothing */
const fate = () => { const out = [], info = shell(`dumpsys activity exit-info ${PKG} 2>/dev/null | grep -E "reason=|description=" | head -4`);
  if (info && !/^ERR/.test(info)) out.push(info.split('\n').map((x) => x.trim().replace(/\s+/g, ' ')).join(' ; ').slice(0, 420));
  const am = soft('logcat -d -v time -b system -b main -s ActivityManager:I lowmemorykiller:I lmkd:I').split('\n').filter((l) => l.includes(PKG) && /died|[Kk]ill|crash/.test(l)).slice(-4);
  if (am.length) out.push(am.map((l) => l.replace(/^\d\d-\d\d /, '').replace(/\s+/g, ' ')).join(' | ').slice(0, 700)); return out.join(' || ') || 'the phone noted nothing'; };

/* ---- the screen ---- */
const size = () => { const all = soft('shell wm size'), m = (all.match(/Override size: (\d+)x(\d+)/) || all.match(/Physical size: (\d+)x(\d+)/)); return [+m[1], +m[2]]; };
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
function grab() { if (LOST) throw new Error('the test phone is gone'); let png;
  try { png = execSync('adb exec-out screencap -p', { maxBuffer: 1 << 28, timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { if (silent(e) || GONE.test(tell(e))) lost(silent(e) ? 'no picture of the screen came' : String(e.stderr || e.message)); throw new Error('no picture of the screen: ' + (String(e.stderr || '').trim().split('\n').pop() || String(e.message).split('\n')[0])); }
  return PNG.sync.read(png); }
const at = (img, x, y) => { x = Math.max(0, Math.min(img.width - 1, Math.round(x))); y = Math.max(0, Math.min(img.height - 1, Math.round(y))); const i = (img.width * y + x) << 2; return [img.data[i], img.data[i + 1], img.data[i + 2]]; };
const near = (a, b, d = 6) => Math.abs(a[0] - b[0]) <= d && Math.abs(a[1] - b[1]) <= d && Math.abs(a[2] - b[2]) <= d;
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/* the rows of one column that have a colour: [first, last] or null */
function rows(img, x, colour, d = 8) { let a = -1, b = -1; for (let y = 0; y < img.height; y++) if (near(at(img, x, y), colour, d)) { if (a < 0) a = y; b = y; } return a < 0 ? null : [a, b]; }
function half(img) { const w = img.width >> 1, h = img.height >> 1, out = Buffer.alloc(w * h * 4), d = img.data, W = img.width;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y * 2) * W + x * 2) << 2, j = i + 4, k = i + (W << 2), l = k + 4, o = (y * w + x) << 2;
    out[o] = (d[i] + d[j] + d[k] + d[l]) >> 2; out[o + 1] = (d[i + 1] + d[j + 1] + d[k + 1] + d[l + 1]) >> 2; out[o + 2] = (d[i + 2] + d[j + 2] + d[k + 2] + d[l + 2]) >> 2; out[o + 3] = 255; }
  return { data: out, width: w, height: h }; }
/* a picture of the screen, kept as a file (half size unless `full`) */
function keep(img, name, o = {}) { const k = o.full ? img : half(img); fs.writeFileSync(`${OUT}/${name}.jpg`, jpeg.encode({ data: k.data, width: k.width, height: k.height }, o.full ? 82 : 70).data); return img; }
function shot(name, o = {}) { let img; try { img = grab(); } catch (e) { say(`  no picture ${name}: ${String(e.message).split('\n')[0]}`); return null; } return keep(img, name, o); }
/* how much of the screen differs between two pictures (0..1), looked at on a grid of points */
function differs(a, b) { if (!a || !b || a.width !== b.width || a.height !== b.height) return 1; let n = 0, d = 0; for (let y = 0.04; y < 1; y += 0.04) for (let x = 0.05; x < 1; x += 0.075) { n++; if (!near(at(a, a.width * x, a.height * y), at(b, b.width * x, b.height * y), 10)) d++; } return d / n; }
/* waits until the screen stands still (these phones draw slowly; a picture taken too early shows the page before).
   With `change` it also waits until the screen differs from the picture `before`. Says how far it then is from that picture */
async function settled(before, o = {}) { const t0 = Date.now(), most = o.ms || 12000; let last = null, img = null, ms = 0; await wait(o.first == null ? 900 : o.first);
  while (Date.now() - t0 < most && !LOST) { let now; try { now = grab(); } catch (_) { await wait(500); continue; } img = now;
    const still = !!last && differs(img, last) < 0.012, changed = !before || !o.change || differs(img, before) >= (o.by || 0.02);
    if (still && changed) break; if (!still) ms = Date.now() - t0; last = img; await wait(450); }
  return { img, ms, changed: before && img ? differs(img, before) : 1 }; }
/* a part of a picture, kept as a file at twice its size (to look at small things: the icon) */
function crop(img, name, x0, y0, x1, y1) { x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(img.width, Math.round(x1)); y1 = Math.min(img.height, Math.round(y1)); const w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return; const out = Buffer.alloc(w * 2 * h * 2 * 4);
  for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) { const i = (img.width * (y0 + (y >> 1)) + x0 + (x >> 1)) << 2, o = (y * w * 2 + x) << 2; out[o] = img.data[i]; out[o + 1] = img.data[i + 1]; out[o + 2] = img.data[i + 2]; out[o + 3] = 255; }
  fs.writeFileSync(`${OUT}/${name}.jpg`, jpeg.encode({ data: out, width: w * 2, height: h * 2 }, 88).data); }
function film(name, secs) { const c = spawn('adb', ['shell', 'screenrecord', '--bit-rate', '2500000', '--time-limit', String(secs), '/sdcard/' + name + '.mp4'], { stdio: 'ignore' }), t0 = Date.now();
  return { t0, done: async () => { await new Promise((r) => { c.on('exit', r); setTimeout(r, Math.max(1000, secs * 1000 + 5000 - (Date.now() - t0))); }); await wait(700); soft(`pull /sdcard/${name}.mp4 ${OUT}/${name}.mp4`); soft(`shell rm /sdcard/${name}.mp4`);
    const f = `${OUT}/${name}.mp4`, ok = fs.existsSync(f) && fs.statSync(f).size > 20000; say(`  film ${name}: ${ok ? Math.round(fs.statSync(f).size / 1024) + ' KB' : 'NONE'}`); if (!ok) try { fs.unlinkSync(f); } catch (_) {} return ok; } }; }

/* ---- the test phone itself: what the test computer knows about it, and starting it again after it fell over ---- */
const onHost = (c, ms = 15000) => { try { return execSync(c, { encoding: 'utf8', timeout: ms, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (_) { return ''; } };
/* memory of the test computer, and how much of it the test phone's program holds */
function host() { const mem = onHost("free -m | awk 'NR==2{print $3\" of \"$2\" MB in use\"}'"), emu = onHost("ps -eo rss=,etimes=,comm= | awk '/qemu-syste[m]/{printf \"%d MB, running for %d s\", $1/1024, $2}'");
  return `test computer: ${mem || 'memory unknown'}; the test phone's program: ${emu || 'not running'}`; }
/* the test computer's own notes about a program that was closed for memory or fell over, and what the emulator wrote down about its fall */
function hostNotes() { const k = onHost("sudo -n dmesg 2>/dev/null | grep -iE 'out of memory|oom-kill|killed process|segfault|general protection|traps:|qemu' | tail -n 5").split('\n').map((l) => l.trim().slice(0, 230)).filter(Boolean),
    f = onHost("find /tmp/android-runner -type f -mmin -30 2>/dev/null | grep -iE 'dmp|crash' | head -n 6").split('\n').filter(Boolean);
  return [k.length ? 'its kernel: ' + k.join(' | ') : 'its kernel noted nothing about it', f.length ? 'fresh crash notes of the emulator: ' + f.map((x) => x.replace('/tmp/android-runner/', '')).join(', ') : 'no crash note of the emulator'].join('; '); }
/* starts the test phone again the way the test computer started it (same options, same phone, nothing wiped), and waits until it is up */
async function phoneAgain(log) { const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || '/usr/local/lib/android/sdk', avd = process.env.PHONE_AVD || 'test';
  onHost('adb emu kill', 10000); await wait(1500); onHost("pkill -9 -f 'qemu-syste[m]'; sleep 2; rm -rf \"${ANDROID_AVD_HOME:-$HOME/.android/avd}/" + avd + ".avd\"/*.lock; true"); await wait(1500);
  const fd = fs.openSync(log, 'a'), opts = (process.env.PHONE_OPTS || '-no-window -gpu swiftshader_indirect -no-snapshot -noaudio -no-boot-anim -camera-back emulated -camera-front emulated').split(/\s+/).filter(Boolean);
  let ended = false; const c = spawn(sdk + '/emulator/emulator', ['-port', '5554', '-avd', avd, ...opts], { stdio: ['ignore', fd, fd], detached: true }); c.on('exit', () => { ended = true; }); c.on('error', () => { ended = true; }); c.unref();
  const t0 = Date.now(); let up = false;
  while (Date.now() - t0 < 420000 && !ended) { await wait(3000); if (onHost('adb shell getprop sys.boot_completed', 10000) === '1') { up = true; break; } }
  if (up) { await wait(8000); for (let i = 0; i < 30 && !/package:/.test(onHost('adb shell pm path android', 10000)); i++) await wait(2000); LOST = ''; }
  try { fs.closeSync(fd); } catch (_) {}
  return { up, ended, secs: Math.round((Date.now() - t0) / 1000), last: up ? '' : (() => { try { return fs.readFileSync(log, 'utf8').trim().split('\n').filter((l) => !/queryConfigs|SharedLibrary/.test(l)).slice(-4).join(' | ').slice(0, 500); } catch (_) { return ''; } })() }; }

/* ---- what is on the screen outside the page: the phone's own windows (permission questions, the photo chooser, the camera) ---- */
const un = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/* the old file is taken away first: when the phone cannot give its tree (it says why), the tree of an earlier screen must never be read in its place */
const READS = [];
function ui() { for (let i = 0; i < 4 && !LOST; i++) { const r = shell('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml 2>&1 | head -c 200; echo; cat /sdcard/ui.xml 2>/dev/null; true'); if (r.includes('<node')) {
    return [...r.matchAll(/<node ([^>]*?)\/?>/g)].map((m) => { const a = {}; for (const k of m[1].matchAll(/([\w-]+)="([^"]*)"/g)) a[k[1]] = un(k[2]); const b = (a.bounds || '').match(/\d+/g) || [0, 0, 0, 0];
      return { text: a.text || '', desc: a['content-desc'] || '', id: (a['resource-id'] || '').replace(/^.*:id\//, ''), cls: (a.class || '').split('.').pop(), pkg: a.package || '', click: a.clickable === 'true', checked: a.checked === 'true', selected: a.selected === 'true', focused: a.focused === 'true', b: b.map(Number) }; }); }
    READS.push(r.trim().replace(/\s+/g, ' ').slice(0, 140)); execSync('sleep 1'); }
  return []; }
const uiWords = (nodes) => nodes.filter((n) => n.text || n.desc || (n.click && n.id)).map((n) => `${n.cls}${n.id ? '#' + n.id : ''}${n.text ? ' "' + n.text.slice(0, 40) + '"' : ''}${n.desc ? ' (' + n.desc.slice(0, 40) + ')' : ''}${n.click ? ' *' : ''}${n.checked || n.selected ? ' [chosen]' : ''} [${n.b.join(',')}]`);
const tapXY = (x, y) => soft(`shell input tap ${Math.round(x)} ${Math.round(y)}`);
const tapNode = (n) => tapXY((n.b[0] + n.b[2]) / 2, (n.b[1] + n.b[3]) / 2);
const key = (k) => soft('shell input keyevent ' + k);
const BACK = 4, HOME = 3;
/* what is in front. Two of the phone's own lists say it: its pages (activities) and its windows. The first is asked;
   the second only where the first says nothing (on one Android the windows named the home screen while our app was in front) */
const short = (pkg, cls) => pkg + '/' + cls.replace(pkg, '');
function fronts() { const a = shell('dumpsys activity activities | grep -E "ResumedActivity[=:]|mFocusedActivity[=:]"'), re = (k) => new RegExp(k + '[=:]\\s*ActivityRecord\\{\\S+ \\S+ ([\\w.]+)\\/([\\w.$]+)');
  let m = null; for (const k of ['[tT]opResumedActivity', 'mFocusedActivity', 'ResumedActivity']) { m = a.match(re(k)); if (m) break; }
  const l = shell('dumpsys window | grep -E "mCurrentFocus|mFocusedApp"').split('\n').map((x) => x.trim()), f = l.find((x) => /mCurrentFocus/.test(x) && !/=null/.test(x)) || l[0] || '', w = f.match(/ ([\w.]+)\/([\w.$]+)[ }]/);
  return { act: m ? short(m[1], m[2]) : '', win: w ? short(w[1], w[2]) : f.replace(/^mCurrentFocus=/, '').slice(0, 90) }; }
const front = () => { const f = fronts(); return f.act || f.win; };
const keysShown = () => /mInputShown=true|mDecorViewVisible=true|mWindowVisible=true/.test(shell('dumpsys input_method | grep -E "mInputShown|mDecorViewVisible|mWindowVisible"'));

/* the app's own buttons (its sheet, its notices, "Close" on the payment bar): a test build says where they are */
let MARK = 0;
async function ownTaps() { const mark = 'mark' + (++MARK) + 'x' + (Date.now() % 100000); shell('log -t StaflyShell ' + mark); soft(`shell am start -n ${ACT} --es say taps`); await wait(900);
  const L = logs().map(logWords), from = L.lastIndexOf(mark);
  return L.slice(from + 1).map((l) => l.match(/^tap "(.*)" (-?\d+) (-?\d+) (-?\d+) (-?\d+)$/)).filter(Boolean).map((m) => ({ text: m[1], b: [+m[2], +m[3], +m[4], +m[5]] })); }
async function ownSays(what, re) { const mark = 'mark' + (++MARK) + 'x' + (Date.now() % 100000); shell('log -t StaflyShell ' + mark); soft(`shell am start -n ${ACT} --es say ${what}`); await wait(1200); const L = logs().map(logWords); return L.slice(L.lastIndexOf(mark) + 1).filter((l) => re.test(l)); }
async function tapOwn(words) { const all = await ownTaps(), n = all.find((x) => x.text === words); if (!n) throw new Error(`the app shows no "${words}" (it shows: ${all.map((x) => '"' + x.text + '"').join(', ') || 'nothing'})`); tapNode(n); return n; }

/* ---- the page inside the app ---- */
let CDP = null, MAP = null;
const PORT = 9222;
const getJson = (url) => new Promise((ok, no) => { const q = http.get(url, (s) => { let d = ''; s.on('data', (c) => d += c); s.on('end', () => { try { ok(JSON.parse(d)); } catch (e) { no(new Error('no list of pages: ' + d.slice(0, 80))); } }); }); q.on('error', no); q.setTimeout(5000, () => q.destroy(new Error('the page engine did not answer'))); });
const pid = () => { let p = soft('shell pidof ' + PKG).split(/\s+/)[0]; if (!/^\d+$/.test(p)) { const l = shell('ps -A 2>/dev/null | grep ' + PKG + ' || ps | grep ' + PKG).split('\n').find((x) => x.trim().endsWith(PKG)); p = l ? l.trim().split(/\s+/)[1] : ''; } return /^\d+$/.test(p) ? p : ''; };
async function attach(want, ms = 60000) { const t0 = Date.now(); let why = '';
  if (CDP) { try { CDP.ws.terminate(); } catch (_) {} CDP = null; }
  while (Date.now() - t0 < ms) { if (LOST) throw new Error('the test phone is gone');
    try { const p = pid(), mine = p && shell('cat /proc/net/unix | grep webview_devtools_remote').split('\n').map((l) => (l.match(/@?(webview_devtools_remote_(\d+))/) || [])).find((m) => m[2] === p);
      if (mine) { soft('forward --remove tcp:' + PORT); soft(`forward tcp:${PORT} localabstract:${mine[1]}`);
        const list = await getJson(`http://127.0.0.1:${PORT}/json`), pg = list.find((x) => x.type === 'page' && x.webSocketDebuggerUrl && (!want || x.url.startsWith(want)));
        if (pg) { const ws = new WebSocket(pg.webSocketDebuggerUrl.replace('localhost', '127.0.0.1'), { perMessageDeflate: false });
          await new Promise((ok, no) => { ws.once('open', ok); ws.once('error', no); setTimeout(() => no(new Error('door did not open')), 8000); });
          const c = { ws, id: 0, waits: new Map() }; ws.on('message', (d) => { let m; try { m = JSON.parse(d); } catch (_) { return; } const w = c.waits.get(m.id); if (w) { c.waits.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } }); ws.on('error', () => {}); ws.on('close', () => { if (CDP === c) CDP = null; });
          c.send = (method, params = {}) => new Promise((ok, no) => { const id = ++c.id; c.waits.set(id, [ok, no]); try { ws.send(JSON.stringify({ id, method, params })); } catch (e) { c.waits.delete(id); return no(e); } setTimeout(() => { if (c.waits.delete(id)) { lost('the page did not answer'); no(new Error('the page did not answer (' + method + ')')); } }, 30000); });
          CDP = c; return c; }
        why = 'pages there: ' + list.map((x) => x.url.slice(0, 60)).join(', '); } else why = p ? 'the page engine has no door yet' : 'the app is not running'; } catch (e) { why = String(e.message).split('\n')[0]; }
    await wait(400); }
  throw new Error('could not reach the page: ' + why); }
/* run a function inside the page and get its answer */
async function E(f, ...a) { if (LOST) throw new Error('the test phone is gone'); if (!CDP) await attach(null, 20000);
  const src = typeof f === 'function' ? `(${f.toString()})(${a.map((x) => JSON.stringify(x)).join(',')})` : f;
  const r = await CDP.send('Runtime.evaluate', { expression: `(function(){try{var v=${src};return JSON.stringify(v===undefined?null:v)}catch(e){return JSON.stringify({__err:String(e&&e.message||e)})}})()`, returnByValue: true });
  if (r.exceptionDetails || r.wasThrown) throw new Error('page: ' + JSON.stringify(r.exceptionDetails || r.result).slice(0, 240));
  const v = r.result.value === undefined || r.result.value === null ? null : JSON.parse(r.result.value); if (v && v.__err) throw new Error('page: ' + v.__err); return v; }
async function until(f, ms = 30000, ...a) { const t0 = Date.now(); let last, why = ''; while (Date.now() - t0 < ms) { if (LOST) throw new Error('the test phone is gone'); try { last = await E(f, ...a); if (last) return last; why = ''; } catch (e) { why = e.message; } await wait(300); } throw new Error('waited in vain for ' + (typeof f === 'function' ? f.toString().slice(0, 90) : f) + (why ? ' (' + why + ')' : '')); }
/* where the page stands on the screen: two taps on a clear sheet over it say so */
async function calibrate() { const [W, H] = size();
  await E(function () { var d = document.getElementById('__cal'); if (d) d.remove(); d = document.createElement('div'); d.id = '__cal'; d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483647'; window.__hits = [];
    d.addEventListener('touchstart', function (e) { var t = e.touches[0]; window.__hits.push([t.clientX, t.clientY]); e.preventDefault(); e.stopPropagation(); }, { passive: false, capture: true }); document.documentElement.appendChild(d); return 1; });
  const P = [[Math.round(W * .3), Math.round(H * .32)], [Math.round(W * .7), Math.round(H * .6)]];
  for (const p of P) { tapXY(p[0], p[1]); await wait(450); }
  let hits = null; for (let i = 0; i < 14; i++) { hits = await E('window.__hits'); if (hits && hits.length >= 2) break; await wait(400); }
  await E(function () { var d = document.getElementById('__cal'); if (d) d.remove(); return 1; });
  if (!hits || hits.length < 2) throw new Error('the page felt no finger (' + JSON.stringify(hits) + ')');
  const kx = (P[1][0] - P[0][0]) / (hits[1][0] - hits[0][0]), ky = (P[1][1] - P[0][1]) / (hits[1][1] - hits[0][1]);
  MAP = { kx, ky, ox: P[0][0] - hits[0][0] * kx, oy: P[0][1] - hits[0][1] * ky }; return MAP; }
const where = () => MAP;
async function toScreen(x, y) { const v = await E(function () { var v = window.visualViewport; return v ? [v.offsetLeft, v.offsetTop] : [0, 0]; }); return [MAP.ox + (x - v[0]) * MAP.kx, MAP.oy + (y - v[1]) * MAP.ky]; }
async function tapPage(x, y) { const p = await toScreen(x, y); tapXY(p[0], p[1]); return p; }
/* a finger on a thing of the page */
async function tapSel(sel) { const r = await E(function (s) { var all = [].slice.call(document.querySelectorAll(s)); if (!all.length) return null; var v = window.visualViewport, top = v ? v.offsetTop : 0, high = v ? v.height : innerHeight;
    function box(e) { var b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width, b.height]; }
    function seen(e) { var b = box(e); if (!(b[2] > 0 && b[3] > 0) || b[0] < 0 || b[0] > innerWidth || b[1] < top || b[1] > top + high) return false; var on = document.elementFromPoint(b[0], b[1]); return !!on && (on === e || e.contains(on) || on.contains(e)); }
    var e = all.filter(seen)[0]; if (e) return box(e).concat(1);
    e = all[0]; var b = e.getBoundingClientRect(); if (b.bottom > top + high || b.top < top) e.scrollIntoView(false); return box(e).concat(seen(e) ? 1 : 0); }, sel);
  if (!r) throw new Error('not on the page: ' + sel); if (!(r[2] > 0 && r[3] > 0)) throw new Error('on the page but not to be seen: ' + sel); if (!r[4]) say(`    (something lies over ${sel}: tapping there all the same)`); await wait(120); return tapPage(r[0], r[1]); }
/* where a thing of the page is on the screen, without touching it */
async function spotSel(sel) { const r = await E(function (s) { var e = document.querySelector(s); if (!e) return null; var b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel); if (!r) throw new Error('not on the page: ' + sel); return toScreen(r[0], r[1]); }
/* let go of the page: the test's own line into the page engine keeps the screen on by itself for as long as it is open */
function detach() { if (CDP) { try { CDP.ws.terminate(); } catch (_) {} CDP = null; } }

module.exports = { NAME, OUT, PKG, ACT, say, check, wait, adb, soft, shell, logs, logWords, lastLog, logTime, crashes, fate, size, hex, grab, at, near, rgb, rows, shot, keep, differs, settled, crop, film, ui, READS, uiWords, tapXY, tapNode, key, BACK, HOME, front, fronts, keysShown, ownTaps, ownSays, tapOwn, attach, E, until, calibrate, where, toScreen, tapPage, tapSel, spotSel, detach, pid, cdp: () => CDP, gone, host, hostNotes, phoneAgain };
