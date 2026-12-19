<!-- ----------------------------------------------------------------------
  项目名称：波点音乐（Cookie 直填 · 签到 / 宝箱 / 视频 / 听歌 / 吃饭 / 抽奖 / 摇钱树）
  脚本文件：README-波点音乐签到.md
  更新说明：
    2026-12-19  Mist  改为 Cookie 直填版：一条 BD_COOKIE 即可跑；真机指纹与签名盐移出代码
 ------------------------------------------------------------------------- -->

# 波点音乐 · 纯 HTTP 自动任务

> 推荐入口：`bodian_cookie_entry.py`（只需一条 Cookie）
> 执行体：`bodian_music_daily.py` · 多账号：`bodian_multi_account.py` · 摇钱树：`_tree_pure_client.py`
> 依赖：Python 3.8+ 与 `requests`；纯 HTTP，不注入 App、不改包

---

## 一、三十秒上手（推荐）

```bash
# 1. 装依赖
pip3 install requests

# 2. 青龙「环境变量」新增一条
#    名称：BD_COOKIE
#    值  ：本人波点音乐 App 的完整 Cookie

# 3. 定时任务
task bodian_cookie_entry.py
```

多账号用 `BD_COOKIES`，每行一条 `备注|完整Cookie`，账号间默认随机冷却 60–180 秒：

```text
账号A|uid=...; token=...
账号B|uid=...; token=...
```

入口会从 Cookie 里提出 `uid` 与 `token`，用仓库自带的设备协议模板临时拼一个会话，再以子进程调用主脚本。
**不需要手写 `bodian_session.json`，也不需要抓模板。**

---

## 二、环境变量

### 2.1 Cookie 模式（推荐）

| 变量 | 必需 | 说明 |
| :--- | :---: | :--- |
| `BD_COOKIE` | ✅ | 单账号完整 Cookie，需含 `uid` 与 `token` |
| `BD_COOKIES` | ⬜ | 多账号，每行 `备注|Cookie` |
| `BD_ACCOUNT_GAP_MIN` / `_MAX` | ⬜ | 账号间隔秒，默认 `60` / `180` |

### 2.2 任务与节奏（两种模式通用）

| 变量 | 默认 | 说明 |
| :--- | :--- | :--- |
| `BD_TASKS` | `sign,floatBox,video,turnCard,listen,dine,lottery,gameTree` | 要跑哪些任务 |
| `BD_MAX_ADS` | `20` | 单轮最多取几次广告 |
| `BD_NORMAL_ROUNDS` | `25` | 每轮普通任务次数 |
| `BD_UPGRADE_MAX` | `50` | 单条升级链最多档数 |
| `BD_CLAIM_COOLDOWN_MIN` / `_MAX` | `15` / `17` | **每笔金币成功后的随机冷却** |
| `BD_EMPTY_MAX` | `3` | 连续空票几轮后退出取票 |
| `BD_MINT_WAIT` | `90` | 单次取票最长等待秒 |
| `BD_MAX_RUNTIME` | `3900` | 整轮上限秒数，任务开始后会完整结束 |
| `BD_TREE_WATER_BATCH` / `_MAX` | `100` / `500` | 摇钱树每批浇水量 / 最多次数 |
| `BD_TREE_AD_MAX` | `3` | 摇钱树广告得水每轮最多尝试 |

### 2.3 进阶：私有设备配置

主脚本**不内置任何真机指纹**，广告取票相关能力要靠下列变量：

| 变量 | 说明 |
| :--- | :--- |
| `BD_CID_STATIC` | TME 客户端设备字段，JSON 数组（10 项，顺序见配置说明） |
| `BD_CID_SALT` | 客户端派生盐 |
| `BD_MINTER_FILE` / `BD_REPORT_FILE` | 自定义取票 / 核销模板路径 |

> 不配这些也能跑：签到、开宝箱普通奖励、听歌上报与领奖、摇钱树签到与浇水都不依赖它们；
> 只有「广告取票 → marker 核销」这一段会跳过。

---

## 三、仓库里有哪些文件

| 文件 | 作用 |
| :--- | :--- |
| `bodian_cookie_entry.py` | **推荐入口**：从 `BD_COOKIE` 建会话并调主脚本 |
| `bodian_music_daily.py` | 执行体：8 类任务的实现 |
| `bodian_multi_account.py` | 多账号串行（会话文件模式，适合从旧版迁移） |
| `_tree_pure_client.py` | 摇钱树纯 HTTP 签名客户端，被主脚本 import |
| `bodian_device_profile.json` | 测试设备协议模板（**伪设备指纹，不含任何账号凭据**） |
| `bodian_build_templates.py` | 模板生成器：从自己设备的抓包 JSONL 离线生成取票/核销模板 |
| `bodian_accounts.example.json` | 多账号配置示例（纯占位） |

**不在仓库里（需自备，或由上面工具生成）：**

| 文件 | 用途 | 缺了会怎样 |
| :--- | :--- | :--- |
| `bodian_mint_templates.json` | TME 取票模板池 | 广告领奖跳过，免费任务照跑 |
| `bodian_report_template.bin` | marker 核销模板 | 无法核销广告票 |
| `bodian_tree_session.json` | 摇钱树会话（session_key / openid / uid + cookie） | `gameTree` 自动跳过 |
| `bodian_session.json` | 会话文件（仅进阶模式需要） | 用 Cookie 模式就不需要 |

---

## 四、自己生成模板（可选）

仓库自带的 `bodian_device_profile.json` 是公开的测试设备模板。想用自己设备的，就自己抓一次：

1. 准备一台自己拥有、已装 Frida 的设备，PC 装 `frida` 并能连上 frida-server。
2. 启动 App 并登录自己的账号，在 App 内正常看几条奖励广告（尽量触发不同任务与升级）。
3. 用被动探针抓原生请求，得到 JSONL。
4. 离线生成模板：

```bash
python bodian_build_templates.py --capture my.jsonl --out-dir ./private
```

输出 `bodian_mint_templates.json` 与 `bodian_report_template.bin`，放到主脚本同目录，
或用 `BD_MINTER_FILE` / `BD_REPORT_FILE` 指到别处。生成器**纯本地离线解析，不联网**。

> 生成出来的模板是你自己设备的数据，不要公开分享。

---

## 五、脚本会做什么

| 任务 | `BD_TASKS` 键 | 说明 |
| :--- | :--- | :--- |
| 每日签到 | `sign` | 按当日档位领取 |
| 悬浮宝箱 | `floatBox` | 开宝箱得金币，冷却中自动跳过 |
| 看视频拆红包 | `video` | 普通奖励 + 连续广告升级链 |
| 翻卡 | `turnCard` | 已完成直接跳过 |
| 听歌赚金币 | `listen` | 时长上报 + H5 领奖 |
| 吃饭赚金币 | `dine` | 按 `status` 分派：领取 / 补领 / 未到时间 / 已领 |
| 每日抽奖 | `lottery` | 抽到 `next=none` 自然停止 |
| 摇钱树 | `gameTree` | 签到领水 + 阶段奖励 + 浇水，见下节 |

**限流纪律**：单线程严格串行；每笔金币奖励成功后随机冷却 15–17 秒；连续 3 次广告校验失败即熔断本轮全部广告任务，不重试。

---

## 六、摇钱树 H5

签名：

```text
sign = HMAC-SHA256(Base64解码(session_key), 规范请求串)
```

接入接口：`State` / `Assets` / `SignInState` / `StageGet` / `Ticket` / `WateringSelf` / `WaterPoolGet`。

- 需要独立的 `bodian_tree_session.json`（`session_key` / `openid` / `uid` 与 `cookie`），**无法从主 App Cookie 推导**；没有就自动跳过。
- 每日签到按 `SignInState` 当日条件执行，已签跳过。
- `StageGet` 首次领取水滴，重复调用返回 `2102` 且不重发。
- 每批最多 100 滴，按 1.2–2 秒随机间隔浇完；阶段奖励回补后继续。
- `WaterPoolGet` 返回 `2053`（周期未完成）时安全跳过。
- 广告补签仅在服务端 `waitState=2/4` 时尝试；`waitState=1/3` 属普通签到。

---

## 七、关于随包附带的设备模板

仓库根目录的 `bodian_device_profile.json` 是一份**声明为测试设备**的协议指纹，含：

- `cid_static`：10 项客户端设备字段（含 `iPad Pro 11 inch (WiFi+Cellular)`、iOS `16.2` 这类通用值）
- `cid_salt`：客户端派生盐
- `h5_payload`：H5 设备 payload
- `kwflag`：设备侧标记

它**不含任何账号 Cookie 或 token**，但确实是一份固定的设备身份。这意味着：

1. 所有用默认模板的人**共用同一台「设备」**，平台侧的设备维度限流是共享的；
2. 想避免这一点，就按第四章用自己设备重新生成模板，并配上自己的 `BD_CID_STATIC` / `BD_CID_SALT`。

---

## 八、实测状态（2026-12-18）

| 项目 | 结果 |
| :--- | :--- |
| 每日抽奖 | 零手工连续 8 次，`next=none` 后停止，本次 +320 |
| 视频拆红包 | 单轮 44 次广告，余额 7883 → 17489，实测新增 9606 |
| 普通签到 | `id=11` 领取成功，+88 |
| 听歌 / 吃饭 / 翻卡 / 签到升级 | 接口形态已记录，待广告额度恢复后复测 |

---

## 九、安全与边界

- 纯 HTTP，不注入 App、不改包、不占用设备。
- 仅用于本人账号；脚本仓库不含任何 Cookie / token。
- 不要复用他人的会话、设备指纹或模板。
- **不要一上来跑满**：先 `BD_UPGRADE_MAX=1`、`BD_NORMAL_ROUNDS=2` 验证单次到账，再逐步加。
- 广告任务每日总核销建议控制在个位数；风控期直接停跑。
- 广告频控或库存耗尽时按短配置安全停止，不绕过平台余额与提现审核。