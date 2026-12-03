/*
 * 淘宝闪购（饿了么）· 幸运星 / 免单 登录态抓取 → 青龙同步
 * Quantumult X 重写脚本（script-response-header）
 *
 * 设计参考：Ferry — https://github.com/lonelyman0108/ferry
 *   1) 环境适配层：同一份代码在 QX / Loon / Surge / Stash 下都能跑（dollar-API 分派）；
 *   2) 取值语义层：按「位置 in + 键 path」从请求/响应里取声明过的字段，不碰别的；
 *   3) 去重层：本地指纹（FNV-1a）比对，值没变就不回传；
 *   4) 通道层：青龙 OpenAPI（token 缓存）或 Webhook，失败走通知；
 *   5) 纪律层：无论成功失败，$done 恰好调用一次；通知里只写字段名，不写登录态原文。
 *
 * 抓取点：waimai-guide.ele.me（淘宝闪购 / 饿了么 App 内活动页唯一必经的 H5 mtop 网关）
 *   - 请求头 Cookie          → SID / cookie2 / unb（账号身份）
 *   - 请求头 x-umt/x-utdid/x-ele-ua → 真机令牌（青龙脚本领奖的硬门槛）
 *   - 响应头 Set-Cookie      → _m_h5_tk / _m_h5_tk_enc / tfstk 等（会话续期与附属字段）
 *
 * 配置三层，后层覆盖前层：
 *   A. 本文件 CONFIG 的默认值（改代码，不推荐给订阅用）；
 *   B. BoxJs 面板（推荐）：装上 boxjs 订阅后，在 BoxJs 里填青龙地址与凭据，
 *      脚本按「设置项 id」直接读存储，键名见下方 BOX_KEY；
 *   C. 脚本地址的 # 后面的参数（覆盖一切，适合临时调试）：
 *      .../shangou_qx_ck.js#mode=ql&qlUrl=http://QL_HOST:5700&qlId=xxx&qlSecret=yyy
 *   优先级：C > B > A。
 *
 * 语法：只用 ES5（var / function / 无箭头函数），兼容 QX 与各家的旧 JS 引擎。
 *  new Env('淘宝闪购（QX 取 CK 旧版）');   // 辅助模块，不建定时任务
 */

/* ==================================================================
 *  0. ★ 只改这里：把下面四行填成你自己的，其余一律不用动 ★
 * ================================================================== */

var CONFIG = {
  mode: '', qlUrl: '', qlId: '', qlSecret: '', qlName: 'SHANGOU_CK',
  qlMode: 'merge', hook: '', hookToken: '',
  interval: 180, refreshHours: 6, alert: 1
};

/* ==================================================================
 * 1. 常量
 * ================================================================== */

var VERSION = '1.0.0';

// 抓取域名：与同步侧解耦——换 App 版本只影响这里的 host/路径，不影响推送逻辑
var CAPTURE_HOST = 'waimai-guide.ele.me';
var CAPTURE_PATH_PREFIX = '/h5/';

// 必要 Cookie 名（缺 unb 说明抓的是小程序通道，H5 网关会回 SESSION_EXPIRED）
var REQUIRED_COOKIES = ['SID', 'cookie2', 'unb'];
// 真机令牌（有则更强，缺 umt 时青龙脚本领奖会被判 RISK_USER）
var DEVICE_HEADERS = ['x-umt', 'x-utdid', 'x-ele-ua'];

// 本地存储键
var K_ROUTE = 'sgqx.ql';          // 同步路由（青龙凭据）缓存
var K_LAST = 'sgqx.last.';        // 每账号上次回传的指纹
var K_WARN = 'sgqx.warn.';        // 提示节流
var K_TOKEN = 'sgqx.ql.token';    // 青龙 token 缓存
var K_DEBUG = 'sgqx.debug';       // 最近一次抓取摘要（排错用，不含原文）
// Cookie 常常分散在多个请求里：域名主站请求带账号 Cookie，/h5/ 网关只带会话票据。
// 所以按「同名取最新」累积到本地，等字段齐了再推送。
var K_ACC = 'sgqx.acc.cookie';    // 累积的 Cookie 碎片（含敏感值，仅本机）
var K_ACC_META = 'sgqx.acc.meta'; // 累积的元信息：unb / umt / 时间
var ACC_TTL_MS = 30 * 60 * 1000;  // 超过 30 分钟的碎片作废，避免串号

// BoxJs 设置项 id：与 boxjs/sgqx.boxjs.json 里的 settings[].id 必须逐字一致
var BOX_KEY = {
  enable: 'chavy_sgqx_quanx_enable',
  mode: 'chavy_sgqx_quanx_mode',
  qlUrl: 'chavy_sgqx_quanx_qlurl',
  qlId: 'chavy_sgqx_quanx_qlid',
  qlSecret: 'chavy_sgqx_quanx_qlsecret',
  qlName: 'chavy_sgqx_quanx_qlname',
  qlMode: 'chavy_sgqx_quanx_qlmode',
  hook: 'chavy_sgqx_quanx_hook',
  hookToken: 'chavy_sgqx_quanx_hooktoken',
  interval: 'chavy_sgqx_quanx_interval',
  refreshHours: 'chavy_sgqx_quanx_refreshhours',
  alert: 'chavy_sgqx_quanx_alert'
};

var HTTP_TIMEOUT_MS = 5000;       // 单个 HTTP 请求超时
var SAFETY_TIMEOUT_MS = 15000;    // 整脚本兜底超时（到点强制 $done）
var WARN_INTERVAL_MS = 60 * 60 * 1000;
var QL_TOKEN_KEEP_MS = 24 * 60 * 60 * 1000;

/* ==================================================================
 * 2. 环境适配层（QX / Loon / Surge / Stash 共用）
 * ================================================================== */

var G = (typeof globalThis !== 'undefined') ? globalThis : this;
var IS_QX = typeof $task !== 'undefined';

function readStore(key) {
  try { return IS_QX ? $prefs.valueForKey(key) : $persistentStore.read(key); } catch (e) { return null; }
}

// 写入顺序同 $persistentStore.write：先值后键
function writeStore(value, key) {
  try { return IS_QX ? $prefs.setValueForKey(value, key) : $persistentStore.write(value, key); } catch (e) { return false; }
}

// 通知只写字段名与状态，绝不写登录态原文
function notify(title, subtitle, body) {
  try {
    if (IS_QX) $notify(title, subtitle, body);
    else if (typeof $notification !== 'undefined') $notification.post(title, subtitle, body);
  } catch (e) { /* 通知失败不影响主流程 */ }
}

function warnOnce(kind, subtitle, body) {
  warnOnceRate(kind, WARN_INTERVAL_MS, subtitle, body);
}

// warnOnceRate 按指定间隔节流
function warnOnceRate(kind, intervalMs, subtitle, body) {
  var key = K_WARN + kind;
  var now = Date.now();
  var last = Number(readStore(key) || 0);
  if (now - last < intervalMs) return;
  writeStore(String(now), key);
  notify('闪购取CK', subtitle, body);
}

// 统一的 HTTP 适配：回调 cb(err, {status, headers, body})
function httpRequest(opts, cb) {
  var called = false;
  function once(err, res) {
    if (called) return;
    called = true;
    cb(err, res);
  }
  var timer = null;
  try {
    timer = setTimeout(function () { once(new Error('请求超时')); }, HTTP_TIMEOUT_MS);
  } catch (e) { timer = null; }
  function clear() {
    try { if (timer) clearTimeout(timer); } catch (e) { /* 忽略 */ }
  }
  try {
    if (IS_QX) {
      $task.fetch({
        url: opts.url,
        method: opts.method || 'GET',
        headers: opts.headers || {},
        body: opts.body
      }).then(
        function (r) {
          clear();
          once(null, { status: r.statusCode, headers: r.headers || {}, body: r.body });
        },
        function (r) {
          clear();
          once(new Error((r && r.error) || '请求失败'));
        }
      );
      return;
    }
    var o = { url: opts.url, headers: opts.headers || {}, body: opts.body };
    var method = String(opts.method || 'GET').toLowerCase();
    if (typeof $httpClient !== 'undefined' && $httpClient[method]) {
      $httpClient[method](o, function (err, resp, data) {
        clear();
        if (err) once(new Error(String(err)));
        else once(null, { status: resp.status || resp.statusCode, headers: resp.headers || {}, body: data });
      });
      return;
    }
    once(new Error('当前客户端不支持 HTTP 请求'));
  } catch (e) {
    clear();
    once(e);
  }
}

/* ==================================================================
 * 3. 参数解析（QX 放在脚本地址的 # 后面）
 * ================================================================== */

function decodeComponent(s) {
  try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return null; }
}

// 语义同 Go 的 url.ParseQuery：+ 解码为空格，无 = 时值为空串，同名只取第一个
function parseQuery(s) {
  var out = {};
  if (!s) return out;
  var parts = String(s).split('&');
  for (var i = 0; i < parts.length; i++) {
    var part = parts[i];
    if (!part) continue;
    var eq = part.indexOf('=');
    var k = decodeComponent(eq >= 0 ? part.slice(0, eq) : part);
    var v = decodeComponent(eq >= 0 ? part.slice(eq + 1) : '');
    if (k === null || v === null) continue;
    if (!Object.prototype.hasOwnProperty.call(out, k)) out[k] = v;
  }
  return out;
}

function scriptArgument() {
  var raw = '';
  try {
    if (typeof $argument === 'object' && $argument !== null) return $argument;
    if (typeof $argument === 'string') raw = $argument;
  } catch (e) { /* 忽略 */ }
  // 从脚本地址里取参数：优先 ? 查询串，其次 # 片段。
  // QX 的配置文件里 # 是注释符，写 # 参数会被截断，所以 ? 写法更可靠。
  if (!raw) {
    try {
      if (typeof $environment !== 'undefined' && typeof $environment.sourcePath === 'string') {
        var sp = String($environment.sourcePath);
        var h = sp.indexOf('#');
        var q = sp.indexOf('?');
        if (q >= 0 && (h < 0 || q < h)) {
          var tail = h >= 0 ? sp.slice(q + 1, h) : sp.slice(q + 1);
          raw = tail;
        } else if (h >= 0) {
          raw = sp.slice(h + 1);
        }
      }
    } catch (e) { /* 忽略 */ }
  }
  return parseQuery(raw);
}

// BoxJs 的 settings[].id 就是存储键，脚本直接按键读取；
// 兼容几种「看起来像没填」的写法：undefined / null / 空串 / 只有空格。
function boxValue(key) {
  var v = readStore(key);
  if (v === undefined || v === null) return '';
  if (typeof v === 'object') {
    try { v = JSON.stringify(v); } catch (e) { return ''; }
  }
  return String(v).trim();
}

// 数值型设置项：BoxJs 里是 number，取不到就用默认值
function boxNumber(key, fallback) {
  var raw = boxValue(key);
  if (raw === '') return fallback;
  var n = Number(raw);
  return isFinite(n) ? n : fallback;
}

// applyConfig 把三层配置合并进 CONFIG：默认值 → BoxJs → 脚本参数（后者覆盖前者）
function applyConfig(args) {
  var map = {
    mode: 'mode', qlUrl: 'qlUrl', qlId: 'qlId', qlSecret: 'qlSecret',
    qlName: 'qlName', qlMode: 'qlMode', hook: 'hook', hookToken: 'hookToken',
    interval: 'interval', refreshHours: 'refreshHours', alert: 'alert'
  };
  // 总开关：只有明确填 0 / false / no / off 才算关闭；
  // 没填过视为开启，这样只用 # 参数的老用法不受影响。
  var boxOff = /^(0|false|no|off)$/i.test(boxValue(BOX_KEY.enable));
  if (boxOff) CONFIG.mode = '';

  // ② BoxJs 层
  if (!boxOff) {
    for (var bk in map) {
      if (!Object.prototype.hasOwnProperty.call(map, bk)) continue;
      var key = BOX_KEY[bk];
      if (!key) continue;
      if (bk === 'interval' || bk === 'refreshHours' || bk === 'alert') {
        var n = boxNumber(key, null);
        if (n !== null) CONFIG[bk] = n;
      } else {
        var bv = boxValue(key);
        if (bv !== '') CONFIG[bk] = bv;
      }
    }
    // ③ 脚本参数层（最高优先级）
    for (var k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      if (args && Object.prototype.hasOwnProperty.call(args, k) && args[k] !== '') {
        CONFIG[k] = args[k];
      }
    }
  }
  CONFIG.interval = Math.max(0, Number(CONFIG.interval) || 0);
  CONFIG.refreshHours = Math.max(0, Number(CONFIG.refreshHours) || 0);
  CONFIG.alert = String(CONFIG.alert) === '0' ? 0 : 1;
  CONFIG.qlName = String(CONFIG.qlName || 'SHANGOU_CK').replace(/\s+/g, '') || 'SHANGOU_CK';
  // 从 BoxJs 多行输入里粘过来的值，去掉换行与首尾空白
  CONFIG.qlUrl = String(CONFIG.qlUrl || '').replace(/\s+/g, '');
  CONFIG.qlId = String(CONFIG.qlId || '').replace(/\s+/g, '');
  CONFIG.qlSecret = String(CONFIG.qlSecret || '').replace(/\s+/g, '');
  CONFIG.hook = String(CONFIG.hook || '').replace(/\s+/g, '');
  CONFIG.hookToken = String(CONFIG.hookToken || '').replace(/\s+/g, '');
  CONFIG.qlMode = String(CONFIG.qlMode || 'merge').toLowerCase() === 'replace' ? 'replace' : 'merge';
  CONFIG.mode = String(CONFIG.mode || '').toLowerCase();
  return CONFIG;
}

/* ==================================================================
 * 4. 取值语义层（与 ferry 的 internal/rules 同一套思路）
 *    field = { key, in, path, matcher }   in: header | cookie | setcookie
 * ================================================================== */

function headerValues(headers, name) {
  var out = [];
  if (!headers) return out;
  var lower = String(name).toLowerCase();
  for (var k in headers) {
    if (!Object.prototype.hasOwnProperty.call(headers, k)) continue;
    if (String(k).toLowerCase() !== lower) continue;
    var v = headers[k];
    if (Array.isArray(v)) {
      for (var i = 0; i < v.length; i++) out.push(String(v[i]));
    } else if (v !== undefined && v !== null) {
      var s = String(v);
      // 部分客户端把多条 Set-Cookie 用换行拼在一起
      if (lower === 'set-cookie' && s.indexOf('\n') >= 0) {
        var lines = s.split('\n');
        for (var j = 0; j < lines.length; j++) if (lines[j].trim()) out.push(lines[j]);
      } else {
        out.push(s);
      }
    }
  }
  return out;
}

function headerValue(headers, name) {
  var vs = headerValues(headers, name);
  return vs.length ? vs[0] : undefined;
}

// 解析一条 Cookie 头为 [{name, value}]，保留顺序
function parseCookieHeader(line) {
  var out = [];
  var parts = String(line || '').split(';');
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].trim();
    if (!p) continue;
    var eq = p.indexOf('=');
    if (eq <= 0) continue;
    var name = p.slice(0, eq).trim();
    var value = p.slice(eq + 1);
    if (value.length >= 2 && value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') {
      value = value.slice(1, -1);
    }
    out.push({ name: name, value: value });
  }
  return out;
}

// 解析一条 Set-Cookie 的「名=值」部分（后面的属性全丢弃）
function parseSetCookie(line) {
  var first = String(line || '').split(';')[0];
  var eq = first.indexOf('=');
  if (eq <= 0) return null;
  return { name: first.slice(0, eq).trim(), value: first.slice(eq + 1).trim() };
}

function cookieGet(list, name) {
  for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i].value;
  return undefined;
}

// 合并：已有名字就地更新，新的追加到末尾
function cookieSet(list, name, value) {
  for (var i = 0; i < list.length; i++) {
    if (list[i].name === name) { list[i].value = value; return; }
  }
  list.push({ name: name, value: value });
}

function cookieSerialize(list) {
  var out = [];
  for (var i = 0; i < list.length; i++) {
    if (!list[i].name) continue;
    out.push(list[i].name + '=' + list[i].value);
  }
  return out.join('; ');
}

/* ==================================================================
 * 5. 抓取 + 校验（对应 ferry 的 collect + validate）
 * ================================================================== */

function hostOf(url) {
  var m = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/([^\/?#]*)/.exec(String(url || ''));
  if (!m) return '';
  var authority = m[1];
  var at = authority.lastIndexOf('@');
  if (at >= 0) authority = authority.slice(at + 1);
  var host = authority.charAt(0) === '[' ? authority.slice(1, authority.indexOf(']')) : authority.split(':')[0];
  return host.toLowerCase().replace(/\.$/, '');
}

function pathOf(url) {
  var m = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^\/?#]*([^?#]*)/.exec(String(url || ''));
  return (m && m[1]) || '/';
}

// collect 从一次响应里取出「账号 + 真机令牌 + 合并后的 Cookie」
// 是否属于要抓的域名。
// 依据：青龙里现有的 SHANGOU_CK 含 _tb_token_ / sgcookie / x5check_ele / __ebg_uid / UTUSER
// 这些字段来自淘宝系域名；而 waimai-guide.ele.me 的 /h5/ 请求只带会话票据。
// 所以 ele.me 与 taobao.com 两条线都要收，攒齐后再推。
function isCaptureHost(host) {
  var h = String(host || '').toLowerCase();
  if (!h) return false;
  if (h === CAPTURE_HOST) return true;
  if (/(^|\.)ele\.me$/.test(h)) return true;
  if (/(^|\.)taobao\.com$/.test(h)) return true;
  return false;
}

function collect(req, res) {
  var url = (req && req.url) || '';
  var host = hostOf(url);
  var path = pathOf(url);
  if (!isCaptureHost(host)) return null;                     // 饿了么系域名

  var list = [];
  // ① 请求头 Cookie：账号身份的主来源
  var reqCookies = headerValues(req.headers, 'cookie');
  for (var i = 0; i < reqCookies.length; i++) {
    var parsed = parseCookieHeader(reqCookies[i]);
    for (var j = 0; j < parsed.length; j++) cookieSet(list, parsed[j].name, parsed[j].value);
  }
  // ② 响应头 Set-Cookie：会话续期与附属字段（_m_h5_tk / tfstk …）
  var setCookies = headerValues(res && res.headers, 'set-cookie');
  var refreshed = [];
  for (var k = 0; k < setCookies.length; k++) {
    var sc = parseSetCookie(setCookies[k]);
    if (!sc || !sc.name) continue;
    cookieSet(list, sc.name, sc.value);
    refreshed.push(sc.name);
  }
  // ③ 真机令牌：只在请求头里出现
  var device = {};
  for (var d = 0; d < DEVICE_HEADERS.length; d++) {
    var v = headerValue(req.headers, DEVICE_HEADERS[d]);
    if (v) device[DEVICE_HEADERS[d]] = v;
  }

  // ④ 合并历史累积的碎片：同名以本次为准，旧碎片补缺
  var merged = loadAccum();
  for (var m = 0; m < list.length; m++) cookieSet(merged, list[m].name, list[m].value);

  // 真机令牌也累积
  var meta = loadAccMeta();
  var devMerged = {};
  var dk;
  for (dk in (meta.device || {})) if (Object.prototype.hasOwnProperty.call(meta.device, dk)) devMerged[dk] = meta.device[dk];
  for (dk in device) if (Object.prototype.hasOwnProperty.call(device, dk)) devMerged[dk] = device[dk];
  if (!devMerged['x-umt'] && meta.umt) devMerged['x-umt'] = meta.umt;

  var cookieStr = cookieSerialize(merged);
  // 立刻落盘，供后续请求补齐
  if (list.length) {
    try {
      writeStore(cookieStr, K_ACC);
      var prevMeta = loadAccMeta();
      var hosts = prevMeta.hosts || {};
      var names = [];
      for (var q = 0; q < list.length; q++) if (list[q].name) names.push(list[q].name);
      hosts[host] = { names: names.slice(0, 12), at: Math.floor(Date.now() / 1000), len: cookieStr.length };
      writeStore(JSON.stringify({
        device: devMerged, at: Date.now(), unb: cookieValue(merged, 'unb') || '', hosts: hosts
      }), K_ACC_META);
    } catch (e) { /* 存储失败不影响本次 */ }
  }

  return {
    host: host,
    path: path,
    list: merged,
    cookie: cookieStr,
    refreshed: refreshed,
    device: devMerged,
    ua: headerValue(req.headers, 'user-agent') || '',
    partial: cookieStr.length < 200,
    at: Date.now()
  };
}

// ---- 累积层 ----

function accFresh() {
  var meta = loadAccMeta();
  if (!meta.at) return false;
  return (Date.now() - Number(meta.at)) < ACC_TTL_MS;
}

function loadAccum() {
  var list = [];
  if (!accFresh()) return list;
  try {
    var raw = readStore(K_ACC);
    if (raw) list = parseCookieHeader(String(raw));
  } catch (e) { list = []; }
  return list;
}

function loadAccMeta() {
  try {
    var raw = readStore(K_ACC_META);
    if (!raw) return {};
    return JSON.parse(String(raw)) || {};
  } catch (e) { return {}; }
}

function cookieValue(list, name) {
  for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i].value;
  return '';
}

function clearAccum() {
  try { writeStore('', K_ACC); writeStore('', K_ACC_META); } catch (e) {}
}

// 校验：与 ferry 的字段 min_len / 静态校验同一思路
// 返回 { problems, missing, ready }：missing 是还缺的身份字段，缺着就继续攒，不打扰用户
function validate(hit) {
  var problems = [];
  var missing = [];
  var cookie = hit.cookie || '';
  // 依据青龙现有 CK：真实长度 1080–1265 字符，字段 15–19 个。
  // 门槛设 400，避免收进只有会话票据的半截 Cookie。
  if (cookie.length < 400) problems.push('Cookie 过短（' + cookie.length + ' 字符，需 ≥400）');
  for (var i = 0; i < REQUIRED_COOKIES.length; i++) {
    var name = REQUIRED_COOKIES[i];
    if (cookieGet(hit.list, name) === undefined) { problems.push('缺少 ' + name); missing.push(name); }
  }
  if (!hit.device['x-umt']) problems.push('未抓到 x-umt');
  problems.ready = missing.length === 0 && cookie.length >= 400;
  problems.missing = missing;
  return problems;
}

function isBlocking(problem) {
  // 「缺少 unb / cookie2」= 抓到的是小程序通道，推上去也必然失效，属于硬拦
  return /缺少 (SID|cookie2|unb)/.test(problem) || /过短/.test(problem);
}

/* ==================================================================
 * 6. 去重层（对应 ferry 的 fnv1a + min_interval + 指纹）
 * ================================================================== */

function fnv1a(s) {
  var h = 0x811c9dc5;
  for (var i = 0; i < String(s).length; i++) {
    h ^= String(s).charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return ('0000000' + h.toString(16)).slice(-8);
}

function unbOf(hit) {
  var v = cookieGet(hit.list, 'unb');
  return v ? String(v) : '';
}

// identityHash 只覆盖「身份」字段：SID 变了才算换登录态；
// _m_h5_tk / tfstk 这类每次刷新都变的字段不参与，避免一分钟推十次。
function identityHash(hit) {
  var parts = [];
  for (var i = 0; i < REQUIRED_COOKIES.length; i++) {
    var n = REQUIRED_COOKIES[i];
    parts.push(n + '=' + (cookieGet(hit.list, n) || ''));
  }
  for (var d = 0; d < DEVICE_HEADERS.length; d++) {
    var dn = DEVICE_HEADERS[d];
    parts.push(dn + '=' + (hit.device[dn] || ''));
  }
  return fnv1a(parts.join('|'));
}

// 决定这次要不要推送：身份变化 → 立即推；仅附属字段变化 → 受 interval / refreshHours 约束
function shouldPush(hit) {
  var id = unbOf(hit) || fnv1a(hit.cookie);
  var last = null;
  try { last = JSON.parse(readStore(K_LAST + id) || 'null'); } catch (e) { last = null; }
  var now = Date.now();
  var hash = identityHash(hit);
  var full = fnv1a(hit.cookie);
  if (!last) return { push: true, why: '首次抓取', id: id, hash: hash, full: full };
  if (last.hash !== hash) return { push: true, why: '身份变化（SID/设备令牌）', id: id, hash: hash, full: full };
  if (last.full === full) return { push: false, why: 'Cookie 与上次一致', id: id };
  if (CONFIG.interval > 0 && now - (last.at || 0) < CONFIG.interval * 1000) {
    return { push: false, why: '附属字段刷新，未到最小间隔', id: id };
  }
  if (CONFIG.refreshHours > 0 && now - (last.at || 0) < CONFIG.refreshHours * 3600 * 1000) {
    return { push: false, why: '附属字段刷新，未到定期刷新周期', id: id };
  }
  return { push: true, why: '定期刷新全量 Cookie', id: id, hash: hash, full: full };
}

function markPushed(id, hash, full) {
  writeStore(JSON.stringify({ hash: hash, full: full, at: Date.now() }), K_LAST + id);
}

/* ==================================================================
 * 7. 通道层 A：青龙 OpenAPI（写环境变量）
 * ================================================================== */

// scrub 把可能混进错误信息里的凭据抹掉：换 token 时 client_secret 在 query 里，
// 网络库有时会把整条 URL 带进错误文本（ferry 里叫 stripURL，同一个道理）。
function scrub(s) {
  var out = String(s === undefined || s === null ? '' : s);
  out = out.replace(/client_secret=[^&\s"']*/gi, 'client_secret=***');
  out = out.replace(/client_id=[^&\s"']*/gi, 'client_id=***');
  out = out.replace(/hooks?\/[A-Za-z0-9_\-]+/gi, 'hook/***');
  out = out.replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer ***');
  out = out.replace(/(SID|cookie2|_m_h5_tk|tfstk)=[^;&\s"']*/g, '$1=***');
  return out.length > 200 ? out.slice(0, 200) + '…' : out;
}

function qlBase() {
  return String(CONFIG.qlUrl || '').replace(/\/+$/, '');
}

function qlCacheKey() {
  return qlBase() + '|' + CONFIG.qlId;
}

function qlCall(method, path, token, body, cb) {
  var headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  httpRequest({
    url: qlBase() + path,
    method: method,
    headers: headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  }, function (err, res) {
    if (err) return cb(new Error('连接青龙失败：' + scrub(err.message)));
    var parsed = null;
    try { parsed = JSON.parse(res.body); } catch (e) { parsed = null; }
    if (!parsed) return cb(new Error('青龙返回 HTTP ' + res.status + '，响应不是 JSON'));
    if (res.status === 401) {
      var e401 = new Error('青龙返回 401：应用凭据无效或缺少环境变量权限');
      e401.auth = true;
      return cb(e401);
    }
    if (Number(parsed.code) !== 200) {
      var e2 = new Error('青龙返回 code ' + parsed.code + '：' + scrub(parsed.message || ''));
      e2.auth = Number(parsed.code) === 401;
      return cb(e2);
    }
    cb(null, parsed.data);
  });
}

function qlToken(cb) {
  var cached = null;
  try { cached = JSON.parse(readStore(K_TOKEN) || 'null'); } catch (e) { cached = null; }
  if (cached && cached.key === qlCacheKey()) {
    var exp = Number(cached.exp || 0);
    if (!exp || exp - Date.now() > QL_TOKEN_KEEP_MS) return cb(null, cached.token);
  }
  var qs = '?client_id=' + encodeURIComponent(CONFIG.qlId) + '&client_secret=' + encodeURIComponent(CONFIG.qlSecret);
  qlCall('GET', '/open/auth/token' + qs, '', undefined, function (err, data) {
    if (err) return cb(err);
    if (!data || !data.token) return cb(new Error('青龙未返回 token'));
    var expMs = Number(data.expiration || 0);
    writeStore(JSON.stringify({ key: qlCacheKey(), token: data.token, exp: expMs }), K_TOKEN);
    cb(null, data.token);
  });
}

function qlForgetToken() {
  writeStore('', K_TOKEN);
}

// 按 unb 合并：保留别人的账号，只替换/追加当前这条
function mergeAccountLine(existing, line, unb) {
  var cur = String(existing || '').trim();
  if (!cur) return line;
  var parts = cur.split(/[\n&]+/);
  var out = [];
  var replaced = false;
  for (var i = 0; i < parts.length; i++) {
    var t = parts[i].trim();
    if (!t) continue;
    var m = /unb=(\d+)/.exec(t);
    var tUnb = m ? m[1] : '';
    if (unb && tUnb === unb) {
      if (!replaced) { out.push(line); replaced = true; }
      continue;
    }
    out.push(t);
  }
  if (!replaced) out.push(line);
  return out.join('&');
}

function qlUpsert(line, unb, cb) {
  qlToken(function (err, token) {
    if (err) return cb(err);
    var search = '/open/envs?searchValue=' + encodeURIComponent(CONFIG.qlName);
    qlCall('GET', search, token, undefined, function (e1, list) {
      if (e1) {
        if (e1.auth) qlForgetToken();
        return cb(e1);
      }
      var rows = Array.isArray(list) ? list : [];
      var target = null;
      for (var i = 0; i < rows.length; i++) {
        if (rows[i] && rows[i].name === CONFIG.qlName) { target = rows[i]; break; }
      }
      var value = CONFIG.qlMode === 'replace' ? line : mergeAccountLine(target ? target.value : '', line, unb);
      var remarks = target && target.remarks ? target.remarks : 'sgqx:' + unb;

      if (!target) {
        qlCall('POST', '/open/envs', token, [{ name: CONFIG.qlName, value: value, remarks: remarks }], function (e2, created) {
          if (e2) {
            if (e2.auth) qlForgetToken();
            return cb(e2);
          }
          var id = created && created[0] ? created[0].id : 0;
          if (!id) return cb(null, { action: 'created' });
          qlCall('PUT', '/open/envs/enable', token, [id], function () { cb(null, { action: 'created' }); });
        });
        return;
      }
      if (target.value === value) {
        if (Number(target.status) === 0) {
          qlCall('PUT', '/open/envs/enable', token, [target.id], function () { cb(null, { action: 'enabled' }); });
          return;
        }
        return cb(null, { action: 'unchanged' });
      }
      qlCall('PUT', '/open/envs', token, { id: target.id, name: CONFIG.qlName, value: value, remarks: remarks }, function (e3) {
        if (e3) {
          if (e3.auth) qlForgetToken();
          return cb(e3);
        }
        if (Number(target.status) === 0) {
          qlCall('PUT', '/open/envs/enable', token, [target.id], function () { cb(null, { action: 'updated' }); });
          return;
        }
        cb(null, { action: 'updated' });
      });
    });
  });
}

/* ==================================================================
 * 8. 通道层 B：Webhook（可选，带共享令牌）
 * ================================================================== */

function hookPush(hit, line, cb) {
  var payload = {
    source: 'taobao-shangou-lucky-star',
    host: hit.host,
    unb: unbOf(hit),
    line: line,
    cookie: hit.cookie,
    umt: hit.device['x-umt'] || '',
    utdid: hit.device['x-utdid'] || '',
    eleUa: hit.device['x-ele-ua'] || '',
    ua: hit.ua,
    capturedAt: Math.floor(hit.at / 1000),
    refreshed: hit.refreshed
  };
  var headers = { 'Content-Type': 'application/json' };
  if (CONFIG.hookToken) headers['X-SGQX-Token'] = CONFIG.hookToken;
  httpRequest({ url: CONFIG.hook, method: 'POST', headers: headers, body: JSON.stringify(payload) }, function (err, res) {
    if (err) return cb(err);
    if (res.status < 200 || res.status >= 300) return cb(new Error('Webhook 返回 HTTP ' + res.status));
    cb(null, { action: 'posted' });
  });
}

/* ==================================================================
 * 9. 组装一行「备注#Cookie#umt#utdid#eleUa」（与 shangou_daily.js 的格式一致）
 * ================================================================== */

function maskUnb(unb) {
  var s = String(unb || '');
  if (s.length <= 4) return s ? s.slice(0, 1) + '***' : '未取到';
  return s.slice(0, 2) + '***' + s.slice(-2);
}

function buildLine(hit) {
  var unb = unbOf(hit);
  var alias = '闪购' + (unb ? maskUnb(unb) : '');
  var cookie = String(hit.cookie || '').replace(/[\r\n]+/g, ' ').replace(/#/g, '%23');
  var umt = String(hit.device['x-umt'] || '').replace(/#/g, '%23');
  var utdid = String(hit.device['x-utdid'] || '').replace(/#/g, '%23');
  var eleUa = String(hit.device['x-ele-ua'] || '').replace(/#/g, '%23');
  return alias + '#' + cookie + '#' + umt + '#' + utdid + '#' + eleUa;
}

/* ==================================================================
 * 10. 主流程
 * ================================================================== */

function main() {
  var finished = false;

  // 只放行、不改写：始终 $done({})，让 QX 用原始响应继续
  function done() {
    if (finished) return;
    finished = true;
    try { $done({}); } catch (e) { /* 已结束 */ }
  }

  var safety = null;
  try { safety = setTimeout(done, SAFETY_TIMEOUT_MS); } catch (e) { safety = null; }

  function finish() {
    try { if (safety) clearTimeout(safety); } catch (e) { /* 忽略 */ }
    done();
  }

  try {
    var req = (typeof $request !== 'undefined') ? $request : null;
    var res = (typeof $response !== 'undefined') ? $response : null;
    if (!req || !res) return finish();

    applyConfig(scriptArgument());

    var hit = collect(req, res);
    if (!hit) return finish();

    var problems = validate(hit);
    var ready = !!problems.ready;

    // 本地留档：排错用，不含 Cookie 原文
    writeStore(JSON.stringify({
      v: VERSION, at: Math.floor(hit.at / 1000), host: hit.host, unb: maskUnb(unbOf(hit)),
      len: hit.cookie.length, refreshed: hit.refreshed, device: Object.keys(hit.device),
      problems: problems, missing: problems.missing, ready: ready, mode: CONFIG.mode || 'local'
    }), K_DEBUG);

    // 还没攒齐：继续累积，但节流提醒（10 分钟一次），让你看得见进度
    if (!ready) {
      var kinds = (problems.missing || []).join('、');
      var acc = loadAccMeta();
      if (CONFIG.alert) {
        warnOnceRate('accum', 10 * 60 * 1000, '累积中（' + hit.cookie.length + ' 字符）',
          '还缺 ' + (kinds || '字段') + '；已收取 ' + (acc.hosts ? Object.keys(acc.hosts).length : 1) + ' 个域名的 Cookie。继续逛 App 各页面即可。');
      }
      return finish();
    }

    var decision = shouldPush(hit);
    if (!decision.push) return finish();      // 静默：值没变

    var line = buildLine(hit);
    var unb = unbOf(hit);

    // 通道可用性：写了 mode 但必填项没填，等同于未配置（避免每次抓取都发一次注定失败的请求）
    var wantQl = CONFIG.mode === 'ql' || CONFIG.mode === 'both';
    var wantHttp = CONFIG.mode === 'http' || CONFIG.mode === 'both';
    var qlReady = wantQl && !!(CONFIG.qlUrl && CONFIG.qlId && CONFIG.qlSecret);
    var httpReady = wantHttp && !!CONFIG.hook;
    if (!CONFIG.mode || (!qlReady && !httpReady)) {
      // 未配置通道：只留档，方便先抓一次看看
      if (CONFIG.alert) {
        notify('闪购取CK', '已抓到（' + maskUnb(unb) + '）',
          '还没配置青龙：请把脚本开头的 qlUrl / qlId / qlSecret 填好。');
      }
      markPushed(decision.id, decision.hash, decision.full);
      return finish();
    }

    var tasks = [];
    if (qlReady) tasks.push('ql');
    if (httpReady) tasks.push('http');

    var pending = tasks.length;
    var results = [];
    if (!pending) return finish();

    function settle() {
      if (--pending > 0) return;
      var okAll = true;
      var detail = [];
      for (var t = 0; t < results.length; t++) {
        if (results[t].err) { okAll = false; detail.push(results[t].name + ' 失败：' + scrub(results[t].err.message)); }
        else detail.push(results[t].name + ' ' + results[t].action);
      }
      if (okAll) {
        // 通知只写「账号 + 字段名」，不写登录态原文
        notify('闪购取CK', '已同步 ' + maskUnb(unb) + '（' + decision.why + '）',
          detail.join('；') + '；字段：SID、cookie2、unb、x-umt');
        markPushed(decision.id, decision.hash, decision.full);
        clearAccum();   // 推送成功后清空碎片，避免下次抓到别的号时串号
      } else {
        warnOnce('pushfail', '同步失败（' + maskUnb(unb) + '）', detail.join('；'));
      }
      finish();
    }

    for (var n = 0; n < tasks.length; n++) {
      (function (kind) {
        if (kind === 'ql') {
          qlUpsert(line, unb, function (err, r) {
            results.push({ name: '青龙', err: err, action: r ? r.action : '' });
            settle();
          });
        } else {
          hookPush(hit, line, function (err, r) {
            results.push({ name: 'Webhook', err: err, action: r ? r.action : '' });
            settle();
          });
        }
      })(tasks[n]);
    }
  } catch (e) {
    finish();
  }
}

/* ==================================================================
 * 11. 出口：测试模式下只导出函数，不执行
 * ================================================================== */

if (typeof __SGQX_TEST__ !== 'undefined') {
  __SGQX_TEST__.exports = {
    VERSION: VERSION,
    CONFIG: CONFIG,
    applyConfig: applyConfig,
    boxValue: boxValue,
    scrub: scrub,
    isCaptureHost: isCaptureHost,
    loadAccum: loadAccum,
    loadAccMeta: loadAccMeta,
    clearAccum: clearAccum,
    BOX_KEY: BOX_KEY,
    parseQuery: parseQuery,
    collect: collect,
    validate: validate,
    isBlocking: isBlocking,
    identityHash: identityHash,
    shouldPush: shouldPush,
    markPushed: markPushed,
    buildLine: buildLine,
    mergeAccountLine: mergeAccountLine,
    parseCookieHeader: parseCookieHeader,
    parseSetCookie: parseSetCookie,
    cookieSerialize: cookieSerialize,
    fnv1a: fnv1a,
    hostOf: hostOf,
    pathOf: pathOf,
    run: main
  };
} else {
  main();
}