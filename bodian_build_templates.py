#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# -------------------------------------------------------------------------
#  项目名称：波点音乐（TME 取票 / 核销模板生成器）
#  脚本文件：bodian_build_templates.py
#  更新说明：
#    2026-12-19  Mist  仓库首发：从本人设备被动抓包 JSONL 离线生成模板
# -------------------------------------------------------------------------
#  Author : Mist
#  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
# -------------------------------------------------------------------------
#  new Env('波点音乐（模板生成器）');   # 一次性本地工具，不建定时任务
# -------------------------------------------------------------------------
#
#  输入：Frida native probe 抓到的 .jsonl（每条含 REQ.body_b64）
#  输出：bodian_mint_templates.json、bodian_report_template.bin
#  特性：纯本地离线解析，不联网，不内置任何账号或设备凭证
#
#  用法：python bodian_build_templates.py --capture my.jsonl --out-dir ./private
import argparse,base64,gzip,json,os,sys,urllib.parse

def pv(b,i):
    v=s=0
    while True:
        c=b[i]; i+=1; v|=(c&127)<<s
        if c<128:return v,i
        s+=7
def parse(b):
    out=[]; i=0
    while i<len(b):
        tag,i=pv(b,i); fn=tag>>3; wt=tag&7
        if wt==0:v,i=pv(b,i)
        elif wt==2:ln,i=pv(b,i); v=b[i:i+ln]; i+=ln
        elif wt==1:v=b[i:i+8]; i+=8
        elif wt==5:v=b[i:i+4]; i+=4
        else:raise ValueError('unsupported wire type %s'%wt)
        out.append((fn,wt,v))
    return out
def channel_of(raw):
    b=gzip.decompress(raw) if raw[:2]==b'\x1f\x8b' else raw
    if len(b)<100:return None,b
    fs=parse(b); f12=[v for fn,wt,v in fs if fn==12 and wt==2]
    if not f12:return None,b
    return next((v for fn,wt,v in parse(f12[0]) if fn==1 and wt==0),None),b
def main():
    ap=argparse.ArgumentParser(description='从本人设备Frida原生抓包生成波点模板')
    ap.add_argument('--capture',required=True,help='native probe输出的.jsonl文件')
    ap.add_argument('--out-dir',default='.',help='模板输出目录')
    args=ap.parse_args(); os.makedirs(args.out_dir,exist_ok=True)
    chans={}; reports=[]; total=0
    with open(args.capture,encoding='utf-8',errors='replace') as f:
        for line in f:
            try:e=json.loads(line)
            except:continue
            if e.get('T')!='REQ':continue
            u=urllib.parse.urlsplit(e.get('url','')); total+=1; raw=base64.b64decode(e.get('body_b64') or '')
            if u.netloc=='tmeadcomm.y.qq.com' and u.path=='/maproxy/getPbCompressAd':
                try:ch,pb=channel_of(raw)
                except Exception:continue
                if ch is not None and len(pb)>1000:chans[str(ch)]=base64.b64encode(pb).decode()
            elif u.netloc=='tmeadcomm.y.qq.com' and u.path=='/mareportbatch/reportPb' and b'expose' in raw:
                try:parse(raw); reports.append(raw)
                except:pass
    if not chans:raise SystemExit('未找到有效 getPbCompressAd 模板。请让App在已挂钩状态下实际加载奖励广告后重试。')
    if not reports:raise SystemExit('未找到 expose 类型的 reportPb。请让广告真实曝光/观看后重试。')
    order=['500404','500403','501102','501104','500914','500915','500603','500602']
    packed={k:chans[k] for k in order if k in chans}
    for k in sorted(chans):
        if k not in packed:packed[k]=chans[k]
    json.dump(packed,open(os.path.join(args.out_dir,'bodian_mint_templates.json'),'w',encoding='utf-8'))
    open(os.path.join(args.out_dir,'bodian_report_template.bin'),'wb').write(reports[0])
    print('扫描REQ：%d，生成取票频道：%s，核销模板字节：%d'%(total,','.join(packed),len(reports[0])))
    print('请仅将输出文件保存在自己的私有目录，不要公开或共享。')
if __name__=='__main__':main()