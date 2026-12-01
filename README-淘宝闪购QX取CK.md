# 淘宝闪购 · QX 自动抓 CK

在 Quantumult X 里自动抓取淘宝闪购 / 饿了么「幸运星」页面的登录态，同步到青龙面板的环境变量。
打开 App 逛一次活动页就自动更新，不用抓包、不用手动复制 Cookie。

## 一、装重写（二选一）

### 方式 A：一键装（推荐）

在 iPhone 上点这个链接，QX 会自动弹窗安装：

> 把这个地址发到手机上打开即可：
> `https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/main/sgqx.rewrite.conf`

也可以手动：QX → 配置 → 重写 → 引用 → 添加：

```
https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/main/sgqx.rewrite.conf
```

### 方式 B：走 BoxJs

BoxJs → 订阅 → 添加：

```
https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/main/sgqx.boxjs.json
```

添加时会问要不要顺便装重写，点「安装」。之后青龙信息在 BoxJs 面板里填。

## 二、填青龙信息（二选一）

### 方式 A：BoxJs 面板（装过 BoxJs 的话）

BoxJs 首页 →「淘宝闪购 · QX 自动取 CK」→ 填青龙地址 / Client ID / Client Secret。

### 方式 B：直接改脚本（没装 BoxJs）

1. 下载脚本：
   `https://raw.githubusercontent.com/yang7758258/ohhh_QL-Script/main/shangou_qx_ck.js`
2. 用任意编辑器打开，改开头这 4 行：

```js
var CONFIG = {
  mode: 'ql',
  qlUrl: 'http://你的青龙地址:5700',   // ← 改这里
  qlId: '你的ClientID',                // ← 改这里
  qlSecret: '你的ClientSecret',        // ← 改这里
  ...
```

3. 存到 iPhone 的 `Quantumult X/Scripts` 目录
4. 把重写里的脚本地址改成文件名：
   `... url script-response-header shangou_qx_ck.local.js`

> ⚠️ 本仓库是公开的，**绝对不要把填好凭据的脚本传上来**。

## 三、拿青龙的 Client ID / Secret

青龙面板 → 应用设置 → 新建应用：

| 项 | 填什么 |
| :--- | :--- |
| 名称 | 随意，如 `SHANGOU-QX` |
| 权限 | **只勾「环境变量」** |
| 有效期 | 尽量长 |

建完复制 Client ID 与 Client Secret。关掉弹窗就看不到了，忘了就删掉重建。

## 四、验证

1. 确认 QX 证书已安装且**在「设置 → 通用 → 关于本机 → 证书信任设置」里信任**
2. 打开淘宝 App → 淘宝闪购 → 幸运星页，停 2–3 秒
3. 手机应弹通知：

```
闪购取CK
已同步 22***56（首次抓取）
青龙 updated；字段：SID、cookie2、unb、x-umt
```

## 五、它做什么

| 步骤 | 说明 |
| :--- | :--- |
| 拦截 | 只拦 `waimai-guide.ele.me/h5/`，响应头阶段 |
| 取值 | 请求头 Cookie（SID/cookie2/unb）+ x-umt/x-utdid/x-ele-ua，并入响应 Set-Cookie（_m_h5_tk/tfstk） |
| 校验 | 缺 cookie2/unb 判硬拦（那是小程序通道，推上去必失效）；缺 x-umt 只告警 |
| 去重 | 身份指纹（SID+设备令牌）变了立刻推；只有附属字段轮转则 180 秒内不推；每 6 小时刷一次全量 |
| 写入 | 青龙 OpenAPI，按 unb 合并，保留同变量的其他账号 |
| 放行 | 永远 `$done({})` 原样放行，不改包、不发业务请求 |

## 六、安全

- 仓库里**不含任何凭据**
- 手机本地只存掩码摘要（`闪购22***56`、长度、刷新字段名），不存 Cookie 原文
- 通知里只有账号掩码和字段名
- 凭据只存在你自己的 BoxJs 或本机脚本里

## 七、排错

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| 一直没通知 | 证书没信任 | 设置 → 通用 → 关于本机 → 证书信任设置 |
| 「未配置同步通道」 | 青龙信息没填 | 改 CONFIG 的 qlUrl/qlId/qlSecret |
| 「抓到但未同步」 | 抓的是小程序通道 | 必须在**淘宝 App**里打开活动页 |
| 「青龙 401」 | 凭据错或权限没勾 | 重建应用，勾「环境变量」 |
| 「连接青龙失败」 | 手机连不上青龙 | 内网用内网 IP，外面用公网域名 |
| 变量没变化 | 去重生效 | 正常，换号或等 6 小时 |

## 八、许可

MIT
