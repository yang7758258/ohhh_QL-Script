# 淘宝闪购（饿了么）· 青龙每日任务

> 一个脚本跑完两件事：**闪购抽免单**（签到 + 抽奖 + 任务）与 **幸运星**（签到 + 做任务领星 + 可选夺宝）。
> 入口：`task shangou_daily.js`；v1.7-miniprogram，默认走微信小程序环境。

---

## 一、当前状态（重要，先看这段）

| 项 | 状态 |
| :--- | :--- |
| 版本 | **`v1.7-miniprogram`**（2026-12-22） |
| 通道 | H5 mtop 网关，**默认走微信小程序环境**（UA + Referer + x-tap + x-ele-ua） |
| 接口链路 | ✅ 免单签到 / 抽奖 / 任务打点 / 领奖 / 幸运星首页 / 幸运星任务 |
| 设备令牌 | 领奖打点必需 `SHANGOU_UMT`；缺失时日志会提示「设备令牌 缺失（领奖会被判风险）」 |
| 机房部署 | 需配 `SHANGOU_PROXY`（住宅代理），否则写接口被判代理 IP |
| 幸运星 TMD | 用 `SHANGOU_X5SEC` 通行证，或走平板桥接 `SHANGOU_BRIDGE`（实验） |

脚本在 Cookie 失效时只发 1 个请求就退出，日志写：

    ⚠️ 会话  Cookie 已失效（FAIL_SYS_SESSION_EXPIRED），请更新 SHANGOU_CK

自查当前生效配置：

```bash
node shangou_daily.js --print-config    # 敏感值自动打码
```

### 换 Cookie（30 秒）

```powershell
# ① 抓包：App 里进「淘宝闪购 → 免单 / 幸运星」页，导出 HAR（QX / Reqable / Charles 都行）
# ② 一条命令：自动提取 + 在线校验 + 写入青龙
cd "脚本所在目录\附带脚本"
python grab_shangou_ck.py --har "D:\抓包\shangou.har"

# 也可以直接给 Cookie 串 / cURL
python grab_shangou_ck.py --cookie "SID=...; cookie2=...; unb=..."
python grab_shangou_ck.py --curl   "<浏览器里复制出来的 cURL>"

# ③ 立刻试跑并回读日志
python deploy_shangou.py --run
```

校验通过的样子：

    ✅ 有效｜今日未签到｜连签周期 5 天
    青龙 SHANGOU_CK 已更新

---

## 二、脚本做什么

```
① 免单签到      querysigninfo → 未签则 recordsignin（连签 5 天 12 次：1-1-2-3-5）
② 抽免单        md.homepage 读提示 → 仅当「今日可抽」才调 icondraw，最多 SHANGOU_DRAW_MAX 次
③ 幸运星签到    interact.center.homepage → signinandreceive（带 copyId + actCode/sceneCode/prizeMark/signInDay）
④ 幸运星任务    3112 集合：pageview / trigger 打点 → 重查 → receiveprize 领星
⑤ 免单任务      2602 集合：同一套任务引擎，bizScene=ETMD
⑥ 夺宝（可选）  SHANGOU_LOTTERY=1 时才抽
⑦ 收尾          重拉首页报余额与今日增量
```

风控处理：命中 `RISK_USER` / `FAIL_BIZ_USER_RISK` 立即停写；命中 `SESSION_EXPIRED` 整轮退出。**不做无意义重试**。
节奏控制：浏览打点 **5–10 秒随机**、三方触发 **3–5 秒**、领奖 **2.2–3.1 秒**，单轮全流程约 2–4 分钟。

---

## 三、环境变量（全部集中在 CONFIG，一处配置）

> 📘 **完整逐项说明见 [环境变量说明.md](环境变量说明.md)**：包含每个变量怎么取、格式要求、多账号写法、依赖关系、报错对照表、可直接复制的完整示例。

所有变量都在脚本顶部的 `CONFIG` 里解析，模板见项目根 `.env.example`。
改完可先自检：`node shangou_daily.js --print-config`（敏感值自动打码）。

### 3.1 必填

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `SHANGOU_CK` | 必填 | `备注#Cookie`；多账号换行或 `&` 分隔 |
| `SHANGOU_UMT` | 必填 | 真机 umid 令牌（抓包 App 请求的 `x-umt`），**领奖/打点必需** |

### 3.2 建议填写

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `SHANGOU_UTDID` | 空 | 设备 utdid（抓包 `x-utdid`） |
| `SHANGOU_ELE_UA` | 空 | App UA（抓包 `x-ele-ua`） |
| `SHANGOU_LAT` / `SHANGOU_LNG` | 中性默认值 | 经纬度，影响券池与投放校验 |
| `SHANGOU_CITY_ID` | `126` | 城市 ID（抽免单用） |

### 3.3 模块开关

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `SHANGOU_TASKS` | `on` | 任务模块（打点/领奖） |
| `SHANGOU_LOTTERY` | `0` | `1` 才抽幸运星夺宝 |
| `SHANGOU_P2P` | `on` | **默认开启**；写 `off` 关闭助力 |
| `SHANGOU_PUSH` | `on` | 推送开关 |
| `SHANGOU_DRAW_MAX` | `6` | 免单抽奖单轮上限 |
| `SHANGOU_DELAY` | `8` | 多账号间隔秒 |
| `SHANGOU_DEBUG` | `0` | `1` 打印风控命中细节 |

### 3.4 助力（作者位）

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `SHANGOU_AUTHOR_CODE` | `724W87` | 作者邀请码，仅用于日志展示 |
| `SHANGOU_AUTHOR_SHARE_ID` | 内置作者值 | 作者助力位；**会过期**（`SHARE_HAVE_EXPIRED`），过期后用 `p2p_helper.py --code` 重新取 |
| `SHANGOU_AUTHOR_ACT_ID` / `_P2P_ID` | 内置 | 作者活动的 actId / p2pId |

开了 `SHANGOU_P2P=1` 后，日志先打印**自己的助力码**和**作者助力码**，然后按**链式互助**执行：

```
助力链：作者 ← 第1个CK ← 第2个CK ← 第3个CK …
        （第1个CK 助作者；第2个CK 助第1个CK；第3个CK 助第2个CK，以此类推）
```

即：**每个账号用自己的 Cookie 助力「作者 + 其他所有账号（除自己）」**，形成全互联互助。多账号写在 `SHANGOU_CK` 里，一次运行全部互相助力一遍（作者永远是第一个被助力的对象）。

多账号写法（每账号可独立指定 umt，Cookie 别带换行）：

    # 基础写法：备注#Cookie（umt 用全局 SHANGOU_UMT）
    大号#SID=xxx; cookie2=yyy; unb=111
    小号#SID=zzz; cookie2=www; unb=222

    # 进阶写法：备注#Cookie#umt#utdid#eleUa（后三段可省）
    # 用于每个账号的设备令牌不同（多设备抓包）的场景
    大号#SID=xxx; cookie2=yyy; unb=111#大号umt#大号utdid
    小号#SID=zzz; cookie2=www; unb=222#小号umt#小号utdid

    # 多账号用「&」或换行连接，写进同一个 SHANGOU_CK

### 3.5 v1.7 新增：环境伪装 / 出口 / 人机验证

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `SHANGOU_MP` | `1`（开） | **微信小程序环境伪装**。开 = 小程序 UA + `Referer: servicewechat.com` + `x-tap:wx` + 小程序 x-ele-ua + aladdin 并入 data |
| `SHANGOU_MP_APPID` | `wxece3a9a4c82f58c9` | 饿了么小程序 appid |
| `SHANGOU_MP_WXVER` | `8.0.58` | 微信版本号（拼小程序 UA） |
| `SHANGOU_MP_VERSION` | `12.8.8` | 小程序版本（拼 x-ele-ua） |
| `SHANGOU_PROXY` | 空 | **机房必填**。出口代理 `http://user:pass@host:port`；不填会被判代理 IP，写接口全拦 |
| `SHANGOU_X5SEC` | 空 | TMD 滑块通行证。真机手动过一次后，把 Cookie 里的 x5sec 值填这里 |
| `SHANGOU_BRIDGE` | 空 | （可选/实验）平板 frida 桥接 `http://127.0.0.1:18990`，留空即纯 HTTP |
| `SHANGOU_UA` | App 默认 | 请求 UA，默认与饿了么 App 原生一致，建议按抓包填 |

**为什么默认开小程序伪装**：H5 网关对桌面 / App UA 直接判 `405::行为受限` 并弹 TMD 滑块（`FAIL_SYS_USER_VALIDATE`）；
换成微信小程序 UA + `Referer servicewechat` + `x-tap:wx` + 小程序 x-ele-ua + aladdin 并入 data 才放行。

**更多可调**（完整表见 [环境变量说明.md](环境变量说明.md)）：

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `SHANGOU_PACE_VIEW_MIN` / `_MAX` | 5000 / 10000 | 浏览打点等待（毫秒） |
| `SHANGOU_PACE_TRIGGER_MIN` / `_MAX` | 3000 / 5000 | 三方触发等待 |
| `SHANGOU_PACE_CLAIM_MIN` / `_MAX` | 2200 / 3100 | 领奖前等待 |
| `SHANGOU_P2P` / `SHANGOU_DEBUG` | on / 0 | 助力开关 / 调试打印 |
| `SHANGOU_AUTHOR_SHARE_ID` / `_UID` | 空 | 作者助力位已改为只认环境变量，不入库 |

---

---

## 四、本地调试

```powershell
cd "脚本所在目录"
node shangou_daily.js --dry          # 只读巡检
node shangou_daily.js --draw         # 只抽免单
node shangou_daily.js --print-config # 打印生效配置（敏感值打码）
node shangou_daily.js           # 真跑
node _selftest_shangou.js             # 离线自检（本地工具，未随仓库发布）
```

---

## 五、日志长什么样

    淘宝闪购每日任务 v1.7-miniprogram · 1 个账号 · 设备令牌 1/1

    ┌─ 淘宝闪购 · 你的unb ──────────────────────────────
    │ ✅ 免单签到    签到成功：连签第 2/5 天，今日 +1 次机会（本轮累计 12 次）
    │ ℹ️ 免单抽奖    共抽 2 次｜机会已用尽
    │ 　└ 抽奖      第 1 次：免单卡 ×1
    │ 　└ 抽奖      第 2 次：免单卡 ×1
    │ ✅ 幸运星签到  签到成功：连签第 3 天，今日 +288 星
    │ ℹ️ 幸运星任务  完成 21 项｜领奖 9 项｜共 +695 星
    │ 　└ 蚂蚁森林               +80 星
    │ 　└ 三方换量-快手           +80 星
    │ 　└ 二方换量-闲鱼           +80 星
    │ 　└ 二方换量-一淘           +80 星
    │ 　└ 三方换量-百度           +80 星
    │ 　└ 二方换量-飞猪           +80 星
    │ 　└ 淘宝视频tab2            +55 星
    │ 　└ 商业化-互动             +60 星
    │ 　└ 已完成未计星            西典×2、庄园
    │ ℹ️ 免单任务    完成 5 项｜领奖 4 项｜获免单卡 4 张
    │ 　└ 淘宝视频tab2            免单卡 ×1
    │ 　└ 内贸-安心权益           免单卡 ×1
    │ ℹ️ 幸运星      余额 6531（+983）
    └──────────────────────────────────────────

---

## 六、排错

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| `Cookie 已失效（SESSION_EXPIRED）` | 登录态 SID 被作废（App 重登/多设备挤占/风控）；`_m_h5_tk` 会自动续，SID 不会 | 换 Cookie（见第一章）；一次抓包一般可用 2–4 天 |
| `任务领奖 风控中止` | 账号级 RISK_USER | 停 24h 再试；换出口 IP；别手动反复补跑 |
| `USER_RISK` / 签到接口全挂但 Cookie 是新的 | 握手拿到的是**游客级** `_m_h5_tk`（公共接口只给游客令牌） | v1.1 起改用业务接口 `mtop.alsc.user.session.ele.check` 拿用户级令牌；机房 / 云服 IP 更容易被判，优先家宽出口 |
| `405::行为受限` / 一调就弹 TMD 滑块 | H5 网关不认桌面 / App UA | v1.7 默认已开小程序伪装（`SHANGOU_MP=1`）；别把它关掉 |
| `risk_check_error` / 写接口全拦 | 机房 IP 被阿里信誉库标成代理 | 配 `SHANGOU_PROXY` 住宅代理 |
| `FAIL_SYS_USER_VALIDATE`（幸运星任务） | TMD 滑块没过 | 填 `SHANGOU_X5SEC`（真机手动过一次取 x5sec），或走 `SHANGOU_BRIDGE` 平板桥接 |
| `免单抽奖 未抽：NO_COUPON_LEFT` | 当日券池抽空 | 正常，次日自动继续 |
| `免单抽奖 未抽：SNS_DRAW_CHANCE_NOT_ENOUGH` | 机会用尽 | 正常 |
| `幸运星签到 签到模块异常 SIGN_IN_QUERY_FAILED` | 服务端未下发签到组件（活动期/灰度/账号态） | 属服务端行为，脚本自动跳过不报错 |
| 推送没收到 | `SHANGOU_PUSH=off` 或 sendNotify 缺文件 | 检查环境变量与 `sendNotify.js` |

青龙里单独跑一次：

```bash
cd /ql/data/scripts && node shangou_daily.js
# 或直接点面板上的「运行」
```

---

## 七、文件清单

**仓库里（平铺在根目录）：**

~~~text
shangou_daily.js            青龙入口（唯一需要上传的脚本）
sendNotify.js               推送模块副本
README-淘宝闪购签到.md        本文档
环境变量说明-淘宝闪购.md       环境变量全表 + 典型场景配置
~~~

**本地开发工具（未随仓库发布）：**

~~~text
deploy_shangou.py           一键部署（上传 / 环境变量 / 定时 / 停旧任务）
grab_shangou_ck.py          Cookie 提取 + 校验 + 写青龙
verify_shangou_ck.js        单独校验一份 Cookie 是否可用
_selftest_shangou.js        离线自检
frida_mtop_bridge.py        平板 mtop 桥接服务（SHANGOU_BRIDGE 用，本地工具）
REPORT-淘宝闪购免单与签到逆向.md  协议与签名分析
~~~

**⚠️ 本机运行产物，含凭据，切勿提交：**

~~~text
shangou_cache.json          运行态缓存
shangou_state.json          当日状态
shangou_ck.txt              抓到的 Cookie（如果有）
~~~
