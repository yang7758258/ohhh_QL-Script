# 绿地尊享会小程序 · 青龙自动签到（账号密码 + 自动续期 CK）

<!-- ----------------------------------------------------------------------
  项目名称：绿地尊享会（每日签到 + 连签奖励）
  脚本文件：README-绿地尊享签到.md
  更新说明：
    2026-12-02  Mist  仓库首发：完整说明（H5 免签通道、账号密码登录、滑块自解、环境变量全表）
 ------------------------------------------------------------------------- -->


> 脚本：[lvdi_zunxiang_signin.js](lvdi_zunxiang_signin.js)
> 抓包：[cdn1.dcloud.net.cn_2026_10_22_22_27_06.har](../cdn1.dcloud.net.cn_2026_10_22_22_27_06.har)
> 小程序：`wx17d27ce1cca04bd7`（绿地尊享）· H5 域名 `wx4a359c7b9ddf878b.wx.gcihotel.net`
> 签到活动码：`LDJFQD`（每周前 6 天 +5 分，第 7 天 +15 分）

---

## 一、三分钟上手

### 1. 青龙里配环境变量

| 名称 | 值 | 必需 | 说明 |
|---|---|---|---|
| `ld_account` | `手机号#mypassword` | ✅ | **必需**。手机号`#`密码，多账号换行 |
| `ld_openid` | `oPV0A7...` | ⚠️ | **强烈建议填**。微信 openid，签到接口会校验（见 1.1） |
| `ld_ck` | `GC_...` | ❌ | 手上已有 memberToken 时可填，一行一个，按顺序对应账号 |
| `ld_ocr` | `http://IP:6688\|账号\|密码` | ❌ | 滑块识别的 OCR 兜底（AntiCAP），本地识别失败时才用 |
| `ld_relogin` | `auto` | ❌ | `auto`/`always`/`never`，默认 auto（失效才登录） |
| `ld_delay` | `5-10` | ❌ | 多账号之间的间隔秒数 |
| `ld_claim` | `on` | ❌ | 连签奖励自动领取，默认 on |
| `ld_signcode` | `LDJFQD` | ❌ | 签到活动码，一般不用改 |
| `ld_push_md` | `off` | ❌ | 设 `on` 用 markdown 排版推送 |
| `TYpush` | `auto` | ❌ | 设 `off` 关掉推送 |
| `ld_debug` | `off` | ❌ | 设 `on` 打印滑块坐标/相似度等调试信息 |

### 1.1 `ld_openid` 怎么拿（重要，30 秒搞定）

签到接口**必须**带一个真实 openid，缺了会失败（详见第三节末尾那个坑）。拿法：

微信打开绿地尊享小程序 → 进签到页 → Reqable 过滤 `wechatSign` → 看请求 body 里的
`"openid":"oPV0A7..."`，复制那个值填进 `ld_openid`。

> 只填一次。之后脚本自动写进缓存（`.ldzx_ck.json`）永久复用。
> 如果哪天已经签过到，脚本还能从签到记录里自动回捞；
> 但**首次（当天还没签）必须由你提供一次**，因为服务端没有反查 openid 的接口。

### 2. 建定时任务

```
名称：绿地尊享签到
命令：task lvdi_zunxiang_signin.js
定时：20 8 * * *
```

> 为什么不在 0 点跑：平台当天的签到记录是 0 点开始算的，早上 8 点跑最稳，
> 也不会跟别的人流撞在一起。

### 3. 先手动跑一次

```bash
node lvdi_zunxiang_signin.js          # 正常签到
node lvdi_zunxiang_signin.js --dry    # 只登录查状态，不签到（第一次建议用这个）
```

正常输出长这样：

```
🏨 绿地尊享会 · 每日签到 · 1 个账号
   活动 LDJFQD · 每周前六天连续签到获得5积分，第七天获得三倍积分（15积分）…

   🔑 滑块 OCR 就绪（admin）
   OCR 兜底 已启用 · 失效才登录 · 间隔 5-10 秒

▌账号 1/1  185****0000 ───────────────────────────────────
   🔐 正在用手机号+密码登录…
   🔑 登录成功（185****0000 · 尊享会）
   📅 今日未签（连续 1 天 · 本月 1 天）
      ✓ 滑块通过（本地匹配，x=171）
   ✅ 签到成功 +5 分（连续 2 天）
   💰 余额 10

──────────────────────────────────────────────────────────
📊 ✅ 1 成功 · 💤 0 已签 · ❌ 0 失败
   185****0000    +5分     余额 10
```

---

## 二、为什么只走 H5 域名（省掉网关签名）

这个小程序有两条链路，同一个后端：

| 链路 | 域名 | 网关签名 |
|---|---|---|
| 小程序原生层 | `api.wx.gcihotel.net/guardian/api/...` | **要**：`X-Gw-Key / X-Gw-Nonce / X-Gw-Timestamp / X-Gw-Signature`（HMAC，密钥只在 wxapkg 里） |
| H5 内嵌页 | `wx4a359c7b9ddf878b.wx.gcihotel.net/api/...` | **不要** |

实测：把 `guardian/api/member/memberLogin.json` 原样搬到 H5 域名下的
`api/member/memberLogin.json`，参数一字不改 → `200 + result:1`。

所以脚本全程走 H5 域名，**一个签名都不用算**。

---

## 三、登录（这就是"续期 CK"的实现）

```
POST https://wx4a359c7b9ddf878b.wx.gcihotel.net/api/member/memberLogin.json
     ?loginId=手机号
     &loginPassword=Base64(密码)          ← 嗯，就是明文 Base64
     &hotelGroupCode=GIHG&hotelGroupId=1&hotelCode=0
     &appid=wx17d27ce1cca04bd7&componentAppid=wxe715bd146a4e468b
body: {}
```

返回 `retVal` 里直接给：`memberId`、`memberToken`（`GC_` + Base64 十六进制串）、
`pointBalance`、`cardId`、`cardLevelDescript`、`couponNum`。

> 验证密码只是 Base64：抓包里两段密文 `WXEwMzEyLi4=` 解开就是明文密码本身，
> 和输入框里敲的一模一样，没有 AES 也没有 RSA。

**CK 续期策略**（`ld_relogin`）：

| 值 | 行为 |
|---|---|
| `auto`（默认） | 先拿缓存 token 查一次签到状态，能查到就用（省一次登录）；查不到再密码登录换新 |
| `always` | 每次都重新登录，最稳，但密码填错时会白烧登录次数 |
| `never` | 只用缓存/`ld_ck` 里的 token，从不登录 |

新 token 写回脚本同目录的 `.ldzx_ck.json`，青龙重启容器也还在。

### ⚠️ 登录有个坑：连错 6 次冻结 30 分钟

```
{"result":304005,"msg":"登录信息有误，请重新核对后再试"}                    ← 密码/账号错
{"result":304004,"msg":"您当前账号密码连续错误6次，账号已被冻结，30分钟后自动解冻"} ← 冻结
```

脚本为此做了三件事：

1. 凭据类错误**只试 1 次**，不重试（重试等于给冻结倒计时加速）；
2. 冻结状态写进缓存，30 分钟内不再碰这个号；
3. **冻结只锁密码登录，不锁已签发的 memberToken** —— 所以登录失败时会拿缓存 CK
   再顶一次，老 CK 有效就照常签到，不白丢一天。

---

## 四、签到链路

```
1) GET  /api/wechat/platform/sign/wechatSignConfig.json?appid=&componentAppid=
        → code=LDJFQD，规则文本

2) GET  /api/wechat/platform/sign/wechatSignRecord.json
        ?signCode=LDJFQD&appid=&componentAppid=&memberId=&openid=&memberToken=
        → hasSignedToday T/F · signLadderDays · totalSignedOfMonth · awardList

3) POST /baseapi/captcha/get    {"captchaType":"blockPuzzle","clientUid":"slider-<uuid>","ts":...}
        → originalImageBase64(带缺口背景) / jigsawImageBase64(47×155 拼图条) / token / secretKey

4) POST /baseapi/captcha/check  {"captchaType":"blockPuzzle","pointJson":<密文>,"token":...}
        → repCode "0000" + repData.result=true

5) POST /api/wechat/platform/sign/wechatSign.json     Header: memberToken
        {signCode, openid, memberId, memberName, appid, componentAppid,
         hotelGroupCode, captchaChannel:"AJ", captchaVerification, memberToken}

6) GET  /api/member/listPoint.json?cardId=&firstRow=0... → pointBalance
```

### 签到成功的真实返回（抓包 22:26:47）

```json
{"msg":"","result":1,"retVal":{"points":5,"signLadderDays":1,
 "signDatetime":"2026-10-22 22:26:47","signDate":"2026-10-22 00:00:00",
 "signDayMonth":22,"uuid":"31379f55ea6944aa88acb068c80551b4",
 "openid":"oPV0A7...","memberId":2026000000000000}}
```

重复签到：`{"result":0,"msg":"今日已签到~"}`。

---

## 五、滑块是怎么过的（AJ-Captcha blockPuzzle）

### 1. 加密算法（从前端 `chunk0.js` 抄出来的原函数）

```js
aes(t, key) = Base64( AES-128-ECB / PKCS7 / key = secretKey(UTF-8 16 字节) )

pointJson           = aes(JSON.stringify({x: 缺口X, y: 5}), secretKey)
captchaVerification = aes(token + "---" + JSON.stringify({x, y: 5}), secretKey)
```

**关键点**：`captchaVerification` 是**前端自己算**的（`VerifySlide.end()` 里那两行），
服务端只负责解开核对。所以我们根本不用开浏览器拖滑块，
只要算出 `x` 就能直接造一个合法验证串。

### 2. 缺口 x 怎么算（本地模板匹配，零成本）

`jigsawImageBase64` 是一张 47×155 的竖条，真正的拼图块只是条里 alpha>0 的那部分：

1. 取 alpha 包围盒，裁出 46×46 左右的素材 + 掩码；
2. 把背景图转灰度，做归一化互相关（NCC）滑窗：先 1/2 分辨率粗搜，再回全分辨率 ±3 精修；
3. 相似度最高的 x 就是缺口左边缘。

实测 20/20 张图全部一次通过，相似度普遍 0.85~0.98（认错时 <0.5）。
纯 JS 实现（内置 PNG 解码器，不依赖 sharp/canvas），单张耗时约 0.2 秒。

### 3. OCR 兜底

相似度低于 0.45 时自动调 AntiCAP：

```
POST {ld_ocr 的地址}/api/slider/match
     {"target_base64":"data:image/png;base64,<拼图>",
      "background_base64":"data:image/png;base64,<背景>"}
→ {"result":{"target":[130,0,177,155]}}     // target[0] 就是 x
```

鉴权用 `POST /api/login`（form：username / password / grant_type=password）换 JWT，
Token 本地缓存 50 天。

### 4. 签到失败时的策略递增

| 第几次 | 做法 |
|---|---|
| 1~2 | 本地匹配过滑块 → 签 |
| 3 | 不带 `captchaVerification` 直接签（万一平台把开关关了，这条路零成本） |
| 4~5 | 先让 OCR 识别再过滑块 → 签 |

服务端返回「验证码校验未通过」→ 换策略重来；限流 → 等 3~6 秒重试。

### 5. ⚠️ 最大的坑：openid 必须真实（面板实测踩到的）

第一次在青龙面板上跑的时候，日志长这样：

```
   📅 今日未签（连续 1 天 · 本月 1 天）
      ✓ 滑块通过（本地匹配，x=144）
      ✗ 服务端不认验证码（不正常请求，参数校验不通过！），换策略
   ↻ 第 2 次尝试（重新识别）…
      ✓ 滑块通过（本地匹配，x=177）
   💤 服务端说今天已经签过了          ← 这里被骗了
```

**实际根本没签**（`hasSignedToday` 仍是 false，余额还是 5）。两种失败表现：

| 情况 | 服务端返回 |
|---|---|
| `openid` 传空串 `""` | `{"msg":"不正常请求，参数校验不通过！","result":0}` |
| 完全不传 `openid` 字段 | `{"msg":"已经签到过了～","result":0}` ← **骗你说签过了** |

而带上正确 openid 之后，同一个请求立刻成功：

```json
{"msg":"","result":1,"retVal":{"points":5,"signLadderDays":2,
 "signDatetime":"2026-10-23 00:27:58","openid":"oPV0A7...","memberId":2026000000000000}}
```

余额 5 → 10，`hasSignedToday` 变 true。所以：

1. **`ld_openid` 一定要填**（首次手动提供一次，之后自动缓存）；
2. 脚本已加**复核机制**：服务端说「已签」时，会回查签到记录确认 `hasSignedToday`，
   对不上就判失败并换策略重试 —— 绝不再误报成功。

### 6. openid 为什么不能自己算

它由小程序端 `wx.login()` 的 code 换：

```
POST /microSoftWare/getOpenidSessionKeyV2.json  {"code":"0f3JEp00...","appid":"wx17d27ce1cca04bd7"}
→ {"retVal":{"openid":"oPV0A7...","unionid":"otzx06...","session_key":"..."}}
```

这个接口把 code 原样转给微信服务器校验（伪造 code 会返回 `errcode:40029 invalid code`），
而 code 由微信客户端签发，脚本无法生成。同时服务端**没有任何按 memberId 反查 openid 的接口**
（`bindOpenId` 和 `memberLoginOpen` 都必须显式传 openid），所以只能由人提供一次。

---

## 六、推送日志（带积分余额）

内置通道：企业微信应用 / 企业微信机器人 / PushPlus / Bark / Server酱 / 钉钉 / Telegram；
都没配就退回青龙自带 `sendNotify.js`。

推送正文示例：

```
🏨 绿地尊享会 · 每日签到

📅 2026/10/22 22:46 · 1 个账号
────────────────

👤 185****0000
🔑 密码登录 · 尊享会
✅ 签到成功 +5 分 · 🔥连签 2 天 · 📆 本月 2 天
💰 积分余额 10（+5）
🎫 优惠券 3 张

────────────────
📊 ✅ 1 成功 · 💤 0 已签 · ❌ 0 失败
```

余额一行三种情况都会出来：`（+5）` 有增长、`（无变化）` 已签过、`查询失败` 接口不通。

---

## 七、各种情况的应对

| 现象 | 脚本怎么处理 | 你要做什么 |
|---|---|---|
| 今日已签 | 直接报「💤 今日已签」，不浪费请求 | 无 |
| CK 失效（被顶号/过期） | 自动密码登录换新 CK 后继续签到 | 无 |
| 密码填错 `304005` | 只试 1 次就停，提示改 `ld_account` | 改对密码；连错 6 次会冻结 30 分钟 |
| 账号被冻结 `304004` | 记住冻结状态，30 分钟内不登录；同时用缓存 CK 顶住 | 等自动解冻 |
| 滑块识别失败 | 换图重来，最多 5 次；自动切 OCR | 建议配 `ld_ocr` |
| 签到接口要验证但没过 | 换成「免滑块」/「OCR」策略再来 | 无 |
| 请求限流 | 等 3~6 秒重试 | 别把定时设得太密 |
| 活动码变了 | 换 `ld_signcode`，或用 `--dry` 看提示 | 重抓一次 `wechatSignConfig` |
| 缺会员卡（新号没注册） | 报「这个手机号还不是会员」 | 先去小程序走一次注册 |
| 推送不到 | 打印每个渠道的具体失败原因 | 按提示改环境变量 |

---

## 八、命令行

```bash
node lvdi_zunxiang_signin.js                # 正常签到
node lvdi_zunxiang_signin.js --dry          # 只登录查状态（不签到、不推送）
node lvdi_zunxiang_signin.js --captcha      # 只测滑块识别，连打 10 张图
node lvdi_zunxiang_signin.js --points       # 只查积分余额
```

`--captcha` 不需要账号，可以在青龙里随时跑，用来确认识别链路有没有坏：

```
   # 1 x=247 score=0.963 本地 → ✅
   # 2 x=112 score=0.925 本地 → ✅
   ...
   通过率 10/10（OCR 兜底 0 次）· 用时 7.1s
   ✅ 识别链路正常，签到不会卡在滑块这一步
```

---

## 九、文件说明

**仓库里：**

| 文件 | 作用 |
|---|---|
| `lvdi_zunxiang_signin.js` | 主脚本（单文件，青龙只放这一个就行） |
| `sendNotify.js` | 推送模块（青龙自带同名文件时可跳过） |
| `README-绿地尊享签到.md` | 本文档 |

**⚠️ 本机运行产物，含凭据，切勿提交：**

| 文件 | 内容 |
|---|---|
| `.ldzx_ck.json` | CK 缓存（手机号 → token / memberId / cardId / openid） |
| `.ldzx_ocr.json` | OCR 服务 Token 缓存 |

缓存目录优先级：`LD_CACHE_DIR` → 脚本目录 → `/ql/data` → `/ql/scripts` → 临时目录。

---

## 十、实测记录

### 本机（2026-10-22 ~ 10-23）

| 项目 | 结果 |
|---|---|
| 密码登录 → memberId / pointBalance | ✅ `2026000000000000` / `5` |
| 签到记录 `hasSignedToday` | ✅ 已签 / 未签两种状态都正确解析 |
| 滑块本地匹配（两轮共 20 张） | ✅ 20/20 |
| **真实签到成功（跨到 10-23 新一天）** | ✅ `result:1`，`+5` 分，余额 5 → **10** |
| openid 自动回捞（已签记录） | ✅ 移除缓存后自动写回 |
| 伪造 token → 自动重登 | ✅ |
| 密码错误 → 单次尝试 + 记冻结 | ✅ |
| 密码冻结 + 缓存 CK 有效 → 用 CK 顶住 | ✅ |
| 多账号（1 好 1 坏）循环 | ✅ 互不影响 |
| 推送（Bark 本地打点） | ✅ 收到，含 `💰 积分余额` |

### 青龙面板（自建实例）

| 项目 | 结果 |
|---|---|
| 脚本上传 + 回读校验 | ✅ 95178 字节，内容一致 |
| 环境变量 `ld_*` 五项 | ✅ 全部创建 |
| 定时任务「绿地尊享签到」 | ✅ id=27，`20 8 * * *` |
| 面板内实跑（10-23 19:48） | ✅ 3 秒完成，`已签 · 余额 10` |
| 企业微信应用推送 | ✅ 推送成功 |
| 面板内缓存自动写 openid | ✅ `.ldzx_ck.json` 里已带 openid |

---

## 十一、免责

仅供个人学习与技术研究，只用于自己有权操作的账号。请勿用于批量注册、
代签到、售卖等用途，也请控制频率，别给平台服务器添堵。
