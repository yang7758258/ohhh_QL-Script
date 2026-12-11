# 雨云（rainyun）每日签到 · 使用说明

<!-- ----------------------------------------------------------------------
  项目名称：雨云（每日签到 · 积分任务）
  脚本文件：README-雨云签到.md
  更新说明：
    2026-12-11  Mist  v2.1 补 robo 判定真因（UA 与平台不符）与有头 Chromium 方案
 ------------------------------------------------------------------------- -->


> 站点：<https://app.rainyun.com> · 任务：积分任务「每日签到」
> 奖励：**二选一** —— 500 积分 / 抽奖券 ×1（每天只能选一个）
> 主脚本：`rainyun_signin.js`（Node + puppeteer-core，纯 JS，**不需要 Python**）
> 状态：**v2.0 已适配新版 Cap.js 人机验证**，2026-12-01 在青龙实测跑通。

---

## 一、它做了什么

~~~text
① 拉起 chrome-headless-shell（青龙内置）
② 打开 app.rainyun.com，在页面内 fetch /user/login 完成登录
   （交给浏览器自己收 Set-Cookie，SPA 登录态自然对齐）
③ GET /user/ 读积分 · GET /user/reward/tasks 读「每日签到」Status
   Status=2 → 今日已签，直接结束
④ 打开 /account/reward/earn，定位「每日签到」卡片：
     已完成 → 结束
     去签到 → 点击
⑤ 弹「选择今日奖励」→ 按 rainyun_reward 选「500 积分」或「抽奖券」
⑥ 页面按需加载 Cap.js：4 × hashwx 工作量证明 + 1 × 浏览器指纹采集
   → 由真实浏览器自动完成 → 换 cap_token → 随签到请求提交
⑦ 回读 Status / 积分二次确认 → 推送
~~~

---

## 二、环境变量（青龙「环境变量」新建）

| 变量名 | 必填 | 说明 |
| --- | --- | --- |
| `rainyun_account` | ✅ | 账号，格式 `手机号#密码`；多账号用 `&` 或换行分隔 |
| `rainyun_push` | ⬜ | 填任意值（如 `1`）即开启推送，走 `sendNotify.js`（读 `QYWX_AM` 等） |
| `rainyun_reward` | ⬜ | `500`（默认，选 500 积分）/ `ticket`（选抽奖券） |
| `rainyun_debug` | ⬜ | `1` 打印识别/导航细节；`force` 已签到也强行走一遍 UI 流程（排错用） |
| `rainyun_headful` | ⬜ | `1` 强制有头 / `0` 强制无头；默认自动（有 Xvfb 且是完整内核时用有头） |
| `rainyun_min_free_mb` | ⬜ | 可用内存低于该值就跳过浏览器（默认 `420`，保护青龙不 OOM） |
| `rainyun_stealth` | ⬜ | 填 `1` 才注入指纹补丁（**默认关，一般不要开**，补丁痕迹会被检测） |
| `rainyun_chrome` / `RY_CHROME` | ⬜ | 指定浏览器路径；不填则优先完整 Chromium（跳过 headless-shell） |
| `rainyun_ua` | ⬜ | 仅在你确知需要时才覆盖；**覆盖成与平台不符的值（如 Windows UA 跑在 Linux）会被判自动化** |
| `YZ_CHROME` | ⬜ | 青龙预设指向 headless-shell，脚本对它只作兜底，通常不用动 |

> ⚠️ 青龙环境变量 API/表单要求 `value` 为**数组**（单值填一行即可）。

---

## 三、青龙部署

1. 上传到 `/ql/data/scripts/`（**平铺**）：

~~~text
rainyun_signin.js     主入口（含全部逻辑）
sendNotify.js         推送模块（必需，主脚本用 __dirname 查找）
~~~

2. 环境变量：`rainyun_account=手机号#密码`、`rainyun_push=1`
3. 定时任务（脚本幂等，可双保险）：

   | 名称 | 命令 | 定时 | 说明 |
   | --- | --- | --- | --- |
   | `雨云签到` | `task rainyun_signin.js` | `10 0 * * *` | 每天 00:10 主跑 |
   | `雨云签到·补` | `task rainyun_signin.js` | `30 8 * * *` | 每天 08:30 补跑 |

> 命令必须带 `task` 前缀：青龙只有通过 `task xxx.js` 才会把 `/ql/data/dep_cache`
> 加进 `NODE_PATH`，否则 `require('puppeteer-core')` 会失败。

### 依赖

| 依赖 | 说明 |
| --- | --- |
| Node ≥ 18 | 青龙自带（实测 v20.20.2） |
| puppeteer-core | 青龙 dep_cache 自带（实测 25.14.0） |
| chrome-headless-shell | 青龙内置，路径 `/ql/scripts/chrome/...` |
| ~~python3 / ddddocr~~ | **v2.0 起不再需要**（旧的图像识别已无用途） |

---

## 四、本地运行

~~~powershell
cd 脚本所在目录
$env:rainyun_account="手机号#密码"
$env:rainyun_push="1"
node rainyun_signin.js
~~~

本地需有 Chrome：脚本按 `YZ_CHROME` → `C:\Program Files\Google\Chrome\Application\chrome.exe` → Linux 常见路径 顺序查找。
> 本机若把 `puppeteer-core` 装在青龙 dep_cache 里，本地要先 `npm i puppeteer-core`。

---

## 五、输出示例（青龙实测）

正常已签到（4 秒）：

~~~text
[09:26:49]    🌈  雨云 · 每日签到（Cap.js 版） v2.0
[09:26:50] ℹ️  浏览器就绪：chrome-headless-shell
[09:26:52] ✅ 登录成功 185****0000
[09:26:52] ℹ️  用户 188****8888 · ID 000000 · 积分 10500
[09:26:53] ✅ 今日已签到（Status=2），跳过
[09:26:53] 📊 成功 0 · 已签 1 · 失败 0
[09:26:53] 📮 推送完成
~~~

真正签到成功（Cap.js 走通时）：

~~~text
[08:31:19] ✅ 登录成功 185****0000
[08:31:20] ℹ️  选择奖励：500 积分
[08:31:21] ℹ️  已触发人机验证（Cap.js：4×hashwx + 指纹采集）
[08:31:26] ✅ 签到成功 +500 分 · 当前 11000
[08:31:26] 📊 成功 1 · 已签 0 · 失败 0
~~~

---

## 六、常见问题

| 现象 | 原因 / 处理 |
| --- | --- |
| `未找到 puppeteer-core` | 没用 `task` 前缀运行 |
| `未找到 chrome / chrome-headless-shell` | 设 `YZ_CHROME` 指向浏览器可执行文件 |
| `登录失败` 且日志有 `10004` | IP 触发登录风控（短时间内反复登录）。脚本已内置 3 次重试 + 退避；等几分钟再跑即可 |
| `打开积分页被踢回登录页` | 会话失效，脚本会自动重登一次 |
| `卡片存在但无可点按钮` | 页面结构又改了；用 `rainyun_debug=1` 看 `签到卡片：{...}` 这行调试输出 |
| 积分没变但提示成功 | 今天选了抽奖券（`rainyun_reward=ticket`），属正常 |
| 会话缓存 | 容器 `~/.ry_signin/session.json`（仅记录，实际以浏览器会话为准） |

---

## 七、文件清单

~~~text
仓库里（平铺在根目录）：
  rainyun_signin.js     主入口（登录 / 任务 / 签到 UI / Cap.js 流程 / 推送）
  sendNotify.js         推送模块（青龙自带同名文件时可跳过）
  rainyun_cap.py        旧版 Cap.js 本地求解（已不参与主链路，留作参考）
  README-雨云签到.md     本文

本地开发工具（未随仓库发布）：
  _ry_probe_1201.js     站点 SDK 加载探针（验证 TCaptcha 是否已下线）
  _ry_card.js           签到卡片结构探针
  _ry_capflow.js        Cap.js 全链路抓包（challenge → redeem）
  _ry_diag4.js          登录态 / 页面状态诊断
  _ry_fp.js / _ry_res.js / _ry_trace.js / _ry_difficulty.js / _ry_capdiag*.js  指纹与难度诊断
  _cap_src/             Cap.js 逆向素材（3183.js、两个 wasm、instrumentation 样本）
  REPORT-雨云逆向.md     逆向报告
~~~

算法与协议细节见 **`REPORT-雨云逆向.md`**。


---

## 八、2026-12-11 的风控升级（已解决 ✅）

雨云在这天收紧了 Cap.js 的 `instrumentation` 评分，容器里的无头浏览器会被判
`automated_browser_detected`。**根因与修法**：

| 项 | 结论 |
| --- | --- |
| 真正触发点 | **UA 写 Windows、浏览器实际是 Linux** —— Cap.js 会核对「页面 / Web Worker 对设备的说法是否一致」，这一条直接暴露 |
| 修法 | 不再覆盖 UA（用浏览器真实 UA）+ **有头 Chromium（Xvfb 虚拟屏）** + `--disable-blink-features=AutomationControlled` |
| 实测 | 有头 Chromium：Cap 官方诊断页 ✅ 通过；headless-shell：❌ 被判自动化 |
| 结果 | 2026-12-11 14:19 实测 `redeem 200` → `签到成功 +500 分` |

> 别再给无头浏览器打"指纹补丁"：官方文档明确会检测 stealth 补丁痕迹
> 与 Worker 侧的不一致，补丁越多反而越容易被判自动化。

### 这几个变量为什么这么设计

| 变量 | 不是随便填的理由 |
| --- | --- |
| `rainyun_ua` | Cap.js 会核对「页面与 Web Worker 对设备的说法是否一致」。UA 声称 Windows 而实际跑在 Linux 容器 —— 这一条直接判 `automated_browser_detected`。**所以默认不覆盖**，用浏览器真实值 |
| `rainyun_stealth` | 反直觉：指纹补丁打得越多越容易被抓。官方会检测 `navigator.permissions` / `toString()` 的补丁痕迹与 Worker 侧不一致。**默认关** |
| `rainyun_headful` | headless-shell 缺 `plugins` / `window.chrome` / `userAgentData` 等特征，过不了 instrumentation。有 Xvfb 时用完整 Chromium 有头跑 |
| `rainyun_min_free_mb` | 有头 Chromium 峰值约 950 MB / 23 进程。青龙 1.7G 内存下余量薄，内存不够时宁可不跑也不要 OOM 拖垮面板 |
| `rainyun_chrome` | 青龙预设的 `YZ_CHROME` 指向 headless-shell，脚本对它只作兜底；显式指定可强制换完整内核 |
### 资源占用（青龙 2 核 / 1.7G 实测）

| 指标 | 空闲 | 跑有头 Chromium | 关闭后 |
| --- | --- | --- | --- |
| 可用内存 | 485 MB | 264 MB | 462 MB（完全回收） |
| 浏览器 RSS | — | ~950 MB / 23 进程 | 0 |
| loadavg(2核) | 0.10 | 0.59 | 0.10 |

**不会拖垮青龙**，但余量薄：脚本已内置内存守卫（<420MB 直接跳过）+ 用完立即回收。
