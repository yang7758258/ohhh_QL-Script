# 彩云天气 iOS · Quantumult X 去广告

抓包样本：`quantumult-x-2026-12-01-235947.har`（彩云天气 iOS 7.63.5，1061 条请求 / 53 个域名）
产出：**1 个 QX 重写脚本 + 1 份重写资源 + 1 份广告域名拒绝清单 + 1 份 BoxJs 订阅**

---

## 一、怎么装（两条链接，复制即用）

在 iPhone 上用 Quantumult X 扫下面任一方式导入。

### 1. 重写资源（核心，必须装）

QX → 配置文件 → **重写** → 引用 → 右上角 + → 粘贴：

```
https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/main/caiyun.qx.rewrite.conf
```

脚本走远程直引，**不需要手动把 js 放进 Scripts 目录**。

### 2. 广告域名拒绝清单（强烈建议，砍流量）

QX → 配置文件 → **过滤器** → 引用 → 右上角 + → 粘贴：

```
https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/main/caiyun.qx.adreject.list
```

### 3. 一键导入（两个一起装）

浏览器打开：

```
quantumult-x:///add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyang7758258%2Fohhh_QL-Script%2Fmain%2Fcaiyun.qx.rewrite.conf%2Ctag%3D%E5%BD%A9%E4%BA%91%E5%A4%A9%E6%B0%94%E5%8E%BB%E5%B9%BF%E5%91%8A%2Cupdate-interval%3D86400%2Copt-parser%3Dfalse%2Cenabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyang7758258%2Fohhh_QL-Script%2Fmain%2Fcaiyun.qx.adreject.list%2Ctag%3D%E5%BD%A9%E4%BA%91%E5%B9%BF%E5%91%8A%E5%9F%9F%E5%90%8D%E6%8B%92%E7%BB%9D%2Cupdate-interval%3D86400%2Cenabled%3Dtrue%22%5D%7D
```

> 装完记得确认 MITM 证书已安装并在「设置 → 证书信任设置」里信任，否则重写对 HTTPS 不生效。

---

## 二、砍掉了什么

| # | 广告位 / 链路 | 拦截主机 | 手法 |
| :- | :--- | :--- | :--- |
| ① | 开屏广告（type_id 010 / 011） | `ad.cyapi.cn/v2/req` | 响应体 `ads` 清空 |
| ② | 信息流原生广告（020 / 021 / 022 / 030 / 031 / 032） | `ad.cyapi.cn/v2/req` | 同上，全 type_id 通杀 |
| ③ | 插屏广告（041 / 042） | `ad.cyapi.cn/v2/req` | 同上 |
| ④ | 广告埋点上报 | `ad.cyapi.cn/v2/log` | 返回 `{"status":"ok"}` |
| ⑤ | 第三方聚合 SDK（Sigmob / 穿山甲 / 广点通 / 快手 / 京东 / 百度） | `adx.yuanqizhiguang.cn/sdk/ad/*` | `tasks` / `infos` 清空，不下发任何任务 |
| ⑥ | SSP 实时竞价 | `api.yuanqizhiguang.cn`、`ssp.yg84.com` | `data` 返回空数组 |
| ⑦ | 首页 / 地图页 / 个人页 弹窗（含「广告提示弹窗」「一日卡弹窗」） | `starplucker.cyapi.cn/v3/config/cypage/*/conditions/*` | `popups` / `actions` / `results` 全清 |
| ⑧ | 信息流卡片广告位 AD20 / AD21 / AD22 / AD30 / AD31 / AD32 | `starplucker.cyapi.cn/v3/config` | 按 `name` 剔除并重排 `order` |
| ⑨ | 首页推广活动卡（guide_svip / invite_svip / identity_tag） | `wrapper.cyapi.cn/v1/activity` | 按 `name` 白名单过滤 |
| ⑩ | 7 家广告联盟的纯追踪域名 | 见拒绝清单 | `REJECT` |

**没动的东西**：实时天气、逐小时预报、雷达图（`meteorology.caiyuncdn.com`）、地图瓦片（`render-prod-tile.amap.com`）、生活指数、台风 / 潮汐 / 地震 / 日出日落——全部原样放行。

---

## 三、为什么用「返回空列表」而不是 REJECT

这是本次偏偏不用 `REJECT` 的核心原因：

1. **REJECT 会进失败分支**。彩云天气的广告 SDK 对 HTTP 失败有重试与降级逻辑，断连后反而可能触发二次请求、弹出「广告加载失败」占位骨架，甚至拖慢开屏。
2. **返回结构合法的空响应** 让 App 认为「当前无广告可投」，直接跳过渲染。业务侧语义是正常返回，不产生任何异常路径。
3. **`ad.cyapi.cn/v2/req` 是自有广告决策接口**，不是第三方 SDK。它同时承载 `type` 和 `type_id` 两个维度（实测 10 种组合：splash 010/011、native 020/021/022/030/031/032、interstitial 041/042）。脚本保留原响应里的 `type` / `type_id` / `timeout` 等字段，只把 `ads` 置空，客户端解析路径完全不变。

---

## 四、脚本行为细节

`caiyun_ad.js` 是单文件、零依赖、ES5 语法（QX 的 JSContext 老版本也能跑）：

- **域名分流**：先解析 `host` 与 `path`，逐段匹配，不依赖正则回溯。
- **能改就改原响应**：`ad.cyapi.cn/v2/req`、`adx/sdk/ad/get`、`ssp/ad/list` 都是先 `JSON.parse` 原始 body，改字段再序列化回去，**保留服务端新增的任何字段**（版本升级不会因为脚本硬编码结构而炸）。
- **不能改就降级成空骨架**：原 body 解析失败时返回最小合法结构，保证客户端不会拿到 `null`。
- **兜底不改非目标请求**：任何未命中的 URL 走 `$done({})`，原样放行。

单测（14 条，全部取自 HAR 真实响应）已全绿。

---

## 五、验证方法

装完后按这个顺序验证：

1. **开屏**：冷启动 App。原来会有一张 5 秒开屏 + 「跳过」按钮，现在应该直接进首页。
2. **首页信息流**：往下滑，原来的京东 / 拼多多推荐卡消失，卡片顺序连续、无空白占位。
3. **首页弹窗**：「广告提示弹窗」「W06 会员限时优惠」「一日卡」三个弹窗不再出现。
4. **QX 日志**：在 QX → 更多 → 日志里能搜到 `ad.cyapi.cn` 被重写命中；`ctrace.yuanqizhiguang.cn` 全部 REJECT。

**流量侧**：抓包对比，一次冷启动的 `ctrace.yuanqizhiguang.cn` 请求从 600+ 条降到 0（该域名在本次抓包里占 670/1061，即 63% 的请求量）。

---

## 六、排错

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| 开屏广告还在 | MITM 证书没信任 / 主机没进 hostname | QX → 设置 → MITM 里确认 6 个主机都在，并确认证书「已信任」 |
| 首页出现空白卡片 | 卡片布局依赖 `order` 连续 | 已处理（脚本会重排 `order`）；若仍出现，把 QX 日志里的响应贴出来 |
| 天气拉不出来 | 拒绝清单误伤 | 检查是否手动加了 `cyapi.cn` 泛域名后缀，那会连天气本体一起断 |
| 某版本升级后广告回来了 | 新增了广告域名 | 按 `REPORT-彩云天气逆向.md` 的复现步骤重新抓包，追加规则 |

---

## 七、文件说明

| 文件 | 用途 |
| :--- | :--- |
| `caiyun_ad.js` | QX 响应改写主脚本（零依赖 ES5） |
| `caiyun.qx.rewrite.conf` | 重写资源（`[rewrite_local]` + `[mitm]`） |
| `caiyun.qx.adreject.list` | 过滤器资源（纯广告域名 `REJECT`） |
| `caiyun.qx.boxjs.json` | BoxJs 订阅（可选，图形化开关） |
| `README-彩云天气去广告.md` | 本文档 |
| `REPORT-彩云天气逆向.md` | 抓包分析报告（复现步骤 + 证据链） |

---

## 八、免责

脚本仅作用于本机 QX 客户端与你自己设备上的流量，不修改 App 包体、不接入服务端、不绕过任何付费权限（会员功能仍受服务端鉴权）。仅用于个人学习与流量分析。