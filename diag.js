/*
 * QX 链路诊断
 * 被调起就弹通知，告诉你：脚本能不能跑、参数读到没、请求长什么样。
 */

var info = [];
function add(k, v) { info.push(k + ': ' + String(v).slice(0, 90)); }

add('时间', new Date().toLocaleString('zh-CN'));

try {
  add('客户端', typeof $task !== 'undefined' ? 'QX' : 'other');
} catch (e) { add('客户端', 'ERR'); }

try {
  add('$request', typeof $request !== 'undefined' ? 'YES' : 'NO');
  add('$response', typeof $response !== 'undefined' ? 'YES' : 'NO');
} catch (e) {}

try {
  if (typeof $request !== 'undefined' && $request) {
    add('URL', String($request.url || ''));
    add('方法', String($request.method || ''));
    var h = $request.headers || {};
    var n = 0, hasCookie = 'NO';
    for (var k in h) {
      if (Object.prototype.hasOwnProperty.call(h, k)) {
        n++;
        if (String(k).toLowerCase() === 'cookie') hasCookie = 'YES';
      }
    }
    add('头数', n);
    add('有Cookie', hasCookie);
    add('UA', String(h['User-Agent'] || h['user-agent'] || '').slice(0, 60));
  }
} catch (e) { add('reqErr', e.message); }

try {
  if (typeof $environment !== 'undefined') {
    add('sourcePath', String($environment.sourcePath || '').slice(-50));
  } else {
    add('$environment', '无');
  }
} catch (e) {}

try {
  $prefs.setValueForKey('ok', 'sgqx.test');
  add('存储', $prefs.valueForKey('sgqx.test') === 'ok' ? 'OK' : 'FAIL');
} catch (e) { add('存储', 'ERR'); }

try {
  $notify('✅ QX诊断·重写已生效', info[2] ? info[2] : '', info.join('\n'));
} catch (e) {}

$done({});
