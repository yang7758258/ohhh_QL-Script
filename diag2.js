/*
 * 诊断 v2：扫描所有被 MITM 的请求，找到带账号 Cookie 或 x-umt 的就通知。
 * 目的：一次定位登录态到底挂在哪个域名。ES5。
 *  new Env('淘宝闪购（QX 诊断 v2）');   // 辅助模块，不建定时任务
 */

var THROTTLE_KEY = 'sgqx.diag2.last.';
var THROTTLE_MS = 30000;

function hget(h, n) {
  if (!h) return undefined;
  var lo = String(n).toLowerCase();
  for (var k in h) {
    if (Object.prototype.hasOwnProperty.call(h, k) && String(k).toLowerCase() === lo) return h[k];
  }
  return undefined;
}

function hasField(ck, name) {
  var parts = String(ck || '').split(';');
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].trim();
    var eq = p.indexOf('=');
    if (eq > 0 && p.slice(0, eq) === name) return true;
  }
  return false;
}

function hostOf(u) {
  var m = /^https?:\/\/([^\/?#]+)/.exec(String(u || ''));
  if (!m) return '';
  var a = m[1];
  var at = a.lastIndexOf('@');
  if (at >= 0) a = a.slice(at + 1);
  var b = a.indexOf(':');
  return (b >= 0 ? a.slice(0, b) : a).toLowerCase();
}

try {
  var req = (typeof $request !== 'undefined') ? $request : null;
  var res = (typeof $response !== 'undefined') ? $response : null;
  var host = req ? hostOf(req.url) : '';

  var ck = hget(req && req.headers, 'cookie') || '';
  var umt = hget(req && req.headers, 'x-umt') || '';
  var hasSID = hasField(ck, 'SID');
  var hasUnb = hasField(ck, 'unb');
  var hasCk2 = hasField(ck, 'cookie2');
  var foundCk = hasSID || hasUnb || hasCk2;
  var foundUmt = !!umt;

  if (foundCk || foundUmt) {
    var last = 0;
    try { last = Number($prefs.valueForKey(THROTTLE_KEY + host) || 0); } catch (e) {}
    var now = Date.now();
    if (now - last > THROTTLE_MS) {
      try { $prefs.setValueForKey(String(now), THROTTLE_KEY + host); } catch (e) {}
      var info = [];
      info.push('host: ' + host);
      info.push('SID:' + (hasSID ? 'Y' : 'N') + ' unb:' + (hasUnb ? 'Y' : 'N') + ' cookie2:' + (hasCk2 ? 'Y' : 'N'));
      info.push('x-umt:' + (foundUmt ? 'Y' : 'N'));
      var sc = hget(res && res.headers, 'set-cookie');
      info.push('Set-Cookie:' + (sc ? 'Y' : 'N'));
      try { $notify('\u{1F3AF} 找到登录态', 'host: ' + host, info.join('\n')); } catch (e) {}
    }
  }
} catch (e) {}

$done({});