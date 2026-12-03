#!/usr/bin/env node
/**
 * 整点对齐：让脚本在提现窗口整点那一瞬发请求
 *
 * 背景：青龙 cron 只到分钟级，调度本身还有 0~30 秒抖动；
 *      "00:00 触发"实际可能是 00:00:07，抢库存就晚了。
 *
 * 做法：cron 提前 1 分钟启动 → 脚本先握手取服务器时间算时钟偏移 →
 *      sleep 到"服务器时间整点"再发请求。整个过程不发多余请求。
 *  new Env('酷狗概念版（整点对齐）');   // 辅助模块，不建定时任务
 */
'use strict';

/** 提现窗口整点（服务端 withdraw/levels.times：0/8/12/16/20）
 *  KG_ALIGN_WINDOWS 可覆盖，便于测试（如 "9" 表示只在 9 点整测） */
const WINDOWS = (function () {
  const raw = process.env.KG_ALIGN_WINDOWS;
  if (raw) {
    const arr = raw.split(',').map(function (x) { return parseInt(x.trim(), 10); })
      .filter(function (x) { return !isNaN(x); });
    if (arr.length) return arr;
  }
  return [0, 8, 12, 16, 20];
})();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 距离下一个窗口整点还有多少毫秒
 * nowMs：当前本地毫秒；offsetMs：服务器比本地快的毫秒数（服务器 - 本地）
 */
function msToNextWindow(nowMs, offsetMs) {
  const now = nowMs || Date.now();
  const off = offsetMs || 0;
  const serverNow = now + off;
  const t = new Date(serverNow);
  let best = Infinity;
  for (let i = 0; i < WINDOWS.length; i++) {
    const target = new Date(serverNow);
    target.setHours(WINDOWS[i], 0, 0, 0);
    let diff = target.getTime() - serverNow;
    if (diff < -1000) diff += 24 * 3600 * 1000;   // 已过，取明天
    if (diff < best) best = diff;
  }
  return best;
}

/** 距上一个窗口整点过了多少毫秒（用于"刚开窗口"的重试判断） */
function msSinceWindow(nowMs, offsetMs) {
  const now = nowMs || Date.now();
  const off = offsetMs || 0;
  const serverNow = now + off;
  const t = new Date(serverNow);
  let best = Infinity;
  for (let i = 0; i < WINDOWS.length; i++) {
    const target = new Date(serverNow);
    target.setHours(WINDOWS[i], 0, 0, 0);
    let diff = serverNow - target.getTime();
    if (diff < 0) diff += 24 * 3600 * 1000;
    if (diff < best) best = diff;
  }
  return best;
}

/** 预检：是否值得继续（临近窗口 或 刚开窗口）。不联网，纯本地计算 */
function nearWindow(maxAheadMs, maxBehindMs, offsetMs) {
  const ahead = msToNextWindow(Date.now(), offsetMs);
  if (ahead <= maxAheadMs) return { go: true, why: 'ahead', ms: ahead };
  const behind = msSinceWindow(Date.now(), offsetMs);
  if (behind <= maxBehindMs) return { go: true, why: 'behind', ms: behind };
  return { go: false, why: 'idle', ahead: ahead, behind: behind };
}

/**
 * 睡到窗口整点之后 offsetMs 毫秒（offsetMs 恒为正 = 落在整点之后）
 *
 * 注意：不能"提前"发！服务端按秒判断窗口，15:59:59.650 发出去的请求
 * 到服务端仍是 15:59 → 判成"窗口外"。必须等过了 :00:00.000 再发。
 */
async function waitForWindow(maxWaitMs, opts) {
  opts = opts || {};
  const offset = opts.offsetMs || 0;
  // postMs：整点之后多久发（默认 80ms）；负数或历史字段 leadMs 做了兼容
  let postMs = opts.postMs;
  if (postMs === undefined) {
    postMs = opts.leadMs !== undefined ? -opts.leadMs : 80;
  }
  const wait = msToNextWindow(Date.now(), offset);
  if (wait > maxWaitMs) return { waited: 0, wait: wait };

  const remain = Math.max(0, wait + postMs);
  if (remain > 0) {
    if (typeof opts.onWait === 'function') opts.onWait(remain, wait);
    await sleep(remain);
  }
  return { waited: remain, wait: wait };
}

module.exports = { waitForWindow, msToNextWindow, msSinceWindow, nearWindow, WINDOWS, sleep };
