// TEMPORARY build-stall diagnostics. Removed before the final head.
const fs = require('fs');
const [mode, file] = process.argv.slice(2);
if (mode === 'report') {
  let r;
  try { r = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.log('unreadable report', file, e.message); process.exit(0); }
  const h = r.header || {};
  console.log(`=== report pid=${h.processId} thread=${h.threadId} trigger=${h.trigger} cmd=${(h.commandLine || []).join(' ').slice(0, 200)}`);
  const show = (label, rep) => {
    const js = rep.javascriptStack || {};
    console.log(`  [${label}] JS: ${js.message}`);
    (js.stack || []).slice(0, 45).forEach((l) => console.log('     ' + l));
    console.log(`  [${label}] native:`);
    (rep.nativeStack || []).slice(0, 22).forEach((f) => console.log('     ' + (f.symbol || f.pc)));
  };
  show('main', r);
  (r.workers || []).forEach((w, i) => show('worker' + i + ' thread=' + ((w.header || {}).threadId), w));
  const kinds = {};
  (r.libuv || []).forEach((x) => { if (x.is_active) kinds[x.type] = (kinds[x.type] || 0) + 1; });
  console.log('  active libuv handles: ' + JSON.stringify(kinds));
  const heap = r.javascriptHeap || {};
  console.log(`  heap used=${Math.round((heap.usedMemory || 0) / 1048576)}MB total=${Math.round((heap.totalMemory || 0) / 1048576)}MB`);
} else if (mode === 'trace') {
  if (!fs.existsSync(file)) { console.log('no trace file yet'); process.exit(0); }
  const events = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { for (const e of JSON.parse(line)) events.push(e); } catch (e) { /* partial line */ }
  }
  const fmt = (e) => `${String(Math.round(e.duration / 1000)).padStart(8)}ms ${e.name} ${JSON.stringify(e.tags || {}).slice(0, 200)}`;
  console.log(`trace events: ${events.length}`);
  const counts = {};
  events.forEach((e) => { counts[e.name] = (counts[e.name] || 0) + 1; });
  console.log('counts: ' + JSON.stringify(counts).slice(0, 900));
  console.log('longest 12:');
  [...events].sort((a, b) => b.duration - a.duration).slice(0, 12).forEach((e) => console.log(fmt(e)));
  console.log('last 14 (non build-module):');
  events.filter((e) => !/^(build-module|next-swc|read-resource|postcss|css-loader|sass-loader|font-loader|next-flight)/.test(e.name)).slice(-14).forEach((e) => console.log(fmt(e)));
  console.log('last 6 build-module:');
  events.filter((e) => /^build-module/.test(e.name)).slice(-6).forEach((e) => console.log(fmt(e)));
}
