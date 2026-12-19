#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# -------------------------------------------------------------------------
#  项目名称：波点音乐（多账号串行入口）
#  脚本文件：bodian_multi_account.py
#  更新说明：
#    2026-12-18  Mist  多账号串行：每账号独立临时会话、独立子进程、账号间随机冷却
#    2026-12-19  Mist  仓库首发：补 new Env 供青龙显示名称（不建定时任务，避免与主脚本重复跑）
# -------------------------------------------------------------------------
#  Author : Mist
#  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
# -------------------------------------------------------------------------
#  new Env('波点音乐（多账号）');   # 辅助入口，不建定时任务
# -------------------------------------------------------------------------
#
#  用法：python3 bodian_multi_account.py
#  配置：把 bodian_accounts.example.json 复制成 bodian_accounts.json，
#        每项填 {alias, uid, token, payload, kwflag, tree_session(可选)}
#        也可用环境变量 BD_ACCOUNTS 直接给 JSON 数组。
#  间隔：BD_ACCOUNT_GAP_MIN / BD_ACCOUNT_GAP_MAX（默认 60 / 180 秒）
import os,sys,io,json,time,random,subprocess,tempfile,shutil
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.environ.get('BD_DATA_DIR') or (os.path.dirname(HERE) if os.path.basename(HERE)=='主脚本' else HERE)
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8',errors='replace',line_buffering=True)
def load_accounts():
    raw=os.environ.get('BD_ACCOUNTS','').strip()
    if raw:return json.loads(raw)
    p=os.environ.get('BD_ACCOUNTS_FILE',os.path.join(ROOT,'bodian_accounts.json'))
    if not os.path.exists(p):
        print('❌ 找不到账号配置：%s'%p)
        print('   把 bodian_accounts.example.json 复制成 bodian_accounts.json 再填自己的账号；')
        print('   或用环境变量 BD_ACCOUNTS 直接给 JSON 数组。')
        raise SystemExit(2)
    return json.load(open(p,encoding='utf-8'))
def main():
    accounts=load_accounts(); gapmin=float(os.environ.get('BD_ACCOUNT_GAP_MIN','60')); gapmax=float(os.environ.get('BD_ACCOUNT_GAP_MAX','180')); runtmp=tempfile.mkdtemp(prefix='bd_accounts_'); results=[]
    try:
        for i,a in enumerate(accounts,1):
            alias=str(a.get('alias') or ('账号%d'%i)); uid=str(a.get('uid','')); token=str(a.get('token') or a.get('h5_token') or ''); payload=str(a.get('payload') or ''); kwflag=str(a.get('kwflag') or '')
            print('\n'+'═'*34+'\n🎯 开始账号 %d/%d：%s\n'%(i,len(accounts),alias)+'═'*34,flush=True)
            if not uid or not token or not payload: print('⏭️ 跳过：缺少 uid/token/payload'); results.append((alias,'配置不完整')); continue
            tpl={'taskType':'floatBox','id':0,'type':'video','token':'','rewardType':0,'isTest':False,'isExt':False,'kwflag':kwflag,'uid':int(uid) if uid.isdigit() else uid,'platform':'ip','_t':int(time.time()*1000)}
            sf=os.path.join(runtmp,'session_%d.json'%i); json.dump({'uid':uid,'h5_token':token,'payload':payload,'claim_template':tpl},open(sf,'w',encoding='utf-8'),ensure_ascii=False)
            env=os.environ.copy(); env.update({'BD_SESSION_FILE':sf,'BD_UID':uid,'BD_H5_TOKEN':token,'BD_H5_PAYLOAD':payload,'BD_KWFLAG':kwflag}); env['BD_TREE_SESSION_FILE']=str(a.get('tree_session') or os.path.join(runtmp,'no_tree_%d.json'%i))
            rc=subprocess.run([sys.executable,'-I',os.path.join(HERE,'bodian_music_daily.py')],env=env).returncode; results.append((alias,'正常结束' if rc==0 else '退出码%d'%rc))
            if i<len(accounts):
                gap=random.uniform(gapmin,gapmax); print('\n😴 账号间冷却 %.1f秒，避免同设备同出口连轴转…'%gap,flush=True); time.sleep(gap)
    finally:
        shutil.rmtree(runtmp,ignore_errors=True)
    print('\n'+'━'*34+'\n🎉 多账号汇总',flush=True)
    for i,(a,r) in enumerate(results): print(('   └─ ' if i==len(results)-1 else '   ├─ ')+a+'：'+r)
    return 0
if __name__=='__main__':sys.exit(main())
