var info=[];
function add(k,v){info.push(k+': '+String(v).slice(0,70));}
add('时间', new Date().toLocaleTimeString('zh-CN'));
try{
  if(typeof $request!=='undefined'&&$request){
    var u=String($request.url||'');
    add('域名', u.split('/')[2]||'?');
    add('路径', u.split('/').slice(3,5).join('/').slice(0,40));
  }
}catch(e){add('e',e.message);}
try{ $notify('🔔 重写已生效','',info.join('\n')); }catch(e){}
$done({});