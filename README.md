<div align="center">

# 青龙脚本合集

**面向青龙面板的签到 · 任务 · 抽奖自动化脚本库**

微信小程序签到 · App 会员任务 · 积分与红包 · 多账号并发 · 推送通知 · 优先零第三方依赖

[![Stars](https://img.shields.io/github/stars/yang7758258/ohhh_QL-Script?style=flat-square&logo=github&label=Stars)](https://github.com/yang7758258/ohhh_QL-Script)
[![Forks](https://img.shields.io/github/forks/yang7758258/ohhh_QL-Script?style=flat-square&logo=github&label=Forks)](https://github.com/yang7758258/ohhh_QL-Script/fork)
[![最近提交](https://img.shields.io/github/last-commit/yang7758258/ohhh_QL-Script?style=flat-square&label=最近提交)](https://github.com/yang7758258/ohhh_QL-Script/commits/main)
[![仓库大小](https://img.shields.io/github/repo-size/yang7758258/ohhh_QL-Script?style=flat-square&label=仓库大小)](https://github.com/yang7758258/ohhh_QL-Script)
[![收录](https://img.shields.io/badge/收录-69%20项-2ea44f?style=flat-square)](#四全部脚本)
[![运行环境](https://img.shields.io/badge/运行环境-青龙面板-2496ED?style=flat-square)](https://github.com/whyour/qinglong)

[**目录**](#目录) · [**快速开始**](#五快速开始青龙面板) · [**环境变量速查**](#六环境变量速查) · [**更新说明**](#七更新说明) · [**常见问题**](#八常见问题) · [**全部脚本**](#四全部脚本) · [**问题反馈**](https://github.com/yang7758258/ohhh_QL-Script/issues)

</div>

> 脚本仅供个人学习与技术研究，仅用于自己有权操作的账号。所有凭据只在你自己的青龙里，仓库不收集任何账号信息。

### 目录

| 章节 | 内容 |
| :--- | :--- |
| [一、按需求找脚本](#一按需求找脚本) | 按品类找：运营商 / 电商 / 食品 / 家电 / 会员 / 短视频 |
| [二、能做什么](#二能做什么) | 能力总览（签到、抽奖、多账号、风控、推送） |
| [三、三步跑起来](#三三步跑起来) | 拉库 → 填变量 → 建任务 的流程图 |
| [四、全部脚本](#四全部脚本) | 69 项完整清单（脚本 / 文档 / 工具） |
| [五、快速开始](#五快速开始青龙面板) | 青龙面板拉库命令与常见坑 |
| [六、环境变量速查](#六环境变量速查) | 21 个项目的变量全表（折叠） |
| [七、更新说明](#七更新说明) | 按日期倒序的变更日志 |
| [八、常见问题](#八常见问题) | 拉库 / 推送 / 失效排查 |
| [九、声明](#九声明) | 免责与联系方式 |

---

## 一、按需求找脚本

| 分类 | 项目 | 每天能拿到什么 |
| :--- | :--- | :--- |
| 🛰️ **运营商 · 出行** | [中国联通](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/unicom_signin.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0.md)）/ [南方航空](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/csair_signin.js) / [顺丰速运+](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/sf_qinglong.js) / [哈啰出行](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/hellobike_welfare.js) | 话费红包、积分、里程、快递权益与骑行积分 |
| 🛍️ **电商 · 商城** | [OPPO 商城](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/oppo_store_daily.js)（[取 CK 工具](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-OPPO%E5%8F%96CK%E5%B7%A5%E5%85%B7.md)）/ [名创优品 MINISO](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/miniso_signin.js) / [龙湖天街](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/longhu_signin.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%BE%99%E6%B9%96%E5%A4%A9%E8%A1%97%E7%AD%BE%E5%88%B0.md)）  / [淘宝闪购](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/shangou_daily.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%B7%98%E5%AE%9D%E9%97%AA%E8%B4%AD%E7%AD%BE%E5%88%B0.md)） | mini 币、珑珠成长值、商城券与抽奖机会 |
| 🍜 **食品 · 饮料** | [活力伊利](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/yili_daily.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E4%BC%8A%E5%88%A9%E7%AD%BE%E5%88%B0.md)）/ [麦斯威尔](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/mswefls.js) / [海天美味馆](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/htmwg.js) / [健达福利社](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/jdfls.js) / [雀巢](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/qchyjlb.js) / [日清体验馆](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/rqtyg.js) / [爷爷不泡茶](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/yybpc.js) / [仰韶](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/yshyjlb.js) / [毛铺草本荟](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/mpcbh.js) / [麦门认证机](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/maimen_signin.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%BA%A6%E9%97%A8%E8%AE%A4%E8%AF%81%E6%9C%BA%E7%AD%BE%E5%88%B0.md)） | 0 元抽奖、积分兑换、试饮试吃名额 |
| 🏠 **家电 · 家居** | [小天鹅](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/xiaotiane_daily.js) / [顾家家居](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/gjjj.js)  / [欧普照明](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/opple_daily.py)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%AC%A7%E6%99%AE%E7%85%A7%E6%98%8E%E7%AD%BE%E5%88%B0.md)） | 鹅仔养成与数字头像、家居积分 |
| ☁️ **云服务** | [雨云](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/rainyun_signin.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%9B%A8%E4%BA%91%E7%AD%BE%E5%88%B0.md)） | 每日签到 +500 积分与抽奖券 |
| 🎫 **会员 · 权益** | [Keep 奖牌](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/keep.js) / [好奇车生活](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/hqcsh.js) / [富士 instax](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/fsinstax.js) / [Zippo 芝宝](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/zippo.js)  / [酷狗概念版](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/kugou_concept_daily.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%85%B7%E7%8B%97%E6%A6%82%E5%BF%B5%E7%89%88%E7%AD%BE%E5%88%B0.md)）  / [绿地尊享会](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/lvdi_zunxiang_signin.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E7%BB%BF%E5%9C%B0%E5%B0%8A%E4%BA%AB%E7%AD%BE%E5%88%B0.md)） | 奖牌、积分、抽奖与实物兑换 |
| 🎵 **音乐 · 泛娱乐** | [波点音乐](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/bodian_music_daily.py)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E7%AD%BE%E5%88%B0.md)） | 签到 + 悬浮宝箱 + 视频拆红包 + 听歌 + 吃饭 + 每日抽奖 + 摇钱树水滴 |
| 📱 **短视频 · 内容** | [快手极速版](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/ks_nebula_daily.js)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E5%BF%AB%E6%89%8B%E6%9E%81%E9%80%9F%E7%89%88.md)）/ [招财鸭](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/ks_duck_signin.js) / [抓鸭子](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/ks_catch_duck.js) / [看视频](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/ks_ios_watch.js) | 金币、宝箱、招财鸭饲料、鸭鸭币 |
| 🚫 **去广告 · QX 规则** | [彩云天气去广告](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/caiyun.qx.rewrite.conf)（[说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E5%BD%A9%E4%BA%91%E5%A4%A9%E6%B0%94%E5%8E%BB%E5%B9%BF%E5%91%8A.md)） | Quantumult X 重写 + 广告域名拒绝清单，开屏 / 信息流 / 插屏 / 弹窗一次干净 |
| 🧰 **公共件** | [sendNotify.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/sendNotify.js) / [Notice.json](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/Notice.json) | 统一推送通道与远程通知 |

> 点项目名直接下载脚本本体；带「说明」的直接跳完整文档（环境变量全表、取凭据方式、常见问题）。

## 二、能做什么

<table>
  <tr>
    <td width="50%" valign="top"><b>✅ 签到与任务</b><br>每日签到、连续签到、浏览类任务、周期任务，状态机自己去重，已签自动跳过、重复跑不消耗次数</td>
    <td width="50%" valign="top"><b>🎁 抽奖与兑换</b><br>0 元抽奖、翻牌、抢兑，按活动剩余次数自动跑，不空转</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><b>👥 多账号</b><br>换行或 &amp; 分隔，支持「备注#凭据」写法，备注直接成为推送里的账号名</td>
    <td width="50%" valign="top"><b>🔄 凭据续期</b><br>能续的都续：token 滑动续期、会话缓存复用、失效前告警；不能续的会明确报失效让你重抓</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><b>🛡️ 风控与验证码</b><br>点选验证码自动识别、设备指纹按账号派生、WAF 路径归一化绕过；仍过不去的会如实报状态而不是假装成功</td>
    <td width="50%" valign="top"><b>🔍 只读探针</b><br>多数脚本带 --check / --dry / 探针模式，先看状态不动账号，排错不浪费当天次数</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><b>📮 推送</b><br>统一走 sendNotify，企业微信 / 微信 / TG / PushPlus / Server酱等；推送文案按手机屏宽排版，一条看完</td>
    <td width="50%" valign="top"><b>📦 依赖与隐私</b><br>优先零第三方依赖（纯 Node 内置模块）；仓库只放脚本，token、手机号、青龙地址一律不进库</td>
  </tr>
</table>

## 三、三步跑起来

```mermaid
flowchart LR
    A["① 拉库<br/>ql repo"] --> B["② 填环境变量<br/>脚本管理 → 环境变量"]
    B --> C["③ 建定时任务<br/>task 脚本名"]
    C --> D["脚本执行<br/>签到 · 任务 · 抽奖"]
    D --> E["推送通知<br/>企微 / TG / PushPlus"]
    D -.->|"失败或失效"| F["日志排查<br/>探针 / dry 模式"]

    classDef brand fill:#e8f0fe,stroke:#1a73e8,color:#1f2328
    class A,B,C brand
```

---

## 四、全部脚本

> 维护：[Mist](https://github.com/yang7758258) · 按 Ctrl+F 搜项目名或环境变量名

| # | 项目名称 | 脚本文件 | 环境变量 | 建议定时 | 状态 |
|:-:|:--------|:--------|:--------|:--------|:---:|
| 1 | 中国联通（全功能） | [chinaUnicom.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/chinaUnicom.py) | `chinaUnicomCookie` | `0 7,20 * * *` | ✅ |
| 2 | 中国联通（全任务包装器） | [unicom_tasks.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/unicom_tasks.py) | — | 被 unicom_signin.js 调用 | ✅ |
| 3 | 中国联通（签到） | [unicom_signin.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/unicom_signin.js) | `unicom` | `45 8 * * *` | ✅ |
| 4 | 中国联通（自动登录） | [unicom_auto_login.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/unicom_auto_login.py) | `UNICOM_MOBILE` / `UNICOM_PASSWORD` | 按需 | ✅ |
| 5 | 中国联通（验证码核心） | [cap_solver.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/cap_solver.py) | — | 被调用 | ✅ |
| 6 | 中国联通（云盘活动） | [unicom_cmf.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/unicom_cmf.py) | `unicom_cmf` | 被 unicom_signin.js 调用 | ✅ |
| 7 | 中国联通（项目说明） | [README-中国联通签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 8 | 中国南方航空 | [csair_signin.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/csair_signin.js) | `CSAIR_CK` / `CSAIR_ACCOUNT` | `22 8 * * *` | ✅ |
| 9 | OPPO 商城（签到） | [oppo_store_daily.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/oppo_store_daily.js) | `oppo_ck` | `10 9 * * *` | ✅ |
| 10 | OPPO 商城（项目说明） | [README-OPPO商城签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-OPPO%E5%95%86%E5%9F%8E%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 11 | OPPO 商城（取 CK 面板） | [oppo_ck_panel.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/oppo_ck_panel.js) | 见 [说明](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-OPPO%E5%8F%96CK%E5%B7%A5%E5%85%B7.md) | 手动运行 | ✅ |
| 12 | OPPO 商城（登录核心） | [oppo_login.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/oppo_login.js) | `OPPO_CHROME` 等 | 被调用 | ✅ |
| 13 | OPPO 商城（面板界面） | [oppo_ck_panel.html](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/oppo_ck_panel.html) | — | 被面板加载 | ✅ |
| 14 | 龙湖天街（签到） | [longhu_signin.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/longhu_signin.js) | `longhu_token` | `10 8 * * *` | ✅ |
| 15 | 龙湖天街（指纹模块） | [longhu_dxrisk.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/longhu_dxrisk.js) | — | 被主脚本 require | ✅ |
| 16 | 龙湖天街（滑块求解） | [lhbili/](https://github.com/yang7758258/ohhh_QL-Script/blob/main/lhbili%2FREADME-%E6%9D%A5%E6%BA%90%E4%B8%8E%E7%94%A8%E6%B3%95.md) | — | 被主脚本调用 | ✅ |
| 17 | 龙湖天街（取 Token 工具） | [龙湖取Token.exe](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/%E9%BE%99%E6%B9%96%E5%8F%96Token.exe) | — | 手动运行 | ✅ |
| 18 | 龙湖天街（项目说明） | [README-龙湖天街签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%BE%99%E6%B9%96%E5%A4%A9%E8%A1%97%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 19 | 雨云（签到） | [rainyun_signin.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/rainyun_signin.js) | `rainyun_account` | `10 0 * * *` | ✅ |
| 20 | 雨云（旧版 Cap.js 求解） | [rainyun_cap.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/rainyun_cap.py) | — | 已不参与主链路，留作参考 | ✅ |
| 21 | 雨云（项目说明） | [README-雨云签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%9B%A8%E4%BA%91%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 22 | 活力伊利（签到 + 抽奖） | [yili_daily.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/yili_daily.js) | `yili_ck` | `20 11 * * *` | ✅ |
| 23 | 活力伊利（项目说明） | [README-伊利签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E4%BC%8A%E5%88%A9%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 24 | 小天鹅（鹅仔养成 / 数字头像） | [xiaotiane_daily.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/xiaotiane_daily.js) | `XTE_UC_TOKEN` | `20 9 * * *` | ✅ |
| 25 | 名创优品 MINISO（任务中心） | [miniso_signin.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/miniso_signin.js) | `MINISO_ACCOUNT` | `15 9 * * *` | ✅ |
| 26 | 哈啰出行（小程序福利中心） | [hellobike_welfare.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/hellobike_welfare.js) | `HELLOBIKE_ACCOUNT` | `20 9 * * *` | ✅ |
| 27 | 快手极速版（主站金币） | [ks_nebula_daily.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/ks_nebula_daily.js) | `ks_ck` | `5 8,12,18,21 * * *` | ✅ |
| 28 | 快手极速版（招财鸭） | [ks_duck_signin.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/ks_duck_signin.js) | `ks_ck` | `10 8,12,18,21 * * *` | ✅ |
| 29 | 快手极速版（抓鸭子） | [ks_catch_duck.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/ks_catch_duck.js) | `ks_ck` | `20 9,15,21 * * *` | ✅ |
| 30 | 快手极速版（看视频） | [ks_ios_watch.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/ks_ios_watch.js) | `ks_gw` | `0 9,13,19,22 * * *` | ✅ |
| 31 | 快手极速版（项目说明） | [README-快手极速版.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E5%BF%AB%E6%89%8B%E6%9E%81%E9%80%9F%E7%89%88.md) | — | 文档 | ✅ |
| 32 | 麦门认证机（麦当劳 MCP） | [maimen_signin.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/maimen_signin.js) | `MAIMEN_MCP_TOKEN` | `10 8 * * *` | ✅ |
| 33 | 麦门认证机（项目说明） | [README-麦门认证机签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%BA%A6%E9%97%A8%E8%AE%A4%E8%AF%81%E6%9C%BA%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 34 | 淘宝闪购（抽免单 + 幸运星） | [shangou_daily.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/shangou_daily.js) | `SHANGOU_CK` | `20 9 * * *` | ✅ |
| 35 | 淘宝闪购（项目说明） | [README-淘宝闪购签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%B7%98%E5%AE%9D%E9%97%AA%E8%B4%AD%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 36 | 淘宝闪购（环境变量全表） | [环境变量说明-淘宝闪购.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/%E7%8E%AF%E5%A2%83%E5%8F%98%E9%87%8F%E8%AF%B4%E6%98%8E-%E6%B7%98%E5%AE%9D%E9%97%AA%E8%B4%AD.md) | — | 文档 | ✅ |
| 37 | 酷狗概念版（任务中心） | [kugou_concept_daily.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/kugou_concept_daily.js) | `KG_CK` | `2 8,12,20 * * *` | ✅ |
| 38 | 酷狗概念版（提现巡检） | [kugou_withdraw.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/kugou_withdraw.js) | `KG_CK` | 整点前 | ✅ |
| 39 | 酷狗概念版（项目说明） | [README-酷狗概念版签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%85%B7%E7%8B%97%E6%A6%82%E5%BF%B5%E7%89%88%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 40 | 酷狗概念版（扫码取 CK 说明） | [扫码取CK-使用说明.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/%E6%89%AB%E7%A0%81%E5%8F%96CK-%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E.md) | — | 文档 | ✅ |
| 41 | 绿地尊享会（每日签到） | [lvdi_zunxiang_signin.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/lvdi_zunxiang_signin.js) | `ld_account` / `ld_openid` | `10 8 * * *` | ✅ |
| 42 | 绿地尊享会（项目说明） | [README-绿地尊享签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E7%BB%BF%E5%9C%B0%E5%B0%8A%E4%BA%AB%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 43 | 欧普照明（签到 + 积分商城） | [opple_daily.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/opple_daily.py) | `OPPLE_TOKEN` | `5 8 * * *` | ✅ |
| 44 | 欧普照明（项目说明） | [README-欧普照明签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%AC%A7%E6%99%AE%E7%85%A7%E6%98%8E%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 45 | 波点音乐（Cookie 直填·推荐） | [bodian_cookie_entry.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/bodian_cookie_entry.py) | `BD_COOKIE` | `15 8 * * *` | ✅ |
| 46 | 波点音乐（主执行体） | [bodian_music_daily.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/bodian_music_daily.py) | `BD_UID` / `BD_H5_TOKEN` | 手动 | ✅ |
| 47 | 波点音乐（多账号入口） | [bodian_multi_account.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/bodian_multi_account.py) | `BD_ACCOUNTS` | 手动 | ✅ |
| 48 | 波点音乐（摇钱树客户端） | [_tree_pure_client.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/_tree_pure_client.py) | — | 被 import | ✅ |
| 49 | 波点音乐（设备协议模板） | [bodian_device_profile.json](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/bodian_device_profile.json) | — | 随包提供 | ✅ |
| 50 | 波点音乐（模板生成器） | [bodian_build_templates.py](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/bodian_build_templates.py) | — | 本地工具 | ✅ |
| 51 | 波点音乐（项目说明） | [README-波点音乐签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E7%AD%BE%E5%88%B0.md) | — | 文档 | ✅ |
| 52 | 顺丰速运+ | [sf_qinglong.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/sf_qinglong.js) | `SfsyUrl` | `0 9 * * *` | ✅ |
| 53 | 麦斯威尔福利社 | [mswefls.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/mswefls.js) | `mswefls` | `10 12 * * *` | ✅ |
| 54 | Keep 奖牌 | [keep.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/keep.js) | `Keep` | `10 12 * * *` | ✅ |
| 55 | 顾家家居 | [gjjj.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/gjjj.js) | `gjjj` | `0 7,17 * * *` | ✅ |
| 56 | 好奇车生活 | [hqcsh.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/hqcsh.js) | `hqcsh` | `0 6,18 * * *` | ✅ |
| 57 | 海天美味馆 | [htmwg.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/htmwg.js) | `htmwg` | `0 9,18 * * *` | ✅ |
| 58 | 健达福利社 | [jdfls.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/jdfls.js) | `jdfls` | `10 11,12 * * *` | ✅ |
| 59 | 富士 instax | [fsinstax.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/fsinstax.js) | `fsinstax` | `10 8 * * *` | ✅ |
| 60 | 仰韶会员俱乐部 | [yshyjlb.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/yshyjlb.js) | `yshyjlb` | `10 10,16 * * *` | ✅ |
| 61 | 毛铺草本荟 | [mpcbh.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/mpcbh.js) | `mpcbh` | `30 8,18 * * *` | ✅ |
| 62 | 雀巢会员俱乐部 | [qchyjlb.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/qchyjlb.js) | `qchyjlb` | `0 9 * * *` | ✅ |
| 63 | 日清体验馆 | [rqtyg.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/rqtyg.js) | `rqtyg` | `30 6 * * *` | ✅ |
| 64 | 爷爷不泡茶 | [yybpc.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/yybpc.js) | `yybpc` | `10 8 * * *` | ✅ |
| 65 | Zippo 芝宝 | [zippo.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/zippo.js) | `zippo` | `0 0,7 * * *` | ✅ |
| 66 | 推送模块 | [sendNotify.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/sendNotify.js) | 见文件内注释 | 被调用 | 公共件 |
| 67 | 远程通知 | [Notice.json](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/Notice.json) | — | 被调用 | 公共件 |
| 68 | 彩云天气去广告（QX 重写） | [caiyun.qx.rewrite.conf](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/caiyun.qx.rewrite.conf) | — | 客户端本地 | QX 规则 |
| 69 | 彩云天气去广告（脚本） | [caiyun_ad.js](https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/refs/heads/main/caiyun_ad.js) | — | 客户端本地 | QX 规则 |

---

## 五、快速开始（青龙面板）

```bash
# 1. 拉库（白名单只留 js/py；黑名单只排掉 QX 诊断探针）
ql repo https://github.com/yang7758258/ohhh_QL-Script.git "js$|py$" "^diag" "sendNotify"

# 2. 装依赖（Python 脚本需要）
pip3 install requests pycryptodome
```

也可以手动：**脚本管理 → 新建脚本** → 粘贴代码 → **环境变量** 按上表填写。

> **依赖必须一起拉**：酷狗概念版的 `kugou_concept_daily.js` / `kugou_withdraw.js` 依赖同目录的 `_lock.js` 与 `_align.js`，
> 所以黑名单里**不能排除这两个**（写成 `^diag` 只排掉诊断探针即可）。
>
> **脚本名能正常显示**：仓库里每个 `.js` / `.py` 文件头部都带 `new Env('任务名')`，
> 青龙拉库后会直接显示中文任务名而不是文件名。`cron` 带引号的 34 个脚本会**自动建好定时任务**，
> 其余是辅助模块（指纹、锁、面板、推送），只显示名字、不建任务，避免把工具当签到跑。

> ⚠️ 拉库后如果任务名仍是文件名或显示为 `undefined`，是青龙缓存了旧版本：
> 订阅管理 → 对应仓库 → **删除后重新添加**，或在脚本管理里点「刷新」。

---

## 六、环境变量速查

> 共 14 个条目，**点开对应项目**看完整变量表与示例。每一项后面是该脚本的必需变量名。

<details>
<summary><b>中国联通 chinaUnicom.py（全功能版）</b>  ·  <code>chinaUnicomCookie</code></summary>

```bash
# 三选一，多账号用 & 或换行分隔
export chinaUnicomCookie="手机号#登录密码"     # 自动取 Token，推荐
export chinaUnicomCookie="Token#AppId"        # 免密模式
export chinaUnicomCookie="Token"              # 仅 Token

# 可选
export UNICOM_PROXY_API="代理提取链接"
export UNICOM_PROXY_TYPE="socks5"             # http / socks5
export UNICOM_GRAB_AMOUNT="5"                 # 抢兑面额
export UNICOM_TEST_MODE="query"               # 只查资产不跑任务
```

覆盖模块：首页签到 / 联通祝福 / 天天领现金 / 权益超市 / 安全管家 / 联通云盘 / 联通阅读 / 联通爱听 / 沃云手机 / 区域专区。

</details>

<details>
<summary><b>中国联通 unicom_tasks.py（全任务包装器）</b>  ·  无需配置 · 被主脚本调用</summary>

不需要单独配置。`unicom_signin.js` 完成签到后会自动调用它，复用已拿到的 `ecs_token` 跳过登录链，跑 `chinaUnicom.py` 的 10 个模块。

```bash
export unicom_all="on"           # 扩展任务总开关，默认 on
export unicom_all_skip="enable_woread,enable_aiting"   # 跳过指定模块
export unicom_woread="off"       # 单独关闭阅读
```

> 前提：`chinaUnicom.py`、`unicom_tasks.py`、`unicom_signin.js` 三个文件在同一目录。

</details>

<details>
<summary><b>中国联通 unicom_signin.js</b>  ·  <code>unicom</code></summary>

```bash
export unicom="手机号:登录密码"                # 推荐，全自动
export unicom="主号#手机号:登录密码"           # 带备注
export unicom="手机号:登录密码"                # 多账号换行分隔

export unicom_pwd="登录密码"                   # 单独提供密码
export unicom_ck="ecs_token"                   # 已有 token 时的兜底
export unicom_tasks="on"                       # 任务中心开关
export unicom_monthsign="on"                   # 月签有礼
export unicom_cmf="on"                         # 云盘乘风破浪2026（需 unicom_cmf.py + lt_cmf2026.py）
export unicom_probe="on"                       # 只探针，不签到

# 推送排版：simple 一账号一行（默认）/ full 旧版逐条明细
export unicom_push_style="simple"

# 设备指纹：同一账号永远同一台设备，改 seed 等于换一台「新手机」
export unicom_device_seed="mist-2026"
export unicom_device_os="17.6.1"
```

> 完整说明（环境变量全表、推送样式、自动续期三种落地方式、常见问题）：
> [README-中国联通签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0.md)

</details>

<details>
<summary><b>中国南方航空 csair_signin.js</b>  ·  <code>CSAIR_CK</code> / <code>CSAIR_ACCOUNT</code></summary>

```bash
export CSAIR_CK="cs1246643sso 的值"            # 通道A，多账号换行
export CSAIR_ACCOUNT="手机号#密码#openId#unionId"  # 通道B

export CSAIR_MODE="all"                        # all / sign / probe
export CSAIR_DELAY="6-15"                      # 多账号间隔秒
export CSAIR_NOTIFY="0"                        # 关闭推送
```

</details>

<details>
<summary><b>OPPO 商城 oppo_store_daily.js</b>  ·  <code>oppo_ck</code></summary>

```bash
export oppo_ck="TOKENSID=TOKEN_eyJhbGciOi..."   # 必填，多账号换行

# 可选
export oppo_push="on"                    # on / off / dry（dry 只打印不发送）
export oppo_delay="3-8"                  # 多账号间隔秒
export oppo_browse="on"                  # 任务前真去 GET 一次落地页
export oppo_raffle_max="20"              # 单活动最多抽几次
export oppo_activities=""                # 追加任务活动 ID，逗号分隔
export oppo_raffles=""                   # 追加抽奖活动 ID，逗号分隔
export oppo_sign_activity=""             # 签到活动 ID，留空则页面自动发现
export oppo_debug="off"                  # on = 打印原始响应
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `oppo_ck` | ✅ | — | 四种写法：`TOKENSID=TOKEN_…` / `NEWOPPOSID=eyJ…` / 裸 `eyJpdiI6…` / 整条 Cookie |
| `oppo_sign_activity` | ⬜ | 自动发现 | 签到活动 ID，**活动每月换一次**，不设则从页面 activityInfo 自动发现 |
| `oppo_push` | ⬜ | `on` | on / off / dry |
| `oppo_delay` | ⬜ | `3-8` | 多账号间隔（秒） |
| `oppo_browse` | ⬜ | `on` | 任务前真去 GET 一次落地页 |
| `oppo_raffle_max` | ⬜ | `20` | 单活动最多抽几次 |
| `oppo_activities` / `oppo_raffles` | ⬜ | 空 | 追加任务 / 抽奖活动 ID，逗号分隔 |
| `oppo_debug` | ⬜ | `off` | on = 打印原始响应 |

> **v1.3 起密码登录已移除** —— `oppo_account` / `oppo_login_off` / `OPPO_CHROME` 这一整套变量都不再需要。
> 那条链被「11208 账号登录环境存在风险」锁死，且是**账号级不是 IP 级**，反复重试只会延长锁定期。
> 现在脚本不再启动浏览器，跑一次 2 秒（原来 109 秒）。
>
> 换 CK 用本地工具 `OPPO商城取CK.exe`（短信登录，手动输验证码），或部署 `oppo_ck_panel.js` 网页版面板。
>
> 完整说明（CK 四种写法、签到活动自动发现、常见问题）：[README-OPPO商城签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-OPPO%E5%95%86%E5%9F%8E%E7%AD%BE%E5%88%B0.md)
</details>

<details>
<summary><b>OPPO 商城取 CK 面板 oppo_ck_panel.js</b>  ·  无需配置 · 配套面板</summary>

没有凭据时用它：输手机号 → 收短信 → 拿凭据 → **先校验可用** → 一键写进青龙 `oppo_ck`。

> 2026-11-04 起，抓到的 cookie 会先拿去打一次会员信息接口，接口认了才收下 ——
> 不会出现「塞进青龙才发现不能用」。候选里有 TOKENSID（约 30 天）就优先用它，
> 只有 NEWOPPOSID（约 1 天）时才退回短凭据。

```bash
node oppo_ck_panel.js                    # 默认起本地面板，自动开浏览器
node oppo_ck_panel.js --port 7788 --open
```

同目录需要 `oppo_login.js` + `oppo_ck_panel.html`。

**不想装 Node？用打包好的 exe（需下载，不进仓库）：**

> 📦 [OPPO-Shop-CK-Tool-v1.2.exe](https://github.com/yang7758258/ohhh_QL-Script/releases/download/v1.2/OPPO-Shop-CK-Tool-v1.2.exe) · 约 71 MB · 单文件便携版，双击即用
>
> SHA256 `4deea086f241c4d38d37d916a758aae85f780313ce2fbe84ad47ccff40391cc6`
> 完整说明：[README-OPPO取CK工具.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-OPPO%E5%8F%96CK%E5%B7%A5%E5%85%B7.md) · 全部 Release：[releases](https://github.com/yang7758258/ohhh_QL-Script/releases)

</details>

<details>
<summary><b>龙湖天街 longhu_signin.js</b>  ·  <code>longhu_token</code></summary>

```bash
export longhu_token="主号#a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6#pixel7"   # token，多账号换行
export longhu_app="auto"            # APP 入口：auto 真签 / manual 只查 / off 关
export longhu_push="on"             # on / off / dry（只打印不发）
export longhu_push_style="simple"   # simple 紧凑一条 / full 每号一段（排错用）
export longhu_delay="5-15"          # 多账号随机间隔（秒）
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `longhu_token` | ✅ | — | 三种写法：`token` / `备注#token` / `备注#token#机型`，多账号换行 |
| `longhu_dx` | ⬜ | 空 | 真机 App 指纹，一般不用填（脚本自动签发） |
| `longhu_dx_profile` | ⬜ | `pixel7` | pixel7 / xiaomi14 / oneplus12 / vivo_x100 / samsung_s24 |
| `longhu_dx_fresh` | ⬜ | `off` | on = 丢缓存重签指纹（换机或被打风控后用） |
| `longhu_app` | ⬜ | `auto` | APP 入口模式 |
| `longhu_push` | ⬜ | `on` | 推送开关 |
| `longhu_push_style` | ⬜ | `simple` | 推送版式 |
| `longhu_delay` | ⬜ | `5-15` | 多账号间隔 |
| `longhu_debug` | ⬜ | `off` | on 打印原始报文 |

> **风控滑块**：签到遇到 `8040012` / `8040016` 时，脚本会自动调 `lhbili/` 解一次滑块再重签，
> 拿到 `X-LF-DXRisk-Captcha-Token` 后立刻重发，不需要再去 App 手动拖。
> 需要 python3 + `opencv-python` / `numpy` / `Pillow` / `requests`，缺依赖时会退回「请手动签一次」的提示。
>
> token 有效期 30 天且滑动续期，拿一次就够。取 token 用 `龙湖取Token.exe`（手机号 + 短信验证码）
> 或 `grab_longhu_token.js`（从 HAR / cURL 抠）。完整说明：[README-龙湖天街签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%BE%99%E6%B9%96%E5%A4%A9%E8%A1%97%E7%AD%BE%E5%88%B0.md)

> ⚠️ 同目录的 `longhu_dx_cache.json` / `longhu_token.json` / `取Token-设置.json` / `取Token-指纹.json` 是本机运行产物，含 token、手机号、青龙密码，**不要提交不要外传**。

</details>

<details>
<summary><b>雨云 rainyun_signin.js</b>  ·  <code>rainyun_account</code></summary>

```bash
export rainyun_account="手机号#密码"      # 多账号用 & 或换行
export rainyun_push="1"                  # 填任意值即开启推送
export rainyun_reward="500"              # 500 选积分（默认）/ ticket 选抽奖券
export rainyun_debug="1"                 # 1 详细日志 / force 已签到也走一遍流程
export rainyun_headful="1"               # 1 有头 Chromium / 0 无头（默认自动）
export rainyun_stealth=""                # 填 1 才注入指纹补丁，一般不要开
export rainyun_min_free_mb="420"         # 内存不足就跳过浏览器
export YZ_CHROME=""                      # 青龙预设 headless-shell，脚本只作兜底
```

| 变量 | 必需 | 说明 |
| :--- | :---: | :--- |
| `rainyun_account` | ✅ | `手机号#密码`，多账号 `&` 或换行分隔 |
| `rainyun_push` | ⬜ | 填任意值开启推送（走 `sendNotify.js`） |
| `rainyun_reward` | ⬜ | `500`（默认，选积分）/ `ticket`（选抽奖券） |
| `rainyun_debug` | ⬜ | `1` 详细日志 / `force` 已签到也走一遍 |
| `rainyun_headful` | ⬜ | `1` 有头 / `0` 无头；默认自动（有 Xvfb 且完整内核时用有头） |
| `rainyun_stealth` | ⬜ | 填 `1` 才注入指纹补丁（**默认关**，补丁痕迹会被检测） |
| `rainyun_min_free_mb` | ⬜ | 内存低于该值跳过浏览器（默认 420，保护青龙不 OOM） |
| `rainyun_ua` | ⬜ | **一般不要动**：UA 与平台不符（Windows UA 跑 Linux）会被判自动化 |
| `YZ_CHROME` | ⬜ | 青龙预设指向 headless-shell，脚本对它只作兜底 |

> **v2.0 改版**：站点已下线腾讯 TCaptcha，换成自建 Cap.js（4×hashwx 工作量证明 + 浏览器指纹采集），
> 因此改为**浏览器主链路** —— 登录、签到、人机验证全在同一浏览器上下文完成，不再需要 `rainyun_cap.py` 和 Python。
>
> **v2.1（2026-12-11）修了一个反直觉的坑**：Cap.js 的 instrumentation 会核对「页面与 Web Worker 对设备的说法是否一致」，
> UA 写 Windows 而容器实际是 Linux —— 这一条直接判 `automated_browser_detected`。
> 修法是**不覆盖 UA** + 有头 Chromium（Xvfb）+ **关掉** `rainyun_stealth`。指纹补丁打得越多越容易被抓。
>
> 两个文件（`rainyun_signin.js` + `sendNotify.js`）必须平铺在同一目录。
> 命令要带 `task` 前缀（`task rainyun_signin.js`），否则 NODE_PATH 不带依赖缓存，require 会失败。
> 完整说明：[README-雨云签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%9B%A8%E4%BA%91%E7%AD%BE%E5%88%B0.md)

</details>

<details>
<summary><b>活力伊利 yili_daily.js</b>  ·  <code>yili_ck</code></summary>

```bash
export yili_ck="大号#access-token"     # 必填，多账号换行或 & 分隔
export yili_draw="5"                  # 单号最多抽几次（真实上限看活动剩余）
export yili_push="on"                 # on / off / dry（只打印不发）
export yili_push_style="simple"       # simple 一条看完 / full 每号一段
export yili_delay="3-8"               # 多账号间隔秒数
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `yili_ck` | ✅ | — | access-token，多号换行或 `&`，支持 `备注#token` |
| `yili_activity` | ⬜ | 活动 ID | 抽奖活动 ID，一般不改 |
| `yili_draw` | ⬜ | `5` | 单号最多抽几次 |
| `yili_push` | ⬜ | `on` | on / off / dry |
| `yili_push_style` | ⬜ | `simple` | 推送版式 |
| `yili_delay` | ⬜ | `3-8` | 多账号间隔 |
| `yili_debug` | ⬜ | `off` | on 打印真实请求路径与 403/WAF |
| `yili_check` | ⬜ | `off` | on 只做 ck 体检（等同 `--check`） |

> access-token 只有 80 字节密文，**没有可读的 exp**，服务端也不回过期时间 —— 脚本按官方 5 天窗口推，
> 超过 96 小时会在终端告警、推送里加「建议重抓」。随时手动体检：`node yili_daily.js --check`（退出码 0=可用 / 2=失效）。

> 状态里有个 `⏳ 已提交待落库` —— 接口回 `status:true` 且有奖励明细，但状态/日历/积分三项都没变。
> 这是如实上报，脚本不用 `status:true` 冒充签到成功。完整说明：[README-伊利签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E4%BC%8A%E5%88%A9%E7%AD%BE%E5%88%B0.md)

</details>

<details>
<summary><b>小天鹅 xiaotiane_daily.js</b>  ·  <code>XTE_UC_TOKEN</code></summary>

```bash
export XTE_UC_TOKEN="64位hex"            # 主凭证，小程序 ucAccessToken
export XTE_PHONE="手机号"                 # 可选，配合密码做账号校验 / 换会话
export XTE_PASSWORD="密码"                # 可选，同上
export XTE_WX_JSCODE=""                   # 可选，wx.login() 的 code，用于续 30 天会话
export XTE_MODULES="swan,avatar,feed"     # 跑哪些模块，默认全跑
export XTE_PUSH="on"                      # on / off
```

| 变量 | 必需 | 说明 |
| :--- | :---: | :--- |
| `XTE_UC_TOKEN` | ✅ | 小程序 `ucAccessToken`（64 位 hex），主凭证 |
| `XTE_PHONE` / `XTE_PASSWORD` | ⬜ | 账号密码登录（美的 UC 统一认证），可自动换取并续期 |
| `XTE_WX_JSCODE` | ⬜ | `wx.login()` 的 code，用于把 30 天会话续期 |
| `XTE_MODULES` | ⬜ | `swan` 鹅仔 / `avatar` 数字头像 / `feed` 喂青草，逗号分隔，默认全跑 |
| `XTE_PUSH` | ⬜ | `on`（默认）/ `off` |

> 跑起来会往同目录写 `xte_state.json`（会话与任务状态），**含凭据，别提交**。

</details>

<details>
<summary><b>名创优品 MINISO miniso_signin.js</b>  ·  <code>MINISO_ACCOUNT</code></summary>

```bash
export MINISO_ACCOUNT="skey#uid"          # 多账号 & 或换行分隔，也接受 JSON
export MINISO_PUSH="on"                   # on / off
```

| 变量 | 必需 | 说明 |
| :--- | :---: | :--- |
| `MINISO_ACCOUNT` | ✅ | `skey#uid`，多账号 `&` 或换行；也接受 JSON 数组 |
| `MINISO_PUSH` | ⬜ | `on`（默认）/ `off` |

> 只有 `浏览类`（taskType=5）任务能无人值守完成；邀请好友、加群类需要人工，脚本会跳过。
> 本地调试可跑 `node miniso_signin.js --dry` 只读巡检，不提交领奖。

</details>

<details>
<summary><b>哈啰出行 hellobike_welfare.js</b>  ·  <code>HELLOBIKE_ACCOUNT</code></summary>

```bash
export HELLOBIKE_ACCOUNT="token#cityCode#adCode#备注"   # 多账号 & 或换行
export HELLOBIKE_VIDEO="full"        # full 刷满当日阶梯 / 数字封顶 / 0 只签到
export HELLOBIKE_ALIPAY="on"         # 是否顺带做「看视频抵扣」
export HELLOBIKE_CITY="0733"         # 缺省城市码，改成自己的城市
export HELLOBIKE_PUSH="on"           # on / off
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `HELLOBIKE_ACCOUNT` | ✅ | — | `token#cityCode#adCode#备注`，后两段可留空，多号 `&` 或换行 |
| `HELLOBIKE_VIDEO` | ⬜ | `full` | 看视频档数上限：full 全刷 / 数字封顶 / 0 只签到 |
| `HELLOBIKE_ALIPAY` | ⬜ | `on` | 是否顺带做看视频抵扣 |
| `HELLOBIKE_ALIPAY_ROUNDS` | ⬜ | `10` | 抵扣通道单次观看数 |
| `HELLOBIKE_CITY` / `HELLOBIKE_ADCODE` | ⬜ | `0733` / `430211` | 缺省城市与行政区码 |
| `HELLOBIKE_LON` / `HELLOBIKE_LAT` | ⬜ | `116.397428` / `39.90923` | 请求里的定位，服务端不校验；**建议改成自己常驻地** |
| `HELLOBIKE_UA` | ⬜ | — | 整串 UA，填了就忽略下面五段 |
| `HELLOBIKE_UA_OS` | ⬜ | `Windows NT 10.0; Win64; x64` | UA 的 OS 段 |
| `HELLOBIKE_UA_CHROME` | ⬜ | `144.0.0.0` | Chrome 内核版本 |
| `HELLOBIKE_UA_WX` | ⬜ | `7.0.20.1781(0x6700143B)` | 微信版本段 |
| `HELLOBIKE_UA_XWEB` | ⬜ | `25819` | XWEB 内核号 |
| `HELLOBIKE_UA_MP` | ⬜ | hellobike appid | 小程序 appid 尾串 |
| `HELLOBIKE_STATE` | ⬜ | `on` | 是否写登录态缓存 `hellobike_state.json` |
| `HELLOBIKE_PUSH` | ⬜ | `on` | on / off |

> 只读自检三件套：`--check` 验登录态与到期（失效返回退出码 1）、`--dry` 只读巡检不发领奖、`--preview` 打印推送原文不发通知。
>
> **UA 可拆五段配**（`_OS` / `_CHROME` / `_WX` / `_XWEB` / `_MP`），默认只保留「Windows 微信小程序 web-view」通用形态，
> 不含真机型号与设备码；填整串 `HELLOBIKE_UA` 则五段失效。
>
> 激励视频走 `adx.ssp.show` → `adx.ssp.callback` 的 LOAD/SHOWED/COMPLETE 三段回调，奖励按回调发放，脚本会把三段都打完。

</details>

<details>
<summary><b>快手极速版 ks_nebula_daily.js</b>  ·  <code>ks_ck</code></summary>

```bash
export ks_ck="备注#完整Cookie"        # 必填，多账号换行
export ks_box_wait="off"             # on = 宝箱冷却到了自动等并连开
export ks_box_max="20"               # 单次最多开几个宝箱
export ks_delay="5-15"               # 多账号间隔秒
export ks_push="on"                  # on / off
export ks_debug="off"                # on 打印原始响应体
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `ks_ck` | ✅ | — | Cookie 整串，多账号换行，支持 `备注#Cookie` |
| `ks_box_wait` | ⬜ | `off` | on = 自动等冷却并连开（单次最长约 100 分钟） |
| `ks_box_max` | ⬜ | `20` | 单次最多开几个宝箱 |
| `ks_delay` | ⬜ | `5-15` | 多账号随机间隔 |
| `ks_push` | ⬜ | `on` | 推送开关，另受 `TYpush=off` 影响 |
| `ks_debug` | ⬜ | `off` | on 打印原始报文 |

> 同项目还有三个脚本：`ks_duck_signin.js`（招财鸭，需 playwright）、`ks_catch_duck.js`（抓鸭子）、`ks_ios_watch.js`（看视频，需 `ks_gw` 网关）。
>
> **密码登录是死的** —— 服务端对正确/错误/不存在三种输入返回同一个码 `100110150`，是策略级拦截。只能走 Cookie，且 SSO 不公开续期，过期必须重抓。
>
> 完整说明（取 Cookie 姿势、kpn 坑、返回码对照、能力边界）：[README-快手极速版.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E5%BF%AB%E6%89%8B%E6%9E%81%E9%80%9F%E7%89%88.md)

</details>

<details>
<summary><b>麦门认证机 maimen_signin.js</b>  ·  <code>MAIMEN_MCP_TOKEN</code></summary>

```bash
export MAIMEN_MCP_TOKEN="你的MCP Token"   # 必填，多账号 & 或换行分隔
export MAIMEN_COUPON="on"                # 领券闭环
export MAIMEN_LOTTERY="on"               # 抽奖彩蛋
export MAIMEN_LOTTERY_MAX="1"            # 单账号单次最多抽几次（上限 5）
export MAIMEN_POINT_FLOOR="0"            # 抽奖后保留的最低积分
export MAIMEN_PUSH="on"                  # 推送开关
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `MAIMEN_MCP_TOKEN` | ✅ | — | 麦当劳 MCP Token（open.mcd.cn/mcp 控制台取），多号 `&` 或换行 |
| `MAIMEN_COUPON` | ⬜ | `on` | 领券闭环：可领券 → 一键领 → 回读卡包对账 |
| `MAIMEN_LOTTERY` | ⬜ | `on` | 抽奖彩蛋，先读 `drawDecision` 过门槛才抽 |
| `MAIMEN_LOTTERY_MAX` | ⬜ | `1` | 单账号单次最多抽几次（上限 5） |
| `MAIMEN_POINT_FLOOR` | ⬜ | `0` | 抽奖后保留的最低积分，防止抽空 |
| `MAIMEN_CAMPAIGN` | ⬜ | `on` | 活动钩子：今日档期 + 下一档 |
| `MAIMEN_EXPIRING` | ⬜ | `3` | 临期券预警阈值（天），0 = 关闭 |
| `MAIMEN_PUSH` | ⬜ | `on` | 推送开关 |
| `MAIMEN_MCP_URL` | ⬜ | 官方端点 | 覆盖 MCP 地址 |

> Token 不是麦当劳 APP 账号密码 —— 到 `open.mcd.cn/mcp` 用手机号登录 → 控制台 → 激活 → 复制 MCP Token。
>
> 官方限频 600 次/分钟/Token，本脚本单账号一轮约 7–9 次调用，远低于限额。
>
> 完整说明（输出样例、推送排版规则、常见问题）：[README-麦门认证机签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%BA%A6%E9%97%A8%E8%AE%A4%E8%AF%81%E6%9C%BA%E7%AD%BE%E5%88%B0.md)

</details>

<details>
<summary><b>淘宝闪购 shangou_daily.js</b>  ·  <code>SHANGOU_CK</code></summary>

```bash
export SHANGOU_CK="备注#Cookie"           # 必填，多账号 & 或换行
export SHANGOU_MP="1"                      # 微信小程序环境伪装（默认开，别关）
export SHANGOU_PROXY="http://user:pass@host:port"   # 机房必填：住宅代理
export SHANGOU_X5SEC="..."                 # 可选：幸运星 TMD 滑块通行证
export SHANGOU_TASKS="on"                  # 任务模块
export SHANGOU_LOTTERY="0"                 # 1 = 开启幸运星夺宝
export SHANGOU_DRAW_MAX="6"                # 免单抽奖最大次数
export SHANGOU_LAT="39.90923"              # 纬度，影响附近门店券与任务投放
export SHANGOU_LNG="116.397428"            # 经度
export SHANGOU_PUSH="on"                   # 推送开关
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `SHANGOU_CK` | ✅ | — | Cookie，多账号 `&` 或换行，支持 `备注#Cookie` |
| `SHANGOU_LAT` / `SHANGOU_LNG` | ⬜ | 中性默认值 | 经纬度，**建议改成自己的**，影响券池与投放校验 |
| `SHANGOU_CITY_ID` | ⬜ | `126` | 城市 ID |
| `SHANGOU_TASKS` | ⬜ | `on` | 任务模块开关 |
| `SHANGOU_LOTTERY` | ⬜ | `off` | 1 = 开启幸运星夺宝抽奖 |
| `SHANGOU_DRAW_MAX` | ⬜ | `6` | 免单抽奖最大次数 |
| `SHANGOU_PUSH` | ⬜ | `on` | 推送开关 |
| `SHANGOU_DELAY` | ⬜ | `8` | 多账号间隔（秒） |
| `SHANGOU_MP` | ⬜ | `1` | **微信小程序环境伪装**（默认开）。关掉会撞 `405::行为受限` 与 TMD 滑块 |
| `SHANGOU_PROXY` | ⬜ | 空 | **机房必填**：住宅代理 `http://user:pass@host:port`，否则写接口回 `risk_check_error` |
| `SHANGOU_X5SEC` | ⬜ | 空 | 幸运星 TMD 滑块通行证：真机手动过一次取 Cookie 里的 x5sec |
| `SHANGOU_BRIDGE` | ⬜ | 空 | （可选/实验）平板 frida 桥接 `http://127.0.0.1:18990`，留空走纯 HTTP |
| `SHANGOU_UA` | ⬜ | App 默认 | 请求 UA，建议按抓包填 |
| `SHANGOU_UMT` / `SHANGOU_UTDID` / `SHANGOU_ELE_UA` | ⬜ | 空 | 真机设备令牌（领奖 / 打点必需） |
| `SHANGOU_PACE_VIEW_MIN` / `_TRIGGER_MIN` / `_CLAIM_MIN` | ⬜ | 5000 / 3000 / 2200 | 浏览打点 / 三方触发 / 领奖前的随机等待（毫秒） |

> 两个活动：**闪购抽免单**（签到领机会 1-1-2-3-5，连签 5 天共 12 次）与 **幸运星**（签到 + 任务集合 3112）。
>
> 签名是 `md5(token & t & appKey & data)`，token 取 `_m_h5_tk` 下划线前半段；任务类接口的 Aladdin 投放校验参数必须放 query string。
>
> **v1.7 小程序时代**：H5 网关对桌面 / App UA 直接判 `405::行为受限` 并弹 TMD 滑块，
> 默认改用微信小程序环境（UA + Referer servicewechat + `x-tap:wx` + 小程序 x-ele-ua + aladdin 并入 data）才放行；
> 机房另需住宅代理（`SHANGOU_PROXY`），幸运星仍撞 TMD 时填 `SHANGOU_X5SEC` 或走平板桥接。
>> **v1.1 握手修正**：原来用 `mtop.common.gettimestamp` 拿 `_m_h5_tk`，那是匿名接口只下发**游客令牌**，
> 拿它调业务接口会叠风控分（机房 IP 直接 `USER_RISK`）。现改为优先 `mtop.alsc.user.session.ele.check` 拿**用户级令牌**，公共接口只在完全拿不到时兜底。
>
> 完整变量表：`环境变量说明-淘宝闪购.md` · 说明：[README-淘宝闪购签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%B7%98%E5%AE%9D%E9%97%AA%E8%B4%AD%E7%AD%BE%E5%88%B0.md)

</details>

<details>
<summary><b>酷狗概念版 kugou_concept_daily.js</b>  ·  <code>KG_CK</code></summary>

```bash
export KG_CK="备注#userid#token#mid#dfid"   # 必填，多账号 & 或换行
export KG_TASKS="on"                        # 任务中心开关
export KG_WITHDRAW="1"                      # 提现巡检开关
export KG_WITHDRAW_DRY="0"                  # 1 = 只演练不真提
export KG_PUSH="on"                         # 推送开关
export KG_DELAY="8"                         # 多账号间隔（秒）
```

| 变量 | 必需 | 说明 |
| :--- | :---: | :--- |
| `KG_CK` | ✅ | `备注#userid#token#mid#dfid`，四段都要 |
| `KG_TASKS` | ⬜ | 任务中心开关，默认 on |
| `KG_WITHDRAW` / `KG_WITHDRAW_DRY` | ⬜ | 提现开关 / 演练模式 |
| `KG_PUSH` / `KG_DELAY` | ⬜ | 推送 / 多号间隔 |

> **签名**：`md5(SALT + sort(k=v).join('') + bodyJSON + SALT)`，参数按 key 字典序拼，value 不做 URL 编码，
> `mid` 全程字符串（`Number()` 会丢精度导致验签失败）。
>
> **诚实边界**：签到与大部分日常任务可全自动到账；广告/抽奖类任务依赖 `uni_verify_str`（广点通/优量汇真实投放时下发的一次性票据），
> 纯 HTTP 无法伪造，脚本会尝试并原样回传服务端拒绝原因，不假装成功。
>
> 取 CK 用 `酷狗概念版扫码取CK.exe`（本地工具）或从 `gateway.kugou.com/yutc/youth/*` 请求 URL 抄四个字段。
> 说明：[README-酷狗概念版签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%85%B7%E7%8B%97%E6%A6%82%E5%BF%B5%E7%89%88%E7%AD%BE%E5%88%B0.md) · [扫码取CK-使用说明.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/%E6%89%AB%E7%A0%81%E5%8F%96CK-%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E.md)

</details>

<details>
<summary><b>绿地尊享会 lvdi_zunxiang_signin.js</b>  ·  <code>ld_account</code></summary>

```bash
export ld_account="手机号#密码"        # 必填，多账号换行
export ld_openid="oXXXXXXXX..."        # 强烈建议填，签到接口会校验
export ld_ck="GC_..."                  # 已有 memberToken 时可填
export ld_ocr="http://IP:6688|账号|密码"  # 滑块 OCR 兜底（AntiCAP），可选
export ld_relogin="auto"               # auto / always / never
export ld_claim="on"                   # 连签奖励自动领取
export ld_push_md="off"                # on 用 markdown 排版推送
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `ld_account` | ✅ | — | `手机号#密码`，多账号换行 |
| `ld_openid` | ⚠️ | — | 微信 openid，**签到接口会校验，不填大概率失败** |
| `ld_ck` | ⬜ | — | 已有 memberToken 时填，一行一个按序对应 |
| `ld_ocr` | ⬜ | — | 滑块 OCR 兜底（AntiCAP），本地识别失败时才用 |
| `ld_relogin` | ⬜ | `auto` | `auto` / `always` / `never` |
| `ld_claim` | ⬜ | `on` | 连签奖励自动领取 |
| `ld_signcode` | ⬜ | `LDJFQD` | 签到活动码，一般不改 |
| `ld_delay` | ⬜ | `5-10` | 多账号间隔（秒） |
| `ld_push_md` | ⬜ | `off` | markdown 推送排版 |
| `ld_debug` | ⬜ | `off` | on 打印滑块坐标/相似度 |

> **为什么能纯 HTTP 跑**：小程序原生层 `api.wx.gcihotel.net/guardian/*` 要 `X-Gw-Signature` 四件套（HMAC，密钥在 wxapkg 里），
> 但 H5 域名 `wx4a359c7b9ddf878b.wx.gcihotel.net/api/*` 是**同一套后端、不需要任何签名** —— 脚本全程只走这条。
>
> **登录密码只是 Base64**，不是 AES/RSA；连错 6 次会冻结 30 分钟，脚本内置失败计数。
>
> **滑块**是 AJ-Captcha blockPuzzle：前端加密算法已还原 + 本地模板匹配求缺口（零成本），OCR 只作兜底。
>
> 完整说明（坑位、实测记录、排错）：[README-绿地尊享签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E7%BB%BF%E5%9C%B0%E5%B0%8A%E4%BA%AB%E7%AD%BE%E5%88%B0.md)

</details>

<details>
<summary><b>欧普照明 opple_daily.py</b>  ·  <code>OPPLE_TOKEN</code></summary>

```bash
export OPPLE_TOKEN="备注#你的JWT"        # 必填，多账号换行或 & 分隔
export OPPLE_SHARE="on"                  # 案例分享自动做
export OPPLE_MALL="on"                   # 推送附带京东E卡进度
export OPPLE_JD_LIMIT="3"                # 推送里推几个面额
export OPPLE_DELAY="3-8"                 # 账号间随机延迟
export OPPLE_PUSH="on"                   # 推送开关
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `OPPLE_TOKEN` | ✅ | — | HS256 JWT，小程序「欧普照明」任意请求头里的 Access-Token |
| `OPPLE_SHARE` | ⬜ | `on` | 案例分享自动做（+20 分/日） |
| `OPPLE_MALL` | ⬜ | `on` | 推送附带京东E卡兑换进度 |
| `OPPLE_JD_LIMIT` | ⬜ | `3` | 推送里推几个 E 卡面额 |
| `OPPLE_DAILY_POINTS` | ⬜ | 自动 | 折算兑换天数用的日产出（签到 10 + 分享 20 = 30） |
| `OPPLE_MALL_LIMIT` | ⬜ | `40` | 日志里商城全量表最多几行 |
| `OPPLE_TEST_MODE` | ⬜ | — | `query` = 只查资产与商城，不签到不分享 |
| `OPPLE_DELAY` | ⬜ | `3-8` | 账号间随机延迟（秒） |
| `OPPLE_PUSH` | ⬜ | `on` | 推送开关 |

> Token 是 **HS256 JWT，有效期 30 天**（`exp - iat = 2592000`），**没有刷新接口**，过期只能重抓。
> 脚本会在推送里报「凭证有效期：剩余 N 天」，提前提醒。
>
> 每天产出：签到 10 分 + 案例分享 20 分 = **30 分**，连签 7 天额外 +20、14 天 +50。
> 京东E卡最低 5 元档需 498 分，按 30 分/天算约 14 天。
>
> 完整说明（Token 怎么拿、商城 47 件快照、推送排版规则、常见问题）：[README-欧普照明签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%AC%A7%E6%99%AE%E7%85%A7%E6%98%8E%E7%AD%BE%E5%88%B0.md)

</details>

<details>
<summary><b>波点音乐 bodian_cookie_entry.py</b>  ·  <code>BD_COOKIE</code></summary>

```bash
export BD_COOKIE="uid=...; token=..."      # 必填，本人 App 完整 Cookie
export BD_COOKIES="备注A|uid=..;token=.."  # 多账号，每行「备注|Cookie」

# 任务与节奏（可选）
export BD_TASKS="sign,floatBox,video,turnCard,listen,dine,lottery,gameTree"
export BD_MAX_ADS="20"                    # 单轮最多取几次广告
export BD_NORMAL_ROUNDS="25"              # 每轮普通任务次数
export BD_UPGRADE_MAX="50"                # 单条升级链最多档数
export BD_CLAIM_COOLDOWN_MIN="15"         # 每笔金币后随机冷却下限（秒）
export BD_CLAIM_COOLDOWN_MAX="17"         # 上界
export BD_MAX_RUNTIME="3900"              # 整轮上限（秒）
```

| 变量 | 必需 | 默认 | 说明 |
| :--- | :---: | :--- | :--- |
| `BD_COOKIE` | ✅ | — | 单账号完整 Cookie，需含 `uid` 与 `token` |
| `BD_COOKIES` | ⬜ | — | 多账号，每行 `备注|Cookie` |
| `BD_TASKS` | ⬜ | 见上 | 要跑哪些任务，逗号分隔 |
| `BD_MAX_ADS` / `BD_NORMAL_ROUNDS` / `BD_UPGRADE_MAX` | ⬜ | 20 / 25 / 50 | 广告轮数 / 普通任务次数 / 升级链上限 |
| `BD_CLAIM_COOLDOWN_MIN` / `_MAX` | ⬜ | 15 / 17 | **每笔金币成功后的随机冷却** |
| `BD_MAX_RUNTIME` | ⬜ | 3900 | 整轮上限秒数 |
| `BD_ACCOUNT_GAP_MIN` / `_MAX` | ⬜ | 60 / 180 | 多账号间隔秒 |

> **推荐用法**：只要一条 `BD_COOKIE` 就能跑。入口自动提 `uid`/`token` 并临时构造会话，
> 用完即删；设备协议模板随仓库提供（`bodian_device_profile.json`，**伪设备指纹，不含账号凭据**）。
>
> **不配也能跑的**：签到、开宝箱普通奖励、听歌上报与领奖、摇钱树签到与浇水都不依赖广告模板；
> 广告「取票 → marker 核销」需要自备 `bodian_mint_templates.json` / `bodian_report_template.bin`，
> 可用 `bodian_build_templates.py` 从自己设备的抓包 JSONL 离线生成。
>
> ⚠️ 所有用默认模板的人**共用同一台「设备」**，设备维度限流共享；要独立设备就自己生成模板
> 并配 `BD_CID_STATIC` / `BD_CID_SALT`。
>
> 完整说明（两种模式、源码文件清单、摇钱树签名、实测状态）：[README-波点音乐签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E7%AD%BE%E5%88%B0.md)
</details>

<details>
<summary><b>顺丰速运+ sf_qinglong.js</b>  ·  <code>SfsyUrl</code></summary>

```bash
export SfsyUrl="suuid=xxx; sessionId=xxx; _login_mobile_=xxx"   # 必填
export sfck="suuid"                            # 单填 suuid 时的补充
export sfsess="sessionId"                      # 单填 sessionId 时的补充
export sfcheck="1"                             # 自检模式
export sfkeep="1"                              # 保活模式
export sf_tasks="off"                          # 跳过任务只签到
```

</details>

<details>
<summary><b>其余微信小程序脚本</b>  ·  各脚本变量名见表格</summary>

统一格式 `export <变量名>= <凭证>`，多账号换行或 `#` 分隔。变量名见上表，每个脚本头部注释里也写了抓包位置。

---

</details>

## 七、更新说明

| 日期 | 内容 |
|:---|:---|
| **2026-12-22** | 🛒 **淘宝闪购 v1.7-miniprogram**：`shangou_daily.js` **默认开微信小程序环境伪装** —— H5 网关对桌面 / App UA 直接判 `405::行为受限` 并弹 TMD 滑块，改用小程序 UA + `Referer servicewechat` + `x-tap:wx` + 小程序 x-ele-ua + aladdin 并入 data 才放行<br>🏠 **新增住宅代理** `SHANGOU_PROXY`：机房 IP 被阿里信誉库标成代理，写接口回 `risk_check_error`，配一条住宅代理即可<br>🧩 **新增 `SHANGOU_X5SEC`**：幸运星任务的 TMD 滑块通行证；或走实验性平板桥接 `SHANGOU_BRIDGE`（frida 直连原生 MtopService）<br>⚙️ 新增可配节奏 `SHANGOU_PACE_*`（浏览 / 触发 / 领奖各自的随机等待）、`SHANGOU_UA`、任务开关 `SHANGOU_P2P`<br>📄 [环境变量说明-淘宝闪购.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/%E7%8E%AF%E5%A2%83%E5%8F%98%E9%87%8F%E8%AF%B4%E6%98%8E-%E6%B7%98%E5%AE%9D%E9%97%AA%E8%B4%AD.md) 与 [README-淘宝闪购签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%B7%98%E5%AE%9D%E9%97%AA%E8%B4%AD%E7%AD%BE%E5%88%B0.md) 同步更新（含排错表三条新症状）<br>🔒 隐私审查：默认坐标改中性值；作者助力位 `SHANGOU_AUTHOR_SHARE_ID` 只认环境变量，不入库 |
| **2026-12-19**（二） | 🎵 **波点音乐重做**：改为 **Cookie 直填版** —— 只需一条 `BD_COOKIE` 即可跑，新增 `bodian_cookie_entry.py`（建会话）+ `bodian_build_templates.py`（从自己设备抓包生成模板）<br>🔐 **移除脚本内硬编码的真机指纹与签名盐**（上一版把 `cid_static` / `cid_salt` 写在代码里，不该进公开仓库），改为 `BD_CID_STATIC` / `BD_CID_SALT` 私有配置<br>🌳 摇钱树客户端独立为 `_tree_pure_client.py`：`HMAC-SHA256(Base64解码(session_key), 规范请求串)`<br>📄 [README-波点音乐签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E7%AD%BE%E5%88%B0.md) 重写为九章（含「关于随包设备模板」的共用设备说明）<br>🔒 隐私审查：无 uid / token / Cookie；逆向报告与抓包导出未入库 |
| **2026-12-11** | ☁️ **雨云 v2.1**：`rainyun_signin.js` 定位到 Cap.js 判自动化的真因 —— instrumentation 会核对「页面与 Web Worker 对设备的说法是否一致」，**UA 写 Windows 而容器实际是 Linux**，这一条直接暴露<br>🔧 修法反直觉：**不覆盖 UA** + 有头 Chromium（Xvfb）+ **关掉**指纹补丁（补丁越多越容易被抓）<br>🧠 新增 `rainyun_headful` / `rainyun_min_free_mb` / `rainyun_stealth` / `rainyun_chrome` / `rainyun_ua` 五个变量，含内存守卫（<420MB 跳过浏览器）<br>✅ 2026-12-11 14:19 实测 `redeem 200` → 签到成功 +500 分<br>📄 README 补「资源占用实测」（青龙 2 核 1.7G：跑完 462MB 完全回收）<br>🔒 隐私审查：掩码手机号统一占位、移除青龙账号 ID 与本机路径 |
| **2026-12-09**（二） | 🔧 **修复 `oppo_store_daily.js` 启动即崩**：`ENV_SIGN_ACT is not defined` —— 上一次改头部时丢掉一个注释闭合符 `*/`，块注释从第 1 行一路吞到第 220 行，`ENV_SIGN_ACT` / `ENV_CREDITS_ADD` 等 11 个常量全被当成注释内容<br>🧪 验证方式改进：这类问题 `node --check` 查不出来（注释吞代码时语法依然合法），改为**下载仓库文件实跑**，退出码 0 才算过<br>🧹 顺手清掉 3 处日志里的 `附带脚本/` 本地路径前缀；本地源文件与仓库同步（补 `new Env` / `cron`） |
| **2026-12-09**（三） | 🚲 **哈啰出行更新**：`hellobike_welfare.js` **UA 改为五段可配置**（`HELLOBIKE_UA_OS` / `_CHROME` / `_WX` / `_XWEB` / `_MP`），默认只留「Windows 微信小程序 web-view」通用形态，整串 `HELLOBIKE_UA` 仍可一键覆盖<br>🔍 新增 `--preview`（打印推送原文不发通知）与 `--check`（只验登录态与票据到期，失效返回 1）<br>🎬 抵扣通道观看数可调：`HELLOBIKE_ALIPAY_ROUNDS`（默认 10，该通道单周期上限 500）<br>📍 坐标默认改中性 `116.397428` / `39.90923`（原为抓包地），建议改成自己常驻地<br>📄 [README-哈啰签到.md](README-哈啰签到.md) 首次发布（环境变量全表 / UA 分段 / 边界说明）<br>🔒 隐私审查：移除真机 UA 示例、token 前缀打码、坐标中性化 |
| **2026-12-04** | 💡 **新增欧普照明**：`opple_daily.py`（每日签到 10 分 + 案例分享 20 分、会员资产与等级、京东E卡兑换进度带「还差多少分 / 预计几天」，推送按微信读书单行 Bullet 排版）<br>📄 [README-欧普照明签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E6%AC%A7%E6%99%AE%E7%85%A7%E6%98%8E%E7%AD%BE%E5%88%B0.md) 含 Token 获取、商城 47 件快照与常见问题<br>🔒 隐私审查：移除真实 JWT 前缀、掩码手机号、青龙地址与抓包文件路径 |
| **2026-12-04**（二） | 🛍 **OPPO 商城 v1.3**：`oppo_store_daily.js` **移除密码登录**（`oppo_account` 那套变量全部作废）—— 11208 风控是账号级不是 IP 级，重试只会延长锁定；签到活动 ID 改为页面 `activityInfo` 自动发现 + 周期守卫；`launchChrome` 清僵尸 CDP 修青龙 `Page.enable` 超时<br>⚡ 跑一次 **2 秒**（原来启动浏览器 109 秒）<br>📄 [README-OPPO商城签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-OPPO%E5%95%86%E5%9F%8E%E7%AD%BE%E5%88%B0.md) 首次发布<br>🔒 隐私审查：无手机号 / 真实令牌 / 青龙凭据 / 本机路径 |
| **2026-12-03** | 🔧 **修复青龙拉库识别不了脚本名**：50 个脚本的头部统一补 `new Env('任务名')`，青龙现在直接显示中文任务名而不是文件名<br>⏰ 33 个可运行脚本补 `cron "..."`（带引号），拉库即自动建定时任务；17 个辅助模块只给名字不建任务<br>🐛 修 `hqcsh.js` / `htmwg.js` / `zippo.js` 的 cron 缺引号（原本写 `cron 0 6,18 * * *`，青龙认不出来）<br>📄 快速开始补拉库命令与排错说明 |
| **2026-12-02** | 🛒 **淘宝闪购 v1.1**：`shangou_daily.js` 握手接口改用业务接口 `mtop.alsc.user.session.ele.check` 拿**用户级** `_m_h5_tk` —— 原先走匿名接口 `mtop.common.gettimestamp` 只给游客令牌，拿它调签到/领奖会叠风控分，机房 IP 直接 `USER_RISK`<br>🔧 请求头构造收敛到 `headers()` 方法，`x-umt` / `x-utdid` / `x-ele-ua` 统一带上<br>📄 说明补 `USER_RISK` 排错项与文件清单<br>🔒 隐私审查：默认坐标改中性值，无手机号 / Cookie / 本机路径 |
| **2026-12-02**（二） | 🏨 **新增绿地尊享会**：`lvdi_zunxiang_signin.js`（H5 免签通道 + 账号密码登录 + CK 自动续期 + AJ-Captcha 滑块自解，连签 1~6 天 +5 分、第 7 天 +15 分，奖励自动领取）<br>📄 [README-绿地尊享签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E7%BB%BF%E5%9C%B0%E5%B0%8A%E4%BA%AB%E7%AD%BE%E5%88%B0.md) 含「为什么只走 H5 域名」、滑块算法还原与实测记录<br>🔒 隐私审查：移除青龙地址与密码、真实手机号、memberId、openid 与 memberToken |
| **2026-12-02**（三） | 🚫 **新增彩云天气去广告（Quantumult X 规则）**：`caiyun_ad.js` + `caiyun.qx.rewrite.conf` + `caiyun.qx.adreject.list` + `caiyun.qx.boxjs.json`（iOS 7.63.5 全量抓包 1061 条 / 53 域名；开屏 010/011、信息流原生 020/021/022/030/031/032、插屏 041/042、元启之光聚合 SDK 四接口、双域 SSP 竞价、首页弹窗含 `ad_on_close` 二次曝光、`AD20~AD32` 卡片位重排、`guide_svip` 推广卡，一律「返回结构合法空响应」而非断连，不进失败重试分支）<br>📄 [README-彩云天气去广告.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E5%BD%A9%E4%BA%91%E5%A4%A9%E6%B0%94%E5%8E%BB%E5%B9%BF%E5%91%8A.md) · [逆向报告](https://github.com/yang7758258/ohhh_QL-Script/blob/main/REPORT-%E5%BD%A9%E4%BA%91%E5%A4%A9%E6%B0%94%E9%80%86%E5%90%91.md)<br>🔒 隐私审查：规则与报告不含 device_id / user_id / idfv / 业务 token，抓包内标识符全部脱敏 |
| **2026-12-01** | 🏬 **龙湖天街 v1.1**：`longhu_signin.js` 风控滑块改为**自动求解** —— 遇 `8040012` / `8040016` 自动调 `lhbili/` 解一次并重签，拿到 `X-LF-DXRisk-Captcha-Token` 立即重发，不用再去 App 手动拖<br>🧩 新增 `lhbili/` 滑块求解模块（第三方 MIT 原样引入，OpenCV 缺口识别 + 贝塞尔轨迹 + AC 编码）<br>☁️ **雨云 v2.0**：`rainyun_signin.js` 适配站点改版 —— 腾讯 TCaptcha 下线，换自建 Cap.js（4×hashwx + 指纹采集），改为浏览器主链路，不再需要 `rainyun_cap.py` 与 Python<br>📄 两份说明同步更新，文件清单改为仓库视角<br>🔒 隐私审查：移除本机 python 路径、真实手机号与账号 ID |
| **2026-12-01**（二） | 🛒 **新增淘宝闪购**：`shangou_daily.js`（饿了么 H5 mtop 网关，闪购抽免单 1-1-2-3-5 连签累进 + 幸运星签到与任务集合 3112，纯 HTTP 零依赖）<br>🎵 **新增酷狗概念版**：`kugou_concept_daily.js` + `kugou_withdraw.js`（签到 + 全任务刷金币 + 余额提现整点抢库存，签名 `md5(SALT+params+body+SALT)` 用 57 条真实请求验证）<br>📄 四份说明一并发布（含环境变量全表、扫码取 CK 工具说明）<br>🔒 隐私审查：移除青龙地址、真实 userid/token/mid/dfid、抓包路径与作者账号 ID |
| **2026-11-22** | 🍔 **新增麦门认证机**：`maimen_signin.js`（麦当劳官方 MCP 三环闭环 —— 领券 `available-coupons` → `auto-bind-coupons` → 卡包回读对账、抽奖 `query-lottery-info` → `draw-lottery` 读过门槛才抽、活动钩子 `campaign-calendar` 含餐段判定；临期券预警 + 积分余额，纯 HTTP 无第三方依赖）<br>📄 [README-麦门认证机签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E9%BA%A6%E9%97%A8%E8%AE%A4%E8%AF%81%E6%9C%BA%E7%AD%BE%E5%88%B0.md) 含推送排版规则与限频说明<br>🔒 隐私审查：仓库文件不含 MCP Token、青龙地址、手机号与本机路径 |
| **2026-11-22** | 📱 **新增快手极速版四件套**：`ks_nebula_daily.js`（签到 + 开宝箱 + 任务卡领奖 + 51 任务上报，纯 HTTP 零依赖）、`ks_duck_signin.js`（招财鸭签到 / 喂食 / 领奖 / 饲料仓 / 饲料雨，Playwright 跑真实页面）、`ks_catch_duck.js`（抓鸭子 init → report 自动上报）、`ks_ios_watch.js`（看视频，网关驱动 App 真实播放）<br>📄 [README-快手极速版.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E5%BF%AB%E6%89%8B%E6%9E%81%E9%80%9F%E7%89%88.md) 含 kpn 坑、返回码对照与能力边界（诚实版）<br>🔒 隐私审查：移除作者内网 IP 与设备地址，四份脚本无手机号 / Cookie / 青龙凭据 |
| **2026-11-15** | 🚲 **新增哈啰出行**：`hellobike_welfare.js`（福利中心签到 + 连签奖励金 20/40/60/80 积分、激励视频阶梯 12/10/10/7、看视频抵扣、积分与奖励金结算播报）<br>🔒 隐私审查：抓包定位改为环境变量可覆盖 + 中性默认，移除地市名 |
| **2026-11-15** | 🦢 **新增小天鹅**：`xiaotiane_daily.js`（鹅仔签到 / 鹅仔日常任务 / 鹅仔工作 / 喂青草 / 数字头像任务，账号密码登录走美的 UC 统一认证，Bearer 10 天滚动续期）<br>🛍 **新增名创优品 MINISO**：`miniso_signin.js`（签到领 mini币 / 周期任务自动浏览并领奖 / 当日 mini币结算播报）<br>🔒 隐私审查：两份脚本均无手机号、token、内网地址与本机路径<br>🧹 脚本内只保留代码注释与作者声明，不含使用说明等额外文档 |
| **2026-11-14** | 🥛 **新增活力伊利**：`yili_daily.js`（每日签到 + 0 元抽奖 + 积分回显，签到状态/签到/日历三路交叉确认，403/WAF 两档绕过，推送按 iPhone 气泡 34 列排版）<br>🔑 取 token 只需抓一次包，从请求头复制 `access-token`，无需额外工具<br>📄 [README-伊利签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E4%BC%8A%E5%88%A9%E7%AD%BE%E5%88%B0.md) 含 ck 寿命推算与状态语义说明<br>🔒 隐私清理：取 ck 工具不内置青龙地址/账号/密码，连接信息只从环境变量读；文档手机号与本机路径全部脱敏 |
| **2026-11-10** | 🏬 **新增龙湖天街**：`longhu_signin.js`（小程序 + APP 双入口签到、token 滑动续期 30 天、顶象设备指纹、紧凑推送）+ `longhu_dxrisk.js`（XXTEA 指纹签发模块）+ `龙湖取Token.exe`（手机号 + 验证码直接换 token，附 `TakeToken.cs` 源码可自行编译）<br>☁️ **新增雨云**：`rainyun_signin.js`（签到 +500 积分、腾讯点选验证码自动过、7 天会话复用）+ `rainyun_cap.py`（提示切分 + 候选检测 + 双通道打分）<br>📄 两份项目说明一并发布<br>🔒 隐私清理：取 Token 工具与抓包脚本不内置任何青龙地址/账号/密码，连接信息只从环境变量读；文档中的手机号、用户 ID、本机路径全部脱敏 |
| **2026-11-07** | 📮 **中国联通** `unicom_signin.js` v1.3：推送新增**紧凑排版**（`unicom_push_style` = simple/full），一账号一行、扩展任务压一行，full 保留旧版逐条明细<br>📖 补全接口与坑位说明：鉴权最小集（43 → 1 个 cookie）、密码登录四步、失效码字典、token 寿命实测 25.5h<br>🧩 新增 `unicom_cmf.py` 云盘活动包装器（乘风破浪2026），复用 ecs_token 走二级缓存登录<br>📄 新增 [README-中国联通签到.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0.md) 完整说明<br>🔒 隐私清理：移除作者本机绝对路径，UA 系统版本改由环境变量控制 |
| **2026-11-04** | 🎈 **OPPO 取 CK 工具 v1.2**：抓到凭据后**先校验再用**——逐个候选打会员信息接口，接口认了才收，失败会打印每个候选的原因（`code=5008` 过期 / `login=false` 登录没落稳 / `HTTP 403` 被拦）<br>🔧 **凭据优选** TOKENSID（约 30 天）＞ NEWOPPOSID（约 1 天）<br>🖥 面板显示校验结果：类型 / 账号名 / 积分 / 有效期<br>📄 新增 [README-OPPO取CK工具.md](https://github.com/yang7758258/ohhh_QL-Script/blob/main/README-OPPO%E5%8F%96CK%E5%B7%A5%E5%85%B7.md) 完整说明<br>📦 [v1.2 exe](https://github.com/yang7758258/ohhh_QL-Script/releases/tag/v1.2) 已发布 |
| **2026-11-03** | 🐞 **中国联通** 修复「设备登录过多」：设备码改为按账号确定性派生（`unicom_auto_login.py` 去掉写死常量、`unicom_signin.js` 不再每次随机、`chinaUnicom.py` 的 uuid / sdkuuid / 云盘设备号统一派生），同一账号永远同一台设备<br>🔒 UA 去掉真机型号（iPhone17,1 / iOS 26.6.1），改为中性机型，可用 `unicom_device_model` / `unicom_device_os` / `unicom_device_seed` 覆盖 |
| **2026-11-02** | 📄 **新增** OPPO 商城四件套：`oppo_store_daily.js`（签到 + 日常任务 + 活动任务 + 抽奖 v1.1）、`oppo_login.js`（账号密码登录 / 取 CK 核心）、`oppo_ck_panel.js` + `oppo_ck_panel.html`（短信登录取 CK 面板）<br>🔧 统一「项目名称 + 更新说明」头部标识，修正头部版本号与运行时横幅不一致 |
| **2026-11-01** | 🔧 **中国联通** `unicom_signin.js` v1.3：补齐 token 失效自动续期链路<br>🔧 **中国联通** `unicom_auto_login.py`：验证码服务地址改为环境变量，移除硬编码<br>📦 **仓库整理**：全脚本补充「项目名称 + 更新说明」头部标识<br>🧹 **隐私清理**：清除脚本内的手机号、内网 IP、个人信息<br>🗂️ **结构清理**：移除废弃目录，README 重写并修正全部链接<br>📄 **新增** `unicom_auto_login.py` / `cap_solver.py`<br>📄 **新增** `chinaUnicom.py`（全功能 v1.0.5）+ `unicom_tasks.py`（全任务包装器），扩展任务链路打通 |
| 2026-10-20 | 顺丰速运+ v3 抓包实证版 |
| 2026-02-06 | Keep 奖牌新增 |
| 2026-02-05 | 麦斯威尔福利社优化浇水逻辑 |
| 2024-06-18 | 仓库初始版本 |

---

## 八、常见问题

**Q：提示「未登录 / 0001」？**  
Token 过期。重新抓包更新环境变量；联通 `unicom_signin.js` 配了密码会自动续期。

**Q：签到成功但没到账？**  
看脚本日志里的返回码。`0002` 是今天已签到（幂等，不是错误），`0329` 是任务失败（软失败，可跳过）。

**Q：多个账号怎么写？**  
换行，或用 `#` / `&` 分隔（各脚本头注释里注明了该脚本支持的分隔符）。

**Q：脚本跑完没推送？**  
把 `sendNotify.js` 一起放到同目录，并配置推送环境变量。

---

### [群组直达 | 我与我周旋久，宁做我](https://t.me/Mist154)
### [频道直达 | 夜色四合，平安喜樂](https://t.me/Mist153)

### See You.

---

## 九、声明

- 这里的脚本只是自己学习的一个实践。
- 仅用于测试和学习研究，禁止用于商业用途，不能保证其合法性、准确性、完整性和有效性，请根据情况自行判断。
- 仓库内所有资源文件，禁止任何公众号、自媒体进行任何形式的转载、发布。
- `Mist` 对任何脚本问题概不负责，包括但不限于由任何脚本错误导致的任何损失或损害。
- 间接使用脚本的任何用户，包括但不限于建立 VPS 或在某些行为违反国家/地区法律或相关法规的情况下进行传播，`Mist` 对于由此引起的任何隐私泄漏或其他后果概不负责。
- 如果任何单位或个人认为该项目的脚本可能涉嫌侵犯其权利，则应及时通知并提供身份证明、所有权证明，我们将在收到认证文件后删除相关脚本。
- 任何以任何方式查看此项目的人或直接或间接使用该 Script 项目的任何脚本的使用者都应仔细阅读此声明。`Mist` 保留随时更改或补充此免责声明的权利。一旦使用并复制了任何相关脚本或 Script 项目的规则，则视为您已接受此免责声明。
- 您必须在下载后的 24 小时内从计算机或手机中完全删除以上内容。
