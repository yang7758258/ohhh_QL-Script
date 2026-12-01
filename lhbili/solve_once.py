# -*- coding: utf-8 -*-
"""
solge_once.py —— 滑块求解桥接（供 longhu_signin.js 调用）

上游算法原样来自 CheerfulChen/longfor-sign（MIT），未做修改：
    captcha_support/{decode_o_string,restore_correct,image_recognition_v2,
                     trajectory_enhanced,ac_encoder_full}.py
    captcha.py

本文件只做一件事：把 solve() 包成「打印一行 CAPTCHA_TOKEN=xxx」给 Node 读。
失败打印 CAPTCHA_TOKEN=NONE，永不抛异常（避免打断签到主流程）。

用法：
    python solve_once.py [备注]
    环境变量 longhu_python 可指定解释器
"""
import os
import sys
import logging

HERE = os.path.dirname(os.path.abspath(__file__))
PARENT = os.path.dirname(HERE)
if PARENT not in sys.path:
    sys.path.insert(0, PARENT)

logging.basicConfig(level=logging.WARNING, format='    %(message)s')

UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 27_3 like Mac OS X) '
      'AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 '
      'MicroMessenger/8.0.80(0x18005030) NetType/WIFI Language/zh_CN '
      'miniProgram/wx50282644351869da')

# 部分精简版 python 缺 ssl 证书链，兜底降级
try:
    import ssl
    ssl._create_default_https_context = ssl._create_unverified_context
except Exception:
    pass


def main():
    tag = sys.argv[1] if len(sys.argv) > 1 else ''
    if tag:
        print('    解滑块：%s' % tag)
    try:
        from lhbili import captcha
    except Exception as e:
        print('    滑块模块导入失败：%s: %s' % (type(e).__name__, e))
        print('CAPTCHA_TOKEN=NONE')
        return 1
    try:
        token = captcha.solve(UA, False)
    except Exception as e:
        print('    解滑块异常：%s: %s' % (type(e).__name__, e))
        print('CAPTCHA_TOKEN=NONE')
        return 1
    if token:
        print('CAPTCHA_TOKEN=%s' % token)
        return 0
    print('CAPTCHA_TOKEN=NONE')
    return 1


if __name__ == '__main__':
    sys.exit(main())
