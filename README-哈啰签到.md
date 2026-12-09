# 哈啰出行 HELLOBIKE · 福利中心签到 + 看视频

<!-- ----------------------------------------------------------------------
  项目名称：哈啰出行（小程序福利中心 · 签到 / 看视频 / 积分）
  脚本文件：README-哈啰签到.md
  更新说明：
    2026-12-09  Mist  UA 改为五段可配置，补 --preview / --check 与抵扣通道说明
 ------------------------------------------------------------------------- -->


微信小程序「哈啰出行」福利中心（`m.hellobike.com/AppPlatformH5/latest/pr_index_bounty.html`）自动化：**每日签到 + 激励视频阶梯（默认当日 20 档刷满）+ 看视频抵扣 + 登录态/到期播报**。
接口、状态机与可信边界见 [REPORT-哈啰逆向.md](REPORT-哈啰逆向.md)。

---

## 目录

```text
仓库里（平铺在根目录）：
  hellobike_welfare.js   ← 青龙入口（原样上传即可）
  sendNotify.js          ← 推送模块（青龙自带同名文件时可跳过）
  README-哈啰签到.md      ← 本文

本地开发工具（未随仓库发布）：
  grab_hellobike_ck.js   ← 从 HAR 提取 token / cityCode / adCode
  _probe_hellobike.js    ← 只读探针（查状态、查广告填充，不发写请求）
  _selftest_hellobike.js ← 离线自检（假应答，不联网，37 项断言）
  deploy_hellobike.js    ← 一键部署到青龙
  REPORT-哈啰逆向.md      ← 逆向报告

⚠️ 本机凭证，切勿提交：
  hellobike_ck.json      ← 本地 token 缓存
```

---

## 一、准备账号

抓包（Reqable / Charles / Stream 任意一个）打开小程序福利中心，签到页、看视频页各点一次，导出 HAR，然后：

```bash
node grab_hellobike_ck.js 抓包.har --write
```

输出会打印打码后的 token、cityCode / adCode，并把账号写入 `hellobike_ck.json`：

```json
[{ "token": "<32 位十六进制>", "cityCode": "0733", "adCode": "430211", "userGuid": "", "ticketExpire": 1802515155 }]
```

> `ticketExpire` 是从抓包 URL 的 `ticket` 解出来的票据到期 epoch（秒），用于播报「剩 N 天」，抓包里没有就留 `0`。

> `token` 就是请求头 `token` 那 32 位十六进制串，同时也在报文 `token` 字段里。**服务端没有任何签名校验**，换设备、换 UA、去掉 `requestid` / `sid` / `xweb_xhr` 都能通（见报告 §3）。`userGuid` 留空也行，脚本会从广告 tracker 的 `params.user_guid` 里自动回填。

---

## 二、本地运行

```bash
cd 主脚本
node hellobike_welfare.js --dry     # 只读巡检：登录态、签没签、还剩几档、有没有广告填充
node hellobike_welfare.js           # 正式执行（签到 + 当日阶梯刷满 + 抵扣 3 次）
node hellobike_welfare.js --check   # 只验登录态与到期时间，不发写请求
node hellobike_welfare.js --rounds 3    # 临时只跑 3 档
```

输出示例：

```text
+-- HELLOBIKE · abcd********ef01 ---------------
| 登录态            有效 · 2027/2/13 到期（剩 89 天）
| · 签到            今日已签 · 今天已签 明天再来
| ✓ 拆红包看视频    完成 11 档（20/20 ▓▓▓▓▓▓▓▓▓▓） +77
| ✓ 看视频抵扣      完成 3 档（5/500）
| 余额              211 积分 / 0.21 元（今日 +77）
+-----------------------------------------------
```

符号含义：`✓` 本次完成并到账 · `·` 已完成跳过 · `…` 待做（dry 模式） · `!` 失败 · `–` 无填充/跳过 · 行尾 `+N` 为本次到手积分，`▓/░` 为阶梯进度条（总量 >100 时不画条）。

### 推送文案

```text
🚲 哈啰出行福利中心 · 1 个账号

【abcd********ef01】
🔑 登录态：有效 · 2027/2/13 到期（剩 89 天）
📅 签到：今日已签 · 今天已签 明天再来
🎬 拆红包看视频：完成 20 档（20/20） +150 🎁
📺 看视频抵扣：完成 10 档（19/500）
💰 余额：521 积分 / 0.52 元（本次 +90）
```

> 进度条（`▓▓▓░░`）只出现在控制台；推送里统一成 `（20/20）`，因为部分手机把 `▓░` 渲染成方块。
> 想先看文案再发：`node hellobike_welfare.js --preview`（只读跑一遍，打印推送原文，不发送）。

| 图标 | 含义 |
| --- | --- |
| 🔑 | 登录态与票据到期 |
| 📅 | 签到 |
| 🎬 | 激励视频阶梯 |
| 📺 | 看视频抵扣（支付宝轻视频） |
| 💰 | 积分/奖励金余额 |
| 🎁 | 该行本次有积分到账 |
| ⏭️ / ⚠️ | 无广告填充跳过 / 失败 |

---

## 三、青龙部署

### 3.1 一键（推荐）

```bash
cd 附带脚本
node deploy_hellobike.js --run
```

面板地址与账号密码缺省从 `脚本/_公共/deploy_ql.ps1` 的 param 默认值读取，命令行不必明文传密码；也可显式指定：

```bash
node deploy_hellobike.js --url http://<面板>:5700 --user <账号> --pass <密码>
```

它会依次完成：

1. 上传 `hellobike_welfare.js` + `sendNotify.js` 到 `/ql/data/scripts`；
2. 写入环境变量 `HELLOBIKE_ACCOUNT`（`token#cityCode#adCode`）、`HELLOBIKE_VIDEO`（默认 `full` 刷满）、`HELLOBIKE_ALIPAY`（默认 on）；
3. 建两条定时任务并启用：
   - `哈啰出行福利中心`  → `17 9 * * *`（主跑，避开 8 点）
   - `哈啰出行福利中心·补跑` → `17 20 * * *`（补跑）
4. `--run` 时立即试跑并回读日志。

| 参数 | 说明 |
| --- | --- |
| `--account "token#0733#430211"` | 直接指定账号，不从文件读 |
| `--schedule / --retry-schedule` | 自定义主跑 / 补跑 cron |
| `--video 3` | 覆盖档数上限（默认 `full` 刷满，写进 `HELLOBIKE_VIDEO`） |
| `--alipay off` | 关闭「看视频抵扣」通道 |
| `--dry` / `--log` / `--verify` | 只预览 / 只回读日志 / 只查任务现状 |

### 3.2 手动

1. 脚本管理 → 新建 `hellobike_welfare.js`（粘贴主脚本）+ `sendNotify.js`；
2. 环境变量 → `HELLOBIKE_ACCOUNT` = `token#0733#430211`；
3. 定时任务 → `task hellobike_welfare.js`，`17 9 * * *`；
4. 需要补跑再加一条同名脚本任务 `17 20 * * *`。

---

## 四、CK 有效期怎么判断

服务端**不返回 token 到期时间**（token 是 32 位十六进制不透明串，不是 JWT，解不出 exp）。所以走两条路：

**① 实时探活（权威）** —— `user.login.checkToken` 直接给布尔：

```bash
node hellobike_welfare.js --check
# 🔑 有效  abcd********ef01  2027/2/13 到期（剩 89 天）
```

`data:true` 有效、`data:false` 失效（注意 HTTP 一律 200，只看状态码会误判）。脚本每次运行都会先探一次，失效直接出一行提示并停止，不会拿死 token 去跑业务接口。

**② 到期时间（抓包里的 ticket）** —— 小程序页面链接带着 `ticket=MTgwMjUxNTE1NQ%3D%3D.YOYe…`，第一段 base64 解出来就是 10 位 epoch：

```text
MTgwMjUxNTE1NQ== → "1802515155" → 2027-02-13 18:39:15 (+08:00)
```

实测该时间 = 抓包签发时刻 + **90 天**，即票据 TTL 90 天。`grab_hellobike_ck.js` 会把这段解出来写进 `hellobike_ck.json` 的 `ticketExpire`，脚本据此播报「剩 N 天」。

| 判定 | 依据 | 准确度 |
| --- | --- | --- |
| 当前能不能用 | `checkToken` 的 `data` | 权威（每次实探） |
| 什么时候到期 | ticket 的 epoch | 抓包实证的票据到期；token 与票据同生命周期，作参考 |
| 抓包里没有 ticket | 只能显式显示「到期时间未知」 | 不猜 |

> 建议：`ticketExpire` 剩 7 天以内时提前重抓一次，别等跑挂了才发现。

---

## 五、环境变量

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `HELLOBIKE_ACCOUNT` | 是 | `token#cityCode#adCode#alias`，多账号用 `&` 或换行分隔；也接受 JSON 对象/数组（`deploy_hellobike.js` 默认写 JSON，带 `ticketExpire`） |
| `HELLOBIKE_VIDEO` | 否 | 档数上限，默认 `full` = 当日阶梯刷满；写数字即封顶（如 `3`），`0` 只签到 |
| `HELLOBIKE_ALIPAY` | 否 | `on` 顺带做支付宝轻视频（看视频抵扣），默认 `on`；`off` 关闭 |
| `HELLOBIKE_ALIPAY_ROUNDS` | 否 | 抵扣通道单次观看数，默认 10（该通道单周期上限 500 次） |
| `HELLOBIKE_CITY` / `HELLOBIKE_ADCODE` | 否 | 账号串没带城市时的缺省值，默认 `0733` / `430211` |
| `HELLOBIKE_UA` | 否 | 完整 User-Agent，填了就不看下面几段（整串覆盖） |
| `HELLOBIKE_UA_OS` | 否 | UA 的 OS 段，默认 `Windows NT 10.0; Win64; x64` |
| `HELLOBIKE_UA_CHROME` | 否 | Chrome 内核版本，默认 `144.0.0.0` |
| `HELLOBIKE_UA_WX` | 否 | 微信版本段，默认 `7.0.20.1781(0x6700143B)` |
| `HELLOBIKE_UA_XWEB` | 否 | XWEB 内核号，默认 `25819` |
| `HELLOBIKE_UA_MP` | 否 | UA 末尾的小程序 appid，默认 hellobike 的 appid |
| `HELLOBIKE_LON` / `HELLOBIKE_LAT` | 否 | 上报坐标，默认中性值 `116.397428` / `39.90923`（服务端不校验，**建议改成自己常驻地**） |
| `HELLOBIKE_PUSH` | 否 | `off` 关闭推送（默认走 sendNotify） |

多账号示例：

```text
token1#0733#430211&token2#0512#320505
```

单次最多跑 5 个账号，账号之间间隔 2–4 秒；每个账号内两档视频之间间隔 3–6 秒，单档视频按 14–19 秒真实时长等待（与上报的 `showDuration` 保持一致）。

---

### UA 怎么改

UA 不再写死，优先整串、其次分段，随时改随时生效（脚本里是 getter，运行中改也读新值）：

```powershell
# 只换小程序 appid 与内核版本，其余保持默认
$env:HELLOBIKE_UA_MP = "wx1234567890abcdef"
$env:HELLOBIKE_UA_CHROME = "120.0.0.0"

# 完全自定义（填了整串后，分段变量不再生效）
$env:HELLOBIKE_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ... MicroMessenger/7.0.20"
```

青龙上同样交给环境变量，部署时也能直接落：

```powershell
node deploy_hellobike.js --ua-mp wx1234567890abcdef --ua-chrome 120.0.0.0
node deploy_hellobike.js --ua "Mozilla/5.0 (...) ..."
```

默认值只保留「Windows 微信小程序 web-view」这个通用形态，不含真机型号、不含设备码，符合隐私三扫要求。

## 六、执行内容

| 步骤 | 接口 | 说明 |
| --- | --- | --- |
| 签到 | `common.welfare.sign` | 先读 `new.signInfo.didSignToday`，已签直接跳过 |
| 视频模块发现 | `common.welfare.new.signInfo` | `moduleInfo[]` 里带 `advertisementUnitId` 的就是激励视频位 |
| 广告竞价 | `adx.ssp.show` | 用该广告位 ID 换 `tracker`（task_name / child_task_id / params）+ `traceId` |
| 三段事件 | `adx.ssp.callback` | `INSPIRE_LOAD` → `INSPIRE_SHOWED` →（等真实时长）→ `INSPIRE_COMPLETE` |
| 到账核对 | `common.welfare.new.signInfo` | 回读 `currentProgress`，确认这一档真的推进了 |
| 看视频抵扣 | `queryAlipayLightVideo` + 同上 | `adResourceId` 当广告位，`taskCode` 当 userTaskId，业务线 `welfareCenter` |
| 结算 | `user.taurus.pointInfo` | 输出积分、奖励金、今日增量 |

奖励口径：阶梯 `stageOffers[n].totalAmount` 单位就是积分，1 积分 = 0.001 元（与 `pointInfo.amount` 实测一致）。默认 `HELLOBIKE_VIDEO=full` 会把当日剩下的档位一次跑完（20 档，阶梯合计 151 积分）。

> **实测两个细节**
> 1. 20 档跑完后阶梯**不会停**，服务端直接开新一轮（`currentProgress` 归 0、首档变成 10 积分），所以"刷满"= 跑完当前这一轮 20 档；脚本按轮固定次数，不会无限刷。
> 2. 满档那一轮实收 **+107 积分**（阶梯自身合计 77，余 30 为满档奖励一类），所以「今日 +N」按实际阶梯累加，余额以 `pointInfo` 为准。
> 3. 「看视频抵扣」**逐条不涨积分，跨档才结算**：档内每看一次只加 `watchedCount`，累计数跨进下一档时一次性发积分（实测 9→19 次跨过第 1 档，积分 431→521，+90）。所以余额行改报「本次 +N」= 积分净增，不再只累加拆红包的阶梯值。

### 「看视频抵扣」到底能刷多少

`queryAlipayLightVideo` 的 `stageList` 是累计次数阶梯，`maxPeriodCount = 500`，周期 30 天（本次 `expireTimestamp` = 2026-12-14 23:59:59）：

| 档 | 累计观看次数 | 该档奖励 | 备注 |
| --- | --- | --- | --- |
| 1 | 1–10 | 0.1 元 | 每看 1 次都计数，累计到 10 就发 |
| 2 | 11–30 | 0.3 元 | |
| 3 | 31–50 | 0.5 元 | |
| 4 | 51–100 | 1 元 | |
| 5 | 101–300 | 3 元 | |
| 6 | 301–500 | 5 元 | 单周期封顶 500 次 |

按每看一次约 15 秒算：刷到第 1 档 2.5 分钟，刷满 500 次约 2.1 小时。默认每天 10 次（正好吃掉第 1 档），想冲高把 `HELLOBIKE_ALIPAY_ROUNDS` 调大即可。

> 拆红包阶梯实测**一天能跑两轮**：第一轮 20 档跑完后服务端立刻开新一轮（首档从 12 变 10），第二轮跑完变「本周期已满档」（实测 19:36 那轮 +150 就是第二轮）；再跑不推进。

---

## 七、运行时间安排

| 时间 | 任务 | 理由 |
| --- | --- | --- |
| **09:17** | 主跑 | 签到 0 点后即可，但凌晨到清晨广告填充率低（CPM 竞价常返回空），9 点后填充稳定；**主动避开 8:00–8:59 高峰段**，也不占整点 |
| **20:17** | 补跑 | 兜底：上午无填充 / 阶梯没刷完 / 手工中断；脚本幂等，已签跳过、已满档收口，不会重复领奖 |

单次耗时：签到约 2 秒；每档视频 14–19 秒 + 回读 1 秒。刷满 20 档约 7 分钟；加抵扣 10 次约 11 分钟。09:17 开跑，10 点前收工。

---

## 八、排错

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `登录态 ! 签到信息失败：...` | token 失效（换账号/久未打开小程序） | 重抓一次 HAR，跑 `grab_hellobike_ck.js --write` |
| 签到行显示「今日已签」 | 当天已签到 | 正常，脚本不重复提交 |
| 视频行 `– 无广告填充（稍后再试）` | 该时段广告主没出价 | 换到 20:17 补跑，或把 `HELLOBIKE_VIDEO` 调小 |
| 视频行显示「本周期已全部完成（20/20）」 | 当日阶梯已满 | 正常，次日 0 点重置 |
| 完成几档但积分没涨 | 奖励进「奖励金」而非积分池 | 看 `余额` 行的 `元` 值，或次日复查 |
| 青龙上脚本报 `SyntaxError` | 面板 Node 过旧（< 14） | 面板设置里切 Node 16+ |
| 想知道 token 还能用几天 | 服务端不返回到期 | `node hellobike_welfare.js --check`（有效/失效 + ticket 到期日） |

自检与探针：

```bash
node _selftest_hellobike.js     # 离线 37 项断言
node _probe_hellobike.js        # 只读：积分 / 签到态 / 档位 / 广告填充
node deploy_hellobike.js --verify   # 查青龙定时任务与开关状态
```

---

## 九、边界

- 只做签到与激励视频，**不碰**骑行订单、支付、卡券兑换、抽奖等涉及真实资金/权益的动作。
- 不批量注册、不多开、**不伪造新设备**：`HELLOBIKE_UA*` 与 `HELLOBIKE_LON/LAT` 是为了让默认值干净（通用 web-view 形态、中性坐标），不是用来伪装成另一台设备。
- 单账号单日一次到两次（主跑 + 补跑），失败不无限重试（HTTP 层最多重试 2 次）。
- `hellobike_ck.json` 是凭证文件，不要提交到公开仓库；报告与日志里一律打码。


---

## 十、更新说明

| 日期 | 内容 |
| --- | --- |
| **2026-12-09** | **UA 改为五段可配置**：新增 `HELLOBIKE_UA_OS` / `_CHROME` / `_WX` / `_XWEB` / `_MP`，整串 `HELLOBIKE_UA` 仍可一键覆盖。默认值只保留「Windows 微信小程序 web-view」通用形态，不含真机型号与设备码 |
| | **新增 `--preview`**：只读跑一遍并打印推送原文，不发通知，方便调排版 |
| | **新增 `--check`**：只验登录态与票据到期时间，不签到（可当心跳） |
| | **抵扣通道可调**：`HELLOBIKE_ALIPAY_ROUNDS` 控制支付宝轻视频单次观看数（默认 10，该通道单周期上限 500） |
| | **坐标改中性默认**：`HELLOBIKE_LON` / `HELLOBIKE_LAT` 默认 `116.397428` / `39.90923`，原为抓包地坐标，建议改成自己常驻地 |
| **2026-11-15** | 仓库首发：签到 + 激励视频阶梯 + 积分与奖励金结算 |