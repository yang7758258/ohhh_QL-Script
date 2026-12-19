#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# -------------------------------------------------------------------------
#  项目名称：波点音乐（签到 / 悬浮宝箱 / 视频 / 翻卡 / 听歌 / 吃饭 / 每日抽奖 / 摇钱树）
#  脚本文件：bodian_music_daily.py
#  更新说明：
#    2026-12-18  Mist  攻克 f17=getCid，滚动 mint → marker 核销 → 领奖，全链路纯 HTTP
#    2026-12-19  Mist  仓库首发：补 new Env / cron 供青龙识别；会话文件缺失时给出明确提示
# -------------------------------------------------------------------------
#  Author : Mist
#  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
# -------------------------------------------------------------------------
#  cron "15 8 * * *" bodian_music_daily.py
#  new Env('波点音乐');
# -------------------------------------------------------------------------
#
#  【依赖的运行期文件】(均不入库，需自备，放在脚本同目录或 BD_DATA_DIR 指定目录)
#    bodian_session.json         会话：uid / h5_token / payload / claim_template（必需）
#    bodian_cookie.bin           广告频道 cookie（视频/广告类任务需要）
#    bodian_mint_templates.json  多频道自造血池模板（可选，缺省时退回单模板）
#    bodian_mint_template.bin    原生广告模板（可选）
#    bodian_report_template.bin  上报模板（可选）
#
#  【环境变量】
#    BD_UID / BD_H5_TOKEN / BD_H5_PAYLOAD   覆盖 session 里的对应字段
#    BD_KWFLAG        kwflag 覆盖值
#    BD_TASKS        逗号分隔，默认 sign,floatBox,video,turnCard,listen,dine,lottery,gameTree
#    BD_MAX_ADS      单轮最多取几次广告（默认 20）
#    BD_NORMAL_ROUNDS    每轮普通任务次数（默认 25）
#    BD_UPGRADE_MAX      单条升级链最多档数（默认 50）
#    BD_CLAIM_COOLDOWN_MIN / BD_CLAIM_COOLDOWN_MAX   每笔金币后的随机冷却（默认 15 / 17 秒）
#    BD_MAX_RUNTIME  单次运行上限秒数（默认 3900）
#    BD_DATA_DIR     运行期文件所在目录
#
#  【用法】python3 bodian_music_daily.py
#         青龙：task bodian_music_daily.py
import os,sys,io,json,time,datetime,gzip,re,hashlib,random,copy,urllib.parse,base64,threading
import requests
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8',errors='replace')
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.environ.get('BD_DATA_DIR') or (os.path.dirname(HERE) if os.path.basename(HERE)=='主脚本' else HERE)
def fpath(name): return os.environ.get('BD_'+name.upper()+'_FILE',os.path.join(ROOT,name.lower()))
def pv(b,i):
    v=0;s=0
    while True:
        c=b[i];i+=1;v|=(c&127)<<s
        if c<128:return v,i
        s+=7
def parse(b):
    out=[];i=0
    while i<len(b):
        tag,i=pv(b,i);fn=tag>>3;wt=tag&7
        if wt==0:v,i=pv(b,i)
        elif wt==2:ln,i=pv(b,i);v=b[i:i+ln];i+=ln
        else:raise ValueError('wire %d'%wt)
        out.append((fn,wt,v))
    return out
def ev(v):
    o=bytearray()
    while v>127:o.append((v&127)|128);v>>=7
    o.append(v);return bytes(o)
def enc(fs):
    o=bytearray()
    for fn,wt,v in fs:
        o+=ev((fn<<3)|wt)
        if wt==0:o+=ev(v)
        elif wt==2:o+=ev(len(v))+v
    return bytes(o)
# ───────────── 输出风格：对齐喜马拉雅金币脚本 ICON / 分隔线 / 时间戳 ─────────────
ICON={'ok':'✅','fail':'❌','skip':'⏭️','wait':'⏳','coin':'🪙','ad':'📺','task':'🎯','card':'🃏','dice':'🎲','box':'🎁','cash':'💰','fire':'🔥','warn':'⚠️','rocket':'🚀','flag':'🏁','party':'🎉','sleep':'😴','chart':'📊','lock':'🔐','music':'🎧','food':'🍱','sign':'📅','gift':'🎁','money':'💵'}
N_LINE='────────────────────────────'; N_HEAVY='━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
def _zh(s):
    s=str(s)
    # 状态短语先整体翻译，避免英文子串被拆坏
    phrases=[('token-pool-empty-after:', '取票通道暂无广告，此前已处理'),('token-pool-empty', '取票通道暂无可用广告'),('exhausted-after:', '抽奖次数已用完，本轮共抽'),('already-exhausted', '今日抽奖次数已用完'),('ordinary-claimed; token-pool-empty', '普通奖励已领取；取票通道暂无可用广告'),('ordinary-claimed; ext-rejected', '普通奖励已领取；广告加码被拒'),('ordinary-claimed', '普通奖励已领取'),('video-rounds-done:', '视频拆红包本轮已完成轮数：'),('video-chain-ended', '视频拆红包任务链结束'),('ad-circuit-open', '广告熔断已开启，跳过全部广告任务'),('ordinary-rejected', '普通奖励被拒绝'),('ext-not-accepted', '广告升级档未被接受'),('ext-rejected', '广告升级档被拒绝'),('claim-rejected-after:', '领奖被拒绝，此前已成功'),('family-cap', '已达到本类任务上限'),('chain-ended', '任务链已结束'),('cooling-or-unavailable', '冷却中或暂时不可领取'),('claimed', '已领取'),('flip-rejected:', '翻牌被拒绝：'),('getAward-rejected', '最终领奖被拒绝'),('awarded', '已领奖'),('already-finished', '已经完成'),('sign-item-not-found', '未找到签到档位'),('error:', '运行异常：')]
    for a,b in phrases:s=s.replace(a,b)
    words=[('广告取票 HTTP=', '广告取票｜网页状态='),('取票 ch=', '取票｜频道='),(' HTTP=', ' 网页状态='),(' bytes=', ' 响应大小='),(' ack=', ' 应答大小='),(' ticket=', ' 票据长度='),(' token=', ' 凭证长度='),(' uid_match=', ' 账号匹配='),(' seq=', ' 随机序号='),(' cid=', ' 设备指纹='),(' id=', ' 档位='),(' extGold=', ' 升级金币='),(' extGold', ' 升级金币'),(' ext=', ' 广告升级='),(' more=', ' 可继续='),(' gold=', ' 金币='),(' code=', ' 返回码='),(' msg=', ' 说明='),(' stage=', ' 阶段='),(' next=', ' 下一步='),(' status=', ' 状态='),(' countDown=', ' 冷却秒数='),(' conDay=', ' 连续天数='),(' today=', ' 今日序号='),(' direct=', ' 直领成功='),(' nums=', ' 剩余次数='),(' finish=', ' 完成状态='),(' period=', ' 周期分钟='),(' items=', ' 任务档数='),(' balance=', ' 账户余额='),(' pool=', ' 取票通道数='),(' family_cap=', ' 每类上限='),(' claims=', ' 广告处理次数='),(' ad_credit=', ' 新增金币='),(' reason=', ' 停止原因='),(' marker 核销', ' 上报标记核销'),(' marker', ' 标记'),('summary ', '任务汇总 '),('recipe=f17-cid v1', '算法=设备指纹算法第一版'),('sign ordinary', '签到普通奖励'),('floatBox 广告加码', '开宝箱广告加码'),('floatBox 普通开箱', '开宝箱普通领取'),('floatBox', '开宝箱'),('dailyLottery', '每日抽奖'),('sign', '签到'),('video', '视频拆红包'),('turnCardTwo', '翻卡'),('turnCard', '翻卡'),('listen', '听歌'),('dineEarnMoney', '吃饭赚金币'),('dine', '吃饭'),('lottery', '每日抽奖'),('msg=success', '说明=成功'),('=None', '=无'),('=True', '=是'),('=False', '=否'),('"sign":', '"签到":'),('"floatBox":', '"开宝箱":'),('"video":', '"视频拆红包":'),('"turnCard":', '"翻卡":'),('"listen":', '"听歌":'),('"dine":', '"吃饭":'),('"lottery":', '"每日抽奖":')]
    for a,b in words:s=s.replace(a,b)
    s=s.replace('说明=success','说明=成功').replace('=success','=成功').replace('=free','=免费').replace('=none','=无').replace('=ad','=看广告').replace('=False','=否').replace('=True','=是')
    s=re.sub(r'(\d+(?:\.\d+)?)s(?=\s|·|$)',r'\1秒',s)
    s=s.replace('unknown-task','未知任务').replace('=','：').replace(' -> ',' → ').replace('->',' → ').replace(' => ',' ➜ ').replace('=>',' ➜ ')
    return s
def log(s):
    if str(s)=='' : print(''); return
    print(time.strftime('%Y-%m-%d %H:%M:%S'),_zh(s),flush=True)
def banner(title,icon='rocket'): log(N_HEAVY); log(ICON.get(icon,'✨')+' '+title); log(N_HEAVY)
# 风控节流：每一笔成功领取金币后随机冷却 15–17 秒，再发下一次领奖/取票请求
def _cooldown_bounds():
    try:
        a=float(os.environ.get('BD_CLAIM_COOLDOWN_MIN','15')); b=float(os.environ.get('BD_CLAIM_COOLDOWN_MAX','17'))
        if a<0 or b<0: raise ValueError()
        return (min(a,b),max(a,b))
    except Exception:return (15.0,17.0)
def claim_cooldown(label=''):
    lo,hi=_cooldown_bounds(); delay=random.uniform(lo,hi); log(ICON['sleep']+' 风控冷却：%.2f秒'%delay); time.sleep(delay)
# ---------- session ----------
sf=os.environ.get('BD_SESSION_FILE',os.path.join(ROOT,'bodian_session.json'))
if not os.path.exists(sf):
    print('❌ 找不到会话文件：%s'%sf)
    print('   这是必需文件（含 uid / h5_token / payload / claim_template），出于隐私不入库，需自备。')
    print('   放法与字段说明见 README-波点音乐签到.md「部署」一节；也可用 BD_DATA_DIR 指定所在目录。')
    raise SystemExit(2)
try:
    S=json.load(open(sf,encoding='utf-8'))
except Exception as e:
    print('❌ 会话文件解析失败：%s（%s）'%(sf,e))
    raise SystemExit(2)
UID=str(os.environ.get('BD_UID',S['uid'])); H5TOK=os.environ.get('BD_H5_TOKEN',S['h5_token']); PAYLOAD=os.environ.get('BD_H5_PAYLOAD',S['payload'])
BASE=json.loads(json.dumps(S['claim_template']))
BASE['uid']=int(UID) if UID.isdigit() else UID
if os.environ.get('BD_KWFLAG'):BASE['kwflag']=os.environ['BD_KWFLAG']
HTTP=requests.Session(); HTTP.trust_env=False
_MUTATE_NEXT=[0.0]
_MINT_NEXT=[0.0]
# 熔断器：连续广告校验失败达到阈值，整轮立即关闭全部广告任务，避免像旧实现一样批量撞接口
_AD_BREAK={'fails':0,'open':False}
_EMPTY_QUIET=[False]
def _ad_result(ok,msg=''):
    if ok:_AD_BREAK['fails']=0; return
    if '广告' in str(msg):
        _AD_BREAK['fails']+=1
        if _AD_BREAK['fails']>=3 and not _AD_BREAK['open']:
            _AD_BREAK['open']=True; log(ICON['flag']+' 连续3次广告校验失败 → 本轮熔断，跳过后续全部广告任务，不重试')
def _h5(method,path,extra=None,body=None):
    if method!='GET':
        wait=_MUTATE_NEXT[0]-time.time()
        if wait>0: time.sleep(wait)
    now=int(time.time()*1000); q={'uid':UID,'token':H5TOK,'platform':'ip','_t':str(now),'timestamp':str(now)}
    if extra:q.update(extra)
    u='https://bd-api.kuwo.cn'+path
    if method=='GET':r=HTTP.get(u,params=q,headers={'payload':PAYLOAD},timeout=20)
    else:r=HTTP.post(u,params={k:q[k] for k in ('uid','token','timestamp')},headers={'payload':PAYLOAD,'Content-Type':'application/json'},data=json.dumps(body,separators=(',',':'),ensure_ascii=False).encode(),timeout=20)
    if method!='GET':_MUTATE_NEXT[0]=time.time()+random.uniform(15.0,17.0)
    try:return r.json()
    except:return {'code':r.status_code,'msg':r.text[:120]}
_H5_LOCK=threading.Lock()
def h5(method,path,extra=None,body=None):
    if method=='GET':return _h5(method,path,extra,body)
    with _H5_LOCK:return _h5(method,path,extra,body)
def _app_payload_from_h5():
    # H5 payload 与 App 原生 payload 使用同一设备字段，按原生字段顺序编码即可跨账号复用
    try:
        raw=base64.b64decode(PAYLOAD); key=b'bd2025@'; j=json.loads(bytes(c^key[i%len(key)] for i,c in enumerate(raw)).decode('utf-8'))
        app={'devId':j.get('devid') or j.get('devId'),'ver':j.get('ver','6.0.8'),'plat':j.get('platform','ip'),'net':j.get('net','wifi'),'channel':j.get('channel','appstore'),'qimei36':j.get('qimei36'),'ultraHD':1,'h265supported':1,'svrVer':j.get('svrVer',25),'currentOsVersion':16}
        b=json.dumps(app,separators=(',',':'),ensure_ascii=False).encode('utf-8'); return base64.b64encode(bytes(c^key[i%len(key)] for i,c in enumerate(b))).decode()
    except Exception:return ''
APP_PAYLOAD=_app_payload_from_h5()
def listen_report(iid):
    # 原生听歌时长上报：GET query 参与 MD5 签名，路径固定 earning/app/listen/report
    if not APP_PAYLOAD:return {'code':-1,'msg':'H5 payload 无法派生原生设备信息'}
    path='/api/advert/earning/app/listen/report'; ts=str(int(time.time()*1000)); params=[('uid',UID),('token',H5TOK),('timestamp',ts),('id',str(iid))]
    canon=''.join(k+str(v) for k,v in params); sign=hashlib.md5(('kuwotest'+''.join(sorted(canon))+path).encode('utf-8')).hexdigest(); params.append(('sign',sign)); url='https://bd-api.kuwo.cn'+path+'?'+urllib.parse.urlencode(params)
    hd={'payload':APP_PAYLOAD,'user-agent':'Dart/3.11 (dart:io)','accept-encoding':'gzip','api-ver':'application/json','content-type':'application/json'}
    try:r=HTTP.get(url,headers=hd,data=b'null',timeout=20); return r.json()
    except Exception as e:return {'code':-1,'msg':type(e).__name__}
# ---------- f17 / getPbCompressAd ----------
CID_STATIC=['2388','1668','zh-Hans-CN','1795252226','3968811008','63935991808','GMT+8','16.2','Apple','iPad Pro 11 inch (WiFi+Cellular)']
CID_SALT='tfZuc5IBHqOzfqZe'
def cid(tm,seq): return hashlib.md5('#'.join(CID_STATIC+[str(tm),seq,CID_SALT]).encode()).hexdigest()
_legacy_tpl=os.path.join(ROOT,'bodian_mint_template.bin'); TF=parse(open(_legacy_tpl,'rb').read()) if os.path.exists(_legacy_tpl) else []
# normalize ad_user_info dynamic fields
TF2=[]
for fn,wt,v in TF:
    if fn==11:
        v=re.sub(rb'"c_sdfree":\d+',b'"c_sdfree":7812345678',v)
        if b'"module_name":"pcad-reward"' not in v:v=v.replace(b'"jsbundle_info":',b'"module_name":"pcad-reward","jsbundle_info":')
    TF2.append((fn,wt,v))
TF=TF2; ORIG3=([v for fn,wt,v in TF if fn==3][0] if TF else 0)
def mint(cookie):
    now=int(time.time()*1000); seq=os.urandom(16).hex(); tm=now; c=cid(tm,seq); D=max(0,now-ORIG3); fs=[]
    for fn,wt,v in TF:
        if fn==3:v=now-313
        elif fn==18:v=tm
        elif fn==20:v=v+D//1000
        elif fn==10:v=cookie
        elif fn==13:v=seq.encode()
        elif fn==17:v=c.encode()
        fs.append((fn,wt,v))
    body=enc(fs)
    r=HTTP.post('https://tmeadcomm.y.qq.com/maproxy/getPbCompressAd',headers={'Content-Encoding':'gzip','Content-Type':'application/proto','Accept':'application/proto','User-Agent':'TMEAdSDK/2.44.2'},data=gzip.compress(body),timeout=20)
    raw=r.content; bb=gzip.decompress(raw) if raw[:2]==b'\x1f\x8b' else raw
    log(ICON['ad']+' 广告取票 HTTP=%s bytes=%d seq=%s cid=%s'%(r.status_code,len(bb),seq[:8]+'…',c[:8]+'…'))
    return bb
def top_cookie(bb):
    try:return [v for fn,wt,v in parse(bb) if fn==7 and wt==2][0]
    except:return None
# ---------- marker activation ----------
SALT='AU3BT7Z5Wz7EHmCP'; _rpt=os.path.join(ROOT,'bodian_report_template.bin'); RT=parse(open(_rpt,'rb').read()) if os.path.exists(_rpt) else []; INNER=RT[0][2] if RT else b''
def activate(bb):
    if not RT:return None
    toks=list(dict.fromkeys(re.findall(rb'1,5,[0-9]{8},[0-9]+,[A-Za-z0-9+/=]{400,}',bb)))
    if not toks:return None
    ad=[v for fn,wt,v in parse([x for x in parse(bb) if x[0]==3][0][2]) if fn==5][0]
    f4=[v for fn,wt,v in parse(ad) if fn==4][0]; ticket=[v for fn,wt,v in parse(f4) if fn==9][0]
    now=int(time.time()*1000); marker=hashlib.md5((SALT+'#'+UID+'#expose#0#'+str(now)+'##'+ticket[:32].decode()).encode()).hexdigest(); ni=[]
    for fn,wt,v in parse(INNER):
        if fn==2:v=now
        elif fn==11:v=ticket
        elif fn==16:v=marker.encode()
        ni.append((fn,wt,v))
    outer=[]
    for fn,wt,v in RT:
        if fn==1:v=enc(ni)
        elif fn==15 and wt==2:
            # 上报模板外层 user_info.uid 动态改为当前账号，任意8位UID都可复用
            v=enc([(a,b,(str(UID).encode() if a==1 and b==2 else c)) for a,b,c in parse(v)])
        outer.append((fn,wt,v))
    body=enc(outer); r=HTTP.post('https://tmeadcomm.y.qq.com/mareportbatch/reportPb',headers={'Content-Type':'application/proto','Accept':'application/proto'},data=body,timeout=15)
    log(ICON['lock']+' 广告凭证核销'+('成功 ✅' if r.status_code==200 else '失败 ❌'))
    return toks[0].decode() if r.status_code==200 else None
# ---------- H5 claim ----------
def claim_ad(token,typ='video'):
    now=int(time.time()*1000); b=copy.deepcopy(BASE); b.update({'taskType':'dailyLottery','token':token,'type':typ,'rewardType':0,'isExt':False,'isTest':False,'id':0,'uid':UID,'platform':'ip','_t':now})
    j=h5('POST','/api/advert/earning/h5/doTask',body=b); d=j.get('data') if isinstance(j.get('data'),dict) else {}
    log(((ICON['ok']+' 每日抽奖：金币+%s'%d.get('gold')) if j.get('code')==200 else (ICON['fail']+' 每日抽奖领取失败：'+str(j.get('msg')))))
    ok=j.get('code')==200 and j.get('msg')=='success'; _ad_result(ok,j.get('msg')); return ok,d
def state():
    h=h5('GET','/api/advert/earning/h5/home',{'refresh':'1'}); d=h.get('data',{}) if isinstance(h.get('data'),dict) else {}; return d.get('userInfo',{}).get('balance'),d
# ---------- main loop ----------
def main():
    maxn=int(os.environ.get('BD_MAX_ADS','20')); okn=0; gained=0; reason='max'
    ckf=os.path.join(ROOT,'bodian_cookie.bin')
    if not os.path.exists(ckf):
        log(ICON['fail']+' 缺少广告频道 cookie：%s'%ckf)
        log('   视频/广告类任务需要这个文件；不需要就把它从 BD_TASKS 里去掉再跑')
        return
    ck=open(ckf,'rb').read()
    bal,_=state(); log(ICON['rocket']+' 启动 v1 balance=%s recipe=f17-cid'%bal)
    for i in range(1,maxn+1):
        bb=mint(ck); nc=top_cookie(bb)
        if nc:
            ck=nc; open(os.path.join(ROOT,'bodian_cookie.bin'),'wb').write(ck)
        if len(bb)<1000:reason='empty-fill';log(ICON['sleep']+' 广告库存为空，安全停止');break
        tok=activate(bb)
        if not tok:reason='activate-failed';break
        time.sleep(1.2); ok,d=claim_ad(tok)
        if not ok:reason='claim-rejected:'+str(d.get('code'));break
        okn+=1; gained+=int(d.get('gold') or 0); claim_cooldown('dailyLottery #%d'%okn)
        if d.get('code')!='ad':reason='server-ended:'+str(d.get('code'));log(ICON['flag']+' 服务端不再提供广告任务，停止');break
    bal,_=state(); log(ICON['chart']+' 收工 ads=%d gained=%d balance=%s reason=%s'%(okn,gained,bal,reason))
    return 0
# ================= v2 multi-channel pure HTTP plan engine =================
class Pool:
    def __init__(self):
        _tp=os.path.join(ROOT,'bodian_mint_templates.json'); data=json.load(open(_tp,encoding='utf-8')) if os.path.exists(_tp) else {}; self.items=[]; self.used=0; self.gained=0; self.health={}; self.lock=threading.RLock(); self.pool_until=0.0
        for ch,b64 in data.items():
            fs=parse(base64.b64decode(b64)); out=[]
            for fn,wt,v in fs:
                if fn==11:
                    v=re.sub(rb'"c_sdfree":\d+',b'"c_sdfree":7812345678',v)
                    if b'"module_name":"pcad-reward"' not in v:v=v.replace(b'"jsbundle_info":',b'"module_name":"pcad-reward","jsbundle_info":')
                if fn==1:
                    # 模板只保留设备指纹；user_info.uid 必须切换为当前账号，其他设备字段不动
                    uf=[]
                    for a,b,c in parse(v):
                        if a==1 and b==2:c=str(UID).encode()
                        uf.append((a,b,c))
                    v=enc(uf)
                out.append((fn,wt,v))
            self.items.append({'ch':ch,'fs':out,'o3':[v for fn,wt,v in out if fn==3][0],'ck':[v for fn,wt,v in out if fn==10][0]})
        self.i=0; self.empty={}; self.dead=False; self.per_family=int(os.environ.get('BD_NORMAL_ROUNDS',os.environ.get('BD_FAMILY_CAP','25'))); self.upgrade_max=int(os.environ.get('BD_UPGRADE_MAX','50')); self.ckfile=os.path.join(ROOT,'bodian_channel_cookies.json')
        saved={}
        try:
            if os.path.exists(self.ckfile):saved=json.load(open(self.ckfile,encoding='utf-8'))
        except Exception: saved={}
        for t in self.items:
            if t['ch'] in saved:
                try:t['ck']=base64.b64decode(saved[t['ch']])
                except Exception:pass
    def token(self):
        with self.lock:
            if time.time()<self.pool_until:return None
            wait=_MINT_NEXT[0]-time.time()
            if wait>0: time.sleep(wait)
            tok=self._token()
            _MINT_NEXT[0]=time.time()+random.uniform(*_cooldown_bounds())
            if not tok:self.pool_until=time.time()+random.uniform(15,25)
            return tok
    def _token(self):
        if _AD_BREAK['open'] or not self.items:return None
        deadline=time.time()+float(os.environ.get('BD_MINT_WAIT','90')); pause=float(os.environ.get('BD_MINT_POLL_SLEEP','8')); sweep=0
        while time.time()<deadline:
            any_empty=False
            for t in self.items:
                if time.time()>=deadline:break
                ch=t['ch']; hs=self.health.setdefault(ch,{'fail':0,'until':0.0}); now=int(time.time()*1000);
                seq=os.urandom(16).hex(); tm=now; c=cid(tm,seq); D=max(0,now-t['o3']); fs=[]
                for fn,wt,v in t['fs']:
                    if fn==3:v=now-313
                    elif fn==18:v=tm
                    elif fn==20:v=v+D//1000
                    elif fn==10:v=t['ck']
                    elif fn==13:v=seq.encode()
                    elif fn==17:v=c.encode()
                    fs.append((fn,wt,v))
                try:
                    r=HTTP.post('https://tmeadcomm.y.qq.com/maproxy/getPbCompressAd',headers={'Content-Encoding':'gzip','Content-Type':'application/proto','Accept':'application/proto','User-Agent':'TMEAdSDK/2.44.2'},data=gzip.compress(enc(fs)),timeout=(4,8)); raw=r.content; bb=gzip.decompress(raw) if raw[:2]==b'\x1f\x8b' else raw; nc=top_cookie(bb)
                except Exception as e:
                    log(ICON['warn']+' 频道%s取票网络异常，稍后重试：%s'%(ch,type(e).__name__)); any_empty=True; time.sleep(min(random.uniform(2,4),max(0,deadline-time.time()))); continue
                if len(bb)<=1000:
                    if not _EMPTY_QUIET[0]:log(ICON['wait']+' 票池暂时无票，安静等待库存恢复中…'); _EMPTY_QUIET[0]=True
                    any_empty=True; hs['fail']+=1; time.sleep(min(random.uniform(.6,1.2),max(0,deadline-time.time()))); continue
                _EMPTY_QUIET[0]=False; hs['fail']=0; hs['until']=0.0; log(ICON['ad']+' 取票成功｜频道：%s'%ch)
                if nc:
                    t['ck']=nc
                    try:
                        state={x['ch']:base64.b64encode(x['ck']).decode() for x in self.items}; json.dump(state,open(self.ckfile,'w',encoding='utf-8'))
                    except Exception as e: log(ICON['warn']+' cookie 持久化失败 '+str(e))
                tok=activate(bb)
                if tok:
                    open(os.path.join(ROOT,'bodian_last_token.txt'),'w').write(tok)
                    return tok
            sweep+=1
            if sweep>=int(os.environ.get('BD_EMPTY_MAX','3')):break
            if any_empty: time.sleep(min(random.uniform(1.0,2.0),max(0,deadline-time.time())))
        log(ICON['flag']+' 连续空票，结束当前任务取票并切换下一个任务')
        return None
def do_task(taskType,id,isExt,tok,extra=None,rtype=0,typev='video'):
    b={'taskType':taskType,'id':id,'type':typev,'token':tok or '','rewardType':rtype,'isTest':False,'isExt':isExt,'kwflag':BASE['kwflag'],'uid':UID,'platform':'ip','_t':int(time.time()*1000)}
    if extra:b.update(extra)
    j=h5('POST','/api/advert/earning/h5/doTask',body=b); d=j.get('data') if isinstance(j.get('data'),dict) else {}; ok=j.get('code')==200; log((ICON['ok']+' '+taskType+(' 第%s档广告升级'%id if isExt else ' 普通奖励')+'：金币+%s'%str((d.get('extGold') if d.get('extGold') is not None else d.get('gold')) if isExt else d.get('gold'))+('｜可继续：'+('是' if d.get('hasMoreExtTaskPopup') else '否') if isExt else '')) if ok else (ICON['fail']+' '+taskType+' 第%s档领取失败：%s'%(id,j.get('msg')))); _ad_result(ok,j.get('msg')); return ok,d
def run_video(P):
    j=h5('GET','/api/advert/earning/h5/task/info',{'taskType':'video'}); arr=j.get('data',{}).get('list',[]); log(ICON['ad']+' 视频拆红包｜共%s个档位，待处理%s个'%(len(arr),sum(1 for x in arr if x.get('status')==2)))
    normal=0; normal_limit=max(1,int(os.environ.get('BD_VIDEO_ROUNDS',str(P.per_family)))); upgrade_limit=max(1,P.upgrade_max)
    for it in arr:
        if it.get('status')!=2:continue
        if normal>=normal_limit:log(ICON['flag']+' 本轮普通任务已完成%s轮，停止普通奖励'%normal); return '普通任务完成%d轮'%normal
        iid=it.get('id'); tok=P.token()
        if not tok:return 'token-pool-empty'
        ok,d=do_task('video',iid,False,tok)
        if not ok:return 'ad-circuit-open' if _AD_BREAK['open'] else 'ordinary-rejected'
        P.used+=1; normal+=1; P.gained+=int(d.get('gold') or 0); more=bool(d.get('hasMoreExtTaskPopup')); claim_cooldown('video #%s 普通领取'%iid)
        tier=0
        while more and tier<upgrade_limit:
            tok=P.token()
            if not tok:log(ICON['flag']+' 视频档位%s升级链因票池耗尽退出，已升%s档'%(iid,tier)); return 'token-pool-empty'
            ok,d=do_task('video',iid,True,tok,{'extraRewardsSid':int(time.time()*1000)})
            if not ok:log(ICON['flag']+' 视频档位%s升级链被服务端拒绝，主动退出升级链'%iid); break
            tier+=1; P.used+=1; P.gained+=int((d.get('extGold') if d.get('extGold') is not None else d.get('gold')) or 0); more=bool(d.get('hasMoreExtTaskPopup')); claim_cooldown('video #%s 升级领取 #%d'%(iid,tier))
            if not more:log(ICON['flag']+' 视频档位%s升级链完成，共%s档，服务端无更多升级'%(iid,tier)); break
        if more and tier>=upgrade_limit:log(ICON['flag']+' 视频档位%s升级达到安全上限%s档，主动退出升级链'%(iid,upgrade_limit))
    return '视频普通%s轮处理结束'%normal
def _ext_loop(P,tt,iid,extra=None,typev='video',spent=0):
    more=True; tier=0; limit=max(1,P.upgrade_max)
    while more and tier<limit:
        tok=P.token()
        if not tok:log(ICON['flag']+' %s档位%s升级链因票池耗尽退出，已升%s档'%(tt,iid,tier)); return 'token-pool-empty',spent
        ex=dict(extra or {}); ex['extraRewardsSid']=int(time.time()*1000)
        ok,d=do_task(tt,iid,True,tok,ex,typev=typev)
        if not ok:log(ICON['flag']+' %s档位%s升级链被服务端拒绝，主动退出升级链'%(tt,iid)); return 'ext-not-accepted',spent
        tier+=1; P.used+=1; spent+=1; P.gained+=int((d.get('extGold') if d.get('extGold') is not None else d.get('gold')) or 0); more=bool(d.get('hasMoreExtTaskPopup')); claim_cooldown('%s #%s 升级领取'%(tt,iid))
    if more:log(ICON['flag']+' %s档位%s升级达到安全上限%s档，主动退出升级链'%(tt,iid,limit)); return 'upgrade-safety-cap',spent
    log(ICON['flag']+' %s档位%s升级链完成，共%s档，服务端无更多升级'%(tt,iid,tier)); return 'chain-ended',spent
def run_lottery(P):
    j=h5('GET','/api/advert/earning/h5/task/info',{'taskType':'dailyLottery'}); info=j.get('data') or {}; log(ICON['dice']+' 每日抽奖｜剩余次数：%s%s'%(info.get('ulotterynums'),'（有免费机会）' if info.get('code')=='free' else '')); spent=0
    if str(info.get('ulotterynums'))=='0' or info.get('code') in (None,'none'):return 'already-exhausted'
    # 一直抽到服务端 ulotterynums=0 / code=none；免费次数优先，其余每次消耗一个新核销广告 token
    while True:
        nums=int(info.get('ulotterynums') or 0); mode=info.get('code')
        if nums<=0 or mode in (None,'none'):return 'exhausted-after:%d'%spent
        if mode=='free':ok,d=claim_ad('','free'); action='free'
        else:
            tok=P.token()
            if not tok:return 'token-pool-empty-after:%d'%spent
            ok,d=claim_ad(tok,'video'); action='ad'
        if not ok:return 'claim-rejected-after:%d'%spent
        spent+=1
        if action=='ad':P.used+=1
        P.gained+=int(d.get('gold') or 0); claim_cooldown('dailyLottery #%d %s'%(spent,action))
        j=h5('GET','/api/advert/earning/h5/task/info',{'taskType':'dailyLottery'}); info=j.get('data') or {}; log(ICON['dice']+' 抽奖后剩余次数：%s%s'%(info.get('ulotterynums'),'（还有免费机会）' if info.get('code')=='free' else ''))
def run_sign(P):
    j=h5('GET','/api/advert/earning/h5/task/info',{'taskType':'sign'}); info=j.get('data') or {}; arr=info.get('list') or []; today=int(info.get('todayOfCycle') or 1); target=next((x for x in arr if int(x.get('stage',-1))==today),None)
    if not target:return 'sign-item-not-found'
    iid=target.get('id'); log(ICON['sign']+' 签到｜今日是连续第%s天'%today)
    if target.get('status')!=4:
        b={'taskType':'sign','isExt':False,'isTest':False,'id':iid,'mergedAward':False,'token':'','rewardType':0,'kwflag':BASE['kwflag'],'uid':UID,'platform':'ip','_t':int(time.time()*1000)}; r=h5('POST','/api/advert/earning/h5/doTask',body=b); d=r.get('data') if isinstance(r.get('data'),dict) else {}; log((ICON['ok']+' 签到普通奖励：领取成功，已连续%s天'%d.get('conDay')) if r.get('code')==200 else (ICON['skip']+' 签到普通奖励：'+str(r.get('msg'))))
        if r.get('code')!=200:return 'ordinary-rejected'
        claim_cooldown('sign ordinary')
    why,spent=_ext_loop(P,'sign',iid,typev='sign'); return why
def run_listen(P):
    j=h5('GET','/api/advert/earning/h5/task/info',{'taskType':'listen'}); info=j.get('data') or {}; arr=info.get('list') or []; log(ICON['music']+' 听歌赚金币｜共%s个档位｜当前累计听歌时长：%s秒'%(len(arr),info.get('listenTime','?')))
    claimed=0; upgrade_ids=[]
    for it in arr:
        iid=it.get('id'); status=it.get('status')
        if str(status)=='4':continue
        if str(status)=='2':
            rr=listen_report(iid)
            if rr.get('code')!=200:log(ICON['fail']+' 听歌时长上报失败｜第%s档：%s'%(iid,rr.get('msg'))); break
            dd=rr.get('data') or {}; log(ICON['ok']+' 听歌时长上报成功｜第%s档｜累计：%s秒'%(iid,dd.get('listenTime','?'))); time.sleep(random.uniform(2.0,3.5))
        b={'taskType':'listen','id':iid,'type':'listen','token':'','rewardType':0,'isTest':False,'isExt':False,'kwflag':BASE['kwflag'],'uid':UID,'platform':'ip','_t':int(time.time()*1000)}
        r=h5('POST','/api/advert/earning/h5/doTask',body=b); d=r.get('data') if isinstance(r.get('data'),dict) else {}; ok=r.get('code')==200
        if ok:
            claimed+=1; g=int(d.get('gold') or 0); P.gained+=g; log(ICON['ok']+' 听歌普通奖励｜第%s档｜金币+%s'%(iid,g)); more=bool(d.get('hasMoreExtTaskPopup')); claim_cooldown('listen #%s 普通领取'%iid)
            if more or it.get('hasMoreExtTaskPopup'):upgrade_ids.append(iid)
        else:log(ICON['skip']+' 听歌第%s档暂不可领：%s'%(iid,r.get('msg')))
    log(ICON['music']+' 听歌普通奖励｜本次新领%s档'%claimed)
    for iid in upgrade_ids:
        why,spent=_ext_loop(P,'listen',iid,typev='listen')
        if why=='token-pool-empty':break
    return '听歌完成：普通新领%s档'%claimed
def run_dine(P):
    j=h5('GET','/api/advert/earning/h5/task/info',{'taskType':'dineEarnMoney'}); info=j.get('data') or {}; log(ICON['food']+' 吃饭赚金币｜当前餐点：%s｜下一餐倒计时：%s秒'%(info.get('currentMealName') or '暂无','?' if info.get('nextRemainSeconds') is None else info.get('nextRemainSeconds')))
    groups=[('dineCheckIn',info.get('list') or []),('conDine',info.get('conRewardTaskItems') or [])]; claimed=0; madeup=0; upgrade_ids=[]; unavailable=0
    for sub,arr in groups:
        for it in arr:
            iid=it.get('id'); st=str(it.get('status')); label=(it.get('mealName') or ('连续吃饭第%s天'%iid)); base={'taskType':'dineEarnMoney','subTaskType':sub,'id':iid,'rewardType':0,'isTest':False,'isExt':False,'kwflag':BASE['kwflag'],'uid':UID,'platform':'ip','_t':int(time.time()*1000)}
            if st=='4':continue
            if st=='2':unavailable+=1; continue
            tok=''
            if st=='5':
                # 错过饭点：看广告补领，先取票核销，再把 token 交给 H5 领饭补
                tok=P.token()
                if not tok:log(ICON['skip']+' 吃饭补领｜%s：广告票暂不可用，跳过'%label); return '取票通道暂无可用广告'
                base.update({'token':tok,'type':'video'})
            elif st=='3':base.update({'token':''})
            else:log(ICON['skip']+' 吃饭｜%s：未识别状态%s，跳过'%(label,st)); continue
            r=h5('POST','/api/advert/earning/h5/doTask',body=base); d=r.get('data') if isinstance(r.get('data'),dict) else {}; ok=r.get('code')==200; _ad_result(ok,r.get('msg')) if st=='5' else None
            if ok:
                g=int(d.get('gold') or 0); P.gained+=g; claimed+=1
                if st=='5':madeup+=1; P.used+=1; log(ICON['ok']+' 吃饭补领成功｜%s｜金币+%s'%(label,g))
                else:log(ICON['ok']+' 吃饭普通奖励｜%s｜金币+%s'%(label,g))
                if d.get('hasMoreExtTaskPopup'):upgrade_ids.append((sub,iid))
                claim_cooldown('dine #%s %s'%(iid,sub))
            else:log(ICON['fail']+' 吃饭领取失败｜%s：%s'%(label,r.get('msg')))
    log(ICON['food']+' 吃饭赚金币｜本次新领%s次（其中补领%s次）｜未到时间%s项'%(claimed,madeup,unavailable))
    for sub,iid in upgrade_ids:
        why,spent=_ext_loop(P,'dineEarnMoney',iid,{'subTaskType':sub},typev='video')
        if why=='token-pool-empty':break
    return '吃饭完成：新领%s次，补领%s次'%(claimed,madeup)
def run_cards(P):
    j=h5('GET','/api/advert/earning/h5/task/info',{'taskType':'turnCardTwo'}); info=j.get('data') or {}; finished=(not info) or str(info.get('finishStatus')) in ('1','4') or bool(info.get('finishTime'))
    log(ICON['card']+' 翻卡｜'+('已完成' if finished else '待翻牌'))
    if finished:return 'already-finished'
    for step in ('ones','tens','hundreds'):
        tok=P.token()
        if not tok:return 'token-pool-empty'
        ok,d=do_task('turnCardTwo',step,False,tok)
        if not ok:return 'flip-rejected:'+step
        P.used+=1; claim_cooldown('turnCard '+step)
    ok,d=do_task('turnCardTwo','getAward',False,'')
    if not ok:return 'getAward-rejected'
    g=d.get('gold') or d.get('obtain') or 0
    try:P.gained+=int(g)
    except:pass
    return 'awarded'
def run_floatBox(P):
    # 悬浮宝箱：普通开箱不需要广告 token；领取后立即产生一次广告加码机会，冷却约300秒
    now=int(time.time()*1000); b={'isTest':False,'taskType':'floatBox','id':0,'rewardType':0,'kwflag':BASE['kwflag'],'uid':UID,'platform':'ip','_t':now}
    r=h5('POST','/api/advert/earning/h5/doTask',body=b); d=r.get('data') if isinstance(r.get('data'),dict) else {}
    ok=r.get('code')==200; log((ICON['ok']+' 开宝箱：金币+%s'%d.get('gold')+('，下次冷却%s秒'%d.get('countDown') if d.get('countDown') else '')) if ok else (ICON['skip']+' 开宝箱：'+str(r.get('msg'))))
    if not ok:return 'cooling-or-unavailable'
    P.gained+=int(d.get('gold') or 0); claim_cooldown('floatBox 普通开箱')
    tok=P.token()
    if not tok:return 'ordinary-claimed; token-pool-empty'
    sid=r.get('curTime') or int(time.time()*1000); eb={'isTest':False,'id':0,'token':tok,'isExt':True,'taskType':'floatBox','extraRewardsSid':sid,'rewardType':0,'kwflag':BASE['kwflag'],'uid':UID,'platform':'ip','_t':int(time.time()*1000)}
    e=h5('POST','/api/advert/earning/h5/doTask',body=eb); ed=e.get('data') if isinstance(e.get('data'),dict) else {}; eok=e.get('code')==200; log((ICON['ok']+' 开宝箱广告加码：金币+%s'%ed.get('extGold')+('，下次冷却%s秒'%ed.get('countDown') if ed.get('countDown') else '')) if eok else (ICON['fail']+' 开宝箱广告加码失败：'+str(e.get('msg'))))
    if not eok:return 'ordinary-claimed; ext-rejected'
    P.used+=1; P.gained+=int(ed.get('extGold') or 0); claim_cooldown('floatBox 广告加码'); return 'claimed'
def run_tree(P=None):
    # 摇钱树：独立 H5 签名域，纯 HTTP HMAC-SHA256；会话来自本地私有文件
    tsf=os.environ.get('BD_TREE_SESSION_FILE',os.path.join(ROOT,'bodian_tree_session.json'))
    if not os.path.exists(tsf): log(ICON['skip']+' 摇钱树：当前账号尚未抓取游戏会话，跳过'); return '当前账号无摇钱树会话'
    sys.path[:0]=[os.path.join(ROOT,'附带脚本'),HERE]; import _tree_pure_client as tc
    if str((tc.st or {}).get('session',{}).get('uid',''))!=UID: log(ICON['skip']+' 摇钱树：游戏会话与当前登录账号不一致，跳过'); return '摇钱树会话账号不匹配'
    try:
        assets=tc.signed_call('Assets',{}); water0=next((x.get('assetNum') for x in assets.get('assets',[]) if x.get('assetId')=='837'),'?'); log(ICON['music']+' 摇钱树｜当前水滴：'+str(water0))
        # 每周签到：SignIn 请求体就是 SignInState 返回的当日签到对象；type=0 才未签，type=1 已签则跳过
        try:
            si=tc.signed_call('SignInState',{}); wd=int(datetime.datetime.now().isoweekday()); day=next((x for x in si.get('signInS',[]) if int(x.get('weekDay',-1))==wd),None)
            if day and int(day.get('type',0))==0:
                sr=tc.signed_call('SignIn',{'type':1,'weekDay':wd,'rewardId':day.get('poolInfo',{}).get('rewardId'),'ad':None})
                if isinstance(sr,dict) and sr.get('code') is None: log(ICON['ok']+' 摇钱树每日签到：领取成功'); claim_cooldown('摇钱树每日签到')
                else: log(ICON['skip']+' 摇钱树每日签到未成功：'+str(sr)[:100])
            else: log(ICON['skip']+' 摇钱树每日签到：今日已完成')
        except Exception as e: log(ICON['warn']+' 摇钱树签到跳过：'+str(e)[:100])
        s=tc.signed_call('StageGet',{})
        if isinstance(s,dict) and s.get('code')==2102: log(ICON['skip']+' 摇钱树阶段奖励：暂无可领')
        elif isinstance(s,dict) and s.get('getStageIds'): log(ICON['ok']+' 摇钱树阶段奖励：已领取阶段'+str(s.get('getStageIds'))+'，水滴+'+str(s.get('waterCnt','?'))); claim_cooldown('摇钱树阶段奖励')
        else: log(ICON['warn']+' 摇钱树阶段奖励：'+str(s)[:100])
        batch=max(1,int(os.environ.get('BD_TREE_WATER_BATCH','100'))); max_steps=max(1,int(os.environ.get('BD_TREE_WATER_MAX','500'))); done=0; tree=None; steps=0; claimed_stage=[]
        while steps<max_steps:
            av=tc.assets(); avail=int(av.get('837') or 0)
            if avail<=0:
                sg=tc.signed_call('StageGet',{}); got=(sg.get('getStageIds') if isinstance(sg,dict) else None)
                if got:
                    claimed_stage+=got; log(ICON['ok']+' 摇钱树阶段奖励：达标领取'+str(got)); continue
                break
            amount=min(batch,avail); tk=tc.signed_call('Ticket',{})
            if not isinstance(tk,dict) or not tk.get('tid'): log(ICON['warn']+' 摇钱树取浇水票据失败'); break
            r=tc.signed_call('WateringSelf',{'tid':tk['tid'],'water_every':amount,'novice_guide':0,'logic_version':2})
            if not isinstance(r,dict) or 'waterUseCnt' not in r: log(ICON['skip']+' 摇钱树浇水未成功：'+str(r)[:100]); break
            used=int(r.get('waterUseCnt') or 0)
            if used<=0: break
            steps+=1; done+=used; tree=r.get('treeLevel') or {}
            if steps==1 or steps%10==0 or used<amount: log(ICON['ok']+' 摇钱树浇水｜第%s批｜等级：%s｜当前水量：%s｜本轮累计消耗：%s滴｜阶段累计：%s'%(steps,tree.get('level'),tree.get('levelWater'),done,(r.get('stage') or {}).get('waterCnt')))
            if steps<max_steps: time.sleep(random.uniform(1.2,2.0))
        if tree:
            log(ICON['ok']+' 摇钱树浇水完成｜共%s批｜消耗%s滴水｜等级：%s｜阶段奖励：%s'%(steps,done,tree.get('level'),claimed_stage or '无新增'))
        else:
            log(ICON['skip']+' 摇钱树当前没有可浇的水滴')
        b=tc.signed_call('WaterPoolGet',{'getType':1,'logicVersion':2})
        if isinstance(b,dict) and b.get('code')==2053: log(ICON['skip']+' 摇钱树水面池：浇水周期未完成，暂不领取')
        elif isinstance(b,dict) and b.get('waterCnt') is not None: log(ICON['ok']+' 摇钱树水面池：领取水滴+'+str(b.get('waterCnt')))
        else: log(ICON['skip']+' 摇钱树水面池：'+str(b)[:100])
        ad_done=0; ad_cap=int(os.environ.get('BD_TREE_AD_MAX','3'))
        if P is not None:
            for i in range(ad_cap):
                tok=P.token()
                if not tok: log(ICON['skip']+' 摇钱树看广告得水：当前无可用广告凭证'); break
                wr=tc.water_ad(tok,'50110502'); wc=wr.get('code') if isinstance(wr,dict) else None
                if wc==0:
                    rw=(((wr.get('data') or {}).get('pool') or {}).get('rewardCount') or '?'); ad_done+=1; log(ICON['ok']+' 摇钱树看广告得水：水滴+%s（本轮第%s次）'%(rw,ad_done)); claim_cooldown('摇钱树WaterAd')
                elif wc==2081: log(ICON['flag']+' 摇钱树看广告得水：今日额度已满，主动停止'); break
                else: log(ICON['warn']+' 摇钱树看广告得水未成功：'+str(wr.get('message') if isinstance(wr,dict) else wr)[:100]); _ad_result(False,'广告'); break
        a=tc.signed_call('Assets',{}); water1=next((x.get('assetNum') for x in a.get('assets',[]) if x.get('assetId')=='837'),'?'); log(ICON['chart']+' 摇钱树收工｜浇水%s批｜广告得水%s次｜水滴：%s→%s'%(steps,ad_done,water0,water1)); return '摇钱树完成，浇水%s次，广告得水%s次'%(done,ad_done)
    except Exception as e: log(ICON['warn']+' 摇钱树执行异常：'+str(e)[:120]); return '摇钱树异常'
def main():
    P=Pool(); bal0,_=state(); banner('波点音乐 · 纯 HTTP 全自动金币任务'); log(ICON['rocket']+' 启动｜账户余额：%s｜取票通道：%s个｜普通任务上限：%s轮｜单链升级上限：%s档'%(bal0,len(P.items),P.per_family,P.upgrade_max)); results={}
    order=os.environ.get('BD_TASKS','sign,floatBox,video,turnCard,listen,dine,lottery,gameTree').split(',')
    runners={'sign':run_sign,'floatBox':run_floatBox,'video':run_video,'turnCard':run_cards,'listen':run_listen,'dine':run_dine,'lottery':run_lottery,'gameTree':run_tree}
    cn_names={'sign':'签到','floatBox':'开宝箱得金币','video':'看视频拆红包','turnCard':'翻卡','listen':'听歌赚金币','dine':'吃饭赚金币','lottery':'每日抽奖'}; task_icons={'sign':ICON['sign'],'floatBox':ICON['box'],'video':ICON['ad'],'turnCard':ICON['card'],'listen':ICON['music'],'dine':ICON['food'],'lottery':ICON['dice']}
    # 严格单线程：每个任务完整结束后才进入下一个，杜绝并发请求与令牌浪费
    max_runtime=int(os.environ.get('BD_MAX_RUNTIME','3900')); started=time.time()
    for name in order:
        name=name.strip()
        if not name:continue
        fn=runners.get(name); ico=task_icons.get(name,ICON['task']); cn=cn_names.get(name,name)
        if not fn:results[name]='unknown-task'; log(ico+' '+cn+' 处理结束 ➜ 未知任务'); continue
        if max_runtime>0 and time.time()-started>=max_runtime:
            results[name]='已跳过：本轮计划运行时间已到'; log(ico+' '+cn+' 未开始 ➜ 本轮计划时间已到'); continue
        log(''); log(N_LINE); log(ico+' '+cn+' 开始处理')
        try:res=fn(P)
        except Exception as e:res='error:'+repr(e)
        results[name]=res; log(ico+' '+cn+' 处理结束 ➜ '+str(res))
    bal1,_=state(); log(''); log(N_HEAVY); log(ICON['party']+' 任务汇总'); its=list(results.items())
    for i,(k,v) in enumerate(its):
        log(('   └─ ' if i==len(its)-1 else '   ├─ ')+task_icons.get(k,ICON['task'])+' '+cn_names.get(k,k)+'：'+str(v))
    log(N_LINE); log(ICON['chart']+' 收工｜广告成功=%d次 账户余额：%s→%s 净增金币：%s'%(P.used,bal0,bal1,(bal1-bal0) if isinstance(bal0,int) and isinstance(bal1,int) else '未知')); log(N_HEAVY); return 0
if __name__=='__main__':sys.exit(main())

