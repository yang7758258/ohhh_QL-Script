/*
 * QX 链路诊断（临时用）
 * 只要这条重写被调起，就立刻弹通知告诉你 URL 是什么。
 * 用来区分：重写没生效 / 域名没命中 / 脚本报错。
 */

var info = [];
function add(k, v) { info.push(k + ': ' + v); }

try {
  var req = (typeof $request !== 'undefined') ? $request : null;
  var res = (typeof $response !== 'undefined') ? $response : null;
  add('stage', res ? 'response-header' : (req ? 'request' : 'none'));
  if (req) {
    add('url', String(req.url || '').slice(0, 120));
    add('method', String(req.method || ''));
    var h = req.headers || {};
    var cn = 0, keys = [];
    for (var k in h) { if (Object.prototype.hasOwnProperty.call(h, k)) { keys.push(k); if (/cookie/i.test(k)) cn++; } }
    add('有Cookie头', cn > 0 ? 'YES' : 'NO');
    add('头数量', keys.length);
    try {
      add('$environment', typeof $environment !== 'undefined' ? String($environment.sourcePath || '').slice(-40) : '无');
    } catch (e) {}
  }
} catch (e) {
  add('err', e.message);
}

try { $notify('QX诊断 ✅ 重写已生效', info.length + ' 项', info.join('\n')); } catch (e) {}
$done({});
