#!/usr/bin/env node
/* -------------------------------------------------------------------------
 *  项目名称：淘宝闪购 / 饿了么（抽免单 + 幸运星）
 *  脚本文件：shangou_daily.js
 *  更新说明：
 *    2026-12-01  Mist  仓库首发：闪购抽免单 + 幸运星签到任务，纯 HTTP 无第三方依赖
 *    2026-12-02  Mist  握手接口改为业务接口拿用户级 _m_h5_tk，修复「拿游客令牌调业务接口被叠风控」
 *    2026-12-22  Mist  v1.7 默认开微信小程序环境伪装；新增住宅代理 / x5sec 通行证 / 平板 mtop 桥接；
 *                     补 HTTPS 代理 CONNECT 隧道、UA 与设备令牌可配、节奏与助力开关
 * -------------------------------------------------------------------------
 *  Author : Mist
 *  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
 * -------------------------------------------------------------------------
 *  cron "20 9 * * *" shangou_daily.js
 *  new Env('淘宝闪购（免单+幸运星）');
 * -------------------------------------------------------------------------
 *
 *  【两个活动】
 *    闪购抽免单（ETMD）   签到领机会 1-1-2-3-5（连签 5 天共 12 次）/ 抽免单卡 / 任务集合 2602
 *    幸运星（interact_center） 签到 signinandreceive / 任务集合 3112 / 可选夺宝（SHANGOU_LOTTERY=1）
 *
 *  【通道与签名】
 *    H5 mtop 网关 https://waimai-guide.ele.me/h5/<api>/<ver>/5.0/
 *    sign = md5(token & t & appKey & data)，token = _m_h5_tk 下划线前半段
 *    任务类接口的 Aladdin 投放校验参数必须放 query string（platform / product / ttid / locationInfos）
 *
 *  【为什么 v1.7 默认开小程序伪装】
 *    H5 网关对桌面 / App UA 直接判「405::行为受限」并弹 TMD 滑块（FAIL_SYS_USER_VALIDATE）；
 *    改成微信小程序 UA + Referer servicewechat + x-tap:wx + 小程序 x-ele-ua + aladdin 并入 data 才放行。
 *    机房 IP 另需住宅代理（SHANGOU_PROXY），否则写接口回 risk_check_error。
 *    仍撞 TMD 时：填 SHANGOU_X5SEC（真机手动过一次拿到的 x5sec），或走平板桥接 SHANGOU_BRIDGE。
 *
 *  【本地调试】node shangou_daily.js --dry   只读巡检不发写请求
 */
"use strict";

const https = require("node:https");
const http = require("node:http");
const tls = require("node:tls");
const crypto = require("node:crypto");
const path = require("node:path");
const fs = require("node:fs");

/* ---------------------------- 常量 ---------------------------- */

const GATEWAY = "waimai-guide.ele.me";
/** 握手接口：必须是业务接口，才能拿到"用户级" _m_h5_tk（公共接口只给游客令牌） */
const PRIME_API = "mtop.alsc.user.session.ele.check";
const APP_KEY = "12574478";
const JSV = "2.7.5";
const SUB_VER = "5.0";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36";

/** 免单活动（ETMD） */
const ETMD = {
  bizScene: "ETMD",
  version: "1.10.29",
  collectionId: "2602",
  signQuery: ["mtop.koubei.interactioncenter.sign.component.querysigninfo", "1.0", "alscTE55RJS59KBpKaL4kk"],
  signDo: ["mtop.koubei.interactioncenter.sign.component.recordsignin", "1.1", "alscTE55RJS59KBpKaL4kk"],
  home: ["mtop.alsc.interact.et.md.homepage", "1.0", "alsc6AD8Rni21gsqJ5rceg"],
  draw: ["mtop.ele.growth.fission.client.etmd.et.icondraw", "1.0", "alsc6AD8Rni21gsqJ5rceg"],
};

/** 幸运星活动（interact_center） */
const LUCKY = {
  bizScene: "interact_center",
  pageVersion: "1.4.34",
  fallbackCollectionId: "3112",
  home: "mtop.alsc.interact.et.interact.center.homepage",
  signInReceive: "mtop.alsc.interact.playapp.signin.component.signinandreceive",
  signInOnly: "mtop.alsc.interact.playapp.signin.component.recordsignin",
  // 专用签到查询：homepage 里的 signIn 组件会返回 SIGN_IN_QUERY_FAILED，此接口才是数据源
  signQuery: "mtop.alsc.interact.playapp.signin.component.querysignin",
  lotteryDraw: "mtop.alsc.interact.playapp.reward.lottery.draw",
};

/** 任务系统（两活动共用同一套接口） */
const COMMON = {
  timestamp: "mtop.common.gettimestamp",
};

/** 任务系统（两活动共用同一套接口） */
const TASK = {
  query: "mtop.ele.biz.growth.task.core.querytask",
  receive: "mtop.ele.biz.growth.task.core.receivetask",
  pageview: "mtop.ele.biz.growth.task.event.pageview",
  trigger: "mtop.ele.biz.growth.task.event.trigger",
  prize: "mtop.ele.biz.growth.task.core.receiveprize",
};

/** 风控票据（前端包硬编码常量） */
const ASAC = {
  SIGNIN: "alsc3Lhy681SA5TT4iLHgL3",
  PRIZE: "alscadOjfleDPawx9zVoT0",
  PAGEVIEW: "alscFS8BNTO6jivYS7XOAM",
  TRIGGER: "2A21607NIIT1ND5C4YXJ6C",
  LOTTERY: "alscdZLQXT9DEAlXvQQOLO",
  MD_DRAW: "alsc6AD8Rni21gsqJ5rceg",
};

const CPN_CODES = [
  "PLAY_NOTICE_CPN",
  "INTERACT_RESOURCE_CPN",
  "MORE_MENU_CPN",
  "STAR_MSG_CONTENT_CPN",
  "PLAY_RESOURCE_CPN",
  "INTERACT_CENTER_SKIN_COMPONENT",
  "INTERACT_CENTER_BUBBLE",
  "INTERACT_CENTER_LOTTERY",
];

/** 账号级风控特征：命中即本轮停写 */
// 只认"账号级/奖励级"风控，避免把 HAS_SIGN_IN、参数错误等业务提示误判成风控
const RISK_RE = /FAIL_BIZ_USER_RISK|RISK_USER|USER_RISK|risk_check_error|用户存在风险/;
// 明确属于"已被处理过"的业务提示：不算风控
const ALREADY_RE = /HAS_SIGN_IN|ALREADY|REPEAT|已经签到|已签到|重复助力|SHARER_HAVE_VOTED/;
const isRisk = (s) => RISK_RE.test(String(s || ""));

const VERSION = "v1.7-miniprogram";
/* ---------------------------- 配置（全部来自环境变量） ---------------------------- */

const env = (k, d) => {
  const v = process.env[k];
  return v === undefined || v === "" ? d : v;
};
const flag = (k, d) => String(env(k, d)).toLowerCase();

/** 所有可配置项集中在这里：新增功能只加字段，不改散落各处的 env() 调用 */
const CONFIG = {
  cookies: env("SHANGOU_CK", ""),
  lat: Number(env("SHANGOU_LAT", "39.90923")),
  lng: Number(env("SHANGOU_LNG", "116.397428")),
  cityId: Number(env("SHANGOU_CITY_ID", "126")),

  // 请求 UA：默认与饿了么 App 原生请求一致（避免"Windows Chrome 访问 App 会话"被判异常）
  ua: env("SHANGOU_UA", "eleme/60169590 CFNetwork/3896.200.61 Darwin/27.2.0").trim(),

  // 真机身份令牌（领奖/打点必需）
  umt: env("SHANGOU_UMT", "").trim(),
  utdid: env("SHANGOU_UTDID", "").trim(),
  eleUa: env("SHANGOU_ELE_UA", "").trim(),

  /**
   * 人机验证通行证（可选）
   * 幸运星任务接口（bizScene=interact_center）会要求 TMD 滑块。
   * 在任意真机/浏览器上手动过一次后，会种下 x5sec Cookie，
   * 把它填到这里（整段 "x5sec=xxxx" 或只填值都行），脚本会自动并入 Cookie。
   */
  x5sec: env("SHANGOU_X5SEC", "").trim(),

  // 模块开关
  tasks: flag("SHANGOU_TASKS", "on") !== "off",
  lottery: flag("SHANGOU_LOTTERY", "0") === "1",
  push: flag("SHANGOU_PUSH", "on") !== "off",
  p2p: flag("SHANGOU_P2P", "on") !== "off",   // 默认开启助力
  debug: flag("SHANGOU_DEBUG", "0") === "1",

  // 数值
  drawMax: Math.max(1, Number(env("SHANGOU_DRAW_MAX", "6")) || 6),
  delay: Math.max(0, Number(env("SHANGOU_DELAY", "8")) || 8),

  // 节奏（毫秒）：浏览打点 / 三方触发 / 领奖，各自一对 min~max 随机
  pace: {
    view: [Number(env("SHANGOU_PACE_VIEW_MIN", "5000")), Number(env("SHANGOU_PACE_VIEW_MAX", "10000"))],
    trigger: [Number(env("SHANGOU_PACE_TRIGGER_MIN", "3000")), Number(env("SHANGOU_PACE_TRIGGER_MAX", "5000"))],
    claim: [Number(env("SHANGOU_PACE_CLAIM_MIN", "2200")), Number(env("SHANGOU_PACE_CLAIM_MAX", "3100"))],
  },

  // 助力：作者的邀请位（第一个助力必须给作者）
  author: {
    // 默认即作者位：别人拉库后不改也能把"第一个助力"给到作者
    shareId: env("SHANGOU_AUTHOR_SHARE_ID", "").trim(),   // 脱敏：作者 shareId 只放环境变量，不入库
    actId: env("SHANGOU_AUTHOR_ACT_ID", "2026042115330969901152328314").trim(),
    p2pId: env("SHANGOU_AUTHOR_P2P_ID", "2026051518344392201307589614").trim(),
    code: env("SHANGOU_AUTHOR_CODE", "724W87").trim(),
    // 作者账号 uid（unb）：本次运行里若包含作者账号，优先用它**实时**的 shareId，避免过期
    // 默认留空；作者自己的号在跑时，填 SHANGOU_AUTHOR_UID=你的unb 即可
    uid: env("SHANGOU_AUTHOR_UID", "").trim(),
  },

  /**
   * 出口代理（机房/云服务器必填）
   * 阿里巴巴 IP 信誉库把常见云服务器段标为代理，写接口会直接返回
   * risk_check_error / FAIL_SYS_USER_VALIDATE。填一条住宅代理即可解决。
   * 格式：http://user:pass@host:port  或  http://host:port
   */
  proxy: env("SHANGOU_PROXY", "").trim(),

  /**
   * 平板 Mtop 桥接（可选）
   * 填 http://127.0.0.1:18990 后，所有 mtop 请求改由 frida 发给 iPad 饿了么 App 的
   * 原生 MtopService 执行（appkey 24894833 + 设备签名），不再走 H5 网关，
   * 幸运星(interact_center)的 TMD 滑块(FAIL_SYS_USER_VALIDATE) 不会再出现。
   * 桥接服务见 frida_mtop_bridge.py（本地工具，未随仓库发布）
   */
  bridge: env("SHANGOU_BRIDGE", "").trim(),

  /**
   * 微信小程序环境伪装（默认 开）
   * 饿了么 H5 网关(appkey 12574478)对桌面/App UA 判 "405::行为受限"，且会触发
   * TMD 滑块(FAIL_SYS_USER_VALIDATE)。改成微信小程序 UA + Referer servicewechat
   * + x-tap:wx + 小程序 x-ele-ua + aladdin 参数并入 data 后，接口才真正放行。
   * （参考 checkinhub 的 eleme.py 实测：UA 不对就一定被拦）
   */
  mp: flag("SHANGOU_MP", "1") !== "0",
  mpAppid: env("SHANGOU_MP_APPID", "wxece3a9a4c82f58c9").trim(),
  mpWxVer: env("SHANGOU_MP_WXVER", "8.0.58").trim(),
  mpVersion: env("SHANGOU_MP_VERSION", "12.8.8").trim(),
};

const DRY = process.argv.includes("--dry");
const DRAW_ONLY = process.argv.includes("--draw");   // 只抽免单，不签到/不做任务
const CLAIM_ONLY = process.argv.includes("--claim"); // 只领奖：不打点、不签到（用于手动完成任务后补领）
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 同步写 stdout —— 关键：Node 的 process.stdout 在"管道/重定向到文件"时是块缓冲（64KB），
 * 青龙采集日志时会导致"跑完才一次性刷出"。fs.writeSync(1, ...) 直接写 fd 1，行级实时。
 */
function log(msg) {
  const text = String(msg) + "\n";
  try {
    fs.writeSync(1, text);
  } catch (err) {
    try { process.stdout.write(text); } catch (e) { /* 忽略 */ }
  }
}
/** 按 [min,max] 随机等待 */
function pace(pair) {
  const [a, b] = pair || [2000, 3000];
  const lo = Math.max(200, Math.min(a, b));
  const hi = Math.max(lo, Math.max(a, b));
  return sleep(lo + Math.random() * (hi - lo));
}

/* ---------------------------- 工具 ---------------------------- */

const md5 = (s) => crypto.createHash("md5").update(s, "utf8").digest("hex");

function pad(text, width) {
  const used = [...String(text)].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e80 ? 2 : 1), 0);
  return String(text) + " ".repeat(Math.max(1, width - used));
}

/** uid 脱敏：保留前 3 位 + **** + 后 2 位（任意长度都适用） */
const maskUid = (v) => {
  const s = String(v || "");
  if (!s) return "";
  if (s.length <= 5) return "***";
  return s.slice(0, 3) + "****" + s.slice(-2);
};

function pickNumber(...vals) {
  for (const v of vals) {
    const n = Number(v);
    if (Number.isFinite(n) && n !== 0) return n;
  }
  return 0;
}

/* ---------------------------- 传输 ---------------------------- */

/** HTTP 代理 CONNECT 隧道：返回一条已连通的裸 socket */
function proxyTunnel(proxyUrl, targetHost, targetPort) {
  return new Promise((resolve, reject) => {
    const u = new URL(proxyUrl);
    const isHttpsProxy = u.protocol === "https:";
    const mod = isHttpsProxy ? https : http;
    const port = Number(u.port) || (isHttpsProxy ? 443 : 80);
    const headers = { host: targetHost + ":" + targetPort, "proxy-connection": "keep-alive" };
    if (u.username) {
      const auth = decodeURIComponent(u.username) + ":" + decodeURIComponent(u.password || "");
      headers["proxy-authorization"] = "Basic " + Buffer.from(auth).toString("base64");
    }
    const req = mod.request({ host: u.hostname, port, method: "CONNECT", path: targetHost + ":" + targetPort, headers }, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error("代理 CONNECT 失败 " + res.statusCode));
        res.resume();
        return;
      }
      resolve(res.socket);
    });
    req.on("error", reject);
    req.setTimeout(20000, () => req.destroy(new Error("代理连接超时")));
    req.end();
  });
}

function request(host, pathname, options) {
  const opts = options || {};
  const headers = Object.assign({ "accept": "application/json" }, opts.headers || {});
  if (opts.body !== undefined) headers["content-length"] = Buffer.byteLength(opts.body);
  const doRequest = (createConn) =>
    new Promise((resolve, reject) => {
      const reqOpts = { host, path: pathname, method: opts.method || "GET", headers };
      if (createConn) {
        reqOpts.createConnection = createConn;
        reqOpts.agent = false;
      }
      const req = https.request(reqOpts, (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          try {
            resolve({ json: JSON.parse(text), headers: res.headers, status: res.statusCode });
          } catch (err) {
            reject(new Error("响应非 JSON(" + res.statusCode + ") " + text.slice(0, 120)));
          }
        });
      });
      req.on("error", reject);
      req.setTimeout(20000, () => req.destroy(new Error("请求超时")));
      req.end(opts.body !== undefined ? opts.body : undefined);
    });

  // 配了代理就走隧道；没配直连
  if (!CONFIG.proxy) return doRequest(null);
  return proxyTunnel(CONFIG.proxy, host, 443).then((socket) =>
    doRequest(() => tls.connect({ socket, servername: host }))
  );
}

let requestImpl = request;

/* ---------------------------- mtop 客户端 ---------------------------- */

/** 把 SHANGOU_X5SEC 并入账号 Cookie（已存在则覆盖） */
function withX5sec(cookie) {
  const v = CONFIG.x5sec;
  if (!v) return cookie;
  const val = /^x5sec=/.test(v) ? v.slice(6) : v;
  if (!val) return cookie;
  const rest = cookie
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("x5sec="));
  rest.push("x5sec=" + val);
  return rest.join("; ");
}

class Mtop {
  constructor(cookie, opt) {
    this.cookie = withX5sec(String(cookie || "").trim());
    this.lat = Number((opt && opt.lat) || 0);
    this.lng = Number((opt && opt.lng) || 0);
    this.cityId = (opt && opt.cityId) || 0;
    // 真机身份令牌：领奖（receiveprize）必须带 x-umt，否则百川决策直接判 RISK_USER
    const dev = opt || {};
    this.umt = dev.umt || "";
    this.utdid = dev.utdid || "";
    this.eleUa = dev.eleUa || "";
    this.ua = dev.ua || "";
    this.uid = "";
    const uHit = /(?:^|;\s*)UTUSER=([^;]+)/.exec(this.cookie);
    if (uHit) this.uid = uHit[1];
    this.mp = CONFIG.mp;
    if (this.mp) {
      // 每个账号派生一份稳定的"安卓微信小程序设备"（与 App 的 iPad 指纹区分开）
      const h = crypto.createHash("md5").update(this.cookie + "|mp").digest("hex");
      const models = ["22081212C", "PHB110", "V2134A", "SM-S9080", "PJZ110", "LIO-AN00", "M2011K2C", "PGT-AN10"];
      const vers = ["13", "12", "14", "11"];
      const model = models[parseInt(h.slice(0, 2), 16) % models.length];
      const aver = vers[parseInt(h.slice(2, 4), 16) % vers.length];
      const appid = CONFIG.mpAppid;
      const wxv = CONFIG.mpWxVer;
      this.ua = "Mozilla/5.0 (Linux; Android " + aver + "; " + model + " Build/TKQ1.220829.002; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/107.0.0.0 Mobile Safari/537.36 XWEB/1160 MMWEBSDK/20230805 MicroMessenger/" + wxv + " WeChat/arm64 Weixin NetType/WIFI Language/zh_CN ABI/arm64 MiniProgramEnv/android";
      this.utdid = (h + h).slice(0, 24);
      this.eleUa = "RenderWay/miniProgram MiniAppId/" + appid + " MiniAppVersion/" + CONFIG.mpVersion + " DeviceId/" + (this.uid || "") + " AppName/Wechat Xiaomi/" + model + "/Android " + aver + " Wechat/" + wxv + " channel/wechat_app subChannel/wechat_app.default Longitude/" + this.lng.toFixed(4) + " Latitude/" + this.lat.toFixed(4);
    }
    this.risky = false;        // 兼容旧判断：任一风控
    this.riskSign = false;     // 仅签到被拦
    this.riskClaim = false;    // 仅领奖被拦
    this.riskDraw = false;     // 仅抽奖被拦
    this.limit405 = false;
    this.dead = false;          // 会话失效（SID 过期 / 未登录）
    this.requests = 0;
  }

  /* ---- cookie ---- */
  get(name) {
    const hit = this.cookie.split(";").map((s) => s.trim()).find((s) => s.startsWith(name + "="));
    return hit ? hit.slice(name.length + 1) : "";
  }

  set(name, value) {
    const parts = this.cookie.split(";").map((s) => s.trim()).filter(Boolean);
    const idx = parts.findIndex((s) => s.split("=")[0] === name);
    if (idx >= 0) parts[idx] = name + "=" + value;
    else parts.push(name + "=" + value);
    this.cookie = parts.join("; ");
  }

  get token() {
    const tk = this.get("_m_h5_tk");
    return tk ? tk.split("_")[0] : "";
  }

  /**
   * 申领 _m_h5_tk。
   *
   * 【重要】必须用"业务接口"握手，不能用公共接口：
   *   - mtop.common.gettimestamp 是匿名接口，下发的是**游客级** _m_h5_tk；
   *   - 拿游客令牌去调签到/领奖等需要身份的业务接口，风控分会被叠加；
   *   - 干净出口 IP 下勉强能过，机房/云服务器 IP 会直接判 USER_RISK。
   * 因此优先用 alsc.user.session.ele.check（业务接口，下发用户级令牌），
   * 公共接口仅作最后兜底。
   */
  async prime() {
    if (this.token) return true;

    const bizPath =
      "/h5/" + PRIME_API + "/1.0/5.0/?jsv=" + JSV + "&appKey=" + APP_KEY +
      "&t=" + Date.now() + "&sign=0&api=" + PRIME_API + "&v=1.0" +
      "&type=originaljson&dataType=json&data=%7B%7D";
    const pubPath =
      "/h5/mtop.common.gettimestamp/1.0/5.0/?jsv=" + JSV + "&appKey=" + APP_KEY +
      "&t=" + Date.now() + "&sign=0&api=mtop.common.gettimestamp&v=1.0" +
      "&type=originaljson&dataType=json&data=%7B%7D";

    for (let i = 0; i < 3; i += 1) {
      // 第一优先：业务接口（用户级令牌）
      try {
        const res = await requestImpl(GATEWAY, bizPath, Object.assign({
          headers: this.headers({ "user-agent": this.ua || CONFIG.ua || UA }),
        }, this.mp ? { method: "POST", body: "" } : {}));
        this.absorb(res.headers);
      } catch (err) {
        /* 网络抖动忽略，下一轮再试 */
      }
      if (this.token) return true;

      // 兜底：公共接口（游客令牌，仅当业务接口完全拿不到令牌时用）
      if (i >= 1) {
        try {
          const res = await requestImpl(GATEWAY, pubPath, Object.assign({
            headers: this.headers({ "user-agent": this.ua || CONFIG.ua || UA }),
          }, this.mp ? { method: "POST", body: "" } : {}));
          this.absorb(res.headers);
        } catch (err) {
          /* 忽略 */
        }
        if (this.token) return true;
      }
      await sleep(500);
    }
    return false;
  }

  /** 统一构造请求头（带上真机令牌，缺一不可） */
  headers(extra) {
    const h = { "cookie": this.cookie, "accept": "application/json" };
    if (this.umt && !this.mp) h["x-umt"] = this.umt;
    if (this.utdid) h["x-utdid"] = this.utdid;
    if (this.eleUa) h["x-ele-ua"] = this.eleUa;
    if (this.mp) {
      h["accept"] = "application/json,text/plain,*/*";
      h["accept-language"] = "zh-CN,zh;q=0.9";
      h["content-type"] = "application/x-www-form-urlencoded";
      h["referer"] = "https://servicewechat.com/" + CONFIG.mpAppid + "/831/page-frame.html";
      h["origin"] = "https://servicewechat.com";
      h["x-tap"] = "wx";
      if (this.uid) h["x-uid"] = this.uid;
    }
    return Object.assign(h, extra || {});
  }

  /** 收 Set-Cookie 里的 _m_h5_tk / _m_h5_tk_enc */
  absorb(headers) {
    const lines = (headers && headers["set-cookie"]) || [];
    for (const line of lines) {
      const [pair] = String(line).split(";");
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      if (name === "_m_h5_tk" || name === "_m_h5_tk_enc") this.set(name, pair.slice(eq + 1).trim());
    }
  }

  /* ---- 平板桥接（原生 MtopService） ---- */
  async bridgeCall(api, ver, data, o) {
    const params = typeof data === "string" ? JSON.parse(data) : (data || {});
    const reqBody = {
      api: api,
      ver: ver || "1.0",
      params: params,
      aladdin: o.aladdin || null,
      asac: o.asac || null,
    };
    const base = String(CONFIG.bridge).replace(/\/+$/, "");
    let j;
    try {
      const res = await fetch(base + "/call", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(reqBody),
      });
      j = await res.json();
    } catch (e) {
      return { ok: false, ret: "BRIDGE_DOWN::" + String((e && e.message) || e).slice(0, 80), raw: {}, data: {} };
    }
    if (!j || !j.ok) {
      return { ok: false, ret: "BRIDGE_ERROR::" + String((j && j.err) || "unknown").slice(0, 120), raw: {}, data: {} };
    }
    const body = j.body || {};
    const ret = Array.isArray(body.ret) ? body.ret[0] || "" : String(body.ret || "");
    return { ok: ret.startsWith("SUCCESS"), ret: ret, raw: body, data: (body.data && body.data.data) || body.data || {} };
  }

  /* ---- 请求 ---- */
  async call(api, ver, data, opt) {
    const o = opt || {};
    let payload = typeof data === "string" ? data : JSON.stringify(data);
    if (this.mp && o.aladdin) {
      // 小程序环境：aladdin 投放参数必须同时进 data（biz），否则 CLIENT_PARAM_ALADDIN_DEVICEINFO_ERROR
      const base = typeof data === "string" ? JSON.parse(data) : data;
      payload = JSON.stringify(Object.assign({}, base, {
        platform: "android",
        product: "eleme",
        prodVersion: o.aladdin.prodVersion,
        ttid: o.aladdin.ttid,
        locationInfos: o.aladdin.locationInfos,
      }));
    }
    let last = null;

    // 配了桥接 → 全部走 App 原生通道，不再走 H5 签名/滑块那条线
    if (CONFIG.bridge) {
      last = await this.bridgeCall(api, ver, data, o);
      const bret = last.ret || "";
      if (/SESSION_EXPIRED|NOT_LOGIN|USER_STATUS_ERROR/i.test(bret)) {
        this.dead = true;
        return last;
      }
      const brHit = isRisk(bret) || (!ALREADY_RE.test(bret) && /RISK_USER|FAIL_BIZ_USER_RISK|USER_RISK/.test(JSON.stringify(last.data).slice(0, 400)));
      if (brHit) {
        const isSignApi = /signin|sign\.component|signinfo/i.test(api);
        const isClaimApi = /receiveprize/i.test(api);
        if (isSignApi) this.riskSign = true;
        else if (isClaimApi) { this.riskClaim = true; this.risky = true; }
        else this.risky = true;
        if (CONFIG.debug) log("[risk-bridge] " + api + " -> " + String(bret).slice(0, 70));
      }
      if (CONFIG.debug) log("[bridge] " + api + " -> " + String(bret).slice(0, 60));
      return last;
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const t = String(Date.now());
      const sign = md5(this.token + "&" + t + "&" + APP_KEY + "&" + payload);
      const qs = [
        "jsv=" + JSV,
        "appKey=" + APP_KEY,
        "t=" + t,
        "sign=" + sign,
        "api=" + api,
        "v=" + ver,
        "type=originaljson",
        "dataType=json",
        "data=" + encodeURIComponent(payload),
      ];
      if (o.aladdin) {
        qs.push("platform=android");
        qs.push("product=eleme");
        qs.push("prodVersion=" + o.aladdin.prodVersion);
        qs.push("ttid=" + encodeURIComponent(o.aladdin.ttid));
        qs.push("locationInfos=" + encodeURIComponent(o.aladdin.locationInfos));
      }
      const pathname = "/h5/" + api + "/" + ver + "/" + SUB_VER + "/?" + qs.join("&");

      const headers = this.headers({ "user-agent": o.ua || this.ua || CONFIG.ua || UA });
      if (o.asac) headers.asac = o.asac;
      if (this.mp) headers["x-eleme-requestid"] = crypto.randomBytes(16).toString("hex").toUpperCase() + "|" + t;

      this.requests += 1;
      const res = await requestImpl(GATEWAY, pathname, this.mp ? { headers, method: "POST", body: "" } : { headers });
      this.absorb(res.headers);

      const body = res.json || {};
      const ret = Array.isArray(body.ret) ? body.ret[0] || "" : String(body.ret || "");
      last = { ok: ret.startsWith("SUCCESS"), ret, raw: body, data: (body.data && body.data.data) || body.data || {} };

      if (/SESSION_EXPIRED|NOT_LOGIN|USER_STATUS_ERROR/i.test(ret)) {
        this.dead = true;       // Cookie 已失效，继续请求只会加重风控，立即停
        return last;
      }
      if (/TOKEN_EMPTY|TOKEN_EXOIRED|TOKEN_EXPIRED/i.test(ret)) {
        // 首次请求必然拿不到 token：调业务接口握手拿用户级 _m_h5_tk 后重试
        await this.prime().catch(() => {});
        await sleep(400);
        continue;
      }
      // 风控分级：只标对应能力，不整轮中止
      //   signin.*  → riskSign（签到被拦，但任务/领奖可能还能做）
      //   receiveprize → riskClaim（领奖被拦，打点继续）
      const riskHit = isRisk(ret) ||
        (!ALREADY_RE.test(ret) && /RISK_USER|FAIL_BIZ_USER_RISK|USER_RISK/.test(JSON.stringify(last.data).slice(0, 400)));
      if (riskHit) {
        const isSignApi = /signin|sign\.component|signinfo/i.test(api);
        const isClaimApi = /receiveprize/i.test(api);
        if (isSignApi) this.riskSign = true;
        else if (isClaimApi) { this.riskClaim = true; this.risky = true; }
        else this.risky = true;
        if (CONFIG.debug) log("[risk] " + api + " sign=" + isSignApi + " claim=" + isClaimApi + " -> " + String(ret).slice(0, 70));
      }
      return last;
    }
    return last || { ok: false, ret: "无响应", data: {}, raw: {} };
  }

  /* ---- 公共参数 ---- */
  get aladdin() {
    const loc = JSON.stringify({ lng: this.lng, lat: this.lat });
    return {
      prodVersion: "12.8.8",
      ttid: "android@eleme_android_12.8.8",
      locationInfos: JSON.stringify([loc]),
    };
  }

  get locInfo() {
    return JSON.stringify([JSON.stringify({ lng: this.lng, lat: this.lat })]);
  }
}

/* ---------------------------- 抽奖记账 ---------------------------- */

const DRAW_FILE = path.join(__dirname, "shangou_draws.json");

/** 从 icondraw 回包里抽奖品信息（不同期结构不同，逐层兜底） */
function parseDrawPrize(data) {
  const d = data || {};
  const win = d.popupShareWinV2 || {};
  const cards = d.mainCard || d.cardList || [];
  const first = Array.isArray(cards) ? cards[0] || {} : {};
  const name = win.prizeName || first.couponName || first.cardName || d.prizeName || "";
  const amount = win.prizeValue || first.amount || first.number || "";
  const type = win.drawResult || first.showStatus || d.cardType || "";
  return {
    name: String(name || "").trim(),
    amount: String(amount || "").trim(),
    type: String(type || "").trim(),
    code: String(d.errorCode || "").trim(),
  };
}

/** 抽奖成功即落盘，便于事后核对"抽到了什么" */
function recordDraw(uid, prize) {
  let list = [];
  try {
    list = JSON.parse(fs.readFileSync(DRAW_FILE, "utf8"));
  } catch (err) {
    list = [];
  }
  if (!Array.isArray(list)) list = [];
  list.push({
    at: new Date().toISOString(),
    uid: uid || "",
    name: prize.name,
    amount: prize.amount,
    type: prize.type,
  });
  try {
    fs.writeFileSync(DRAW_FILE, JSON.stringify(list.slice(-200), null, 1));
  } catch (err) {
    /* 只读目录忽略 */
  }
}

/* ---------------------------- 日内状态 ---------------------------- */

const STATE_FILE = path.join(__dirname, "shangou_state.json");

function loadState() {
  try {
    const st = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
    if (st && st.date === today()) return st;
  } catch (err) {
    /* 无状态文件视为全新一天 */
  }
  return { date: today(), prizeRisk: false };
}

function saveState(st) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(Object.assign({ date: today() }, st), null, 1));
  } catch (err) {
    /* 只读目录时忽略 */
  }
}

/* 跨天持久缓存：copyId 是活动期固定值，签到组件查询失败时用它兜底 */
const CACHE_FILE = path.join(__dirname, "shangou_cache.json");
function loadCache() {
  try {
    const o = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
    return o && typeof o === "object" ? o : {};
  } catch (err) {
    return {};
  }
}
function saveCache(o) {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(o, null, 1));
  } catch (err) {
    /* 忽略 */
  }
}

function today() {
  const d = new Date();
  const p2 = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
}

/* ---------------------------- 任务引擎 ---------------------------- */

function stageState(task) {
  const stages = task.missionStageDTOS || [];
  for (let i = 0; i < stages.length; i += 1) {
    const st = stages[i] || {};
    const sa = st.sourceAction || {};
    // FAIL 是可重试的：服务端允许对已 FAIL 的阶段再次领奖（实测 9 个全部补领成功）
    const claimable =
      st.status === "FINISH" &&
      st.rewardStatus !== "SUCCESS" &&
      sa.actionSubtype !== "NO_REWARD" &&
      sa.actionSubSubType !== "REWARD_SEND_AUTO" &&
      sa.actionSubSubType !== "NOTIFY_REACH_STAGE";
    if (claimable) return { index: i, stage: st };
  }
  return null;
}

const actionType = (task) => ((task.actionConfig || {}).actionType || "").toUpperCase();

async function runTaskScene(client, scene, onProgress) {
  const progress = typeof onProgress === "function" ? onProgress : () => {};
  const lines = [];
  const aladdin = client.aladdin;
  const biz = scene.bizScene;

  const body = {
    bizScene: biz,
    accountPlan: "HAVANA_COMMON",
    longitude: client.lng,
    latitude: client.lat,
    locationInfos: client.locInfo,
    missionCollectionId: scene.collectionId,
    launchChannels: "[]",
  };

  if (DRY) return { tasks: 0, done: 0, claimed: 0, reward: 0, note: "dry" };
  // 签到被拦不影响任务；只有领奖被拦才跳过领奖，打点继续
  if (client.risky && client.riskClaim) {
    // 仍允许打点，领奖环节会自动跳过
  }

  const first = await client.call(TASK.query, "1.0", body, { aladdin });
  if (!first.ok) {
    const ret = String(first.ret || "");
    const punish = ((first.data && first.data.url) || "").toString();
    if (/USER_VALIDATE/.test(ret)) {
      // 打印一次性验证链接：在真机/浏览器打开并完成滑动，即可拿到 x5sec
      if (punish && !CONFIG.x5sec) {
        log("│ · 如需自动跑幸运星任务：把下面链接在手机/浏览器打开，完成滑动后");
        log("│   把 Cookie 里的 x5sec 值填进环境变量 SHANGOU_X5SEC");
        log("│   " + punish);
      }
      return {
        tasks: 0, done: 0, claimed: 0, reward: 0,
        needCaptcha: true,
        captchaUrl: punish,
        note: "任务接口要求人机验证（TMD滑块）",
      };
    }
    if (/CLIENT_PARAM_ALADDIN/i.test(ret)) {
      return { tasks: 0, done: 0, claimed: 0, reward: 0, note: "缺少 aladdin 投放参数（platform/ttid/locationInfos）" };
    }
    return { tasks: 0, done: 0, claimed: 0, reward: 0, note: ret.slice(0, 60) };
  }

  const list = first.data.mlist || [];
  if (!list.length) {
    return { tasks: 0, done: 0, claimed: 0, reward: 0,
      note: "ret=" + String(first.ret).slice(0, 40) + " keys=" + Object.keys(first.data || {}).slice(0, 6).join(",") };
  }
  let acted = 0;
  let skipped405 = 0;
  const acts = [];          // 本轮实际打点/触发成功的任务（用于日志与推送）

  for (const task of list) {
    // 打点不因风控中断：只有 405 连续限流才停
    const type = actionType(task);
    const kv = (task.actionConfig || {}).actionValue || {};

    if (CLAIM_ONLY) continue;   // 只领奖模式：跳过所有打点/触发

    if (type === "PAGEVIEW") {
      // 前端真实构造：sync + viewTime=pageStageTime + asac 放 data，缺一个都只是 SUCCESS 不推进状态
      const stageTime = parseInt(kv.pageStageTime, 10);
      const payload = {
        sync: true,
        bizScene: biz,
        accountPlan: "HAVANA_COMMON",
        longitude: client.lng,
        latitude: client.lat,
        locationInfos: client.locInfo,
        collectionId: task.missionCollectionId,
        missionId: task.missionDefId,
        pageFrom: kv.pageSpm || "",
        actionCode: "PAGEVIEW",
        viewTime: String(Number.isFinite(stageTime) && stageTime > 0 ? stageTime : 15),
        asac: ASAC.PAGEVIEW,
      };
      if (task.instanceId) payload.instanceId = task.instanceId;
      const r = await client.call(TASK.pageview, "1.1", payload, { aladdin, asac: ASAC.PAGEVIEW });
      if (r.ok) {
        acted += 1;
        const nm = (task.name || task.showTitle || String(task.missionDefId)).slice(0, 16);
        acts.push({ name: nm, type: "浏览" });
        progress({ type: "act", name: nm });
      }
      else if (/405|行为受限/i.test(r.ret)) {
        // 405 多为单任务维度，跳过它继续跑其余任务（不再因连续 3 次整轮停）
        client.limit405 = true;
        skipped405 += 1;
        if (skipped405 >= 20) {
          lines.push("打点被限流 20 次，本轮停止打点");
          break;
        }
      } else if (isRisk(r.ret)) {
        // 打点被风控：记下继续下一个任务，不整轮中断
        client.risky = true;
        skipped405 += 1;
      }
      // 打点限速：默认 5–10 秒随机（可用 SHANGOU_PACE_VIEW_MIN/MAX 调整）
      await pace(CONFIG.pace.view);
      continue;
    }

    if (type === "THIRD") {
      // 三方任务 trigger 的 bizScene 规则（实测验证）：
      //   1) 换量/浏览类（scenceCode inter_change / commercial_click）→ bizScene = missionDefId
      //   2) commercial_click 需按 finalStageCount 触发多次（如 3 次）
      //   3) 商业付费类（闲鱼小游戏/飞猪/滴滴）回 417 时改用 scenceCode 重试
      const av = (task.actionConfig || {}).actionValue || {};
      const scenceCode = av.scenceCode || "";
      const finalStage = Number(av.finalStageCount) || 1;
      let bizScene = String(task.missionDefId);
      let done = false;
      for (let k = 0; k < finalStage; k += 1) {
        const now = Date.now();
        const payload = {
          bizScene: bizScene,
          latitude: client.lat,
          longitude: client.lng,
          riskScene: "duobao_external",
          eventType: "THIRD",
          eventSubType: "EVENT_FINISH",
          eventId: now,
          eventIdemPotent: now,
          eventTime: now,
          triggerType: "SYNC",
          collectionId: String(task.missionCollectionId),
          missionId: String(task.missionDefId),
          missionXId: task.missionXId || "",
          accountPlan: "HAVANA_COMMON",
          locationInfos: client.locInfo,
        };
        const r = await client.call(TASK.trigger, "1.1", payload, { aladdin, asac: ASAC.TRIGGER });
        if (/417/.test(String(r.ret || "")) && scenceCode && bizScene !== scenceCode) {
          bizScene = scenceCode;      // 商业付费类改走 scenceCode
          k -= 1;
          await sleep(2000);
          continue;
        }
        if (r.ok) done = true;
        else if (/405|行为受限/.test(r.ret)) break;   // 仅跳出该任务的 bizScene 重试，不影响其他任务
        else if (isRisk(r.ret)) { client.risky = true; break; }
        // 触发类放慢：默认 3–5 秒
        await pace(CONFIG.pace.trigger);
      }
      if (done) {
        acted += 1;
        const nm2 = (task.name || task.showTitle || String(task.missionDefId)).slice(0, 16);
        acts.push({ name: nm2, type: "互动" });
        progress({ type: "act", name: nm2, sub: "互动" });
      }
    }
  }

  // 服务端状态是异步落库的，稍等再重查，否则会误判"打完还是 RUNNING"
  await sleep(2500);

  // 重新拉一次，拿最新完成状态
  let rewardTotal = 0;
  let claimed = 0;
  let claimBlocked = 0;     // 被风控挡下的领奖数（继续尝试其他任务）
  const details = [];
  // 有真机令牌时不再受"当日风控"标记限制（该标记只用于无令牌场景防刷）
  const state = client.umt ? { date: today(), prizeRisk: false } : loadState();
  if (state.prizeRisk && !client.umt) {
    return { tasks: list.length, done: acted, claimed: 0, reward: 0, note: "今日领奖已被风控，跳过" };
  }
  {
    const second = await client.call(TASK.query, "1.0", body, { aladdin });
    const fresh = (second.data && second.data.mlist) || [];
    if (CONFIG.debug) {
      const st2 = fresh.map((t) => {
        const s = (t.missionStageDTOS || [{}])[0] || {};
        return (t.name || "").slice(0, 8) + "=" + (s.status || "?") + "/" + (s.rewardStatus || "?");
      });
      log("[claim-q] ok=" + second.ok + " ret=" + String(second.ret).slice(0, 40) + " n=" + fresh.length + " | " + st2.join(", ").slice(0, 500));
    }
    for (const task of fresh) {
      const hit = stageState(task);
      if (!hit) continue;
      const st = hit.stage;
      const payload = {
        missionCollectionId: task.missionCollectionId,
        missionId: task.missionDefId,
        missionXId: task.missionXId,
        extInfo: JSON.stringify({ triggerScene: "MISSION_LIST" }),
        asac: ASAC.PRIZE,
        bizScene: biz,
        accountPlan: "HAVANA_COMMON",
        latitude: client.lat,
        longitude: client.lng,
        locationInfos: client.locInfo,
      };
      if (task.instanceId) payload.instanceId = task.instanceId;
      if (st.stageCount) payload.count = st.stageCount;
      if (st.stageSum) payload.sum = st.stageSum;

      const r = await client.call(TASK.prize, "1.0", payload, { aladdin, asac: ASAC.PRIZE });
      if (r.ok) {
        claimed += 1;
        const stars = (st.rewards || []).reduce((n, it) => n + pickNumber(it.value), 0);
        rewardTotal += stars;
        const nm3 = (task.name || task.showTitle || String(task.missionDefId)).slice(0, 18);
        details.push({ name: nm3, stars });
        progress({ type: "claim", name: nm3, stars });
      } else if (isRisk(JSON.stringify(r.data))) {
        // 领奖被风控：记录后**继续尝试下一个**（不再整轮中断）
        client.riskClaim = true;
        claimBlocked += 1;
        if (CONFIG.debug) log("[risk-claim] " + (task.name || task.missionDefId) + " -> " + JSON.stringify(r.data).slice(0, 160));
        if (!client.umt) saveState({ prizeRisk: true });
      } else if (CONFIG.debug) {
        log("[claim-fail] " + (task.name || task.missionDefId) + " -> " + String(r.ret).slice(0, 70) + " | " + JSON.stringify(r.data).slice(0, 140));
      }
      // 领奖间隔：默认 2.2–3.1 秒（短窗口连领会被判 RISK_USER）
      await pace(CONFIG.pace.claim);
    }
  }

  const noteClaim = claimBlocked ? "领奖被拦 " + claimBlocked + " 项（已尽力尝试）" : "";
  return { tasks: list.length, done: acted, claimed, reward: rewardTotal, details, acts,
    blocked: claimBlocked, note: noteClaim };
}

/* ---------------------------- 单账号流程 ---------------------------- */

class Account {
  constructor(raw) {
    // 账号格式：备注#Cookie#umt#utdid#eleUa（后三段可省略，省略时用全局 SHANGOU_UMT 等）
    const parts = String(raw).split("#");
    let alias = "";
    let cookie = String(raw).trim();
    let umt = "";
    let utdid = "";
    let eleUa = "";
    let ua = "";
    if (parts.length >= 2) {
      alias = parts[0].trim();
      cookie = parts[1].trim();
      umt = (parts[2] || "").trim();
      utdid = (parts[3] || "").trim();
      eleUa = (parts[4] || "").trim();
      ua = (parts[5] || "").trim();     // 每账号独立 UA（不同机型抓包时用）
    }
    this.client = new Mtop(cookie, {
      lat: CONFIG.lat,
      lng: CONFIG.lng,
      cityId: CONFIG.cityId,
      umt: umt || CONFIG.umt,          // 优先账号独立令牌
      utdid: utdid || CONFIG.utdid,
      eleUa: eleUa || CONFIG.eleUa,
      ua: ua || CONFIG.ua,             // 优先账号自带 UA
    });
    const unb = /unb=(\d+)/.exec(cookie);
    this.uid = unb ? unb[1] : "";
    this.alias = alias || maskUid(this.uid) || "账号";
  }

  async run() {
    const c = this.client;
    const out = [];
    // 实时输出：每产生一行立刻写日志（不再等整轮跑完）
    log("");
    log("┌─ 淘宝闪购 · " + this.alias + " " + "─".repeat(30));
    const push = (line) => {
      out.push(line);
      log("│ " + (ICON[line.kind] || "·") + " " + pad(line.name, 12) + line.text);
      return line;
    };
    await c.prime();

    /* ---------------- 免单 ---------------- */
    const mdSign = await c.call(ETMD.signQuery[0], ETMD.signQuery[1], {
      bizScene: ETMD.bizScene,
      latitude: c.lat,
      longitude: c.lng,
    }, { asac: ETMD.signQuery[2] });

    if (c.dead) {
      return {
        lines: [{ name: "会话", text: "Cookie 已失效（" + String(mdSign.ret).slice(0, 30) + "），请更新 SHANGOU_CK", kind: "warn" }],
        requests: c.requests,
        risky: false,
      };
    }

    const signData = (mdSign.data && mdSign.data.data) || mdSign.data || {};
    let signText = "";
    if (!mdSign.ok) {
      signText = "查询失败 " + mdSign.ret.slice(0, 40);
    } else if (signData.signIn) {
      const cycle = pickNumber((signData.extInfo || {}).signInCycleDays, 5);
      const dayIdx = pickNumber(signData.index, 1);
      const total = pickNumber((signData.extInfo || {}).signInTotalreward, 0);
      signText = "今日已签到（连签第 " + dayIdx + "/" + cycle + " 天" + (total ? "，本轮累计 " + total + " 次机会" : "") + "）";
    } else if (DRY) {
      signText = "待签到（dry 未提交）";
    } else {
      const rs = await c.call(ETMD.signDo[0], ETMD.signDo[1], {
        bizScene: ETMD.bizScene,
        latitude: c.lat,
        longitude: c.lng,
      }, { asac: ETMD.signDo[2] });
      const rsData = (rs.data && rs.data.data) || rs.data || {};
      if (rs.ok) {
        const cycle = pickNumber((signData.extInfo || {}).signInCycleDays, 5);
        const dayIdx = pickNumber(signData.index, (signData.signInPrizeList || []).filter((x) => x && x.today).length || 1, 1);
        const gain = pickNumber((signData.extInfo || {}).remainToBounty, 1);
        const total = pickNumber((signData.extInfo || {}).signInTotalreward, 0);
        signText = "签到成功：连签第 " + dayIdx + "/" + cycle + " 天，今日 +" + gain + " 次机会" + (total ? "（本轮累计 " + total + " 次）" : "");
      } else if (ALREADY_RE.test(JSON.stringify(rsData) + rs.ret)) {
        signText = "今日已签到";
      } else if (isRisk(JSON.stringify(rsData) + " " + rs.ret)) {
        signText = "签到被拦（" + String(rsData.errorMsg || rs.ret).slice(0, 24) + "），下轮重试";
      } else {
        signText = "签到失败 " + ((rsData.errorMsg || rs.ret) + "").slice(0, 30);
      }
    }
    push({ name: "免单签到", text: signText, kind: signText.includes("成功") || signText.includes("已签") ? "ok" : "warn" });

    const home = await c.call(ETMD.home[0], ETMD.home[1], {
      bizScene: ETMD.bizScene,
      version: ETMD.version,
      latitude: c.lat,
      longitude: c.lng,
    }, { asac: ETMD.home[2] });
    const homeData = (home.data && home.data.data) || home.data || {};
    const mainPage = (homeData.mainPage && homeData.mainPage.data) || {};
    const tips = mainPage.mainCardTips || "";
    const collectionId = mainPage.missionCollectionId || ETMD.collectionId;

    // 机会数：主页文案有 "可抽N次" / "当前还有N次" / "还有N次" 三种形态
    const homeText = JSON.stringify(mainPage || {});
    const chanceHit = /可抽(\d+)次/.exec(homeText)
      || /当前还有(\d+)次/.exec(homeText)
      || /还有(\d+)次/.exec(homeText)
      || /(\d+)次抽奖机会/.exec(homeText);
    const chances = chanceHit ? Number(chanceHit[1]) : 0;

    let draws = 0;
    let drawNote = tips || "无提示";
    const won = [];
    const drawLog = [];       // 逐次抽奖结果
    if (!DRY && chances > 0) {
      const maxDraw = CONFIG.drawMax;
      for (let i = 0; i < maxDraw; i += 1) {
        const r = await c.call(ETMD.draw[0], ETMD.draw[1], {
          bizScene: ETMD.bizScene,
          version: ETMD.version,
          latitude: c.lat,
          longitude: c.lng,
          cityId: c.cityId,
          districtId: 0,
          provinceId: 0,
          token: "",
        }, { asac: ETMD.draw[2] });
        const d = (r.data && r.data.data) || r.data || {};
        if (r.ok && !d.errorCode) {
          draws += 1;
          const prize = parseDrawPrize(d);
          const label = prize.name
            ? prize.name + (prize.amount ? " ×" + prize.amount : "")
            : "已抽（服务端未回奖品名）";
          won.push(label);
          recordDraw(this.uid, prize);
          drawLog.push("第 " + draws + " 次：" + label);
          await sleep(900 + Math.random() * 600);
          continue;
        }
        const code = String(d.errorCode || "");
        drawNote = code === "25" ? "抽奖机会已用尽"
          : code === "23" ? "今日免单券已抽完"
          : /抽完|NO_COUPON_LEFT/.test(JSON.stringify(d)) ? "今日免单券已抽完"
          : d.errorMsg || code || r.ret;
        if (isRisk(JSON.stringify(d))) c.riskDraw = true;
        break;
      }
    }
    // 机会为 0 时也探一次，拿到服务端真实原因（25 机会不足 / 23 券池抽完）
    if (!DRY && chances === 0) {
      const probe = await c.call(ETMD.draw[0], ETMD.draw[1], {
        bizScene: ETMD.bizScene,
        version: ETMD.version,
        latitude: c.lat,
        longitude: c.lng,
        cityId: c.cityId,
        districtId: 0,
        provinceId: 0,
        token: "",
      }, { asac: ETMD.draw[2] });
      const pd = (probe.data && probe.data.data) || probe.data || {};
      const code = String(pd.errorCode || "");
      drawNote = code === "25" ? "服务端：机会不足(25)"
        : code === "23" ? "服务端：今日券池已抽完(23)"
        : pd.errorMsg || code || drawNote;
    }

    push({
      name: "免单抽奖",
      text: draws > 0
        ? "共抽 " + draws + " 次｜" + String(drawNote).slice(0, 18)
        : (chances > 0 ? "机会 " + chances + " 次未成：" + String(drawNote).slice(0, 20)
                       : "今日 0 次机会（" + String(drawNote).slice(0, 18) + "）"),
      kind: draws > 0 ? "ok" : "info",
    });
    // 逐次列出：每一抽抽到了什么
    for (const line of drawLog) push({ name: "　└ 抽奖", text: line, kind: "ok" });

    /* ---------------- 幸运星 ---------------- */
    const luckyHome = await c.call(LUCKY.home, "1.0", {
      bizScene: LUCKY.bizScene,
      version: LUCKY.pageVersion,
      latitude: c.lat,
      longitude: c.lng,
      cpnCodes: JSON.stringify(CPN_CODES),
    });
    const lh = (luckyHome.data && luckyHome.data.data) || luckyHome.data || {};
    const star = Number((((lh.property || {}).data || {}).STAR || {}).amount || 0);

    // 签到：两种模式都要覆盖
    //   SIGNIN_AND_RECEIVE  → signinandreceive（签到并领奖）
    //   RECEIVE_AND_SIGNIN  → recordsignin（本身即发放奖励，再调 signinandreceive 会报"不支持独立领奖"）
    // 先用专用接口 querysignin 取签到数据；homepage 的 signIn 组件常返回 SIGN_IN_QUERY_FAILED
    const sq = await c.call(LUCKY.signQuery, "1.0", {
      bizScene: LUCKY.bizScene, latitude: c.lat, longitude: c.lng,
    }, { asac: ASAC.PAGEVIEW });
    const sqData = (sq.data && sq.data.data) || (sq.data || {}).data || {};
    const signModule = Object.keys(sqData).length
      ? { success: true, data: sqData }
      : (lh.signIn || {});
    const sd = signModule.data || {};
    const signPayload = (sd.signInQueryPrizeDTOS || []).find((x) => x && x.today) || {};
    const strategy = sd.signInRewardStrategy || "";
    const liveCopyId = (sd.extInfo || {}).copyId || ((signPayload.extInfo || {}).copyId) || "";
    const cache = loadCache();
    if (liveCopyId && cache.copyId !== liveCopyId) {
      cache.copyId = liveCopyId;      // 组件正常时刷新缓存，供下次查询失败兜底
      saveCache(cache);
    }
    const copyId = liveCopyId || cache.copyId || "";
    const award = ((signPayload.extInfo || {}).stageAward || [])[0] || {};
    let luckySign = "今日无签到模块";

    if (signModule.success === false) {
      // 查询组件偶发失败（服务端抖动/已签过），不能直接跳过：直连签到接口兜底
      const errCode = signModule.errorCode || "";
      if (!DRY && !c.riskSign && copyId && /SIGN_IN_QUERY_FAILED|SYSTEM|UNKNOWN/i.test(errCode)) {
        const fbPayload = { bizScene: LUCKY.bizScene, latitude: c.lat, longitude: c.lng };
        if (copyId) fbPayload.copyId = copyId;   // 用缓存 copyId 兜底
        const fb = await c.call(LUCKY.signInOnly, "1.0", fbPayload, { asac: ASAC.SIGNIN });
        const fd = (fb.data && fb.data.data) || fb.data || {};
        const msg = [fd.errorMsg, fd.errorCode, fb.ret].filter(Boolean).join(" | ");
        if (fb.ok) {
          const rewards = fd.rewards || [];
          const sum = rewards.reduce((n, it) => n + pickNumber(it.equityValue, it.prizeValue, it.value), 0);
          luckySign = "签到成功（兜底直连）：今日 +" + sum + " 星";
        } else if (/ALREADY|已签到|HAS_SIGN/i.test(msg)) {
          luckySign = "今日已签到";
        } else {
          luckySign = "签到未成 " + msg.slice(0, 26);
        }
      } else if (/SIGN_IN_QUERY_FAILED/.test(errCode)) {
        // 服务端该账号签到组件返回失败（多为今日已签或活动侧抖动），无 copyId 时无法强签
        luckySign = copyId ? "签到组件查询失败，跳过" : "签到组件查询失败（无 copyId，活动侧返回）";
      } else {
        luckySign = "签到模块异常 " + errCode.slice(0, 24);
      }
    } else if (signPayload.signIn) {
      const dayIdx = pickNumber(signPayload.dayNo, 1);
      const cycle = pickNumber((sd.extInfo || {}).signInCycleDays, 0);
      const gotValue = (((signPayload.extInfo || {}).stageAward || [])[0] || {}).value || "";
      luckySign = "今日已签到（连签第 " + dayIdx + " 天" + (cycle > 1 ? "，周期 " + cycle + " 天" : "") +
        (gotValue ? "，今日奖励 " + gotValue + " 星" : "") + "）";
    } else if (DRY) {
      luckySign = "待签到（dry 未提交）";
    } else if (!c.riskSign && copyId) {
      const payload = { bizScene: LUCKY.bizScene, latitude: c.lat, longitude: c.lng, copyId };
      for (const k of ["actCode", "sceneCode", "prizeMark", "signInDay"]) {
        if (award[k] !== undefined && award[k] !== "") payload[k] = award[k];
      }
      const order = strategy === "SIGNIN_AND_RECEIVE"
        ? [LUCKY.signInReceive, LUCKY.signInOnly]
        : [LUCKY.signInOnly, LUCKY.signInReceive];
      let lastMsg = "";
      for (const api of order) {
        const r = await c.call(api, "1.0", payload, { asac: ASAC.SIGNIN });
        const d = (r.data && r.data.data) || r.data || {};
        if (r.ok) {
          const rewards = d.rewards || [];
          const sum = rewards.reduce((n, it) => n + pickNumber(it.equityValue, it.prizeValue, it.value), 0);
          const dayIdx = pickNumber(signPayload.dayNo, d.signInIndex, 1);
          const cycle = pickNumber((sd.extInfo || {}).signInCycleDays, 0);
          luckySign = "签到成功：连签第 " + dayIdx + " 天" + (cycle > 1 ? "（周期 " + cycle + " 天）" : "") + "，今日 +" + sum + " 星";
          break;
        }
        // 服务端常把业务码放在 data.errorCode，ret 只有 UNKNOWN_FAIL_CODE，这里合并判断
        lastMsg = [d.errorMsg, d.errorCode, r.ret].filter(Boolean).join(" | ");
        if (/ALREADY|已签到|REPEAT|HAS_SIGN/i.test(lastMsg)) {
          luckySign = "今日已签到";
          break;
        }
        if (isRisk(lastMsg)) {
          luckySign = "签到被拦（" + lastMsg.slice(0, 20) + "），下轮重试";
          break;
        }
        if (/REWARD_MODE|不支持独立领奖|ILLEGAL_ARGUMENT/i.test(lastMsg)) continue; // 换下一个接口
        luckySign = "签到未成 " + lastMsg.slice(0, 26);
        break;
      }
      if (!luckySign || luckySign === "今日无签到模块") luckySign = "签到未成 " + lastMsg.slice(0, 26);
    }
    push({ name: "幸运星签到", text: luckySign, kind: luckySign.includes("成功") || luckySign.includes("已签") ? "ok" : "warn" });

    if (DRAW_ONLY) {
      return { lines: out, requests: c.requests, risky: c.risky };
    }

    /* 任务 */
    let taskText = "已关闭";
    if (CONFIG.tasks) {
      const cid = (((lh.resource || {}).data || {}).INTERACT_RESOURCE_CPN || [])[0];
      const collection = (cid && cid.missionCollectionId) || LUCKY.fallbackCollectionId;
      const onProg = (e) => {
        if (e.type === "act") log("│ · 打点 " + e.name + (e.sub ? "（" + e.sub + "）" : ""));
        else if (e.type === "claim") log("│ · 领奖 " + e.name + (e.stars ? " +" + e.stars + " 星" : ""));
      };
      log("│ · 开始幸运星任务…");
      const r1 = await runTaskScene(c, { bizScene: LUCKY.bizScene, collectionId: collection }, onProg);
      if (r1.needCaptcha && !DRY) {
        push({
          name: "幸运星任务",
          text: CONFIG.x5sec
            ? "滑块验证未通过（x5sec 已配置但可能过期，请重新获取）"
            : "接口要求滑块验证；在内置浏览器手动过一次后把 x5sec 填进 SHANGOU_X5SEC 即可恢复",
          kind: "warn",
        });
      } else if (!r1.tasks && r1.note && !DRY) {
        push({ name: "任务诊断", text: String(r1.note).slice(0, 60), kind: "info" });
      }
      await sleep(900);
      log("│ · 开始免单任务…");
      const r2 = await runTaskScene(c, { bizScene: ETMD.bizScene, collectionId: collectionId }, onProg);
      taskText = "幸运星 " + r1.done + " 项/领 " + r1.claimed + "，免单 " + r2.done + " 项/领 " + r2.claimed +
        (r1.reward ? "，+" + r1.reward + " 星" : "");

      // 幸运星：完成清单 + 每个任务多少星
      const luckyGain = (r1.details || []).filter((x) => x && x.stars > 0).sort((a, b) => b.stars - a.stars);
      push({
        name: "幸运星任务",
        text: "完成 " + (r1.acts || []).length + " 项｜领奖 " + luckyGain.length + " 项" +
          (r1.reward ? "｜共 +" + r1.reward + " 星" : "") +
          (r1.blocked ? "｜领奖被拦 " + r1.blocked + " 项" : "") + (c.limit405 ? "｜打点限流" : ""),
        kind: "info",
      });
      for (const item of luckyGain.slice(0, 20)) {
        push({ name: "　└ " + item.name, text: "+" + item.stars + " 星", kind: "ok" });
      }
      const luckyActOnly = (r1.acts || []).filter((a) => !luckyGain.some((g) => g.name === a.name));
      if (luckyActOnly.length) {
        push({
          name: "　└ 已完成未计星",
          text: luckyActOnly.slice(0, 8).map((a) => a.name).join("、") +
            (luckyActOnly.length > 8 ? " 等 " + luckyActOnly.length + " 项" : ""),
          kind: "info",
        });
      }

      // 免单：完成清单 + 每项奖励（免单卡）
      const mdGain = (r2.details || []).filter((x) => x && x.stars > 0);
      push({
        name: "免单任务",
        text: "完成 " + (r2.acts || []).length + " 项｜领奖 " + mdGain.length + " 项" +
          (mdGain.length ? "｜获免单卡 " + mdGain.reduce((n, x) => n + x.stars, 0) + " 张" : ""),
        kind: "info",
      });
      for (const item of mdGain.slice(0, 20)) {
        push({ name: "　└ " + item.name, text: "免单卡 ×" + item.stars, kind: "ok" });
      }
      const mdActOnly = (r2.acts || []).filter((a) => !mdGain.some((g) => g.name === a.name));
      if (mdActOnly.length) {
        push({
          name: "　└ 已完成未发奖",
          text: mdActOnly.slice(0, 8).map((a) => a.name).join("、") +
            (mdActOnly.length > 8 ? " 等 " + mdActOnly.length + " 项" : ""),
          kind: "info",
        });
      }
      const blk = (r1.blocked || 0) + (r2.blocked || 0);
      if (blk) taskText += "（领奖被拦 " + blk + " 项，已全部尝试）";
      else if (c.limit405) taskText += "（打点限流，下轮继续）";
    }
    if (!CONFIG.tasks) push({ name: "任务领奖", text: taskText, kind: "info" });

    /* 夺宝（可选） */
    if (CONFIG.lottery && !DRY) {
      const lot = (((lh.resource || {}).data || {}).INTERACT_CENTER_LOTTERY || [])[0] || {};
      if (lot.actId) {
        const r = await c.call(LUCKY.lotteryDraw, "1.0", {
          bizScene: LUCKY.bizScene,
          actId: lot.actId,
          latitude: c.lat,
          longitude: c.lng,
        }, { asac: ASAC.LOTTERY });
        const d = (r.data && r.data.data) || r.data || {};
        push({ name: "夺宝抽奖", text: r.ok ? "已抽" : ((d.errorMsg || r.ret) + "").slice(0, 26), kind: r.ok ? "ok" : "info" });
      }
    }

    const starAfter = await c.call(LUCKY.home, "1.0", {
      bizScene: LUCKY.bizScene,
      version: LUCKY.pageVersion,
      latitude: c.lat,
      longitude: c.lng,
      cpnCodes: JSON.stringify(CPN_CODES),
    });
    const lh2 = (starAfter.data && starAfter.data.data) || starAfter.data || {};
    const starEnd = Number((((lh2.property || {}).data || {}).STAR || {}).amount || star) || star;
    push({ name: "幸运星", text: "余额 " + starEnd + (starEnd >= star ? "（+" + (starEnd - star) + "）" : ""), kind: "info" });

    return { lines: out, requests: c.requests, risky: c.risky, streamed: true };
  }
}

/* ---------------------------- 助力（P2P） ---------------------------- */

async function p2pTaskInfo(client) {
  const aladdin = client.aladdin;
  const body = {
    bizScene: "interact_center",
    accountPlan: "HAVANA_COMMON",
    longitude: client.lng,
    latitude: client.lat,
    locationInfos: client.locInfo,
    missionCollectionId: "3112",
    launchChannels: "[]",
  };
  const r = await client.call(TASK.query, "1.0", body, { aladdin });
  const list = (r.data && r.data.mlist) || [];
  for (const t of list) {
    if (actionType(t) === "P2P") {
      const av = (t.actionConfig || {}).actionValue || {};
      return {
        name: t.name || "邀请好友助力",
        shareId: ((t.actionConfig || {}).ext || {}).shareId || "",
        actId: av.actId || "",
        p2pId: av.p2pId || "",
        stage: (t.missionStageDTOS || [{}])[0] || {},
      };
    }
  }
  return null;
}

/** 生成自己的邀请码（share.url → tradeUniqueCode） */
async function p2pShareCode(client, info) {
  if (!info || !info.shareId) return "";
  const r = await client.call("mtop.ele.growth.fission.share.url", "1.0", {
    shareId: info.shareId,
    actId: info.actId,
    p2pId: info.p2pId,
    scene: "interact_center",
    bizScene: "interact_center",
    accountPlan: "HAVANA_COMMON",
  });
  return ((r.data && r.data.tradeUniqueCode) || "");
}

/** 用 helper 的 Cookie 给 target 助力 */
async function p2pHelp(helper, target) {
  const r = await helper.call("mtop.alsc.play.component.snsshare.trigger.risk", "1.0", {
    shareId: target.shareId,
    actId: target.actId,
    p2pId: target.p2pId,
    bizScene: "interact_center",
  });
  return { ok: r.ok, ret: String(r.ret || "").slice(0, 50), data: r.data };
}

async function runP2P(accounts) {
  const lines = [];
  if (!accounts.length) return lines;

  // 1) 每个账号先打出自己的助力码 + 拿到自己的 shareId
  const infos = [];
  for (const acc of accounts) {
    const info = await p2pTaskInfo(acc.client);
    if (!info) {
      lines.push({ name: "助力", text: acc.alias + "：今日无助力任务", kind: "info" });
      continue;
    }
    const code = await p2pShareCode(acc.client, info);
    infos.push({
      acc, alias: acc.alias, uid: acc.uid, code,
      shareId: info.shareId, actId: info.actId, p2pId: info.p2pId, stage: info.stage,
    });
    lines.push({ name: "我的助力码", text: acc.alias + "：" + (code || "获取失败") + "（阶段 " + (info.stage.stageCount || 0) + "）", kind: "info" });
    await sleep(800);
  }

  if (!infos.length) return lines;

  if (CONFIG.author.code) {
    lines.push({ name: "作者助力码", text: CONFIG.author.code + "（链头，第一个被助力）", kind: "info" });
  }

  // 2) 作者目标：作者账号在本次运行里用实时 shareId（不会过期），否则用内置 author.shareId
  let authorTarget = null;
  const authorAcc = infos.find((i) => i.uid && i.uid === CONFIG.author.uid);
  if (authorAcc) {
    // 作者账号就在本次运行里 → 用实时 shareId，并带 uid 以便跳过"自己助自己"
    authorTarget = { alias: "作者", uid: authorAcc.uid, shareId: authorAcc.shareId, actId: authorAcc.actId, p2pId: authorAcc.p2pId, author: true };
  } else if (CONFIG.author.shareId && CONFIG.author.actId && CONFIG.author.p2pId) {
    authorTarget = { alias: "作者", uid: null, shareId: CONFIG.author.shareId, actId: CONFIG.author.actId, p2pId: CONFIG.author.p2pId, author: true };
  }

  // 3) 全互联互助：每个账号用自己的 CK 助力「作者 + 其他所有账号（除自己）」
  //    CK1 助 作者、CK2、CK3；CK2 助 作者、CK1、CK3；…… 每个人都能被所有其他人助力一次
  for (let i = 0; i < infos.length; i++) {
    const helper = infos[i].acc;

    // 3a) 先助作者（作者不是自己时才助）
    if (authorTarget && authorTarget.shareId && authorTarget.uid !== infos[i].uid) {
      const r = await p2pHelp(helper.client, authorTarget);
      lines.push({
        name: "助力",
        text: helper.alias + " → 作者：" + (r.ok ? "成功 +1" : r.ret),
        kind: r.ok ? "ok" : (/SNS_RELATION_SELF|SHARE_HAVE_EXPIRED|RISK/i.test(r.ret) ? "warn" : "info"),
      });
      await sleep(1500);
    }

    // 3b) 再助其他账号（除自己；若某账号就是作者，已在上面助过则跳过）
    for (let j = 0; j < infos.length; j++) {
      if (j === i) continue;
      const other = infos[j];
      if (authorTarget && authorTarget.uid === other.uid) continue; // 作者账号已在 3a 助过
      const r = await p2pHelp(helper.client, other);
      lines.push({
        name: "助力",
        text: helper.alias + " → " + other.alias + "：" + (r.ok ? "成功 +1" : r.ret),
        kind: r.ok ? "ok" : (/SNS_RELATION_SELF|SHARE_HAVE_EXPIRED|RISK/i.test(r.ret) ? "warn" : "info"),
      });
      await sleep(1500);
    }
  }
  return lines;
}

/* ---------------------------- 账号解析 ---------------------------- */

function loadAccounts() {
  const buckets = [CONFIG.cookies];
  if (!buckets[0]) {
    const file = path.join(__dirname, "shangou_ck.txt");
    if (fs.existsSync(file)) buckets[0] = fs.readFileSync(file, "utf8");
  }
  const seen = new Set();
  const list = [];
  for (const token of buckets.join("\n").split(/[\n&]+/)) {
    const line = token.trim();
    if (!line || line.length < 40) continue;
    const key = line.slice(-60);
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(new Account(line));
  }
  return list;
}

/* ---------------------------- 输出 ---------------------------- */

const ICON = { ok: "✅", info: "ℹ️", warn: "⚠️" };

/** 把详细结果压缩成 4 行推送摘要（日志仍是全量明细） */
function compactSummary(alias, lines) {
  const pick = (name) => (lines.find((l) => l.name === name) || {}).text || "";
  const out = [];

  // 签到
  const md = pick("免单签到");
  const lk = pick("幸运星签到");
  const okMd = /成功|已签到/.test(md);
  const okLk = /成功|已签到/.test(lk);
  if (md || lk) {
    out.push("签到 " + (okMd ? "免单✅" : "免单✖") + " / " + (okLk ? "幸运星✅" : "幸运星✖"));
  }

  // 抽免单
  const draw = pick("免单抽奖");
  if (draw) {
    const n = /共抽 (\d+) 次/.exec(draw);
    if (n) {
      const prizes = lines.filter((l) => l.name === "　└ 抽奖").map((l) => (l.text.split("：")[1] || "").trim());
      const uniq = Array.from(new Set(prizes));
      out.push("抽免单 " + n[1] + " 次" + (uniq.length ? " → " + uniq.slice(0, 2).join("、") : ""));
    } else {
      const why = /机会不足|券池|机会已用尽/.test(draw) ? "无机会" : "未抽";
      out.push("抽免单 " + why);
    }
  }

  // 任务
  const lt = pick("幸运星任务");
  const mt = pick("免单任务");
  if (lt || mt) {
    const m1 = /领奖 (\d+) 项/.exec(lt || "");
    const m2 = /共 \+(\d+) 星/.exec(lt || "");
    const m3 = /获免单卡 (\d+) 张/.exec(mt || "");
    const seg = [];
    if (m1 && m1[1] !== "0") seg.push("领 " + m1[1] + " 项" + (m2 ? " +" + m2[1] + " 星" : ""));
    if (m3 && m3[1] !== "0") seg.push("免单卡 ×" + m3[1]);
    out.push("任务 " + (seg.length ? seg.join("，") : "无新增"));
  }

  // 余额
  const star = pick("幸运星");
  if (star) out.push(star.replace(/^余额 /, "余额 "));

  // 异常/会话
  const dead = lines.find((l) => l.name === "会话" || l.name === "异常");
  if (dead) out.push("⚠ " + dead.text.slice(0, 40));

  return "【" + alias + "】\n" + out.map((s) => "· " + s).join("\n");
}

function render(alias, lines, streamed) {
  if (!streamed) {
    log("");
    log("┌─ 淘宝闪购 · " + alias + " " + "─".repeat(30));
    for (const line of lines) {
      log("│ " + (ICON[line.kind] || "·") + " " + pad(line.name, 12) + line.text);
    }
  }
  log("└" + "─".repeat(42));
}

/* ---------------------------- 入口 ---------------------------- */

async function main() {
  if (process.argv.includes("--print-config")) {
    const masked = (v) => (v ? String(v).slice(0, 6) + "…(" + String(v).length + ")" : "");
    log(JSON.stringify({
      SHANGOU_CK: masked(CONFIG.cookies), SHANGOU_UMT: masked(CONFIG.umt),
      SHANGOU_UTDID: CONFIG.utdid, SHANGOU_ELE_UA: masked(CONFIG.eleUa), SHANGOU_UA: CONFIG.ua,
      SHANGOU_PROXY: masked(CONFIG.proxy),
      SHANGOU_X5SEC: CONFIG.x5sec ? "已配置(" + CONFIG.x5sec.length + ")" : "未配置",
      SHANGOU_LAT: CONFIG.lat, SHANGOU_LNG: CONFIG.lng, SHANGOU_CITY_ID: CONFIG.cityId,
      SHANGOU_TASKS: CONFIG.tasks, SHANGOU_LOTTERY: CONFIG.lottery, SHANGOU_P2P: CONFIG.p2p,
      SHANGOU_DRAW_MAX: CONFIG.drawMax, SHANGOU_PUSH: CONFIG.push, SHANGOU_DELAY: CONFIG.delay,
      PACE_VIEW: CONFIG.pace.view.join("~"), PACE_TRIGGER: CONFIG.pace.trigger.join("~"), PACE_CLAIM: CONFIG.pace.claim.join("~"),
      SHANGOU_AUTHOR_CODE: CONFIG.author.code, SHANGOU_AUTHOR_SHARE_ID: masked(CONFIG.author.shareId),
      SHANGOU_AUTHOR_ACT_ID: CONFIG.author.actId, SHANGOU_AUTHOR_P2P_ID: CONFIG.author.p2pId,
    }, null, 1));
    return;
  }

  const accounts = loadAccounts();
  if (!accounts.length) {
    log("[error] 未配置 SHANGOU_CK（或同目录 shangou_ck.txt）");
    process.exit(1);
  }

  const hasUmt = accounts.filter((a) => a.client.umt).length;
  log("淘宝闪购每日任务 " + VERSION + " · " + accounts.length + " 个账号" + (DRY ? "（dry）" : "") +
    " · 设备令牌 " + (hasUmt ? hasUmt + "/" + accounts.length : "缺失（领奖会被判风险）") +
    " · 节奏 " + (CONFIG.pace.view[0] / 1000) + "-" + (CONFIG.pace.view[1] / 1000) + "s" +
    (CONFIG.proxy ? " · 代理已启用" : ""));
  const summary = [];
  const delay = CONFIG.delay;

  for (let i = 0; i < accounts.length; i += 1) {
    const acc = accounts[i];
    let result;
    try {
      result = await acc.run();
    } catch (err) {
      result = { lines: [{ name: "异常", text: (err.message || String(err)).slice(0, 60), kind: "warn" }], requests: 0 };
    }
    render(acc.alias, result.lines, result.streamed);
    summary.push(compactSummary(acc.alias, result.lines));
    if (i < accounts.length - 1) await sleep(delay * 1000);
  }

  // 助力模块（作者优先）
  if (CONFIG.p2p && !DRY) {
    try {
      const p2pLines = await runP2P(accounts);
      // 助力过程只在控制台/面板日志展示，不进最终推送（按用户要求）
      render("助力（仅日志，不推送）", p2pLines);
    } catch (err) {
      log("[p2p] " + (err.message || err));
    }
  }

  const title = "🛵 淘宝闪购 · " + accounts.length + " 个账号" + (DRY ? "（dry）" : "") + " · " + today();
  if (CONFIG.push) {
    try {
      const { sendNotify } = require(path.join(__dirname, "sendNotify.js"));
      await sendNotify(title, summary.join("\n\n"));
    } catch (err) {
      /* 无推送模块时静默 */
    }
  }
  log("\n" + title + "\n" + summary.join("\n\n"));
}

if (require.main === module) {
  main().catch((err) => {
    log("[fatal] " + (err && err.stack ? err.stack : err));
    process.exit(1);
  });
}

module.exports = {
  Mtop,
  Account,
  loadAccounts,
  runTaskScene,
  /** 自检注入：替换 HTTP 传输层（返回 {json, headers, status}） */
  setTransport: (fn) => {
    requestImpl = fn;
  },
};
