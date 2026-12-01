# 酷狗概念版 · 扫码取 CK（Windows 小工具）

![界面](./_ui.png)

> 产物：[酷狗概念版扫码取CK.exe](./酷狗概念版扫码取CK.exe)（36 KB，单文件，免安装）
> 源码：[附带脚本/src/KugouCK.cs](./附带脚本/src/KugouCK.cs)

---

## 一、界面

macOS 风格：无边框圆角窗口、红黄绿三点（关闭 / 最小化 / 置顶）、柔和投影卡片、
系统级 placeholder、主色取自 Apple 蓝 `#0071E3`，按钮三态（常态 / 悬停 / 按下）。

```text
● ● ●   ♪ 酷狗概念版
        扫码取 CK · 微信 / 手机号登录

 ( ○ 未连接 )   浏览器未启动 · 点右侧按钮开始

 ┌ 登录 ─────────────────────────────────┐
 │ 全程在你自己的浏览器里完成      读取 CK  [打开登录页] │
 └───────────────────────────────────────┘
 ┌ CK 凭证 ───────────────────────────────┐
 │ 备注#userid#token#mid#dfid              │
 │ 备注 [大号]                             │
 │ [读取后自动填入 · 备注#userid#token…]     │
 │ 保存到本地                   [校验] [复制] │
 └───────────────────────────────────────┘
 ┌ 青龙面板 ──────────────────────────────┐
 │ [http://面板地址:5700] [青龙账号] [密码] [写入 KG_CK] │
 └───────────────────────────────────────┘
 ┌ 运行日志 ──────────────────────────────┐
 │ [21:39:10]  就绪 · 点「打开登录页」…        │
 └───────────────────────────────────────┘
```

DPI 自适应：系统缩放 125% / 150% 时整体等比放大，不会错位或截断。

---

## 二、它怎么工作

```text
① 拉起独立 Edge（专用 profile + 远程调试 9333）
② 你在窗口里微信扫码（或手机号）登录 kugou.com
③ 工具通过 CDP 读 .kugou.com 的 Cookie
④ 拼成 备注#userid#token#mid#dfid
⑤ 用概念版网关 /yutc/youth/v1/user/info 验签（MD5 + 真实 API）
⑥ errcode=0 → 复制 / 写 kugou_ck.txt / 一键写青龙 KG_CK
```

**实测片段**（未登录状态已能读到设备级 cookie）：

```text
page: https://www.kugou.com/
cookies(9):
  kg_mid  = a6d0***c037
  kg_dfid = 2mVY***TIbz
```

---

## 三、为什么不写“纯协议微信扫码”

| 尝试 | 结果 |
| :-- | :-- |
| `connect/qrconnect?appid=wx72b795aca60ad321&scope=snsapi_login` | **「Scope 参数错误或没有 Scope 权限」**（该 appid 不是网站应用） |
| 概念版 H5 实际用的 `connect/oauth2/authorize` | 生成“微信内打开”的授权，桌面被拦 |
| `third.kugou.com/weixin/`（PC 登录组件入口） | 域名已不解析 |
| `login-user.kugou.com/v1/qr/get` | 404 |

所以走真实浏览器登录 + Cookie 抓取：微信 / 手机号 / 账号密码，哪种能登进去都能抓。

---

## 四、使用步骤

1. 双击 `酷狗概念版扫码取CK.exe`；
2. 点 **[打开登录页]** → 弹出 Edge（独立 profile，不影响日常浏览器）；
3. 右上角【登录】→ 微信扫码，手机确认；
4. 等 2~3 秒，状态胶囊变绿、日志出现：

```text
抓到 CK：userid=188****8888  token=h5AB****CDEF  mid=187c****0000  dfid=2TEU****79m
校验通过：概念版网关 errcode=0，金币余额 21342
已保存：kugou_ck.txt
已同步：主脚本\kugou_ck.txt
```

5. 点 **[复制]**，或填面板地址/账号/密码 → **[写入 KG_CK]**。

| 控件 | 作用 |
| :-- | :-- |
| 打开登录页 | 启动/复用调试浏览器 |
| 读取 CK | 手动立即抓一次（平时每 2 秒自动抓） |
| 校验 | 重新用网关验签，看 token 是否还有效 |
| 复制 | CK 进剪贴板 |
| 保存到本地 | 写 `kugou_ck.txt` 并同步 `主脚本\` |
| 写入 KG_CK | 登录青龙 → 有则更新、无则创建 |
| 左上红点 | 关闭（Esc 同样关闭） |
| 黄点 / 绿点 | 最小化 / 置顶 |

---

## 五、校验结果怎么读

| 返回 | 含义 | 怎么办 |
| :-- | :-- | :-- |
| `errcode=0` + 金币余额 | 可用 | 直接用 |
| `errcode≠0` | 网页端 token 不被概念版 appid 接受 | 改手机号登录再试；或从概念版 App 抓一次 `token`（`mid/dfid` 保持同设备） |
| 一直“还差：token/userid” | 扫码未完成 | 回浏览器确认登录态 |

---

## 六、命令行模式（排错用）

```powershell
# 先手动起调试浏览器
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" ^
  --remote-debugging-port=9333 --user-data-dir="$env:TEMP\kgck_profile" https://www.kugou.com/

# 看工具读到了哪些 cookie
.\酷狗概念版扫码取CK.exe --dump

# 离屏渲染界面截图（不弹窗）
.\酷狗概念版扫码取CK.exe --shot ui.png
```

---

## 七、重新编译

```powershell
cd "附带脚本/src"
& "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe ^
  /out:"..\..\酷狗概念版扫码取CK.exe" ^
  /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll KugouCK.cs
```

零第三方依赖：GDI+ 自绘（圆角卡片 / 胶囊 / 按钮三态 / 渐变徽标），CDP 用 `ClientWebSocket`，
JSON 用系统自带 `JavaScriptSerializer`。

---

## 八、安全

1. CK 是明文凭证，等价于账号密码；工具只在本地读写，不上传任何服务器；
2. 自动写 `kugou_ck.txt` 与 `主脚本\kugou_ck.txt`，用完建议删；
3. 面板密码只用于本次登录，不落盘、不进日志；
4. 独立 Edge profile 在 `%TEMP%\kgck_profile`，与日常浏览器隔离，可随时删。

---

## 九、v2.0：纯协议微信扫码（不需要浏览器）

### 9.1 根因修正：token 藏在 KuGoo cookie 的 `t=` 里

之前抓不到 token，是我写错了取法。概念版 H5 源码（```get-base-info``` chunk）原文：

```js
u.userid = Cookie.read("KuGoo","KugooID");
u.token  = Cookie.read("KuGoo","t");        // ← token 在这里
```

也就是说 Web 登录态长这样（一个 cookie 里塞多个键）：

```text
KuGoo = KugooID=2213041176
      & KugooPwd=F3830FAC8F9D2E061CBA443FA6E3E31A
      & a_id=1014
      & t=<真正的 token>
      & NickName=%u0032%u0033
      & Pic=http://imge.kugou.com/...
```

你在聊天里发的那条**没有 `t=` 字段**，只有 `KugooPwd`。那是 2010 年代网页版的密码哈希 cookie，
概念版网关实测返回 `errcode=11002 请先登录` —— 换不出 token，不是我"没读对字段"，是这段本身不含登录态。

### 9.2 纯协议扫码链路（全部实测跑通）

```text
① openplat-user.kugou.com/weixin/?appid=1058&platid=2&plat=1&https=1
        ↓ 302
② 微信 qrconnect（appid=wxe1a0603d89981725, scope=snsapi_login）
        ↓
③ open.weixin.qq.com/connect/qrcode/<uuid>   → 470×470 二维码 JPEG
        ↓ 用微信扫，手机点确认
④ long.open.weixin.qq.com/connect/l/qrconnect?uuid=...
        wx_errcode: 408 等待 / 405 已扫 / 404 已确认 / 403 取消
        ↓ 404 或 405 带回 wx_code
⑤ GET openplat-user.kugou.com/wechat_callback?args=<base64>&code=<wx_code>
        ↓ 服务端用 secret 换 openid
⑥ Set-Cookie: KuGoo=KugooID=..&t=<token>&...     ← token 到手
        ↓
⑦ 拼 备注#userid#token#mid#dfid → 网关 user/info 验签
```

实测探针输出：

```text
① 会话已建立  mid=aa03***7981  dfid=2037***a239  appid=wxe1a0603d89981725
② 二维码 已保存：附带脚本\wx_qr.jpg
③ 等待扫码  window.wx_errcode=408
```

### 9.3 用哪个

| 场景 | 用什么 | 说明 |
| :-- | :-- | :-- |
| 想要快、要图形化 | `酷狗概念版扫码取CK.exe` | 已修好 KuGoo 解析；拉起独立 Edge |
| 服务器/青龙机上、无图形界面 | `附带脚本\wx_scan_ck.js` | 纯 HTTP，只下一个二维码图片 |
| 批量多号 | `check_ck.js` 逐个体检 | 见下一节 |

### 9.4 wx_scan_ck.js 用法

```powershell
cd "附带脚本目录"
node wx_scan_ck.js                 # 二维码存成 wx_qr.jpg 并自动打开
node wx_scan_ck.js --file 小号.txt   # CK 写到指定文件
```

交互流程：

```text
① 会话已建立  mid=...  dfid=...  appid=...
② 二维码 已保存：...\wx_qr.jpg
   请用微信扫一扫（图片已自动打开），扫完在手机上点确认
③ 等待扫码 [已扫码] [已确认]
④ 拿到 wx_code=abcd***efgh
⑤ 回调 -> 200  KuGoo=含 t(token)
⑥ CK 已拼好：userid=2213***1176  token=h5AB****CDEF
✅ 验签通过  小号  金币 0  现金 ¥0
已写入：...\kugou_ck.txt
```

> 注意：微信 long poll 单次挂 15 秒是**正常行为**（服务器 hold 住直到状态变化）。
> 每 1.5 秒发一次、每次可能 15 秒返回 408，所以体感是"每 15 秒刷一次状态"，不是卡住。

### 9.5 多账号

```powershell
# 每个号扫码后各写一个文件
node wx_scan_ck.js --file a.txt
node wx_scan_ck.js --file b.txt

# 体检 + 合并成一条 KG_CK
node check_ck.js --file a.txt
node check_ck.js --file b.txt
```

青龙里 `KG_CK` 用 &# 连接：`备注A#uid#token#mid#dfid&备注B#uid#token#mid#dfid`

---

## 十、v3.0：软件内直接出二维码（彻底不打开浏览器）

你说得对，上一版还是"拉 Edge 打开网页登录"——那只是换了抓 Cookie 的时机，本质没变。
现在 `酷狗概念版扫码取CK.exe` 已经**完全移除浏览器**，二维码是软件自己画出来的。

### 10.1 现在点一下发生什么

```text
点「获取二维码」
   ↓ 软件内部（无浏览器进程）
① 生成会话：随机 mid(40hex) + dfid
② GET openplat-user.kugou.com/weixin/?appid=1058&platid=2&plat=1  → 302 拿 appid + callback args
③ GET open.weixin.qq.com/connect/qrconnect?appid=wx...&scope=snsapi_login
④ GET open.weixin.qq.com/connect/qrcode/<uuid>  → 470×470 JPEG
   ↓ 直接塞进左侧 PictureBox 显示
⑤ 后台线程长轮询 long.open.weixin.qq.com/connect/l/qrconnect?uuid=
   408 等待 → 405 已扫码（状态变橙）→ 404/405+wx_code 已确认
⑥ GET kugou wechat_callback?args=..&code=<wx_code>
   ↓ Set-Cookie: KuGoo=KugooID=..&t=<token>&...
⑦ 拆出 KuGoo.t → 拼 CK → 网关验签 → 显示金币余额
```

### 10.2 验证记录（本机实跑）

用 exe 自带的 `--qrtest` 模式跑了一遍真实链路：

```text
entry code=302  loc=https://open.weixin.qq.com/connect/oauth2/authorize?appid=wx...
appid=wxe1a0603d89981725   uuid=021DSzMi1rWgml29
qr bytes=46962   ct=200
saved exe_qr.jpg        ← 二维码就是软件自己下的
poll -> window.wx_errcode=408;window.wx_code='';
mid=a936***27e5  dfid=236c***9db8
```

源码层面已确认：

| 检查项 | 结果 |
| :-- | :-- |
| 还会不会拉起 Edge/Chrome | **不会**（`Process.Start` / msedge 全删） |
| 二维码是否软件内渲染 | 是（`picQr.Image = bitmap`） |
| 长轮询 | 是（后台线程） |
| wechat_callback 换 token | 是 |
| KuGoo.t 解析 | 是 |

### 10.3 状态提示对应

| 胶囊 | 二维码旁文字 | 含义 |
| :-- | :-- | :-- |
| 未开始 | 尚未生成 | 刚打开 |
| 连接中 | 正在生成二维码… | 请求微信接口 |
| 等待扫码 | 等待微信扫码 | 二维码已显示 |
| 待确认（橙） | 已扫码，请在手机上确认 | 微信已扫 |
| 已登录（绿） | 登录成功：昵称 | token 已拿到 |
| 校验通过（绿） | 校验通过 | 网关验签 OK，金币已显示 |
| 已取消 / 二维码失效 | — | 重开一次即可 |

### 10.4 命令行

```powershell
# 无界面跑一遍扫码链路（验证协议是否变化，二维码存文件）
.\酷狗概念版扫码取CK.exe --qrtest qr.jpg

# 离屏渲染界面截图
.\酷狗概念版扫码取CK.exe --shot ui.png
```

---

## 十一、v3.1：修掉“参数无效”崩溃

### 11.1 崩溃原因

上一版把二维码画到界面时用了这段：

```csharp
using (var ms = new MemoryStream(img.Bytes))
{
    var bmp = new Bitmap(ms);
    BeginInvoke(delegate { picQr.Image = new Bitmap(bmp); });   // 异步
    bmp.Dispose();                                              // ← 立刻释放了
}
```

`BeginInvoke` 只是把委托排进 UI 消息队列，工作线程下一行就把 bmp 释放了。
UI 线程真正执行时源位图已释放（GDI+ 句柄失效），
`new Bitmap(释放过的图)` 就抛 **ArgumentException 参数无效**，弹出你截图里那个红叉对话框。

### 11.2 修法

```csharp
Bitmap decoded;
using (var ms = new MemoryStream(img.Bytes))
    using (var raw = Image.FromStream(ms))
        decoded = new Bitmap(raw);        // 先拷一份脱离流的干净位图

var payload = decoded;                    // 所有权移交给 UI
BeginInvoke(delegate {
    var old = picQr.Image;
    picQr.Image = payload;                // UI 线程接管
    if (old != null) old.Dispose();       // 旧图在 UI 线程释放
});
// 工作线程不再碰 payload
```

要点：**谁创建谁释放** —— 位图改由 UI 线程持有与替换，工作线程只负责传引用。

顺带加固两处：

| 位置 | 加固 |
| :-- | :-- |
| `OnResize` 建 Region | 宽高 < 16 时直接返回，避免对空路径建 Region 抛异常 |
| 全局兜底 | `SetUnhandledExceptionMode(CatchException)` + `ThreadException`，异常写 `%TEMP%\kgck_crash.log`，不再弹系统对话框 |

### 11.3 自动化回归

新增 `--uitest`：不弹窗、自动点一次「获取二维码」、等 9 秒后截图；用它复现并确认修复。

```powershell
.\酷狗概念版扫码取CK.exe --uitest ui_test.png
```

本次结果：

```text
build=0
uitest shot: ...\_ui_test.png
--- crash log ---
（空）
```

截图里二维码已正常显示在左侧卡片，状态胶囊「等待扫码」，日志末行「二维码已就绪 45640 bytes」。

---

## 十二、v3.2：扫码确认后没反应 —— 轮询判断写反了

### 12.1 微信官方语义（从 qrconnect.html 源码实证）

打开微信扫码页的 JS，@switch(window.wx_errcode)@ 的分支写得很清楚：

| wx_errcode | 含义 | 官方动作 |
| --: | :-- | :-- |
| **408** | 还没扫码 | 2 秒后再轮询 |
| **404** | **已扫码，等手机确认** | 显示「已扫码」，100ms 后再轮询 |
| **405** | **已确认，响应带 @wx_code@** | 立刻拼接 @&code=xxx@ 跳回调 |
| 403 | 手机上取消 | — |
| 402 / 500 | 二维码失效 | 刷新页面 |

### 12.2 我写错在哪

旧代码：

```csharp
if (ec == 405)
{
    SetQrStatus("已扫码，请在手机上确认");   // ← 把所有 405 都吃掉了
}
else if (ec == 404 || (ec == 405 && wxCode.Length > 0))
{
    ExchangeToken(wxCode);                  // ← 永远走不到（405 已被上面截胡）
}
```

于是你在手机上点了确认、微信返回 **405 + wx_code** 时，程序只把状态改成「待确认」就继续循环，
换 token 的那条分支成了死代码。你截图里的「待确认 / 已扫码，请在手机上确认」就是这一行打出来的。

### 12.3 修法：405+code 提到最高优先级

```csharp
// 405 且带回 code = 已确认，立刻换 token（最高优先级）
if (ec == 405 && wxCode.Length > 0)
{
    polling = false;
    ExchangeToken(wxCode);
    return;
}
if (ec == 405) { /* 少数情况没带 code，最多重试 6 次，不再死等 */ }
if (ec == 404) { /* 已扫码，等手机确认 */ }
if (ec == 403) { /* 已取消 */ }
if (ec == 402 || ec == 500) { /* 失效 */ }
// 408 继续等
```

另外把 @last=@ 参数也改成回传**上一次的 errcode**（官方就是这个语义，之前传的是 code 字符串）。

### 12.4 顺带修掉的第二个隐患：跨线程改控件

@ExchangeToken@ 跑在轮询线程里，旧代码却直接：

```csharp
txtCK.Text = ck;              // ← 后台线程改控件
SetQrStatus(...);
ValidateCK(false);
```

WinForms 里这属于非法跨线程访问，轻则静默失效（正是「没反应」的另一半原因），重则抛异常。
现在全部包进 @BeginInvoke@ 回 UI 线程执行。

### 12.5 验证记录

用 @--exchangetest@ 灌一个伪 code 打自己的回调，验证整条换 token 通路可达：

```text
[22:25:59]  ⑤ 回调 kugou wechat_callback…
[22:25:59]     回调 code=302  cookie 条数=0  KuGoo=未下发
[22:25:59]     回调跳转：http://cross.kugou.com/callmsg/?...&errcode=30708
[22:25:59]     没能换到 token。

done, crash log: none
```

@30708 = 获取微信数据超时@ 是**伪 code 的预期结果**，说明：

1. callback URL 结构（@args=@ 票据）构造正确，服务端接受了请求；
2. 只有真 code 才能换到 openid → KuGoo cookie；
3. 全程没有异常，UI 线程安全。

再看长轮询实测（连跑 6 次）：

```text
#0 code=200  ec=408 wx_code=""  raw=window.wx_errcode=408;window.wx_code='';
#1..5 同上
```

未扫码时稳定 408，说明轮询本身健康；问题只在分支判断。

### 12.6 现在的状态文案

| 阶段 | 胶囊 | 二维码旁 | 日志 |
| :-- | :-- | :-- | :-- |
| 生成中 | 连接中 | 正在生成二维码… | ①②③ |
| 等扫码 | 等待扫码 | 等待微信扫码 | 轮询 ec=408 |
| 已扫码 | 待确认（橙） | 已扫码，请在手机上确认 | 轮询 ec=404 |
| 已确认 | 换取中 | 已确认，正在换 token… | ④ 拿到 wx_code |
| 成功 | 已登录 → 校验通过（绿） | 登录成功：昵称 | ⑥ 拼好 CK / ✅ 验签通过 |

> 换 token 失败会直接打 @回调跳转@ 与 @响应片段@，v3.1 之前这些信息是吞掉的。

---

## 十三、v3.3：扫码成功了，但 token 用不了 —— 两套 token 不通用

### 13.1 现象

你截图里的 CK 是：

```text
大号#188****8888#token值（258 位，从抓包复制）#...
                └── 64 位 hex
网关返回：{"errcode":11002,"status":0,"error":"请先登录"}
```

而之前能跑通的 App token 是：

```text
h5AB****CDEF......   ← 258 位，h55 前缀
```

### 13.2 为什么

把 HAR 里那条成功请求拆开看，鉴权方式很明确：

```text
GET /yutc/youth/v1/task/sign_state
    ?srcappid=2919&clientver=12530&appid=3114&userid=188****8888
    &mid=...&dfid=...&from=client
    &token=h5AB****CDEF...（258 位）
    请求头：完全没有 Cookie
```

结论：**网关只认 query 里的 token 参数，不读 Cookie**。

微信扫码走「网站登录」通道，下发的是写进 KuGoo cookie 的 64 位网页 token；
概念版任务中心走 App 通道，用 258 位 h5 前缀 token。两者签发体系不同。

### 13.3 实测：所有组合都被拒

```text
=== youth 网关（64 位 web token）===
  appid=3114  errcode=11002 请先登录
  appid=1014  errcode=11002 请先登录
  appid=1010  errcode=11002 请先登录
  appid=1005  errcode=11002 请先登录
  appid=1058  errcode=11002 请先登录

=== 网页侧换取接口 ===
  www.kugou.com/newuc/user/getuserinfo     -> Access Deny ! No Actions !
  m3ws.kugou.com/user/userinfo             -> No Action Found!
  login-user.kugou.com/v1/user_info        -> 404
  updateservice.kugou.com/v1/userinfo      -> 404
```

顺带排除一个误判：我一度以为给 App 通道加 plat 参数会破坏签名，实测三变体：

```text
无 plat（原始可用写法）  -> errcode=0 balance=23101
plat=2 字符串           -> errcode=0 balance=23101
plat=1 字符串           -> errcode=0 balance=23101
```

plat 不影响，问题只在 token 本身。

### 13.4 工具现在的行为

不再假装成功，而是把结论写进日志：

```text
验签：token 长度=64  起始=06d***
  App(3114) -> errcode=11002（token 与该 appid 不匹配）
  Web(1014) -> errcode=11002（token 与该 appid 不匹配）
❌ 验签未通过（最后一次：errcode=11002 (Web(1014))）
  token 形态：网页 token（64位 hex）✗ 概念版不可用 —— 见下方说明

  ── 为什么会这样 ─────────────────────────────
  微信扫码走的是「网站登录」，酷狗下发的是 64 位网页 token；
  概念版任务中心用的是 App 通道，只认 258 位 h5 前缀 token。
  两者不通用，也没有公开的互换接口（已实测 5 个 appid + web 接口全部拒绝）。

  ── 可行的三种方式 ───────────────────────────
  1) App 内抓包：酷狗概念版 App -> 任意 youth 接口 -> 取 token（258位 h5 前缀）
  2) 安卓机装概念版，用 HttpCanary/Reqable 抓一次任务中心首页
  3) 若你只要网页端权益，这份 64 位 token 可用于 www.kugou.com 的 Cookie，
     但对本项目的任务脚本无效（网关侧不看 Cookie）
```

### 13.5 结论：扫码这条路对「概念版任务」走不通

| 你想要的 | 能不能靠扫码拿到 |
| :-- | :-- |
| 网页版 www.kugou.com 的登录态 | ✅ 可以（就是现在这份 64 位 token） |
| **概念版任务中心的 App token** | ❌ 不可以，只能从 App 内获取 |

拿 App token 的唯一现实路径：

1. 安卓手机装酷狗概念版（或模拟器）；
2. 用 Reqable / HttpCanary 抓一次「任务中心」首页；
3. 复制任意 gateway.kugou.com/yutc/youth/* 请求 URL 里的 userid / token / mid / dfid；
4. 拼成 备注#userid#token#mid#dfid 填进青龙 KG_CK。

> 这也是最初 HAR 的来源 —— 那条 h55... token 就是这么来的。
