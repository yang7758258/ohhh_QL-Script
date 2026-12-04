#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# -------------------------------------------------------------------------
#  项目名称：欧普照明（签到 / 日常任务 / 积分商城）
#  脚本文件：opple_daily.py
#  更新说明：
#    2026-12-04  Mist  仓库首发：签到 + 案例分享 + 会员资产 + 京东E卡兑换进度
# -------------------------------------------------------------------------
#  Author : Mist
#  声明   : 仅供个人学习与技术研究，仅用于自己有权操作的账号，风险自负
# -------------------------------------------------------------------------
#  cron "5 8 * * *" opple_daily.py
#  new Env('欧普照明');
# -------------------------------------------------------------------------
"""
接口取证 (HAR 186 条请求 → 48 条业务请求):
  POST /opple/scrm/mkt/activities/sign:search   {"activityId":100000370}
  POST /opple/scrm/mkt/activities/sign:join     {"activityId":100000370} → point
  GET  /opple/scrm/member/info                  → vipMemberPointDTO.pointValue
  POST /opple/scrm/member/point_records:search  {"pageIndex":1,"pageSize":50}
  POST /opple/scrm/vip/task/queryPage           {"pageIndex":1,"pageSize":20}
  POST /opple/scrm/product/awards/deploy_up:search {"pageIndex":1,"pageSize":100}
  POST /opple/scrm/home/decorate:search         {"id":9999998}  积分商城首页
  POST /opple/scrm/cms/case/decorate:search     {"pageIndex":1,"pageSize":1,"caseCategory":100013}
  GET  /opple/scrm/cms/case/share/{id}?id={id}  → content:true 并派发 +20 积分
"""
import os
import sys
import json
import time
import random
import base64
import re
import unicodedata
from datetime import datetime, timedelta

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

import requests

SCRIPT_VERSION = "v1.0.0"

# ========================================
# 全局配置
# ========================================
BASE_URL = "https://kfscrm.opple.com/opple/scrm"
APP_ID = "wx17a032a586c19379"
MINI_VERSION = "328"
ACTIVITY_ID = 100000370          # 签到有礼
MALL_PAGE_ID = 9999998           # 积分商城首页装修 id
CASE_CATEGORY = 100013           # 全屋智能照明 (案例分享取案例用)
FALLBACK_CASE_ID = 1000883       # 抓包时的案例 (欧普家游记 VOL.79)
CODE_ALREADY_SIGNED = 1160092    # 今日已签到

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
      "Chrome/144.0.0.0 Safari/537.36 MicroMessenger/7.0.20.1781(0x6700143B) NetType/WIFI "
      "MiniProgramEnv/Windows WindowsWechat/WMPF WindowsWechat(0x63090a13) "
      "UnifiedPCWindowsWechat(0xf2541f38) XWEB/25799")
REFERER = "https://servicewechat.com/%s/%s/page-frame.html" % (APP_ID, MINI_VERSION)


def env(key, default=""):
    return (os.environ.get(key) or os.environ.get(key.lower()) or default).strip()


def env_bool(key, default=True):
    v = env(key, "on" if default else "off").lower()
    return v not in ("off", "false", "0", "no", "disable", "disabled")


globalConfig = {
    "enable_sign": True,
    "enable_share": env_bool("OPPLE_SHARE", True),
    "enable_mall": env_bool("OPPLE_MALL", True),
    "enable_notify": env_bool("OPPLE_PUSH", True),
    "mall_limit": int(env("OPPLE_MALL_LIMIT", "40") or 40),
    "jd_limit": int(env("OPPLE_JD_LIMIT", "3") or 3),
    "push_bytes": int(env("OPPLE_PUSH_BYTES", "1800") or 1800),
    "query_only": env("OPPLE_TEST_MODE", "").lower() == "query",
}

# 每日稳定产出：签到 10 + 案例分享 20（分享关掉就只算签到），用于折算兑换天数
globalConfig["daily_points"] = int(env("OPPLE_DAILY_POINTS", "0") or 0) or (
    10 + (20 if globalConfig["enable_share"] else 0))


# ========================================
# 文本排版工具 (中文全角对齐)
# ========================================
def text_width(s):
    """按东亚字符宽度计算显示宽度 (全角=2, 半角=1)"""
    w = 0
    for ch in str(s):
        w += 2 if unicodedata.east_asian_width(ch) in ("W", "F") else 1
    return w


def pad(s, width, align="left"):
    s = str(s)
    gap = width - text_width(s)
    if gap <= 0:
        return s
    return (" " * gap + s) if align == "right" else (s + " " * gap)


def ellipsis(s, width):
    """按显示宽度截断并补省略号"""
    s = str(s)
    if text_width(s) <= width:
        return s
    out = ""
    for ch in s:
        if text_width(out + ch) > width - 1:
            break
        out += ch
    return out + "…"


def mask_str(s):
    s = str(s or "")
    if len(s) >= 7:
        return s[:3] + "****" + s[-4:]
    if len(s) >= 3:
        return s[:2] + "***"
    return s or "-"


def ts_str(ms):
    try:
        return datetime.fromtimestamp(int(ms) / 1000).strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        return "-"


def day_of(ms):
    try:
        return datetime.fromtimestamp(int(ms) / 1000).strftime("%Y-%m-%d")
    except Exception:
        return ""


# ========================================
# 商城商品分类与渲染
# ========================================
CASH_RE = re.compile(r"[+＋]\s*(\d+(?:\.\d+)?)\s*元")
MARKET_RE = re.compile(r"[¥￥]\s*(\d+(?:\.\d+)?)")
SECKILL_SUFFIX_RE = re.compile(r"[（(]\s*\d+\s*积分\s*[+＋]\s*\d+(?:\.\d+)?\s*元\s*秒?\s*[）)]")


def clean_name(name):
    """去掉「（60积分+329元秒）」这类价格后缀，价格单独展示"""
    return SECKILL_SUFFIX_RE.sub("", name or "").strip() or (name or "").strip()


def classify_goods(name, module_name=""):
    n = name or ""
    if "秒" in n or CASH_RE.search(n):
        return "秒杀特惠"
    if any(k in n for k in ("E卡", "礼品卡", "加油卡", "充值卡", "代金券", "卡密", "话费", "流量", "红包")):
        return "电子卡券"
    if "欧普" in module_name or any(k in n for k in ("欧普", "吸顶灯", "风扇灯", "浴霸", "夜灯", "台灯", "浴顶")):
        return "欧普好物"
    return "生活好物"


def parse_cash(name):
    m = CASH_RE.search(name or "")
    return float(m.group(1)) if m else 0.0


def goods_status(points, my_points, sold_out=False):
    if sold_out:
        return "已售罄", False
    if my_points >= points:
        return "✓ 可兑", True
    return "差%d分" % (points - my_points), False


JD_CARD_RE = re.compile(r"京东\s*[EＥ]\s*卡", re.I)
CASE_SHARED_RE = re.compile(r"CMS_POST_\d+_(\d+)")
YEN_RE = re.compile(r"(\d+(?:\.\d+)?)\s*元")


def jd_label(name):
    """『京东E卡 电子卡 5元（卡密）』→『京东E卡 5元』，推送里更清爽"""
    m = YEN_RE.search(name or "")
    if m:
        v = float(m.group(1))
        return "京东E卡 %s元" % (int(v) if v == int(v) else v)
    return ellipsis(name, 24)


class GoodsCatalog(object):
    """积分商城目录：上架商品 + 首页装修商品，合并去重后分组"""

    ORDER = ["秒杀特惠", "电子卡券", "欧普好物", "生活好物", "已上架实物"]

    def __init__(self, my_points, daily_points=30):
        self.my_points = my_points
        self.daily_points = max(1, int(daily_points or 30))
        self.items = []          # dict: name, points, cash, group, sold_out, source
        self._seen = set()

    def add(self, name, points, cash=0.0, group="生活好物", sold_out=False, source=""):
        name = (name or "").strip()
        if not name:
            return
        short = clean_name(name)
        key = re.sub(r"\s+", "", short)
        try:
            points = int(points)
        except Exception:
            points = 0
        if key in self._seen:
            # 同名商品: 若旧记录已售罄而新记录可兑，用新记录覆盖，避免误报售罄
            if not sold_out:
                for it in self.items:
                    if re.sub(r"\s+", "", it["name"]) == key and it["sold_out"]:
                        it.update({"points": points, "cash": cash or 0.0,
                                   "group": group, "sold_out": False, "source": source})
                        break
            return
        self._seen.add(key)
        self.items.append({
            "name": short, "full": name, "points": points, "cash": cash or 0.0,
            "group": group, "sold_out": sold_out, "source": source,
        })

    def cost_text(self, it):
        txt = "%d分" % it["points"]
        if it["cash"]:
            txt += "+¥%.0f" % it["cash"]
        return txt

    def add_deploy_up(self, record_list):
        for r in record_list or []:
            sold_out = bool(r.get("isEnd")) or (str(r.get("stock", "")) == "0")
            self.add(r.get("skuName") or r.get("mallDisplayName"),
                     r.get("storePoint") or 0, 0.0, "已上架实物", sold_out, "上架")

    def add_decorate(self, blocks):
        for b in blocks or []:
            if b.get("type") != 19:
                continue
            module_name = b.get("name") or ""
            for grp in b.get("content") or []:
                for good in ((grp.get("operate") or {}).get("good") or []):
                    name = good.get("name") or ""
                    grp_name = classify_goods(name, module_name)
                    self.add(name, good.get("storePoint") or 0, parse_cash(name), grp_name, False, "首页")

    def grouped(self):
        out = []
        for g in self.ORDER:
            rows = [x for x in self.items if x["group"] == g]
            if not rows:
                continue
            rows.sort(key=lambda x: (x["points"], x["name"]))
            out.append((g, rows))
        return out

    def count(self):
        return len(self.items)

    def affordable(self):
        return len([x for x in self.items if self.my_points >= x["points"] and not x["sold_out"]])

    def jd_cards(self, limit=3):
        """京东 E 卡：按所需积分升序取前 limit 个"""
        rows = [x for x in self.items if JD_CARD_RE.search(x["name"]) and not x["sold_out"]]
        rows.sort(key=lambda x: x["points"])
        return rows[:limit], len(rows)

    def days_need(self, points):
        """按每日稳定产出折算还差几天 (已够则 0)"""
        gap = int(points) - int(self.my_points)
        if gap <= 0:
            return 0
        return (gap + self.daily_points - 1) // self.daily_points

    # ---------------- 控制台表格 (等宽对齐) ----------------
    def render_console(self, limit=200):
        W_IDX, W_NAME, W_COST, W_ST = 4, 34, 12, 9
        lines = []
        lines.append("  " + pad("#", W_IDX) + pad("商品名称", W_NAME)
                     + pad("所需积分", W_COST, "right") + "  " + "状态")
        lines.append("  " + "─" * (W_IDX + W_NAME + W_COST + W_ST + 1))
        idx = 0
        for gname, rows in self.grouped():
            if idx >= limit:
                break
            lines.append("  ▍%s (%d 件)" % (gname, len(rows)))
            for it in rows:
                if idx >= limit:
                    break
                idx += 1
                status, _ = goods_status(it["points"], self.my_points, it["sold_out"])
                lines.append("  " + pad(idx, W_IDX) + pad(ellipsis(it["name"], W_NAME - 1), W_NAME)
                             + pad(self.cost_text(it), W_COST, "right") + "  " + status)
        if self.count() > limit:
            lines.append("  …… 其余 %d 件已省略 (OPPLE_MALL_LIMIT)" % (self.count() - limit))
        return "\n".join(lines)

    # ---------------- 推送版 (只推京东 E 卡, 带兑换预计天数) ----------------
    def render_jd_push(self, limit=3):
        # 只列 E 卡本体，末尾不加「另 N 个未展示」这类补白句
        cards = self.jd_cards(limit)[0]
        lines = []
        if not cards:
            lines.append("• 当前货架无京东E卡")
            return lines
        for it in cards:
            if self.my_points >= it["points"]:
                tail = "✓ 可兑"
            else:
                tail = "还差 %d 分 · 约 %d 天" % (
                    it["points"] - self.my_points, self.days_need(it["points"]))
            lines.append("• %s | %s | %s" % (jd_label(it["name"]), self.cost_text(it), tail))
        return lines


# ========================================
# 用户服务
# ========================================
class UserService(object):
    def __init__(self, index, config_str):
        self.index = index
        self.valid = False
        self.notify_logs = []
        self.remark = ""
        self.token = ""
        self.mobile = ""
        self.member_id = ""
        self.exp = 0
        self.points = 0
        self.level_name = ""
        self.growth = 0
        self.task_list = []
        self.mall = None
        self.sign_info = {}
        self.result = {
            "sign": "-", "share": "-", "points_before": 0, "points_after": 0,
            "gain": 0, "streak": 0, "level": "", "growth": 0, "next_need": "-",
        }
        self._parse_config(config_str)
        self.session = self._new_session()

    # ---------------- 初始化 ----------------
    def _parse_config(self, raw):
        raw = (raw or "").strip().strip('"').strip("'")
        if "#" in raw:
            self.token, self.remark = raw.split("#", 1)
        else:
            self.token = raw
        self.token = self.token.strip()
        if self.token.lower().startswith("bearer "):
            self.token = self.token[7:].strip()
        payload = self._jwt_payload(self.token)
        if payload:
            self.mobile = str(payload.get("mobile") or "")
            self.member_id = payload.get("memberId") or ""
            self.exp = int(payload.get("exp") or 0)

    @staticmethod
    def _jwt_payload(tok):
        try:
            seg = tok.split(".")[1]
            seg += "=" * (-len(seg) % 4)
            return json.loads(base64.urlsafe_b64decode(seg).decode("utf-8"))
        except Exception:
            return {}

    @staticmethod
    def _new_session():
        s = requests.Session()
        s.trust_env = False
        s.proxies = {"http": None, "https": None}
        s.headers.update({
            "User-Agent": UA,
            "xweb_xhr": "1",
            "Content-Type": "application/json",
            "Accept": "*/*",
            "Accept-Language": "zh-CN,zh;q=0.9",
            "Referer": REFERER,
            "Access-Token": "",
        })
        return s

    # ---------------- 日志 ----------------
    def log(self, msg, notify=False):
        line = "[%s] 账号[%d] %s" % (datetime.now().strftime('%H:%M:%S'), self.index, msg)
        print(line)
        if notify:
            self.notify_logs.append(str(msg))

    def tag(self):
        name = self.remark or mask_str(self.mobile) or ("账号%d" % self.index)
        return name

    # ---------------- HTTP ----------------
    def request(self, method, path, body=None, retries=3):
        url = BASE_URL + path
        last = None
        for attempt in range(1, retries + 1):
            try:
                kw = {"timeout": 20}
                if body is not None:
                    kw["data"] = json.dumps(body, separators=(",", ":"), ensure_ascii=False).encode()
                self.session.headers["Access-Token"] = self.token
                resp = self.session.request(method, url, **kw)
                if resp.status_code >= 500:
                    last = "HTTP %d" % resp.status_code
                    time.sleep(1.2 * attempt)
                    continue
                try:
                    return resp.json()
                except Exception:
                    last = "响应非 JSON: %s" % (resp.text or "")[:120]
                    return {"code": -1, "chnDesc": last, "ok": False}
            except Exception as e:
                last = str(e)
                if attempt < retries:
                    time.sleep(1.0 * attempt)
        return {"code": -1, "chnDesc": "请求异常: %s" % last, "ok": False}

    def get(self, path):
        return self.request("GET", path)

    def post(self, path, body=None):
        return self.request("POST", path, body if body is not None else {})

    @staticmethod
    def ok(resp):
        return isinstance(resp, dict) and resp.get("code") == 200

    @staticmethod
    def desc(resp):
        if not isinstance(resp, dict):
            return "无响应"
        return resp.get("chnDesc") or resp.get("engDesc") or ("code=%s" % resp.get("code"))

    # ---------------- 基础数据 ----------------
    def check_token(self):
        if not self.token:
            self.log("❌ 未配置 Token，跳过")
            return False
        if self.exp and self.exp < int(time.time()):
            self.log("❌ Token 已过期 (%s)，请重新抓包" % ts_str(self.exp * 1000))
            return False
        left = 0
        if self.exp:
            left = int((self.exp - time.time()) / 86400)
            self.log("🔑 Token 有效，剩余 %d 天 (到期 %s)" % (left, ts_str(self.exp * 1000)))
        if self.exp and left <= 5:
            self.log("⚠️ Token 即将过期，记得重新抓包续期")
        return True

    def get_member(self):
        resp = self.get("/member/info")
        if not self.ok(resp):
            self.log("❌ 会员信息获取失败: %s" % self.desc(resp))
            return False
        c = resp.get("content") or {}
        point = c.get("vipMemberPointDTO") or {}
        lv = c.get("vipMemberLevelDTO") or {}
        self.points = int(point.get("pointValue") or 0)
        self.mobile = self.mobile or str(c.get("mobile") or "")
        self.member_id = self.member_id or c.get("id")
        self.level_name = c.get("memberLevelName") or lv.get("vipLevelName") or "-"
        self.growth = int(lv.get("growthValue") or 0)
        end_val = lv.get("levelEndValue")
        self.result.update({
            "level": self.level_name, "growth": self.growth,
            "points_before": self.points, "next_need": "-",
        })
        try:
            need = int(end_val) - self.growth
            if need > 0:
                self.result["next_need"] = "%d 成长值" % need
        except Exception:
            pass
        self.log("👤 %s · 等级 %s · 积分 %d · 成长值 %d" % (
            mask_str(self.mobile), self.level_name, self.points, self.growth))
        self.valid = True
        return True

    def get_point_records(self, size=50):
        resp = self.post("/member/point_records:search", {"pageIndex": 1, "pageSize": size})
        if not self.ok(resp):
            self.log("⚠️ 积分流水获取失败: %s" % self.desc(resp))
            return []
        return resp.get("recordList") or []

    def today_records(self, records):
        today = datetime.now().strftime("%Y-%m-%d")
        return [r for r in (records or []) if day_of(r.get("createTime")) == today]

    def has_today(self, records, keyword):
        for r in self.today_records(records):
            text = "%s%s" % (r.get("ruleName") or "", r.get("description") or "")
            if keyword in text:
                return r
        return None

    def calc_streak(self, records):
        """从积分流水反推连续签到天数"""
        days = set()
        for r in records or []:
            text = "%s%s" % (r.get("ruleName") or "", r.get("description") or "")
            if "签到" in text:
                d = day_of(r.get("createTime"))
                if d:
                    days.add(d)
        if not days:
            return 0
        cur = datetime.now()
        if cur.strftime("%Y-%m-%d") not in days:
            cur = cur - timedelta(days=1)
            if cur.strftime("%Y-%m-%d") not in days:
                return 0
        streak = 0
        while cur.strftime("%Y-%m-%d") in days:
            streak += 1
            cur -= timedelta(days=1)
        return streak

    # ---------------- 任务 1: 每日签到 ----------------
    def sign_search(self):
        resp = self.post("/mkt/activities/sign:search", {"activityId": ACTIVITY_ID})
        if not self.ok(resp):
            self.log("❌ 签到状态查询失败: %s" % self.desc(resp))
            return None
        return resp.get("content") or {}

    # ---------------- 签到状态判定（关键，踩过坑） ----------------
    # 实测结论（10-27/10-28 两日流水对照）：
    #   signed     = 累计已签天数（第1天=1，第2天=2 …）  ← 不是「今日已签」！
    #   signStatus = 今日是否已签 (0/1)
    #   signRecordCalendars = 已签日期列表（最可靠）
    # 曾经用 signed=="1" 判断，第2天 signed 仍是 1，导致整天跳过签到。
    #
    # 判定策略「偏向尝试」：只有日历明确含今日才跳过。
    # 因为重复签到服务端只回 1160092（无害），而误判「已签」会白丢 10 分。
    @staticmethod
    def is_signed_today(info):
        info = info or {}
        today = datetime.now().strftime("%Y-%m-%d")
        cals = info.get("signRecordCalendars")
        if cals is not None:
            for x in cals:
                if day_of(x.get("signDate")) == today:
                    return True, "日历命中今日"
            return False, "日历无今日(已签 %s 天)" % info.get("signed")
        # 字段缺失才退化到 signStatus
        try:
            if int(info.get("signStatus") or 0) == 1:
                return True, "signStatus=1(无日历字段)"
        except Exception:
            pass
        return False, "signStatus=%s" % info.get("signStatus")

    def do_sign(self, records):
        self.log("🕹️ 开始每日签到 ...")
        info = self.sign_search()
        if info is None:
            self.result["sign"] = "状态查询失败"
            return False
        self.sign_info = info
        period = info.get("signPeriod") or 14
        signed, why = self.is_signed_today(info)
        self.log("🔍 签到判定: %s (累计已签 %s 天 / signStatus=%s)" % (
            why, info.get("signed"), info.get("signStatus")))
        if signed:
            self.log("✅ 今日已签到，无需重复 (周期 %s 天)" % period)
            self.result["sign"] = "今日已签到"
            self.result["streak"] = self.calc_streak(records)
            self.check_continuous_award(info, period)
            return True

        before = self.points
        resp = self.post("/mkt/activities/sign:join", {"activityId": ACTIVITY_ID})
        code = resp.get("code") if isinstance(resp, dict) else None
        if code == CODE_ALREADY_SIGNED:
            self.log("✅ 服务端判定今日已签到 (%s)" % self.desc(resp))
            self.result["sign"] = "今日已签到"
        elif self.ok(resp):
            c = resp.get("content") or {}
            got = int(c.get("point") or 0)
            self.log("🎉 签到成功，获得 %d 积分 (记录号 %s)" % (got, c.get("signRecordId") or "-"))
            self.result["sign"] = "签到成功 +%d分" % got
        else:
            self.log("❌ 签到失败: %s" % self.desc(resp))
            self.result["sign"] = "签到失败 (%s)" % self.desc(resp)[:16]
            return False

        time.sleep(1.2)
        after_info = self.sign_search() or {}
        ok2, why2 = self.is_signed_today(after_info)
        self.log("🔎 复查签到状态: %s (%s)" % ("已签到 ✔" if ok2 else "仍未签到 ⚠", why2))
        if not ok2:
            self.result["sign"] = "签到后复查未通过"
        if self.points > before:
            self.result["gain"] += self.points - before
        records = self.get_point_records() or records
        self.result["streak"] = self.calc_streak(records)
        self.check_continuous_award(after_info, period)
        return True

    def check_continuous_award(self, info, period):
        """连续签到奖励进度提示 (7天+20 / 14天+50)"""
        awards = info.get("signAwards") or []
        streak = self.result.get("streak") or 0
        msgs = []
        for a in awards:
            need = int(a.get("signNum") or 0)
            if not need:
                continue
            left = need - streak
            name = a.get("awardName") or "奖励"
            if left > 0:
                msgs.append("%d天%s差%d天" % (need, name, left))
            else:
                msgs.append("%d天%s已达标" % (need, name))
        if msgs:
            self.log("📈 连续奖励: 已连签 %d 天 · %s" % (streak, " / ".join(msgs)))

    # ---------------- 任务 2: 案例分享 ----------------
    # 实测结论（10-27 vs 10-28 对照）：
    #   cms/case/share/{id} 的派分是「每个案例只给一次」，不是「每天一次」。
    #   复用同一个案例 → 返回 content:true 但积分不涨（10-28 早上就是这样静默失败的）。
    #   已分享过的案例 id 可从积分流水 serialNum = CMS_POST_{memberId}_{caseId} 反查。
    @staticmethod
    def shared_case_ids(records):
        out = set()
        for r in records or []:
            m = CASE_SHARED_RE.search(r.get("serialNum") or "")
            if m:
                out.add(int(m.group(1)))
        return out

    def list_cases(self, size=20):
        resp = self.post("/cms/case/decorate:search",
                         {"pageIndex": 1, "pageSize": size, "deleted": 0, "configs": [],
                          "status": 1, "showed": 1, "caseTitle": "",
                          "caseCategory": CASE_CATEGORY, "configList": []})
        if not self.ok(resp):
            return []
        return [(int(x["id"]), x.get("caseTitle") or "")
                for x in (resp.get("recordList") or []) if x.get("id")]

    def pick_unshared_case(self, records):
        shared = self.shared_case_ids(records)
        cases = self.list_cases()
        for cid, title in cases:
            if cid not in shared:
                return cid, title, shared
        if cases:
            return cases[0][0], cases[0][1], shared
        return FALLBACK_CASE_ID, "", shared

    def do_share(self, records):
        self.log("📤 开始案例分享任务 (+20 积分) ...")
        hit = self.has_today(records, "分享")
        if hit:
            self.log("✅ 今日案例分享已完成 (+%s 积分)" % hit.get("pointValue"))
            self.result["share"] = "今日已完成"
            return True

        before_ids = set()
        for r in records or []:
            if "分享" in "%s%s" % (r.get("ruleName") or "", r.get("description") or ""):
                before_ids.add(r.get("id"))

        case_id, title, shared = self.pick_unshared_case(records)
        self.log("🗂️ 已分享过 %d 个案例，本次选用未分享的 %s%s" % (
            len(shared), case_id, (" · " + title) if title else ""))
        if case_id in shared:
            self.log("⚠️ 所有候选案例都已分享过，今日可能无法再得分")

        before = self.points
        # 小程序真实流程：先建分享码，再上报分享
        args = self.post("/base_data/wxmacode/args/create",
                         {"scene": json.dumps({"id": case_id}, separators=(",", ":"))})
        if self.ok(args):
            self.log("🎫 分享码已生成 (argsId=%s)" % args.get("content"))
        else:
            self.log("⚠️ 分享码生成失败，继续尝试上报: %s" % self.desc(args))

        resp = self.get("/cms/case/share/%s?id=%s" % (case_id, case_id))
        if not self.ok(resp):
            self.log("❌ 分享接口返回异常: %s" % self.desc(resp))
            self.result["share"] = "接口异常"
            return False
        self.log("📨 分享上报完成 (服务端标记: %s)" % (resp.get("content"),))

        # 只认「新增了一条分享流水」，不拿 content:true 当到账
        for _ in range(4):
            time.sleep(1.5)
            recs = self.get_point_records() or []
            news = [r for r in recs
                    if "分享" in "%s%s" % (r.get("ruleName") or "", r.get("description") or "")
                    and r.get("id") not in before_ids]
            if news:
                got = int(news[0].get("pointValue") or 0)
                self.log("🎉 分享积分到账 +%d 分 (案例 %s)" % (got, case_id))
                self.result["share"] = "分享成功 +%d分" % got
                self.result["gain"] += got
                return True
        if self.points > before:
            got = self.points - before
            self.log("🎉 积分已涨 %d 分，但未见新增分享流水" % got)
            self.result["share"] = "分享成功 +%d分" % got
            self.result["gain"] += got
            return True
        self.log("❌ 分享未入账：该案例可能已被分享过，或今日额度已用完")
        self.result["share"] = "未入账 (案例已用过?)"
        return False

    # ---------------- 任务 3: 任务清单 ----------------
    def get_tasks(self):
        resp = self.post("/vip/task/queryPage", {"pageIndex": 1, "pageSize": 20})
        if not self.ok(resp):
            self.log("⚠️ 任务清单获取失败: %s" % self.desc(resp))
            return []
        self.task_list = resp.get("recordList") or []
        return self.task_list

    def render_tasks(self):
        auto_map = {
            "签到有礼": "脚本自动",
            "案例分享": "脚本自动" if globalConfig["enable_share"] else "已关闭",
            "完善个人资料": "需手动",
            "参与欧粉创作": "需手动",
            "产品鉴真绑定": "需手动",
        }
        lines = []
        for t in self.task_list:
            name = t.get("taskName") or "-"
            how = auto_map.get(name, "需手动")
            lines.append("• %s: %s (%s)" % (name, t.get("taskDesc") or "-", how))
        return lines

    # ---------------- 任务 4: 积分商城 ----------------
    def get_mall(self):
        cat = GoodsCatalog(self.points, globalConfig["daily_points"])
        ok_any = False
        resp = self.post("/product/awards/deploy_up:search", {"pageIndex": 1, "pageSize": 100})
        if self.ok(resp):
            recs = resp.get("recordList") or []
            cat.add_deploy_up(recs)
            self.log("🛒 上架商品 %d 件" % len(recs))
            ok_any = True
        else:
            self.log("⚠️ 上架商品列表失败: %s" % self.desc(resp))

        resp = self.post("/home/decorate:search", {"id": MALL_PAGE_ID})
        if self.ok(resp):
            info = (resp.get("content") or {}).get("decorateInfo")
            if info:
                try:
                    blocks = json.loads(info)
                    cat.add_decorate(blocks)
                    ok_any = True
                except Exception as e:
                    self.log("⚠️ 商城首页装修解析失败: %s" % e)
        else:
            self.log("⚠️ 商城首页装修获取失败: %s" % self.desc(resp))

        if not ok_any:
            return None
        self.mall = cat
        cards, jd_total = cat.jd_cards(globalConfig["jd_limit"])
        self.log("🛍️ 商城目录共 %d 件，当前积分可兑 %d 件；京东E卡 %d 个面额" % (
            cat.count(), cat.affordable(), jd_total))
        if cat.count():
            print("")
            print(cat.render_console(globalConfig["mall_limit"]))
            print("")
            for msg in cat.render_jd_push(globalConfig["jd_limit"]):
                self.log("   %s" % msg)
        return cat

    # ---------------- 主流程 ----------------
    def run(self):
        print("")
        print("─" * 60)
        print("  账号[%d] %s" % (self.index, self.tag()))
        print("─" * 60)
        if not self.check_token():
            self.result["sign"] = "凭证不可用"
            self.result["share"] = "凭证不可用"
            return False
        if not self.get_member():
            self.result["sign"] = "会员信息失败"
            self.result["share"] = "会员信息失败"
            return False

        records = self.get_point_records()
        self.result["points_before"] = self.points
        self.result["streak"] = self.calc_streak(records)

        self.get_tasks()
        for line in self.render_tasks():
            self.log("📋 %s" % line)

        if globalConfig["query_only"]:
            self.log("🧪 仅查询模式，跳过签到与分享")
            self.result["sign"] = "仅查询"
            self.result["share"] = "仅查询"
        else:
            self.do_sign(records)
            time.sleep(random.uniform(1.0, 2.0))
            if globalConfig["enable_share"]:
                self.do_share(records)
            else:
                self.log("案例分享已关闭 (OPPLE_SHARE=off)")
                self.result["share"] = "已关闭"

        # 结算后刷新资产
        time.sleep(0.8)
        if self.get_member():
            self.result["points_after"] = self.points
            self.result["gain"] = max(self.result["gain"], self.points - self.result["points_before"])
            if self.result["points_after"] != self.result["points_before"]:
                self.log("💰 积分变化: %d → %d" % (self.result["points_before"], self.result["points_after"]))
            else:
                self.log("💰 当前积分: %d" % self.points)

        if globalConfig["enable_mall"]:
            self.get_mall()
        else:
            self.log("商城目录已关闭 (OPPLE_MALL=off)")
        return True


# ========================================
# 通知推送
# ========================================
def format_summary(users):
    blocks = []
    ok_users = [u for u in users if u.valid]
    subtitle = "成功 %d / 共 %d 个账号" % (len(ok_users), len(users))

    for u in users:
        r = u.result
        head = "📱 %s | %s | 积分 %s" % (
            mask_str(u.mobile) if u.mobile else u.tag(),
            r.get("level") or "-",
            r.get("points_after") or r.get("points_before") or 0)
        lines = [head]

        if not u.valid:
            lines.append("• 状态: 凭证失效或接口异常，本次未执行")
            blocks.append("\n".join(lines))
            continue

        # 签到
        streak = r.get("streak") or 0
        sign_txt = r.get("sign") or "-"
        if streak:
            sign_txt += " · 连签 %d 天" % streak
        lines.append("• 每日签到: %s" % sign_txt)
        # 分享
        lines.append("• 案例分享: %s" % (r.get("share") or "-"))
        # 资产
        gain = r.get("gain") or 0
        asset = "余额 %d 分" % (r.get("points_after") or 0)
        if gain:
            asset += " · 本次 +%d" % gain
        asset += " · 成长值 %d" % (r.get("growth") or 0)
        if r.get("next_need") and r.get("next_need") != "-":
            asset += " · 升级还需 %s" % r["next_need"]
        lines.append("• 积分账户: %s" % asset)
        if u.exp:
            left = int((u.exp - time.time()) / 86400)
            lines.append("• 凭证有效期: 剩余 %d 天%s" % (left, " ⚠️请尽快换 Token" if left <= 5 else ""))

        # 商城 (只推京东 E 卡 + 兑换预计天数)
        if u.mall and u.mall.count():
            cat = u.mall
            cards, jd_total = cat.jd_cards(globalConfig["jd_limit"])
            head = "🎁 京东E卡 · 积分 %d" % cat.my_points
            if cards:
                if cat.my_points >= cards[0]["points"]:
                    head += " · 门槛已达标"
                else:
                    head += " · 门槛 %d 分" % cards[0]["points"]
            lines.append("")
            lines.append(head)
            lines.extend(cat.render_jd_push(globalConfig["jd_limit"]))
        blocks.append("\n".join(lines))

    return subtitle, "\n\n".join(blocks)


def load_notify():
    """加载青龙通知模块，并关掉「一言/随机句子」尾巴

    青龙自带的 notify.py 里 push_config['HITOKOTO'] 默认是 True（JS 版 sendNotify.js 默认 false），
    每条 python 推送末尾会被追加一句 hitokoto（形如「虚空，孤寂。    ----原创」）。
    这里在调用前把它改成 False —— 只影响本脚本，不动系统文件、不影响其它任务。
    """
    import importlib
    for path in (None, "/ql/data/scripts", "/ql/scripts",
                 os.path.dirname(os.path.abspath(__file__))):
        try:
            if path:
                sys.path.insert(0, path)
            mod = importlib.import_module("notify")
        except Exception:
            continue
        cfg = getattr(mod, "push_config", None)
        if isinstance(cfg, dict):
            cfg["HITOKOTO"] = False
            off = cfg.get("HITOKOTO") in (False, "false")
            print("🔕 已关闭推送末尾随机句子 (HITOKOTO=%s)" % ("关" if off else "开"))
        return mod
    return None


def do_notify(users):
    if not globalConfig.get("enable_notify", True):
        print("推送通知已关闭")
        return
    if not users:
        print("无账号运行结果")
        return

    subtitle, body = format_summary(users)
    print("")
    print("=" * 66)
    print("                       📊 任务执行结果总报                       ")
    print("=" * 66)
    print("📣 [%s]【欧普照明】%s" % (SCRIPT_VERSION, subtitle))
    print("")
    print(body)
    print("=" * 66)
    print("")

    # 推送渠道普遍有 2KB 上限(企业微信 2048 字节)，万一超了按条数回退京东E卡
    title = "[%s] 欧普照明" % SCRIPT_VERSION
    budget = globalConfig["push_bytes"]
    content = "%s\n\n%s" % (subtitle, body)
    if len(content.encode("utf-8")) > budget:
        kept = globalConfig["jd_limit"]
        while kept > 0:
            kept -= 1
            globalConfig["jd_limit"] = kept
            sub, bod = format_summary(users)
            content = "%s\n\n%s" % (sub, bod)
            if len(content.encode("utf-8")) <= budget:
                break
        if len(content.encode("utf-8")) > budget:
            content = content.encode("utf-8")[:budget - 10].decode("utf-8", "ignore") + "\n…(已截断)"
        print("ℹ️ 推送体积超限，京东E卡回退到 %d 条" % globalConfig["jd_limit"])

    notify_mod = load_notify()
    if notify_mod is None:
        print("⚠️ 推送未发送 (缺少青龙 notify 模块)")
        return
    try:
        notify_mod.send(title, content)
        print("🔔 青龙通知推送成功！")
    except Exception as e:
        print("⚠️ 推送失败: %s" % e)


# ========================================
# 入口
# ========================================
def parse_delay():
    raw = env("OPPLE_DELAY", "3-8")
    try:
        if "-" in raw:
            a, b = raw.split("-", 1)
            return float(a), float(b)
        return float(raw), float(raw)
    except Exception:
        return 3.0, 8.0


def main():
    print("[%s] [Script Start] opple_light Python %s" % (
        datetime.now().strftime('%H:%M:%S'), SCRIPT_VERSION))
    raw = env("OPPLE_TOKEN") or env("opple_ck") or env("OPPLE_CK")
    if not raw:
        print("[-] 未在环境变量 OPPLE_TOKEN 中找到配置")
        print("    请在小程序「欧普照明」抓包，复制请求头 Access-Token 填入")
        return 1
    accounts = [c.strip() for c in re.split(r"[&\n]", raw) if c.strip()]
    print("[%s] 发现 %d 个账号" % (datetime.now().strftime('%H:%M:%S'), len(accounts)))
    if globalConfig["query_only"]:
        print("[Test Mode] 仅查询模式，跳过签到与分享")

    users = [UserService(i + 1, cfg) for i, cfg in enumerate(accounts)]
    dmin, dmax = parse_delay()
    for i, u in enumerate(users):
        try:
            u.run()
        except Exception as e:
            u.log("💥 执行异常: %s" % e)
        if i < len(users) - 1:
            wait = random.uniform(dmin, dmax)
            print("⏳ 账号处理完毕，等待 %.1f 秒 ..." % wait)
            time.sleep(wait)

    do_notify(users)
    return 0


if __name__ == "__main__":
    sys.exit(main())
