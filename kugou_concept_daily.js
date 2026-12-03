#!/usr/bin/env node
/* -------------------------------------------------------------------------
 *  项目名称：酷狗概念版（任务中心 · 签到 / 刷金币 / 提现）
 *  脚本文件：kugou_concept_daily.js
 *  更新说明：
 *    2026-12-01  Mist  仓库首发：签到 + 全任务刷金币 + 余额提现，纯 HTTP 无第三方依赖
 * -------------------------------------------------------------------------
 *  Author : Mist
 *  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
 * -------------------------------------------------------------------------
 *  cron "2 8,12,20 * * *" kugou_concept_daily.js
 *  new Env('酷狗概念版（任务中心）');
 */
"use strict";

const __lock = require('./_lock.js');
const __align = require('./_align.js');
// 提现巡检入口（kugou_withdraw.js）自己已经持锁，这里跳过，避免互踢
if (process.env.KG_ONLY_WITHDRAW !== '1') {
  if (!__lock.acquire('daily')) {
    console.log('[跳过] 已有一份任务中心在运行，本次直接退出');
    process.exit(0);
  }
  __lock.watchdog(240000, 'daily');
}

const https = require('node:https');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');

/* ---------------------------- 常量 ---------------------------- */

const HOST = 'gateway.kugou.com';
const SALT = 'NVPh5oo715z5DIWAeQlhMDsWXXQV4hwt';
const APPID = '3114';
const SRCAPPID = '2919';
const CLIENTVER = '12530';
const UA = 'IPhone-12530-WebACKGetData';
const UNI_UA = 'iOS27.2-Phone12530-1008-0-WiFi';
const KG_THASH = '000000010dc79eac';
const TO = 10000;

const P = {
  userInfo: '/yutc/youth/v1/user/info',
  signState: '/yutc/youth/v1/task/sign_state',
  signon: '/yutc/youth/v1/task/signon',
  infos: '/yutc/youth/v1/system/infos',
  checkRisk: '/yutc/youth/v1/task/check_risk',
  submit: '/yutc/youth/v1/task/submit',
  taskInfo: '/yutc/youth/v1/task/info',
  report: '/yutc/youth/v1/task/report',
  lotteryInfo: '/yutc/youth/v1/lottery/info',
  giftList: '/yutc/youth/v1/gift/list',
  wdLevels: '/yutc/youth/v1/withdraw/levels',
  wdApply: '/yutc/youth/v1/withdraw/apply',
  wdHistory: '/yutc/youth/v1/withdraw/history',
};

/** 任务语义表：仅用于报告可读性，不参与逻辑 */
const TASK_NOTE = {
  '1': '每日签到（走 signon，taskid=1 也接受 submit）',
  '9': '刷创意视频（广告流）',
  '45': '直达广告任务（广告）',
  '1105': '定时领取金币（限时窗口）',
  '1107': '概念版抽奖（lottery）',
  '1139': '首页激励（一次性大额）',
  '1194': '下载试玩（应用下载回调）',
  '2001': '导入歌单（一次性）',
  '2002': '收藏3首歌曲',
  '2003': '分享3首歌曲',
  '2005': '生成AI音色（一次性）',
  '2006': '听歌60分钟',
  '2007': '绑定手机号（一次性）',
  '2008': '发布音乐故事',
  '2022': '我页入口广告激励（广告）',
  '2023': '打开消息提醒（一次性）',
  '2191': '惊喜好礼随心选（投放流）',
};

const VERSION = 'v1.7-align-ontime';

/* ---------------------------- 配置 ---------------------------- */

const env = (k, d) => { const v = process.env[k]; return v === undefined || v === '' ? d : v; };
const flag = (k, d) => String(env(k, d)).toLowerCase();
const isOn = (k, d) => ['1', 'on', 'true', 'yes', 'y'].indexOf(flag(k, d)) > -1;

const CONFIG = {
  ck: env('KG_CK', ''),
  tasks: isOn('KG_TASKS', 'on'),
  withdraw: isOn('KG_WITHDRAW', '1'),
  withdrawDry: isOn('KG_WITHDRAW_DRY', '0'),
  openid: env('KG_OPENID', ''),
  nickname: env('KG_NICKNAME', '授权微信提现'),
  push: isOn('KG_PUSH', 'on'),
  delay: Number(env('KG_DELAY', '8')) * 1000,
  debug: isOn('KG_DEBUG', '0'),
  windowMin: Number(env('KG_WINDOW_MIN', '20')),
  withdrawPrefer: Number(env('KG_WITHDRAW_PREFER', '10000')),
  alignWindow: isOn('KG_ALIGN_WINDOW', '1'),        // 整点对齐：提前启动、准点发请求
  alignPostMs: Number(env('KG_ALIGN_POST_MS', '80')),     // 整点之后再发多少毫秒（必须为正，不能提前）
  withdrawAnytime: isOn('KG_WITHDRAW_ANYTIME', '1'),     // 非窗口期若发现有库存，也立刻抢
  alignMaxWaitMs: Number(env('KG_ALIGN_MAX_WAIT_MS', '130000')),  // 距整点超过这个就不等了（cron 用 :58 留 2 分钟缓冲）
  alignRetryMs: Number(env('KG_ALIGN_RETRY_MS', '180000')),       // 刚开窗口 3 分钟内允许重试   // 优先提现档位（金币），10000 = ¥1
  onlyWithdraw: isOn('KG_ONLY_WITHDRAW', '0'),   // 提现巡检模式：只查档位/提现，不跑任务
  audit: process.argv.includes('--audit'),
  dry: process.argv.includes('--dry'),
};

const DEBUG = CONFIG.debug;
const AUDIT_DIR = path.join(__dirname, 'logs');
const LOG = [];

/* ---------------------------- 工具 ---------------------------- */

const md5 = (s) => crypto.createHash('md5').update(s, 'utf8').digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => Date.now();
const pad = (n) => String(n).padStart(2, '0');
const stamp = () => { const d = new Date(); return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); };
const money = (coins, rate) => (coins / (rate || 10000));

function log(...a) { const s = a.join(' '); LOG.push(s); console.log(s); }
function dbg(...a) { if (DEBUG) console.log('  · ' + a.join(' ')); }
function maskToken(t) { return t ? t.slice(0, 4) + '***' + t.slice(-4) : '-'; }
function maskUid(u) { u = String(u || ''); return u.length > 7 ? u.slice(0, 4) + '***' + u.slice(-3) : u; }
function maskOpenid(o) { o = String(o || ''); return o ? o.slice(0, 4) + '***' + o.slice(-4) : '未配置'; }

/* ---------------------------- 签名 / 请求 ---------------------------- */

/** 实证签名：md5(SALT + sort(k=v)拼接 + body + SALT) */
function signWeb(params, bodyStr) {
  const keys = Object.keys(params).filter((k) => k !== 'signature').sort();
  const s = keys.map((k) => k + '=' + params[k]).join('');
  return md5(SALT + s + (bodyStr || '') + SALT);
}

function baseParams(acc, extra) {
  const p = {
    srcappid: SRCAPPID,
    clientver: CLIENTVER,
    clienttime: String(now()),
    mid: acc.mid,
    uuid: acc.mid,
    dfid: acc.dfid,
    appid: APPID,
    userid: acc.userid,
    token: acc.token,
    from: 'client',
  };
  if (extra) for (const k of Object.keys(extra)) p[k] = extra[k];
  return p;
}

function request(acc, method, apiPath, extra, body) {
  const params = baseParams(acc, extra);
  const bodyStr = body ? JSON.stringify(body) : '';
  params.signature = signWeb(params, bodyStr);
  const qs = Object.keys(params).map((k) => k + '=' + encodeURIComponent(params[k])).join('&');
  const url = 'https://' + HOST + apiPath + '?' + qs;
  const headers = {
    'User-Agent': UA,
    'KG-THash': KG_THASH,
    'KG-Rec': '1',
    'KG-RC': '1',
    'KG-RFB': '0',
    'KG-FAKE': acc.userid,
    'UNI-UserAgent': UNI_UA,
    Accept: '*/*',
  };
  if (body) headers['Content-Type'] = 'application/json';
  const started = now();
  return new Promise((resolve) => {
    const rq = https.request(url, { method, headers }, (res) => {
      let raw = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { raw += c; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(raw); } catch (e) { /* 非 JSON 原样返回 */ }
        const r = { http: res.statusCode, json, raw: raw.slice(0, 4000), ms: now() - started };
        dbg(method, apiPath, '->', r.http, 'errcode=' + (json && json.errcode), r.ms + 'ms');
        if (CONFIG.audit) audit(apiPath, { method, params: { ...params, signature: params.signature, token: maskToken(acc.token) }, body, res: r });
        resolve(r);
      });
    });
    rq.on('error', (e) => resolve({ http: 0, json: null, raw: 'ERR ' + e.message, ms: now() - started }));
    rq.setTimeout(TO, () => { rq.destroy(); resolve({ http: 0, json: null, raw: 'TIMEOUT', ms: TO }); });
    if (body) rq.write(bodyStr);
    rq.end();
  });
}

function audit(apiPath, payload) {
  try {
    if (!fs.existsSync(AUDIT_DIR)) fs.mkdirSync(AUDIT_DIR, { recursive: true });
    const f = path.join(AUDIT_DIR, 'audit-' + stamp() + '.jsonl');
    fs.appendFileSync(f, JSON.stringify({ t: new Date().toISOString(), api: apiPath, ...payload }) + '\n', 'utf8');
  } catch (e) { /* 落盘失败不影响主流程 */ }
}

const get = (acc, p, extra) => request(acc, 'GET', p, extra, null);
const post = (acc, p, body, extra) => request(acc, 'POST', p, extra, body);
const dataOf = (r) => (r && r.json && r.json.data) || null;
const errOf = (r) => {
  if (!r) return 'no response';
  if (r.http === 0) return r.raw;
  const j = r.json || {};
  return j.error || j.errmsg || j.msg || ('errcode=' + j.errcode + ' http=' + r.http);
};
const okOf = (r) => !!(r && r.json && (r.json.errcode === 0 || r.json.status === 1));

/* ---------------------------- 账号解析 ---------------------------- */

function parseAccounts() {
  let raw = String(CONFIG.ck || '').trim();
  if (!raw) {
    const f = path.join(__dirname, 'kugou_ck.txt');
    if (fs.existsSync(f)) raw = fs.readFileSync(f, 'utf8').trim();
  }
  if (!raw) return [];
  return raw.split(/[&\n\r]+/).map((s) => s.trim()).filter(Boolean).map((line, idx) => {
    const p = line.split('#').map((s) => s.trim());
    if (p.length < 5) {
      log('[跳过] 第' + (idx + 1) + '行 CK 格式错误（需要 备注#userid#token#mid#dfid）');
      return null;
    }
    const [remark, userid, token, mid, dfid] = p;
    if (!/^\d+$/.test(userid)) { log('[跳过] ' + remark + ' 的 userid 不是纯数字'); return null; }
    return { remark: remark || ('账号' + (idx + 1)), userid, token, mid, dfid };
  }).filter(Boolean);
}

/* ---------------------------- 业务动作 ---------------------------- */

async function fetchUserInfo(acc) {
  const r = await get(acc, P.userInfo, { spec: '31', h5: '1' });
  const d = dataOf(r);
  return {
    ok: okOf(r),
    balance: d && d.account ? Number(d.account.balance_coins || 0) : 0,
    cash: d && d.account ? Number(d.account.cash || 0) : 0,
    rate: (d && Number(d.coin_rmb_rate)) || 10000,
    nickname: (d && d.base && d.base.nickname) || '',
    state: (d && d.state) || {},
    err: errOf(r),
    raw: r,
  };
}

async function fetchSignState(acc) {
  const r = await get(acc, P.signState, {});
  const d = dataOf(r);
  const list = (d && d.list) || [];
  const today = list.find((x) => Number(x.today) === 1) || null;
  return { ok: okOf(r), list, today, err: errOf(r), raw: r };
}

/** 签到：优先带 ad 票据（有就双倍），没有就裸签 */
async function doSignon(acc, code, uniVerifyStr) {
  const body = { code: String(code), source: '1' };
  if (uniVerifyStr) {
    body.use_view_ad_award = 1;
    body.use_uni_award = 1;
    body.uni_verify_str = uniVerifyStr;
  }
  const r = await post(acc, P.signon, body, {});
  const d = dataOf(r);
  const aw = d && d.awards;
  return {
    ok: okOf(r),
    coins: aw ? Number(aw.coins || 0) : 0,
    double: !!(d && d.is_double),
    err: errOf(r),
    raw: r,
  };
}

async function fetchTasks(acc) {
  const r = await get(acc, P.infos, {
    with_top_cards: '1', spec: '15', channel: CLIENTVER, source: '1',
    appver: '1000', retain_task_count: '0', pagename: 'netearn',
  });
  const d = dataOf(r);
  const tasks = (d && d.tasks) || [];
  return { ok: okOf(r), tasks, err: errOf(r), raw: r };
}

async function checkRisk(acc, taskid) {
  const r = await get(acc, P.checkRisk, { taskid: String(taskid) });
  const j = r.json || {};
  return { tk: j.tk || '', err: errOf(r), raw: r };
}

async function submitTask(acc, taskid, tk) {
  const body = { actionType: '1', taskid: String(taskid), tk: tk };
  const r = await post(acc, P.submit, body, {});
  const d = dataOf(r);
  const st = (d && d.state) || {};
  const aw = (d && d.awards) || {};
  return {
    ok: okOf(r),
    coins: Number(aw.coins || st.coins || 0),
    done: Number(st.done_count || 0),
    max: Number(st.max_done_count || 1),
    err: errOf(r),
    raw: r,
  };
}

/** 定时任务倒计时：1105 每 interval 分钟一次，next_award_time 给出下一次可领时间 */
async function fetchTaskInfo(acc, taskid) {
  const r = await get(acc, P.taskInfo, { taskid: String(taskid) });
  const d = dataOf(r);
  return { ok: okOf(r), state: (d && d.state) || null, profile: (d && d.profile) || null, err: errOf(r), raw: r };
}

/**
 * 2191「惊喜好礼随心选 / 免费领」(task_group=viewNGet1, max 100)
 * 结构：state.award_2191_list[]，每个奖品需要 N 个广告（view / download / video），
 * 进度字段 finish_view_ad_count / finish_download_ad_count / viewed_ad_count，
 * 全部满足后 finish=0 才可领。广告进度只能由 /yutc/youth/v1/task/report(type=100) 推进，
 * 而该接口强制校验广告平台签发的 uni_verify_str（缺失 50092 / 失效 50069），
 * 票据由 GDT/优量汇 在真实广告投放时下发 —— 纯协议侧无法伪造。
 * 因此本模块做两件事：① 把每个奖品还差几次广告讲清楚；② 进度已满但没领的，自动补领。
 */
async function handleFreeGift(acc, task) {
  const s = (task && task.state) || {};
  const list = s.award_2191_list || [];
  if (!list.length) return { need: 0, claimed: 0, coins: 0, skipped: true };
  let need = 0;
  let claimed = 0;
  let coins = 0;
  const pend = [];
  for (const a of list) {
    const done = Number(a.finish || 0) === 1 || Number(a.award_status || 0) > 0;
    if (done) continue;
    const nv = Math.max(0, Number(a.req_view_ad_count || 0) - Number(a.finish_view_ad_count || 0));
    const nd = Math.max(0, Number(a.req_download_ad_count || 0) - Number(a.finish_download_ad_count || 0));
    const nvd = Math.max(0, Number(a.req_video_ad_count || 0) - Number(a.finish_video_ad_count || 0));
    const left = nv + nd + nvd;
    if (left > 0) {
      need += left;
      pend.push(a.id + ' ' + a.name + '（还差 ' +
        [nv ? nv + '次浏览' : '', nd ? nd + '次下载' : '', nvd ? nvd + '次视频' : ''].filter(Boolean).join(' + ') + '）');
      continue;
    }
    // 进度已满但没领 —— 自动补领
    if (CONFIG.dry) { pend.push(a.id + ' 可补领（dry）'); continue; }
    for (const body of [
      { actionType: '1', taskid: '2191', award_id: a.id },
      { actionType: '1', taskid: '2191', gift_id: a.id },
      { actionType: '1', taskid: '2191' },
    ]) {
      const cr = await checkRisk(acc, '2191');
      if (!cr.tk) break;
      body.tk = cr.tk;
      const r = await post(acc, P.submit, body, {});
      if (okOf(r)) {
        claimed += 1;
        coins += Number((dataOf(r) || {}).awards ? (dataOf(r).awards.coins || 0) : 0) || Number(a.award_coins || 0);
        log('  [成功] 免费领补领 ' + a.id + ' ' + a.name + ' +' + (a.award_coins || '礼包'));
        break;
      }
      await sleep(300);
    }
    await sleep(300);
  }
  return { need, claimed, coins, pend };
}

async function fetchLottery(acc) {
  const r = await get(acc, P.lotteryInfo, {});
  return { ok: okOf(r), data: dataOf(r), err: errOf(r), raw: r };
}

async function fetchGifts(acc) {
  const r = await get(acc, P.giftList, {});
  return { ok: okOf(r), data: dataOf(r), err: errOf(r), raw: r };
}

async function fetchLevels(acc) {
  const r = await get(acc, P.wdLevels, { appver: '1000' });
  const d = dataOf(r);
  return { ok: okOf(r), data: d, err: errOf(r), raw: r };
}

/** 提现申请：按前端 Gn() 的报文原样构造 */
async function applyWithdraw(acc, level, rate) {
  const coins = Number(level.coins || 0);
  const money = coins / (rate || 10000);
  const fee = Math.round(money * 100);
  const body = {
    openid: CONFIG.openid,
    nickname: CONFIG.nickname,
    total_fee: fee,
    coins: coins,
    channel: 3,
  };
  if (level.level_id) body.level_id = Number(level.level_id);
  if (level.type === 1) body.coin_level = -1;
  const r = await Promise.race([
    post(acc, P.wdApply, body, {}),
    new Promise((resolve) => setTimeout(() => resolve({ ok: false, json: null, raw: 'apply timeout', err: 'apply timeout' }), 8000)),
  ]);
  return { ok: okOf(r), data: dataOf(r), err: errOf(r), body, raw: r };
}

/* ---------------------------- 单账号主流程 ---------------------------- */

async function runAccount(acc, idx, total) {
  const tag = '[' + acc.remark + ']';
  const lines = [];
  const N = [];                       // 推送用（带 emoji）
  let fgLine = '';
  const push = (s) => { lines.push(s); };
  const np = (s) => { N.push(s); };
  np('👤 ' + acc.remark + ' · ' + maskUid(acc.userid));
  log('');
  log('='.repeat(56));
  log(tag + ' 开始（' + (idx + 1) + '/' + total + '）  userid=' + acc.userid);

  /* 1. 余额基线 */
  const u0 = await fetchUserInfo(acc);
  if (!u0.ok) {
    log(tag + ' [失败] user/info：' + u0.err + '  → token 可能已失效，跳过该账号');
    push(acc.remark + ' 登录态失效：' + u0.err);
    return { lines, earn: 0 };
  }
  const rate = u0.rate;
  log(tag + ' 初始金币 ' + u0.balance + '（≈¥' + money(u0.balance, rate).toFixed(4) + '）现金 ¥' + u0.cash + ' 汇率 ' + rate);

  /* 2. 签到 */
  const ss = CONFIG.onlyWithdraw ? { ok: false, skipped: true } : await fetchSignState(acc);
  const today = ss.today;
  if (CONFIG.onlyWithdraw) {
    dbg(tag + ' 提现巡检模式：跳过签到/任务');
  } else if (!ss.ok) {
    log(tag + ' [警告] sign_state 读取失败：' + ss.err);
  } else if (!today) {
    log(tag + ' [警告] sign_state 未返回今日条目，跳过签到');
  } else if (Number(today.state) === 1) {
    log(tag + ' 今日已签到（' + today.code + '，' + today.award_coins + ' 金币），跳过');
    np('📅 签到 今日已完成（' + today.award_coins + ' 金币）');
  } else if (CONFIG.dry) {
    log(tag + ' [dry] 今日未签到（' + today.code + '），跳过写请求');
  } else {
    const sg = await doSignon(acc, today.code, null);
    if (sg.ok) {
      log(tag + ' [成功] 签到 ' + today.code + '  +' + sg.coins + ' 金币' + (sg.double ? '（双倍）' : ''));
      np('📅 签到 ' + today.code + '  +' + sg.coins + ' 金币' + (sg.double ? ' ✨双倍' : ''));
    } else {
      log(tag + ' [跳过] 签到未成功：' + sg.err + '（广告票据 uni_verify_str 由广告 SDK 服务端签发，纯协议无法构造）');
      np('📅 签到未成功：' + String(sg.err).slice(0, 40));
    }
    await sleep(600);
  }

  /* 3. 任务扫描 */
  let doneTasks = 0;
  let taskCoins = 0;
  const skipped = [];
  if (CONFIG.tasks && !CONFIG.onlyWithdraw) {
    const ti = await fetchTasks(acc);
    if (!ti.ok) {
      log(tag + ' [失败] system/infos：' + ti.err);
    } else {
      log(tag + ' 任务总数 ' + ti.tasks.length + (CONFIG.dry ? '（dry：只读巡检）' : ''));
      for (const t of ti.tasks) {
        const p = t.profile || {};
        const s = t.state || {};
        const taskid = String(p.taskid);
        const name = p.name || taskid;
        const max = Number(s.max_done_count || 1);
        const done = Number(s.done_count || 0);
        const state = Number(s.state || 0);
        const note = TASK_NOTE[taskid] ? '  « ' + TASK_NOTE[taskid] : '';

        if (max > 0 && done >= max) {
          dbg(tag + ' 跳过 ' + name + '(' + taskid + ') 已完成 ' + done + '/' + max);
          continue;
        }
        if (p.open === 0) { dbg(tag + ' 跳过 ' + name + '（未开放）'); continue; }

        // 2191「免费领」走专线：需要广告票据，只能报进度/补领
        if (taskid === '2191') {
          const fg = await handleFreeGift(acc, t);
          if (fg.skipped) continue;
          if (fg.claimed) {
            doneTasks += fg.claimed; taskCoins += fg.coins;
            log(tag + ' [成功] 免费领补领 ×' + fg.claimed + '  +' + fg.coins + ' 金币');
            fgLine = '🎁 免费领 补领 ×' + fg.claimed + '  +' + fg.coins + ' 金币';
          }
          if (fg.need) {
            log(tag + ' [跳过] 惊喜好礼随心选(2191) 还差 ' + fg.need + ' 次广告（广告票据由广告平台签发，协议侧无法伪造）');
            for (const line of fg.pend.slice(0, 6)) log(tag + '        · ' + line);
            skipped.push('惊喜好礼(2191)：还差 ' + fg.need + ' 次广告');
            fgLine = '🎁 免费领 还差 ' + fg.need + ' 次广告（需真机观看，票据不可伪造）';
          }
          continue;
        }

        // 1105 定时领取金币：按 next_award_time 判断是否到点，避免无效请求
        if (taskid === '1105' && !CONFIG.dry) {
          const ti = await fetchTaskInfo(acc, '1105');
          const st = ti.state || {};
          if (st.next_award_time && st.server_time && Number(st.next_award_time) > Number(st.server_time)) {
            log(tag + ' [等待] 定时领取金币(1105) 还差 ' + (Number(st.next_award_time) - Number(st.server_time)) + ' 秒（每 ' + ((ti.profile || {}).interval || 6) + ' 分钟一次，' + done + '/' + max + '）');
            continue;
          }
        }

        if (CONFIG.dry) {
          log(tag + ' [dry] 可做 ' + name + '(' + taskid + ') ' + done + '/' + max + note);
          continue;
        }

        const remain = max > 0 ? max - done : 1;
        let got = 0;
        let gotCoins = 0;
        let lastErr = '';
        for (let i = 0; i < remain; i++) {
          const cr = await checkRisk(acc, taskid);
          if (!cr.tk) { lastErr = 'check_risk 无 tk（' + cr.err + '）'; break; }
          const sub = await submitTask(acc, taskid, cr.tk);
          if (sub.ok) {
            got += 1;
            gotCoins += sub.coins;
          } else {
            lastErr = sub.err;
            break;
          }
          await sleep(300);
        }
        if (got > 0) {
          doneTasks += got;
          taskCoins += gotCoins;
          log(tag + ' [成功] ' + name + '(' + taskid + ') ×' + got + '  +' + gotCoins + ' 金币' + note);
        } else {
          const short = String(lastErr).slice(0, 48);
          log(tag + ' [跳过] ' + name + '(' + taskid + ') ' + short + note);
          skipped.push(name + '(' + taskid + ')：' + short);
        }
        await sleep(DEBUG ? 200 : 600);
      }
    }
  }

  if (!CONFIG.onlyWithdraw) {
    if (doneTasks > 0) np('🎯 任务 ' + doneTasks + ' 次  +' + taskCoins + ' 金币');
    else np('🎯 任务 0 次（当日额度已满或未到点）');
    if (fgLine) np(fgLine);
    if (skipped.length) {
      np('😴 待完成 ' + skipped.length + ' 项：' + skipped.slice(0, 3).map((s) => String(s).split('：')[0]).join('、') + (skipped.length > 3 ? ' …' : ''));
    }
  }

  /* 4. 抽奖 / 好礼只读巡检 */
  if (CONFIG.onlyWithdraw) { /* 提现巡检模式跳过 */ }
  const lot = CONFIG.onlyWithdraw ? { ok: false } : await fetchLottery(acc);
  if (lot.ok && lot.data) {
    const d = lot.data;
    const chance = d.chance !== undefined ? d.chance : (d.times !== undefined ? d.times : (d.left_times !== undefined ? d.left_times : null));
    if (chance !== null) log(tag + ' 抽奖机会：' + chance);
  }
  const gifts = CONFIG.onlyWithdraw ? { ok: false } : await fetchGifts(acc);
  if (gifts.ok && gifts.data) {
    const list = gifts.data.list || [];
    log(tag + ' 好礼列表：' + list.length + ' 项');
  }

  /* 5. 结算 */
  if (!CONFIG.onlyWithdraw) await sleep(800);
  const u1 = CONFIG.onlyWithdraw ? u0 : await fetchUserInfo(acc);
  const bal1 = u1.ok ? u1.balance : u0.balance;
  const earn = bal1 - u0.balance;
  log(tag + ' 结束金币 ' + bal1 + '（≈¥' + money(bal1, rate).toFixed(4) + '）本轮 +' + earn + '  任务 ' + doneTasks + ' 次 / 任务金币 +' + taskCoins + '  现金 ¥' + (u1.ok ? u1.cash : u0.cash));
  if (!CONFIG.onlyWithdraw) {
    np('💰 金币 ' + u0.balance + ' → ' + bal1 + '（' + (earn >= 0 ? '+' : '') + earn + '） ≈¥' + money(bal1, rate).toFixed(2));
  }

  /* 6. 提现（按服务端窗口 + 余额自动触发） */
  // 整点对齐：距 0/8/12/16/20 点整不到 alignMaxWaitMs 时，等到服务器时间整点再发
  if (CONFIG.onlyWithdraw && CONFIG.alignWindow && !CONFIG.dry) {
    // 用刚才 user/info 的 ts 校准时钟（服务器 - 本地），避免本机时钟漂移导致抢早或抢晚
    const srvTs = (u0.raw && u0.raw.json && u0.raw.json.ts) ? Number(u0.raw.json.ts) * 1000 : 0;
    const offsetMs = srvTs ? (srvTs - Date.now()) : 0;
    if (Math.abs(offsetMs) > 1500) {
      log(tag + ' ⏱ 本机与服务端时差 ' + (offsetMs / 1000).toFixed(1) + ' 秒，已按服务端时间对齐');
    }
    const res = await __align.waitForWindow(CONFIG.alignMaxWaitMs, {
      offsetMs: offsetMs,
      postMs: CONFIG.alignPostMs,
      onWait: function (remain) {
        log(tag + ' ⏰ 距整点窗口还有 ' + (remain / 1000).toFixed(1) + ' 秒，已排队，整点后 ' +
          CONFIG.alignPostMs + 'ms 发请求');
      },
    });
    if (res.waited > 0) {
      const srv = new Date(Date.now() + offsetMs);
      log(tag + ' ⏰ 等待结束，开始发请求');
      log(tag + ' ⏰ 服务端时间 ' + pad(srv.getHours()) + ':' + pad(srv.getMinutes()) + ':' +
        pad(srv.getSeconds()) + '.' + String(srv.getMilliseconds()).padStart(3, '0') + '，开始抢');
    }
  }

  const lv = await fetchLevels(acc);
  if (!lv.ok) {
    log(tag + ' [警告] withdraw/levels：' + lv.err);
  } else {
    const d = lv.data || {};
    const list = d.list || [];
    const maxApply = Number(d.max_apply_count || 0);
    const dayApply = Number(d.day_apply_count || 0);
    const times = (d.times || []).map((x) => Number(x.hour)).filter((h) => !isNaN(h));
    const serverTs = Number(d.server_time || 0) || Math.floor(Date.now() / 1000);
    const sd = new Date(serverTs * 1000);
    const hour = sd.getHours();
    const minute = sd.getMinutes();
    const inWindow = !times.length || times.indexOf(hour) > -1;
    // 窗口内只在前 KG_WINDOW_MIN 分钟尝试，避免整点后反复空打
    const early = minute <= CONFIG.windowMin;
    // 每天只有 1 次机会（max_apply_count=1），所以：优先提 KG_WITHDRAW_PREFER（默认 10000=¥1），
    // 该档无库存/不够时，其余档仍按大额优先，避免浪费当天唯一的一次
    const prefer = CONFIG.withdrawPrefer;
    const stock = list
      .filter((x) => x.can_apply && !x.no_stock && !!x.level_id)
      .sort((a, b) => {
        const pa = Number(a.coins) === prefer ? 0 : 1;
        const pb = Number(b.coins) === prefer ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return Number(b.coins) - Number(a.coins);
      });
    const affordable = stock.filter((x) => bal1 >= Number(x.coins));
    const minStock = stock.length ? Number(stock[stock.length - 1].coins) : 0;

    log(tag + ' 提现窗口：' + (times.length ? times.map((h) => pad(h) + ':00').join(' / ') : '未知') +
      '  当前 ' + pad(hour) + ':' + pad(minute) + (inWindow ? ' 窗口内' : ' 窗口外') +
      '  今日已申请 ' + dayApply + '/' + maxApply);
    log(tag + ' 可申请档位：' + (stock.length
      ? stock.map((x) => x.coins + '金币' + (x.tag ? '(' + x.tag + ')' : '') +
          (Number(x.coins) === prefer ? ' ★优先' : '')).join(' / ')
      : '无（全部无库存）') + '  余额 ' + bal1 +
      '  优先档 ' + prefer + '金币(≈¥' + money(prefer, rate).toFixed(2) + ')');

    // 巡检模式下「没库存/没到窗口/次数用尽」都属于正常空跑，不推送
    const quiet = CONFIG.onlyWithdraw;
    if (!stock.length) {
      log(tag + ' 当前没有有库存的提现档位，等下次窗口');
      if (!quiet) np('📦 提现 暂无库存，守 ' + times.map((h) => pad(h)).join('/') + ' 点窗口');
      if (quiet) return { lines, earn };
    } else if (!CONFIG.withdraw) {
      log(tag + ' 提现开关关闭（KG_WITHDRAW=0），仅提示');
      if (affordable.length) np('📦 可提现 ' + affordable[0].coins + ' 金币（KG_WITHDRAW=0 未提交）');
    } else if (!affordable.length) {
      const pStock = stock.find((x) => Number(x.coins) === prefer);
      log(tag + ' 余额不足：最低 ' + minStock + ' 金币档还差 ' + (minStock - bal1) + ' 金币');
      if (pStock) log(tag + '   优先档 ' + prefer + ' 金币（≈¥' + money(prefer, rate).toFixed(2) + '）还差 ' + (prefer - bal1) + ' 金币');
    } else if (maxApply > 0 && dayApply >= maxApply) {
      log(tag + ' 今日提现次数已用尽（' + dayApply + '/' + maxApply + '），明天再提');
      if (!quiet) np('🕐 提现 今日次数已用尽（' + dayApply + '/' + maxApply + '），明日继续');
      if (quiet) return { lines, earn };
    } else if (!inWindow && !CONFIG.withdrawAnytime) {
      log(tag + ' 不在提现窗口（' + times.map((h) => pad(h)).join('/') + ' 点），到点自动提');
      if (!quiet) np('📦 提现 可提 ' + affordable[0].coins + ' 金币' +
        (Number(affordable[0].coins) === prefer ? '（¥1 优先档）' : '') +
        '，等 ' + times.map((h) => pad(h)).join('/') + ' 点窗口');
      if (quiet) return { lines, earn };
    } else if (!inWindow && CONFIG.withdrawAnytime) {
      // 非窗口期但有库存：说明服务器补货时间不固定，直接试一把（成败由服务端决定）
      log(tag + ' ⚡ 非窗口期发现有 ' + affordable.length + ' 个可申请档位（' +
        (CONFIG.onlyWithdraw ? '提现巡检' : '任务中心轮询') + '），尝试直接提现');
    } else if (inWindow && !early) {
      log(tag + ' 本窗口已过前 ' + CONFIG.windowMin + ' 分钟，下一窗口再试');
      if (quiet) return { lines, earn };
    } else if (!CONFIG.openid) {
      log(tag + ' [跳过] 缺 KG_OPENID（提现报文必须带绑定微信 openid）');
      np('⚠️ 提现 缺 KG_OPENID（openid 在广告 SDK 请求里，见文档）');
    } else if (CONFIG.withdrawDry) {
      log(tag + ' [dry] 余额已够 ' + affordable[0].coins + ' 金币档位，未提交申请');
    } else {
      let done = false;
      const pick = affordable[0];
      log(tag + ' 本轮申请档位：' + pick.coins + ' 金币 ≈¥' + money(pick.coins, rate).toFixed(2) +
        (Number(pick.coins) === prefer ? '（优先档 ✓）' : '（优先档 ' + prefer + ' 不可用，降级）'));
      for (const tier of affordable) {
        const w = await applyWithdraw(acc, tier, rate);
        if (w.ok) {
          done = true;
          log(tag + ' [成功] 提现申请已提交：' + tier.coins + ' 金币 ≈¥' +
            money(tier.coins, rate).toFixed(2) + '（total_fee=' + w.body.total_fee + ' 分' +
            (Number(tier.coins) === prefer ? '，命中优先档' : '，非优先档 ' + prefer) + '）');
          np('💸 提现 ' + tier.coins + ' 金币 ≈¥' + money(tier.coins, rate).toFixed(2) +
            ' 已提交' + (Number(tier.coins) === prefer ? '（¥1 优先档）' : ''));
          break;
        }
        const msg = String(w.err);
        if (/未实名|实名/.test(msg)) {
          log(tag + ' [失败] 提现被拦：' + msg + '  → 需在 App 内完成实名认证，认证后下一窗口自动出金');
          np('🪪 提现待实名认证（App 内完成后下一窗口自动出金）');
          break;
        }
        if (/库存|已抢|售罄|no_stock/.test(msg)) { log(tag + ' [跳过] ' + tier.coins + ' 档：' + msg + '，换下一档'); continue; }
        log(tag + ' [失败] 提现 ' + tier.coins + ' 档：' + msg);
        np('⚠️ 提现失败：' + String(msg).slice(0, 40));
        break;
      }
      if (!done) log(tag + ' 本轮未完成提现（原因见上）');
    }
  }

  if (skipped.length) log(tag + ' 未完成任务：' + skipped.length + ' 个（原因见上）');
  return { lines, earn, N };
}

/* ---------------------------- 推送 ---------------------------- */

async function notify(title, content) {
  if (!CONFIG.push) { log('\n[推送已关闭] ' + title + '\n' + content); return; }
  try {
    const mod = require(path.join(__dirname, 'sendNotify.js'));
    await mod.sendNotify(title, content);
  } catch (e) {
    log('\n【' + title + '】\n' + content);
  }
}

/* ---------------------------- 入口 ---------------------------- */

(async () => {
  const accs = parseAccounts();
  console.log('酷狗概念版任务中心 ' + VERSION + ' · ' + accs.length + ' 个账号' + (CONFIG.audit ? ' · audit' : '') + (CONFIG.dry ? ' · dry' : ''));
  if (!accs.length) {
    console.log('未配置 KG_CK。格式：备注#userid#token#mid#dfid，多账号用 & 或换行分隔。');
    console.log('token/mid/dfid 取自抓包：任意一次 gateway.kugou.com/yutc/youth/* 请求的 query。');
    process.exit(0);
  }
  // 提现巡检：先做本地预检，离窗口太远就秒退（不发任何请求）
  if (CONFIG.onlyWithdraw && CONFIG.alignWindow && !CONFIG.dry) {
    const near = __align.nearWindow(CONFIG.alignMaxWaitMs, CONFIG.alignRetryMs, 0);
    if (!near.go) {
      console.log('[提现巡检] 距下一个提现窗口还有 ' + Math.round(near.ahead / 60000) +
        ' 分钟（刚过窗口 ' + Math.round(near.behind / 60000) + ' 分钟），本次不联网直接退出');
      process.exit(0);
    }
  }

  const summary = [];
  const blocks = [];
  let totalEarn = 0;
  for (let i = 0; i < accs.length; i++) {
    try {
      const r = await runAccount(accs[i], i, accs.length);
      summary.push(...r.lines);
      if (r.N && r.N.length) blocks.push(r.N.join('\n'));
      totalEarn += r.earn;
    } catch (e) {
      log('[异常] ' + accs[i].remark + '：' + (e && e.message));
      summary.push(accs[i].remark + ' 异常：' + (e && e.message));
      blocks.push('⚠️ ' + accs[i].remark + ' · ' + maskUid(accs[i].userid) + '\n💥 异常：' + (e && e.message));
    }
    if (i < accs.length - 1) await sleep(CONFIG.delay);
  }
  log('');
  log('='.repeat(56));
  log('全部完成：' + accs.length + ' 个账号，本轮合计 +' + totalEarn + ' 金币');
  if (CONFIG.onlyWithdraw) {
    // 提现巡检每几分钟一次，不推送，避免 sendNotify 阻塞导致进程堆积
    if (summary.length) log('[提现巡检] ' + summary.join(' / '));
    log('[提现巡检] 结束');
    return;
  }
  if (summary.length) {
    const head = '📊 ' + accs.length + ' 个账号 · 本轮合计 ' + (totalEarn >= 0 ? '+' : '') + totalEarn + ' 金币';
    const tail = '⏰ 排程：每 10 分钟一轮 · 提现窗口 00/08/12/16/20 点';
    await notify('🎵 酷狗概念版 · 任务中心', [head, '', blocks.join('\n\n'), '', tail].join('\n'));
  } else {
    log('[任务中心] 本轮无可推送内容，跳过推送');
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
