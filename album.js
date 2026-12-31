'use strict';
const el = (id) => document.getElementById(id);
const htmlText = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
function addSection(markup) {
  document.body.insertAdjacentHTML('beforeend', markup);
}
function downloadFile(data, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const dbReady = new Promise((resolve, reject) => {
  let req = indexedDB.open('kamogawa-travel-1', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('local');
  req.onerror = () => reject(req.error);
  req.onsuccess = () => resolve(req.result);
}).catch(() => null);
async function storage(key, value) {
  let db = await dbReady;
  if (!db) throw Error('当前浏览器未开放本地存储，请在普通窗口中打开游戏');
  return new Promise((resolve, reject) => {
    const tx = db.transaction('local', value === undefined ? 'readonly' : 'readwrite');
    let obj = tx.objectStore('local'),
      r = value === undefined ? obj.get(key) : obj.put(value, key);
    tx.oncomplete = () => resolve(r.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
const imageTypes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const albums = {},
  albumURLs = [];
let albumId = 'river',
  showingTour = false,
  slideSession = null,
  albumBusy = false;
function duration(t) {
  return Math.min(120, Math.max(1, Number(t) || 5));
}
function photoURL(img, urls) {
  if (img.blob) {
    let u = URL.createObjectURL(img.blob);
    urls.push(u);
    return u;
  }
  return img.src;
}
function releaseURLs(list) {
  for (let url of list) URL.revokeObjectURL(url);
  list.length = 0;
}
function localSet(id) {
  return (kyotoPhotos[id] || [])
    .filter((item) => /^[^/\\:]+\.(jpe?g|webp|png)$/i.test(item.file))
    .map((item) => ({
      src: startupR20.url('./photos/' + id + '/' + encodeURIComponent(item.file)),
      file: item.file,
      seconds: duration(item.seconds),
      title: item.title || '',
      info: item.info || '',
    }));
}
// Preserve prior locally saved album mixes: a non-Blob built-in photo
// may point at the old .jpg (or old immutable release path). Rebind only
// matching catalog entries by filename stem; never rewrite user uploads.
function currentPhotoEntry(item,id) {
  if(!item||item.blob||!item.src)return item;
  try{
    const u=new URL(item.src,document.baseURI);
    if(u.origin!==location.origin)return item;
    const parts=u.pathname.split('/');
    if(parts.at(-3)!=='photos'||parts.at(-2)!==id)return item;
    const oldFile=decodeURIComponent(parts.at(-1)),stem=oldFile.replace(/\.[^.]+$/,'');
    const meta=(kyotoPhotos[id]||[]).find(p=>p.file===oldFile||p.file.replace(/\.[^.]+$/,'')===stem);
    if(meta)return {...item,file:meta.file,src:startupR20.url('./photos/'+id+'/'+encodeURIComponent(meta.file))};
  }catch{}
  return item;
}
// One-time R28 defaults for formerly photo-less sights. Preserve user
// uploads, order, custom titles and all archived album rows. Never re-add
// a default someone deliberately removes after this first migration.
const r28AlbumMigrated=storage('r28-album-v1').catch(()=>null);
// Add verified real photographs once to the two formerly preview-only albums.
// Existing user uploads and historical preview rows are preserved.
const albumsReady = Promise.all(
  albumSights.map(async (b) => {
    const saved=await storage('photos/' + b.id).catch(() => null);
    let list=Array.isArray(saved)?saved.map(item=>currentPhotoEntry(item,b.id)):localSet(b.id);
    const defaults=localSet(b.id),photoKey='r85-owner-albums-v1/'+b.id;
    if(sights.some(x=>x.id===b.id)&&defaults.some(x=>x.file.startsWith('r85-user-'))&&!(await storage(photoKey).catch(()=>null))){
      // Replace active albums with the owner's supplied catalog once.
      // Keep any pre-existing local uploads as a private rollback copy,
      // not additional default photos; never touch archived sites.
      list=defaults;
      try{
        if(Array.isArray(saved)&&saved.some(x=>x.blob)){
          const backup='r85-prior-album/'+b.id;
          if(!(await storage(backup)))await storage(backup,saved);
        }
        await storage('photos/'+b.id,list);
        await storage(photoKey,true);
      }catch{}
      albums[b.id]=list;
      return;
    }
    if(!(await r28AlbumMigrated)&&Array.isArray(saved)){
      let changed=false;
      if(['hachiman','ninen','sannen'].includes(b.id)&&!list.length){list=localSet(b.id);changed=true;}
      if(b.id==='peak'&&list.length&&list.every(item=>!item.blob&&typeof item.src==='string')&&!list.some(item=>item.file==='r28-preview.webp')){
        const preview=localSet(b.id).find(item=>item.file==='r28-preview.webp');
        if(preview){list=[preview,...list];changed=true;}
      }
      if(changed)await storage('photos/'+b.id,list).catch(()=>null);
    }
    const migrateKey='r76-real-photos-v1/'+b.id;
    if(['ninen','sannen'].includes(b.id)&&!(await storage(migrateKey).catch(()=>null))){
      const real=localSet(b.id).filter(item=>item.file.startsWith('r76-real-'));
      const missing=real.filter(item=>!list.some(old=>!old.blob&&old.file===item.file));
      if(missing.length)list=[...missing,...list];
      // Write the merged list before marking completion. An interrupted save
      // retries on a later launch while the current session retains the photos.
      try{if(Array.isArray(saved)&&missing.length)await storage('photos/'+b.id,list);await storage(migrateKey,true);}catch{}
    }
    albums[b.id]=list;
  }),
).then(()=>storage('r28-album-v1',true).catch(()=>null));
async function toEntry(file, meta = {}) {
  if (!imageTypes[file.type]) throw Error('只支持 JPG、PNG、WebP');
  let im = await createImageBitmap(file);
  let thumb = document.createElement('canvas');
  let k = Math.min(1, 220 / im.width, 132 / im.height);
  thumb.width = Math.max(1, im.width * k);
  thumb.height = Math.max(1, im.height * k);
  thumb.getContext('2d').drawImage(im, 0, 0, thumb.width, thumb.height);
  im.close();
  return {
    blob: file,
    thumb: await new Promise((r) => thumb.toBlob(r, 'image/jpeg', 0.84)),
    seconds: duration(meta.seconds),
    title: String(meta.title ?? ''),
    info: String(meta.info ?? ''),
    file: String(meta.file || file.name || '照片'),
  };
}
async function putPhotos(id, list) {
  await storage('photos/' + id, list);
  albums[id] = list;
}
async function importLocal(id, files, replace = -1) {
  const list = albums[id].slice();
  for (let file of files) {
    let r = await toEntry(file, replace >= 0 ? { ...list[replace], file: file.name } : {});
    if (replace >= 0) list[replace] = r;
    else list.push(r);
  }
  await putPhotos(id, list);
}
// ZIP32，照片原本已压缩。存储方式为 STORE，UTF-8 文件名和逐文件 CRC。
const utf8 = new TextEncoder(),
  decodeUtf = new TextDecoder();
const crcTable = Array.from({ length: 256 }, (_, i) => {
  for (let j = 0; j < 8; j++) i = i & 1 ? (i >>> 1) ^ 0xedb88320 : i >>> 1;
  return i >>> 0;
});
function crc32(arr) {
  let c = -1;
  for (let x of arr) c = (c >>> 8) ^ crcTable[(c ^ x) & 255];
  return (c ^ -1) >>> 0;
}
function header(...nums) {
  const ar = new Uint8Array(nums.reduce((s, [n]) => s + n, 0)),
    dv = new DataView(ar.buffer);
  let pos = 0;
  for (let [w, v] of nums) {
    if (w === 4) dv.setUint32(pos, v, true);
    else dv.setUint16(pos, v, true);
    pos += w;
  }
  return ar;
}
async function zipStore(items) {
  let parts = [],
    dir = [],
    off = 0,
    len = 0;
  for (let [name, blob] of items) {
    let n = utf8.encode(name),
      size = blob.size,
      hash = crc32(new Uint8Array(await blob.arrayBuffer()));
    let fields = [
      [2, 20],
      [2, 2048],
      [2, 0],
      [2, 0],
      [2, 33],
      [4, hash],
      [4, size],
      [4, size],
      [2, n.length],
      [2, 0],
    ];
    let a = header([4, 0x04034b50], ...fields),
      b = header([4, 0x02014b50], [2, 20], ...fields, [2, 0], [2, 0], [2, 0], [4, 0], [4, off]);
    parts.push(a, n, blob);
    dir.push(b, n);
    off += a.length + n.length + size;
    len += b.length + n.length;
    if (off + len > 0xfffffff0 || items.length > 65534) throw Error('单个相册包必须小于 4 GB');
  }
  return new Blob(
    [
      ...parts,
      ...dir,
      header(
        [4, 0x06054b50],
        [2, 0],
        [2, 0],
        [2, items.length],
        [2, items.length],
        [4, len],
        [4, off],
        [2, 0],
      ),
    ],
    { type: 'application/zip' },
  );
}
async function exportAlbum() {
  let items = [],
    data = { version: 1, places: {} };
  for (let b of albumSights) {
    let rows = [],
      i = 0;
    for (let item of albums[b.id]) {
      let body = item.blob;
      if (!body) {
        let res = await fetch(item.src);
        if (!res.ok) throw Error('静态图片无法读取，请在网站上导出');
        body = await res.blob();
      }
      let ext = imageTypes[body.type];
      if (!ext) throw Error('图片格式无效');
      let file = String(++i).padStart(4, '0') + '.' + ext;
      rows.push({ file, title: item.title, info: item.info, seconds: item.seconds, original: item.file });
      items.push(['photos/' + b.id + '/' + file, body]);
    }
    data.places[b.id] = rows;
    items.push([
      'photos/' + b.id + '/config.js',
      new Blob([
        'kyotoPhotos.' + b.id + ' = ' + JSON.stringify(rows, null, 2).replaceAll('<', '\\u003c') + ';\n',
      ]),
    ]);
  }
  items.push(['album.json', new Blob([JSON.stringify(data)])]);
  return zipStore(items);
}
async function restoreAlbum(file) {
  let off = 0,
    dict = new Map();
  while (off < file.size) {
    let dv = new DataView(await file.slice(off, off + 30).arrayBuffer());
    if (dv.getUint32(0, true) !== 0x04034b50) break;
    let n = dv.getUint16(26, true),
      p = dv.getUint16(28, true),
      size = dv.getUint32(18, true),
      start = off + 30 + n + p;
    if (dv.getUint16(8, true) !== 0 || start + size > file.size)
      throw Error('请导入本游戏直接导出的 ZIP');
    let name = await file.slice(off + 30, off + 30 + n).text(),
      part = file.slice(start, start + size);
    if (crc32(new Uint8Array(await part.arrayBuffer())) !== dv.getUint32(14, true))
      throw Error('相册资源损坏');
    dict.set(name, part);
    off = start + size;
  }
  if (!dict.has('album.json')) throw Error('缺少 album.json');
  let set = JSON.parse(await dict.get('album.json').text()),
    next = {};
  if (set.version !== 1) throw Error('相册版本不兼容');
  for (let b of albumSights) {
    let list = [];
    if(!Array.isArray(set.places[b.id]))continue;
    for (let entry of set.places[b.id]) {
      let part = dict.get('photos/' + b.id + '/' + entry.file);
      if (!part) throw Error('未找到照片');
      let type = Object.keys(imageTypes).find((t) => entry.file.endsWith('.' + imageTypes[t]));
      list.push(
        await toEntry(part.slice(0, part.size, type), { ...entry, file: entry.original || entry.file }),
      );
    }
    next[b.id] = list;
  }
  await putAlbumGroups(next);
}
// 写入多个地点时使用同一事务。空间不足或终止均同时回滚。
async function putAlbumGroups(next) {
  const db = await dbReady;
  if (!db) throw Error('无法写入本地存储');
  await new Promise((ok, no) => {
    const tx = db.transaction('local', 'readwrite');
    for (const [id, list] of Object.entries(next)) tx.objectStore('local').put(list, 'photos/' + id);
    tx.oncomplete = ok;
    tx.onabort = () => no(tx.error);
  });
  Object.assign(albums, next);
}
async function movePhoto(from, index, to) {
  if (from === to || !spotBy(to) || to === 'gas' || !albums[from]?.[index]) return;
  const before = albums[from].slice(),
    [entry] = before.splice(index, 1);
  await putAlbumGroups({ [from]: before, [to]: [...albums[to], entry] });
}

addSection(`<dialog id="album" class="book"><div class="cap">京 都　 /　 私 人 影 集</div><button class="close" id="albumBack">返回</button><h1>我的京都相册</h1>
<div class="tools"><select id="where" aria-label="照片所属地点"></select><button class="prim" id="chooseImages">添加照片</button><button id="preview">预览</button><button id="saveAlbum">保存设置</button></div>
<p>先选地点，再批量选择 JPG、PNG 或 WebP。照片仅保存在当前浏览器。每张默认 5 秒。</p>
<div id="pictures"></div><p role="status" id="albumNote"></p>
<div class="tools foot"><button id="zipOut">导出完整相册 ZIP</button><button id="zipIn">导入相册 ZIP</button><button id="useStatic">读取随网页提供的照片</button></div>
<input hidden type="file" multiple accept="image/jpeg,image/png,image/webp" id="addImage"><input hidden type="file" accept="image/jpeg,image/png,image/webp" id="replaceImage"><input hidden type="file" accept=".zip" id="zipImage"></dialog>
<dialog id="tour"><div id="photoStage"></div><section id="caption"></section>
<div class="tools" id="tourKeys"><span id="photoPage"></span><button id="prevPhoto">上一张</button><button id="pausePhoto">暂停</button><button id="nextPhoto">下一张</button><button id="infoPhoto">信息</button><button id="fullPhoto">全屏</button><button id="leavePhoto">退出</button></div></dialog>`);
function rows() {
  releaseURLs(albumURLs);
  el('where').innerHTML = albumSights
    .map((b) => '<option value="' + b.id + '">' + b.name + ' · ' + albums[b.id].length + ' 张</option>')
    .join('');
  el('where').value = albumId;
  el('pictures').innerHTML =
    albums[albumId]
      .map(
        (
          im,
          i,
        ) => `<article data-row="${i}"><img loading="lazy" alt="缩略图" src="${htmlText(photoURL(im.thumb ? { blob: im.thumb } : im, albumURLs))}">
 <div><input aria-label="照片介绍" placeholder="简短中文介绍" class="ti" maxlength="100" value="${htmlText(im.title)}"><input class="in" placeholder="拍摄信息" aria-label="拍摄信息" maxlength="120" value="${htmlText(im.info)}"></div>
 <label><input class="se" type="number" min="1" max="120" value="${im.seconds}"> 秒</label>
 <div class="tools"><button data-a="up">上移</button><button data-a="down">下移</button><button data-a="replace">替换</button><button data-a="delete">删除</button>
 <select data-to aria-label="将这张照片移至其他景点"><option value="">移至景点…</option>${sights
   .filter((b) => b.id !== albumId)
   .map((b) => '<option value="' + b.id + '">' + b.name + '</option>')
   .join('')}</select></div></article>`,
      )
      .join('') || '<div class="empty">待添加<br><small>此处仅播放你提供的照片</small></div>';
}
function readRows() {
  for (let row of el('pictures').querySelectorAll('article')) {
    let im = albums[albumId][+row.dataset.row];
    if (!im) continue;
    im.title = row.querySelector('.ti').value;
    im.info = row.querySelector('.in').value;
    im.seconds = duration(row.querySelector('.se').value);
  }
}
async function workAlbum(fn) {
  if (albumBusy) return;
  albumBusy = true;
  el('albumNote').textContent = '处理中…';
  el('album').inert = true;
  try {
    readRows();
    await fn();
    rows();
    el('albumNote').textContent = '已完成 · 仅保存在此浏览器';
  } catch (err) {
    el('albumNote').textContent = '未完成 · ' + err.message;
  } finally {
    albumBusy = false;
    el('album').inert = false;
  }
}
async function openAlbum(id = albumId) {
  await albumsReady;
  albumId = id;
  rows();
  el('albumNote').textContent = '';
  el('album').showModal();
}
el('where').onchange = (e) => {
  let id = e.target.value;
  workAlbum(async () => {
    await putPhotos(albumId, albums[albumId]);
    albumId = id;
  });
};
el('saveAlbum').onclick = () => workAlbum(() => putPhotos(albumId, albums[albumId]));
el('albumBack').onclick = () => el('album').close();
el('album').onclose = () => {
  readRows();
  putPhotos(albumId, albums[albumId]).catch(() => flash('本地存储不足，请导出相册'));
  releaseURLs(albumURLs);
  el('pictures').innerHTML = '';
};
el('chooseImages').onclick = () => el('addImage').click();
let replacement = 0;
for (let name of ['addImage', 'replaceImage', 'zipImage'])
  el(name).onchange = (e) => {
    let files = Array.from(e.target.files);
    e.target.value = '';
    if (!files.length) return;
    if (name === 'zipImage' && !confirm('导入会替换当前相册全部地点的照片和设置，是否继续？')) return;
    workAlbum(() =>
      name === 'zipImage'
        ? restoreAlbum(files[0])
        : importLocal(albumId, files, name === 'replaceImage' ? replacement : -1),
    );
  };
el('pictures').onchange = (e) => {
  if (!e.target.matches('[data-to]') || !e.target.value) return;
  const item = Number(e.target.closest('article').dataset.row),
    dest = e.target.value;
  e.target.value = '';
  workAlbum(() => movePhoto(albumId, item, dest));
};
el('pictures').onclick = (e) => {
  let code = e.target.dataset.a;
  if (!code) return;
  let i = +e.target.closest('article').dataset.row;
  if (code === 'replace') {
    replacement = i;
    return el('replaceImage').click();
  }
  if (code === 'delete' && !confirm('删除这张本地照片？')) return;
  workAlbum(async () => {
    let list = albums[albumId].slice();
    if (code === 'delete') list.splice(i, 1);
    else {
      let j = i + (code === 'up' ? -1 : 1);
      if (list[j]) [list[i], list[j]] = [list[j], list[i]];
    }
    await putPhotos(albumId, list);
  });
};
el('zipOut').onclick = () =>
  workAlbum(async () => {
    await putPhotos(albumId, albums[albumId]);
    downloadFile(await exportAlbum(), 'Kyoto-Album.zip');
  });
el('zipIn').onclick = () => el('zipImage').click();
el('useStatic').onclick = () => {
  if (confirm('用网页配置替换当前地点的本地照片？'))
    workAlbum(() => putPhotos(albumId, localSet(albumId)));
};
el('preview').onclick = () => {
  readRows();
  requestTour(spotBy(albumId), false);
};

// 只在图片真正解码完成后替换前一帧。以独立时钟播放，驾驶仿真全程冻结。
async function requestTour(b, unlock) {
  if (showingTour || b.id === 'gas') return;
  showingTour = true;
  keys = {};
  await albumsReady;
  const list = albums[b.id];
  if (!list?.length) {
    showingTour = false;
    if (el('album').open) el('albumNote').textContent = '待添加 · 请先导入照片';
    else if (el('journal')?.open) el('jNote').textContent = '待添加 · ' + b.name;
    else flash(b.name + ' · 照片待添加，按 Esc 打开相册', 4);
    return;
  }
  let session = (slideSession = {
    b,
    unlock,
    list,
    seq: 0,
    index: 0,
    stopped: false,
    remaining: 0,
    urls: [],
    watch: null,
  });
  el('caption').hidden = false;
  el('pausePhoto').textContent = '暂停';
  el('fullPhoto').textContent = document.fullscreenElement ? '退出全屏' : '全屏';
  if (!recording) audioStart();
  soundMix(state, true, external);
  tourSound(b.id);
  await slide(0, session);
}
// 仅预解码紧接着的一张，避免高分辨率相册占满内存。
function preparePhoto(entry) {
  const image = new Image(),
    urls = [];
  image.decoding = 'async';
  image.src = photoURL(entry, urls);
  const ready = image.decode().then(
    () => true,
    () => false,
  );
  return { entry, image, urls, ready };
}
function freePreview(session) {
  if (session.preview) releaseURLs(session.preview.urls);
  session.preview = null;
}
async function slide(i, session = slideSession) {
  if (!session || session.exiting) return;
  clearTimeout(session.watch);
  let token = ++session.seq;
  if (i >= session.list.length) return leaveTour();
  i = Math.max(0, i);
  const entry = session.list[i];
  if (session.preview?.entry !== entry) freePreview(session);
  const { image: next, urls, ready } = session.preview || preparePhoto(entry);
  session.preview = null;
  next.alt = entry.title || session.b.name;
  if (!(await ready)) {
    releaseURLs(urls);
    if (token === session.seq) {
      flash('照片无法读取，请检查相册配置');
      return leaveTour();
    }
    return;
  }
  if (token !== session.seq || session !== slideSession || session.exiting) {
    releaseURLs(urls);
    return;
  }
  const stage = el('photoStage'),
    old = stage.lastElementChild;
  if (!el('tour').open) el('tour').showModal();
  stage.append(next);
  next.getBoundingClientRect();
  el('tour').classList.add('show');
  next.classList.add('on');
  let last = session.urls;
  session.urls = urls;
  setTimeout(() => {
    old?.remove();
    releaseURLs(last);
  }, 680);
  session.index = i;
  session.remaining = entry.seconds * 1000;
  el('photoPage').textContent = i + 1 + ' / ' + session.list.length;
  el('caption').innerHTML =
    '<strong>' +
    session.b.name +
    '</strong><br>' +
    htmlText(entry.title || session.b.desc) +
    '　' +
    htmlText(entry.info) +
    (!entry.blob&&entry.info!=='实拍照片'&&['ninen','sannen'].includes(session.b.id)&&/^r76-real-0[12]\.webp$/.test(entry.file||'')
      ? '　<a href="./photos/credits-r76.html" target="_blank" rel="noopener noreferrer" style="color:#f4d697;pointer-events:auto">摄影署名与许可</a>' : '');
  if (session.unlock) {
    let id = session.b.id;
    let photos = (trip.photos[id] ??= []);
    if (!photos.includes(entry.file)) photos.push(entry.file);
    if (sights.some(b=>b.id===id)&&!trip.visited.includes(id)) {
      trip.visited.push(id);
      trip.log.push({ t: trip.time, what: '观光 · ' + session.b.name });
      if (typeof saveTrip === 'function') saveTrip();
    }
  }
  playTimer(session);
  if (session.list[i + 1]) session.preview = preparePhoto(session.list[i + 1]);
}
function playTimer(s) {
  clearTimeout(s.watch);
  s.at = performance.now();
  if (!s.stopped) s.watch = setTimeout(() => slide(s.index + 1, s), s.remaining);
}
function pauseTour() {
  let s = slideSession;
  if (!s) return;
  if (!s.stopped) s.remaining = Math.max(1, s.remaining - (performance.now() - s.at));
  s.stopped = !s.stopped;
  el('pausePhoto').textContent = s.stopped ? '继续' : '暂停';
  playTimer(s);
}
async function leaveTour() {
  let s = slideSession;
  if (!s || s.exiting) return;
  s.exiting = true;
  s.seq++;
  clearTimeout(s.watch);
  el('tour').classList.remove('show');
  tourSound(null);
  if (s.fullscreen && document.fullscreenElement === document.documentElement)
    await document.exitFullscreen().catch(() => {});
  await new Promise((r) => setTimeout(r, 510));
  el('tour').close();
  el('photoStage').replaceChildren();
  freePreview(s);
  releaseURLs(s.urls);
  if (s.unlock && typeof saveTrip === 'function') saveTrip();
  slideSession = null;
  showingTour = false;
  prev = performance.now();
  soundMix(state, paused, external);
}
el('prevPhoto').onclick = () => slide(slideSession.index - 1);
el('nextPhoto').onclick = () => slide(slideSession.index + 1);
el('pausePhoto').onclick = pauseTour;
el('infoPhoto').onclick = () => (el('caption').hidden = !el('caption').hidden);
el('fullPhoto').onclick = async () => {
  try {
    const s = slideSession;
    if (!s || s.exiting) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else {
      // 原生模态对话框不能直接请求全屏，让整个页面进入全屏。
      await document.documentElement.requestFullscreen();
      s.fullscreen = true;
      if (s.exiting || s !== slideSession) await document.exitFullscreen().catch(() => {});
    }
  } catch {
    el('fullPhoto').textContent = '请按 F11';
  }
};
document.addEventListener('fullscreenchange', () => {
  el('fullPhoto').textContent = document.fullscreenElement ? '退出全屏' : '全屏';
  if (slideSession && !document.fullscreenElement) slideSession.fullscreen = false;
});
el('leavePhoto').onclick = leaveTour;
el('tour').oncancel = (e) => {
  e.preventDefault();
  leaveTour();
};
let tourLoop, ambience;
function tourSound(id) {
  clearInterval(tourLoop);
  if (!ac) return;
  if (ambience) {
    let a = ambience;
    a.gain.gain.setTargetAtTime(0, ac.currentTime, 0.14);
    a.src.stop(ac.currentTime + 0.8);
    ambience = null;
  }
  if (!id || muted) return;
  const gain = ac.createGain(),
    buf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate),
    arr = buf.getChannelData(0);
  for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1;
  let src = ac.createBufferSource(),
    filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  let shrine = ['gion', 'temple'].includes(id),
    city = ['mall', 'coin'].includes(id);
  filter.frequency.value = id === 'river' ? 1160 : city ? 480 : 355;
  filter.Q.value = 0.63;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(id === 'river' ? 0.1 : 0.054, ac.currentTime, 0.36);
  gain.connect(ac.destination);
  src.buffer = buf;
  src.loop = true;
  src.connect(filter);
  filter.connect(gain);
  src.start();
  ambience = { src, gain };
  function call() {
    let t = ac.currentTime;
    for (let i = 0; i < 3; i++) {
      let osc = ac.createOscillator(),
        v = ac.createGain(),
        pitch = shrine ? [287, 576, 860][i] : city ? [310, 435, 517][i] : 1700 + i * 220;
      let start = t + (shrine ? 0 : i * 0.17),
        end = start + (shrine ? 4.3 : city ? 0.56 : 0.14);
      osc.frequency.setValueAtTime(pitch, start);
      if (!shrine) osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, end);
      v.gain.setValueAtTime(0.001, start);
      v.gain.linearRampToValueAtTime(shrine ? 0.58 / (i + 1) : 0.14, start + 0.02);
      v.gain.exponentialRampToValueAtTime(0.001, end);
      osc.connect(v);
      v.connect(gain);
      osc.start(start);
      osc.stop(end + 0.01);
    }
  }
  call();
  tourLoop = setInterval(call, shrine ? 8200 : city ? 3000 : 4800);
}
