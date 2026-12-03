#!/usr/bin/env node
/* -------------------------------------------------------------------------
 *  项目名称：雨云（每日签到 · 积分任务）
 *  脚本文件：rainyun_signin.js
 *  更新说明：
 *    2026-11-09  Mist  仓库首发：HTTP 登录 + 腾讯 TCaptcha 点选识别
 *    2026-12-01  Mist  v2.0 站点改用自建 Cap.js 人机验证，改为浏览器主链路
 * -------------------------------------------------------------------------
 *  Author : Mist
 *  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
 * -------------------------------------------------------------------------
 *  cron "10 0 * * *" rainyun_signin.js
 *  new Env('雨云（签到）');
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');

const API = 'https://api.v2.rainyun.com';
const ORIGIN = 'https://app.rainyun.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const TASK_NAME = '每日签到';
const TMP = path.join(os.homedir() || '/tmp', '.ry_signin');

const C = { r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', b: '\x1b[36m', d: '\x1b[90m', x: '\x1b[0m' };
const ts = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); };
const log = (...a) => console.log('[' + ts() + '] ' + a.join(' '));
const ok = (...a) => log(C.g + '✅ ' + a.join(' ') + C.x);
const warn = (...a) => log(C.y + '⚠️  ' + a.join(' ') + C.x);
const err = (...a) => log(C.r + '❌ ' + a.join(' ') + C.x);
const info = (...a) => log(C.b + 'ℹ️  ' + a.join(' ') + C.x);
const dbg = (...a) => { if (env('rainyun_debug') === '1' || env('RY_DEBUG') === '1') log(C.d + '[dbg] ' + a.join(' ') + C.x); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function env(k, d) { const v = process.env[k]; return v === undefined || v === '' ? d : v; }
const mask = (s) => String(s).replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');

function parseAccounts() {
  const raw = env('rainyun_account', '') || env('RAINYUN_ACCOUNT', '');
  if (!raw) return [];
  return raw.split(/[\n&;]+/).map((s) => s.trim()).filter(Boolean).map((line) => {
    const i = line.indexOf('#');
    if (i < 0) return { user: line, pass: '' };
    return { user: line.slice(0, i).trim(), pass: line.slice(i + 1).trim() };
  }).filter((a) => a.user && a.pass);
}
const PUSH = !!(env('rainyun_push', '') || env('RAINYUN_PUSH', ''));
const REWARD = String(env('rainyun_reward', '500')).toLowerCase() === 'ticket' ? 'ticket' : '500';

// ───────────────────────── 浏览器 ─────────────────────────
function findChrome() {
  const cands = [
    process.env.YZ_CHROME, process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH,
    '/ql/scripts/chrome/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  for (const c of cands) { try { if (c && fs.existsSync(c)) return c; } catch (e) { } }
  return null;
}
function resolveFile(names) {
  const dirs = [__dirname, path.join(__dirname, '..', '主脚本'), path.join(__dirname, '..', '附带脚本'),
    '/ql/data/scripts', '/ql/scripts', process.cwd()];
  for (const n of names) {
    if (path.isAbsolute(n) && fs.existsSync(n)) return n;
    for (const d of dirs) { try { const p = path.join(d, n); if (fs.existsSync(p)) return p; } catch (e) { } }
  }
  return null;
}

// 页面内工具（puppeteer 序列化注入，可安全使用单引号）
function inPageModalText() {
  const m = document.querySelector('.daily-check-in') || document.querySelector('.modal.show');
  return m ? (m.innerText || '').replace(/\s+/g, ' ').trim() : '';
}
function inPageCardState() {
  const all = Array.prototype.slice.call(document.querySelectorAll('div,li,tr,section'));
  const cards = all.filter(function (e) {
    const t = e.textContent || '';
    return t.indexOf('每日签到') >= 0 && t.length < 260;
  });
  cards.sort(function (a, b) { return (a.textContent || '').length - (b.textContent || '').length; });
  const card = cards[0];
  if (!card) return { found: false };
  const txt = (card.textContent || '').replace(/\s+/g, ' ').trim();
  return {
    found: true, text: txt.slice(0, 120),
    done: /已完成|已领取|明天再来/.test(txt),
    badge: (function () {
      const c = Array.prototype.slice.call(card.querySelectorAll('span,a,button'));
      for (let i = 0; i < c.length; i++) {
        const t = (c[i].textContent || '').trim();
        if (t === '去签到' || t === '签到' || t === '领取奖励' || t === '立即签到') {
          const r = c[i].getBoundingClientRect();
          if (r.width > 5 && r.height > 5) return [r.left + r.width / 2, r.top + r.height / 2, t];
        }
      }
      return null;
    })(),
  };
}
function inPageRewardOption(kind) {
  const btns = Array.prototype.slice.call(document.querySelectorAll('.daily-check-in__reward'));
  const want = kind === 'ticket' ? /抽奖券/ : /积分/;
  const el = btns.filter(function (b) { return want.test(b.textContent || ''); })[0] || btns[0];
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}
function inPageCapWidgetBox() {
  const w = document.querySelector('cap-widget');
  if (!w) return null;
  const r = w.getBoundingClientRect();
  if (r.width < 5 || r.height < 5) return null;
  return [r.left + r.width / 2, r.top + r.height / 2];
}
function inPagePoints() {
  const t = document.body.innerText || '';
  const m = t.match(/积分[\s\S]{0,20}?([\d,]{2,})\s*分/);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

let BROWSE = { browser: null, page: null, loggedAs: null, acc: null };

async function launch() {
  const bin = findChrome();
  if (!bin) throw new Error('未找到 chrome / chrome-headless-shell');
  let puppeteer;
  try { puppeteer = require('puppeteer-core'); }
  catch (e) { throw new Error('未找到 puppeteer-core（青龙请用 task 方式运行）'); }
  const browser = await puppeteer.launch({
    executablePath: bin,
    headless: 'shell',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
      '--disable-background-timer-throttling', '--disable-blink-features=AutomationControlled',
      '--window-size=1366,900', '--lang=zh-CN'],
  });
  const page = await browser.newPage();
  await page.setUserAgent(UA);
  await page.setViewport({ width: 1366, height: 900 });
  info('浏览器就绪：' + path.basename(bin));
  return { browser, page, loggedAs: null, acc: null };
}
async function closeBrowser() {
  try { if (BROWSE.browser) await BROWSE.browser.close(); } catch (e) { }
  BROWSE = { browser: null, page: null, loggedAs: null, acc: null };
}

/**
 * 浏览器登录：在页面内直接 fetch /user/login。
 * 这样可以绕开「表单登录被风控 + 手动注入 cookie 因 Domain 不匹配而失效」两件事：
 *   - 服务端下发的是 Domain=rainyun.com（无前导点），puppeteer setCookie 写成 .rainyun.com 时
 *     携带的 Cookie 头与站点 SPA 的预期不一致，会拿到 30002 需要登录；
 *   - 交给浏览器自己接收 Set-Cookie，属性、jar、SPA 的 localStorage 全部自然对齐。
 */
async function browserLogin(acc) {
  const page = BROWSE.page;
  for (let i = 1; i <= 3; i++) {
    try {
      await page.goto(ORIGIN + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
      await sleep(1200);
      const r = await page.evaluate(async function (a) {
        const resp = await fetch('https://api.v2.rainyun.com/user/login', {
          method: 'POST', credentials: 'include',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ field: a.user, password: a.pass }),
        });
        let body = {};
        try { body = await resp.json(); } catch (e) { }
        let meStatus = 0;
        try {
          const m = await fetch('https://api.v2.rainyun.com/user/', { credentials: 'include' });
          meStatus = m.status;
        } catch (e) { }
        return { status: resp.status, code: body && body.code, message: body && body.message, me: meStatus };
      }, acc);
      dbg('页面内登录：' + JSON.stringify(r));
      if (Number(r.code) === 200 && Number(r.me) === 200) {
        ok('登录成功 ' + mask(acc.user));
        return true;
      }
      if (Number(r.code) === 10004) warn('登录触发人机验证（IP 风控），稍后重试');
      await sleep(8000 + i * 4000);
    } catch (e) { dbg('登录异常：' + e.message); await sleep(5000); }
  }
  return false;
}

/**
 * 走完签到 UI：点「去签到」→ 选奖励 → 等 Cap.js 自动完成 → 等结果
 */
async function browserSignin() {
  const page = BROWSE.page;
  const submitBodies = [];
  const onReq = (r) => {
    try {
      if (r.method() === 'POST' && /api\.v2\.rainyun\.com\/user\/reward\/tasks/.test(r.url())) {
        submitBodies.push(String(r.postData() || ''));
      }
      if (r.method() === 'POST' && /cap\.rainyun\.cn/.test(r.url()) && /redeem/.test(r.url())) {
        dbg('cap redeem 已发出');
      }
    } catch (e) { }
  };
  page.on('request', onReq);
  try {
    let onReward = false;
    for (let i = 0; i < 3 && !onReward; i++) {
      await page.goto(ORIGIN + '/account/reward/earn', { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(5000 + i * 2000);
      const pth = await page.evaluate(function () { return location.pathname + location.hash; });
      dbg('积分页路径：' + pth);
      if (/auth\/login/.test(pth)) {
        warn('打开积分页被踢回登录页，重新登录');
        const re = await browserLogin(BROWSE.acc || { user: '', pass: '' });
        if (!re) return { done: false, reason: '会话失效且重登失败' };
        continue;
      }
      onReward = /reward/.test(pth) || /每日签到/.test(await page.evaluate(function () { return document.body.innerText || ''; }));
    }
    if (!onReward) return { done: false, reason: '积分页打不开' };
    await page.evaluate(function () {
      document.querySelectorAll('.modal-backdrop').forEach(function (e) { e.remove(); });
      document.body.classList.remove('modal-open');
    });
    await sleep(600);

    const st = await page.evaluate(inPageCardState);
    dbg('签到卡片：' + JSON.stringify(st));
    if (!st.found) return { done: false, reason: '页面上找不到「每日签到」卡片', points: await page.evaluate(inPagePoints) };
    if (st.done) return { done: true, already: true, modal: st.text, points: await page.evaluate(inPagePoints) };
    if (!st.badge) return { done: false, reason: '卡片存在但无可点按钮：' + String(st.text || ''), points: await page.evaluate(inPagePoints) };

    dbg('点击「' + st.badge[2] + '」');
    await page.mouse.click(st.badge[0], st.badge[1]);
    await sleep(3500);

    const opt = await page.evaluate(inPageRewardOption, REWARD);
    if (!opt) {
      const modal = await page.evaluate(inPageModalText);
      return { done: false, reason: '未出现奖励选择弹窗：' + modal.slice(0, 60), points: await page.evaluate(inPagePoints) };
    }
    info('选择奖励：' + (REWARD === 'ticket' ? '抽奖券 ×1' : '500 积分'));
    await page.mouse.click(opt[0], opt[1]);
    await sleep(2500);

    // Cap.js 一般会自动弹出并完成；若需要交互就点一下 widget
    let clicked = false;
    for (let i = 0; i < 14; i++) {
      const box = await page.evaluate(inPageCapWidgetBox);
      if (box) {
        dbg('点击 cap-widget ' + JSON.stringify(box.map(Math.round)));
        await page.mouse.click(box[0], box[1]);
        clicked = true;
        break;
      }
      await sleep(700);
    }
    if (clicked) info('已触发人机验证（Cap.js：4×hashwx + 指纹采集）');
    else dbg('未出现 cap-widget（可能免交互直接提交）');

    let last = '';
    for (let i = 0; i < 70; i++) {
      await sleep(2000);
      const modal = await page.evaluate(inPageModalText);
      if (modal && modal !== last) { dbg('弹窗：' + modal.slice(0, 90)); last = modal; }
      if (/今日已签到|已领取|明天再来/.test(modal)) {
        return { done: true, modal: modal, points: await page.evaluate(inPagePoints), submitBodies: submitBodies };
      }
      if (/失败|出错|错误|异常|请重试|过于频繁/.test(modal)) {
        return { done: false, reason: 'UI 提示：' + modal.slice(0, 60), points: await page.evaluate(inPagePoints) };
      }
      if (!modal && i > 3) {
        return { done: true, modal: '', points: await page.evaluate(inPagePoints), submitBodies: submitBodies };
      }
    }
    return { done: false, reason: '等待签到结果超时', points: await page.evaluate(inPagePoints) };
  } finally {
    try { page.off('request', onReq); } catch (e) { }
  }
}

// 用浏览器上下文直接查任务状态（同一会话，最可靠）
async function apiTasks() {
  return BROWSE.page.evaluate(async function (api) {
    const csrf = (document.cookie.split('; ').filter(function (c) { return c.indexOf('X-CSRF-Token=') === 0; })[0] || '').split('=')[1] || '';
    const r = await fetch(api + '/user/reward/tasks', {
      credentials: 'include',
      headers: { accept: 'application/json, text/plain, */*', 'RYS': String(0 + Date.now() / 1000), 'X-CSRF-Token': csrf },
    });
    try { return await r.json(); } catch (e) { return null; }
  }, API);
}
async function apiMe() {
  return BROWSE.page.evaluate(async function (api) {
    const r = await fetch(api + '/user/', { credentials: 'include' });
    try { return await r.json(); } catch (e) { return null; }
  }, API);
}

// ───────────────────────── 主流程 ─────────────────────────
async function runAccount(acc, idx) {
  const label = '账号' + idx + ' ' + mask(acc.user);
  log(C.b + '━━━ ' + label + ' ━━━' + C.x);

  if (!BROWSE.browser) BROWSE = await launch();
  BROWSE.acc = acc;
  if (BROWSE.loggedAs !== acc.user) {
    const okLogin = await browserLogin(acc);
    if (!okLogin) return { label, status: 'fail', reason: '登录失败' };
    BROWSE.loggedAs = acc.user;
  }

  const meR = await apiMe();
  const me = meR && Number(meR.code) === 200 ? meR.data : null;
  if (!me) return { label, status: 'fail', reason: '取用户信息失败' };
  const before = Number(me.Points || 0);
  info('用户 ' + (me.Name || '') + ' · ID ' + (me.ID || '') + ' · 积分 ' + before);

  const tR = await apiTasks();
  const tasks = tR && Number(tR.code) === 200 ? (tR.data || []) : null;
  if (!tasks) return { label, status: 'fail', reason: '任务列表获取失败' };
  const task = tasks.filter((t) => (t.Name || t.TaskName || '') === TASK_NAME)[0]
    || tasks.filter((t) => String(t.Name || t.TaskName || '').indexOf('签到') >= 0)[0];
  if (!task) return { label, status: 'fail', reason: '未找到每日签到任务' };

  const force = String(env('rainyun_debug', '')) === 'force';
  if (Number(task.Status) === 2 && !force) {
    ok('今日已签到（Status=2），跳过');
    return { label, status: 'done', points: before };
  }

  info('进入签到流程（Cap.js 人机验证自动完成）');
  const res = await browserSignin();
  dbg('UI 结果：' + JSON.stringify({ done: res.done, already: !!res.already, points: res.points, reason: res.reason }));
  if (res.submitBodies && res.submitBodies.length) dbg('提交体：' + res.submitBodies[0].slice(0, 240));

  if (!res.done) return { label, status: 'fail', reason: res.reason || '签到未完成', before };

  // 回读确认
  const me2R = await apiMe();
  const after = me2R && Number(me2R.code) === 200 ? Number(me2R.data.Points || 0) : before;
  const t2R = await apiTasks();
  const t2 = t2R && Number(t2R.code) === 200 ? t2R.data || [] : [];
  const st2 = Number((t2.filter((t) => (t.Name || '') === TASK_NAME)[0] || {}).Status);
  const gained = after - before;

  if (res.already) {
    ok('今日已签到（页面确认）· 当前 ' + after + ' 分');
    return { label, status: 'done', points: after };
  }
  if (st2 === 2 || gained > 0) {
    ok('签到成功' + (gained > 0 ? ' +' + gained + ' 分' : '') + ' · 当前 ' + after);
    return { label, status: 'ok', before, points: after, gained };
  }
  return { label, status: 'ok', before, points: after, gained, reason: 'UI 已完成，积分未变化（可能选了抽奖券）' };
}

async function main() {
  log(C.b + '════════════════════════════════════════' + C.x);
  log(C.b + '   🌈  雨云 · 每日签到（Cap.js 版） v2.0' + C.x);
  log(C.b + '════════════════════════════════════════' + C.x);
  const accounts = parseAccounts();
  if (!accounts.length) { err('未配置 rainyun_account，格式：手机号#密码'); process.exit(1); }
  info('账号 ' + accounts.length + ' 个 · 推送 ' + (PUSH ? '开' : '关') + ' · 奖励 ' + (REWARD === 'ticket' ? '抽奖券' : '500积分'));

  const results = [];
  for (let i = 0; i < accounts.length; i++) {
    try { results.push(await runAccount(accounts[i], i + 1)); }
    catch (e) {
      err('账号异常：' + (e && e.message));
      if (env('rainyun_debug') === '1') console.log(e && e.stack);
      results.push({ label: '账号' + (i + 1), status: 'fail', reason: e && e.message });
    }
    if (i < accounts.length - 1) await sleep(5000 + Math.random() * 8000);
  }
  await closeBrowser();

  const okN = results.filter((r) => r.status === 'ok').length;
  const doneN = results.filter((r) => r.status === 'done').length;
  const failN = results.filter((r) => r.status === 'fail').length;
  log(C.b + '────────────────────────────────────────' + C.x);
  log('📊 成功 ' + okN + ' · 已签 ' + doneN + ' · 失败 ' + failN);
  for (const r of results) {
    const icon = r.status === 'ok' ? '✅' : (r.status === 'done' ? '💤' : '❌');
    log('   ' + icon + ' ' + r.label + (r.gained ? ' +' + r.gained + '分' : '') +
      (r.points !== undefined ? ' → ' + r.points : '') + (r.reason ? ' (' + r.reason + ')' : ''));
  }

  if (PUSH) {
    const title = '雨云签到 ' + (failN ? '部分失败' : '全部完成') + ' · ' + new Date().toLocaleDateString('zh-CN');
    const lines = results.map((r) => {
      const icon = r.status === 'ok' ? '✅' : (r.status === 'done' ? '💤' : '❌');
      return icon + ' ' + r.label + (r.gained ? ' +' + r.gained + '分' : '') +
        (r.points !== undefined ? '（余额 ' + r.points + '）' : '') + (r.reason ? ' — ' + r.reason : '');
    });
    const content = lines.join('\n') + '\n\n📊 成功 ' + okN + ' · 已签 ' + doneN + ' · 失败 ' + failN;
    try {
      const notify = require(resolveFile(['sendNotify.js']));
      await notify.sendNotify(title, content);
      log('📮 推送完成');
    } catch (e) { warn('推送失败：' + (e && e.message)); }
  }
  process.exit(failN > 0 && okN === 0 && doneN === 0 ? 1 : 0);
}

main().catch(function (e) { err('脚本异常：' + ((e && e.stack) || e)); process.exit(1); });
