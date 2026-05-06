const DEFAULT_SERVER = 'https://web-change-monitor-one.vercel.app';

let apiKey = '';
let serverUrl = '';

async function init() {
  const data = await chrome.storage.local.get(['apiKey', 'serverUrl']);
  apiKey = data.apiKey || '';
  serverUrl = data.serverUrl || DEFAULT_SERVER;

  if (apiKey) document.getElementById('apiKeyInput').value = apiKey;
  document.getElementById('serverUrl').value = serverUrl;

  // ダッシュボードリンクのURL更新
  document.getElementById('dashboardLink').href = serverUrl;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const urlEl = document.getElementById('currentUrl');
  urlEl.textContent = tab.url;

  const nameEl = document.getElementById('monitorName');
  nameEl.value = tab.title ? tab.title.slice(0, 40) : '';

  document.getElementById('addBtn').disabled = !apiKey;
}

async function addMonitor() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const name = document.getElementById('monitorName').value.trim() || tab.title;
  const interval = parseInt(document.getElementById('interval').value);
  const selector = document.getElementById('selector').value.trim() || null;

  try {
    const res = await fetch(`${serverUrl}/api/urls`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': apiKey },
      body: JSON.stringify({ name, url: tab.url, interval_minutes: interval, selector })
    });
    const json = await res.json();
    if (json.id) {
      toast('監視登録しました！', 'success');
    } else if (json.upgrade) {
      toast('フリー3URL上限。Proへアップグレードを', 'error');
      setTimeout(() => chrome.tabs.create({ url: serverUrl + '#pricing' }), 1500);
    } else {
      toast(json.error || 'エラーが発生しました', 'error');
    }
  } catch (e) {
    toast('サーバーに接続できません', 'error');
  }
}

function saveKey() {
  apiKey = document.getElementById('apiKeyInput').value.trim();
  chrome.storage.local.set({ apiKey });
  document.getElementById('addBtn').disabled = !apiKey;
  toast('APIキーを保存しました', 'success');
}

function saveServer() {
  serverUrl = document.getElementById('serverUrl').value.trim().replace(/\/$/, '') || DEFAULT_SERVER;
  chrome.storage.local.set({ serverUrl });
  document.getElementById('dashboardLink').href = serverUrl;
  document.getElementById('addBtn').disabled = !apiKey;
  toast('サーバーURLを保存しました', 'success');
}

function toast(msg, type) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast ${type}`;
  el.style.display = 'block';
  setTimeout(() => el.style.display = 'none', 2500);
}

document.addEventListener('DOMContentLoaded', init);
