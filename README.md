# 个人日程（dsh-schedule-assistant）

一个自包含的 DeepSeek Harness 个人日程插件：在 DSH 侧栏中用月 / 周 / 日视图安排日程，手动新增、修改、删除，或者让 AI 把一段自然语言拆成可逐项确认的日程建议。插件不依赖任何其他已安装插件，只使用 DSH 的公开运行时服务（`webServer`、`tools`、`locale`、`slots`、模型服务与模型目录）与浏览器自带的 `fetch`。

当前版本：**1.2.2**。本版让 AI 智能排程可以选择模型列表中的任意模型，并选择思考强度（默认 Low；模型不支持 Low 时回退到该模型可用的默认强度），默认模型优先为 DeepSeek-V4.1-Flash。`engines.dsh` 保持 `>=0.2.0-rc.1 <0.5.0-0` 不变，兼容 DSH 0.2.x、0.3.x 与 0.4.x；日程数据格式不变。

## 功能

- **小时级日历**：周一至周日的周视图与单日视图，24 小时时间轴，支持 15 分钟粒度的起止时间；事件按真实时间定位，重叠日程自动并排显示。可切换今天、前后翻页，点击「月 / 周 / 日」切换视图（默认仍是周视图）；点击空白时段会以该日期和整点为默认值打开新建表单。
- **月视图**：以周一为一周起点显示月度网格，包含补齐月初月末的相邻日期；每个日期格最多列出 3 项日程（时间与标题），更多时显示「还有 N 项」。点击日期可选中日期，点击事件可编辑日程，右侧「当日日程」显示所选日的完整安排。支持上一月 / 下一月翻页，无事件的日期也可直接点击选中。
- **备注速览**：周视图与单日时间轴的事件卡片直接显示备注，按卡片高度自适应显示 1–2 行并自动截断；30 分钟日程也会显示简短备注，空间极小的日程只显示标题。月视图的日期格**不显示备注**，只在周视图和日视图的卡片中直接展示；右侧「当日日程」仍按原有方式显示完整备注。
- **日期跳转**：顶部工具栏可直接输入年、月、日并点击「跳转」，立即切换到对应日期。周视图会定位到该日期所在的周并高亮选中日，月视图切换到该日期所在月份并选中日期，日视图显示当天，右侧「当日日程」同步更新；无效日期会在输入区提示，不改变当前视图。
- **手动管理**：新建、编辑、删除日程（删除有二次确认）。字段包括标题、日期、开始 / 结束时间、分类（工作、学习、生活、健康，以及自定义分类；旧的「其他」仅在编辑旧日程时保留）与备注；新建与编辑弹窗内提供「全天 00:00–24:00」和「工作时间 09:00–17:00」两个快速时间选择按钮，点选后直接同时设定开始和结束时间；右侧「当日日程」按时间列出所选日期的全部安排。
- **自定义分类**：新建 / 编辑日程时，「工作 / 学习 / 生活 / 健康」之后是用户自定义的分类，原来的「其他」位置改为「添加分类」按钮。点击后可填分类名称（1–20 字符）并挑选标志色（12 个预设色板或系统取色器，`#RRGGBB`）；保存即持久化并自动选中，新分类同时出现在分类选择器、顶部图例、周 / 日事件卡片、月视图事件条、当日日程与 AI 建议中。方向键可在分类间循环切换，Esc 只关闭分类创建区、不丢失正在填写的日程。旧日程若仍是「其他」分类，只在编辑该日程时继续显示「其他」；1.0.3 仍不支持重命名或删除自定义分类（最多 50 个，名称不可与已有分类或内置分类重复）。
- **时间冲突提醒**：新建或修改日程并保存前，如果所选时间与已有日程重叠（同一天且时段相交，首尾相接不算），会弹出「时间冲突确认」窗口，列出冲突日程的时段与标题；点「返回修改」可继续调整，点「仍然保存」才会写入。每条日程新增「允许时间冲突」复选框（默认不勾选）：开启后，与该日程时间重叠的新日程不再弹出提醒；新建日程时勾选它也会直接保存。若重叠的已有日程已开启「允许时间冲突」，同样不提醒；若冲突日程里既有开启也有未开启的，只会列出未开启的日程。修改日程时，只有日期或起止时间改变才重新检查冲突，仅改标题 / 备注 / 分类不会重复提醒。AI 建议的冲突标记与保存前确认也遵守同一规则。
- **一键清理旧日程**：顶部「清理旧日程」会按本地今天往前推一个公历月得到截止日，先显示待清理数量与明确的日期范围，再一次性删除严格早于截止日的全部日程。截止日当天及之后的日程保留。例如今天是 2026-12-20，则清理 2026-11-20 之前的日程；月末会自动按目标月份的天数处理（如 3 月 31 日对应 2 月最后一天）。清理不可撤销，因此仍需在确认框中点「清理」；旧日程为 0 时不会删除任何日程。
- **AI 智能排程**：
  - 页面右侧输入自然语言（如“明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身”），点击「AI 解析日程」；
  - 面板提供「模型」与「思考强度」选择器：模型列表来自 DSH 当前配置的模型目录（按提供方分组，不包含提供方报错的条目），默认优先选择 DeepSeek-V4.1-Flash，也可以改选列表中的任意模型；思考强度列出所选模型支持的档位（如 Off / Low / High / Max），默认选择 Low。若所选模型不支持 Low，会回退到该模型的默认强度或第一个可用档位；模型没有声明可调强度时不显示该选择器，也不发送强度参数。选择会记在浏览器 localStorage，目录变化导致已选模型失效时，界面回到默认选择并在下次生成时重新校验；
  - 服务端把日期对照表、当前时间、用户所选参考日、已有日程与自定义分类（id / 名称）一起交给当前默认对话模型，要求返回结构化 JSON；自定义分类与用户描述语义相符时，AI 建议会直接使用该分类；
  - 返回的建议先显示在面板中，可勾选、移除或点铅笔按钮进入「调整并添加日程」表单；在该表单点「保存并添加」会直接写入这条日程并从建议中移除，未调整的建议只有点击「添加所选」后才会写入。部分添加后，未勾选的建议会保留，并按最新日历重新检查冲突/重复；
  - 与已有日程或建议项之间的时间重叠会被单独标出并写入提示（卡片上直接显示冲突的日程名称与时段），不会悄悄改掉用户说的时间；与已有日程完全相同的建议默认不勾选，并标明添加时会自动跳过；
  - AI 生成失败（未配置模型、网络错误、返回格式无效等）会在面板中显示原因，不会写入任何内容。
  - 生成期间输入框会锁定并显示「取消」按钮；取消或失败不会丢失上一轮尚未处理的建议。单次生成超过 65 秒会超时并给出提示。
- **对话式管理**：注册 `calendar_list`、`calendar_create`、`calendar_update`、`calendar_delete`、`calendar_ai_plan`、`calendar_apply_plan`、`calendar_create_category` 七个工具。对话里可以直接说“看看我下周三有什么安排”“把明天 9 点的评审改到 10 点”，或让助手先出 AI 建议、确认后再保存。`calendar_list` 的返回包含 `categories`（自定义分类的 id、名称、标志色）；`calendar_create` / `calendar_update` 的 `category` 可传内置分类 id 或自定义分类 id；`calendar_create_category` 可在你明确要求时创建分类。

  日程相关工具（`calendar_create`、`calendar_update`、`calendar_apply_plan`）支持 `allowConflict` 标记，并会在与不允许冲突的已有日程重叠时返回 `TIME_CONFLICT` 与 `conflicts` 列表；只有在你明确同意「仍然保存」后，助手才应带 `confirmConflict: true` 重试。`calendar_ai_plan` 的冲突标记同样跳过已开启「允许时间冲突」的日程。

  如果当前 profile 启用了按需启用的工具目录，新注册的 `calendar_*` 工具可能需要先在工具搜索中激活一次，才会出现在某个会话的可调用工具里；这是宿主的工具启用策略，不是本插件的工作条件。未启用这些工具时，插件页面里的手动管理与 AI 排程仍然完整可用。

## 截图

| 周视图 | 月视图 |
| --- | --- |
| ![周视图](assets/screenshots/week-view.png) | ![月视图](assets/screenshots/month-view.png) |

| 新建日程 | 时间冲突确认 |
| --- | --- |
| ![新建日程](assets/screenshots/new-event.png) | ![时间冲突确认](assets/screenshots/conflict-confirm.png) |

![深色主题的周视图](assets/screenshots/week-view-dark.png)

## 安装与启用

### 从 DSH 插件市场（dsh-market）安装

插件被 awesome-dsh-plugin 收录后，可以在 DSH 里直接安装：

1. 安装 [dsh-market](https://github.com/dsh-market/dsh-market)（npm 包名 `dshmarket`）：在 **插件 → 添加插件** 中输入 `dshmarket` 并安装。
2. 打开 **插件 → 插件市场**，搜索 `个人日程` 或 `dsh-schedule-assistant`，点安装并启用。
3. 在侧栏面板列表中启用或固定「个人日程」入口。

### 从 GitHub 安装

```sh
dsh plugin --profile <profile> add github:snowy-nightlegend/dsh-schedule-assistant
```

把 `<profile>` 换成本机使用的 profile（DSH 桌面端为 `desktop`，`dsh web` 默认是 `web`），随后重启或重新打开 DSH。也可以在 **插件 → 添加插件** 中粘贴该 GitHub 地址。

### 从本地目录安装

1. 克隆本仓库（或下载 ZIP 并解压）到本机任意目录，例如：

   ```powershell
   git clone https://github.com/snowy-nightlegend/dsh-schedule-assistant.git
   ```

2. 在 DSH 中打开 **插件 → 添加插件 / Add plugin**，选择刚才的本地目录（目录内应包含 `package.json` 与 `cordis.patch.yml`）。
3. 安装完成后，在侧栏面板列表中启用或固定「个人日程」入口。

本插件没有构建步骤，也没有 npm 发布包：仓库里的 `index.js`、`client.js` 与 `src/core.js` 可以直接加载。插件的包名与仓库名为 `dsh-schedule-assistant`；界面入口标题仍为「个人日程」。本地接口路径与数据目录继续沿用 `personal-calendar` 标识，以保持已有日程数据兼容。

## 宿主版本要求

- `package.json` 的 `engines.dsh` 声明为 `>=0.2.0-rc.1 <0.5.0-0`（按 DSH 的 SemVer 匹配规则，预发布版本也参与匹配）。兼容 DSH **0.2.x、0.3.x 与 0.4.x**，不含 0.1.x 与 0.5.x。
- 已实测：DSH `0.2.0-rc.1`、`0.2.3-alpha.4`（Host 路由、数据存储、Client 侧栏入口与日历界面）、`0.3.0-rc.2` ~ `0.3.0-rc.4`，以及 `0.4.0-alpha.1`、`0.4.0-alpha.2`、`0.4.0-rc.1`（Host 路由、数据存储、Client 侧栏入口、日历界面、模型目录、模型与思考强度选择；1.2.2 另在 0.4.0-rc.1 验证了真实模型调用）。
- 安全边界：`0.2.2-rc.2` 之前的 DSH 没有 WebServer 路由级默认鉴权，插件的三个 `/api/personal-calendar/*` 接口会像当时的公开路由一样可被访问，请仅在只绑定本机回环地址的实例上使用；从 `0.2.2-rc.2` 起沿用默认的必需鉴权。

### 从 1.2.1 升级

直接用 1.2.2 替换或更新本地插件目录并在 DSH 中重新启用即可。1.2.2 为 AI 排程新增模型与思考强度选择（默认 Low），默认模型优先为 DeepSeek-V4.1-Flash；`engines.dsh` 与日程数据格式不变，已有日程与自定义分类无需迁移。

### 从 1.2.0 升级

直接用 1.2.2 替换或更新本地插件目录并在 DSH 中重新启用即可。1.2.1 把已实测的 DSH 宿主版本列表更新至 `0.4.0-rc.1`，1.2.2 新增 AI 模型与思考强度选择；`engines.dsh` 范围与日程数据格式不变，已有日程与自定义分类无需迁移。

### 从 1.1.2 升级

直接用 1.2.2 替换或更新本地插件目录并在 DSH 中重新启用即可。1.2.0 把宿主版本要求放宽到 DSH 0.4.x（含 0.4.0-alpha.1 与 0.4.0-alpha.2），1.2.1 更新已实测版本至 0.4.0-rc.1，1.2.2 新增 AI 模型与思考强度选择；日程数据格式不变，已有日程与自定义分类无需迁移。

### 从 1.1.1 升级

直接用 1.2.2 替换或更新本地插件目录并在 DSH 中重新启用即可。1.1.2 补充宿主版本要求声明并放宽到 DSH 0.2.x / 0.3.x，1.2.0 把范围放宽到 DSH 0.4.x，1.2.1 更新已实测版本至 0.4.0-rc.1，1.2.2 新增 AI 模型与思考强度选择；日程数据格式不变，已有日程与自定义分类无需迁移。

### 从 1.1.0 升级

直接用 1.2.2 替换或更新本地插件目录并在 DSH 中重新启用即可。1.1.1 调整界面顶部的视图切换顺序为「月 / 周 / 日」，1.1.2、1.2.0 与 1.2.1 更新宿主版本要求声明与已实测版本列表，1.2.2 新增 AI 模型与思考强度选择；继续读取 1.1.0 / 1.0.3 的同一数据文件与 `version: 1` 格式，已有日程与自定义分类无需导出、导入或手工迁移。

### 从 1.0.2 或更早版本升级

旧日程没有 `allowConflict` 字段时按 `false`（不允许时间冲突）读取，下次写回时会补上这个布尔字段。请注意：1.0.2 不认识「允许时间冲突」，会在写回时丢掉 `allowConflict`，所以设置过该选项后不要退回 1.0.2 继续编辑；1.0.1 还会把自定义分类归回「其他」并丢掉 `categories`。升级本身不会删除任何日程，只有你确认执行「清理旧日程」时才会按上述规则删除。

## 数据与隐私

- **配置项与密钥**：无。插件没有 `Config` 配置项，也不需要 API Key 或令牌；AI 排程复用 DSH 当前配置的模型目录与已配置提供方。面板默认优先选择 DeepSeek-V4.1-Flash，也可以选择模型目录中的其他模型；所选模型与思考强度仅保存在浏览器 localStorage（键名 `dsh-schedule-assistant:ai-model` 与 `dsh-schedule-assistant:ai-reasoning-effort`），用于下次打开时记住选择。
- 日程与自定义分类保存在本机 JSON 文件：`$DSH_HOME/personal-calendar/events.json`；如果未设置 `DSH_HOME`，使用 `~/.dsh/personal-calendar/events.json`。可用环境变量 `DSH_PERSONAL_CALENDAR_FILE` 覆盖为完整文件路径。文档形如 `{ "version": 1, "categories": [{ "id": "cat_…", "name": "阅读", "color": "#8e4ec6", "createdAt": "…" }], "events": [...] }`；旧文件没有 `categories` 字段时按空数组处理。每条日程包含 `allowConflict` 布尔字段：`true` 表示允许时间冲突，旧记录缺少该字段时按 `false`（不允许）读取。
- 写入采用“临时文件 + 原子重命名”；同一 Host 进程内的并发写入会排队执行。若数据文件损坏，插件会报错并保持原文件不变，不会静默清空。
- 旧日程批量清理与普通增删改共用同一条写入队列，只做一次原子写入；如果文件损坏，清理同样会报错且不改动原文件。清理没有撤销或回收站。
- 删除插件不会自动删除这个数据文件；重新安装后可继续使用。需要清空日历时，手动删除该文件即可（请先停用插件或确认没有并发写入）。
- AI 排程只会在用户点击「AI 解析日程」或调用 `calendar_ai_plan` 时，把当前请求文本、相关日期范围、当前时间与你已有的相关日程发送给**用户所选的模型提供方/模型**（未显式选择时优先 DeepSeek-V4.1-Flash，其次 DSH 默认模型），同时附带解析出的思考强度；不会访问其他插件的数据，也不会自动保存生成结果。没有可用模型时，手动日程功能完全不受影响。
- **浏览器与网络**：页面只请求同源路由 `/api/personal-calendar/state`、`/api/personal-calendar/models` 与 `/api/personal-calendar/action`，沿用 WebServer 默认鉴权（DSH 0.2.2-rc.2 之前的例外见「宿主版本要求」）；除上述模型调用外不访问外部网络服务，不加载第三方脚本或图片，也不读取其他插件的数据。插件注册 7 个 `calendar_*` Agent 工具（`calendar_list`、`calendar_create`、`calendar_update`、`calendar_delete`、`calendar_ai_plan`、`calendar_apply_plan`、`calendar_create_category`）。

## 行为约定与限制

- 一条日程属于同一天，不支持跨日事件；需要通宵时请拆成两条（例如前一天到 `24:00`，后一天从 `00:00` 开始）。`24:00` 仅可作为结束时间。
- 日期使用本地日历日期 `YYYY-MM-DD`，时间使用本地墙钟时间 `HH:MM`，不做时区换算；AI 解析以用户浏览器的本地日期与时区为准。
- 「清理旧日程」以浏览器本地日期作为“今天”，按公历月回退一个月（遇到目标月没有同一天时取该月最后一天）；只删除日期严格早于截止日的日程，截止日当天保留。判定只看日程日期，与开始时间、创建时间无关。服务端会拒绝无效的日期参数。
- 时间冲突按同一日期、半开区间判断（`startA < endB && startB < endA`），结束时间等于另一条的开始时间不算冲突。若新建或修改后的日程与已有日程重叠，且双方都没有开启「允许时间冲突」，则必须先在「时间冲突确认」弹窗点「仍然保存」；`allowConflict: true` 的日程（新建的一方或已有的任一方）允许重叠，不会触发确认。修改时仅在日期、开始或结束时间变化时才重新检查冲突。分类只影响颜色与文字标签，不对可用时段做硬限制。
- 自定义分类：名称 1–20 个字符（首尾空白折叠，不允许控制字符、内置分类名或重复名）；颜色为 `#RRGGBB` 或 `#RGB`（统一存为小写 6 位）；最多 50 个；1.0.3 仍没有重命名 / 删除入口。自定义分类 id 形如 `cat_<uuid>`，事件 `category` 可引用它；未知或已失效的分类值会按旧规则归为 `other`。
- AI 解析最多返回 40 条建议，单次输入最多 4000 字符；批量添加一次最多 60 条，完全相同的（同日期、同起止时间、同标题）日程会自动跳过并在页面上提示。批量添加中若仍有未开启允许冲突的日程与已有日程重叠，会先返回 `TIME_CONFLICT` 与冲突列表，页面弹出同一个确认窗口；确认后带 `confirmConflict: true` 才会写入。AI 请求超时 65 秒。
- 页面每 25 秒以及在窗口重新获得焦点时静默刷新一次，以便看到通过对话工具写入的改动；没有 WebSocket 或推送通道。
- 插件不参与系统通知或到点提醒；「时间冲突提醒」是保存前的确认弹窗，不会在日程到点时发出通知。

## 界面入口

- 侧栏面板列表中的「个人日程」（Personal calendar）图标：打开中央的日程页面。
- 页面上方：标题、日期范围与数量、今天 / 上一页 / 下一页、按年月日跳转、月 / 周 / 日切换、清理旧日程、新建日程。
- 页面左侧：月视图网格或小时时间轴；右侧：AI 智能排程与当日日程。
- 界面文案通过 Client 的 `locale` 服务提供中文与英文两套字典，跟随 DSH 当前语言；日期和时间格式使用浏览器 `Intl`。

## 开发与测试

```powershell
npm test
# 或分别运行：
node --test test/core.test.mjs test/client-localization.test.mjs test/client-helpers.test.mjs test/package.test.mjs
node --check index.js
node --check client.js
node --check src/core.js
```

目录结构：

- `index.js`：Host 插件入口，注册页面调用的 HTTP 路由与 7 个 Agent 工具；`CalendarService` 为页面与工具共享的业务入口。
- `src/core.js`：日期 / 时间规范化、校验、冲突检测、文件存储、AI 提示词构造与回复解析。
- `src/models.js`：把 DSH 模型目录规范化为按提供方分组的列表，处理默认模型偏好（DeepSeek-V4.1-Flash）与所选模型/思考强度的校验和回退。
- `client.js`：通过 `window.__ModuleLoader__` 注册的 Client 模块，提供侧栏入口图标与 `main` 面板页面；不导入任何 Harness Client 包，仅通过 `require('react')` 取 React。
- `test/core.test.mjs`：核心逻辑、自定义分类校验与持久化、`allowConflict` 冲突确认规则、v1.0.0 / v1.0.1 数据兼容、旧日程清理、模型目录与思考强度传递、模型调用（假 LLM）、HTTP 路由与工具接口测试。
- `test/client-localization.test.mjs`：中英文界面字典一致性，以及所有 `t()` 字面量文案均有翻译。
- `test/client-helpers.test.mjs`：日期跳转的客户端校验（闰年、非法日期）、客户端与服务端“一个月前”算法一致性、月视图网格与月份翻页边界（含闰年 2 月）、分类选择 / 标签 / 颜色辅助函数、客户端允许冲突过滤函数、AI 模型/思考强度选择与回退辅助函数。
- `test/package.test.mjs`：打包清单检查（`dsh.bundle` / 导出 / `files` / 发布资源齐全、`screenshots.json` 图片存在且为 PNG）。
- `screenshots.json`、`assets/screenshots/`、`assets/icon-180.png`：dsh-market 用的截图索引、界面截图与 180×180 位图市场图标（`icon.svg` 继续供插件管理器使用）。
- `locale/`、`icon.svg`：插件管理器的显示元数据与原创图标。

## 接口速查（供维护者）

- `GET /api/personal-calendar/state?from=YYYY-MM-DD&to=YYYY-MM-DD`：返回全部或范围内日程，以及全部 `categories`（`{ ok, events, count, categories }`）。
- `GET /api/personal-calendar/models`：返回 `{ ok, default, groups, failures }`。`groups` 是模型目录（每条含 `id`、`name`、`reasoning?` 与 `models`），`default` 是 DSH 默认模型（可能为 `null`），`failures` 是读取失败的提供方列表；不暴露任何密钥。
- `POST /api/personal-calendar/action`：JSON 请求体，`action` 为 `list | create | update | delete | cleanupOld | createMany | aiPlan | createCategory`。
  - `create`：`{ "action": "create", "event": { title, date, start, end, category?, notes?, allowConflict? }, "confirmConflict?": false }`。若与不允许冲突的已有日程重叠，返回 HTTP 409 `{ ok: false, code: "TIME_CONFLICT", error, conflicts }`；用户确认后带 `"confirmConflict": true` 重试。（`allowConflict` 默认 `false`。）
  - `update`：`{ "action": "update", "id": "...", "patch": { ...任意需修改字段，含 allowConflict }, "confirmConflict?": false }`。只有日期或起止时间改变时才做冲突检查；冲突时的 409 响应与 `create` 相同。
  - `delete`：`{ "action": "delete", "id": "..." }`
  - `cleanupOld`：`{ "action": "cleanupOld", "today": "YYYY-MM-DD" }`（`today` 可省略，默认使用 Host 本地今天）。返回 `{ ok: true, deleted, cutoff, today }`；`cutoff` 是 `today` 往前一个公历月，删除 `date < cutoff` 的日程。
  - `createMany`：`{ "action": "createMany", "events": [ ... ], "confirmConflict?": false }`。与不允许冲突的已有日程重叠时同样返回 409 `TIME_CONFLICT` 与 `conflicts`（按已有日程去重）。
  - `aiPlan`：`{ "action": "aiPlan", "text": "...", "referenceDate": "YYYY-MM-DD", "today": "YYYY-MM-DD", "nowText": "...", "timezone": "Asia/Shanghai", "offsetMinutes": -480, "model?": { "provider": "...", "model": "..." }, "reasoningEffort?": "low" }`。`model` 必须属于当前模型目录，否则返回 400 `AI_MODEL_UNAVAILABLE`；`reasoningEffort` 必须属于所选模型声明的档位，否则返回 400 `AI_REASONING_EFFORT_UNAVAILABLE`。省略 `model` 时优先 DeepSeek-V4.1-Flash，其次 DSH 默认模型；省略 `reasoningEffort` 时默认 Low（不支持时回退到该模型的默认/首个可用档位）。成功响应的 `meta` 包含实际使用的 `provider`、`model` 与（若发送）`reasoningEffort`。
  - `createCategory`：`{ "action": "createCategory", "category": { "name": "阅读", "color": "#8E4EC6" } }`，返回 `{ ok: true, category: { id, name, color, createdAt } }`。`create` / `update` / `createMany` 的 `category` 可传内置分类 id（`work | study | life | health | other`）或已存在的自定义分类 id。
- 三个路由都通过 `ctx.webServer.register` 注册，沿用 WebServer 的默认鉴权（DSH 0.2.2-rc.2 起仅已认证的同源页面可访问；更早的 0.2.x 见「宿主版本要求」）。

## 版本记录

- **1.2.2** — AI 智能排程新增模型选择与思考强度选择：模型来自 DSH 模型目录，默认模型优先为 DeepSeek-V4.1-Flash；思考强度默认 Low（不支持时回退到该模型的默认强度），请求会显式透传所选强度；新增 `GET /api/personal-calendar/models`。`engines.dsh` 与日程数据格式不变。
- **1.2.1** — 更新已实测的 DSH 宿主版本列表至 `0.4.0-rc.1`（`engines.dsh` 保持 `>=0.2.0-rc.1 <0.5.0-0` 不变）；功能、界面与数据格式同 1.2.0。
- **1.2.0** — 放宽 `engines.dsh` 宿主版本要求至 `>=0.2.0-rc.1 <0.5.0-0`，兼容 DSH 0.2.x、0.3.x 与 0.4.x（已实测 0.4.0-alpha.1 与 0.4.0-alpha.2）；功能与数据格式不变。
- **1.1.2** — 补充 `engines.dsh` 宿主版本要求声明：`>=0.2.0-rc.1 <0.4.0-0`，兼容 DSH 0.2.x 与 0.3.x；功能与数据格式不变。
- **1.1.1** — 界面顶部的视图切换顺序改为「月 / 周 / 日」；数据格式不变。
- **1.1.0** — 按 dsh-market 收录要求准备上架：新增 `screenshots.json` 与 5 张真实界面截图、180×180 市场图标、安装说明与包元数据检查测试；没有功能与数据格式变更。
- **1.0.3** — 时间冲突确认与「允许时间冲突」。
- **1.0.2** — 自定义分类（名称、标志色，AI 建议沿用）。
- **1.0.1** — 月视图、周 / 日卡片备注、日期跳转、清理旧日程。
- **1.0.0** — 首个版本。

## 许可

本项目采用 [MIT License](LICENSE)。代码与图标为本项目原创。
