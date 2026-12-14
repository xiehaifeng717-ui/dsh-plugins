# 日历数据来源与校验 / Calendar sources and validation

本插件只显示**公历**，不包含农历、节气、节假日或调休数据。

## 权威来源

- **香港天文台（HKO）· 公历与农历日期对照表**
  https://www.hko.gov.hk/tc/gts/time/conversion.htm
  用于核对 2025–2050 的公历日期与星期对应关系；香港天文台是官方授时/历法机构。
- **中国科学院紫金山天文台《中国天文年历》**
  中国天文年历与农历的权威编算机构；后续如需农历/节气，以此为准。
- **中国政府网 · 国务院办公厅节假日安排**
  https://www.gov.cn/
  每年发布的法定节假日与调休安排；本版本尚未接入，后续做账单峰谷节假日表时使用。
- **timeanddate.com · Calendar**
  https://www.timeanddate.com/calendar/
  用于交叉核对月份起始星期、闰年和月末日期。

## 实现

- 公历是确定性的：月末天数按 `Date.UTC(year, month + 1, 0)` 计算，月份起始星期按 `Date.UTC(year, month, 1)` 的 UTC 星期计算，再转成周一起始。
- 2025–2050 的闰年：2028、2032、2036、2040、2044、2048。
- 范围边界：2025-01 至 2050-12，翻页越界时按钮禁用。
- “今天”按 **Asia/Shanghai** 取日期，不依赖宿主时区。
- 校验：用 Python `calendar` 模块生成 2025–2050 每个月的首日星期与天数，与本插件同一算法逐月比对；同时抽查 HKO 对照表的月份起始日期。

## 未包含

- 农历、二十四节气。
- 中国法定节假日与调休（后续版本）。
- 日程、提醒、数据存储；点选日期只计算相对今天的天数，不落盘。

## Token 活动

### 账户全量

- 首选数据来自 DeepSeek Platform 的私有用量接口：`GET https://platform.deepseek.com/api/v0/usage/by_api_key/amount?start=<unix>&end=<unix>&tz=28800`，使用当前 DSH 账户授权的 `x-dsh-auth-token` 头，并按账户服务的客户端身份头（`x-client-platform`、`x-client-version`、`x-client-locale`、`x-client-timezone-offset`、`x-client-bundle-id`）标注来源。该接口与 Platform 用量页的日桶同源，覆盖账号在其他设备、其他 API Key 上的消耗；它不是公开文档 API，可能被平台调整。
- 响应为 `data.biz_data.series[].buckets[]`，每个 bucket 有 `time`（Unix 秒）与 `usage` 映射（`PROMPT_TOKEN`、`PROMPT_CACHE_HIT_TOKEN`、`PROMPT_CACHE_MISS_TOKEN`、`RESPONSE_TOKEN`、`REQUEST` 等）。Token 统计只累加四类 Token，`REQUEST` 是请求次数不计入。`tz=28800` 固定北京时间，bucket 的 `time` 通过 Asia/Shanghai 日期归入当天。
- 最近 365 天按 13 个 30 天区间并行读取，日期键 `YYYY-MM-DD` 为北京时间日期；Host 完整结果缓存 10 分钟。
- 令牌只留在 Host 的 `/dsh-calendar/account-usage` 路由内部，不进入页面、不写日志；路由只返回每日 Token 合计。请求使用 `redirect: 'error'`，只对网络错误与 429/5xx 重试一次；401/403/40002/40003 会调用账户服务清除失效 grant。
- 单个区间失败会重试一次；仍失败时响应带 `partial: true` 与 `missingChunks`，页面提示统计可能偏低，且该结果只缓存 1 分钟（完整结果缓存 10 分钟）。`PROMPT_TOKEN` 目前恒为 0，因此四类相加不会重复计数；如果平台改为把它填成输入总量，需要重新核对去重规则。
- 端点与响应形态的公开旁证：[CodexBar DeepSeek 数据源](https://github.com/steipete/CodexBar/blob/main/docs/deepseek.md)（首选 `usage/by_api_key/amount` 的 `start/end/tz` 日桶）。

### 本机回退

- 账户未登录、接口不可用或离线时，读取本机已持久化的会话日志：逐条读取 `assistant/message` / `assistant/attempt` 的 provider usage，按请求完成时间（Asia/Shanghai）归入当天。
- Fork/种子继承的事件通过 `init` 的 `inheritedEventCount` 跳过，避免父子会话重复计数。
- 账户读取完整时，仅今日取「账户日桶」与「本机会话」的较大值，避免平台当天尚未汇总时偏低；历史日以账户为准，部分失败或 stale 结果不混入本机值。
- 不读取远端账号数据以外的任何内容；账户路由是唯一的联网读取。
