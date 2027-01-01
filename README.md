# 明日方舟 · 国服活动日历

独立的玩家日历，目标域名：`arknights.jackdeng500.top`。现收录 2026 全年官方活动档案、常驻标准及中坚寻访轮换，以及 2027 年已公布的日程。日期网格延伸到已公布的长期期限（2027-05-01），**不是活动版本的实际持续范围，也不是完整开服档案**。

本仓库不包含 `CNAME`，也不改 DNS。Cloudflare Pages 自定义域名绑定另行处理。

## 内容文件

日程内容放在普通数据文件里，后续更新优先只改这些文件：

| 文件 | 内容 |
| --- | --- |
| `data.js` | 收录范围、封面、阶段标签、当前活动日期、说明、来源和配图字段 |
| `history-2026-q1.js` … `history-2026-q4.js` | 2026 各季度历史档案，含跨年实际起止 |
| `history-art-2026.js` + `art/archive-2026/` | 历史配图压缩图集与裁切映射，每张配图有独立来源 |
| `art/` | 页面使用的 WebP 配图 |

页面结构和交互在 `index.html`、`site.js`、`site.css`、`export-image.js`。日常改排期时通常不用动这些文件。`scripts/validate-data.cjs` 用来检查 `data.js`。

当前 `data.js` 中的日期来自官方公告或制作组通讯；历史档案使用官网公告及 PRTS 卡池/活动档案，来源在各条详情中区分，不是占位示例。只有上/中/下旬预告、尚未给出确切日期的项目使用 `window`，`start` 和 `end` 保持 `null`。

## 发布方式

默认分支是 `main`。Cloudflare Pages 连接到本仓库后，**向 `main` 推送就会发布更新**。

本助手和 Codex 都可以克隆仓库、修改内容文件，并推送到 `main`：

```bash
git clone https://github.com/hunterdeng500/arknights-calendar.git
cd arknights-calendar
# 编辑 data.js，必要时补充 art/ 配图
node scripts/validate-data.cjs
git add data.js art
git commit -m "Update Arknights calendar content"
git push origin main
```

内容更新以 `main` 为准，不要只留在功能分支或 Pull Request 上。

## 维护日历

**常规更新只编辑 `data.js`**，它是当前日程的唯一数据源；2026 档案单独按季度维护。前端不依赖任何后端或构建工具。所有日期都是国服北京时间 UTC+8。

- `rangeStart` / `rangeEnd`：页面收录范围（含首尾两天）；可随新增历史、已公布的未来活动扩展。
- `hero`：最新公告封面、标题、开启时间及来源。 `versions`：时间轴顶部活动阶段边界，不能把阶段标签当作真实活动期限。
- `events` 每项为一个独立日程，`id` 必须唯一且稳定，修改标题不应修改已有 id（浏览器勾选进度以它保存）。
- `category`：1 寻访、2 兑换、3 福利、4 玩法、5 时装/其他。
- `start` / `end`：`YYYY-MM-DDTHH:mm`，结束为公告最后有效分钟。仅记录开启节点时 `end:null`；仅有上/中/下旬等预告时两者均 `null`，并填 `window`，不会虚构日期。
- `summary` / `note`：用自己的话说明内容、领取期限及推算或不确定性，明确区分免费福利和付费商品。
- `source`：原始官方公告 URL。可选 `link` 是直接活动入口。
- `checklist`：仅为应领取或需核对事项设 true，过期项自动变历史档案；非领取项目不打扰用户。
- `art`：本地 `art/<art>.webp`（无需后缀），同时填写 `artSource` 和 `artLabel`。优先对应官方公告图，关联图需标注，勿冒充原活动图。玩家整理，图片版权归鹰角网络等权利人。

## 本地验证 / 发布

```sh
node --check data.js
node --check site.js
node --check export-image.js
node scripts/validate-data.cjs
python -m http.server 8000
```

打开 http://localhost:8000 。检查电脑和手机、时间轴拖动和日期跳转、活动筛选与搜索、勾选本地保存、下载月图（从当天起最多30天，含 @hunter 水印）。

Cloudflare Pages：连接本仓库 `main`，框架预设 None，无构建命令，输出目录 `/`（仓库根目录），部署后绑定自定义域名。推送 main 即触发自动部署。上线前应确认实际自定义域名及最新资源响应；不要修改已有终末地项目。

更新日程后同步调整 index.html 的 data.js 缓存版本号（CSS/JS 改动也更新对应版本），并检查来源。站点不要求账号登录、不采集个人信息；核对进度仅存在当前浏览器。

2026 档案收录官方有明确时间的主要活动、阶段、兑换、福利、时装和常驻寻访轮换；仅开启节点不推断结束，未能核实的单独场外活动与零散邮件不宣称穷尽。历史图库为本地 WebP 图集，按需裁切；原图版权归原权利人。跨年前已开始的活动保留原始起止时间，在 1 月 1 日处视觉裁切。

### 性能与配图

时间轴保留完整日期及活动数据，但仅挂载屏幕附近的日期、网格与活动条；搜索仍覆盖全部记录，结果分批显示，月份/阶段跳转和 PNG 导出直接使用全量数据。横向滚动按动画帧合并更新，离开窗口的图片停止观察。历史活动的时间轴配图使用 SVG viewBox 裁切图集，详情保留原图。手机优先使用已生成的缩略图（`art/thumbs/`、`art/archive-2026/thumbs/`），新活动没有缩略图时自动回退原图；无需修改数据结构。
