# 个人日程（dsh-schedule-assistant）

一个自包含的 DeepSeek Harness 个人日程插件：在 DSH 侧栏中用小时级周 / 日视图安排日程，手动新增、修改、删除，或者让 AI 把一段自然语言拆成可逐项确认的日程建议。插件不依赖任何其他已安装插件，只使用 DSH 的公开运行时服务（`webServer`、`tools`、`locale`、`slots`、模型服务）与浏览器自带的 `fetch`。

当前版本：**1.0.0**。本仓库仅通过 GitHub 以源码形式发布，暂不提交到插件市场。

## 功能

- **小时级日历**：周一至周日的周视图与单日视图，24 小时时间轴，支持 15 分钟粒度的起止时间；事件按真实时间定位，重叠日程自动并排显示。可切换今天、前后翻页，点击「日 / 周」切换视图；点击空白时段会以该日期和整点为默认值打开新建表单。
- **手动管理**：新建、编辑、删除日程（删除有二次确认）。字段包括标题、日期、开始 / 结束时间、分类（工作、学习、生活、健康、其他）与备注；新建与编辑弹窗内提供「全天 00:00–24:00」和「工作时间 09:00–17:00」两个快速时间选择按钮，点选后直接同时设定开始和结束时间；右侧「当日日程」按时间列出所选日期的全部安排。
- **AI 智能排程**：
  - 页面右侧输入自然语言（如“明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身”），点击「AI 解析日程」；
  - 服务端把日期对照表、当前时间、用户所选参考日与已有日程一起交给当前默认对话模型，要求返回结构化 JSON；
  - 返回的建议先显示在面板中，可勾选、移除或点铅笔按钮进入「调整并添加日程」表单；在该表单点「保存并添加」会直接写入这条日程并从建议中移除，未调整的建议只有点击「添加所选」后才会写入。部分添加后，未勾选的建议会保留，并按最新日历重新检查冲突/重复；
  - 与已有日程或建议项之间的时间重叠会被单独标出并写入提示（卡片上直接显示冲突的日程名称与时段），不会悄悄改掉用户说的时间；与已有日程完全相同的建议默认不勾选，并标明添加时会自动跳过；
  - AI 生成失败（未配置模型、网络错误、返回格式无效等）会在面板中显示原因，不会写入任何内容。
  - 生成期间输入框会锁定并显示「取消」按钮；取消或失败不会丢失上一轮尚未处理的建议。单次生成超过 65 秒会超时并给出提示。
- **对话式管理**：注册 `calendar_list`、`calendar_create`、`calendar_update`、`calendar_delete`、`calendar_ai_plan`、`calendar_apply_plan` 六个工具。对话里可以直接说“看看我下周三有什么安排”“把明天 9 点的评审改到 10 点”，或让助手先出 AI 建议、确认后再保存。

  如果当前 profile 启用了按需启用的工具目录，新注册的 `calendar_*` 工具可能需要先在工具搜索中激活一次，才会出现在某个会话的可调用工具里；这是宿主的工具启用策略，不是本插件的工作条件。未启用这些工具时，插件页面里的手动管理与 AI 排程仍然完整可用。

## 安装与启用

1. 克隆本仓库（或下载 ZIP 并解压）到本机任意目录，例如：

   ```powershell
   git clone https://github.com/snowy-nightlegend/dsh-schedule-assistant.git
   ```

2. 在 DSH 中打开 **插件 → 添加插件 / Add plugin**，选择刚才的本地目录（目录内应包含 `package.json` 与 `cordis.patch.yml`）。
3. 安装完成后，在侧栏面板列表中启用或固定「个人日程」入口。

本插件为本地目录安装，不需要发布到 npm，也不需要进入插件市场。

插件的包名与仓库名为 `dsh-schedule-assistant`；界面入口标题仍为「个人日程」。本地接口路径与数据目录继续沿用 `personal-calendar` 标识，以保持已有日程数据兼容。

## 数据与隐私

- 日程保存在本机 JSON 文件：`$DSH_HOME/personal-calendar/events.json`；如果未设置 `DSH_HOME`，使用 `~/.dsh/personal-calendar/events.json`。可用环境变量 `DSH_PERSONAL_CALENDAR_FILE` 覆盖为完整文件路径。
- 写入采用“临时文件 + 原子重命名”；同一 Host 进程内的并发写入会排队执行。若数据文件损坏，插件会报错并保持原文件不变，不会静默清空。
- 删除插件不会自动删除这个数据文件；重新安装后可继续使用。需要清空日历时，手动删除该文件即可（请先停用插件或确认没有并发写入）。
- AI 排程只会在用户点击「AI 解析日程」或调用 `calendar_ai_plan` 时，把当前请求文本、相关日期范围、当前时间与你已有的相关日程发送给**当前配置的默认模型提供方**；不会访问其他插件的数据，也不会自动保存生成结果。没有可用模型时，手动日程功能完全不受影响。

## 行为约定与限制

- 一条日程属于同一天，不支持跨日事件；需要通宵时请拆成两条（例如前一天到 `24:00`，后一天从 `00:00` 开始）。`24:00` 仅可作为结束时间。
- 日期使用本地日历日期 `YYYY-MM-DD`，时间使用本地墙钟时间 `HH:MM`，不做时区换算；AI 解析以用户浏览器的本地日期与时区为准。
- 事件不重复占位（结束时间等于另一条的开始时间不算冲突）。分类只影响颜色与文字标签，不对可用时段做硬限制。
- AI 解析最多返回 40 条建议，单次输入最多 4000 字符；批量添加一次最多 60 条，完全相同的（同日期、同起止时间、同标题）日程会自动跳过并在页面上提示。AI 请求超时 65 秒。
- 页面每 25 秒以及在窗口重新获得焦点时静默刷新一次，以便看到通过对话工具写入的改动；没有 WebSocket 或推送通道。
- 插件不参与系统通知或提醒；它负责展示与编辑日程本身。

## 界面入口

- 侧栏面板列表中的「个人日程」（Personal calendar）图标：打开中央的日程页面。
- 页面上方：标题、日期范围与数量、今天 / 上一页 / 下一页、周 / 日切换、新建日程。
- 页面左侧：小时时间轴；右侧：AI 智能排程与当日日程。
- 界面文案通过 Client 的 `locale` 服务提供中文与英文两套字典，跟随 DSH 当前语言；日期和时间格式使用浏览器 `Intl`。

## 开发与测试

```powershell
node --test test/core.test.mjs
node --check index.js
node --check client.js
node --check src/core.js
```

目录结构：

- `index.js`：Host 插件入口，注册页面调用的 HTTP 路由与 6 个 Agent 工具；`CalendarService` 为页面与工具共享的业务入口。
- `src/core.js`：日期 / 时间规范化、校验、冲突检测、文件存储、AI 提示词构造与回复解析。
- `client.js`：通过 `window.__ModuleLoader__` 注册的 Client 模块，提供侧栏入口图标与 `main` 面板页面；不导入任何 Harness Client 包，仅通过 `require('react')` 取 React。
- `test/core.test.mjs`：核心逻辑、模型调用（假 LLM）、HTTP 路由与工具接口测试。
- `locale/`、`icon.svg`：插件管理器的显示元数据与原创图标。

## 接口速查（供维护者）

- `GET /api/personal-calendar/state?from=YYYY-MM-DD&to=YYYY-MM-DD`：返回全部或范围内日程。
- `POST /api/personal-calendar/action`：JSON 请求体，`action` 为 `list | create | update | delete | createMany | aiPlan`。
  - `create`：`{ "action": "create", "event": { title, date, start, end, category?, notes? } }`
  - `update`：`{ "action": "update", "id": "...", "patch": { ...任意需修改字段 } }`
  - `delete`：`{ "action": "delete", "id": "..." }`
  - `createMany`：`{ "action": "createMany", "events": [ ... ] }`
  - `aiPlan`：`{ "action": "aiPlan", "text": "...", "referenceDate": "YYYY-MM-DD", "today": "YYYY-MM-DD", "nowText": "...", "timezone": "Asia/Shanghai", "offsetMinutes": -480 }`
- 两个路由都通过 `ctx.webServer.register` 注册，沿用 WebServer 的默认鉴权（仅已认证的同源页面可访问）。

## 许可

本项目采用 [MIT License](LICENSE)。代码与图标为本项目原创。
