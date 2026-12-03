const storageKey = 'kotonoha-v1';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const day = time => new Date(time).toLocaleDateString('en-CA');
const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]);

function fresh() {
  const words = seed.split('\n').map((line, index) => {
    const [word, kana, meaning, type, example, level] = line.split('|');
    return {id: `s${index}`, word, kana, meaning, type, example, level, stage: 0, due: 0};
  });
  return {words, logs: [], goal: 20, theme: 'system', favorites: [], translations: [],
    profile: {name: '', bio: '', gender: '', avatar: '', cover: ''}};
}

function validBackup(value) {
  return Array.isArray(value?.words) && Array.isArray(value.logs) &&
    value.words.every(word => word && typeof word.id === 'string' && typeof word.word === 'string' &&
      typeof word.kana === 'string' && typeof word.meaning === 'string' && Number.isFinite(word.stage) && Number.isFinite(word.due)) &&
    value.logs.every(log => log && typeof log.id === 'string' && Number.isFinite(log.time) && [0, 1, 2].includes(log.rating));
}

function safeImage(value) {
  return typeof value === 'string' && /^data:image\/jpeg;base64,[a-z\d+/]+=*$/i.test(value) ? value : '';
}

function migrateState(value) {
  const {words, logs} = value;
  const profile = value.profile;
  const ids = new Set(words.map(word => word.id));
  return {
    words, logs,
    goal: Math.max(1, Math.min(200, Number(value.goal) || 20)),
    theme: ['system', 'light', 'dark'].includes(value.theme) ? value.theme : 'system',
    favorites: Array.isArray(value.favorites) ? [...new Set(value.favorites.filter(id => ids.has(id)))] : [],
    translations: Array.isArray(value.translations) ? value.translations.filter(entry =>
      entry && ['source', 'result', 'japanese'].every(key => typeof entry[key] === 'string')).slice(0, 40) : [],
    profile: {
      name: typeof profile?.name === 'string' ? profile.name.slice(0, 32) : '',
      bio: typeof profile?.bio === 'string' ? profile.bio.slice(0, 120) : '',
      gender: ['女', '男', '其他'].includes(profile?.gender) ? profile.gender : '',
      avatar: safeImage(profile?.avatar),
      cover: safeImage(profile?.cover),
    },
  };
}

let db;
try {
  const previous = JSON.parse(localStorage.getItem(storageKey));
  db = validBackup(previous) ? migrateState(previous) : fresh();
} catch {
  db = fresh();
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(db));
    return true;
  } catch {
    alert('本地存储失败，请导出备份。');
    return false;
  }
}

let page = 'home';
let queue = [];
let pos = 0;
let reveal = false;
let mode = 'card';
let query = '';
let level = 'all';
let editing = null;

const app = document.getElementById('app');
const editor = document.getElementById('editor');
const importer = document.getElementById('importer');
const media = matchMedia('(prefers-color-scheme: dark)');

function theme() {
  document.documentElement.dataset.theme = db.theme === 'system' ? (media.matches ? 'dark' : 'light') : db.theme;
  updateThemeButton();
}

function go(destination) {
  page = destination;
  render();
  window.scrollTo(0, 0);
}

function newWordsToday() {
  const today = day(Date.now());
  return new Set(db.logs.filter(log => log.isNew && day(log.time) === today).map(log => log.id)).size;
}

function start(kind = 'all', practiceMode = 'card') {
  mode = practiceMode;
  const now = Date.now();
  const due = db.words.filter(word => word.stage > 0 && word.due <= now);
  const newWords = db.words.filter(word => !word.stage && word.due <= now);
  const remaining = Math.max(0, db.goal - newWordsToday());
  const availableNew = newWords.slice(0, remaining);
  const groups = {all: [...due, ...availableNew], new: availableNew, review: due,
    wrong: db.words.filter(word => word.wrong), favorites: favoriteWords()};
  queue = groups[kind].map(word => word.id);
  pos = 0;
  reveal = false;
  go('study');
}

function rate(rating) {
  const word = byId(queue[pos]);
  if (!word) return;
  const now = Date.now();
  const isNew = !word.stage && !db.logs.some(log => log.id === word.id);
  const intervals = [0, 1, 3, 7, 15, 30, 60];
  if (rating === 0) {
    word.stage = 1;
    word.due = now + 300000;
    word.wrong = true;
  } else if (rating === 1) {
    word.stage = Math.max(1, word.stage - 1);
    word.due = now + 1800000;
    word.wrong = true;
  } else {
    word.stage = Math.min(6, word.stage + 1);
    word.due = now + intervals[word.stage] * 86400000;
    word.wrong = false;
  }
  db.logs.push({id: word.id, time: now, rating, isNew});
  save();
  pos++;
  reveal = false;
  render();
}

function speakWord(word) {
  if (!word || !('speechSynthesis' in window)) {
    alert('当前设备不支持网页语音合成');
    return;
  }
  const utterance = new SpeechSynthesisUtterance(word.kana);
  utterance.lang = 'ja-JP';
  const voice = speechSynthesis.getVoices().find(item => item.lang.startsWith('ja'));
  if (voice) utterance.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}

function speak() {
  speakWord(byId(queue[pos]));
}

function check() {
  const word = byId(queue[pos]);
  const answer = document.getElementById('answer').value.trim().normalize('NFKC');
  const correct = answer === word.kana || answer === word.word;
  reveal = true;
  render();
  document.getElementById('feedback').textContent = correct ? '回答正确' : `正确答案：${word.kana}`;
}

const keys = [['word', '日语单词'], ['kana', '假名'], ['meaning', '中文释义'], ['type', '词性'], ['example', '例句'], ['level', '等级']];

function edit(id) {
  editing = id ?? null;
  const word = byId(id) ?? {};
  document.getElementById('editor-title').textContent = id ? '编辑单词' : '添加单词';
  document.getElementById('fields').innerHTML = keys.map(([key, name]) =>
    `<label>${name}<input name="${key}" value="${esc(word[key] ?? '')}" ${['word', 'kana', 'meaning'].includes(key) ? 'required' : ''}></label>`).join('') +
    (id ? '<p><button type="button" onclick="removeWord()">删除单词</button></p>' : '');
  editor.showModal();
}

function removeWord() {
  if (!confirm('删除该单词及其学习记录？')) return;
  db.words = db.words.filter(word => word.id !== editing);
  db.logs = db.logs.filter(log => log.id !== editing);
  db.favorites = db.favorites.filter(id => id !== editing);
  save();
  editor.close();
  render();
}

document.getElementById('editform').onsubmit = event => {
  event.preventDefault();
  const values = Object.fromEntries([...new FormData(event.target)].map(([key, value]) => [key, value.trim()]));
  if (!values.word || !values.kana || !values.meaning) return;
  values.level ||= '自定义';
  if (editing) Object.assign(byId(editing), values);
  else db.words.push({...values, id: uid(), stage: 0, due: 0});
  save();
  editor.close();
  render();
};

function exportData(full, words = db.words, filename = full ? 'kotonoha-backup.json' : 'kotonoha-words.json') {
  const data = full ? db : words.map(word => Object.fromEntries(keys.map(([key]) => [key, word[key]])));
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}));
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csv(content) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < content.length; index++) {
    const char = content[index];
    if (char === '"') {
      if (quoted && content[index + 1] === '"') { value += '"'; index++; }
      else quoted = !quoted;
    } else if (!quoted && char === ',') {
      row.push(value);
      value = '';
    } else if (!quoted && char === '\n') {
      row.push(value.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      value = '';
    } else value += char;
  }
  if (quoted) throw Error('CSV 引号不完整');
  if (value || row.length) {
    row.push(value.replace(/\r$/, ''));
    rows.push(row);
  }
  const headers = rows.shift();
  return rows.filter(fields => fields.some(Boolean)).map(fields =>
    Object.fromEntries(headers.map((key, index) => [key.trim(), fields[index] || ''])));
}

importer.onchange = async () => {
  try {
    const file = importer.files[0];
    if (!file) return;
    const content = (await file.text()).replace(/^\uFEFF/, '');
    const imported = file.name.toLowerCase().endsWith('.csv') ? csv(content) : JSON.parse(content);
    if (!Array.isArray(imported)) {
      if (!validBackup(imported)) throw Error('备份格式错误');
      if (confirm('恢复备份将覆盖当前数据，继续？')) {
        const previous = db;
        db = migrateState(imported);
        if (!save()) db = previous;
        theme();
        render();
      }
      return;
    }
    const words = [...db.words];
    const previousCount = words.length;
    for (const word of imported) {
      if (!word || !['word', 'kana', 'meaning'].every(key => typeof word[key] === 'string' && word[key].trim())) continue;
      if (words.some(existing => existing.word === word.word && existing.kana === word.kana)) continue;
      words.push({...Object.fromEntries(keys.map(([key]) => [key, String(word[key] || '')])), id: uid(), stage: 0, due: 0, level: word.level || '自定义'});
    }
    const previous = db.words;
    db.words = words;
    if (!save()) { db.words = previous; return; }
    render();
    alert(`成功导入 ${words.length - previousCount} 个单词`);
  } catch (error) {
    alert(`导入失败：${error.message}`);
  } finally {
    importer.value = '';
  }
};

document.addEventListener('DOMContentLoaded', () => {
  media.addEventListener('change', theme);
  document.getElementById('brand-symbol').innerHTML = icon('leaf');
  theme();
  render();
});
