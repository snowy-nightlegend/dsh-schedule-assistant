window.__ModuleLoader__.load({
  id: 'dsh-schedule-assistant',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useMemo, useCallback } = React
    const NS = 'schedule-assistant'
    const PANEL_ID = 'personal-calendar'
    const API = 'api/personal-calendar'
    const AI_MODEL_STORAGE_KEY = 'dsh-schedule-assistant:ai-model'
    const AI_REASONING_STORAGE_KEY = 'dsh-schedule-assistant:ai-reasoning-effort'
    const WEEK_LAYOUT_STORAGE_KEY = 'dsh-schedule-assistant:week-layout'
    const AI_EXAMPLES_STORAGE_KEY = 'dsh-schedule-assistant:ai-examples-dismissed'
    const DEFAULT_WEEK_LAYOUT = 'natural-week'
    const PREFERENCES_EVENT = 'dsh-schedule-assistant:preferences-changed'
    const DEFAULT_AI_MODEL_ID = 'deepseek-flash'
    const DEFAULT_AI_EFFORT = 'low'
    const HOUR_HEIGHT = 70
    const DAY_MINUTES = 1440
    const BASE_CATEGORIES = ['work', 'study', 'life', 'health']
    const CAT_TEXT = { work: '工作', study: '学习', life: '生活', health: '健康', other: '其他' }
    const CATEGORY_SWATCHES = ['#e5484d', '#f76b15', '#f5a524', '#30a46c', '#12a594', '#0091ff', '#3e63dd', '#8e4ec6', '#d6409f', '#8b5cf6', '#ad7f58', '#7e7f86']

    const ICON_PATHS = {
      plus: ['M12 5v14', 'M5 12h14'],
      left: ['m15 18-6-6 6-6'],
      right: ['m9 6 6 6-6 6'],
      refresh: ['M20 4v5h-5', 'M4 20v-5h5', 'M5.6 9A8 8 0 0 1 19 7l1 2', 'M18.4 15A8 8 0 0 1 5 17l-1-2'],
      sparkles: ['m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z', 'm19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z', 'm5 14 .7 1.8L7.5 17l-1.8.7L5 19.5l-.7-1.8L2.5 17l1.8-1.2L5 14Z'],
      calendar: ['M5 4.5h14A2.5 2.5 0 0 1 21.5 7v12A2.5 2.5 0 0 1 19 21.5H5A2.5 2.5 0 0 1 2.5 19V7A2.5 2.5 0 0 1 5 4.5Z', 'M7.5 2.5v4M16.5 2.5v4', 'M2.5 9.5h19'],
      clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7v5l3.5 2'],
      close: ['M6 6l12 12M18 6 6 18'],
      trash: ['M4 7h16', 'M9 7V4h6v3', 'M6.5 7l.8 12h9.4l.8-12', 'M10 11v5M14 11v5'],
      check: ['m5 12.5 4.5 4.5L19 7.5'],
      alert: ['M12 3 2.5 20h19L12 3Z', 'M12 9.5v5', 'M12 17.5h.01'],
      edit: ['m15 4 5 5L8.5 20.5 3 21l.5-5.5L15 4Z', 'm13 6 5 5'],
      arrowRight: ['M5 12h14', 'm13 6 6 6-6 6'],
      tip: ['M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V17h5v-1.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3Z', 'M9.5 20h5'],
    }

    const DICT_ZH = {
      "个人日程": "个人日程",
      "我的日程": "我的日程",
      "今天": "今天",
      "上一周": "上一周",
      "下一周": "下一周",
      "上一月": "上一月",
      "下一月": "下一月",
      "上一天": "上一天",
      "下一天": "下一天",
      "跳至": "跳至",
      "年": "年",
      "月": "月",
      "跳转": "跳转",
      "按年月日跳转": "按年月日跳转",
      "请输入完整的年、月、日。": "请输入完整的年、月、日。",
      "请输入有效的年月日。": "请输入有效的年月日。",
      "周": "周",
      "日": "日",
      "月视图": "月视图",
      "月视图 · 点击日期查看当天安排": "月视图 · 点击日期查看当天安排",
      "还有 {count} 项": "还有 {count} 项",
      "还有 {count} 项，查看 {date} 的全部日程": "还有 {count} 项，查看 {date} 的全部日程",
      "新建日程": "新建日程",
      "清理旧日程": "清理旧日程",
      "清理一个月前的日程": "清理一个月前的日程",
      "早于 {date}": "早于 {date}",
      "将删除 {count} 项旧日程": "将删除 {count} 项旧日程",
      "没有需要清理的旧日程": "没有需要清理的旧日程",
      "按今天（{today}）往前推一个月计算；早于 {cutoff} 的日程会被永久删除，{cutoff} 当天及之后的日程会保留。": "按今天（{today}）往前推一个月计算；早于 {cutoff} 的日程会被永久删除，{cutoff} 当天及之后的日程会保留。",
      "此操作无法撤销。": "此操作无法撤销。",
      "正在清理…": "正在清理…",
      "清理 {count} 项": "清理 {count} 项",
      "无需清理": "无需清理",
      "已清理 {count} 项旧日程": "已清理 {count} 项旧日程",
      "清理失败：{error}": "清理失败：{error}",
      "刷新": "刷新",
      "刷新日程": "刷新日程",
      "共 {count} 项日程": "共 {count} 项日程",
      "本月共 {count} 项日程": "本月共 {count} 项日程",
      "正在加载你的日程…": "正在加载你的日程…",
      "重试": "重试",
      "无法加载日程：{error}": "无法加载日程：{error}",
      "无法刷新日程：{error}": "无法刷新日程：{error}",
      "24 小时时间轴 · 点击空白时段可快速新建": "24 小时时间轴 · 点击空白时段可快速新建",
      "当前时间": "当前时间",
      "点击 {date} {hour}:00 新建日程": "点击 {date} {hour}:00 新建日程",
      "当日日程": "当日日程",
      "共 {count} 项": "共 {count} 项",
      "为这一天添加日程": "为这一天添加日程",
      "这一天还没有安排": "这一天还没有安排",
      "留一点空白，或者点击日历上的时段开始安排。": "留一点空白，或者点击日历上的时段开始安排。",
      "新建": "新建",
      "工作": "工作",
      "学习": "学习",
      "生活": "生活",
      "健康": "健康",
      "其他": "其他",
      "关闭": "关闭",
      "AI 智能排程": "AI 智能排程",
      "用一句话描述安排，AI 会拆成可确认的日程，不会直接写入。": "用一句话描述安排，AI 会拆成可确认的日程，不会直接写入。",
      "例如：明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身 1 小时": "例如：明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身 1 小时",
      "以 {date} 为参考日理解“当天”": "以 {date} 为参考日理解“当天”",
      "模型": "模型",
      "AI 解析模型": "AI 解析模型",
      "思考强度": "思考强度",
      "AI 思考强度": "AI 思考强度",
      "跟随 DSH 默认模型": "跟随 DSH 默认模型",
      "暂无可用模型": "暂无可用模型",
      "该模型不支持调整思考强度": "该模型不支持调整思考强度",
      "正在加载模型列表…": "正在加载模型列表…",
      "无法加载模型列表：{error}": "无法加载模型列表：{error}",
      "模型列表为空，将使用 DSH 默认模型。": "模型列表为空，将使用 DSH 默认模型。",
      "部分模型提供方暂不可用：{providers}": "部分模型提供方暂不可用：{providers}",
      "所选模型已不可用，请重新选择模型。": "所选模型已不可用，请前往设置 → 个人日程重新选择模型。",
      "所选思考强度不可用，请重新选择。": "所选思考强度不可用，请前往设置 → 个人日程重新选择。",
      "清空": "清空",
      "试试这些": "试试这些",
      "明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身 1 小时": "明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身 1 小时",
      "下周一至周五每天上午 9 点专注学习 2 小时，中午 12:30 午餐": "下周一至周五每天上午 9 点专注学习 2 小时，中午 12:30 午餐",
      "后天下午 3 点牙医，提前一小时准备出门，晚上 8 点和朋友吃饭": "后天下午 3 点牙医，提前一小时准备出门，晚上 8 点和朋友吃饭",
      "AI 解析日程": "AI 解析日程",
      "正在理解你的安排…": "正在理解你的安排…",
      "请先描述你的安排。": "请先描述你的安排。",
      "AI 建议": "AI 建议",
      "{count} 项建议": "{count} 项建议",
      "添加所选（{count}）": "添加所选（{count}）",
      "添加中…": "添加中…",
      "放弃全部": "放弃全部",
      "与已有日程冲突": "与已有日程冲突",
      "已有相同日程，添加时会跳过": "已有相同日程，添加时会跳过",
      "与“{title}” {start}–{end} 时间冲突": "与“{title}” {start}–{end} 时间冲突",
      "与“{title}”等 {count} 项日程时间冲突": "与“{title}”等 {count} 项日程时间冲突",
      "还有 {count} 项建议待确认": "还有 {count} 项建议待确认",
      "调整并添加日程": "调整并添加日程",
      "保存并添加": "保存并添加",
      "保存后会直接加入日历。": "保存后会直接加入日历。",
      "快速选择时间": "快速选择时间",
      "全天": "全天",
      "工作时间": "工作时间",
      "设为全天 00:00–24:00": "设为全天 00:00–24:00",
      "设为工作时间 09:00–17:00": "设为工作时间 09:00–17:00",
      "已取消 AI 请求。": "已取消 AI 请求。",
      "尚未配置可用的 AI 模型。请先在 DSH「设置 → 模型」中配置模型并选择默认模型。": "尚未配置可用的 AI 模型。请先在 DSH「设置 → 模型」中配置模型并选择默认模型。",
      "AI 解析超时，请稍后重试。": "AI 解析超时，请稍后重试。",
      "AI 没有返回内容，请稍后重试。": "AI 没有返回内容，请稍后重试。",
      "AI 返回的日程 JSON 无法解析，请重试。": "AI 返回的日程 JSON 无法解析，请重试。",
      "AI 未能生成有效的日程，请补充日期和起止时间后重试。": "AI 未能生成有效的日程，请补充日期和起止时间后重试。",
      "AI 解析失败，请稍后重试。": "AI 解析失败，请稍后重试。",
      "没有找到这条日程，它可能已被删除。": "没有找到这条日程，它可能已被删除。",
      "调整": "调整",
      "移除": "移除",
      "移除建议：{title}": "移除建议：{title}",
      "调整日程：{title}": "调整日程：{title}",
      "选择建议：{title}": "选择建议：{title}",
      "AI 提示": "AI 提示",
      "还有 {count} 条提示": "还有 {count} 条提示",
      "收起提示": "收起提示",
      "由 {model} 生成": "由 {model} 生成",
      "由 {model} 生成 · 思考强度 {effort}": "由 {model} 生成 · 思考强度 {effort}",
      "已添加 {added} 项日程": "已添加 {added} 项日程",
      "，跳过 {skipped} 项重复日程": "，跳过 {skipped} 项重复日程",
      "请至少选择一项建议。": "请至少选择一项建议。",
      "编辑日程": "编辑日程",
      "关闭弹窗": "关闭弹窗",
      "例如：项目评审": "例如：项目评审",
      "标题": "标题",
      "日期": "日期",
      "开始": "开始",
      "结束": "结束",
      "分类": "分类",
      "备注（可选）": "备注（可选）",
      "地点、参会人、准备事项…": "地点、参会人、准备事项…",
      "取消": "取消",
      "保存": "保存",
      "保存中…": "保存中…",
      "删除日程": "删除日程",
      "确定删除这项日程吗？此操作无法撤销。": "确定删除这项日程吗？此操作无法撤销。",
      "确认删除": "确认删除",
      "删除中…": "删除中…",
      "保留": "保留",
      "请填写日程标题。": "请填写日程标题。",
      "请选择日期。": "请选择日期。",
      "结束时间必须晚于开始时间。": "结束时间必须晚于开始时间。",
      "已保存日程": "已保存日程",
      "已更新日程": "已更新日程",
      "已删除日程": "已删除日程",
      "保存失败：{error}": "保存失败：{error}",
      "删除失败：{error}": "删除失败：{error}",
      "网络请求失败，请检查 DSH 是否仍在运行。": "网络请求失败，请检查 DSH 是否仍在运行。",
      "把时间留给重要的事": "把时间留给重要的事",
      "个人日程，按小时安排": "个人日程，按小时安排",
      "添加分类": "添加分类",
      "新建自定义分类": "新建自定义分类",
      "分类名称": "分类名称",
      "例如：阅读": "例如：阅读",
      "标志色": "标志色",
      "使用颜色 {color}": "使用颜色 {color}",
      "自定义标志色": "自定义标志色",
      "预览": "预览",
      "保存分类": "保存分类",
      "添加分类失败：{error}": "添加分类失败：{error}",
      "请填写分类名称。": "请填写分类名称。",
      "已有同名分类，请换一个名称。": "已有同名分类，请换一个名称。",
      "该名称已被内置分类使用，请换一个名称。": "该名称已被内置分类使用，请换一个名称。",
      "已添加分类“{name}”": "已添加分类“{name}”",
      "允许时间冲突": "允许时间冲突",
      "开启后，时间重叠时不再弹出冲突提醒。": "开启后，时间重叠时不再弹出冲突提醒。",
      "时间冲突确认": "时间冲突确认",
      "所选日程与以下已有日程时间重叠，是否仍然保存？": "所选日程与以下已有日程时间重叠，是否仍然保存？",
      "返回修改": "返回修改",
      "仍然保存": "仍然保存",
      "提示：为相关日程开启「允许时间冲突」后，不再弹出此提醒。": "提示：为相关日程开启「允许时间冲突」后，不再弹出此提醒。",
      "所选时间与已有日程时间重叠，请确认后再保存。": "所选时间与已有日程时间重叠，请确认后再保存。",
      "个人日程设置": "个人日程设置",
      "在这里调整 AI 智能排程与周视图的显示方式。": "在这里调整 AI 智能排程与周视图的显示方式。",
      "选择 AI 解析日程时使用的模型与思考强度，设置会自动保存并立即生效。": "选择 AI 解析日程时使用的模型与思考强度，设置会自动保存并立即生效。",
      "思考强度默认 Low；不支持调整思考强度的模型不会发送该参数。": "思考强度默认 Low；不支持调整思考强度的模型不会发送该参数。",
      "周视图排布": "周视图排布",
      "选择个人日程周视图的排布方式，设置会自动保存并立即生效。": "选择个人日程周视图的排布方式，设置会自动保存并立即生效。",
      "固定当天为第一列": "固定当天为第一列",
      "周视图从今天开始，依次显示今天和之后的 6 天。": "周视图从今天开始，依次显示今天和之后的 6 天。",
      "固定当天为第二列": "固定当天为第二列",
      "今天固定显示在第二列，前一天显示在第一列，之后显示余下 5 天。": "今天固定显示在第二列，前一天显示在第一列，之后显示余下 5 天。",
      "按自然周排布": "按自然周排布",
      "按周一至周日的自然周显示。": "按周一至周日的自然周显示。",
      "默认": "默认",
      "更改后个人日程的周视图会立即更新。": "更改后个人日程的周视图会立即更新。",
    }

    const DICT_EN = {
      "个人日程": "Personal calendar",
      "我的日程": "My schedule",
      "今天": "Today",
      "上一周": "Previous week",
      "下一周": "Next week",
      "上一月": "Previous month",
      "下一月": "Next month",
      "上一天": "Previous day",
      "下一天": "Next day",
      "跳至": "Go to",
      "年": "Year",
      "月": "Month",
      "跳转": "Go",
      "按年月日跳转": "Jump by year, month and day",
      "请输入完整的年、月、日。": "Enter a complete year, month and day.",
      "请输入有效的年月日。": "Enter a valid calendar date.",
      "周": "Week",
      "日": "Day",
      "月视图": "Month view",
      "月视图 · 点击日期查看当天安排": "Month view · click a date to see its agenda",
      "还有 {count} 项": "{count} more",
      "还有 {count} 项，查看 {date} 的全部日程": "Show all {count} more events on {date}",
      "新建日程": "New event",
      "清理旧日程": "Clean up old events",
      "清理一个月前的日程": "Clean up events older than one month",
      "早于 {date}": "Before {date}",
      "将删除 {count} 项旧日程": "{count} old events will be deleted",
      "没有需要清理的旧日程": "No old events to clean up",
      "按今天（{today}）往前推一个月计算；早于 {cutoff} 的日程会被永久删除，{cutoff} 当天及之后的日程会保留。": "Calculated as one calendar month before today ({today}). Events before {cutoff} will be permanently deleted; events on or after {cutoff} are kept.",
      "此操作无法撤销。": "This can’t be undone.",
      "正在清理…": "Cleaning up…",
      "清理 {count} 项": "Clean up {count}",
      "无需清理": "Nothing to clean up",
      "已清理 {count} 项旧日程": "Cleaned up {count} old events",
      "清理失败：{error}": "Could not clean up: {error}",
      "刷新": "Refresh",
      "刷新日程": "Refresh events",
      "共 {count} 项日程": "{count} events in view",
      "本月共 {count} 项日程": "{count} events this month",
      "正在加载你的日程…": "Loading your calendar…",
      "重试": "Try again",
      "无法加载日程：{error}": "Could not load events: {error}",
      "无法刷新日程：{error}": "Could not refresh events: {error}",
      "24 小时时间轴 · 点击空白时段可快速新建": "24-hour timeline · click an empty slot to create",
      "当前时间": "Current time",
      "点击 {date} {hour}:00 新建日程": "Create an event on {date} at {hour}:00",
      "当日日程": "Day agenda",
      "共 {count} 项": "{count} events",
      "为这一天添加日程": "Add an event for this day",
      "这一天还没有安排": "Nothing planned yet",
      "留一点空白，或者点击日历上的时段开始安排。": "Leave some space, or click a time slot on the calendar to get started.",
      "新建": "Add",
      "工作": "Work",
      "学习": "Study",
      "生活": "Life",
      "健康": "Health",
      "其他": "Other",
      "关闭": "Close",
      "AI 智能排程": "AI planner",
      "用一句话描述安排，AI 会拆成可确认的日程，不会直接写入。": "Describe your plans in a sentence. AI drafts events for you to confirm; nothing is saved automatically.",
      "例如：明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身 1 小时": "e.g. Tomorrow 9am project review for 1 hour, 2pm weekly report, 7pm workout for 1 hour",
      "以 {date} 为参考日理解“当天”": "“This day” refers to {date}",
      "模型": "Model",
      "AI 解析模型": "AI planning model",
      "思考强度": "Thinking effort",
      "AI 思考强度": "AI thinking effort",
      "跟随 DSH 默认模型": "Use the DSH default model",
      "暂无可用模型": "No models available",
      "该模型不支持调整思考强度": "This model does not support thinking effort selection.",
      "正在加载模型列表…": "Loading models…",
      "无法加载模型列表：{error}": "Could not load models: {error}",
      "模型列表为空，将使用 DSH 默认模型。": "No models are listed; the DSH default model will be used.",
      "部分模型提供方暂不可用：{providers}": "Some model providers are unavailable: {providers}",
      "所选模型已不可用，请重新选择模型。": "The selected model is no longer available. Choose another model in Settings → Schedule Assistant.",
      "所选思考强度不可用，请重新选择。": "The selected thinking effort is not available. Choose another in Settings → Schedule Assistant.",
      "清空": "Clear",
      "试试这些": "TRY AN EXAMPLE",
      "明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身 1 小时": "Tomorrow 9am project review for 1 hour, 2pm weekly report, 7pm workout for 1 hour",
      "下周一至周五每天上午 9 点专注学习 2 小时，中午 12:30 午餐": "Next Monday to Friday, focus study from 9am for 2 hours each day; lunch at 12:30pm",
      "后天下午 3 点牙医，提前一小时准备出门，晚上 8 点和朋友吃饭": "Day after tomorrow, dentist at 3pm, leave an hour early to get ready; dinner with friends at 8pm",
      "AI 解析日程": "Draft with AI",
      "正在理解你的安排…": "Reading your plans…",
      "请先描述你的安排。": "Describe your plans first.",
      "AI 建议": "AI suggestions",
      "{count} 项建议": "{count} suggestions",
      "添加所选（{count}）": "Add selected ({count})",
      "添加中…": "Adding…",
      "放弃全部": "Discard all",
      "与已有日程冲突": "Overlaps an existing event",
      "已有相同日程，添加时会跳过": "Already in your calendar — will be skipped",
      "与“{title}” {start}–{end} 时间冲突": "Overlaps “{title}” {start}–{end}",
      "与“{title}”等 {count} 项日程时间冲突": "Overlaps {count} events including “{title}”",
      "还有 {count} 项建议待确认": "{count} suggestions left to review",
      "调整并添加日程": "Adjust and add event",
      "保存并添加": "Save and add",
      "保存后会直接加入日历。": "Saving adds this event to your calendar immediately.",
      "快速选择时间": "Quick time presets",
      "全天": "All day",
      "工作时间": "Work hours",
      "设为全天 00:00–24:00": "Set to all day, 00:00–24:00",
      "设为工作时间 09:00–17:00": "Set to work hours, 09:00–17:00",
      "已取消 AI 请求。": "AI request cancelled.",
      "尚未配置可用的 AI 模型。请先在 DSH「设置 → 模型」中配置模型并选择默认模型。": "No AI model is available. Configure one in Settings → Models and select a default.",
      "AI 解析超时，请稍后重试。": "AI planning timed out. Please try again.",
      "AI 没有返回内容，请稍后重试。": "AI returned an empty response. Please try again.",
      "AI 返回的日程 JSON 无法解析，请重试。": "AI returned an unreadable plan. Please try again.",
      "AI 未能生成有效的日程，请补充日期和起止时间后重试。": "AI could not produce any valid events. Add clear dates and start/end times and try again.",
      "AI 解析失败，请稍后重试。": "AI planning failed. Please try again.",
      "没有找到这条日程，它可能已被删除。": "This event could not be found. It may have been deleted.",
      "调整": "Edit",
      "移除": "Remove",
      "移除建议：{title}": "Remove suggestion: {title}",
      "调整日程：{title}": "Edit suggestion: {title}",
      "选择建议：{title}": "Select suggestion: {title}",
      "AI 提示": "AI notes",
      "还有 {count} 条提示": "And {count} more notes",
      "收起提示": "Show fewer notes",
      "由 {model} 生成": "Drafted by {model}",
      "由 {model} 生成 · 思考强度 {effort}": "Drafted by {model} · thinking effort {effort}",
      "已添加 {added} 项日程": "Added {added} events",
      "，跳过 {skipped} 项重复日程": ", skipped {skipped} duplicates",
      "请至少选择一项建议。": "Select at least one suggestion.",
      "编辑日程": "Edit event",
      "关闭弹窗": "Close dialog",
      "例如：项目评审": "e.g. Project review",
      "标题": "Title",
      "日期": "Date",
      "开始": "Start",
      "结束": "End",
      "分类": "Category",
      "备注（可选）": "Notes (optional)",
      "地点、参会人、准备事项…": "Location, attendees, things to prepare…",
      "取消": "Cancel",
      "保存": "Save",
      "保存中…": "Saving…",
      "删除日程": "Delete event",
      "确定删除这项日程吗？此操作无法撤销。": "Delete this event? This can’t be undone.",
      "确认删除": "Delete",
      "删除中…": "Deleting…",
      "保留": "Keep",
      "请填写日程标题。": "Please enter a title.",
      "请选择日期。": "Please choose a date.",
      "结束时间必须晚于开始时间。": "End time must be after start time.",
      "已保存日程": "Event saved",
      "已更新日程": "Event updated",
      "已删除日程": "Event deleted",
      "保存失败：{error}": "Could not save: {error}",
      "删除失败：{error}": "Could not delete: {error}",
      "网络请求失败，请检查 DSH 是否仍在运行。": "Request failed. Check that DSH is still running.",
      "把时间留给重要的事": "Make room for what matters",
      "个人日程，按小时安排": "Your personal calendar, planned hour by hour",
      "添加分类": "Add category",
      "新建自定义分类": "New custom category",
      "分类名称": "Category name",
      "例如：阅读": "e.g. Reading",
      "标志色": "Color",
      "使用颜色 {color}": "Use color {color}",
      "自定义标志色": "Custom color",
      "预览": "Preview",
      "保存分类": "Save category",
      "添加分类失败：{error}": "Could not add category: {error}",
      "请填写分类名称。": "Please enter a category name.",
      "已有同名分类，请换一个名称。": "A category with that name already exists.",
      "该名称已被内置分类使用，请换一个名称。": "That name is reserved for a built-in category.",
      "已添加分类“{name}”": "Added category “{name}”",
      "允许时间冲突": "Allow time conflicts",
      "开启后，时间重叠时不再弹出冲突提醒。": "When on, overlapping times won’t show a conflict reminder.",
      "时间冲突确认": "Time conflict",
      "所选日程与以下已有日程时间重叠，是否仍然保存？": "The selected event overlaps these existing events. Save anyway?",
      "返回修改": "Go back",
      "仍然保存": "Save anyway",
      "提示：为相关日程开启「允许时间冲突」后，不再弹出此提醒。": "Tip: turn on “Allow time conflicts” for the related event to stop this reminder.",
      "所选时间与已有日程时间重叠，请确认后再保存。": "This time overlaps an existing event. Confirm before saving.",
      "个人日程设置": "Schedule Assistant settings",
      "在这里调整 AI 智能排程与周视图的显示方式。": "Choose how AI planning works and how the week view is arranged.",
      "选择 AI 解析日程时使用的模型与思考强度，设置会自动保存并立即生效。": "Choose the model and thinking effort used for AI planning. Changes are saved automatically and apply immediately.",
      "思考强度默认 Low；不支持调整思考强度的模型不会发送该参数。": "Thinking effort defaults to Low. Models without thinking effort selection won't receive this parameter.",
      "周视图排布": "Week view layout",
      "选择个人日程周视图的排布方式，设置会自动保存并立即生效。": "Choose how the week view is arranged. Changes are saved automatically and apply immediately.",
      "固定当天为第一列": "Pin today in the first column",
      "周视图从今天开始，依次显示今天和之后的 6 天。": "The week view starts with today and shows today plus the next 6 days.",
      "固定当天为第二列": "Pin today in the second column",
      "今天固定显示在第二列，前一天显示在第一列，之后显示余下 5 天。": "Today always appears in the second column, with the previous day first and the next 5 days after it.",
      "按自然周排布": "Natural week",
      "按周一至周日的自然周显示。": "Show Monday through Sunday as a natural week.",
      "默认": "Default",
      "更改后个人日程的周视图会立即更新。": "The week view in Schedule Assistant updates immediately after a change.",
    }

    const CSS = `
.pc-root {
  --pc-hour: 70px;
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background:
    radial-gradient(900px 420px at 88% -12%, color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent), transparent 72%),
    var(--dsw-alias-bg-base);
  font-family: inherit;
  font-size: 16px;
  line-height: 1.5;
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.pc-root *, .pc-root *::before, .pc-root *::after { box-sizing: border-box; }
.pc-root button, .pc-root input, .pc-root select, .pc-root textarea { font: inherit; }
.pc-root button { -webkit-tap-highlight-color: transparent; }
.pc-root :focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.pc-cat-work { --pc-cat: var(--dsw-alias-brand-primary); }
.pc-cat-study { --pc-cat: var(--dsw-alias-state-success-primary); }
.pc-cat-life { --pc-cat: var(--dsw-alias-state-warn-primary); }
.pc-cat-health { --pc-cat: var(--dsw-alias-state-error-primary); }
.pc-cat-other { --pc-cat: var(--dsw-alias-label-secondary); }
.pc-dot { display: inline-block; width: 8px; height: 8px; flex: none; border-radius: 50%; background: var(--pc-cat, var(--dsw-alias-label-secondary)); }

.pc-top { flex: none; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 14px 24px; padding: 20px 24px 16px; }
.pc-eyebrow { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; color: var(--dsw-alias-brand-primary); font-size: 14px; font-weight: 700; letter-spacing: .1em; }
.pc-eyebrow-mark { width: 16px; height: 16px; display: inline-flex; align-items: center; justify-content: center; border-radius: 5px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent); }
.pc-title { margin: 0; font-size: clamp(25px, 2.4vw, 32px); font-weight: 700; letter-spacing: -.025em; line-height: 1.15; }
.pc-range { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 7px; margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 15.5px; }
.pc-range-dot { width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .6; }
.pc-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.pc-jump-wrap { display: flex; flex-direction: column; gap: 3px; }
.pc-jump { display: flex; align-items: center; gap: 4px; min-height: 38px; padding: 3px 4px 3px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
.pc-jump-caption { color: var(--dsw-alias-label-secondary); font-size: 13.5px; font-weight: 650; white-space: nowrap; }
.pc-jump-field { display: inline-flex; align-items: center; gap: 3px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; font-weight: 600; white-space: nowrap; }
.pc-jump-input { width: 48px; height: 30px; padding: 0 4px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px; outline: none; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 14.5px; line-height: 1.2; text-align: center; font-variant-numeric: tabular-nums; transition: border-color .15s ease, box-shadow .15s ease; }
.pc-jump-input--year { width: 64px; }
.pc-jump-input:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent); }
.pc-jump-input[aria-invalid="true"] { border-color: var(--dsw-alias-state-error-primary); }
.pc-jump-go { min-height: 30px; padding: 0 10px; border-radius: 8px; }
.pc-jump-error { margin: 0; padding: 0 2px; color: var(--dsw-alias-state-error-primary); font-size: 13px; line-height: 1.4; }
.pc-btn-count { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent); font-size: 12.5px; font-weight: 700; line-height: 1; }
.pc-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 38px; padding: 0 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 15.5px; font-weight: 600; line-height: 1.2; white-space: nowrap; cursor: pointer; transition: background .16s ease, border-color .16s ease, color .16s ease, transform .16s ease, opacity .16s ease; }
.pc-btn:hover { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }
.pc-btn:active { transform: translateY(1px); }
.pc-btn:disabled { opacity: .5; cursor: not-allowed; transform: none; }
.pc-btn--primary { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.pc-btn--primary:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-label-primary)); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-label-primary)); }
.pc-btn--ghost { border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }
.pc-btn--ghost:hover { background: var(--dsw-alias-bg-layer-2); border-color: transparent; color: var(--dsw-alias-label-primary); }
.pc-btn--icon { width: 38px; padding: 0; }
.pc-btn--sm { min-height: 34px; padding: 0 11px; border-radius: 8px; font-size: 14.5px; }
.pc-btn--danger-ghost { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, transparent); background: transparent; color: var(--dsw-alias-state-error-primary); }
.pc-btn--danger-ghost:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); border-color: var(--dsw-alias-state-error-primary); }
.pc-btn--danger { border-color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-bg-base); }
.pc-btn--danger:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 86%, var(--dsw-alias-label-primary)); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 86%, var(--dsw-alias-label-primary)); }
.pc-seg { display: inline-flex; gap: 2px; padding: 2px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
.pc-seg button { appearance: none; padding: 7px 14px; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 15.5px; font-weight: 600; cursor: pointer; transition: background .16s ease, color .16s ease; }
.pc-seg button[aria-pressed="true"] { background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); box-shadow: 0 1px 3px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); }

.pc-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 392px; gap: 16px; padding: 0 24px 24px; }
.pc-calendar-card { position: relative; min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--dsw-alias-border-l1); border-radius: 18px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.pc-cal-meta { flex: none; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding: 10px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.pc-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; color: var(--dsw-alias-label-secondary); font-size: 14.5px; }
.pc-legend-item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.pc-cal-tools { display: flex; align-items: center; gap: 8px; margin-left: auto; color: var(--dsw-alias-label-secondary); font-size: 14.5px; }
.pc-cal-hint { white-space: nowrap; }
.pc-cal-tools .pc-icon-btn { color: var(--dsw-alias-label-secondary); }
.pc-icon-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex: none; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; transition: background .15s ease, color .15s ease; }
.pc-icon-btn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.pc-icon-btn:disabled { opacity: .45; cursor: not-allowed; }

.pc-grid-scroll { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--dsw-alias-border-l2) transparent; }
.pc-grid { display: grid; min-width: 690px; }
.pc-grid--day { min-width: 0; }
.pc-corner, .pc-day-head { position: sticky; top: 0; z-index: 6; height: 76px; background: var(--dsw-alias-bg-layer-1); border-bottom: 1px solid var(--dsw-alias-border-l2); }
.pc-corner { z-index: 7; display: flex; align-items: flex-end; justify-content: center; padding: 0 3px 13px; color: var(--dsw-alias-label-secondary); font-size: 13px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pc-day-head { appearance: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-width: 0; padding: 5px 4px 4px; border: 0; border-left: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); cursor: pointer; transition: background .15s ease; }
.pc-day-head:hover { background: var(--dsw-alias-bg-layer-2); }
.pc-day-head--selected { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-layer-1)); box-shadow: inset 0 -2px 0 var(--dsw-alias-brand-primary); }
.pc-day-weekday { overflow: hidden; max-width: 100%; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 19px; white-space: nowrap; text-overflow: ellipsis; }
.pc-day-num-row { display: flex; align-items: center; justify-content: center; gap: 5px; min-height: 26px; }
.pc-day-num { font-size: 23px; font-weight: 650; line-height: 1.1; font-variant-numeric: tabular-nums; }
.pc-day-head--today .pc-day-num { color: var(--dsw-alias-brand-primary); }
.pc-day-count { display: inline-flex; align-items: center; justify-content: center; min-width: 21px; height: 21px; padding: 0 5px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); color: var(--dsw-alias-brand-primary); font-size: 13px; font-weight: 700; line-height: 1; }
.pc-day-sub { height: 15px; color: var(--dsw-alias-brand-primary); font-size: 13px; font-weight: 650; line-height: 15px; }
.pc-time-col { border-bottom: 1px solid var(--dsw-alias-border-l1); }
.pc-time-cell { position: relative; height: var(--pc-hour); }
.pc-time-cell span { position: absolute; top: -10px; right: 8px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pc-time-cell:first-child span { top: 5px; }
.pc-day-col { position: relative; min-width: 0; border-left: 1px solid var(--dsw-alias-border-l1); border-bottom: 1px solid var(--dsw-alias-border-l1); }
.pc-day-col--selected { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 2.5%, transparent); }
.pc-hour-cell { appearance: none; position: relative; display: block; width: 100%; height: var(--pc-hour); margin: 0; padding: 0; border: 0; border-top: 1px solid var(--dsw-alias-border-l1); border-radius: 0; background: transparent; cursor: pointer; transition: background .12s ease; }
.pc-hour-cell:first-child { border-top-color: transparent; }
.pc-hour-cell::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; border-top: 1px dashed color-mix(in srgb, var(--dsw-alias-border-l1) 60%, transparent); pointer-events: none; }
.pc-hour-cell:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, transparent); }
.pc-hour-cell:focus-visible { z-index: 1; outline-offset: -3px; }
.pc-now-line { position: absolute; left: 0; right: 0; z-index: 4; height: 0; border-top: 2px solid var(--dsw-alias-state-error-primary); pointer-events: none; }
.pc-now-dot { position: absolute; left: -4px; top: -5px; width: 8px; height: 8px; border-radius: 50%; background: var(--dsw-alias-state-error-primary); box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1); }
.pc-event { appearance: none; position: absolute; z-index: 2; display: flex; flex-direction: column; align-items: flex-start; gap: 1px; overflow: hidden; margin: 0; padding: 5px 7px 4px 9px; border: 1px solid color-mix(in srgb, var(--pc-cat) 28%, var(--dsw-alias-border-l1)); border-left: 3px solid var(--pc-cat); border-radius: 8px; background: color-mix(in srgb, var(--pc-cat) 13%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer; box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); transition: background .15s ease, box-shadow .15s ease; }
.pc-event:hover { z-index: 3; background: color-mix(in srgb, var(--pc-cat) 21%, var(--dsw-alias-bg-layer-1)); box-shadow: 0 5px 12px color-mix(in srgb, var(--dsw-alias-label-primary) 13%, transparent); }
.pc-event--allow-conflict { border-style: dashed; }
.pc-event-time { overflow: hidden; max-width: 100%; color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 650; line-height: 1.3; font-variant-numeric: tabular-nums; white-space: nowrap; text-overflow: ellipsis; }
.pc-event-title { display: -webkit-box; overflow: hidden; max-width: 100%; font-size: 15px; font-weight: 650; line-height: 1.25; overflow-wrap: anywhere; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.pc-event--tiny { justify-content: center; gap: 0; padding: 2px 5px 1px 7px; }
.pc-event--tiny .pc-event-time { display: none; }
.pc-event--tiny .pc-event-title { display: block; font-size: 14px; line-height: 18px; white-space: nowrap; text-overflow: ellipsis; -webkit-line-clamp: unset; }
.pc-event-notes { display: -webkit-box; overflow: hidden; max-width: 100%; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.3; overflow-wrap: anywhere; -webkit-line-clamp: 1; -webkit-box-orient: vertical; }
.pc-event--short-title .pc-event-title { -webkit-line-clamp: 1; }
.pc-event--long-notes .pc-event-notes { -webkit-line-clamp: 2; }
.pc-event--tiny .pc-event-notes { display: none; }
.pc-event--tiny.pc-event--with-notes { justify-content: center; gap: 0; padding: 1px 5px 1px 7px; }
.pc-event--tiny.pc-event--with-notes .pc-event-title { font-size: 13px; line-height: 14px; }
.pc-event--tiny.pc-event--with-notes .pc-event-notes { display: -webkit-box; font-size: 11.5px; line-height: 13px; }

.pc-month-scroll { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--dsw-alias-border-l2) transparent; }
.pc-month { display: flex; flex-direction: column; min-width: 760px; }
.pc-month-weekdays { position: sticky; top: 0; z-index: 5; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); flex: none; border-bottom: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
.pc-month-weekday { padding: 10px 8px; color: var(--dsw-alias-label-secondary); font-size: 14px; font-weight: 650; text-align: center; }
.pc-month-week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); flex: 1 0 auto; }
.pc-month-cell { position: relative; display: flex; flex-direction: column; gap: 4px; min-width: 0; min-height: 136px; padding: 6px 6px 8px; border: 0; border-left: 1px solid var(--dsw-alias-border-l1); border-bottom: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer; transition: background .13s ease; }
.pc-month-cell:nth-child(7n+1) { border-left: 0; }
.pc-month-cell:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 3%, var(--dsw-alias-bg-layer-1)); }
.pc-month-cell--outside { background: color-mix(in srgb, var(--dsw-alias-bg-base) 42%, var(--dsw-alias-bg-layer-1)); }
.pc-month-cell--outside .pc-month-day { color: var(--dsw-alias-label-secondary); }
.pc-month-cell--outside .pc-month-event { opacity: .62; }
.pc-month-cell--selected { z-index: 1; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-layer-1)); box-shadow: inset 0 0 0 2px var(--dsw-alias-brand-primary); }
.pc-month-cell--today .pc-month-daynum { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.pc-month-cell-head { display: flex; align-items: center; justify-content: space-between; gap: 4px; min-height: 30px; }
.pc-month-day { appearance: none; display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 30px; padding: 1px 3px; border: 0; border-radius: 8px; background: transparent; color: inherit; font-size: 15.5px; font-weight: 700; line-height: 1; cursor: pointer; font-variant-numeric: tabular-nums; }
.pc-month-day:hover { background: var(--dsw-alias-bg-layer-2); }
.pc-month-daynum { display: inline-flex; align-items: center; justify-content: center; min-width: 26px; height: 26px; border-radius: 999px; }
.pc-month-count { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent); color: var(--dsw-alias-brand-primary); font-size: 12px; font-weight: 700; line-height: 1; }
.pc-month-events { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.pc-month-event { appearance: none; display: flex; flex-direction: column; align-items: flex-start; gap: 1px; width: 100%; min-width: 0; margin: 0; padding: 4px 5px 4px 7px; overflow: hidden; border: 1px solid color-mix(in srgb, var(--pc-cat) 26%, var(--dsw-alias-border-l1)); border-left: 3px solid var(--pc-cat); border-radius: 7px; background: color-mix(in srgb, var(--pc-cat) 11%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer; transition: background .13s ease; }
.pc-month-event:hover { background: color-mix(in srgb, var(--pc-cat) 19%, var(--dsw-alias-bg-layer-1)); }
.pc-month-event--allow-conflict { border-style: dashed; }
.pc-month-event-time { max-width: 100%; overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 650; line-height: 1.25; font-variant-numeric: tabular-nums; white-space: nowrap; text-overflow: ellipsis; }
.pc-month-event-title { max-width: 100%; overflow: hidden; font-size: 14px; font-weight: 650; line-height: 1.3; white-space: nowrap; text-overflow: ellipsis; }
.pc-month-more { appearance: none; align-self: flex-start; padding: 2px 5px; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-brand-primary); font-size: 12.5px; font-weight: 650; line-height: 1.35; cursor: pointer; }
.pc-month-more:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }

.pc-cal-overlay { position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 11px; padding: 28px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, transparent); color: var(--dsw-alias-label-secondary); font-size: 15.5px; line-height: 1.6; text-align: center; }
.pc-cal-overlay strong { color: var(--dsw-alias-label-primary); font-size: 16.5px; font-weight: 650; }
.pc-cal-overlay-icon { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 14px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, transparent); color: var(--dsw-alias-state-error-primary); }
.pc-cal-overlay-msg { max-width: 420px; overflow-wrap: anywhere; }
.pc-load-banner { flex: none; display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 25%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 15px; }
.pc-load-banner span { min-width: 0; flex: 1; overflow-wrap: anywhere; }
.pc-spinner { width: 22px; height: 22px; flex: none; border: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent); border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: pc-spin .8s linear infinite; }
.pc-spinner--sm { width: 14px; height: 14px; border-width: 1.5px; border-color: color-mix(in srgb, currentColor 25%, transparent); border-top-color: currentColor; }

.pc-side { min-height: 0; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; padding-right: 2px; scrollbar-width: thin; scrollbar-color: var(--dsw-alias-border-l2) transparent; }
.pc-panel { flex: none; overflow: hidden; border: 1px solid var(--dsw-alias-border-l1); border-radius: 18px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.pc-panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 16px 18px 0; }
.pc-panel-title-wrap { display: flex; align-items: flex-start; gap: 9px; min-width: 0; }
.pc-panel-icon { display: inline-flex; align-items: center; justify-content: center; width: 31px; height: 31px; flex: none; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); color: var(--dsw-alias-brand-primary); }
.pc-panel-title { margin: 0; font-size: 17px; font-weight: 700; letter-spacing: -.01em; line-height: 31px; }
.pc-panel-sub { margin: 1px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14.5px; line-height: 1.55; }
.pc-ai-body { display: flex; flex-direction: column; gap: 12px; padding: 12px 18px 18px; }
.pc-ai-compose { display: flex; flex-direction: column; gap: 12px; }
.pc-ai-ref-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--dsw-alias-label-secondary); font-size: 14px; }
.pc-ai-ref-row span { min-width: 0; }
.pc-model-fields { display: grid; grid-template-columns: minmax(0, 1fr) minmax(118px, 36%); gap: 10px; align-items: start; }
.pc-model-fields .pc-model-field { min-width: 0; }
.pc-model-field { display: flex; flex-direction: column; gap: 6px; }
.pc-model-label { color: var(--dsw-alias-label-secondary); font-size: 13.5px; font-weight: 700; letter-spacing: .02em; }
.pc-model-select { min-height: 38px; padding: 7px 10px; font-size: 15px; }
.pc-model-note { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.45; }
.pc-model-note--error { color: var(--dsw-alias-state-error-primary); }
.pc-model-retry { appearance: none; padding: 0; border: 0; background: transparent; color: inherit; font-size: 13px; font-weight: 650; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
.pc-model-retry:disabled { opacity: .5; cursor: not-allowed; }
.pc-ai-clear { appearance: none; flex: none; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 14px; font-weight: 600; cursor: pointer; }
.pc-ai-clear:hover { color: var(--dsw-alias-label-primary); text-decoration: underline; }
.pc-textarea { display: block; width: 100%; min-height: 110px; max-height: 240px; resize: vertical; padding: 11px 13px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; outline: none; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 15.5px; line-height: 1.55; transition: border-color .15s ease, box-shadow .15s ease; }
.pc-textarea::placeholder, .pc-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .72; }
.pc-textarea:focus, .pc-input:focus, .pc-select:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent); }
.pc-examples { display: flex; flex-direction: column; gap: 7px; }
.pc-examples-label { color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 700; letter-spacing: .055em; }
.pc-example { appearance: none; display: flex; align-items: flex-start; gap: 7px; width: 100%; padding: 7px 10px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 10px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 14.5px; line-height: 1.5; text-align: left; cursor: pointer; transition: background .15s ease, border-color .15s ease, color .15s ease; }
.pc-example:hover { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, transparent); color: var(--dsw-alias-label-primary); }
.pc-example svg { flex: none; margin-top: 2px; color: var(--dsw-alias-brand-primary); }
.pc-ai-run { display: flex; flex-direction: column; gap: 6px; }
.pc-ai-actions { display: flex; align-items: stretch; gap: 8px; }
.pc-ai-actions .pc-btn--primary { flex: 1; min-height: 42px; }
.pc-ai-actions .pc-btn--sm { min-height: 42px; padding: 0 14px; border-color: var(--dsw-alias-border-l1); }
.pc-progress { position: relative; height: 3px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
.pc-progress::after { content: ""; position: absolute; top: 0; bottom: 0; left: -40%; width: 38%; border-radius: inherit; background: var(--dsw-alias-brand-primary); animation: pc-slide 1.15s ease-in-out infinite; }
.pc-error-box { display: flex; align-items: flex-start; gap: 8px; padding: 9px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 26%, transparent); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 15px; line-height: 1.5; overflow-wrap: anywhere; }
.pc-error-box svg { flex: none; margin-top: 1px; }
.pc-error-box:focus-visible { outline: 2px solid var(--dsw-alias-state-error-primary); outline-offset: 2px; }
.pc-plan { display: flex; flex-direction: column; gap: 8px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }
.pc-plan-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.pc-plan-title-row { display: flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 700; letter-spacing: .02em; }
.pc-plan-title-row svg { color: var(--dsw-alias-brand-primary); }
.pc-plan-count { flex: none; padding: 2px 8px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 650; white-space: nowrap; }
.pc-plan-summary { margin: 4px 0 0; font-size: 15.5px; font-weight: 600; line-height: 1.55; overflow-wrap: anywhere; }
.pc-plan-model { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; overflow-wrap: anywhere; }
.pc-warnings { display: flex; flex-direction: column; padding: 9px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, var(--dsw-alias-border-l1)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); font-size: 14.5px; line-height: 1.5; }
.pc-warnings-head { display: flex; align-items: center; gap: 5px; margin-bottom: 3px; color: var(--dsw-alias-label-primary); font-weight: 650; }
.pc-warnings-head svg { flex: none; color: var(--dsw-alias-state-warn-primary); }
.pc-warnings ul { margin: 0; padding-left: 18px; color: var(--dsw-alias-label-secondary); }
.pc-warnings li + li { margin-top: 3px; }
.pc-warnings li { overflow-wrap: anywhere; }
.pc-warnings-toggle { appearance: none; align-self: flex-start; margin-top: 5px; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 650; line-height: 1.4; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
.pc-proposals { display: flex; flex-direction: column; gap: 6px; }
.pc-proposal { display: flex; align-items: flex-start; gap: 10px; padding: 10px 8px 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-base); transition: border-color .15s ease, opacity .15s ease; }
.pc-proposal:hover { border-color: var(--dsw-alias-border-l2); }
.pc-proposal--off { opacity: .58; }
.pc-proposal-copy { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
.pc-proposal-title { font-size: 15.5px; font-weight: 650; line-height: 1.4; overflow-wrap: anywhere; }
.pc-proposal-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.45; }
.pc-proposal-notes { color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.45; overflow-wrap: anywhere; }
.pc-proposal-actions { display: flex; flex: none; gap: 1px; }
.pc-proposal-actions .pc-icon-btn { width: 30px; height: 30px; }
.pc-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 999px; background: color-mix(in srgb, var(--pc-cat, var(--dsw-alias-label-secondary)) 12%, transparent); color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; white-space: nowrap; }
.pc-pill .pc-dot { width: 6px; height: 6px; }
.pc-pill--allow { border: 1px dashed var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-secondary); }
.pc-conflict { display: inline-flex; align-items: flex-start; gap: 4px; color: var(--dsw-alias-state-warn-primary); font-size: 13.5px; font-weight: 600; line-height: 1.4; }
.pc-conflict svg { flex: none; }
.pc-duplicate { display: inline-flex; align-items: center; gap: 4px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; font-weight: 600; line-height: 1.4; }
.pc-duplicate svg { flex: none; }
.pc-check { position: relative; flex: none; width: 20px; height: 20px; margin-top: 2px; cursor: pointer; }
.pc-check input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.pc-check-ui { display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; border: 1.5px solid var(--dsw-alias-border-l2); border-radius: 6px; background: transparent; color: transparent; transition: border-color .15s ease, background .15s ease, color .15s ease; }
.pc-check input:checked + .pc-check-ui { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent); color: var(--dsw-alias-brand-primary); }
.pc-check input:focus-visible + .pc-check-ui { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.pc-check input:disabled + .pc-check-ui { opacity: .5; }
.pc-allow-toggle { display: flex; align-items: flex-start; gap: 9px; padding: 10px 12px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, transparent); cursor: pointer; }
.pc-allow-toggle input { flex: none; width: 18px; height: 18px; margin: 2px 0 0; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; }
.pc-allow-toggle input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.pc-allow-toggle--disabled { opacity: .6; cursor: not-allowed; }
.pc-allow-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.pc-allow-title { color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 650; line-height: 1.4; }
.pc-allow-hint { color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.45; }
.pc-plan-footer { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.pc-plan-footer .pc-btn--primary { flex: 1; min-width: 170px; }

.pc-agenda-body { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px 14px; }
.pc-agenda-date { font-size: 19px; font-weight: 700; line-height: 1.3; letter-spacing: -.01em; }
.pc-agenda-count { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 14.5px; }
.pc-agenda-empty { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 18px 12px 18px; color: var(--dsw-alias-label-secondary); text-align: center; }
.pc-agenda-empty-icon { display: inline-flex; align-items: center; justify-content: center; width: 42px; height: 42px; margin-bottom: 3px; border-radius: 13px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); color: var(--dsw-alias-brand-primary); }
.pc-agenda-empty strong { color: var(--dsw-alias-label-primary); font-size: 16px; font-weight: 650; }
.pc-agenda-empty p { max-width: 255px; margin: 0 0 7px; font-size: 14.5px; line-height: 1.6; }
.pc-agenda-item { appearance: none; position: relative; display: flex; align-items: flex-start; gap: 10px; width: 100%; overflow: hidden; padding: 11px 10px 11px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer; transition: background .15s ease, border-color .15s ease; }
.pc-agenda-item::before { content: ""; position: absolute; top: 10px; bottom: 10px; left: 0; width: 3px; border-radius: 0 3px 3px 0; background: var(--pc-cat); }
.pc-agenda-item:hover { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.pc-agenda-copy { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.pc-agenda-title { font-size: 15.5px; font-weight: 650; line-height: 1.4; overflow-wrap: anywhere; }
.pc-agenda-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.45; }
.pc-agenda-notes { display: -webkit-box; overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.45; overflow-wrap: anywhere; -webkit-line-clamp: 2; -webkit-box-orient: vertical; opacity: .9; }
.pc-agenda-chevron { flex: none; margin-top: 2px; color: var(--dsw-alias-label-secondary); opacity: .55; }

.pc-modal-overlay { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 64%, transparent); backdrop-filter: blur(4px); }
.pc-modal { width: min(590px, 100%); max-height: calc(100vh - 40px); overflow-y: auto; padding: 24px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 20px; background: var(--dsw-alias-bg-overlay); box-shadow: 0 24px 64px color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent); scrollbar-width: thin; }
.pc-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.pc-modal-title { margin: 0; font-size: 23px; font-weight: 700; letter-spacing: -.015em; line-height: 1.25; }
.pc-modal-date { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 15px; }
.pc-modal-hint { display: flex; align-items: flex-start; gap: 7px; margin: -4px 0 14px; padding: 9px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, var(--dsw-alias-border-l1)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); color: var(--dsw-alias-label-secondary); font-size: 14.5px; line-height: 1.5; }
.pc-modal-hint svg { flex: none; margin-top: 2px; color: var(--dsw-alias-brand-primary); }
.pc-cleanup-body { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
.pc-cleanup-count { padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-base); }
.pc-cleanup-count strong { display: block; font-size: 18px; font-weight: 700; line-height: 1.4; }
.pc-cleanup-count p { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14.5px; line-height: 1.65; overflow-wrap: anywhere; }
.pc-cleanup-hint { margin: 0; border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 26%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); color: var(--dsw-alias-label-secondary); }
.pc-cleanup-hint svg { color: var(--dsw-alias-state-error-primary); }
.pc-conflict-overlay { z-index: 1010; }
.pc-conflict-modal { width: min(520px, 100%); }
.pc-conflict-body { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
.pc-conflict-lead { margin: 0; color: var(--dsw-alias-label-primary); font-size: 16px; line-height: 1.55; }
.pc-conflict-list { display: flex; flex-direction: column; gap: 7px; margin: 0; padding: 0; list-style: none; }
.pc-conflict-item { display: flex; flex-direction: column; gap: 2px; padding: 9px 12px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 30%, var(--dsw-alias-border-l1)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, transparent); }
.pc-conflict-when { color: var(--dsw-alias-state-warn-primary); font-size: 14px; font-weight: 650; line-height: 1.4; font-variant-numeric: tabular-nums; }
.pc-conflict-name { color: var(--dsw-alias-label-primary); font-size: 15.5px; font-weight: 650; line-height: 1.4; overflow-wrap: anywhere; }
.pc-conflict-tip { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.5; }
.pc-form { display: flex; flex-direction: column; gap: 13px; }
.pc-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.pc-label { color: var(--dsw-alias-label-secondary); font-size: 14.5px; font-weight: 650; letter-spacing: .01em; }
.pc-input, .pc-select { display: block; width: 100%; min-height: 42px; padding: 9px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; outline: none; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 16px; line-height: 1.4; transition: border-color .15s ease, box-shadow .15s ease; }
.pc-input:disabled, .pc-select:disabled, .pc-textarea:disabled { opacity: .6; cursor: not-allowed; }
.pc-form-row { display: grid; grid-template-columns: 1.15fr 1fr 1fr; gap: 10px; }
.pc-quick-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.pc-quick-label { flex: none; color: var(--dsw-alias-label-secondary); font-size: 14px; font-weight: 650; }
.pc-quick-btns { display: flex; flex: 1; flex-wrap: wrap; gap: 8px; min-width: 0; }
.pc-quick-btn { appearance: none; display: inline-flex; align-items: center; gap: 7px; min-height: 36px; padding: 4px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-primary); font-size: 14.5px; font-weight: 600; line-height: 1.3; cursor: pointer; transition: background .15s ease, border-color .15s ease, color .15s ease; }
.pc-quick-btn svg { flex: none; color: var(--dsw-alias-label-secondary); }
.pc-quick-btn:hover { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, transparent); }
.pc-quick-btn[aria-pressed="true"] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
.pc-quick-btn[aria-pressed="true"] svg { color: var(--dsw-alias-brand-primary); }
.pc-quick-btn:disabled { opacity: .55; cursor: not-allowed; }
.pc-quick-range { color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pc-quick-btn[aria-pressed="true"] .pc-quick-range { color: var(--dsw-alias-label-primary); }
.pc-cat-picker { display: flex; flex-wrap: wrap; gap: 6px; }
.pc-cat-btn { appearance: none; display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 15px; font-weight: 600; cursor: pointer; transition: background .15s ease, border-color .15s ease, color .15s ease; }
.pc-cat-btn:hover { border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); }
.pc-cat-btn[aria-checked="true"] { border-color: var(--pc-cat); background: color-mix(in srgb, var(--pc-cat) 11%, transparent); color: var(--dsw-alias-label-primary); }
.pc-cat-radios { display: flex; flex-wrap: wrap; gap: 6px; }
.pc-cat-add { border-style: dashed; border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 34%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, transparent); color: var(--dsw-alias-brand-primary); }
.pc-cat-add:hover { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); color: var(--dsw-alias-brand-primary); }
.pc-cat-add[aria-expanded="true"] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent); }
.pc-cat-creator { display: flex; flex-direction: column; gap: 10px; margin-top: 3px; padding: 12px 13px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-base); }
.pc-cat-creator-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px; }
.pc-cat-creator-title { font-size: 15px; font-weight: 700; }
.pc-cat-preview { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 2px 9px; border: 1px solid color-mix(in srgb, var(--pc-cat) 40%, var(--dsw-alias-border-l1)); border-radius: 999px; background: color-mix(in srgb, var(--pc-cat) 12%, transparent); color: var(--dsw-alias-label-primary); font-size: 13.5px; font-weight: 600; overflow-wrap: anywhere; }
.pc-cat-creator .pc-field { gap: 5px; }
.pc-color-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.pc-color-swatch { appearance: none; width: 26px; height: 26px; padding: 0; border: 2px solid var(--dsw-alias-bg-base); border-radius: 50%; background: var(--pc-swatch); box-shadow: 0 0 0 1px var(--dsw-alias-border-l2); cursor: pointer; }
.pc-color-swatch:hover { box-shadow: 0 0 0 2px var(--dsw-alias-border-l2); }
.pc-color-swatch[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--dsw-alias-bg-base), 0 0 0 4px var(--pc-swatch); }
.pc-color-swatch:disabled, .pc-color-input:disabled { opacity: .5; cursor: not-allowed; }
.pc-color-custom { display: inline-flex; align-items: center; gap: 6px; padding: 3px 8px 3px 4px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; font-weight: 600; font-variant-numeric: tabular-nums; cursor: pointer; }
.pc-color-input { width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: transparent; cursor: pointer; }
.pc-cat-creator-foot { display: flex; justify-content: flex-end; gap: 8px; }
.pc-delete-confirm { display: flex; flex-direction: column; gap: 9px; padding: 11px 13px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, transparent); border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); font-size: 15px; line-height: 1.5; }
.pc-delete-confirm-actions { display: flex; justify-content: flex-end; gap: 8px; }
.pc-modal-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-top: 3px; }
.pc-modal-foot-right { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin-left: auto; }
.pc-toast { position: absolute; left: 50%; bottom: 22px; z-index: 1100; max-width: calc(100% - 40px); padding: 10px 17px; border-radius: 999px; background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); font-size: 15px; font-weight: 600; line-height: 1.4; text-align: center; box-shadow: 0 10px 30px color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent); transform: translateX(-50%); animation: pc-toast-in .2s ease-out; }

.pc-grid-scroll::-webkit-scrollbar, .pc-month-scroll::-webkit-scrollbar, .pc-side::-webkit-scrollbar, .pc-modal::-webkit-scrollbar { width: 8px; height: 8px; }
.pc-grid-scroll::-webkit-scrollbar-thumb, .pc-month-scroll::-webkit-scrollbar-thumb, .pc-side::-webkit-scrollbar-thumb, .pc-modal::-webkit-scrollbar-thumb { border: 2px solid transparent; border-radius: 999px; background: var(--dsw-alias-border-l2); background-clip: padding-box; }
.pc-grid-scroll::-webkit-scrollbar-track, .pc-month-scroll::-webkit-scrollbar-track, .pc-side::-webkit-scrollbar-track, .pc-modal::-webkit-scrollbar-track { background: transparent; }
.pc-settings { box-sizing: border-box; width: 100%; height: 100%; overflow-y: auto; padding: 26px 30px 44px; color: var(--dsw-alias-label-primary); font-family: inherit; scrollbar-width: thin; scrollbar-color: var(--dsw-alias-border-l2) transparent; }
.pc-settings *, .pc-settings *::before, .pc-settings *::after { box-sizing: border-box; }
.pc-settings-inner { display: flex; flex-direction: column; gap: 18px; width: 100%; max-width: 760px; margin: 0 auto; }
.pc-settings-header { display: flex; align-items: center; gap: 12px; }
.pc-settings-badge { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 42px; height: 42px; border-radius: 13px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); color: var(--dsw-alias-brand-primary); }
.pc-settings-title { margin: 0; font-size: 23px; font-weight: 700; line-height: 1.3; letter-spacing: -.01em; }
.pc-settings-sub { margin: 3px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.55; }
.pc-settings-card { display: flex; flex-direction: column; gap: 15px; padding: 20px 22px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 10px 28px color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); }
.pc-settings-card-head { display: flex; flex-direction: column; gap: 4px; }
.pc-settings-card-title { margin: 0; font-size: 17px; font-weight: 700; line-height: 1.4; }
.pc-settings-card-desc { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.6; }
.pc-settings-fields { display: grid; grid-template-columns: minmax(0, 1fr) minmax(150px, 220px); gap: 12px; align-items: start; }
.pc-settings-fields .pc-model-field { min-width: 0; }
.pc-settings .pc-model-select { min-height: 42px; padding: 8px 11px; background: var(--dsw-alias-bg-base); font-size: 15px; }
.pc-settings-notes { display: flex; flex-direction: column; gap: 6px; }
.pc-settings-layouts { display: flex; flex-direction: column; gap: 10px; }
.pc-settings-layout { position: relative; display: flex; align-items: flex-start; gap: 11px; padding: 13px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-base); cursor: pointer; transition: border-color .15s ease, background .15s ease, box-shadow .15s ease; }
.pc-settings-layout:hover { border-color: var(--dsw-alias-border-l2); }
.pc-settings-layout--active { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-base)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, transparent); }
.pc-settings-layout input { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; pointer-events: none; }
.pc-settings-layout-radio { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 18px; height: 18px; margin-top: 2px; border: 1.5px solid var(--dsw-alias-border-l2); border-radius: 50%; background: transparent; color: transparent; }
.pc-settings-layout--active .pc-settings-layout-radio { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.pc-settings-layout-radio::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.pc-settings-layout input:focus-visible + .pc-settings-layout-radio { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.pc-settings-layout-copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.pc-settings-layout-title { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 650; line-height: 1.45; }
.pc-settings-layout-desc { color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.55; }
.pc-settings-tag { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; line-height: 1.5; }
.pc-settings-foot { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.5; }
@media (max-width: 680px) {
  .pc-settings { padding: 18px 14px 32px; }
  .pc-settings-card { padding: 16px; }
  .pc-settings-fields { grid-template-columns: 1fr; }
}
@keyframes pc-spin { to { transform: rotate(360deg); } }
@keyframes pc-slide { from { left: -40%; } to { left: 105%; } }
@keyframes pc-toast-in { from { opacity: 0; transform: translate(-50%, 6px); } to { opacity: 1; transform: translate(-50%, 0); } }

@media (max-width: 1120px) {
  .pc-root { overflow-y: auto; }
  .pc-body { flex: none; display: flex; flex-direction: column; gap: 14px; padding: 0 16px 20px; overflow: visible; }
  .pc-calendar-card { flex: none; height: min(68vh, 640px); min-height: 480px; }
  .pc-side { flex: none; overflow: visible; padding-right: 0; }
  .pc-top { padding: 18px 16px 14px; }
}
@media (max-width: 680px) {
  .pc-top { align-items: flex-start; }
  .pc-toolbar { width: 100%; }
  .pc-toolbar .pc-btn--primary { margin-left: auto; }
  .pc-jump-caption { display: none; }
  .pc-jump { padding-left: 5px; }
  .pc-cal-hint { display: none; }
  .pc-grid { min-width: 680px; }
  .pc-model-fields { grid-template-columns: 1fr; }
  .pc-form-row { grid-template-columns: 1fr 1fr; }
  .pc-form-row .pc-field:first-child { grid-column: 1 / -1; }
  .pc-modal { padding: 18px; }
  .pc-calendar-card { min-height: 440px; height: 62vh; }
}
@media (prefers-reduced-motion: reduce) {
  .pc-root *, .pc-root *::before, .pc-root *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; scroll-behavior: auto !important; }
}
`

    function cx(...values) {
      return values.filter(Boolean).join(' ')
    }

    function getCustomCategory(categories, id) {
      if (!Array.isArray(categories)) return null
      for (const item of categories) {
        if (item && item.id === id) return item
      }
      return null
    }

    function categoryName(category, categories, t) {
      const custom = getCustomCategory(categories, category)
      if (custom) return custom.name
      return t(CAT_TEXT[category] || CAT_TEXT.other)
    }

    function categoryTone(category, categories) {
      const custom = getCustomCategory(categories, category)
      if (custom) return { style: { '--pc-cat': custom.color } }
      return { className: `pc-cat-${CAT_TEXT[category] ? category : 'other'}` }
    }

    function categoryChoices(categories, current, includeLegacyOther) {
      const ids = BASE_CATEGORIES.slice()
      for (const item of Array.isArray(categories) ? categories : []) {
        if (item && typeof item.id === 'string' && item.id !== '' && !ids.includes(item.id)) ids.push(item.id)
      }
      if (includeLegacyOther || current === 'other') ids.push('other')
      if (typeof current === 'string' && current !== '' && !ids.includes(current)) ids.push(current)
      return ids
    }

    function nextCategoryColor(categories) {
      const used = new Set((Array.isArray(categories) ? categories : []).map(item => String((item && item.color) || '').toLowerCase()))
      for (const color of CATEGORY_SWATCHES) {
        if (!used.has(color)) return color
      }
      return CATEGORY_SWATCHES[0]
    }

    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    function dateKeyOf(date) {
      return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    }

    function parseDateKey(key) {
      const [year, month, day] = String(key).split('-').map(Number)
      return new Date(year, month - 1, day, 12, 0, 0, 0)
    }

    function addDays(key, days) {
      const date = parseDateKey(key)
      date.setDate(date.getDate() + days)
      return dateKeyOf(date)
    }

    function weekdayMondayFirst(key) {
      return (parseDateKey(key).getDay() + 6) % 7
    }

    function startOfWeek(key) {
      return addDays(key, -weekdayMondayFirst(key))
    }

    function startOfMonthKey(key) {
      return `${String(key).slice(0, 7)}-01`
    }

    function endOfMonthKey(key) {
      const date = parseDateKey(key)
      return dateKeyOf(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12))
    }

    function monthGridKeys(key) {
      const start = startOfWeek(startOfMonthKey(key))
      const last = endOfMonthKey(key)
      const end = addDays(last, 6 - weekdayMondayFirst(last))
      const endTime = parseDateKey(end).getTime()
      const list = []
      let cursor = start
      while (parseDateKey(cursor).getTime() <= endTime) {
        list.push(cursor)
        cursor = addDays(cursor, 1)
      }
      return list
    }

    function addMonthsToKey(key, amount) {
      const date = parseDateKey(key)
      const target = new Date(date.getFullYear(), date.getMonth() + amount, 1, 12)
      if (target.getFullYear() < 1970 || target.getFullYear() > 9999) return key
      const last = new Date(target.getFullYear(), target.getMonth() + 1, 0, 12).getDate()
      target.setDate(Math.min(date.getDate(), last))
      return dateKeyOf(target)
    }

    function jumpFieldsOf(key) {
      const [year, month, day] = String(key).split('-')
      return { year, month: String(Number(month)), day: String(Number(day)) }
    }

    function dateKeyFromJumpFields(yearText, monthText, dayText) {
      const yearRaw = String(yearText).trim()
      const monthRaw = String(monthText).trim()
      const dayRaw = String(dayText).trim()
      if (!/^\d{4}$/.test(yearRaw) || !/^\d{1,2}$/.test(monthRaw) || !/^\d{1,2}$/.test(dayRaw)) return ''
      const year = Number(yearRaw)
      const month = Number(monthRaw)
      const day = Number(dayRaw)
      if (year < 1970 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return ''
      const date = new Date(year, month - 1, day, 12, 0, 0, 0)
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return ''
      return `${year}-${pad2(month)}-${pad2(day)}`
    }

    function oneMonthBefore(key) {
      const [year, month, day] = String(key).split('-').map(Number)
      let targetYear = year
      let targetMonth = month - 1
      if (targetMonth === 0) {
        targetMonth = 12
        targetYear -= 1
      }
      if (targetYear < 1970) return '1970-01-01'
      const lastDay = new Date(targetYear, targetMonth, 0).getDate()
      return `${String(targetYear).padStart(4, '0')}-${pad2(targetMonth)}-${pad2(Math.min(day, lastDay))}`
    }

    function timeToMin(value) {
      if (typeof value !== 'string') return null
      const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
      if (match === null) return null
      const hours = Number(match[1])
      const minutes = Number(match[2])
      if (minutes > 59 || hours > 24 || (hours === 24 && minutes !== 0)) return null
      return hours * 60 + minutes
    }

    function minToTime(total) {
      const minutes = Math.max(0, Math.min(DAY_MINUTES, Math.trunc(total)))
      return `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`
    }

    function buildTimeOptions(kind, current) {
      const values = new Set()
      if (kind === 'start') {
        for (let m = 0; m < DAY_MINUTES; m += 15) values.add(m)
      } else {
        for (let m = 15; m <= DAY_MINUTES; m += 15) values.add(m)
      }
      const parsed = timeToMin(current)
      if (parsed !== null) {
        if (kind === 'start' && parsed < DAY_MINUTES) values.add(parsed)
        if (kind === 'end' && parsed > 0 && parsed <= DAY_MINUTES) values.add(parsed)
      }
      return Array.from(values).sort((left, right) => left - right).map(m => h('option', { key: m, value: minToTime(m) }, minToTime(m)))
    }

    function formatDateLong(key, localeTag) {
      const date = parseDateKey(key)
      if (localeTag.startsWith('zh')) {
        const monthDay = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }).format(date)
        const weekday = new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(date)
        return `${monthDay} ${weekday}`
      }
      return new Intl.DateTimeFormat('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(date)
    }

    function formatShortDate(key, localeTag) {
      const date = parseDateKey(key)
      if (localeTag.startsWith('zh')) {
        const monthDay = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' }).format(date)
        const weekday = new Intl.DateTimeFormat('zh-CN', { weekday: 'short' }).format(date)
        return `${monthDay} ${weekday}`
      }
      return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', weekday: 'short' }).format(date)
    }

    function weekdayShort(key, localeTag) {
      return new Intl.DateTimeFormat(localeTag.startsWith('zh') ? 'zh-CN' : 'en-US', { weekday: 'short' }).format(parseDateKey(key))
    }

    function formatMonthYear(key, localeTag) {
      return new Intl.DateTimeFormat(localeTag.startsWith('zh') ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long' }).format(parseDateKey(key))
    }

    function formatRangeLabel(startKey, endKey, localeTag) {
      const tag = localeTag.startsWith('zh') ? 'zh-CN' : 'en-US'
      const start = new Intl.DateTimeFormat(tag, { month: 'short', day: 'numeric' }).format(parseDateKey(startKey))
      const end = new Intl.DateTimeFormat(tag, { month: 'short', day: 'numeric' }).format(parseDateKey(endKey))
      return `${start} – ${end}`
    }

    function sortDayEvents(events) {
      return events.slice().sort((left, right) =>
        (timeToMin(left.start) ?? 0) - (timeToMin(right.start) ?? 0)
        || (timeToMin(left.end) ?? 0) - (timeToMin(right.end) ?? 0)
        || String(left.title).localeCompare(String(right.title)))
    }

    function blockingConflictsFor(candidate, events, excludeId) {
      if (!candidate || candidate.allowConflict === true) return []
      const start = timeToMin(candidate.start)
      const end = timeToMin(candidate.end)
      if (start === null || end === null) return []
      const skipId = excludeId === undefined ? candidate.id : excludeId
      return (Array.isArray(events) ? events : [])
        .filter(event => event && event.id !== skipId && event.date === candidate.date
          && event.allowConflict !== true
          && (timeToMin(event.start) ?? 0) < end
          && start < (timeToMin(event.end) ?? 0))
        .sort((left, right) => (timeToMin(left.start) ?? 0) - (timeToMin(right.start) ?? 0))
        .map(event => ({ id: event.id, title: event.title, date: event.date, start: event.start, end: event.end }))
    }

    function layoutDay(events) {
      const sorted = sortDayEvents(events)
      const placed = []
      let cluster = []
      let columnEnds = []
      let clusterEnd = -1
      const flush = () => {
        const columnCount = Math.max(1, columnEnds.length)
        for (const item of cluster) placed.push({ ...item, columns: columnCount })
        cluster = []
        columnEnds = []
        clusterEnd = -1
      }
      for (const event of sorted) {
        const start = timeToMin(event.start) ?? 0
        const end = Math.max(start + 1, timeToMin(event.end) ?? start + 15)
        if (cluster.length > 0 && start >= clusterEnd) flush()
        let column = columnEnds.findIndex(columnEnd => columnEnd <= start)
        if (column === -1) {
          column = columnEnds.length
          columnEnds.push(end)
        } else {
          columnEnds[column] = end
        }
        cluster.push({ event, column, start, end })
        clusterEnd = Math.max(clusterEnd, end)
      }
      flush()
      return placed
    }

    function errorMessage(error) {
      if (error && typeof error.message === 'string' && error.message !== '') return error.message
      return 'Request failed'
    }

    const ERROR_KEYS = {
      NETWORK: '网络请求失败，请检查 DSH 是否仍在运行。',
      AI_UNAVAILABLE: '尚未配置可用的 AI 模型。请先在 DSH「设置 → 模型」中配置模型并选择默认模型。',
      AI_MODEL_UNAVAILABLE: '所选模型已不可用，请重新选择模型。',
      AI_REASONING_EFFORT_UNAVAILABLE: '所选思考强度不可用，请重新选择。',
      AI_TIMEOUT: 'AI 解析超时，请稍后重试。',
      AI_EMPTY: 'AI 没有返回内容，请稍后重试。',
      AI_BAD_JSON: 'AI 返回的日程 JSON 无法解析，请重试。',
      AI_NO_EVENTS: 'AI 未能生成有效的日程，请补充日期和起止时间后重试。',
      AI_REQUEST_FAILED: 'AI 解析失败，请稍后重试。',
      NOT_FOUND: '没有找到这条日程，它可能已被删除。',
      TIME_CONFLICT: '所选时间与已有日程时间重叠，请确认后再保存。',
    }

    function errorDisplay(t, error, isZh) {
      const code = error && typeof error === 'object' ? error.code : undefined
      if (code === 'AI_ABORTED') return t('已取消 AI 请求。')
      if (code === 'NETWORK') return t('网络请求失败，请检查 DSH 是否仍在运行。')
      if (code === 'AI_MODEL_UNAVAILABLE') return t('所选模型已不可用，请重新选择模型。')
      if (code === 'AI_REASONING_EFFORT_UNAVAILABLE') return t('所选思考强度不可用，请重新选择。')
      if (!isZh && code && ERROR_KEYS[code]) return t(ERROR_KEYS[code])
      const message = errorMessage(error)
      if (message === 'Request failed' || message === 'Network request failed') {
        return t('网络请求失败，请检查 DSH 是否仍在运行。')
      }
      return message
    }

    function fetchFailure(error) {
      if (error && error.name === 'AbortError') {
        const cancelled = new Error('Aborted')
        cancelled.name = 'AbortError'
        return cancelled
      }
      const failure = new Error('Network request failed')
      failure.code = 'NETWORK'
      return failure
    }

    async function apiRequest(path, init) {
      const options = {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        ...(init || {}),
      }
      options.headers = { ...(options.headers || {}) }
      if (options.body !== undefined) options.headers['content-type'] = 'application/json'
      let response
      try {
        response = await fetch(`${API}/${path}`, options)
      } catch (error) {
        throw fetchFailure(error)
      }
      let text = ''
      try {
        text = await response.text()
      } catch (error) {
        throw fetchFailure(error)
      }
      let data = null
      if (text.trim() !== '') {
        try {
          data = JSON.parse(text)
        } catch {
          data = null
        }
      }
      if (!response.ok || data === null || data.ok === false) {
        const error = new Error(data && typeof data.error === 'string' ? data.error : `HTTP ${response.status}`)
        error.code = data && data.code
        error.status = response.status
        if (data && Array.isArray(data.conflicts)) error.conflicts = data.conflicts
        throw error
      }
      return data
    }

    function normalizeClientReasoning(raw) {
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.efforts)) return null
      const efforts = []
      const seen = new Set()
      for (const effort of raw.efforts) {
        if (!effort || typeof effort !== 'object' || typeof effort.id !== 'string' || effort.id.trim() === '') continue
        const id = effort.id.trim()
        if (id.length > 100 || seen.has(id)) continue
        seen.add(id)
        const entry = {
          id,
          name: typeof effort.name === 'string' && effort.name.trim() !== '' ? effort.name.trim() : id,
        }
        if (typeof effort.description === 'string' && effort.description.trim() !== '') entry.description = effort.description.trim()
        efforts.push(entry)
        if (efforts.length >= 16) break
      }
      if (efforts.length === 0) return null
      const defaultEffort = typeof raw.defaultEffort === 'string' && seen.has(raw.defaultEffort.trim())
        ? raw.defaultEffort.trim()
        : undefined
      return defaultEffort === undefined ? { efforts } : { efforts, defaultEffort }
    }

    function normalizeClientModelCatalog(data) {
      const catalog = { default: null, groups: [], failures: [] }
      if (!data || typeof data !== 'object') return catalog
      const defaultSelection = data.default
      if (defaultSelection && typeof defaultSelection === 'object'
        && typeof defaultSelection.provider === 'string' && defaultSelection.provider.trim() !== ''
        && typeof defaultSelection.model === 'string' && defaultSelection.model.trim() !== '') {
        catalog.default = {
          provider: defaultSelection.provider.trim(),
          model: defaultSelection.model.trim(),
        }
      }
      if (Array.isArray(data.groups)) {
        for (const group of data.groups) {
          if (!group || typeof group !== 'object' || typeof group.id !== 'string' || group.id.trim() === '' || !Array.isArray(group.models)) continue
          const id = group.id.trim()
          const seen = new Set()
          const models = []
          for (const model of group.models) {
            if (!model || typeof model !== 'object' || typeof model.id !== 'string' || model.id.trim() === '') continue
            const modelId = model.id.trim()
            if (seen.has(modelId)) continue
            seen.add(modelId)
            const item = {
              id: modelId,
              name: typeof model.name === 'string' && model.name.trim() !== '' ? model.name.trim() : modelId,
            }
            if (typeof model.description === 'string' && model.description.trim() !== '') item.description = model.description.trim()
            const reasoning = normalizeClientReasoning(model.reasoning)
            if (reasoning) item.reasoning = reasoning
            models.push(item)
          }
          if (models.length > 0) {
            catalog.groups.push({
              id,
              name: typeof group.name === 'string' && group.name.trim() !== '' ? group.name.trim() : id,
              models,
            })
          }
        }
      }
      if (Array.isArray(data.failures)) {
        const seenFailures = new Set()
        for (const failure of data.failures) {
          if (!failure || typeof failure !== 'object' || typeof failure.id !== 'string' || failure.id.trim() === '') continue
          const id = failure.id.trim()
          if (seenFailures.has(id)) continue
          seenFailures.add(id)
          catalog.failures.push({
            id,
            name: typeof failure.name === 'string' && failure.name.trim() !== '' ? failure.name.trim() : id,
          })
        }
      }
      return catalog
    }

    function encodeModelOptionValue(selection) {
      if (!selection || typeof selection.provider !== 'string' || typeof selection.model !== 'string') return ''
      return JSON.stringify([selection.provider, selection.model])
    }

    function parseModelOptionValue(value) {
      if (typeof value !== 'string' || value === '') return null
      try {
        const parsed = JSON.parse(value)
        if (Array.isArray(parsed) && parsed.length === 2
          && typeof parsed[0] === 'string' && parsed[0] !== ''
          && typeof parsed[1] === 'string' && parsed[1] !== '') {
          return { provider: parsed[0], model: parsed[1] }
        }
      } catch {
        // Ignore malformed option values and fall back to the default model.
      }
      return null
    }

    function notifyPreferencesChanged() {
      if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function' || typeof Event !== 'function') return
      window.dispatchEvent(new Event(PREFERENCES_EVENT))
    }

    function normalizeStoredModelSelection(value) {
      if (!value || typeof value !== 'object') return null
      if (typeof value.provider !== 'string' || typeof value.model !== 'string') return null
      const provider = value.provider.trim()
      const model = value.model.trim()
      if (provider === '' || model === '') return null
      return { provider, model }
    }

    function readStoredModelSelection() {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return null
        const raw = window.localStorage.getItem(AI_MODEL_STORAGE_KEY)
        return raw ? normalizeStoredModelSelection(JSON.parse(raw)) : null
      } catch {
        return null
      }
    }

    function writeStoredModelSelection(selection) {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return
        if (selection) window.localStorage.setItem(AI_MODEL_STORAGE_KEY, JSON.stringify(selection))
        else window.localStorage.removeItem(AI_MODEL_STORAGE_KEY)
      } catch {
        // The selection remains usable for this page even when storage is unavailable.
        return
      }
      notifyPreferencesChanged()
    }

    function normalizeStoredReasoningEffort(value) {
      if (typeof value !== 'string') return null
      const effort = value.trim()
      if (effort === '' || effort.length > 100) return null
      return effort
    }

    function readStoredReasoningEffort() {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return null
        return normalizeStoredReasoningEffort(window.localStorage.getItem(AI_REASONING_STORAGE_KEY))
      } catch {
        return null
      }
    }

    function writeStoredReasoningEffort(effort) {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return
        const normalized = normalizeStoredReasoningEffort(effort)
        if (normalized) window.localStorage.setItem(AI_REASONING_STORAGE_KEY, normalized)
        else window.localStorage.removeItem(AI_REASONING_STORAGE_KEY)
      } catch {
        // The selection remains usable for this page even when storage is unavailable.
        return
      }
      notifyPreferencesChanged()
    }

    function normalizeWeekLayout(value) {
      return value === 'today-first' || value === 'today-second' || value === 'natural-week'
        ? value
        : DEFAULT_WEEK_LAYOUT
    }

    function readStoredWeekLayout() {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_WEEK_LAYOUT
        return normalizeWeekLayout(window.localStorage.getItem(WEEK_LAYOUT_STORAGE_KEY))
      } catch {
        return DEFAULT_WEEK_LAYOUT
      }
    }

    function writeStoredWeekLayout(value) {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return
        window.localStorage.setItem(WEEK_LAYOUT_STORAGE_KEY, normalizeWeekLayout(value))
      } catch {
        // The layout remains usable for this page even when storage is unavailable.
        return
      }
      notifyPreferencesChanged()
    }

    function weekLayoutDays(anchorDate, weekLayout) {
      const layout = normalizeWeekLayout(weekLayout)
      const start = layout === 'today-first'
        ? anchorDate
        : layout === 'today-second'
          ? addDays(anchorDate, -1)
          : startOfWeek(anchorDate)
      return Array.from({ length: 7 }, (_, index) => addDays(start, index))
    }

    function readStoredExamplesDismissed() {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return false
        return window.localStorage.getItem(AI_EXAMPLES_STORAGE_KEY) === '1'
      } catch {
        return false
      }
    }

    function writeStoredExamplesDismissed(dismissed = true) {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return
        if (dismissed) window.localStorage.setItem(AI_EXAMPLES_STORAGE_KEY, '1')
        else window.localStorage.removeItem(AI_EXAMPLES_STORAGE_KEY)
      } catch {
        // The examples stay hidden in this page even when storage is unavailable.
        return
      }
      notifyPreferencesChanged()
    }

    function findCatalogModel(catalog, selection) {
      if (!catalog || !selection || typeof selection !== 'object'
        || typeof selection.provider !== 'string' || typeof selection.model !== 'string') return null
      for (const group of Array.isArray(catalog.groups) ? catalog.groups : []) {
        if (!group || group.id !== selection.provider) continue
        for (const model of Array.isArray(group.models) ? group.models : []) {
          if (model && model.id === selection.model) {
            return {
              provider: group.id,
              model: model.id,
              name: typeof model.name === 'string' && model.name !== '' ? model.name : model.id,
              description: typeof model.description === 'string' ? model.description : '',
              reasoning: model.reasoning && typeof model.reasoning === 'object' ? model.reasoning : null,
            }
          }
        }
      }
      return null
    }

    function hasModelInCatalog(catalog, selection) {
      return findCatalogModel(catalog, selection) !== null
    }

    function modelDisplayName(catalog, selection) {
      if (!selection || typeof selection.model !== 'string' || selection.model === '') return ''
      const found = findCatalogModel(catalog, selection)
      return found ? found.name : selection.model
    }

    function isPreferredDefaultModel(model) {
      if (!model || typeof model.id !== 'string') return false
      if (model.id.toLowerCase() === DEFAULT_AI_MODEL_ID) return true
      const name = typeof model.name === 'string' ? model.name.toLowerCase() : ''
      return /v4\.1[\s_-]*flash/.test(name) || name.replace(/[\s_-]+/g, '').includes('v4.1flash')
    }

    function defaultCatalogSelection(catalog) {
      if (!catalog || !Array.isArray(catalog.groups)) return null
      const candidates = []
      for (const group of catalog.groups) {
        if (!group || typeof group.id !== 'string' || !Array.isArray(group.models)) continue
        for (const model of group.models) {
          if (isPreferredDefaultModel(model)) candidates.push({ provider: group.id, model: model.id })
        }
      }
      if (candidates.length > 0) {
        if (catalog.default && candidates.some(item =>
          item.provider === catalog.default.provider && item.model === catalog.default.model)) {
          return { ...catalog.default }
        }
        for (const provider of ['deepseek-account', 'deepseek-official', 'deepseek']) {
          const found = candidates.find(item => item.provider === provider)
          if (found) return found
        }
        return candidates[0]
      }
      if (catalog.default) return { ...catalog.default }
      for (const group of catalog.groups) {
        if (group && Array.isArray(group.models) && group.models.length > 0) {
          return { provider: group.id, model: group.models[0].id }
        }
      }
      return null
    }

    function reasoningEfforts(model) {
      return model && model.reasoning && Array.isArray(model.reasoning.efforts) ? model.reasoning.efforts : []
    }

    function resolveClientReasoningEffort(model, requested) {
      const efforts = reasoningEfforts(model)
      if (efforts.length === 0) return ''
      const normalized = normalizeStoredReasoningEffort(requested)
      if (normalized && efforts.some(effort => effort.id === normalized)) return normalized
      if (efforts.some(effort => effort.id === DEFAULT_AI_EFFORT)) return DEFAULT_AI_EFFORT
      const defaultEffort = model.reasoning && typeof model.reasoning.defaultEffort === 'string' ? model.reasoning.defaultEffort : ''
      if (defaultEffort && efforts.some(effort => effort.id === defaultEffort)) return defaultEffort
      if (efforts.some(effort => effort.id === 'off')) return 'off'
      return efforts[0].id
    }

    function reasoningEffortDisplayName(model, effortId) {
      if (typeof effortId !== 'string' || effortId === '') return ''
      const found = reasoningEfforts(model).find(effort => effort.id === effortId)
      return found ? found.name : effortId
    }

    function Icon({ name, size = 16, className }) {
      const paths = ICON_PATHS[name] || []
      return h('svg', {
        xmlns: 'http://www.w3.org/2000/svg',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        className,
      }, paths.map((d, index) => h('path', { key: index, d })))
    }

    function CalendarIcon({ size = 16, active = false }) {
      return h('svg', {
        'data-dsh-panel-entry': PANEL_ID,
        xmlns: 'http://www.w3.org/2000/svg',
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: active ? 1.5 : 1.35,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('rect', { x: 2, y: 3, width: 12, height: 11, rx: 2 }),
      h('path', { d: 'M2 6.5h12M5.25 1.8v2.7M10.75 1.8v2.7' }),
      h('path', { d: 'M5.4 10.5h2M8.6 10.5h2' }))
    }

    function CategoryCreator(props) {
      const { t, isZh, categories, disabled, onCreate, onCancel } = props
      const [name, setName] = useState('')
      const [color, setColor] = useState(() => nextCategoryColor(categories))
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const nameRef = useRef(null)
      const preview = name.trim()

      useEffect(() => {
        nameRef.current?.focus()
      }, [])

      useEffect(() => {
        const onKeyDown = event => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          if (!busy) onCancel()
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
      }, [busy, onCancel])

      const submit = async () => {
        if (busy || disabled) return
        const trimmed = name.replace(/\s+/g, ' ').trim()
        if (trimmed === '') {
          setError(t('请填写分类名称。'))
          nameRef.current?.focus()
          return
        }
        const lowered = trimmed.toLowerCase()
        const list = Array.isArray(categories) ? categories : []
        if (list.some(item => item && typeof item.name === 'string' && item.name.toLowerCase() === lowered)) {
          setError(t('已有同名分类，请换一个名称。'))
          nameRef.current?.focus()
          return
        }
        if (['工作', '学习', '生活', '健康', '其他', 'work', 'study', 'life', 'health', 'other'].includes(lowered)) {
          setError(t('该名称已被内置分类使用，请换一个名称。'))
          nameRef.current?.focus()
          return
        }
        setBusy(true)
        setError('')
        try {
          await onCreate({ name: trimmed, color })
        } catch (failure) {
          setError(t('添加分类失败：{error}', { error: errorDisplay(t, failure, isZh) }))
        } finally {
          setBusy(false)
        }
      }

      return h('div', { className: 'pc-cat-creator', role: 'group', 'aria-labelledby': 'pc-cat-creator-title' },
        h('div', { className: 'pc-cat-creator-head' },
          h('span', { id: 'pc-cat-creator-title', className: 'pc-cat-creator-title' }, t('新建自定义分类')),
          h('span', { className: 'pc-cat-preview', style: { '--pc-cat': color } },
            h('span', { className: 'pc-dot' }),
            h('span', null, preview === '' ? t('预览') : preview))),
        h('label', { className: 'pc-field' },
          h('span', { className: 'pc-label' }, t('分类名称')),
          h('input', {
            ref: nameRef,
            className: 'pc-input',
            type: 'text',
            value: name,
            maxLength: 20,
            placeholder: t('例如：阅读'),
            disabled: busy || disabled,
            'aria-invalid': error ? true : undefined,
            'aria-describedby': error ? 'pc-cat-creator-error' : undefined,
            onChange: event => { setName(event.target.value); if (error) setError('') },
            onKeyDown: event => {
              if (event.key === 'Enter') {
                event.preventDefault()
                void submit()
              }
            },
          })),
        h('div', { className: 'pc-field' },
          h('span', { className: 'pc-label' }, t('标志色')),
          h('div', { className: 'pc-color-row', role: 'group', 'aria-label': t('标志色') },
            CATEGORY_SWATCHES.map(swatch => h('button', {
              key: swatch,
              type: 'button',
              className: 'pc-color-swatch',
              style: { '--pc-swatch': swatch },
              'aria-label': t('使用颜色 {color}', { color: swatch }),
              'aria-pressed': color === swatch,
              disabled: busy || disabled,
              onClick: () => { setColor(swatch); if (error) setError('') },
            })),
            h('label', { className: 'pc-color-custom' },
              h('input', {
                className: 'pc-color-input',
                type: 'color',
                value: color,
                'aria-label': t('自定义标志色'),
                disabled: busy || disabled,
                onChange: event => { setColor(event.target.value); if (error) setError('') },
              }),
              h('span', null, color.toUpperCase())))),
        error ? h('div', {
          id: 'pc-cat-creator-error',
          className: 'pc-error-box',
          role: 'alert',
        }, h(Icon, { name: 'alert', size: 15 }), h('span', null, error)) : null,
        h('div', { className: 'pc-cat-creator-foot' },
          h('button', { type: 'button', className: 'pc-btn pc-btn--sm', disabled: busy, onClick: onCancel }, t('取消')),
          h('button', {
            type: 'button',
            className: 'pc-btn pc-btn--sm pc-btn--primary',
            disabled: busy || disabled,
            onClick: () => { void submit() },
          },
          busy ? h('span', { className: 'pc-spinner pc-spinner--sm' }) : h(Icon, { name: 'plus', size: 14 }),
          busy ? t('添加中…') : t('保存分类'))))
    }

    function EventModal(props) {
      const {
        form, t, localeTag, isZh, saving, error, confirmDelete, focusField,
        categories, hasLegacyOther, onCreateCategory,
        onField, onTimePreset, onClose, onSubmit, onRequestDelete, onCancelDelete, onConfirmDelete,
      } = props
      const modalRef = useRef(null)
      const titleRef = useRef(null)
      const dateRef = useRef(null)
      const startRef = useRef(null)
      const errorRef = useRef(null)
      const keepRef = useRef(null)
      const addCategoryButtonRef = useRef(null)
      const [addingCategory, setAddingCategory] = useState(false)
      const [pendingCategoryFocus, setPendingCategoryFocus] = useState('')
      const editing = form ? form.mode === 'edit' : false
      const fromAI = form ? form.mode === 'create' && Boolean(form.fromAIKey) : false

      useEffect(() => {
        if (!form) return
        if (confirmDelete) {
          keepRef.current?.focus()
          return
        }
        if (focusField === 'title') titleRef.current?.focus()
        else if (focusField === 'date') dateRef.current?.focus()
        else if (focusField === 'times') startRef.current?.focus()
        else if (focusField === 'form') errorRef.current?.focus()
      }, [confirmDelete, focusField, error, form])

      useEffect(() => {
        if (!form) setAddingCategory(false)
      }, [form])

      useEffect(() => {
        if (!pendingCategoryFocus) return
        const modal = modalRef.current
        const target = modal
          ? Array.from(modal.querySelectorAll('[data-pc-category]')).find(element => element.getAttribute('data-pc-category') === pendingCategoryFocus)
          : null
        if (target && typeof target.focus === 'function') target.focus()
        setPendingCategoryFocus('')
      }, [pendingCategoryFocus])

      if (!form) return null

      const busyLabel = confirmDelete ? t('删除中…') : t('保存中…')
      const modalTitle = fromAI ? t('调整并添加日程') : t(editing ? '编辑日程' : '新建日程')
      const errorId = error ? 'pc-form-error' : undefined
      const isAllDay = form.start === '00:00' && form.end === '24:00'
      const isWorkHours = form.start === '09:00' && form.end === '17:00'
      const categoryIds = categoryChoices(categories, form.category, hasLegacyOther === true)

      const onModalKeyDown = event => {
        if (event.key !== 'Tab') return
        const modal = modalRef.current
        if (!modal) return
        const focusable = Array.from(modal.querySelectorAll(
          'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )).filter(element => element.offsetParent !== null)
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        if (event.shiftKey) {
          if (active === first || !modal.contains(active)) {
            event.preventDefault()
            last.focus()
          }
        } else if (active === last || !modal.contains(active)) {
          event.preventDefault()
          first.focus()
        }
      }

      const onCategoryKeyDown = (event, index) => {
        let next = null
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % categoryIds.length
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + categoryIds.length) % categoryIds.length
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = categoryIds.length - 1
        if (next === null) return
        event.preventDefault()
        onField('category', categoryIds[next])
        const radios = event.currentTarget.parentElement?.querySelectorAll('[role="radio"]')
        radios?.[next]?.focus()
      }

      const closeCategoryCreator = () => {
        setAddingCategory(false)
        if (typeof window !== 'undefined') {
          window.requestAnimationFrame(() => {
            if (addCategoryButtonRef.current) addCategoryButtonRef.current.focus()
          })
        }
      }

      const createCategoryAndSelect = async value => {
        const category = await onCreateCategory(value)
        onField('category', category.id)
        setAddingCategory(false)
        setPendingCategoryFocus(category.id)
        return category
      }

      return h('div', { className: 'pc-modal-overlay' },
        h('div', {
          ref: modalRef,
          className: 'pc-modal',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'pc-modal-title',
          onKeyDown: onModalKeyDown,
        },
        h('div', { className: 'pc-modal-head' },
          h('div', null,
            h('h2', { id: 'pc-modal-title', className: 'pc-modal-title' }, modalTitle),
            h('div', { className: 'pc-modal-date' }, formatDateLong(form.date || dateKeyOf(new Date()), localeTag))),
          h('button', {
            type: 'button',
            className: 'pc-icon-btn',
            onClick: onClose,
            disabled: saving,
            'aria-label': t('关闭弹窗'),
            title: t('关闭弹窗'),
          }, h(Icon, { name: 'close', size: 18 }))),
        fromAI ? h('div', { className: 'pc-modal-hint' },
          h(Icon, { name: 'tip', size: 14 }),
          h('span', null, t('保存后会直接加入日历。'))) : null,
        h('form', { className: 'pc-form', onSubmit, noValidate: true },
          h('label', { className: 'pc-field' },
            h('span', { className: 'pc-label' }, t('标题')),
            h('input', {
              ref: titleRef,
              className: 'pc-input',
              type: 'text',
              value: form.title,
              maxLength: 100,
              placeholder: t('例如：项目评审'),
              autoFocus: true,
              disabled: saving,
              'aria-invalid': focusField === 'title' ? true : undefined,
              'aria-describedby': errorId,
              onChange: event => onField('title', event.target.value),
            })),
          h('div', { className: 'pc-form-row' },
            h('label', { className: 'pc-field' },
              h('span', { className: 'pc-label' }, t('日期')),
              h('input', {
                ref: dateRef,
                className: 'pc-input',
                type: 'date',
                value: form.date,
                disabled: saving,
                'aria-invalid': focusField === 'date' || focusField === 'form' ? true : undefined,
                'aria-describedby': errorId,
                onChange: event => onField('date', event.target.value),
              })),
            h('label', { className: 'pc-field' },
              h('span', { className: 'pc-label' }, t('开始')),
              h('select', {
                ref: startRef,
                className: 'pc-select',
                value: form.start,
                disabled: saving,
                'aria-label': t('开始'),
                'aria-invalid': focusField === 'times' || focusField === 'form' ? true : undefined,
                'aria-describedby': errorId,
                onChange: event => onField('start', event.target.value),
              }, buildTimeOptions('start', form.start))),
            h('label', { className: 'pc-field' },
              h('span', { className: 'pc-label' }, t('结束')),
              h('select', {
                className: 'pc-select',
                value: form.end,
                disabled: saving,
                'aria-label': t('结束'),
                'aria-invalid': focusField === 'times' || focusField === 'form' ? true : undefined,
                'aria-describedby': errorId,
                onChange: event => onField('end', event.target.value),
              }, buildTimeOptions('end', form.end)))),
          h('div', { className: 'pc-quick-row' },
            h('span', { className: 'pc-quick-label' }, t('快速选择时间')),
            h('div', { className: 'pc-quick-btns', role: 'group', 'aria-label': t('快速选择时间') },
              h('button', {
                type: 'button',
                className: 'pc-quick-btn',
                disabled: saving,
                'aria-pressed': isAllDay,
                title: t('设为全天 00:00–24:00'),
                onClick: () => onTimePreset('00:00', '24:00'),
              }, h(Icon, { name: 'clock', size: 14 }), h('span', null, t('全天')), h('span', { className: 'pc-quick-range' }, '00:00–24:00')),
              h('button', {
                type: 'button',
                className: 'pc-quick-btn',
                disabled: saving,
                'aria-pressed': isWorkHours,
                title: t('设为工作时间 09:00–17:00'),
                onClick: () => onTimePreset('09:00', '17:00'),
              }, h(Icon, { name: 'clock', size: 14 }), h('span', null, t('工作时间')), h('span', { className: 'pc-quick-range' }, '09:00–17:00')))),
          h('label', { className: cx('pc-allow-toggle', saving && 'pc-allow-toggle--disabled') },
            h('input', {
              type: 'checkbox',
              checked: form.allowConflict === true,
              disabled: saving,
              onChange: event => onField('allowConflict', event.target.checked),
            }),
            h('span', { className: 'pc-allow-copy' },
              h('span', { className: 'pc-allow-title' }, t('允许时间冲突')),
              h('span', { className: 'pc-allow-hint' }, t('开启后，时间重叠时不再弹出冲突提醒。')))),
          h('div', { className: 'pc-field' },
            h('span', { className: 'pc-label' }, t('分类')),
            h('div', { className: 'pc-cat-picker' },
              h('div', { className: 'pc-cat-radios', role: 'radiogroup', 'aria-label': t('分类') },
                categoryIds.map((category, index) => {
                  const tone = categoryTone(category, categories)
                  return h('button', {
                    key: category,
                    type: 'button',
                    role: 'radio',
                    'data-pc-category': category,
                    'aria-checked': form.category === category,
                    tabIndex: form.category === category ? 0 : -1,
                    className: cx('pc-cat-btn', tone.className),
                    style: tone.style,
                    disabled: saving,
                    onClick: () => onField('category', category),
                    onKeyDown: event => onCategoryKeyDown(event, index),
                  }, h('span', { className: 'pc-dot' }), categoryName(category, categories, t))
                })),
              h('button', {
                ref: addCategoryButtonRef,
                type: 'button',
                className: 'pc-cat-btn pc-cat-add',
                'aria-expanded': addingCategory,
                disabled: saving,
                onClick: () => setAddingCategory(open => !open),
              }, h(Icon, { name: 'plus', size: 14 }), t('添加分类'))),
            addingCategory ? h(CategoryCreator, {
              t,
              isZh,
              categories,
              disabled: saving,
              onCreate: createCategoryAndSelect,
              onCancel: closeCategoryCreator,
            }) : null),
          h('label', { className: 'pc-field' },
            h('span', { className: 'pc-label' }, t('备注（可选）')),
            h('textarea', {
              className: 'pc-textarea',
              rows: 3,
              value: form.notes,
              maxLength: 1000,
              placeholder: t('地点、参会人、准备事项…'),
              disabled: saving,
              onChange: event => onField('notes', event.target.value),
            })),
          error ? h('div', {
            ref: errorRef,
            id: 'pc-form-error',
            className: 'pc-error-box',
            role: 'alert',
            tabIndex: -1,
          }, h(Icon, { name: 'alert', size: 15 }), h('span', null, error)) : null,
          confirmDelete ? h('div', { className: 'pc-delete-confirm', role: 'alert' },
            h('div', null, t('确定删除这项日程吗？此操作无法撤销。')),
            h('div', { className: 'pc-delete-confirm-actions' },
              h('button', { ref: keepRef, type: 'button', className: 'pc-btn pc-btn--sm', disabled: saving, onClick: onCancelDelete }, t('保留')),
              h('button', { type: 'button', className: 'pc-btn pc-btn--sm pc-btn--danger', disabled: saving, onClick: onConfirmDelete },
                saving ? h('span', { className: 'pc-spinner pc-spinner--sm' }) : null,
                saving ? busyLabel : t('确认删除')))) : null,
          h('div', { className: 'pc-modal-foot' },
            editing && !confirmDelete ? h('button', {
              type: 'button',
              className: 'pc-btn pc-btn--sm pc-btn--danger-ghost',
              disabled: saving,
              onClick: onRequestDelete,
            }, h(Icon, { name: 'trash', size: 14 }), t('删除日程')) : null,
            h('div', { className: 'pc-modal-foot-right' },
              h('button', { type: 'button', className: 'pc-btn', disabled: saving || confirmDelete, onClick: onClose }, t('取消')),
              h('button', { type: 'submit', className: 'pc-btn pc-btn--primary', disabled: saving || confirmDelete },
                saving && !confirmDelete ? h('span', { className: 'pc-spinner pc-spinner--sm' }) : null,
                saving && !confirmDelete ? t('保存中…') : (fromAI ? t('保存并添加') : t('保存'))))))))
    }

    function CleanupModal(props) {
      const { cutoff, today, count, busy, error, t, onClose, onConfirm } = props
      const modalRef = useRef(null)
      const keepRef = useRef(null)
      const errorRef = useRef(null)

      useEffect(() => {
        if (error) errorRef.current?.focus()
        else if (!busy) keepRef.current?.focus()
      }, [error, busy])

      useEffect(() => {
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            event.preventDefault()
            if (!busy) onClose()
            return
          }
          if (event.key !== 'Tab') return
          const modal = modalRef.current
          if (!modal) return
          const focusable = Array.from(modal.querySelectorAll(
            'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          )).filter(element => element.offsetParent !== null)
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = document.activeElement
          if (event.shiftKey) {
            if (active === first || !modal.contains(active)) {
              event.preventDefault()
              last.focus()
            }
          } else if (active === last || !modal.contains(active)) {
            event.preventDefault()
            first.focus()
          }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [busy, onClose])

      return h('div', { className: 'pc-modal-overlay' },
        h('div', {
          ref: modalRef,
          className: 'pc-modal',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'pc-cleanup-title',
          'aria-describedby': 'pc-cleanup-desc',
        },
        h('div', { className: 'pc-modal-head' },
          h('div', null,
            h('h2', { id: 'pc-cleanup-title', className: 'pc-modal-title' }, t('清理旧日程')),
            h('div', { className: 'pc-modal-date' }, t('早于 {date}', { date: cutoff }))),
          h('button', {
            type: 'button',
            className: 'pc-icon-btn',
            onClick: onClose,
            disabled: busy,
            'aria-label': t('关闭弹窗'),
            title: t('关闭弹窗'),
          }, h(Icon, { name: 'close', size: 18 }))),
        h('div', { className: 'pc-cleanup-body' },
          h('div', { className: 'pc-cleanup-count' },
            h('strong', null, count > 0
              ? t('将删除 {count} 项旧日程', { count })
              : t('没有需要清理的旧日程')),
            h('p', { id: 'pc-cleanup-desc' }, t(
              '按今天（{today}）往前推一个月计算；早于 {cutoff} 的日程会被永久删除，{cutoff} 当天及之后的日程会保留。',
              { today, cutoff },
            ))),
          count > 0 ? h('div', { className: 'pc-modal-hint pc-cleanup-hint' },
            h(Icon, { name: 'alert', size: 15 }),
            h('span', null, t('此操作无法撤销。'))) : null,
          error ? h('div', {
            ref: errorRef,
            id: 'pc-cleanup-error',
            className: 'pc-error-box',
            role: 'alert',
            tabIndex: -1,
          }, h(Icon, { name: 'alert', size: 15 }), h('span', null, error)) : null),
        h('div', { className: 'pc-modal-foot' },
          h('div', { className: 'pc-modal-foot-right' },
            h('button', {
              ref: keepRef,
              type: 'button',
              className: 'pc-btn',
              disabled: busy,
              onClick: onClose,
            }, count === 0 ? t('关闭') : t('保留')),
            h('button', {
              type: 'button',
              className: 'pc-btn pc-btn--danger',
              disabled: busy || count === 0,
              onClick: onConfirm,
            },
            busy ? h('span', { className: 'pc-spinner pc-spinner--sm' }) : h(Icon, { name: 'trash', size: 14 }),
            busy ? t('正在清理…') : (count === 0 ? t('无需清理') : t('清理 {count} 项', { count })))))))
    }

    function ConflictModal(props) {
      const { conflicts, t, localeTag, onCancel, onConfirm } = props
      const modalRef = useRef(null)
      const cancelRef = useRef(null)

      useEffect(() => {
        cancelRef.current?.focus()
      }, [])

      useEffect(() => {
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
            return
          }
          if (event.key !== 'Tab') return
          const modal = modalRef.current
          if (!modal) return
          const focusable = Array.from(modal.querySelectorAll(
            'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          )).filter(element => element.offsetParent !== null)
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = document.activeElement
          if (event.shiftKey) {
            if (active === first || !modal.contains(active)) {
              event.preventDefault()
              last.focus()
            }
          } else if (active === last || !modal.contains(active)) {
            event.preventDefault()
            first.focus()
          }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [onCancel])

      return h('div', { className: 'pc-modal-overlay pc-conflict-overlay' },
        h('div', {
          ref: modalRef,
          className: 'pc-modal pc-conflict-modal',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'pc-conflict-title',
          'aria-describedby': 'pc-conflict-desc',
        },
        h('div', { className: 'pc-modal-head' },
          h('h2', { id: 'pc-conflict-title', className: 'pc-modal-title' }, t('时间冲突确认')),
          h('button', {
            type: 'button',
            className: 'pc-icon-btn',
            onClick: onCancel,
            'aria-label': t('关闭弹窗'),
            title: t('关闭弹窗'),
          }, h(Icon, { name: 'close', size: 18 }))),
        h('div', { className: 'pc-conflict-body' },
          h('p', { id: 'pc-conflict-desc', className: 'pc-conflict-lead' }, t('所选日程与以下已有日程时间重叠，是否仍然保存？')),
          h('ul', { className: 'pc-conflict-list' },
            conflicts.map((item, index) => h('li', {
              key: item.id || `conflict-${index}`,
              className: 'pc-conflict-item',
            },
            h('span', { className: 'pc-conflict-when' }, `${formatShortDate(item.date, localeTag)} ${item.start}–${item.end}`),
            h('span', { className: 'pc-conflict-name' }, item.title)))),
          h('p', { className: 'pc-conflict-tip' }, t('提示：为相关日程开启「允许时间冲突」后，不再弹出此提醒。'))),
        h('div', { className: 'pc-modal-foot' },
          h('div', { className: 'pc-modal-foot-right' },
            h('button', {
              ref: cancelRef,
              type: 'button',
              className: 'pc-btn',
              onClick: onCancel,
            }, t('返回修改')),
            h('button', {
              type: 'button',
              className: 'pc-btn pc-btn--primary',
              onClick: onConfirm,
            }, h(Icon, { name: 'check', size: 14 }), t('仍然保存'))))))
    }

    function CalendarPage(props) {
      const localeService = props.localeService
      const [, setLocaleTick] = useState(0)
      useEffect(() => {
        if (!localeService || typeof localeService.subscribe !== 'function') return undefined
        return localeService.subscribe(() => setLocaleTick(tick => tick + 1))
      }, [localeService])
      const activeLocale = localeService && typeof localeService.getLocale === 'function' ? localeService.getLocale().active : 'zh'
      const isZh = String(activeLocale).toLowerCase().startsWith('zh')
      const localeTag = isZh ? 'zh-CN' : 'en-US'
      const t = localeService && typeof localeService.bind === 'function'
        ? localeService.bind(NS)
        : (key, params) => {
            let template = DICT_ZH[key] || key
            if (!isZh) template = DICT_EN[key] || template
            if (params) template = template.replace(/\{(\w+)\}/g, (match, name) => name in params ? String(params[name]) : match)
            return template
          }

      const [now, setNow] = useState(() => new Date())
      const [view, setView] = useState('week')
      const [anchorDate, setAnchorDate] = useState(() => dateKeyOf(new Date()))
      const [weekLayout, setWeekLayout] = useState(() => readStoredWeekLayout())
      const [events, setEvents] = useState([])
      const [loaded, setLoaded] = useState(false)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [form, setForm] = useState(null)
      const [formError, setFormError] = useState('')
      const [focusField, setFocusField] = useState(null)
      const [saving, setSaving] = useState(false)
      const [confirmDelete, setConfirmDelete] = useState(false)
      const [toast, setToast] = useState('')
      const [modelCatalog, setModelCatalog] = useState(() => normalizeClientModelCatalog(null))
      const [modelLoading, setModelLoading] = useState(true)
      const [modelError, setModelError] = useState(null)
      const [selectedModel, setSelectedModel] = useState(() => readStoredModelSelection())
      const [selectedEffort, setSelectedEffort] = useState(() => readStoredReasoningEffort())
      const [examplesDismissed, setExamplesDismissed] = useState(() => readStoredExamplesDismissed())
      const [aiText, setAiText] = useState('')
      const [aiLoading, setAiLoading] = useState(false)
      const [aiError, setAiError] = useState('')
      const [aiPlan, setAiPlan] = useState(null)
      const [warningsExpanded, setWarningsExpanded] = useState(false)
      const [aiApplying, setAiApplying] = useState(false)
      const [jump, setJump] = useState(() => jumpFieldsOf(anchorDate))
      const [jumpError, setJumpError] = useState('')
      const [jumpInvalidFields, setJumpInvalidFields] = useState([])
      const [cleanupOpen, setCleanupOpen] = useState(false)
      const [cleanupBusy, setCleanupBusy] = useState(false)
      const [cleanupError, setCleanupError] = useState('')
      const [categories, setCategories] = useState([])
      const [conflictPrompt, setConflictPrompt] = useState(null)
      const defaultSelection = defaultCatalogSelection(modelCatalog)
      const effectiveModel = selectedModel && hasModelInCatalog(modelCatalog, selectedModel)
        ? selectedModel
        : (defaultSelection && hasModelInCatalog(modelCatalog, defaultSelection) ? defaultSelection : null)
      const effectiveModelInfo = effectiveModel ? findCatalogModel(modelCatalog, effectiveModel) : null
      const effectiveEffort = resolveClientReasoningEffort(effectiveModelInfo, selectedEffort)

      useEffect(() => {
        const syncPreferences = () => {
          setSelectedModel(readStoredModelSelection())
          setSelectedEffort(readStoredReasoningEffort())
          setWeekLayout(readStoredWeekLayout())
          setExamplesDismissed(readStoredExamplesDismissed())
        }
        window.addEventListener(PREFERENCES_EVENT, syncPreferences)
        window.addEventListener('storage', syncPreferences)
        return () => {
          window.removeEventListener(PREFERENCES_EVENT, syncPreferences)
          window.removeEventListener('storage', syncPreferences)
        }
      }, [])

      const mountedRef = useRef(true)
      const didLoadRef = useRef(false)
      const inFlightRef = useRef(false)
      const loadSeqRef = useRef(0)
      const aiBusyRef = useRef(false)
      const applyingRef = useRef(false)
      const cleanupBusyRef = useRef(false)
      const modelSeqRef = useRef(0)
      const toastTimerRef = useRef(null)
      const scrolledRef = useRef(false)
      const scrollRef = useRef(null)
      const aiAbortRef = useRef(null)
      const lastTriggerRef = useRef(null)
      const newButtonRef = useRef(null)
      const conflictReturnFocusRef = useRef(null)

      const showToast = useCallback(text => {
        setToast(text)
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        toastTimerRef.current = setTimeout(() => { setToast('') }, 3400)
      }, [])

      const rememberTrigger = () => {
        lastTriggerRef.current = typeof document !== 'undefined' ? document.activeElement : null
      }
      const restoreTriggerFocus = () => {
        if (typeof window === 'undefined') return
        window.requestAnimationFrame(() => {
          const trigger = lastTriggerRef.current
          const target = trigger && trigger.isConnected && trigger !== document.body
            ? trigger
            : newButtonRef.current
          if (target && typeof target.focus === 'function') target.focus()
        })
      }
      const openConflictPrompt = (conflicts, context, focusTarget) => {
        conflictReturnFocusRef.current = focusTarget !== undefined
          ? focusTarget
          : (typeof document !== 'undefined' ? document.activeElement : null)
        setConflictPrompt({ conflicts, context })
      }
      const cancelConflictPrompt = () => {
        setConflictPrompt(null)
        if (typeof window === 'undefined') return
        window.requestAnimationFrame(() => {
          const target = conflictReturnFocusRef.current
          if (target && target.isConnected && typeof target.focus === 'function') target.focus()
        })
      }

      const load = useCallback(async (silent, force = false) => {
        if (silent && inFlightRef.current && !force) return
        const loadId = ++loadSeqRef.current
        inFlightRef.current = true
        if (!silent) {
          setLoading(true)
          setLoadError('')
        }
        try {
          const data = await apiRequest('state', { method: 'GET' })
          if (!mountedRef.current || loadId !== loadSeqRef.current) return
          setEvents(Array.isArray(data.events) ? data.events : [])
          setCategories(Array.isArray(data.categories) ? data.categories : [])
          setLoaded(true)
          didLoadRef.current = true
          setLoadError('')
        } catch (error) {
          if (!mountedRef.current || loadId !== loadSeqRef.current) return
          if (!silent || !didLoadRef.current) {
            setLoadError(errorMessage(error))
            setLoaded(true)
          }
        } finally {
          if (loadId === loadSeqRef.current) {
            inFlightRef.current = false
            if (mountedRef.current) setLoading(false)
          }
        }
      }, [])

      const loadModels = useCallback(async () => {
        const seq = ++modelSeqRef.current
        setModelLoading(true)
        try {
          const data = await apiRequest('models', { method: 'GET' })
          if (!mountedRef.current || seq !== modelSeqRef.current) return
          const catalog = normalizeClientModelCatalog(data)
          setModelCatalog(catalog)
          setModelError(null)
          setSelectedModel(current => {
            if (current && !hasModelInCatalog(catalog, current)) {
              writeStoredModelSelection(null)
              return null
            }
            return current
          })
        } catch (error) {
          if (!mountedRef.current || seq !== modelSeqRef.current) return
          setModelError(error)
        } finally {
          if (seq === modelSeqRef.current && mountedRef.current) setModelLoading(false)
        }
      }, [])

      useEffect(() => {
        mountedRef.current = true
        void load(false)
        void loadModels()
        const clock = setInterval(() => setNow(new Date()), 30000)
        const poll = setInterval(() => {
          if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void load(true)
        }, 25000)
        const onWake = () => {
          if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
            setNow(new Date())
            void load(true)
            void loadModels()
          }
        }
        window.addEventListener('focus', onWake)
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onWake)
        return () => {
          mountedRef.current = false
          clearInterval(clock)
          clearInterval(poll)
          window.removeEventListener('focus', onWake)
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onWake)
        }
      }, [load, loadModels])

      useEffect(() => () => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        if (aiAbortRef.current) aiAbortRef.current.abort()
      }, [])

      useEffect(() => {
        setJump(jumpFieldsOf(anchorDate))
        setJumpError('')
        setJumpInvalidFields([])
      }, [anchorDate])

      const todayKey = dateKeyOf(now)
      const cleanupCutoff = useMemo(() => oneMonthBefore(todayKey), [todayKey])
      const oldEventCount = useMemo(
        () => events.filter(event => event.date < cleanupCutoff).length,
        [events, cleanupCutoff],
      )
      const days = useMemo(() => {
        if (view === 'week') {
          return weekLayoutDays(anchorDate, weekLayout)
        }
        if (view === 'month') return monthGridKeys(anchorDate)
        return [anchorDate]
      }, [anchorDate, view, weekLayout])
      const gridStart = days[0]
      const gridEnd = days[days.length - 1]
      const rangeStart = view === 'month' ? startOfMonthKey(anchorDate) : gridStart
      const rangeEnd = view === 'month' ? endOfMonthKey(anchorDate) : gridEnd
      const calendarEvents = useMemo(
        () => events.filter(event => event.date >= gridStart && event.date <= gridEnd),
        [events, gridStart, gridEnd],
      )
      const visibleEvents = useMemo(
        () => view === 'month'
          ? events.filter(event => event.date >= rangeStart && event.date <= rangeEnd)
          : calendarEvents,
        [view, events, rangeStart, rangeEnd, calendarEvents],
      )
      const eventsByDate = useMemo(() => {
        const map = new Map()
        for (const event of calendarEvents) {
          if (!map.has(event.date)) map.set(event.date, [])
          map.get(event.date).push(event)
        }
        return map
      }, [calendarEvents])
      const agendaEvents = useMemo(
        () => sortDayEvents(events.filter(event => event.date === anchorDate)),
        [events, anchorDate],
      )

      useEffect(() => {
        if (view === 'month') {
          scrolledRef.current = false
          return
        }
        if (!loaded || scrolledRef.current) return
        const element = scrollRef.current
        if (!element) return
        const current = new Date()
        const minutes = current.getHours() * 60 + current.getMinutes()
        const maxTop = Math.max(0, element.scrollHeight - element.clientHeight)
        const desiredTop = Math.max(0, (Math.floor(minutes / 60) - 1) * HOUR_HEIGHT - 12)
        const cappedTop = Math.min(desiredTop, maxTop)
        const alignedHour = Math.floor((cappedTop + 12) / HOUR_HEIGHT)
        element.scrollTop = Math.max(0, alignedHour * HOUR_HEIGHT - 12)
        scrolledRef.current = true
      }, [loaded, view])

      const rangeLabel = view === 'week'
        ? formatRangeLabel(rangeStart, rangeEnd, localeTag)
        : view === 'month'
          ? formatMonthYear(anchorDate, localeTag)
          : formatDateLong(anchorDate, localeTag)
      const monthYearLabel = formatMonthYear(anchorDate, localeTag)
      const offsetMinutes = -now.getTimezoneOffset()
      const offsetLabel = `GMT${offsetMinutes >= 0 ? '+' : '-'}${Math.floor(Math.abs(offsetMinutes) / 60)}${Math.abs(offsetMinutes) % 60 ? `:${pad2(Math.abs(offsetMinutes) % 60)}` : ''}`

      const openCreateAt = (date, start, end) => {
        rememberTrigger()
        setForm({
          mode: 'create',
          id: null,
          title: '',
          date: date || anchorDate,
          start: start || '09:00',
          end: end || '10:00',
          category: 'work',
          notes: '',
          allowConflict: false,
          fromAIKey: null,
        })
        setFormError('')
        setFocusField(null)
        setConfirmDelete(false)
        setConflictPrompt(null)
      }
      const openCreateForDate = date => {
        setAnchorDate(date)
        openCreateAt(date, '09:00', '10:00')
      }
      const openCreateForSlot = (date, hour) => {
        setAnchorDate(date)
        openCreateAt(date, `${pad2(hour)}:00`, minToTime(Math.min(DAY_MINUTES, (hour + 1) * 60)))
      }
      const openEditEvent = event => {
        setAnchorDate(event.date)
        rememberTrigger()
        setForm({
          mode: 'edit',
          id: event.id,
          title: event.title,
          date: event.date,
          start: event.start,
          end: event.end,
          category: event.category || 'other',
          notes: event.notes || '',
          allowConflict: event.allowConflict === true,
          fromAIKey: null,
        })
        setFormError('')
        setFocusField(null)
        setConfirmDelete(false)
        setConflictPrompt(null)
      }
      const openProposal = proposal => {
        rememberTrigger()
        setForm({
          mode: 'create',
          id: null,
          title: proposal.title,
          date: proposal.date,
          start: proposal.start,
          end: proposal.end,
          category: proposal.category || 'other',
          notes: proposal.notes || '',
          allowConflict: proposal.allowConflict === true,
          fromAIKey: proposal._key,
        })
        setFormError('')
        setFocusField(null)
        setConfirmDelete(false)
        setConflictPrompt(null)
      }
      const closeForm = () => {
        if (saving) return
        setForm(null)
        setFormError('')
        setFocusField(null)
        setConfirmDelete(false)
        restoreTriggerFocus()
      }
      const updateField = (field, value) => {
        setForm(current => {
          if (!current) return current
          const next = { ...current, [field]: value }
          if (field === 'start') {
            const start = timeToMin(value)
            const end = timeToMin(current.end)
            if (start !== null && end !== null && end <= start) next.end = minToTime(Math.min(DAY_MINUTES, start + 60))
          }
          return next
        })
        if (formError) setFormError('')
        if (focusField) setFocusField(null)
      }
      const applyTimePreset = (start, end) => {
        setForm(current => current ? { ...current, start, end } : current)
        if (formError) setFormError('')
        if (focusField) setFocusField(null)
      }
      const changeJumpField = (field, value) => {
        const limit = field === 'year' ? 4 : 2
        setJump(current => ({ ...current, [field]: String(value).replace(/\D/g, '').slice(0, limit) }))
        if (jumpError) {
          setJumpError('')
          setJumpInvalidFields([])
        }
      }
      const goToDate = key => {
        setJump(jumpFieldsOf(key))
        setJumpError('')
        setJumpInvalidFields([])
        setAnchorDate(key)
      }
      const focusJumpField = field => {
        if (typeof document === 'undefined') return
        const input = document.getElementById(`pc-jump-${field}`)
        if (input && typeof input.focus === 'function') input.focus()
      }
      const submitJump = event => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        const year = jump.year.trim()
        const month = jump.month.trim()
        const day = jump.day.trim()
        const missing = []
        if (!/^\d{4}$/.test(year)) missing.push('year')
        if (!/^\d{1,2}$/.test(month)) missing.push('month')
        if (!/^\d{1,2}$/.test(day)) missing.push('day')
        if (missing.length > 0) {
          setJumpError(t('请输入完整的年、月、日。'))
          setJumpInvalidFields(missing)
          focusJumpField(missing[0])
          return
        }
        const yearValue = Number(year)
        const monthValue = Number(month)
        const dayValue = Number(day)
        const invalid = []
        if (yearValue < 1970 || yearValue > 9999) invalid.push('year')
        if (monthValue < 1 || monthValue > 12) invalid.push('month')
        if (dayValue < 1 || dayValue > 31) invalid.push('day')
        let key = ''
        if (invalid.length === 0) {
          key = dateKeyFromJumpFields(year, month, day)
          if (key === '') invalid.push('day')
        }
        if (key === '') {
          setJumpError(t('请输入有效的年月日。'))
          setJumpInvalidFields(invalid)
          focusJumpField(invalid[0] || 'day')
          return
        }
        goToDate(key)
      }
      const openCleanup = () => {
        if (cleanupBusyRef.current || applyingRef.current || loading) return
        rememberTrigger()
        setCleanupError('')
        setCleanupOpen(true)
      }
      const closeCleanup = () => {
        if (cleanupBusyRef.current) return
        setCleanupOpen(false)
        setCleanupError('')
        restoreTriggerFocus()
      }

      async function confirmCleanup() {
        if (cleanupBusyRef.current || applyingRef.current || oldEventCount === 0) return
        cleanupBusyRef.current = true
        setCleanupBusy(true)
        setCleanupError('')
        try {
          const data = await apiRequest('action', {
            method: 'POST',
            body: JSON.stringify({ action: 'cleanupOld', today: todayKey }),
          })
          const cutoff = typeof data.cutoff === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.cutoff)
            ? data.cutoff
            : cleanupCutoff
          const deleted = Number.isFinite(Number(data.deleted)) ? Number(data.deleted) : oldEventCount
          const remaining = events.filter(item => item.date >= cutoff)
          setEvents(remaining)
          setAiPlan(plan => {
            if (!plan) return plan
            return {
              ...plan,
              events: plan.events.map(item => {
                const duplicate = remaining.some(event =>
                  event.date === item.date && event.start === item.start
                  && event.end === item.end && event.title === item.title)
                const conflicts = duplicate ? [] : blockingConflictsFor(item, remaining)
                return { ...item, duplicate, conflicts, _selected: duplicate ? false : item._selected }
              }),
            }
          })
          if (anchorDate < cutoff) setAnchorDate(todayKey)
          setCleanupOpen(false)
          setCleanupError('')
          showToast(deleted > 0
            ? t('已清理 {count} 项旧日程', { count: deleted })
            : t('没有需要清理的旧日程'))
          restoreTriggerFocus()
          if (mountedRef.current) void load(true, true)
        } catch (error) {
          setCleanupError(t('清理失败：{error}', { error: errorDisplay(t, error, isZh) }))
        } finally {
          cleanupBusyRef.current = false
          setCleanupBusy(false)
        }
      }

      const removeProposal = key => {
        setAiPlan(plan => {
          if (!plan) return plan
          const remaining = plan.events.filter(item => item._key !== key)
          return remaining.length > 0 ? { ...plan, events: remaining } : null
        })
      }
      const toggleProposal = key => {
        setAiPlan(plan => {
          if (!plan) return plan
          return {
            ...plan,
            events: plan.events.map(item => item._key === key ? { ...item, _selected: !item._selected } : item),
          }
        })
      }

      useEffect(() => {
        if (!form) return undefined
        const onKey = event => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          if (conflictPrompt) return
          if (saving) return
          if (confirmDelete) {
            setConfirmDelete(false)
            setFocusField('title')
          }
          else {
            setForm(null)
            setFormError('')
            setFocusField(null)
            setConfirmDelete(false)
            restoreTriggerFocus()
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [form, saving, confirmDelete, conflictPrompt])

      async function submitForm(event, confirmed = false) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        if (!form || saving || confirmDelete) return
        const title = form.title.trim()
        if (title === '') {
          setFormError(t('请填写日程标题。'))
          setFocusField('title')
          return
        }
        if (!form.date || !/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
          setFormError(t('请选择日期。'))
          setFocusField('date')
          return
        }
        const startMinutes = timeToMin(form.start)
        const endMinutes = timeToMin(form.end)
        if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
          setFormError(t('结束时间必须晚于开始时间。'))
          setFocusField('times')
          return
        }
        const submitFocus = typeof document !== 'undefined' ? document.activeElement : null
        setSaving(true)
        setFormError('')
        setFocusField(null)
        const patch = {
          title,
          date: form.date,
          start: form.start,
          end: form.end,
          category: form.category,
          notes: form.notes,
          allowConflict: form.allowConflict === true,
        }
        try {
          if (form.mode === 'edit') {
            const data = await apiRequest('action', {
              method: 'POST',
              body: JSON.stringify({
                action: 'update',
                id: form.id,
                patch,
                ...(confirmed ? { confirmConflict: true } : {}),
              }),
            })
            setEvents(previous => previous.map(item => item.id === data.event.id ? data.event : item))
            showToast(t('已更新日程'))
          } else {
            const data = await apiRequest('action', {
              method: 'POST',
              body: JSON.stringify({
                action: 'create',
                event: patch,
                ...(confirmed ? { confirmConflict: true } : {}),
              }),
            })
            setEvents(previous => [...previous, data.event])
            if (form.fromAIKey) removeProposal(form.fromAIKey)
            showToast(t('已保存日程'))
          }
          setAnchorDate(form.date)
          setForm(null)
          setFormError('')
          setFocusField(null)
          setConfirmDelete(false)
          restoreTriggerFocus()
        } catch (error) {
          if (error && error.code === 'TIME_CONFLICT' && Array.isArray(error.conflicts) && error.conflicts.length > 0) {
            openConflictPrompt(error.conflicts, 'form', submitFocus)
          } else {
            setFormError(t('保存失败：{error}', { error: errorDisplay(t, error, isZh) }))
            setFocusField('form')
          }
        } finally {
          setSaving(false)
        }
      }

      async function confirmRemoveEvent() {
        if (!form || saving || form.mode !== 'edit') return
        setSaving(true)
        setFormError('')
        setFocusField(null)
        try {
          await apiRequest('action', {
            method: 'POST',
            body: JSON.stringify({ action: 'delete', id: form.id }),
          })
          setEvents(previous => previous.filter(item => item.id !== form.id))
          setForm(null)
          setFormError('')
          setFocusField(null)
          setConfirmDelete(false)
          restoreTriggerFocus()
          showToast(t('已删除日程'))
        } catch (error) {
          setFormError(t('删除失败：{error}', { error: errorDisplay(t, error, isZh) }))
          setConfirmDelete(false)
          setFocusField('form')
        } finally {
          setSaving(false)
        }
      }

      async function runAiPlan() {
        if (aiBusyRef.current) return
        const text = aiText.trim()
        if (text === '') {
          setAiError(t('请先描述你的安排。'))
          setExamplesDismissed(false)
          writeStoredExamplesDismissed(false)
          return
        }
        setExamplesDismissed(true)
        writeStoredExamplesDismissed()
        aiBusyRef.current = true
        setAiLoading(true)
        setAiError('')
        const controller = new AbortController()
        aiAbortRef.current = controller
        try {
          const current = new Date()
          setNow(current)
          const data = await apiRequest('action', {
            method: 'POST',
            signal: controller.signal,
            body: JSON.stringify({
              action: 'aiPlan',
              text,
              referenceDate: anchorDate,
              today: dateKeyOf(current),
              nowText: current.toLocaleString('zh-CN', { hour12: false }),
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              offsetMinutes: current.getTimezoneOffset(),
              ...(effectiveModel ? { model: effectiveModel } : {}),
              ...(effectiveEffort ? { reasoningEffort: effectiveEffort } : {}),
            }),
          })
          if (controller.signal.aborted) return
          const stamp = Date.now()
          setAiPlan({
            summary: typeof data.summary === 'string' ? data.summary : '',
            warnings: Array.isArray(data.warnings) ? data.warnings : [],
            meta: data.meta || null,
            events: Array.isArray(data.events)
              ? data.events.map((item, index) => ({
                  ...item,
                  _key: `${stamp}-${index}`,
                  _selected: !item.duplicate,
                  conflicts: Array.isArray(item.conflicts) ? item.conflicts : [],
                  duplicate: item.duplicate === true,
                }))
              : [],
          })
          setWarningsExpanded(false)
        } catch (error) {
          if (controller.signal.aborted || (error && error.name === 'AbortError')) setAiError('')
          else {
            setAiError(errorDisplay(t, error, isZh))
            if (error && (error.code === 'AI_MODEL_UNAVAILABLE' || error.code === 'AI_REASONING_EFFORT_UNAVAILABLE')) void loadModels()
          }
        } finally {
          if (aiAbortRef.current === controller) aiAbortRef.current = null
          aiBusyRef.current = false
          setAiLoading(false)
        }
      }

      function cancelAiPlan() {
        if (aiAbortRef.current) aiAbortRef.current.abort()
      }

      async function applySelected(confirmed = false) {
        if (!aiPlan || applyingRef.current || aiLoading || cleanupBusyRef.current || cleanupOpen) return
        const chosen = aiPlan.events.filter(item => item._selected)
        if (chosen.length === 0) {
          setAiError(t('请至少选择一项建议。'))
          return
        }
        const applyFocus = typeof document !== 'undefined' ? document.activeElement : null
        applyingRef.current = true
        setAiApplying(true)
        setAiError('')
        try {
          const data = await apiRequest('action', {
            method: 'POST',
            body: JSON.stringify({
              action: 'createMany',
              events: chosen.map(item => ({
                title: item.title,
                date: item.date,
                start: item.start,
                end: item.end,
                category: item.category,
                notes: item.notes || '',
                allowConflict: item.allowConflict === true,
              })),
              ...(confirmed ? { confirmConflict: true } : {}),
            }),
          })
          const addedEvents = Array.isArray(data.added) ? data.added : []
          if (addedEvents.length > 0) setEvents(previous => [...previous, ...addedEvents])
          const chosenKeys = new Set(chosen.map(item => item._key))
          const nextEvents = [...events, ...addedEvents]
          setAiPlan(plan => {
            if (!plan) return null
            const remaining = plan.events.filter(item => !chosenKeys.has(item._key))
            if (remaining.length === 0) return null
            const recomputed = remaining.map(item => {
              const duplicate = nextEvents.some(event =>
                event.date === item.date && event.start === item.start
                && event.end === item.end && event.title === item.title)
              const conflicts = duplicate ? [] : blockingConflictsFor(item, nextEvents)
              return { ...item, conflicts, duplicate, _selected: duplicate ? false : item._selected }
            })
            return {
              ...plan,
              summary: t('还有 {count} 项建议待确认', { count: recomputed.length }),
              warnings: [],
              events: recomputed,
            }
          })
          setWarningsExpanded(false)
          setNow(new Date())
          setAnchorDate(chosen[0].date)
          const skipped = Number(data.skipped || 0)
          showToast(
            t('已添加 {added} 项日程', { added: addedEvents.length })
            + (skipped > 0 ? t('，跳过 {skipped} 项重复日程', { skipped }) : ''),
          )
        } catch (error) {
          if (error && error.code === 'TIME_CONFLICT' && Array.isArray(error.conflicts) && error.conflicts.length > 0) {
            openConflictPrompt(error.conflicts, 'ai', applyFocus)
          } else {
            setAiError(errorDisplay(t, error, isZh))
          }
        } finally {
          applyingRef.current = false
          setAiApplying(false)
        }
      }

      function confirmConflictPrompt() {
        const pending = conflictPrompt
        if (!pending) return
        setConflictPrompt(null)
        if (pending.context === 'ai') void applySelected(true)
        else void submitForm(null, true)
      }

      async function createCategory(input) {
        const data = await apiRequest('action', {
          method: 'POST',
          body: JSON.stringify({ action: 'createCategory', category: input }),
        })
        const category = data && data.category
        if (!category || typeof category.id !== 'string') throw new Error('创建分类响应无效')
        setCategories(previous => previous.some(item => item.id === category.id) ? previous : [...previous, category])
        showToast(t('已添加分类“{name}”', { name: category.name }))
        return category
      }

      function renderModal() {
        return h(EventModal, {
          form,
          t,
          localeTag,
          isZh,
          saving,
          error: formError,
          confirmDelete,
          focusField,
          categories,
          hasLegacyOther: Boolean(form && form.mode === 'edit'
            && events.some(item => item.id === form.id && item.category === 'other')),
          onCreateCategory: createCategory,
          onField: updateField,
          onTimePreset: applyTimePreset,
          onClose: closeForm,
          onSubmit: submitForm,
          onRequestDelete: () => { if (!saving) { setFormError(''); setFocusField(null); setConfirmDelete(true) } },
          onCancelDelete: () => { if (!saving) { setConfirmDelete(false); setFocusField('title') } },
          onConfirmDelete: confirmRemoveEvent,
        })
      }

      function renderConflictModal() {
        if (!conflictPrompt) return null
        return h(ConflictModal, {
          conflicts: conflictPrompt.conflicts,
          t,
          localeTag,
          onCancel: cancelConflictPrompt,
          onConfirm: confirmConflictPrompt,
        })
      }

      function renderMonthCalendar() {
        const monthPrefix = anchorDate.slice(0, 7)
        const weekdays = Array.from({ length: 7 }, (_, index) =>
          addDays(startOfWeek(startOfMonthKey(anchorDate)), index))
        const weeks = []
        for (let index = 0; index < days.length; index += 7) weeks.push(days.slice(index, index + 7))
        return h('div', { className: 'pc-month-scroll' },
          h('div', { className: 'pc-month', role: 'grid', 'aria-label': t('月视图') },
            h('div', { className: 'pc-month-weekdays', role: 'row' },
              weekdays.map(day => h('div', {
                key: day,
                className: 'pc-month-weekday',
                role: 'columnheader',
              }, weekdayShort(day, localeTag)))),
            ...weeks.map((week, weekIndex) => h('div', {
              key: `month-week-${weekIndex}`,
              className: 'pc-month-week',
              role: 'row',
            },
            week.map(day => {
              const dayEvents = sortDayEvents(eventsByDate.get(day) || [])
              const isToday = day === todayKey
              const selected = day === anchorDate
              const outside = day.slice(0, 7) !== monthPrefix
              const shown = dayEvents.slice(0, 3)
              const more = dayEvents.length - shown.length
              return h('div', {
                key: day,
                className: cx(
                  'pc-month-cell',
                  outside && 'pc-month-cell--outside',
                  selected && 'pc-month-cell--selected',
                  isToday && 'pc-month-cell--today',
                ),
                role: 'gridcell',
                'aria-selected': selected,
                'aria-current': isToday ? 'date' : undefined,
                onClick: () => goToDate(day),
              },
              h('div', { className: 'pc-month-cell-head' },
                h('button', {
                  type: 'button',
                  className: 'pc-month-day',
                  'aria-label': `${formatDateLong(day, localeTag)}，${t('共 {count} 项', { count: dayEvents.length })}${isToday ? `，${t('今天')}` : ''}`,
                  'aria-pressed': selected,
                  onClick: event => { event.stopPropagation(); goToDate(day) },
                }, h('span', { className: 'pc-month-daynum' }, String(parseDateKey(day).getDate()))),
                dayEvents.length > 0
                  ? h('span', { className: 'pc-month-count', 'aria-hidden': true }, String(dayEvents.length))
                  : null),
              shown.length > 0 ? h('div', { className: 'pc-month-events' },
                shown.map(event => {
                  const tone = categoryTone(event.category, categories)
                  const allowConflict = event.allowConflict === true
                  return h('button', {
                    key: event.id,
                    type: 'button',
                    className: cx('pc-month-event', tone.className, allowConflict && 'pc-month-event--allow-conflict'),
                    style: tone.style,
                    title: `${event.start}–${event.end} ${event.title}${allowConflict ? ` · ${t('允许时间冲突')}` : ''}`,
                    'aria-label': `${event.title}，${formatShortDate(event.date, localeTag)} ${event.start}–${event.end}${allowConflict ? `，${t('允许时间冲突')}` : ''}`,
                    onClick: clickEvent => { clickEvent.stopPropagation(); openEditEvent(event) },
                  },
                  h('span', { className: 'pc-month-event-time' }, `${event.start}–${event.end}`),
                  h('span', { className: 'pc-month-event-title' }, event.title))
                })) : null,
              more > 0 ? h('button', {
                type: 'button',
                className: 'pc-month-more',
                'aria-label': t('还有 {count} 项，查看 {date} 的全部日程', {
                  count: more,
                  date: formatDateLong(day, localeTag),
                }),
                onClick: clickEvent => { clickEvent.stopPropagation(); goToDate(day) },
              }, t('还有 {count} 项', { count: more })) : null)
            })))))
      }

      function renderCalendar() {
        const showInitialOverlay = loading && !loaded
        const showErrorOverlay = loaded && loadError !== '' && events.length === 0
        const legendIds = BASE_CATEGORIES.concat(categories.map(item => item && item.id).filter(Boolean))
        const legendKnown = new Set(legendIds)
        if (events.some(event => !legendKnown.has(event.category))) legendIds.push('other')
        const meta = h('div', { className: 'pc-cal-meta' },
          h('div', { className: 'pc-legend' },
            legendIds.map(category => {
              const tone = categoryTone(category, categories)
              return h('span', { key: category, className: cx('pc-legend-item', tone.className), style: tone.style },
                h('span', { className: 'pc-dot' }), categoryName(category, categories, t))
            })),
          h('div', { className: 'pc-cal-tools' },
            h('span', { className: 'pc-cal-hint' }, view === 'month'
              ? t('月视图 · 点击日期查看当天安排')
              : t('24 小时时间轴 · 点击空白时段可快速新建')),
            h('button', {
              type: 'button',
              className: 'pc-icon-btn',
              onClick: () => { void load(false) },
              disabled: loading,
              title: t('刷新日程'),
              'aria-label': t('刷新日程'),
            }, loading ? h('span', { className: 'pc-spinner pc-spinner--sm' }) : h(Icon, { name: 'refresh', size: 15 }))))
        const banner = loadError !== '' && events.length > 0
          ? h('div', { className: 'pc-load-banner', role: 'alert' },
              h(Icon, { name: 'alert', size: 14 }),
              h('span', null, t('无法刷新日程：{error}', { error: loadError })),
              h('button', { type: 'button', className: 'pc-btn pc-btn--sm pc-btn--ghost', onClick: () => { void load(false) } }, t('重试')))
          : null
        const overlays = [
          showInitialOverlay ? h('div', { className: 'pc-cal-overlay', role: 'status' },
            h('span', { className: 'pc-spinner' }),
            h('span', null, t('正在加载你的日程…'))) : null,
          showErrorOverlay ? h('div', { className: 'pc-cal-overlay', role: 'alert' },
            h('span', { className: 'pc-cal-overlay-icon' }, h(Icon, { name: 'alert', size: 22 })),
            h('strong', null, t('无法加载日程：{error}', { error: loadError })),
            h('button', { type: 'button', className: 'pc-btn pc-btn--primary', onClick: () => { void load(false) } }, t('重试'))) : null,
        ].filter(Boolean)
        if (view === 'month') {
          return h('div', { className: 'pc-calendar-card' }, meta, banner, renderMonthCalendar(), ...overlays)
        }
        const gridStyle = {
          gridTemplateColumns: view === 'week' ? '58px repeat(7, minmax(0, 1fr))' : '64px minmax(0, 1fr)',
        }
        const headerCells = [
          h('div', { key: 'corner', className: 'pc-corner' }, offsetLabel),
          ...days.map(day => {
            const count = (eventsByDate.get(day) || []).length
            const isToday = day === todayKey
            return h('button', {
              key: day,
              type: 'button',
              className: cx(
                'pc-day-head',
                day === anchorDate && 'pc-day-head--selected',
                isToday && 'pc-day-head--today',
              ),
              'aria-pressed': day === anchorDate,
              'aria-label': `${formatDateLong(day, localeTag)}，${t('共 {count} 项', { count })}`,
              onClick: () => goToDate(day),
            },
            h('span', { className: 'pc-day-weekday' }, weekdayShort(day, localeTag)),
            h('span', { className: 'pc-day-num-row' },
              h('span', { className: 'pc-day-num' }, String(parseDateKey(day).getDate())),
              count > 0 ? h('span', { className: 'pc-day-count' }, String(count)) : null),
            h('span', { className: 'pc-day-sub' }, isToday ? t('今天') : ''))
          }),
        ]
        const timeColumn = h('div', { key: 'times', className: 'pc-time-col' },
          Array.from({ length: 24 }, (_, hour) =>
            h('div', { key: hour, className: 'pc-time-cell' }, h('span', null, `${pad2(hour)}:00`))))
        const dayColumns = days.map(day => {
          const dayEvents = eventsByDate.get(day) || []
          const laidOut = layoutDay(dayEvents)
          const cells = Array.from({ length: 24 }, (_, hour) =>
            h('div', {
              key: `slot-${hour}`,
              className: 'pc-hour-cell',
              'aria-hidden': true,
              onClick: () => openCreateForSlot(day, hour),
            }))
          const eventNodes = laidOut.map(item => {
            const event = item.event
            const top = (item.start / 60) * HOUR_HEIGHT
            const height = Math.max(18, ((item.end - item.start) / 60) * HOUR_HEIGHT - 2)
            const left = `calc(${(item.column / item.columns) * 100}% + 4px)`
            const width = `calc(${100 / item.columns}% - ${item.columns > 1 ? 6 : 8}px)`
            const eventNotes = typeof event.notes === 'string' ? event.notes.trim() : ''
            const hasNotes = eventNotes !== ''
            const showNotes = hasNotes && height >= 30
            const compact = height < 38 || (hasNotes && height < 66)
            const tone = categoryTone(event.category, categories)
            const allowConflict = event.allowConflict === true
            return h('button', {
              key: event.id,
              type: 'button',
              className: cx(
                'pc-event',
                tone.className,
                compact && 'pc-event--tiny',
                showNotes && 'pc-event--with-notes',
                showNotes && height < 100 && 'pc-event--short-title',
                showNotes && height >= 120 && 'pc-event--long-notes',
                allowConflict && 'pc-event--allow-conflict',
              ),
              style: { ...tone.style, top: `${top}px`, left, width, height: `${height}px` },
              title: `${event.start}–${event.end} ${event.title}${hasNotes ? ` · ${eventNotes}` : ''}${allowConflict ? ` · ${t('允许时间冲突')}` : ''}`,
              'aria-label': `${event.title}，${formatShortDate(event.date, localeTag)} ${event.start}–${event.end}${hasNotes ? `，${eventNotes}` : ''}${allowConflict ? `，${t('允许时间冲突')}` : ''}`,
              onClick: () => openEditEvent(event),
            },
            h('span', { className: 'pc-event-time' }, `${event.start}–${event.end}`),
            h('span', { className: 'pc-event-title' }, event.title),
            hasNotes ? h('span', { className: 'pc-event-notes' }, eventNotes) : null)
          })
          const nowLine = day === todayKey
            ? h('div', {
                className: 'pc-now-line',
                style: { top: `${((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR_HEIGHT}px` },
                title: t('当前时间'),
                'aria-hidden': true,
              }, h('span', { className: 'pc-now-dot' }))
            : null
          return h('div', {
            key: day,
            className: cx('pc-day-col', day === anchorDate && 'pc-day-col--selected'),
          }, cells, nowLine, eventNodes)
        })
        return h('div', { className: 'pc-calendar-card' },
          meta,
          banner,
          h('div', { className: 'pc-grid-scroll', ref: scrollRef },
            h('div', { className: cx('pc-grid', view === 'day' && 'pc-grid--day'), style: gridStyle },
              headerCells,
              timeColumn,
              dayColumns)),
          ...overlays)
      }

      function renderAiPanel() {
        const examples = [
          t('明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身 1 小时'),
          t('下周一至周五每天上午 9 点专注学习 2 小时，中午 12:30 午餐'),
          t('后天下午 3 点牙医，提前一小时准备出门，晚上 8 点和朋友吃饭'),
        ]
        const proposals = aiPlan ? aiPlan.events : []
        const selectedCount = proposals.filter(item => item._selected).length
        const warningItems = aiPlan ? aiPlan.warnings : []
        const visibleWarnings = warningsExpanded ? warningItems : warningItems.slice(0, 3)
        const planBusy = aiLoading || aiApplying || cleanupOpen
        const planError = aiPlan && aiError ? aiError : ''
        const generationError = !aiPlan && aiError ? aiError : ''
        return h('section', { className: 'pc-panel', 'aria-label': t('AI 智能排程') },
          h('div', { className: 'pc-panel-head' },
            h('div', { className: 'pc-panel-title-wrap' },
              h('span', { className: 'pc-panel-icon' }, h(Icon, { name: 'sparkles', size: 17 })),
              h('div', null,
                h('h2', { className: 'pc-panel-title' }, t('AI 智能排程')),
                h('p', { className: 'pc-panel-sub' }, t('用一句话描述安排，AI 会拆成可确认的日程，不会直接写入。'))))),
          h('div', { className: 'pc-ai-body' },
            !aiPlan ? h('div', { className: 'pc-ai-compose' },
              h('div', null,
              h('div', { className: 'pc-ai-ref-row' },
                h('span', null, t('以 {date} 为参考日理解“当天”', { date: formatShortDate(anchorDate, localeTag) })),
                aiText !== '' ? h('button', {
                  type: 'button',
                  className: 'pc-ai-clear',
                  disabled: planBusy,
                  onClick: () => { setAiText(''); setAiError('') },
                }, t('清空')) : null),
              h('textarea', {
                className: 'pc-textarea',
                rows: 3,
                maxLength: 4000,
                value: aiText,
                placeholder: t('例如：明天上午 9 点项目评审 1 小时，下午 2 点写周报，晚上 7 点健身 1 小时'),
                'aria-label': t('AI 智能排程'),
                disabled: planBusy,
                onChange: event => { setAiText(event.target.value); if (aiError) setAiError('') },
              })),
            !examplesDismissed ? h('div', { id: 'pc-ai-examples', className: 'pc-examples' },
              h('span', { className: 'pc-examples-label' }, t('试试这些')),
              examples.map((example, index) => h('button', {
                key: index,
                type: 'button',
                className: 'pc-example',
                disabled: planBusy,
                onClick: () => {
                  setAiText(example)
                  setAiError('')
                  setExamplesDismissed(true)
                  writeStoredExamplesDismissed()
                },
              }, h(Icon, { name: 'tip', size: 13 }), h('span', null, example)))) : null,
            h('div', { className: 'pc-ai-run' },
              h('div', { className: 'pc-ai-actions' },
                h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn--primary',
                  disabled: planBusy,
                  onClick: () => { void runAiPlan() },
                },
                aiLoading ? h('span', { className: 'pc-spinner pc-spinner--sm' }) : h(Icon, { name: 'sparkles', size: 15 }),
                aiLoading ? t('正在理解你的安排…') : t('AI 解析日程')),
                aiLoading ? h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn--sm pc-btn--ghost',
                  onClick: cancelAiPlan,
                }, t('取消')) : null),
              aiLoading ? h('div', { className: 'pc-progress', role: 'progressbar', 'aria-label': t('正在理解你的安排…') }) : null,
              generationError ? h('div', { className: 'pc-error-box', role: 'alert' },
                h(Icon, { name: 'alert', size: 15 }), h('span', null, generationError)) : null)) : null,
            aiPlan ? h('div', { className: 'pc-plan' },
              h('div', { className: 'pc-plan-top' },
                h('div', null,
                  h('div', { className: 'pc-plan-title-row' },
                    h(Icon, { name: 'sparkles', size: 13 }),
                    h('span', null, t('AI 建议'))),
                  aiPlan.summary ? h('p', { className: 'pc-plan-summary' }, aiPlan.summary) : null,
                  aiPlan.meta && aiPlan.meta.model
                    ? h('div', { className: 'pc-plan-model' }, aiPlan.meta.reasoningEffort
                        ? t('由 {model} 生成 · 思考强度 {effort}', {
                            model: modelDisplayName(modelCatalog, { provider: aiPlan.meta.provider, model: aiPlan.meta.model }),
                            effort: reasoningEffortDisplayName(
                              findCatalogModel(modelCatalog, { provider: aiPlan.meta.provider, model: aiPlan.meta.model }),
                              aiPlan.meta.reasoningEffort,
                            ),
                          })
                        : t('由 {model} 生成', {
                            model: modelDisplayName(modelCatalog, { provider: aiPlan.meta.provider, model: aiPlan.meta.model }),
                          }))
                    : null),
                h('span', { className: 'pc-plan-count' }, t('{count} 项建议', { count: proposals.length }))),
              aiPlan.warnings.length > 0 ? h('div', { className: 'pc-warnings' },
                h('div', { className: 'pc-warnings-head' },
                  h(Icon, { name: 'alert', size: 14 }),
                  h('span', null, t('AI 提示'))),
                h('ul', null, visibleWarnings.map((warning, index) => h('li', { key: index }, warning))),
                warningItems.length > 3 ? h('button', {
                  type: 'button',
                  className: 'pc-warnings-toggle',
                  'aria-expanded': warningsExpanded,
                  onClick: () => setWarningsExpanded(expanded => !expanded),
                }, warningsExpanded ? t('收起提示') : t('还有 {count} 条提示', { count: warningItems.length - 3 })) : null) : null,
              proposals.length > 0 ? h('div', { className: 'pc-proposals' },
                proposals.map(proposal => {
                  const tone = categoryTone(proposal.category, categories)
                  return h('div', {
                    key: proposal._key,
                    className: cx('pc-proposal', !proposal._selected && 'pc-proposal--off'),
                  },
                h('label', { className: 'pc-check' },
                  h('input', {
                    type: 'checkbox',
                    checked: !!proposal._selected,
                    disabled: planBusy,
                    'aria-label': t('选择建议：{title}', { title: proposal.title }),
                    onChange: () => { if (aiError) setAiError(''); toggleProposal(proposal._key) },
                  }),
                  h('span', { className: 'pc-check-ui', 'aria-hidden': true }, h(Icon, { name: 'check', size: 12 }))),
                h('div', { className: 'pc-proposal-copy' },
                  h('div', { className: 'pc-proposal-title' }, proposal.title),
                  h('div', { className: 'pc-proposal-meta' },
                    h('span', null, `${formatShortDate(proposal.date, localeTag)} · ${proposal.start}–${proposal.end}`),
                    h('span', { className: cx('pc-pill', tone.className), style: tone.style },
                      h('span', { className: 'pc-dot' }), categoryName(proposal.category, categories, t))),
                  proposal.duplicate ? h('div', { className: 'pc-duplicate' },
                    h(Icon, { name: 'check', size: 12 }),
                    h('span', null, t('已有相同日程，添加时会跳过'))) : null,
                  !proposal.duplicate && (proposal.conflicts || []).length > 0 ? h('div', { className: 'pc-conflict' },
                    h(Icon, { name: 'alert', size: 12 }),
                    h('span', null, (proposal.conflicts || []).length > 1
                      ? t('与“{title}”等 {count} 项日程时间冲突', {
                          title: proposal.conflicts[0].title,
                          count: proposal.conflicts.length,
                        })
                      : t('与“{title}” {start}–{end} 时间冲突', {
                          title: proposal.conflicts[0].title,
                          start: proposal.conflicts[0].start,
                          end: proposal.conflicts[0].end,
                        }))) : null,
                  proposal.notes ? h('div', { className: 'pc-proposal-notes' }, proposal.notes) : null),
                h('div', { className: 'pc-proposal-actions' },
                  h('button', {
                    type: 'button',
                    className: 'pc-icon-btn',
                    disabled: planBusy,
                    title: t('调整'),
                    'aria-label': t('调整日程：{title}', { title: proposal.title }),
                    onClick: () => openProposal(proposal),
                  }, h(Icon, { name: 'edit', size: 14 })),
                  h('button', {
                    type: 'button',
                    className: 'pc-icon-btn',
                    disabled: planBusy,
                    title: t('移除'),
                    'aria-label': t('移除建议：{title}', { title: proposal.title }),
                    onClick: () => removeProposal(proposal._key),
                  }, h(Icon, { name: 'close', size: 14 }))))
                })) : null,
              planError ? h('div', { className: 'pc-error-box', role: 'alert' },
                h(Icon, { name: 'alert', size: 15 }), h('span', null, planError)) : null,
              h('div', { className: 'pc-plan-footer' },
                h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn--primary',
                  disabled: planBusy || selectedCount === 0,
                  onClick: () => { void applySelected() },
                },
                aiApplying ? h('span', { className: 'pc-spinner pc-spinner--sm' }) : h(Icon, { name: 'check', size: 15 }),
                aiApplying ? t('添加中…') : t('添加所选（{count}）', { count: selectedCount })),
                h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn--ghost',
                  disabled: planBusy,
                  onClick: () => { setAiPlan(null); setAiError(''); setWarningsExpanded(false) },
                }, t('放弃全部')))) : null))
      }

      function renderAgenda() {
        return h('section', { className: 'pc-panel', 'aria-label': t('当日日程') },
          h('div', { className: 'pc-panel-head' },
            h('div', null,
              h('div', { className: 'pc-agenda-date' }, formatDateLong(anchorDate, localeTag)),
              h('div', { className: 'pc-agenda-count' }, t('共 {count} 项', { count: agendaEvents.length }))),
            h('button', {
              type: 'button',
              className: 'pc-btn pc-btn--sm pc-btn--ghost',
              onClick: () => openCreateForDate(anchorDate),
            }, h(Icon, { name: 'plus', size: 14 }), t('新建'))),
          h('div', { className: 'pc-agenda-body' },
            agendaEvents.length === 0
              ? h('div', { className: 'pc-agenda-empty' },
                  h('span', { className: 'pc-agenda-empty-icon' }, h(Icon, { name: 'calendar', size: 22 })),
                  h('strong', null, t('这一天还没有安排')),
                  h('p', null, t('留一点空白，或者点击日历上的时段开始安排。')),
                  h('button', {
                    type: 'button',
                    className: 'pc-btn pc-btn--sm',
                    onClick: () => openCreateForDate(anchorDate),
                  }, h(Icon, { name: 'plus', size: 14 }), t('为这一天添加日程')))
              : agendaEvents.map(event => {
                  const tone = categoryTone(event.category, categories)
                  return h('button', {
                    key: event.id,
                    type: 'button',
                    className: cx('pc-agenda-item', tone.className),
                    style: tone.style,
                    onClick: () => openEditEvent(event),
                  },
                  h('span', { className: 'pc-agenda-copy' },
                    h('span', { className: 'pc-agenda-title' }, event.title),
                    h('span', { className: 'pc-agenda-meta' },
                      h('span', null, `${event.start} – ${event.end}`),
                      h('span', { className: 'pc-pill' },
                        h('span', { className: 'pc-dot' }), categoryName(event.category, categories, t)),
                      event.allowConflict === true
                        ? h('span', { className: 'pc-pill pc-pill--allow' }, t('允许时间冲突'))
                        : null),
                    event.notes ? h('span', { className: 'pc-agenda-notes' }, event.notes) : null),
                  h(Icon, { name: 'right', size: 15, className: 'pc-agenda-chevron' }))
                })
            ))
      }

      const navStep = view === 'week' ? 7 : 1
      const navPrevLabel = view === 'month' ? t('上一月') : view === 'week' ? t('上一周') : t('上一天')
      const navNextLabel = view === 'month' ? t('下一月') : view === 'week' ? t('下一周') : t('下一天')
      const navigate = direction => {
        if (view === 'month') goToDate(addMonthsToKey(anchorDate, direction))
        else goToDate(addDays(anchorDate, direction * navStep))
      }

      function renderDateJump() {
        const isInvalidField = field => jumpInvalidFields.includes(field)
        const jumpInput = (field, maxLength, className, placeholder, label) => h('label', { className: 'pc-jump-field' },
          h('span', null, label),
          h('input', {
            id: `pc-jump-${field}`,
            className: cx('pc-jump-input', className),
            type: 'text',
            inputMode: 'numeric',
            autoComplete: 'off',
            maxLength,
            placeholder,
            value: jump[field],
            'aria-label': label,
            'aria-invalid': isInvalidField(field) ? true : undefined,
            'aria-describedby': isInvalidField(field) ? 'pc-jump-error' : undefined,
            onChange: event => changeJumpField(field, event.target.value),
          }))
        return h('div', { className: 'pc-jump-wrap' },
          h('form', {
            className: 'pc-jump',
            onSubmit: submitJump,
            noValidate: true,
            'aria-label': t('按年月日跳转'),
          },
          h('span', { className: 'pc-jump-caption', 'aria-hidden': true }, t('跳至')),
          jumpInput('year', 4, 'pc-jump-input--year', 'YYYY', t('年')),
          jumpInput('month', 2, '', 'MM', t('月')),
          jumpInput('day', 2, '', 'DD', t('日')),
          h('button', { type: 'submit', className: 'pc-btn pc-btn--sm pc-jump-go' }, t('跳转'))),
          jumpError ? h('p', { id: 'pc-jump-error', className: 'pc-jump-error', role: 'alert' }, jumpError) : null)
      }

      return h('div', { className: 'pc-root', 'data-pc-root': 'true' },
        h('style', null, CSS),
        h('header', { className: 'pc-top' },
          h('div', null,
            h('div', { className: 'pc-eyebrow' },
              h('span', { className: 'pc-eyebrow-mark' }, h(Icon, { name: 'calendar', size: 11 })),
              t('个人日程')),
            h('h1', { className: 'pc-title' }, t('我的日程')),
            h('div', { className: 'pc-range' },
              h('span', null, rangeLabel),
              h('span', { className: 'pc-range-dot', 'aria-hidden': true }),
              view === 'week' ? h('span', null, monthYearLabel) : null,
              view === 'week' ? h('span', { className: 'pc-range-dot', 'aria-hidden': true }) : null,
              h('span', null, view === 'month'
                ? t('本月共 {count} 项日程', { count: visibleEvents.length })
                : t('共 {count} 项日程', { count: visibleEvents.length })))),
          h('div', { className: 'pc-toolbar' },
            h('button', {
              type: 'button',
              className: 'pc-btn',
              onClick: () => goToDate(dateKeyOf(new Date())),
            }, t('今天')),
            h('button', {
              type: 'button',
              className: 'pc-btn pc-btn--icon',
              onClick: () => navigate(-1),
              title: navPrevLabel,
              'aria-label': navPrevLabel,
            }, h(Icon, { name: 'left', size: 16 })),
            h('button', {
              type: 'button',
              className: 'pc-btn pc-btn--icon',
              onClick: () => navigate(1),
              title: navNextLabel,
              'aria-label': navNextLabel,
            }, h(Icon, { name: 'right', size: 16 })),
            renderDateJump(),
            h('div', { className: 'pc-seg', role: 'group', 'aria-label': t('个人日程') },
              h('button', { type: 'button', 'aria-pressed': view === 'month', onClick: () => setView('month') }, t('月')),
              h('button', { type: 'button', 'aria-pressed': view === 'week', onClick: () => setView('week') }, t('周')),
              h('button', { type: 'button', 'aria-pressed': view === 'day', onClick: () => setView('day') }, t('日'))),
            h('button', {
              type: 'button',
              className: 'pc-btn pc-btn--danger-ghost',
              disabled: loading || aiApplying || cleanupBusy,
              onClick: openCleanup,
              title: t('清理一个月前的日程'),
              'aria-label': t('清理旧日程'),
            },
            h(Icon, { name: 'trash', size: 15 }),
            h('span', null, t('清理旧日程')),
            oldEventCount > 0 ? h('span', { className: 'pc-btn-count', 'aria-hidden': true }, String(oldEventCount)) : null),
            h('button', {
              ref: newButtonRef,
              type: 'button',
              className: 'pc-btn pc-btn--primary',
              onClick: () => openCreateForDate(anchorDate),
            }, h(Icon, { name: 'plus', size: 15 }), t('新建日程')))),
        h('div', { className: 'pc-body' },
          renderCalendar(),
          h('aside', { className: 'pc-side' },
            renderAiPanel(),
            renderAgenda())),
        renderModal(),
        renderConflictModal(),
        cleanupOpen ? h(CleanupModal, {
          cutoff: cleanupCutoff,
          today: todayKey,
          count: oldEventCount,
          busy: cleanupBusy,
          error: cleanupError,
          t,
          onClose: closeCleanup,
          onConfirm: confirmCleanup,
        }) : null,
        toast !== '' ? h('div', { className: 'pc-toast', role: 'status', 'aria-live': 'polite' }, toast) : null)
    }

    function ScheduleSettingsPage(props) {
      const localeService = props.localeService
      const [, setLocaleTick] = useState(0)
      useEffect(() => {
        if (!localeService || typeof localeService.subscribe !== 'function') return undefined
        return localeService.subscribe(() => setLocaleTick(tick => tick + 1))
      }, [localeService])
      const activeLocale = localeService && typeof localeService.getLocale === 'function' ? localeService.getLocale().active : 'zh'
      const isZh = String(activeLocale).toLowerCase().startsWith('zh')
      const t = localeService && typeof localeService.bind === 'function'
        ? localeService.bind(NS)
        : (key, params) => {
            let template = DICT_ZH[key] || key
            if (!isZh) template = DICT_EN[key] || template
            if (params) template = template.replace(/\{(\w+)\}/g, (match, name) => name in params ? String(params[name]) : match)
            return template
          }

      const [modelCatalog, setModelCatalog] = useState(() => normalizeClientModelCatalog(null))
      const [modelLoading, setModelLoading] = useState(true)
      const [modelError, setModelError] = useState(null)
      const [selectedModel, setSelectedModel] = useState(() => readStoredModelSelection())
      const [selectedEffort, setSelectedEffort] = useState(() => readStoredReasoningEffort())
      const [weekLayout, setWeekLayout] = useState(() => readStoredWeekLayout())
      const mountedRef = useRef(true)
      const modelSeqRef = useRef(0)

      const loadModels = useCallback(async () => {
        const seq = ++modelSeqRef.current
        setModelLoading(true)
        try {
          const data = await apiRequest('models', { method: 'GET' })
          if (!mountedRef.current || seq !== modelSeqRef.current) return
          const catalog = normalizeClientModelCatalog(data)
          setModelCatalog(catalog)
          setModelError(null)
          setSelectedModel(current => {
            if (current && !hasModelInCatalog(catalog, current)) {
              writeStoredModelSelection(null)
              return null
            }
            return current
          })
        } catch (error) {
          if (!mountedRef.current || seq !== modelSeqRef.current) return
          setModelError(error)
        } finally {
          if (seq === modelSeqRef.current && mountedRef.current) setModelLoading(false)
        }
      }, [])

      useEffect(() => {
        mountedRef.current = true
        setSelectedModel(readStoredModelSelection())
        setSelectedEffort(readStoredReasoningEffort())
        setWeekLayout(readStoredWeekLayout())
        void loadModels()
        const syncPreferences = () => {
          setSelectedModel(readStoredModelSelection())
          setSelectedEffort(readStoredReasoningEffort())
          setWeekLayout(readStoredWeekLayout())
        }
        const onWake = () => {
          if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void loadModels()
        }
        window.addEventListener(PREFERENCES_EVENT, syncPreferences)
        window.addEventListener('storage', syncPreferences)
        window.addEventListener('focus', onWake)
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onWake)
        return () => {
          mountedRef.current = false
          window.removeEventListener(PREFERENCES_EVENT, syncPreferences)
          window.removeEventListener('storage', syncPreferences)
          window.removeEventListener('focus', onWake)
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onWake)
        }
      }, [loadModels])

      const defaultSelection = defaultCatalogSelection(modelCatalog)
      const effectiveModel = selectedModel && hasModelInCatalog(modelCatalog, selectedModel)
        ? selectedModel
        : (defaultSelection && hasModelInCatalog(modelCatalog, defaultSelection) ? defaultSelection : null)
      const effectiveModelInfo = effectiveModel ? findCatalogModel(modelCatalog, effectiveModel) : null
      const effectiveEffort = resolveClientReasoningEffort(effectiveModelInfo, selectedEffort)
      const modelSelectValue = effectiveModel ? encodeModelOptionValue(effectiveModel) : ''
      const modelFailureNames = modelCatalog.failures.map(failure => failure.name).join(isZh ? '、' : ', ')
      const effortOptions = reasoningEfforts(effectiveModelInfo)
      const noReasoningSupport = !modelLoading && !modelError && modelCatalog.groups.length > 0
        && effectiveModelInfo !== null && effortOptions.length === 0
      const modelPlaceholder = modelLoading
        ? t('正在加载模型列表…')
        : modelError
          ? t('暂无可用模型')
          : t('模型列表为空，将使用 DSH 默认模型。')

      function chooseModel(value) {
        const parsed = parseModelOptionValue(value)
        const next = parsed && hasModelInCatalog(modelCatalog, parsed) ? parsed : null
        if (!next) return
        setSelectedModel(next)
        writeStoredModelSelection(next)
        const nextInfo = findCatalogModel(modelCatalog, next)
        const nextEffort = resolveClientReasoningEffort(nextInfo, readStoredReasoningEffort())
        setSelectedEffort(nextEffort || null)
        writeStoredReasoningEffort(nextEffort || null)
      }

      function chooseEffort(value) {
        const normalized = normalizeStoredReasoningEffort(value)
        if (!normalized || !effortOptions.some(effort => effort.id === normalized)) return
        setSelectedEffort(normalized)
        writeStoredReasoningEffort(normalized)
      }

      function chooseWeekLayout(value) {
        const next = normalizeWeekLayout(value)
        setWeekLayout(next)
        writeStoredWeekLayout(next)
      }

      const layoutOptions = [
        {
          id: 'today-first',
          title: t('固定当天为第一列'),
          description: t('周视图从今天开始，依次显示今天和之后的 6 天。'),
        },
        {
          id: 'today-second',
          title: t('固定当天为第二列'),
          description: t('今天固定显示在第二列，前一天显示在第一列，之后显示余下 5 天。'),
        },
        {
          id: 'natural-week',
          title: t('按自然周排布'),
          description: t('按周一至周日的自然周显示。'),
        },
      ]

      return h('section', { className: 'pc-settings', 'aria-label': t('个人日程设置') },
        h('style', null, CSS),
        h('div', { className: 'pc-settings-inner' },
          h('header', { className: 'pc-settings-header' },
            h('span', { className: 'pc-settings-badge' }, h(Icon, { name: 'calendar', size: 21 })),
            h('div', null,
              h('h1', { className: 'pc-settings-title' }, t('个人日程设置')),
              h('p', { className: 'pc-settings-sub' }, t('在这里调整 AI 智能排程与周视图的显示方式。')))),
          h('div', { className: 'pc-settings-card' },
            h('div', { className: 'pc-settings-card-head' },
              h('h2', { className: 'pc-settings-card-title' }, t('AI 智能排程')),
              h('p', { className: 'pc-settings-card-desc' }, t('选择 AI 解析日程时使用的模型与思考强度，设置会自动保存并立即生效。'))),
            h('div', { className: 'pc-settings-fields' },
              h('div', { className: 'pc-model-field' },
                h('label', { className: 'pc-model-label', htmlFor: 'pc-settings-model' }, t('模型')),
                h('select', {
                  id: 'pc-settings-model',
                  className: 'pc-select pc-model-select',
                  value: modelSelectValue,
                  disabled: modelLoading || modelCatalog.groups.length === 0,
                  'aria-label': t('AI 解析模型'),
                  onChange: event => chooseModel(event.target.value),
                },
                modelCatalog.groups.length === 0 ? h('option', { value: '' }, modelPlaceholder) : null,
                modelCatalog.groups.map(group => h('optgroup', { key: group.id, label: group.name },
                  group.models.map(model => h('option', {
                    key: `${group.id}:${model.id}`,
                    value: encodeModelOptionValue({ provider: group.id, model: model.id }),
                    title: model.description || undefined,
                  }, model.name)))))),
              h('div', { className: 'pc-model-field' },
                h('label', { className: 'pc-model-label', htmlFor: 'pc-settings-reasoning' }, t('思考强度')),
                h('select', {
                  id: 'pc-settings-reasoning',
                  className: 'pc-select pc-model-select',
                  value: effectiveEffort,
                  disabled: modelLoading || modelCatalog.groups.length === 0 || effortOptions.length === 0,
                  'aria-label': t('AI 思考强度'),
                  onChange: event => chooseEffort(event.target.value),
                },
                effortOptions.length === 0
                  ? h('option', { value: '' }, modelLoading ? t('正在加载模型列表…') : t('该模型不支持调整思考强度'))
                  : null,
                effortOptions.map(effort => h('option', {
                  key: effort.id,
                  value: effort.id,
                  title: effort.description || undefined,
                }, effort.name))))),
            h('div', { className: 'pc-settings-notes' },
              modelLoading
                ? h('div', { className: 'pc-model-note', role: 'status' },
                    h('span', { className: 'pc-spinner pc-spinner--sm' }),
                    h('span', null, t('正在加载模型列表…')))
                : null,
              !modelLoading && modelError
                ? h('div', { className: 'pc-model-note pc-model-note--error', role: 'alert' },
                    h('span', null, t('无法加载模型列表：{error}', { error: errorDisplay(t, modelError, isZh) })),
                    h('button', {
                      type: 'button',
                      className: 'pc-model-retry',
                      onClick: () => { void loadModels() },
                    }, t('重试')))
                : null,
              !modelLoading && !modelError && modelCatalog.groups.length === 0
                ? h('div', { className: 'pc-model-note' }, t('模型列表为空，将使用 DSH 默认模型。'))
                : null,
              !modelLoading && !modelError && modelCatalog.groups.length > 0 && modelCatalog.failures.length > 0
                ? h('div', { className: 'pc-model-note' }, t('部分模型提供方暂不可用：{providers}', { providers: modelFailureNames }))
                : null,
              noReasoningSupport
                ? h('div', { className: 'pc-model-note' }, t('该模型不支持调整思考强度'))
                : null,
              h('div', { className: 'pc-model-note' }, t('思考强度默认 Low；不支持调整思考强度的模型不会发送该参数。')))),
          h('div', { className: 'pc-settings-card' },
            h('div', { className: 'pc-settings-card-head' },
              h('h2', { className: 'pc-settings-card-title' }, t('周视图排布')),
              h('p', { className: 'pc-settings-card-desc' }, t('选择个人日程周视图的排布方式，设置会自动保存并立即生效。'))),
            h('div', { className: 'pc-settings-layouts', role: 'radiogroup', 'aria-label': t('周视图排布') },
              layoutOptions.map(option => h('label', {
                key: option.id,
                className: `pc-settings-layout${weekLayout === option.id ? ' pc-settings-layout--active' : ''}`,
              },
                h('input', {
                  type: 'radio',
                  name: 'pc-settings-week-layout',
                  value: option.id,
                  checked: weekLayout === option.id,
                  onChange: () => chooseWeekLayout(option.id),
                }),
                h('span', { className: 'pc-settings-layout-radio', 'aria-hidden': true }),
                h('span', { className: 'pc-settings-layout-copy' },
                  h('span', { className: 'pc-settings-layout-title' },
                    option.title,
                    option.id === 'natural-week' ? h('span', { className: 'pc-settings-tag' }, t('默认')) : null),
                  h('span', { className: 'pc-settings-layout-desc' }, option.description))))),
            h('p', { className: 'pc-settings-foot' }, t('更改后个人日程的周视图会立即更新。')))))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const disposeZh = ctx.locale.register(NS, 'zh', DICT_ZH)
          const disposeEn = ctx.locale.register(NS, 'en', DICT_EN)
          return () => {
            disposeZh()
            disposeEn()
          }
        }, 'schedule-assistant: locales')
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 16,
          label: () => ctx.locale.bind(NS)('个人日程'),
        }, CalendarIcon))
        const BoundPanel = props => h(CalendarPage, { ...props, localeService: ctx.locale })
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, BoundPanel))
        const BoundSettings = props => h(ScheduleSettingsPage, { ...props, localeService: ctx.locale })
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'schedule-assistant',
          order: 70,
          label: () => ctx.locale.bind(NS)('个人日程'),
        }, BoundSettings))
      },
    }
  },
})
