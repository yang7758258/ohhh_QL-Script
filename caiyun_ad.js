/*
 * 彩云天气 iOS · 去广告（Quantumult X 响应改写）
 * 作者：@yang7758258
 * 仓库：https://github.com/yang7758258/ohhh_QL-Script
 * 版本：1.0.0  适配：彩云天气 iOS 7.63.5（抓包 2026-12-01）
 *
 * 说明：
 *   本脚本走「给结构合法的空响应」而非硬断连，
 *   App 侧会认为「当前无广告可投」直接跳过渲染，
 *   不会落入失败重试分支，也不会触发广告位的占位骨架。
 *
 * 覆盖面（对应 HAR 实测链路）：
 *   1. ad.cyapi.cn/v2/req            自有广告决策（splash / native / interstitial 全 type_id）
 *   2. ad.cyapi.cn/v2/log            自有广告埋点上报
 *   3. adx.yuanqizhiguang.cn/sdk/*   第三方聚合 SDK（init / setting / get / appList）
 *   4. api.yuanqizhiguang.cn/ssp/*   SSP 竞价
 *   5. ssp.yg84.com/ssp/*            SSP 竞价（备用域）
 *   6. starplucker.cyapi.cn         弹窗活动 + 信息流卡片广告位（AD20/AD21/AD22/AD30/AD31/AD32）
 *   7. wrapper.cyapi.cn/v1/activity 首页推广活动卡（guide_svip / invite_svip / identity_tag）
 *  new Env('彩云天气（去广告·QX 重写）');   // 辅助模块，不建定时任务
 */

var url = ($request && $request.url) ? $request.url : "";
var raw = ($response && typeof $response.body === "string") ? $response.body : "";

var HOST = (function () {
  var m = url.match(/^https?:\/\/([^\/]+)/i);
  return m ? m[1].toLowerCase() : "";
})();

var PATH = (function () {
  var m = url.match(/^https?:\/\/[^\/]+(\/[^?#]*)/i);
  return m ? m[1] : "/";
})();

function pass() { $done({}); }
function okText(t) { $done({ body: t }); }
function okJSON(o) { $done({ body: JSON.stringify(o) }); }
function parse(t) {
  if (!t) return null;
  try { return JSON.parse(t); } catch (e) { return null; }
}

/* ---------- 1. 自有广告决策 + 埋点 ---------- */
if (HOST === "ad.cyapi.cn") {
  if (/^\/v2\/log/.test(PATH)) {
    return okJSON({ status: "ok" });
  }
  if (/^\/v2\/req/.test(PATH)) {
    var o = parse(raw);
    if (o && typeof o === "object") {
      o.ads = [];
      if (o.ads_count !== undefined) o.ads_count = 0;
      if (o.status !== "failed") o.status = "ok";
      return okJSON(o);
    }
    return okJSON({
      status: "ok", type: "native", type_id: "",
      timeout: 0, interval: 999999, video_interval: 999999,
      is_post_ad: false, interstitial_once: 0,
      close_after_click: false, ads: []
    });
  }
  return okJSON({ status: "ok" });
}

/* ---------- 2. 第三方聚合 SDK ---------- */
if (HOST === "adx.yuanqizhiguang.cn") {
  var a = parse(raw) || {};

  if (/\/sdk\/ad\/setting/.test(PATH)) {
    return okJSON({ data: [], code: 0, msg: "SUCCESS" });
  }

  if (/\/sdk\/ad\/get/.test(PATH)) {
    if (!a.data || typeof a.data !== "object") a.data = {};
    a.data.tasks = [];
    a.data.tasksTimeouts = [];
    a.code = 0;
    a.msg = "SUCCESS";
    return okJSON(a);
  }

  if (/\/sdk\/ad\/init/.test(PATH)) {
    if (a.data && typeof a.data === "object") {
      a.data.infos = [];
      if (a.data.caches) a.data.caches = [];
    } else {
      a.data = { infos: [], caches: [] };
    }
    a.code = 0;
    a.msg = "SUCCESS";
    return okJSON(a);
  }

  if (/\/sdk\/ad\/appList/.test(PATH)) {
    return okJSON({ data: { al: {} }, code: 0, msg: "SUCCESS" });
  }

  return okJSON({ code: 0, msg: "SUCCESS" });
}

/* ---------- 3. SSP 竞价 ---------- */
if (HOST === "api.yuanqizhiguang.cn" || HOST === "ssp.yg84.com") {
  var s = parse(raw) || {};
  s.code = 0;
  s.data = [];
  if (s.message === undefined) s.message = "ok";
  return okJSON(s);
}

/* ---------- 4. 弹窗活动（首页 / 地图页 / 个人页 / 服务页）---------- */
if (HOST === "starplucker.cyapi.cn" && /\/config\/cypage\/.+\/conditions\/.+/.test(PATH)) {
  return okJSON({ popups: [], actions: [], results: [] });
}

/* ---------- 5. 信息流卡片广告位 ---------- */
if (HOST === "starplucker.cyapi.cn" && /^\/v3\/config$/.test(PATH)) {
  var c = parse(raw);
  if (!c || typeof c !== "object") return pass();

  var AD_CODE = /^AD\d+$/i;
  var cleaned = false;

  function stripAD(list) {
    if (!list || !list.length) return list;
    var out = [];
    var seq = 0;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;
      if (AD_CODE.test(String(item.name || ""))) { cleaned = true; continue; }
      seq += 1;
      if (item.order !== undefined) item.order = seq;
      out.push(item);
    }
    return out;
  }

  if (Array.isArray(c.pic_page_card_orders)) c.pic_page_card_orders = stripAD(c.pic_page_card_orders);
  if (Array.isArray(c.map_page_card_orders)) c.map_page_card_orders = stripAD(c.map_page_card_orders);

  return cleaned ? okJSON(c) : pass();
}

/* ---------- 6. 首页推广活动卡 ---------- */
if (HOST === "wrapper.cyapi.cn" && /^\/v1\/activity/.test(PATH)) {
  var act = parse(raw);
  if (!act || !Array.isArray(act.activities)) return pass();

  var PROMO = {
    guide_svip: 1, invite_svip: 1, identity_tag: 1,
    ads: 1, ad: 1, banner: 1, promotion: 1
  };
  var kept = [];
  for (var j = 0; j < act.activities.length; j++) {
    var it = act.activities[j];
    if (!it) continue;
    if (PROMO[String(it.name || "").toLowerCase()]) continue;
    kept.push(it);
  }
  if (kept.length === act.activities.length) return pass();
  act.activities = kept;
  return okJSON(act);
}

/* ---------- 兜底：顶层出现广告数组就清空 ---------- */
var generic = parse(raw);
if (generic && typeof generic === "object") {
  var hit = false;
  if (Array.isArray(generic.ads) && generic.ads.length) { generic.ads = []; hit = true; }
  if (Array.isArray(generic.popups) && generic.popups.length) { generic.popups = []; hit = true; }
  if (hit) return okJSON(generic);
}

pass();