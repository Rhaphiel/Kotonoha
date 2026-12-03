const icons = {
  leaf: '<path d="M5 19C5 9 10 5 19 5c0 9-4 14-11 14H5Zm0 0 9-9m-6 6v-5m4 1h4"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  cards: '<rect x="6" y="7" width="13" height="13" rx="2"/><path d="M3 15V6a2 2 0 0 1 2-2h9m-4 8h5m-5 4h3"/>',
  book: '<path d="M4 5h6a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H4Zm16 0h-6a2 2 0 0 0-2 2m8-2v13h-5a3 3 0 0 0-3 2"/>',
  star: '<path d="m12 4 2.5 5.2 5.7.8-4.1 4 .9 5.7-5-2.7-5 2.7.9-5.7-4.1-4 5.7-.8L12 4Z"/>',
  speaker: '<path d="M4 10h3l4-4v12l-4-4H4Zm10 0a3 3 0 0 1 0 4m2-7a7 7 0 0 1 0 10"/>',
  translate: '<path d="M3 5h11m-6-2v2m3 0a13 13 0 0 1-8 10m2-7c1 3 4 5 6 6m1 6 4-10 4 10m-7-3h6"/>',
  moon: '<path d="M19 15.3A8 8 0 0 1 8.7 5 7.5 7.5 0 1 0 19 15.3Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4"/>',
  person: '<circle cx="12" cy="8" r="3"/><path d="M5 19v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M5 13v6h14v-6"/>',
  download: '<path d="M12 4v12m-4-4 4 4 4-4M5 15v5h14v-5"/>',
  order: '<path d="M8 5h8M6 10h10m-12 5h12m3-10v14m-3-3 3 3 3-3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  chart: '<path d="M4 4v16h16M8 15v-4m4 4V7m4 8V9m4 6V5"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4"/>',
};

function icon(name) {
  return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
}

let lookupQuery = '';
let favoriteQuery = '';
let translationQuery = '';
let translationNotice = '';
let alphabetical = false;

function normalized(value) {
  return String(value ?? '').trim().normalize('NFKC').replace(/[ァ-ヶ]/g, char =>
    String.fromCharCode(char.charCodeAt(0) - 96)).toLowerCase();
}

function byId(id) {
  return db.words.find(word => word.id === id);
}

function favoriteWords() {
  return db.favorites.map(byId).filter(Boolean);
}

function matchingWords(words, text) {
  const query = normalized(text);
  return words.filter(word => [word.word, word.kana, word.meaning].some(value => normalized(value).includes(query)));
}

function emptyState(symbol, title, hint = '') {
  return `<div class="empty"><span class="empty-mark">${icon(symbol)}</span><strong>${title}</strong>${hint ? `<small>${hint}</small>` : ''}</div>`;
}

function avatarContents() {
  return db.profile.avatar ? `<img alt="" src="${esc(db.profile.avatar)}">` : icon('person');
}

function cover() {
  return `<div class="profile-cover" aria-hidden="true"><div class="cover-art">${icon('leaf')}</div>${db.profile.cover ? `<img class="cover-image" alt="" src="${esc(db.profile.cover)}">` : ''}</div>`;
}

function quick(iconName, label, handler) {
  return `<button type="button" class="quick" onclick="${handler}">${icon(iconName)}<span>${label}</span></button>`;
}

function iconButton(iconName, label, handler, extra = '') {
  return `<button type="button" class="icon-button" aria-label="${label}" title="${label}" onclick="${handler}" ${extra}>${icon(iconName)}</button>`;
}

function renderHeader() {
  const tabs = [['home', '搜索'], ['translate', '翻译'], ['favorites', '收藏'], ['learn', '背词']];
  const current = ({study: 'learn', book: 'home'})[page] ?? page;
  document.getElementById('nav').innerHTML = tabs.map(([id, title]) =>
    `<button type="button" onclick="go('${id}')" ${id === current ? 'aria-current="page"' : ''}>${title}</button>`).join('');
  document.getElementById('open-profile').innerHTML = avatarContents();
  updateThemeButton();
}

function updateThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  const button = document.getElementById('theme');
  button.innerHTML = icon(dark ? 'sun' : 'moon');
  button.setAttribute('aria-label', dark ? '切换浅色主题' : '切换深色主题');
  const settingsTheme = document.getElementById('settings-theme');
  if (settingsTheme) settingsTheme.value = db.theme;
}

function toggleTheme() {
  db.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  save();
  theme();
}

function wordRow(word, editable = false) {
  const id = esc(word.id);
  const starred = db.favorites.includes(word.id);
  const favoriteAction = iconButton('star', starred ? '取消收藏' : '收藏单词', 'toggleFavorite(this.dataset.id, this)', `data-id="${id}" aria-pressed="${starred}"`);
  const editAction = `<button type="button" data-id="${id}" onclick="edit(this.dataset.id)">编辑</button>`;
  return `<div class="entry"><button type="button" class="entry-info" data-id="${id}" onclick="openWord(this.dataset.id)">${icon('book')}<div><b class="entry-title" lang="ja">${esc(word.word)}</b><small><span lang="ja">${esc(word.kana)}</span> · ${esc(word.meaning)}</small></div></button><span class="entry-meta">${esc(word.level)}</span>${editable ? editAction : favoriteAction}</div>`;
}

function openWord(id) {
  const word = byId(id);
  if (!word) return;
  const detail = document.getElementById('word-detail');
  const starred = db.favorites.includes(id);
  const safeId = esc(id);
  detail.innerHTML = `<h2 id="detail-title" lang="ja">${esc(word.word)}</h2>
    <p lang="ja">${esc(word.kana)}</p><p>${[word.type, word.level].filter(Boolean).map(esc).join(' · ')}</p>
    <p>${esc(word.meaning)}</p>${word.example ? `<p class="muted" lang="ja">${esc(word.example)}</p>` : ''}
    <div class="row"><button type="button" data-id="${safeId}" onclick="speakWord(byId(this.dataset.id))">${icon('speaker')} 发音</button>
    <button type="button" class="primary" data-id="${safeId}" aria-pressed="${starred}" onclick="toggleFavorite(this.dataset.id, this)">${starred ? '取消收藏' : '收藏单词'}</button>
    <button type="button" onclick="this.closest('dialog').close()">关闭</button></div>`;
  if (!detail.open) detail.showModal();
}

function toggleFavorite(id, button) {
  if (!byId(id)) return;
  const previous = db.favorites;
  const wasStarred = previous.includes(id);
  db.favorites = wasStarred ? previous.filter(saved => saved !== id) : [id, ...previous];
  if (!save()) { db.favorites = previous; return; }
  if (button.closest('#word-detail')) {
    button.textContent = wasStarred ? '收藏单词' : '取消收藏';
    button.setAttribute('aria-pressed', String(!wasStarred));
  }
  if (page === 'favorites') {
    refreshFavorites();
    if (!button.isConnected) document.getElementById('favorites-search').focus();
  }
  if (page === 'home') {
    if (button.closest('#word-detail')) homeLookup(lookupQuery);
    else {
      const label = wasStarred ? '收藏单词' : '取消收藏';
      button.setAttribute('aria-pressed', String(!wasStarred));
      button.setAttribute('aria-label', label);
      button.title = label;
    }
  }
}

function searchPage() {
  return `<div class="quick-grid">
    ${quick('cards', '今日学习', "go('learn')")}${quick('book', '我的词库', "go('book')")}
    ${quick('speaker', '听写练习', "start('all','listen')")}${quick('chart', '学习统计', "go('stats')")}
    </div><section class="surface" aria-labelledby="search-heading">
    <div class="section-head row between"><h2 id="search-heading">本地词库</h2><small id="search-count"></small></div>
    <div id="homeResults"></div></section>
    <form class="dock" role="search" onsubmit="event.preventDefault()">${icon('search')}
    <input type="search" id="homeSearch" aria-label="搜索词库" placeholder="汉字、假名或中文" value="${esc(lookupQuery)}" oninput="homeLookup(this.value)">
    ${iconButton('close', '清除搜索', 'clearLookup()')}</form>`;
}

function homeLookup(text) {
  lookupQuery = text;
  const words = matchingWords(db.words, text);
  document.getElementById('search-count').textContent = `${words.length} 个词条`;
  document.getElementById('homeResults').innerHTML = words.length ? words.map(word => wordRow(word)).join('') :
    emptyState('search', '没有找到词条', '试试其他写法，或在词库中添加单词。');
}

function clearLookup() {
  const field = document.getElementById('homeSearch');
  field.value = '';
  homeLookup('');
  field.focus();
}

function translationPage() {
  return `<div class="quick-grid">${quick('search', '词库查询', "go('home')")}${quick('book', '我的词库', "go('book')")}
    ${quick('star', '查看收藏', "go('favorites')")}${quick('cards', '开始背词', "go('learn')")}</div>
    <section class="surface" aria-labelledby="translate-heading">
    <div class="section-head row between"><h2 id="translate-heading">翻译记录</h2>
    <small>日中互查</small></div><p id="translation-message" class="feedback" role="status" ${translationNotice ? '' : 'hidden'}>${esc(translationNotice)}</p>
    <div id="translations">${translationRows()}</div></section>
    <form class="dock" onsubmit="event.preventDefault(); translateLocal(this.elements.query.value)">${icon('translate')}
    <input type="search" name="query" aria-label="输入要翻译的本地词条" placeholder="输入日语或中文词条" value="${esc(translationQuery)}" oninput="translationQuery=this.value" required>
    <button class="primary" type="submit">翻译</button></form>`;
}

function translationRows() {
  return db.translations.length ? db.translations.map(({source, result, japanese}, index) => `
    <div class="entry"><div class="entry-info">${icon('translate')}<div>
    <b class="entry-title">${esc(source)}</b><small>${esc(result)}</small></div></div>
    ${iconButton('speaker', '播放日语', 'speakWord({kana: db.translations[this.dataset.index].japanese})', `data-index="${index}"`)}</div>`).join('') :
    emptyState('translate', '暂无翻译记录', '输入词库中已有的词条进行日中互查。');
}

function translateLocal(text) {
  const source = text.trim();
  const key = normalized(source);
  const word = key && db.words.find(word => [word.word, word.kana, word.meaning].some(value => normalized(value) === key));
  const notice = document.getElementById('translation-message');
  if (!word) {
    translationNotice = '本地词库中没有这个词条。';
  } else {
    const result = normalized(word.meaning) === key ? `${word.word}（${word.kana}）` : word.meaning;
    const previous = db.translations;
    db.translations = [{source, result, japanese: word.kana}, ...previous.filter(entry => normalized(entry.source) !== key)].slice(0, 40);
    if (!save()) db.translations = previous;
    translationNotice = '';
    document.getElementById('translations').innerHTML = translationRows();
  }
  notice.textContent = translationNotice;
  notice.hidden = !translationNotice;
}

function favoritesPage() {
  const disabled = !favoriteWords().length ? ' disabled' : '';
  return `<div class="quick-grid">
    ${quick('book', '词库', "go('book')")}${quick('speaker', '听收藏', "start('favorites','listen')")}
    ${quick('cards', '背收藏', "start('favorites')")}${quick('download', '导出收藏', 'exportFavorites()')}
    </div><section class="surface" aria-labelledby="favorites-heading">
    <div class="section-head row between"><div><h2 id="favorites-heading">我的收藏</h2><small id="favorites-count"></small></div>
    <div class="row">${iconButton('plus', '搜索并收藏新词', 'goToSearch()')}${iconButton('order', '按假名排序', 'sortFavorites(this)', `aria-pressed="${alphabetical}"${disabled}`)}</div></div>
    <div id="favoriteResults"></div></section>
    <form class="dock" role="search" onsubmit="event.preventDefault()">${icon('search')}
    <input type="search" id="favorites-search" aria-label="搜索收藏" placeholder="查找收藏词条" value="${esc(favoriteQuery)}" oninput="favoriteQuery=this.value;refreshFavorites()"></form>`;
}

function refreshFavorites() {
  const all = favoriteWords();
  const words = matchingWords(all, favoriteQuery);
  if (alphabetical) words.sort((left, right) => left.kana.localeCompare(right.kana, 'ja'));
  document.getElementById('favorites-count').textContent = `${words.length} 个词条`;
  document.querySelector('#favorites-heading').closest('.section-head').querySelector('[aria-pressed]').disabled = !all.length;
  document.getElementById('favoriteResults').innerHTML = words.length ? words.map(word => wordRow(word)).join('') :
    all.length ? emptyState('search', '没有找到收藏词条') : emptyState('star', '暂无收藏', '在搜索结果中点星号即可收藏。');
}

function sortFavorites(button) {
  alphabetical = !alphabetical;
  button.setAttribute('aria-pressed', String(alphabetical));
  refreshFavorites();
}

function goToSearch() {
  go('home');
  document.getElementById('homeSearch').focus();
}

function exportFavorites() {
  const words = favoriteWords();
  if (!words.length) { alert('暂无可导出的收藏。'); return; }
  exportData(false, words, 'kotonoha-favorites.json');
}

function libraryPage() {
  const levels = ['N5', 'N4', 'N3', 'N2', 'N1', '自定义'];
  return `<div class="view-top row between"><h1>我的词库</h1><button class="primary" onclick="edit()">${icon('plus')} 添加</button></div>
    <div class="row"><input id="search" type="search" aria-label="搜索词库" placeholder="汉字、假名或中文" value="${esc(query)}" oninput="query=this.value;refreshLibrary()">
    <select id="level" aria-label="筛选等级" onchange="level=this.value;refreshLibrary()"><option value="all">全部等级</option>
    ${levels.map(item => `<option ${item === level ? 'selected' : ''}>${item}</option>`).join('')}</select></div>
    <div class="panel row"><button onclick="importer.click()">${icon('upload')} 导入词库</button><button onclick="exportData(false)">${icon('download')} 导出词库</button></div>
    <section class="surface" id="results" aria-label="词库列表"></section>`;
}

function refreshLibrary() {
  const words = matchingWords(db.words.filter(word => level === 'all' || word.level === level), query);
  document.getElementById('results').innerHTML = `<div class="section-head muted">${words.length} 个单词</div>` +
    (words.length ? words.map(word => wordRow(word, true)).join('') : emptyState('book', '没有找到词条'));
}

function learningPage() {
  const today = db.logs.filter(log => day(log.time) === day(Date.now()));
  const due = db.words.filter(word => word.stage > 0 && word.due <= Date.now()).length;
  const newCount = Math.min(newWordsToday(), db.goal);
  return `<div class="view-top"><h1>今日学习</h1><p class="muted">${today.length} 次练习</p></div>
    <section class="panel"><div class="row between"><b>每日新词</b><small>${newCount} / ${db.goal}</small></div>
    <progress max="${db.goal}" value="${newCount}" aria-label="每日新词目标进度"></progress>
    <div class="grid"><div><small>未学词汇</small><div class="num">${db.words.filter(word => !word.stage).length}</div></div>
    <div><small>待复习</small><div class="num">${due}</div></div></div><button class="primary full" onclick="start()">开始今日学习</button></section>
    <div class="grid"><button onclick="start('new')">新词学习</button><button onclick="start('review')">到期复习</button>
    <button onclick="start('wrong')">错词重练</button><button onclick="start('all','typing')">假名拼写</button>
    <button onclick="start('all','listen')">听写练习</button>${queue[pos] ? '<button onclick="go(\'study\')">继续本轮</button>' : ''}</div>`;
}

function studyPage() {
  const word = byId(queue[pos]);
  if (!word) return `<div class="panel study center"><h2>${queue.length ? '本轮学习完成' : '暂无学习任务'}</h2>
    <p class="muted">${queue.length ? `已练习 ${pos} 个单词` : '可以添加单词或稍后再来。'}</p><button class="primary" onclick="go('learn')">返回学习</button></div>`;
  const prompt = mode === 'listen' && !reveal ? '♪' : mode === 'typing' && !reveal ? esc(word.meaning) : esc(word.word);
  const answers = reveal ? `<h2 lang="ja">${esc(word.kana)}</h2><p>${esc(word.meaning)}</p><p lang="ja">${esc(word.example)}</p><p id="feedback" role="status"></p>` :
    mode === 'card' ? '<small>先回忆读音与释义</small>' : '<form class="row" onsubmit="event.preventDefault();check()"><input id="answer" placeholder="输入假名" aria-label="输入假名" required><button>检查</button></form>';
  const controls = reveal ? '<div class="row"><button onclick="rate(0)">不认识</button><button onclick="rate(1)">模糊</button><button class="primary" onclick="rate(2)">认识</button></div>' :
    '<button class="primary full" onclick="reveal=true;render()">显示答案</button>';
  return `<div class="row between"><h1>背词</h1><small>${pos + 1} / ${queue.length}</small></div>
    <progress max="${queue.length}" value="${pos}" aria-label="学习进度"></progress>
    <div class="panel study center"><small>${esc(word.type)} · ${esc(word.level)}</small><div class="word" ${mode === 'typing' && !reveal ? '' : 'lang="ja"'}>${prompt}</div>
    <button onclick="speak()">${icon('speaker')} 发音</button>${answers}</div>${controls}`;
}

function statsPage() {
  const days = Array.from({length: 7}, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + index);
    return {label: date.getDate(), count: db.logs.filter(log => day(log.time) === day(date)).length};
  });
  const maximum = Math.max(1, ...days.map(date => date.count));
  const recognition = db.logs.length ? Math.round(100 * db.logs.filter(log => log.rating === 2).length / db.logs.length) : 0;
  return `<div class="view-top"><h1>学习统计</h1></div><div class="grid">
    <div class="panel"><small>已学习词汇</small><div class="num">${db.words.filter(word => word.stage).length}</div></div>
    <div class="panel"><small>累计练习</small><div class="num">${db.logs.length}</div></div>
    <div class="panel"><small>自评认识率</small><div class="num">${recognition}%</div></div>
    <div class="panel"><small>错词</small><div class="num">${db.words.filter(word => word.wrong).length}</div></div></div>
    <section class="panel"><h2>最近七天</h2><div class="chart">${days.map(date => `<div><small>${date.count}</small><div class="bar" style="height:${date.count / maximum * 90}px"></div><small>${date.label}日</small></div>`).join('')}</div></section>`;
}

function profilePage() {
  const today = new Date();
  const activeDays = new Set(db.logs.map(log => day(log.time)));
  const week = Array.from({length: 7}, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() - today.getDay() + offset);
    const state = date.getDate() === today.getDate() ? 'aria-current="date"' : '';
    return `<div class="${activeDays.has(day(date)) ? 'studied' : ''}" ${state}><small>${'日一二三四五六'[offset]}</small><b>${date.getDate()}</b></div>`;
  }).join('');
  return `${cover()}<div class="profile-id"><div class="avatar">${avatarContents()}</div>
    <div><h1>${esc(db.profile.name || '我的学习空间')}</h1></div><button onclick="openProfileEditor()">编辑资料</button></div>
    ${db.profile.bio ? `<p class="profile-bio muted">${esc(db.profile.bio)}</p>` : ''}
    <section class="panel"><div class="row between"><h2>学习目标</h2><button onclick="go('settings')">${db.goal} 词 / 天</button></div><div class="week">${week}</div></section>
    <div class="profile-links">${quick('chart', '学习统计', "go('stats')")}${quick('settings', '设置', "go('settings')")}${quick('book', '我的词库', "go('book')")}</div>`;
}

function openProfileEditor() {
  const form = document.getElementById('profile-form');
  form.elements.nickname.value = db.profile.name;
  form.elements.bio.value = db.profile.bio;
  form.elements.gender.value = db.profile.gender;
  document.getElementById('profile-editor').showModal();
}

function submitProfile(event) {
  event.preventDefault();
  const values = event.target.elements;
  const previous = db.profile;
  db.profile = {...previous, name: values.nickname.value.trim(), bio: values.bio.value.trim(), gender: values.gender.value};
  if (!save()) { db.profile = previous; return; }
  event.target.closest('dialog').close();
  render();
}

async function updateProfileImage(input, field) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { alert('请选择 JPG、PNG 或 WebP 图片。'); return; }
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const limit = field === 'avatar' ? 256 : 1024;
    const ratio = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext('2d');
    context.fillStyle = '#e9dfff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const previous = db.profile[field];
    db.profile[field] = canvas.toDataURL('image/jpeg', 0.82);
    if (!save()) db.profile[field] = previous;
    render();
  } catch {
    alert('无法读取这张图片。');
  }
}

function settingsPage() {
  return `<div class="view-top"><h1>设置</h1></div><section class="panel">
    <label>外观主题 <select id="settings-theme" onchange="db.theme=this.value;theme();save()">${[['system','跟随系统'],['light','明亮'],['dark','暗黑']].map(([value, title]) =>
      `<option value="${value}" ${db.theme === value ? 'selected' : ''}>${title}</option>`).join('')}</select></label>
    <label>每日新词目标 <input type="number" min="1" max="200" value="${db.goal}" onchange="db.goal=Math.max(1,Math.min(200,Number(this.value)||20));this.value=db.goal;save()"></label></section>
    <section class="panel"><div class="row"><button onclick="exportData(true)">${icon('download')} 导出完整备份</button>
    <button onclick="importer.click()">${icon('upload')} 导入备份</button></div></section><small>Kotonoha v0.1</small>`;
}

const views = {home: searchPage, translate: translationPage, favorites: favoritesPage, book: libraryPage,
  learn: learningPage, study: studyPage, stats: statsPage, profile: profilePage, settings: settingsPage};

function render() {
  renderHeader();
  app.classList.toggle('has-dock', ['home', 'translate', 'favorites'].includes(page));
  app.innerHTML = views[page]();
  if (page === 'home') homeLookup(lookupQuery);
  if (page === 'favorites') refreshFavorites();
  if (page === 'book') refreshLibrary();
}
