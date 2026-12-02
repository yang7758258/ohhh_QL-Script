# 彩云天气 iOS · 广告链路逆向分析报告

- 样本：`quantumult-x-2026-12-01-235947.har`
- 客户端：彩云天气 iOS **7.63.5**（bundle: `net.colorfulclouds.app`，build 702）
- 采集时间：2026-12-01 23:59
- 规模：**1061** 条请求 / **53** 个域名
- 目的：定位全部广告投放与追踪链路，为客户端侧拦截提供最小充分规则集

---

## 一、域名分层

按请求量排序，一眼就能看出广告与业务的边界：

| 排名 | 域名 | 请求数 | 归属 | 处置 |
| :- | :--- | ---: | :--- | :--- |
| 1 | `ctrace.yuanqizhiguang.cn` | 670 | 元启之光广告 SDK 追踪 | REJECT |
| 2 | `meteorology.caiyuncdn.com` | 54 | 雷达图 CDN | 放行 |
| 3 | `starplucker.cyapi.cn` | 49 | 彩云业务（配置 / 生活指数 / 订阅） | 选择性改写 |
| 4 | `render-prod-tile.amap.com` | 38 | 高德地图瓦片 | 放行 |
| 5 | `xlog.jd.com` | 27 | 京东广告埋点 | REJECT |
| 6 | `wrapper.cyapi.cn` | 20 | 彩云业务 API 网关 | 选择性改写 |
| 7 | `api.yuanqizhiguang.cn` | 16 | 元启之光 SSP 竞价 | 改写 |
| 8 | `ad.cyapi.cn` | 14 | 彩云自有广告服务 | 改写 |
| 9 | `ssp.yg84.com` | 12 | 备用 SSP | 改写 |
| 10 | `dsp-x.jd.com` | 12 | 京东 DSP | REJECT |
| 11 | `adx.yuanqizhiguang.cn` | 10 | 元启之光广告 SDK 主服务 | 改写 |
| 12 | `sigmob.cn` 系 | 9+7+6+5+4+3 | Sigmob 广告平台 | REJECT |

**关键发现**：`ctrace.yuanqizhiguang.cn` 一个域名吃掉 63% 的请求量，全部是 `/thirdSimple`、`/thirdPartyResponse`、`/exhibit`、`/sdkLogPathUrl` 四条埋点路径，服务端返回体长度都是 **0**（`text/plain` 空响应）。这是纯粹的「发出去就丢」的统计流量。REJECT 它没有任何功能代价。

---

## 二、自有广告服务 `ad.cyapi.cn`

### 2.1 决策接口 `GET /v2/req`

固定参数：`app_name=weather`、`os_type=ios`、`version=7.63.5`、`device_id`、`user_id`、`lonlat`、`screen`、`package_name`、`ranger_id`。

广告位由 `type` + `type_id` 两个维度决定，实测 **10 种组合**：

| type | type_id | 广告位 | 单条响应 `ads[].name` |
| :--- | :--- | :--- | :--- |
| `splash` | `010` | 开屏（主） | `tobid` / pos_id `6576792272446900` |
| `splash` | `011` | 开屏（备用） | `tobid` / pos_id `1187434359527373` |
| `native` | `020` | 首页信息流 | `cq` / pos_id `601056` |
| `native` | `021` | 信息流 | `cq` |
| `native` | `022` | 信息流 | `cq` |
| `native` | `030` | 信息流 | `cq` |
| `native` | `031` | 信息流 | `cq` |
| `native` | `032` | 信息流 | `cq` |
| — | `041` | 插屏 | `status: failed`（未投） |
| — | `042` | 插屏 | `tobid` / pos_id `3489664533611858` |

响应结构（开屏样本）：

```json
{
  "status": "ok", "type": "splash", "type_id": "010",
  "timeout": 5000, "interval": 15000,
  "is_post_ad": false, "interstitial_once": 0, "close_after_click": false,
  "ads": [{"app_id":"57087","name":"tobid","pos_id":"6576792272446900"}]
}
```

**判据**：只要 `ads` 为空数组，客户端就跳过整个渲染分支——`timeout` / `interval` 等字段仍然保留，解析路径不变。

### 2.2 埋点接口 `POST /v2/log`

请求体是事件数组，包含 `request` / `served_impression` / `show` / `click` 等阶段。响应恒为 `{"status":"ok"}`，可直接伪造。

---

## 三、第三方聚合 SDK `adx.yuanqizhiguang.cn`

这是彩云天气接的**广告聚合层**（元启之光 SSA），向下聚合 6 家联盟：

| SDK 代号 | 联盟 | appId |
| :--- | :--- | :--- |
| `csj` | 穿山甲（字节） | 5057054 |
| `gdt` | 广点通（腾讯） | 1108725286 |
| `bd` | 百度 | c83ce397 |
| `ks` | 快手 | 518800001 |
| `jd` | 京东 | 342418 |
| `feisuo` | 飞搜（被 `limitInterdictionSdks` 禁用） | — |

四条链路：

1. **`GET /sdk/ad/setting`** → 各联盟的 appId / appKey / 图标。响应是数组，清空即可。
2. **`GET /sdk/ad/init`** → 缓存策略（`caches`，含 `pid` `901121` / `801013` / `601056` / `400002`）。清空 `infos` 与 `caches`。
3. **`GET /sdk/ad/get`** → **投放任务主体**，一次性下发 `tasks`（每联盟 2~3 条，含 placementId、bannerSize、竞价参数、点击区域等 40+ 字段）。这是必须清空的。
4. **`GET /sdk/ad/appList`** → 落地页 deeplink 映射表（27 个 App 的 URL Scheme）。清空后点击不会拉起外部 App。

> 注意：`/sdk/ad/setting` 里 `templateIcon` 指向 `image3.chelaile.net.cn`（车来了的 CDN），说明该 SDK 是跨 App 复用的 SaaS，彩云只是租户之一。

---

## 四、SSP 竞价

`api.yuanqizhiguang.cn/ssp/ad/list`（主）与 `ssp.yg84.com/ssp/ad/list`（备）双活。

- 竞价成功时返回 `data[]`，每条含 `clickMonitorLink`（京东 `ccc-x.jd.com/dsp/nc?ext=base64(落地页)`）、`adType`、`adShowType`、加密报价等。
- 同时配 `/ssp/tracking/winNoticeUrl`（赢标通知）与 `/ssp/tracking/show`（曝光上报），响应均为 `{"code":0,"message":"ok"}`。
- 备用域 `ssp.yg84.com` 命中时返回 `{"code":0,"data":[]}`（未中标），说明两域是同一竞价池的 A/B。

---

## 五、业务侧广告位（最隐蔽的一层）

### 5.1 弹窗配置 `starplucker.cyapi.cn/v3/config/cypage/{page}/conditions/local`

`{page}` 实测四类：`home` / `map` / `personal` / `serves_personal`。

首页响应里直接带三个弹窗：

```json
{"popups":[
  {"name":"广告提示弹窗","type":"w12","ad_on_close":true},
  {"name":"W06会员限时优惠弹窗","type":"w06","ad_on_close":true},
  {"name":"一日卡弹窗","type":"w16","ad_on_close":true}
]}
```

**`ad_on_close: true` 是重点**：关闭弹窗这个动作本身会触发广告，即「你点 × 的瞬间反而多一次曝光」。这解释了为什么关掉弹窗后信息流里会突然多一张卡。

### 5.2 信息流卡片广告位 `starplucker.cyapi.cn/v3/config`

`pic_page_card_orders`（图片页）与 `map_page_card_orders`（地图页）两张卡片顺序表里，广告位用 `AD**` 前缀命名：

- 图片页：`AD20`(order 3)、`AD21`(order 11)、`AD22`(order 18)
- 地图页：`AD30`(order 4)、`AD31`(order 12)、`AD32`(order 19)

**注意 `order` 是连续的**（1..20 / 1..21）。删掉 AD 项后必须重排 `order`，否则客户端卡片流会出错位或空白占位。这是本次脚本里唯一需要「重排版」而非单纯「删字段」的地方。

### 5.3 首页推广卡 `wrapper.cyapi.cn/v1/activity`

`type_id` 共 10 个（P01/P02/P04/W04/C01/A02/A03/A05/A08/A09）。`C01` 返回的 `activities` 里混着业务卡与推广卡：

| name | type | 性质 |
| :--- | :--- | :--- |
| `rainfall_fcst` | card | 业务（降水预报） |
| `guide_svip` | card | 会员推广 |
| `identity_tag` | card | 身份标签（带 7 天关闭冷却） |
| `invite_svip` | card | 邀请会员 |

按 `name` 白名单剔除后，业务卡原样保留。

---

## 六、复现步骤

若某版本升级后广告回归，按下面重跑一遍即可：

1. **抓包**：QX / Stream / Charles 开 HTTPS 抓包，装好 MITM 证书，冷启动 + 滑首页 + 进地图页 + 进图片页，各停留 10 秒。
2. **导出 HAR**，用下面这段筛出「广告候选」：

```javascript
const hosts = {};
for (const e of JSON.parse(fs.readFileSync(HAR,'utf8')).log.entries) {
  const h = new URL(e.request.url).host;
  hosts[h] = (hosts[h] || 0) + 1;
}
// 请求量前 15 名里，非 caiyuncdn / amap / cyapi 的都是候选
console.log(Object.entries(hosts).sort((a,b)=>b[1]-a[1]).slice(0,15));
```

3. **判广告位**：对 `ad.cyapi.cn/v2/req` 按 `type + type_id` 去重，看新版本有没有新增组合。
4. **判业务侧**：搜响应体里的 `"ads"`、`"popups"`、`"AD\d+"`、`"ad_on_close"` 四个特征串。
5. **补规则**：新增广告位按现有 `od.cyapi.cn` 模式追加一行 `[rewrite_local]` 即可，脚本无需改动（`ad.cyapi.cn` 分支已按 `type_id` 全量通杀）。

---

## 七、拦截策略对比

| 策略 | 优点 | 缺点 | 本次选择 |
| :--- | :--- | :--- | :--- |
| `REJECT` 域名 | 彻底、省电、零延迟 | 进失败重试分支；部分 SDK 会降级到备用域；可能弹占位骨架 | 仅用于纯追踪域名 |
| 响应体改空 | 业务语义正常，无异常路径 | 需要 MITM 解密 | **主力方案** |
| 请求体拦截（`script-request-body`） | 无需解密响应 | 服务端仍会跑决策逻辑，无收益 | 不用 |

---

## 八、安全与边界

- 全部操作在客户端 QX 层完成，**不修改 App 包体、不注入进程、不接触服务端**。
- 会员 / 订阅功能不在本规则集范围内：脚本只清空 `ads` 与推广卡，`guide_svip` 卡背后的会员鉴权由服务端判定，本次未做任何绕过。
- 抓包数据中的 `device_id` / `user_id` / `idfv` / 路径内业务 `token` 等标识符已在本报告中脱敏处理，一律以占位符呈现，不随规则外发。