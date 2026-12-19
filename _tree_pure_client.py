# -------------------------------------------------------------------------
#  项目名称：波点音乐（摇钱树纯 HTTP 签名客户端）
#  脚本文件：_tree_pure_client.py
#  更新说明：
#    2026-12-19  Mist  仓库首发：HMAC-SHA256(Base64解码(session_key), 规范请求串)
# -------------------------------------------------------------------------
#  Author : Mist
#  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
# -------------------------------------------------------------------------
#  new Env('波点音乐（摇钱树客户端）');   # 被主脚本 import，不建定时任务
# -------------------------------------------------------------------------
#
#  被 bodian_music_daily.py 以 import _tree_pure_client 方式调用；
#  需要同目录的 bodian_tree_session.json（含 session_key / openid / uid 与 cookie）。
# -*- coding: utf-8 -*-
import json,time,hmac,hashlib,base64,urllib.parse,requests,io,sys,os
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.environ.get('BD_DATA_DIR') or (os.path.dirname(HERE) if os.path.basename(HERE)=='附带脚本' else HERE); st=json.load(open(os.environ.get('BD_TREE_SESSION_FILE',os.path.join(ROOT,'bodian_tree_session.json')),encoding='utf-8')); sess=st['session']; ck=dict(x.split('=',1) for x in st['cookie'].split('; ') if '=' in x); opt=ck.get('x-gopen-game-opt-ver','')
def signed_call(name,data=None,timeout=10):
 data={} if data is None else data; ms=int(time.time()*1000); ts=str(int(ms/1000+0.5)); url='https://apibodiangame.kuwo.cn/game_tree.Api/'+name+'?t='+str(ms)
 headers={'Content-Type':'application/json','Accept':'application/json','X-GOpen-App-Id':'190000003','X-GOpen-Id':sess['openid'],'X-GOpen-Ts':ts,'X-GOpen-Sign':'','X-GOpen-Session-Key':sess['session_key'],'x-gopen-game-opt-ver':opt}
 canon_headers=[]
 for k,v in headers.items():
  if k.lower().startswith('x-gopen-') and k.lower()!='x-gopen-sign': canon_headers.append(k.lower()+':'+v)
 body=json.dumps(data,separators=(',',':'),ensure_ascii=False); u=urllib.parse.urlsplit(url); canon='\n'.join(['POST','application/json','application/json',body,'\n'.join(sorted(canon_headers)),u.path+('?' + u.query if u.query else '')])
 sig=hmac.new(base64.b64decode(sess['session_key']+'='*((-len(sess['session_key']))%4)),canon.encode('utf-8'),hashlib.sha256).hexdigest(); headers['X-GOpen-Sign']=sig; headers['Origin']='https://bodiangame.kuwo.cn'; headers['Referer']='https://bodiangame.kuwo.cn/tmegames/moneytree_bodian/index.html'; headers['User-Agent']='Mozilla/5.0 (iPad; CPU OS 16_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'; headers['Cookie']=st['cookie']
 global _S
 try:_S
 except NameError:_S=requests.Session(); _S.trust_env=False
 r=_S.post(url,headers=headers,data=body.encode('utf-8'),timeout=timeout); return r.json()
def water_ad(token,posid='50110502',device=None):
    # 凭证来自游戏页 window.tmegame.ad.showVideoAd({posId:'50110502',channelType:'taskcenter.moneytree.main'})
    dev=device or {'mobileFlag':1,'mobleQUA':'','qimei36':'','uuid':'','udid':''}
    return signed_call('WaterAd',{'ad':{'adToken':token,'adPosId':posid,'device':dev}})
def assets():
    d=signed_call('Assets',{}); return {x.get('assetId'):x.get('assetNum') for x in d.get('assets',[])}

if __name__=='__main__':
 j=signed_call('State',{}); print('code',j.get('code'),'msg',j.get('message'),'data',json.dumps(j.get('data'),ensure_ascii=False)[:1000])
