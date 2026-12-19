<!-- ----------------------------------------------------------------------
  项目名称：波点音乐（签到 / 悬浮宝箱 / 视频 / 翻卡 / 听歌 / 吃饭 / 每日抽奖 / 摇钱树）
  脚本文件：README-波点音乐签到.md
  更新说明：
    2026-12-19  Mist  仓库首发：环境变量全表、运行期文件说明与实测状态
 ------------------------------------------------------------------------- -->

# 波点音乐 · 纯 HTTP 自动任务

> 主脚本：`bodian_music_daily.py` · 多账号入口：`bodian_multi_account.py`
> 依赖：Python 3.9+ 与 `requests`
> 定位：纯 HTTP，不注入 App、不改包、不依赖占用设备

---

## 一、先说清楚：这脚本需要 5 个自备文件

这是本脚本最容易被忽略的一点 —— **仓库里只有代码，没有运行期数据**。
下面 5 个文件都在 `.gitignore` 里，因为含会话与设备信息，**必须自己准备**：

| 文件 | 必需 | 内容 | 缺了会怎样 |
| :--- | :---: | :--- | :--- |
| `bodian_session.json` | ✅ | `uid` / `h5_token` / `payload` / `claim_template` | 直接退出（退出码 2），提示缺文件 |
| `bodian_cookie.bin` | ⚠️ | 广告频道 cookie（二进制） | 视频 / 广告类任务跳过，其余照跑 |
| `bodian_mint_templates.json` | ⬜ | 多频道自造血池模板 | 退回单模板模式 |
| `bodian_mint_template.bin` | ⬜ | 原生广告模板 | 广告链路可能取不到票 |
| `bodian_report_template.bin` | ⬜ | 上报模板 | 上报链路降级 |

> 这些文件来自**你自己账号**的抓包与设备环境，脚本内不提供生成工具，也不含任何他人数据。
> 放法：与脚本同目录，或用 `BD_DATA_DIR` 指向存放目录（青龙里通常指到 `/ql/data/scripts` 下某个私有目录）。

---

## 二、环境变量

### 2.1 会话覆盖（可选）

默认从 `bodian_session.json` 读，下列变量可覆盖对应字段：

| 变量 | 说明 |
| :--- | :--- |
| `BD_UID` | 覆盖 uid |
| `BD_H5_TOKEN` | 覆盖 h5_token |
| `BD_H5_PAYLOAD` | 覆盖 payload |
| `BD_KWFLAG` | 覆盖 claim_template 里的 kwflag |
| `BD_SESSION_FILE` | 直接指定会话文件路径 |
| `BD_DATA_DIR` | 运行期文件所在目录 |

### 2.2 任务与节奏

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `BD_TASKS` | `sign,floatBox,video,turnCard,listen,dine,lottery,gameTree` | 要跑哪些任务，逗号分隔 |
| `BD_MAX_ADS` | `20` | 单轮最多取几次广告 |
| `BD_NORMAL_ROUNDS` | `25` | 每轮普通任务次数 |
| `BD_UPGRADE_MAX` | `50` | 单条升级链最多档数，达上限或服务端不再返回升级时退出 |
| `BD_CLAIM_COOLDOWN_MIN` / `_MAX` | `15` / `17` | **每笔金币成功后的随机冷却秒数**（风控节流） |
| `BD_MAX_RUNTIME` | `3900` | 单次运行上限秒数，到点安全退出 |
| `BD_EMPTY_MAX` | `3` | 取票通道连续空几次就收工 |
| `BD_MINT_WAIT` | `90` | 等广告填充的最长秒数 |

### 2.3 多账号（`bodian_multi_account.py`）

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `BD_ACCOUNTS_FILE` | `bodian_accounts.json` | 账号表路径 |
| `BD_ACCOUNTS` | — | 直接给 JSON 数组，优先级高于文件 |
| `BD_ACCOUNT_GAP_MIN` / `_MAX` | `60` / `180` | 账号间随机冷却秒数 |

---

## 三、部署

```bash
# 1. 装依赖
pip3 install requests

# 2. 放好自备文件（见第一章），例如：
#    /ql/data/scripts/bodian_session.json
#    /ql/data/scripts/bodian_cookie.bin

# 3. 先手动跑一次看日志
python3 bodian_music_daily.py
```

青龙定时建议：

```text
cron "15 8 * * *"   bodian_music_daily.py     ← 脚本头已带，拉库会自动建
```

> 青龙里必须用 `task` 前缀运行（`task bodian_music_daily.py`），
> 否则解释器路径与工作目录可能对不上，读不到同目录的会话文件。

### 多账号

```bash
# 复制示例并填自己的账号
cp bodian_accounts.example.json bodian_accounts.json

python3 bodian_multi_account.py
```

每个账号用独立临时会话文件、独立子进程串行执行，账号间默认冷却 60–180 秒；
某账号广告库存耗尽只停它自己，不污染其他账号。

---

## 四、脚本会做什么

| 任务 | `BD_TASKS` 里的键 | 说明 |
| :--- | :--- | :--- |
| 每日签到 | `sign` | 按当日档位领取 |
| 悬浮宝箱 | `floatBox` | 开宝箱得金币，冷却中自动跳过 |
| 看视频拆红包 | `video` | 普通奖励 + 连续广告升级链 |
| 翻卡 | `turnCard` | 已完成直接跳过 |
| 听歌赚金币 | `listen` | 时长上报 + H5 领奖，每档冷却 10–15 秒 |
| 吃饭赚金币 | `dine` | 按 `status` 分派：普通领取 / 补领 / 未到时间 / 已领 |
| 每日抽奖 | `lottery` | 抽到 `next=none` 自然停止 |
| 摇钱树 H5 | `gameTree` | 独立签名域，见下节 |

**风控节流**：每笔金币奖励成功后随机冷却 15–17 秒再发下一次请求；连续 3 次广告校验失败即熔断本轮全部广告任务，不重试。

---

## 五、摇钱树 H5（独立签名域）

接入的接口：`State` / `Assets` / `SignInState` / `StageGet` / `Ticket` / `WateringSelf` / `WaterPoolGet`。

签名方式：

```text
sign = HMAC-SHA256(Base64解码(session_key), 规范请求串)
```

- 每日签到按 `SignInState` 当日 `type` 条件执行，已签会跳过。
- `StageGet` 首次领取水滴，重复调用返回 `2102` 且不重发。
- `WaterAd` 与广告补签需要游戏广告凭证 `ad:{adToken,adPosId,device}`，**尚未取得，因此未接入自动执行**。
- 普通 `CheckIn` 曾返回服务端 `code=13` 空指针（未发奖未扣款），脚本不自动重试。

---

## 六、实测状态（2026-12-18）

| 项目 | 结果 |
| :--- | :--- |
| 每日抽奖 | 零手工连续 8 次，`next=none` 后停止，本次 +320 |
| 视频拆红包 | 单轮 44 次广告，余额 7883 → 17489，实测新增 9606 |
| 普通签到 | `id=11` 领取成功，+88 |
| 听歌 / 吃饭 / 翻卡 / 签到升级 | 接口形态已记录，待广告额度恢复后复测 |

---

## 七、安全与边界

- 纯 HTTP，不注入 App、不改包、不占用设备。
- 仅用于本人账号；`uid` / `token` / `payload` / `cookie` / 设备模板**一律不入库**，也不写进日志与推送。
- 广告频控或库存耗尽时按短配置安全停止，**不绕过平台余额与提现审核**。
- 会话失效时如实报错退出，不无限重试撞接口。