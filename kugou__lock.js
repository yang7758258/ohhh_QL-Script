#!/usr/bin/env node
/**
 * 单实例锁 + 硬超时看门狗
 * 目的：青龙按分钟级间隔触发时，若单次执行超过间隔，会叠出一堆进程；这里让后来的直接退出。
 *  new Env('酷狗概念版（单实例锁）');   // 辅助模块，不建定时任务
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const STALE_MS = 10 * 60 * 1000;   // 锁超过 10 分钟一律视为陈旧（任务不可能跑这么久）

function pidAlive(pid) {
  if (!pid || isNaN(pid)) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

function readLock(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8').trim();
    const parts = raw.split('|');
    return { pid: parseInt(parts[0], 10), ts: parseInt(parts[1], 10) || 0 };
  } catch (e) { return { pid: 0, ts: 0 }; }
}

/** 抢锁；返回 true 表示拿到，false 表示已有一份在跑 */
function acquire(name) {
  const file = path.join(__dirname, '.' + name + '.lock');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      fs.writeFileSync(file, process.pid + '|' + Date.now(), { flag: 'wx' });
      process.on('exit', function () { try { fs.unlinkSync(file); } catch (e) {} });
      return true;
    } catch (e) {
      if (e.code !== 'EEXIST') return true;
      const info = readLock(file);
      const stale = info.ts > 0 && (Date.now() - info.ts) > STALE_MS;
      if (!stale && pidAlive(info.pid)) return false;
      try { fs.unlinkSync(file); } catch (e3) { }
    }
  }
  return false;
}

/** 硬超时：超时自己退出，不占"运行中"名额 */
function watchdog(ms, tag) {
  const t = setTimeout(function () {
    console.log('[' + (tag || 'watchdog') + '] 超过 ' + Math.round(ms / 1000) + ' 秒仍未结束，强制退出');
    process.exit(0);
  }, ms);
  if (t.unref) t.unref();
  return t;
}

/**
 * 可延长看门狗：先给 baseMs，脚本准备 sleep N 毫秒时调用 extend(N)
 * 用"最后期限"而不是"固定时长"，避免把正常的整点等待误杀
 */
function deadline(baseMs, tag) {
  const started = Date.now();
  let limit = baseMs;
  const timer = setInterval(function () {
    if (Date.now() - started > limit) {
      clearInterval(timer);
      console.log('[' + (tag || 'watchdog') + '] 超过 ' + Math.round(limit / 1000) + ' 秒仍未结束，强制退出');
      process.exit(0);
    }
  }, 1000);
  if (timer.unref) timer.unref();
  return {
    /** 把总时限延长到至少 ms（从进程启动算起） */
    extend: function (ms) { if (ms > limit) limit = ms; },
    /** 当前总时限 */
    limit: function () { return limit; },
    stop: function () { clearInterval(timer); },
  };
}

module.exports = { acquire, watchdog, deadline, pidAlive };
