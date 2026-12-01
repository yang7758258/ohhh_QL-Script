# lhbili —— 滑块求解模块（第三方，MIT，原样引入）

本目录代码**不是本项目原创**，来自开源项目：

| 项 | 值 |
| --- | --- |
| 仓库 | https://github.com/CheerfulChen/longfor-sign |
| 许可 | MIT |
| 引入时间 | 2026-12-01 |
| 引入方式 | 逐字节原样下载，**未做任何修改** |

## 文件对照

```text
captcha.py                        ← 上游 core/captcha.py（求解编排：出题→还原→识别→轨迹→AC编码→提交）
captcha_support/decode_o_string.py      ← 乱序串 o → 切片顺序
captcha_support/restore_correct.py      ← 按顺序还原 32 条竖切片
captcha_support/image_recognition_v2.py ← OpenCV 找缺口（Canny + matchTemplate）
captcha_support/trajectory_enhanced.py  ← 贝塞尔曲线 + 抖动生成人手轨迹
captcha_support/ac_encoder_full.py      ← AC 参数编码（17 类事件的异或加密 + 自定义 Base64）
solve_once.py                     ← 【本项目新增】桥接：打印 CAPTCHA_TOKEN=xxx 给 Node 读
__init__.py                       ← 【本项目新增】空文件，让相对导入成立
```

## 为什么必须作为「包」导入

`captcha.py` 内部用的是相对导入 `from .captcha_support import ...`。
直接 `import captcha` 会报 `ImportError`；必须把上级目录加进 sys.path 后
`from lhbili import captcha`。`solve_once.py` 已经处理好这件事。

## 依赖

```powershell
pip install opencv-python numpy Pillow requests
```

Python 3.7 需要指定版本：`opencv-python==4.6.0.66`（更高版本已放弃 3.7）。

## 实测

2026-12-01 接入当天，两个账号三个入口全部签到成功（含此前连续 15 天报 8040012 的账号）：

```text
🧩 要求人机验证（8040012），正在解滑块…
✅ 小程序入口：签到成功（滑块通过），+5 成长值
```

坐标换算日志形如：

```text
验证码坐标换算：image=400x200 raw_center_x=275 raw_top_y=54 x=181 y=40 y_source=server
验证码验证结果：success=True
```
