#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# -------------------------------------------------------------------------
#  项目名称：波点音乐（Cookie 直填入口 · 推荐用法）
#  脚本文件：bodian_cookie_entry.py
#  更新说明：
#    2026-12-19  Mist  仓库首发：只需一条 BD_COOKIE 即可运行，自动构造会话并调主脚本
# -------------------------------------------------------------------------
#  Author : Mist
#  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
# -------------------------------------------------------------------------
#  cron "15 8 * * *" bodian_cookie_entry.py
#  new Env('波点音乐');
# -------------------------------------------------------------------------
#
#  【用法】
#    单账号：环境变量 BD_COOKIE = 本人波点音乐 App 的完整 Cookie
#    多账号：环境变量 BD_COOKIES，每行「备注|完整Cookie」
#    青龙任务：task bodian_cookie_entry.py
#
#  【依赖文件】
#    bodian_device_profile.json   设备协议模板（随仓库提供，含伪设备指纹，不含账号凭据）
#    bodian_music_daily.py        实际执行体，由本脚本以子进程调用
#
#  【可选】BD_ACCOUNT_GAP_MIN / BD_ACCOUNT_GAP_MAX  多账号间隔（默认 60 / 180 秒）
import os,sys,json,time,tempfile,random,subprocess
ROOT=os.path.dirname(os.path.abspath(__file__)); HERE=ROOT
def parse_cookie(raw):
    ck={}
    for p in raw.strip().strip(';').split(';'):
        if '=' in p:
            k,v=p.split('=',1); ck[k.strip()]=v.strip()
    uid=ck.get('uid',''); tok=ck.get('token') or ck.get('h5_token') or ck.get('token'.upper()) or ''
    if isinstance(tok,str) and len(tok)==0:tok=''.join(chr(c) if 32<=ord(c)<127 and c not in '%' else '' for c in (ck.get('token') or ''))
    if not uid or not tok:raise ValueError('Cookie缺少uid或token')
    return uid,tok
def main():
    prof=json.load(open(os.path.join(ROOT,'bodian_device_profile.json'),encoding='utf-8'))
    raw=os.environ.get('BD_COOKIE','').strip(); items=[]
    if raw:items=[('账号1',raw)]
    multi=os.environ.get('BD_COOKIES','').strip()
    if multi:
        for i,line in enumerate(multi.splitlines(),1):
            line=line.strip()
            if not line or line.startswith('#'):continue
            if '|' in line:alias,c=line.split('|',1)
            else:alias='账号%d'%i; c=line
            items.append((alias.strip(),c.strip()))
    if not items:print('未找到环境变量 BD_COOKIE。请在青龙环境变量中添加：BD_COOKIE=完整Cookie；多账号用 BD_COOKIES，每行 备注|完整Cookie');return 2
    if not items:print('没有可运行账号');return 2
    for idx,(alias,cookie) in enumerate(items):
        try:uid,tok=parse_cookie(cookie)
        except Exception as e:print('跳过',alias,e);continue
        print('\n'+'═'*34+'\n🎯 运行账号：%s (Cookie自动建会话)\n'%alias+'═'*34,flush=True)
        tpl={'taskType':'floatBox','id':0,'type':'video','token':'','rewardType':0,'isTest':False,'isExt':False,'kwflag':prof.get('kwflag',''),'uid':int(uid) if uid.isdigit() else uid,'platform':'ip','_t':int(time.time()*1000)}
        fd,path=tempfile.mkstemp(prefix='bd_cookie_session_',suffix='.json'); os.close(fd)
        try:
            json.dump({'uid':uid,'h5_token':tok,'payload':prof['h5_payload'],'claim_template':tpl},open(path,'w',encoding='utf-8'),ensure_ascii=False)
            env=os.environ.copy(); env['BD_SESSION_FILE']=path; env['BD_CID_STATIC']=json.dumps(prof['cid_static'],ensure_ascii=False); env['BD_CID_SALT']=prof['cid_salt']; env['BD_H5_PAYLOAD']=prof['h5_payload']; env['BD_UID']=uid; env['BD_H5_TOKEN']=tok; env['BD_KWFLAG']=prof.get('kwflag','')
            rc=subprocess.run([sys.executable,'-I',os.path.join(ROOT,'bodian_music_daily.py')],env=env).returncode
            print('账号%s运行退出码：%s'%(alias,rc),flush=True)
        finally:
            try:os.remove(path)
            except OSError:pass
        if idx+1<len(items):
            gap=random.uniform(float(os.environ.get('BD_ACCOUNT_GAP_MIN','60')),float(os.environ.get('BD_ACCOUNT_GAP_MAX','180')));print('😴 账号间冷却 %.1f秒'%gap,flush=True);time.sleep(gap)
    return 0
if __name__=='__main__':sys.exit(main())