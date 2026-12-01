/*
 * QX 链路诊断 —— 命中必弹通知，不做任何静默
 */
var info = [];
function add(k, v) { info.push(k + ': ' + String(v).slice(0, 80)); }

add('时间', new Date().toLocaleTimeString('zh-CN'));
add('$request', typeof $request !== 'undefined' ? '有' : '无');
add('$response', typeof $response !== 'undefined' ? '有' : '无');

try {
  if (typeof $request !== 'undefined' && $request) {
    add('域名', String($request.url || '').split('/')[2] || '?');
    var h = $request.headers || {};
    var n = 0, ck = '无';
    for (var k in h) {
      if (Object.prototype.hasOwnProperty.call(h, k)) {
        n++;
        if (String(k).toLowerCase() === 'cookie') ck = String(h[k]).length + '字符';
      }
    }
    add('头数', n);
    add('Cookie', ck);
  }
} catch (e) { add('e1', e.message); }

try {
  add('路径', typeof $environment !== 'undefined' ? String($environment.sourcePath || '').slice(-30) : '无env');
} catch (e) { add('e2', e.message); }

try { $notify('🔔 QX命中', info[3] || '', info.join('\n')); } catch (e) {}

$done({});
