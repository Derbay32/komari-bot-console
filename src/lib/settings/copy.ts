/**
 * Authoritative Chinese UI copy registry for the Komari Bot Console settings page.
 * Source: docs/acceptance/settings-ui-copy-production.md
 */

export const COPY_SOURCE_SHA256 =
  "c29cce2b23f2603aed0e8cd04cde7366613cc63f1880820acbaf7397877c10e8";

export const PROTOTYPE_SOURCE_SHA256 =
  "0078da0ef88e469fad0547b996f43a9c675e6644a549afb06a2a5ef58d75a216";

export const SETTINGS_TEXT_COPY = {
  "G01": "设置",
  "G02": "设置分类",
  "G06": "＋ 添加规则",
  "G07": "＋ 添加文案",
  "G08": "移除第{行号}行",
  "G09": "{字段名}第{行号}行",
  "G10": "{字段名}第{行号}行查询词",
  "G11": "{字段名}第{行号}行替换词",
  "settings.category-label": "设置大类",
  "rules.query-placeholder": "查询词",
  "rules.replacement-placeholder": "替换词",
  "list.add-item": "添加条目",
  "settings.loading": "正在加载配置…",
  "settings.load-failed": "配置加载失败。",
  "settings.reload": "重新加载",
  "placeholder.embedding_provider.embedding_api_url": "例如：https://api.example.com/v1/embeddings",
  "placeholder.komari_decision.jev_base_url": "例如：https://api.example.com/v1/systemone",
  "placeholder.agent.providers.baseURL": "例如：https://api.example.com/v1",
  "placeholder.agent.providers.models[].id": "模型 ID，例如 deepseek-flash",
  "placeholder.agent.providers.models[].name": "模型显示名称，例如 DeepSeek V4.1 Flash",
  "settings.save": "保存",
  "secret.placeholder": "填写新值以替换密钥，留空则使用已保存的密钥",
  "console-account.current-password.placeholder": "输入当前密码",
  "console-account.new-password.placeholder": "输入新密码",
  "console-account.confirm-password.placeholder": "再次输入新密码",
  "G04": "未保存",
  "G17": "已保存",
  "G18": "已保存当前配置",
  "save.pending": "正在保存…",
  "save.partial": "部分保存成功",
  "save.partial-message": "部分配置保存失败。\n已保存的配置已保留。\n未保存的输入已保留。",
  "save.failed": "保存失败。\n输入已保留。",
  "save.field-failed": "保存失败",
  "save.field-unsubmitted": "尚未提交",
  "save.unknown": "保存结果未知",
  "save.unknown-message": "无法确认保存结果。\n核对配置状态后再提交。",
  "save.session-expired": "登录已失效。\n重新登录后核对配置状态。",
  "G12": "切换设置大类",
  "G13": "当前有未保存的修改。",
  "G14": "取消",
  "G15": "放弃修改并切换",
  "G16": "保存并切换",
  "config.saved-value": "已保存值",
  "config.effective-value": "当前生效值",
  "config.pending-apply": "尚未生效",
  "config.unknown-apply": "生效状态未知",
  "config.apply-immediate": "即时生效",
  "config.apply-rebuild": "重建后生效",
  "config.apply-restart": "重启后生效",
  "C01.title": "机器人基础设置",
  "C01.description": "设置机器人的基础信息与好感度配置。",
  "card.bot-info.title": "机器人信息",
  "card.bot-info.description": "设置机器人的称呼与错误通知功能。",
  "card.favorability.title": "好感度",
  "card.favorability.description": "设置好感度模块的参数。",
  "card.group-admission.title": "群聊放行",
  "card.group-admission.description": "设置机器人在哪些群聊中可用。",
  "card.group-admission.notice": "名单为空时，两种模式都允许所有群聊。",
  "C02.title": "聊天与决策",
  "C02.description": "管理回复行为与对话上下文。",
  "card.chat-basics.title": "聊天基础",
  "card.chat-basics.description": "管理机器人的 AI 聊天功能。",
  "card.chat-context.title": "对话上下文",
  "card.chat-context.description": "控制 LLM 单次回复可以看到的历史消息范围。",
  "card.proactive.title": "主动回复",
  "card.proactive.description": "设置主动回复的开关与频率。",
  "card.tools.title": "工具调用",
  "card.tools.description": "配置 Agent 的工具调用与轮次上限。",
  "card.reply-fulfillment.title": "回复履约",
  "card.reply-fulfillment.description": "设置机器人验证回复是否送达的各项参数。如果你不理解下述选项的含义，请保持默认值。",
  "card.images.title": "图片处理",
  "card.images.description": "设置机器人处理图片时的各项参数。如果你不理解下述选项的含义，请保持默认值。",
  "card.decision-basics.title": "回复判定",
  "card.decision-basics.description": "设置机器人的判定别名。",
  "card.decision-execution.title": "System One 模型配置",
  "card.decision-execution.description": "设置机器人调用 System One 模型时的参数配置。",
  "C03.title": "模型服务",
  "C03.description": "管理 System One 模型、向量模型与重排模型的连接参数。",
  "card.jev-request.title": "System One 模型",
  "card.jev-request.description": "设置机器人可调用的 System One 模型。",
  "card.embedding.title": "向量模型",
  "card.embedding.description": "配置机器人使用的云端向量服务。",
  "card.rerank.title": "重排模型",
  "card.rerank.description": "配置重排模型的开关与连接参数。",
  "card.model-requests.title": "请求限制",
  "card.model-requests.description": "配置机器人请求向量/重排模型时的限制参数。",
  "card.agent-provider.title": "LLM 模型提供方",
  "card.agent-provider.description": "配置 DSH 使用的 LLM 模型提供方。",
  "provider.edit": "编辑",
  "provider.cancel": "取消",
  "provider.custom-settings": "自定义设置",
  "provider.advanced-settings": "高级连接参数",
  "provider.models-title": "模型目录",
  "provider.model-expand": "展开模型参数",
  "provider.model-collapse": "收起模型参数",
  "provider.models-empty": "尚未添加模型",
  "provider.credential-unbound": "未填写提供者标识",
  "provider.reasoning-enabled": "启用推理等级",
  "provider.reasoning-level": "档位",
  "provider.reasoning-value": "API 参数值",
  "provider.reasoning-add": "添加档位",
  "provider.reasoning-remove": "移除档位",
  "provider.reasoning-off": "关闭思考",
  "card.agent-binding-chat.title": "聊天模型",
  "card.agent-binding-chat.description": "为聊天回复指定模型。",
  "card.agent-binding-summary.title": "总结模型",
  "card.agent-binding-summary.description": "为群聊总结指定模型。\n该功能与记忆功能无关。如果你要配置记忆功能的模型与思考强度，请到你部署的 HindSight 中进行配置。",
  "C10.title": "联网搜索",
  "C10.description": "管理联网搜索、网页抓取与搜索服务保护。",
  "card.web-search.title": "联网搜索",
  "card.web-search.description": "配置 Agent 调用搜索的提供方",
  "card.search-tavily.title": "Tavily 参数",
  "card.search-exa.title": "Exa 参数",
  "card.web-fetch.title": "网页抓取",
  "card.web-fetch.description": "配置网页抓取工具的各项参数。",
  "card.search-resilience.title": "搜索服务保护",
  "card.search-resilience.description": "配置搜索服务请求失败后，暂时停止搜索服务防止误扣费。",
  "C04.title": "记忆服务",
  "C04.description": "管理与长期记忆系统 HindSight 的连接。",
  "card.memory-connection.title": "HindSight 连接",
  "card.memory-connection.description": "配置与 HindSight 的连接信息。\n必须连接到 HindSight 服务，机器人才会正常生成群聊回复。",
  "card.memory-recovery.title": "请求与恢复",
  "card.memory-recovery.description": "配置记忆服务的请求超时与故障恢复探测间隔。",
  "C05.title": "知识与帮助",
  "C05.description": "调整知识库与指令帮助的检索参数与查询替换规则。",
  "card.knowledge-search.title": "知识检索",
  "card.knowledge-search.description": "设置知识检索开关与结果数量。",
  "card.knowledge-chat.title": "知识库",
  "card.knowledge-chat.description": "配置用于聊天回复的知识库模块。",
  "card.knowledge-rules.title": "查询替换规则",
  "card.knowledge-rules.description": "配置机器人在召回知识库时，对某些关键词进行替换查找。",
  "card.help-generation.title": "帮助生成",
  "card.help-generation.description": "配置帮助指令如何生成帮助文档的参数。",
  "card.help-search.title": "帮助检索",
  "card.help-search.description": "设置帮助指令在检索帮助文档时的参数。",
  "card.help-display.title": "帮助展示",
  "card.help-display.description": "配置调用 help 指令时返回的结果展示方案。",
  "card.help-rules.title": "帮助查询替换规则",
  "card.help-rules.description": "配置帮助模块查询帮助文档时，应当如何替换输入中的关键词。",
  "card.knowledge-proposals.title": "知识提案",
  "card.knowledge-proposals.description": "配置用户通过投票将内容加入知识库的参数。",
  "C06.title": "群聊总结",
  "C06.description": "设置总结范围与图片展示。",
  "card.summary-runtime.title": "总结功能基础",
  "card.summary-runtime.description": "配置总结功能的基础设置参数。",
  "card.summary-range.title": "总结范围",
  "card.summary-range.description": "设置群聊总结的消息条数范围。注意：这项配置并不会限制 Agent 通过工具查询聊天记录时的范围。",
  "card.summary-history.title": "历史采集",
  "card.summary-history.description": "配置 Agent 调用工具获取聊天记录时的各项参数。",
  "card.summary-layout.title": "图片布局",
  "card.summary-layout.description": "配置最终生成图片的各项参数。\n一般来说，默认设置就已经是最佳值。除非你换用了其他字体，否则请不要更改这里的默认值。",
  "C07.title": "娱乐功能",
  "C07.description": "管理神人榜与轮盘等娱乐功能的配置。",
  "card.sr.title": "神人榜",
  "card.sr.description": "配置可供用户抽取的神人榜。",
  "card.roulette-copy.title": "轮盘文案",
  "card.roulette-copy.description": "配置轮盘娱乐玩法的文案，每次触发下述动作都会随机抽取一条展示。",
  "card.roulette-weights.title": "道具权重",
  "card.roulette-weights.description": "设置轮盘道具的权重。",
  "C08.title": "运行诊断",
  "C08.description": "管理错误上报与隐私选项。",
  "card.sentry-connection.title": "错误上报",
  "card.sentry-connection.description": "配置错误上报服务的连接。",
  "card.sentry-logs.title": "日志与诊断",
  "card.sentry-logs.description": "配置机器人在遇到运行时错误时，向 Sentry 兼容接口发送日志诊断的参数。",
  "card.sentry-sampling.title": "采样与隐私",
  "card.sentry-sampling.description": "配置向 Sentry 发送日志时的脱敏配置。",
  "C09.title": "账户安全",
  "C09.description": "管理控制台管理员的登录凭据。",
  "card.account.title": "管理账户",
  "card.account.description": "修改控制台管理员的登录密码。",
  "account.session-notice": "修改密码后，所有已登录设备都需要重新登录。",
  "account.password-rules": "不要求特定的字符组合。\n支持粘贴密码。\n支持密码管理器填充。",
  "account.current-password-required": "输入当前密码。",
  "account.new-password-required": "输入新密码。",
  "account.confirm-password-required": "再次输入新密码。",
  "account.password-length": "新密码长度必须为 15 至 128 个字符。",
  "account.password-same": "新密码必须与当前密码不同。",
  "account.password-mismatch": "两次输入的新密码不一致。",
  "account.current-password-invalid": "当前密码不正确。",
  "account.saving": "正在修改密码…",
  "account.success": "密码已修改。\n使用新密码重新登录。",
  "account.failure": "密码修改失败。",
  "group-admission.empty-list": "名单为空时，两种模式都允许所有群聊。",
  "model.add": "添加模型",
  "model.remove": "移除模型",
  "model.entry": "模型 {序号}",
  "selection.empty": "请选择",
  "credential.configured": "已配置",
  "credential.empty": "未配置",
  "credential.readonly": "当前凭据来源不允许修改。",
  "audit.reason": "变更原因",
  "save.revision-conflict": "配置已被其他操作修改。\n重新加载后再保存。",
  "group-admission.publish-failed": "策略已保存，但尚未在当前进程生效。\n核对准入状态后再操作。",
  "option.komari_sentry.breadcrumb_level.DEBUG": "DEBUG",
  "option.komari_sentry.breadcrumb_level.INFO": "INFO",
  "option.komari_sentry.breadcrumb_level.WARNING": "WARNING",
  "option.komari_sentry.breadcrumb_level.ERROR": "ERROR",
  "option.komari_sentry.breadcrumb_level.CRITICAL": "CRITICAL",
  "option.komari_sentry.event_level.DEBUG": "DEBUG",
  "option.komari_sentry.event_level.INFO": "INFO",
  "option.komari_sentry.event_level.WARNING": "WARNING",
  "option.komari_sentry.event_level.ERROR": "ERROR",
  "option.komari_sentry.event_level.CRITICAL": "CRITICAL",
  "option.komari_sentry.sentry_logs_level.DEBUG": "DEBUG",
  "option.komari_sentry.sentry_logs_level.INFO": "INFO",
  "option.komari_sentry.sentry_logs_level.WARNING": "WARNING",
  "option.komari_sentry.sentry_logs_level.ERROR": "ERROR",
  "option.komari_sentry.sentry_logs_level.CRITICAL": "CRITICAL",
  "option.group-admission.policy.mode.blacklist": "黑名单",
  "option.group-admission.policy.mode.whitelist": "白名单",
  "option.agent.providers.api.openai-completions": "OpenAI Chat Completions",
  "option.agent.providers.api.openai-responses": "OpenAI Responses",
  "option.agent.providers.api.anthropic-messages": "Anthropic Messages",
  "option.agent.providers.defaultInput.text": "文本",
  "option.agent.providers.defaultInput.image": "图片",
  "option.agent.providers.models[].input.text": "文本",
  "option.agent.providers.models[].input.image": "图片",
  "option.komari_search.search_provider.tavily": "Tavily",
  "option.komari_search.search_provider.exa": "Exa",
  "option.komari_search.tavily_search_depth.basic": "快速",
  "option.komari_search.tavily_search_depth.advanced": "深入",
  "option.komari_search.exa_search_type.neural": "语义搜索",
  "option.komari_search.exa_search_type.keyword": "关键词搜索",
  "option.komari_search.exa_search_type.auto": "自动",
  "option.komari_search.exa_fetch_format.text": "正文",
  "option.komari_search.exa_fetch_format.highlights": "重点摘录",
  "option.komari_search.exa_fetch_format.summary": "摘要"
} as const;

export type SettingsTextCopyKey = keyof typeof SETTINGS_TEXT_COPY;

export type SettingsFieldCopyEntry = {
  readonly label: string;
  readonly description: string;
};

export const SETTINGS_FIELD_COPY = {
  "komari_context.error_notify_enabled": {
    "label": "错误通知",
    "description": "控制机器人是否向 admin 发送错误通知。"
  },
  "komari_context.bot_nickname": {
    "label": "机器人昵称",
    "description": "设置机器人的称呼。"
  },
  "komari_context.redis_db": {
    "label": "Redis 数据库编号",
    "description": "机器人使用的 Redis 数据库编号"
  },
  "user_data.initial_favorability": {
    "label": "初始好感度",
    "description": "设置机器人对每个用户的初始好感度。"
  },
  "user_data.max_favorability_delta_per_reply": {
    "label": "单次最大变化",
    "description": "设置用户与机器人互动时，每次可以增减的好感度上限。"
  },
  "group-admission.policy.mode": {
    "label": "名单模式",
    "description": "黑名单限制名单内的群聊。\n白名单只允许名单内的群聊。"
  },
  "group-admission.policy.group_ids": {
    "label": "群聊名单",
    "description": "填写需要允许/禁用的群号。\n名单为空时，两种模式都会默认放行所有群聊。"
  },
  "komari_chat.chat_enabled": {
    "label": "启用聊天",
    "description": "开启后，机器人将会调用 AI 模型参与聊天回复。"
  },
  "komari_chat.face_reaction_enabled": {
    "label": "生成回复时添加表情反应",
    "description": "开启后，会对触发聊天回复的用户消息添加表情反应。"
  },
  "komari_chat.face_reaction_id": {
    "label": "表情反应 ID",
    "description": "表情反应的 Face ID（QQ 表情 ID），如 76=赞。"
  },
  "komari_chat.context_max_estimated_tokens": {
    "label": "Token 上限",
    "description": "设置单次回复时，使用历史上下文的 Token 上限"
  },
  "komari_chat.context_max_utf8_bytes": {
    "label": "上下文字节上限",
    "description": "设置单次回复时，使用近期消息上下文的 UTF-8 字节数上限"
  },
  "komari_chat.context_messages_limit": {
    "label": "聊天历史上限",
    "description": "设置单次回复时，最大可以使用的近期聊天记录条数"
  },
  "komari_chat.proactive_enabled": {
    "label": "启用主动回复",
    "description": "启用机器人的主动回复能力。启用此项必须配置 System One 模型。"
  },
  "komari_chat.proactive_cooldown": {
    "label": "冷却时间",
    "description": "主动回复送达后的冷却时间（秒）"
  },
  "komari_chat.proactive_max_per_hour": {
    "label": "每小时上限",
    "description": "设置机器人最近一小时内最大主动回复次数"
  },
  "komari_chat.proactive_reservation_ttl_seconds": {
    "label": "主动回复预占有效期",
    "description": "主动回复生成与发送阶段的 Redis 预占有效期（秒）"
  },
  "komari_chat.agent_max_rounds": {
    "label": "回复 Agent 轮次上限",
    "description": "设置 Agent 在进行回复时，可以使用的最大轮次上限"
  },
  "komari_chat.agent_max_tool_calls_per_round": {
    "label": "单轮工具调用上限",
    "description": "设置 Agent 在进行回复时，单轮工具调用的次数上限"
  },
  "komari_chat.agent_max_total_tool_calls": {
    "label": "工具调用总上限",
    "description": "设置 Agent 在进行回复时，工具调用次数的总上限"
  },
  "komari_chat.reply_fulfillment_batch_size": {
    "label": "单轮回复履约领取上限",
    "description": "回复履约单轮最大领取数"
  },
  "komari_chat.reply_fulfillment_freshness_seconds": {
    "label": "回复发送时效窗口",
    "description": "回复准备完成到开始发送的时效窗口（秒）"
  },
  "komari_chat.reply_fulfillment_lease_seconds": {
    "label": "回复履约任务租约时长",
    "description": "设置机器人确认回复期间，可以占用 worker 的租约时长（秒）"
  },
  "komari_chat.reply_fulfillment_max_attempts": {
    "label": "送达后承诺重试上限",
    "description": "送达后承诺自动重试上限，耗尽后保留 FAILED 对账记录"
  },
  "komari_chat.reply_fulfillment_retry_base_seconds": {
    "label": "送达后承诺重试退避基准",
    "description": "设置当机器人无法保证回复送达，并进行重试时的基础时长（秒）"
  },
  "komari_chat.reply_fulfillment_retry_max_seconds": {
    "label": "送达后承诺重试退避上限",
    "description": "设置当机器人无法保证回复送达，并进行重试时的最大时长（秒）"
  },
  "komari_chat.reply_fulfillment_tombstone_retention_days": {
    "label": "履约身份保护期",
    "description": "已完成或未送达的履约身份保护期天数"
  },
  "komari_chat.reply_fulfillment_worker_interval_seconds": {
    "label": "回复履约扫描间隔",
    "description": "回复履约后台 worker 的扫描间隔（秒）"
  },
  "komari_chat.vision_image_download_concurrency": {
    "label": "图片下载并发数",
    "description": "单条消息图片下载最大并发数"
  },
  "komari_chat.vision_image_download_connect_timeout_seconds": {
    "label": "图片连接超时",
    "description": "单次图片连接超时秒数"
  },
  "komari_chat.vision_image_download_max_bytes": {
    "label": "单张图片字节上限",
    "description": "单张图片响应体最大字节数"
  },
  "komari_chat.vision_image_download_max_count": {
    "label": "单条消息图片数量上限",
    "description": "单条消息最多下载的当前消息与引用消息图片总数"
  },
  "komari_chat.vision_image_download_max_pixels": {
    "label": "单张图片累计像素上限",
    "description": "单张静态图片或动画全部帧的累计像素上限"
  },
  "komari_chat.vision_image_download_read_timeout_seconds": {
    "label": "图片读取停顿超时",
    "description": "单次图片响应读取停顿超时秒数"
  },
  "komari_chat.vision_image_download_total_max_bytes": {
    "label": "单条消息图片总字节上限",
    "description": "单条消息全部图片响应体累计最大字节数"
  },
  "komari_chat.vision_image_download_total_timeout_seconds": {
    "label": "单条消息图片下载总时限",
    "description": "单条消息全部图片下载总时限秒数"
  },
  "komari_decision.bot_aliases": {
    "label": "机器人称呼名单",
    "description": "设置机器人对自己的称呼名单"
  },
  "komari_decision.max_concurrent_decisions": {
    "label": "全局并发判定上限",
    "description": "设置机器人在所有群聊内，调用 System One 模型进行判定时，可以并发的请求数上限。"
  },
  "komari_decision.max_queued_messages_per_group": {
    "label": "同群等待判定任务上限",
    "description": "设置机器人在单个群聊内，调用 System One 模型进行判定时，可以排队等待的判定任务数上限。"
  },
  "komari_decision.optional_reply_probability": {
    "label": "可选回复随机概率",
    "description": "当 System One 模型返回某条消息为可选参与时，机器人对该消息回复的概率。填写范围为 0-1。"
  },
  "komari_decision.queue_timeout_seconds": {
    "label": "判定排队超时",
    "description": "当某个 System One 模型请求超出并发上限时，该请求处于排队队列中的最大时长（秒）"
  },
  "komari_decision.reference_timeout_seconds": {
    "label": "引用链补取总时限",
    "description": "当某个 System One 模型请求取得执行名额后，程序获取对应消息引用链的最大时长（秒）"
  },
  "komari_decision.decision_log_retention_days": {
    "label": "判定诊断日志保留天数",
    "description": "判定诊断日志的保留天数（1 至 30）；只作用于判定诊断日志，不影响事件去重身份与回复日志"
  },
  "komari_decision.jev_base_url": {
    "label": "System One 基础地址",
    "description": "配置 System One 模型端点的基础地址。"
  },
  "komari_decision.jev_api_key": {
    "label": "TypeSafe API 密钥",
    "description": "配置 System One 模型端点的 API Key"
  },
  "komari_decision.jev_model": {
    "label": "System One 模型",
    "description": "配置 System One 模型名"
  },
  "komari_decision.jev_http_timeout_seconds": {
    "label": "System One 单次 HTTP 操作超时",
    "description": "SDK 单次 HTTP 操作超时（秒）"
  },
  "komari_decision.jev_request_timeout_seconds": {
    "label": "单次判定请求总时限",
    "description": "配置单次判定请求的超时时长（秒）"
  },
  "embedding_provider.embedding_api_url": {
    "label": "接口地址",
    "description": "配置云端 embedding API 地址。"
  },
  "embedding_provider.embedding_model": {
    "label": "模型名称",
    "description": "配置要使用的向量模型名称"
  },
  "embedding_provider.embedding_api_key": {
    "label": "API 密钥",
    "description": "配置该端点的 API 密钥"
  },
  "embedding_provider.embedding_dimension": {
    "label": "向量维度",
    "description": "配置向量模型使用的向量维度"
  },
  "embedding_provider.rerank_enabled": {
    "label": "启用重排",
    "description": "是否启用 rerank"
  },
  "embedding_provider.rerank_api_url": {
    "label": "重排模型接口地址",
    "description": "Rerank API 地址 (Jina/Cohere 兼容格式)"
  },
  "embedding_provider.rerank_api_key": {
    "label": "重排模型 API 密钥",
    "description": "Rerank API 密钥"
  },
  "embedding_provider.rerank_model": {
    "label": "模型名称",
    "description": "Rerank 模型名称"
  },
  "embedding_provider.rerank_top_n": {
    "label": "重排默认返回数量",
    "description": "Rerank 默认返回数量"
  },
  "embedding_provider.request_connect_timeout_seconds": {
    "label": "模型服务连接超时",
    "description": "Embedding/Rerank API 连接超时（秒）"
  },
  "embedding_provider.request_read_timeout_seconds": {
    "label": "模型服务读取超时",
    "description": "Embedding/Rerank API 单次读取超时（秒）"
  },
  "embedding_provider.request_total_timeout_seconds": {
    "label": "模型请求总超时",
    "description": "Embedding/Rerank API 单次请求总超时（秒）"
  },
  "embedding_provider.request_retry_attempts": {
    "label": "模型请求最大尝试次数",
    "description": "配置请求 Embedding/Rerank API 失败后重试的最大尝试次数"
  },
  "embedding_provider.request_retry_backoff_seconds": {
    "label": "模型请求重试基准",
    "description": "配置请求 Embedding/Rerank API 失败后重试的基础时长（秒）"
  },
  "embedding_provider.response_max_bytes": {
    "label": "模型响应字节上限",
    "description": "Embedding/Rerank 响应解压后的最大字节数"
  },
  "agent.credentials.provider": {
    "label": "凭据所属提供者",
    "description": ""
  },
  "agent.credentials.value": {
    "label": "提供商 API Key",
    "description": "输入新的提供者凭据。\n已保存的密钥不会回显。"
  },
  "agent.providers.displayName": {
    "label": "显示名称",
    "description": "设置提供者在控制台中实际显示的名称。"
  },
  "agent.providers.baseURL": {
    "label": "服务地址",
    "description": "填写模型服务提供商的基础地址。"
  },
  "agent.providers.api": {
    "label": "接口协议",
    "description": "选择机器人请求 LLM 时的协议。一般来说，绝大部分提供商都会使用 `OpenAI Chat Completions`"
  },
  "agent.providers.provider": {
    "label": "提供者标识",
    "description": "使用一个易辨识的名字标识该模型提供商。\n标识应当以小写字母开头，其余字符支持小写字母、数字和连字符。"
  },
  "agent.providers.defaultContextWindow": {
    "label": "默认上下文窗口",
    "description": "提供者的默认输入 Token 上限。当模型配置了自己的最大输入 Token 上限时，该参数将会被覆盖。"
  },
  "agent.providers.defaultMaxTokens": {
    "label": "默认输出 Token 上限",
    "description": "提供者的默认输出 Token 上限。当模型配置了自己的输出 Token 上限时，该参数将会被覆盖。"
  },
  "agent.providers.defaultInput": {
    "label": "默认多模态支持",
    "description": "选择该提供商默认支持的输入模态。当模型配置了自己的模态配置时，该参数将会被覆盖。"
  },
  "agent.providers.timeoutMs": {
    "label": "请求超时",
    "description": "请求超时时间，单位为毫秒。"
  },
  "agent.providers.streamIdleTimeoutMs": {
    "label": "流式响应空闲超时",
    "description": "流式响应无新内容的最长等待时间，单位为毫秒。"
  },
  "agent.providers.models": {
    "label": "模型清单",
    "description": "配置此提供者允许使用的模型。"
  },
  "agent.providers.models[].id": {
    "label": "模型 ID",
    "description": "填写请求该提供商时需要使用的模型 ID。"
  },
  "agent.providers.models[].name": {
    "label": "模型显示名称",
    "description": "设置模型在控制台中显示的名称。"
  },
  "agent.providers.models[].contextWindow": {
    "label": "模型上下文窗口",
    "description": "设置此模型的输入 Token 上限。"
  },
  "agent.providers.models[].maxTokens": {
    "label": "模型输出 Token 上限",
    "description": "设置此模型的输出 Token 上限。"
  },
  "agent.providers.models[].input": {
    "label": "模型输入类型",
    "description": "选择此模型支持的输入模态。"
  },
  "agent.providers.models[].reasoningEfforts": {
    "label": "推理等级",
    "description": "配置模型支持的推理档位及对应的 API 参数值。"
  },
  "agent.bindings.chat.provider": {
    "label": "提供者",
    "description": "填写用于聊天回复的模型提供商标识。"
  },
  "agent.bindings.chat.model": {
    "label": "模型",
    "description": "填写用于聊天回复的模型 ID。"
  },
  "agent.bindings.chat.reasoningEffort": {
    "label": "思考强度",
    "description": "填写所选模型支持的思考档位。\n此项可留空。"
  },
  "agent.bindings.summary.provider": {
    "label": "提供者",
    "description": "填写用于群聊总结功能的提供者标识。"
  },
  "agent.bindings.summary.model": {
    "label": "模型",
    "description": "填写用于群聊总结功能的模型 ID。"
  },
  "agent.bindings.summary.reasoningEffort": {
    "label": "思考强度",
    "description": "填写所选模型支持的思考档位。\n此项可留空。"
  },
  "komari_search.search_enabled": {
    "label": "启用联网搜索",
    "description": "启用后，Agent 在执行回复等指令时将可以进行联网搜索"
  },
  "komari_search.search_provider": {
    "label": "搜索提供者",
    "description": "配置联网搜索服务的提供方"
  },
  "komari_search.search_api_key": {
    "label": "搜索服务密钥",
    "description": "联网搜索服务的 API Key"
  },
  "komari_search.max_results": {
    "label": "搜索结果上限",
    "description": "配置请求搜索服务时，最大可以返回的结果数量上限"
  },
  "komari_search.result_content_limit": {
    "label": "搜索正文长度上限",
    "description": "配置每条搜索结果正文在超出多少字符数时进行截断"
  },
  "komari_search.search_timeout_seconds": {
    "label": "搜索总时限",
    "description": "向联网搜索服务请求联网搜索结果时的超时时长（秒）"
  },
  "komari_search.tavily_include_answer": {
    "label": "包含 Tavily 答案摘要",
    "description": "是否包含 Tavily 答案摘要"
  },
  "komari_search.tavily_search_depth": {
    "label": "Tavily 搜索深度",
    "description": "Tavily 搜索深度：basic（快速）/ advanced（深入）"
  },
  "komari_search.exa_search_type": {
    "label": "Exa 搜索类型",
    "description": "Exa 搜索类型：neural / keyword / auto"
  },
  "komari_search.exa_fetch_format": {
    "label": "Exa 抓取正文格式",
    "description": "Exa 抓取正文格式：text / highlights / summary"
  },
  "komari_search.fetch_enabled": {
    "label": "启用网页抓取",
    "description": "是否启用网页抓取"
  },
  "komari_search.fetch_max_urls": {
    "label": "单次抓取网址上限",
    "description": "单次抓取允许的最大 URL 数量"
  },
  "komari_search.fetch_content_limit": {
    "label": "抓取正文长度上限",
    "description": "配置抓取正文在超出多少字符数时进行截断"
  },
  "komari_search.fetch_timeout_seconds": {
    "label": "抓取总时限",
    "description": "向联网搜索服务请求网页抓取结果时的超时时长（秒）"
  },
  "komari_search.circuit_breaker_failure_threshold": {
    "label": "熔断失败次数",
    "description": "在连续请求失败多少次后，暂时停用联网搜索服务。"
  },
  "komari_search.circuit_breaker_recovery_seconds": {
    "label": "熔断恢复等待时间",
    "description": "服务停用后，等待多少时间重试服务是否恢复。单位为秒。"
  },
  "komari_memory.hindsight_base_url": {
    "label": "HindSight 服务地址",
    "description": "Hindsight 服务基础地址"
  },
  "komari_memory.hindsight_bank_id": {
    "label": "HindSight bank ID",
    "description": "填写需要使用的 Hindsight 记忆库 bank ID"
  },
  "komari_memory.hindsight_api_key": {
    "label": "HindSight 服务 API 密钥",
    "description": "连接到 Hindsight 服务需要的 API key"
  },
  "komari_memory.hindsight_request_timeout_seconds": {
    "label": "记忆服务请求超时",
    "description": "Hindsight 单次请求超时（秒）"
  },
  "komari_memory.hindsight_recovery_interval_seconds": {
    "label": "记忆服务恢复探测间隔",
    "description": "Hindsight 失败后的恢复探测最小间隔（秒）"
  },
  "komari_knowledge.knowledge_enabled": {
    "label": "启用知识检索",
    "description": "是否启用知识库检索"
  },
  "komari_knowledge.layer1_limit": {
    "label": "关键词检索返回上限",
    "description": "Layer 1 关键词匹配最大返回数量"
  },
  "komari_knowledge.layer2_limit": {
    "label": "向量检索返回上限",
    "description": "Layer 2 向量检索最大返回数量"
  },
  "komari_knowledge.similarity_threshold": {
    "label": "相似度阈值",
    "description": "向量相似度阈值，低于此值的结果将被过滤"
  },
  "komari_knowledge.total_limit": {
    "label": "结果条数上限",
    "description": "总返回结果数量上限"
  },
  "komari_chat.knowledge_enabled": {
    "label": "启用聊天知识库",
    "description": "开启后，除去调用记忆系统召回，也会一并召回可供用户编辑的知识库。"
  },
  "komari_chat.knowledge_limit": {
    "label": "聊天知识库检索数量",
    "description": "配置检索知识库时，最高可召回的数量限制"
  },
  "komari_knowledge.query_rewrite_rules": {
    "label": "替换规则",
    "description": "配置查询重写规则，左侧为待替换词，右侧为替换词"
  },
  "komari_help.help_enabled": {
    "label": "启用帮助指令",
    "description": "开启后，用户可通过 `.help` 命令查找所有的指令帮助文本。"
  },
  "komari_help.auto_scan_on_startup": {
    "label": "启动时自动扫描插件",
    "description": "启动时是否自动扫描插件元数据中的 usage 字段，并自动生成帮助文档"
  },
  "komari_help.disabled_auto_help_plugins": {
    "label": "禁止自动生成帮助的插件",
    "description": "在这里配置不需要自动生成帮助文档的插件名列表"
  },
  "komari_help.default_result_limit": {
    "label": "命令返回数量",
    "description": "当用户调用 help 命令检索时，可以返回的最大结果数量"
  },
  "komari_help.layer1_limit": {
    "label": "关键词检索返回上限",
    "description": "配置第一轮使用关键词检索时，最大可召回的结果数量"
  },
  "komari_help.layer2_limit": {
    "label": "向量检索返回上限",
    "description": "配置第二轮使用向量检索时，最大可召回的结果数量"
  },
  "komari_help.similarity_threshold": {
    "label": "向量相似度阈值",
    "description": "配置当向量检索的相似度为多少时，才召回结果。范围为 0-1。"
  },
  "komari_help.total_limit": {
    "label": "总返回数量上限",
    "description": "配置两轮检索总共可以召回的结果数量上限"
  },
  "komari_help.show_category_emoji": {
    "label": "显示分类表情符号",
    "description": "展示结果时是否在分类前设置显示分类 emoji"
  },
  "komari_help.max_content_preview_length": {
    "label": "帮助内容预览长度上限",
    "description": "配置 help 指令最终展示检索结果时，可以预览帮助文本的最大长度"
  },
  "komari_help.max_reply_result_count": {
    "label": "帮助回复展示数量上限",
    "description": "配置 help 指令最终展示检索结果时，可以预览帮助条目的最大数量"
  },
  "komari_help.query_rewrite_rules": {
    "label": "查询替换规则",
    "description": "配置后，将会根据下述规则替换用户输入的部分内容。"
  },
  "komari_custom.knowledge_proposals_enabled": {
    "label": "启用知识提案",
    "description": "启用后，机器人将会允许用户发起加入知识库投票，通过后的提案将会被加入知识库。"
  },
  "komari_custom.required_votes": {
    "label": "提案通过票数",
    "description": "提案通过所需票数。"
  },
  "komari_custom.vote_emoji_id": {
    "label": "投票表情 ID",
    "description": "投票使用的 QQ 表情 ID。"
  },
  "komari_custom.proposal_expire_hours": {
    "label": "提案过期时间",
    "description": "投票提案过期时间，单位为小时。"
  },
  "komari_custom.list_chunk_size": {
    "label": "提案每页数量",
    "description": "列表每页显示的提案数量。"
  },
  "komari_custom.max_proposals_per_user": {
    "label": "单人提案上限",
    "description": "单个用户同时处于投票阶段的提案数上限。"
  },
  "komari_custom.redis_db": {
    "label": "Redis 数据库编号",
    "description": "知识提案使用的 Redis 数据库编号。"
  },
  "group_history_summary.summary_enabled": {
    "label": "启用群聊总结",
    "description": "开启后，机器人将会响应用户的群聊总结请求。\n注意：即使关闭了该开关，也不会暂停已经开始的总结会话。"
  },
  "group_history_summary.redis_db": {
    "label": "Redis 数据库编号",
    "description": "群总结使用的 Redis 数据库编号"
  },
  "group_history_summary.summary_lock_ttl_seconds": {
    "label": "总结任务锁租约时长",
    "description": "群总结分布式锁租约时长（秒），运行中会自动续租"
  },
  "group_history_summary.summary_planning_round_limit": {
    "label": "总结规划工具循环上限",
    "description": "群聊总结 Agent 在规划阶段可以进行的工具循环上限轮数。"
  },
  "group_history_summary.summary_default_count": {
    "label": "默认总结条数",
    "description": "用户未指定总结范围时，默认在首轮提示词中向 Agent 发送的近期上下文条目数量。"
  },
  "group_history_summary.min_summary_count": {
    "label": "最小总结条数",
    "description": "配置 Agent 最少可接收到的近期上下文条目数量。"
  },
  "group_history_summary.max_summary_count": {
    "label": "最大总结条数",
    "description": "配置 Agent 最大可接收到的近期上下文条目数量。"
  },
  "group_history_summary.fetch_batch_size": {
    "label": "历史消息单次拉取条数",
    "description": "当 Agent 调用工具拉取聊天记录时，单次可以拉取的条数。"
  },
  "group_history_summary.history_min_coverage_ratio": {
    "label": "历史消息最低覆盖比例",
    "description": "当 Agent 获取历史记录失败时，需要至少获取多少比例的原定条数才继续总结。"
  },
  "group_history_summary.summary_tool_scan_limit": {
    "label": "总结工具扫描历史上限",
    "description": "当 Agent 调用工具拉取聊天记录时，总结工具可以获取的聊天历史上限条目数量。"
  },
  "group_history_summary.layout_params": {
    "label": "总结图片布局参数",
    "description": "总结图片布局参数"
  },
  "group_history_summary.layout_params.char_enabled": {
    "label": "显示角色图片",
    "description": "控制总结图片是否显示角色图片。"
  },
  "group_history_summary.layout_params.bg_color": {
    "label": "背景颜色",
    "description": "总结图片的背景颜色。"
  },
  "group_history_summary.layout_params.title_color": {
    "label": "标题颜色",
    "description": "标题文字颜色。"
  },
  "group_history_summary.layout_params.body_color": {
    "label": "正文颜色",
    "description": "正文文字颜色。"
  },
  "group_history_summary.layout_params.canvas_width": {
    "label": "画布宽度",
    "description": "总结图片的宽度，单位为像素。"
  },
  "group_history_summary.layout_params.canvas_height": {
    "label": "画布高度",
    "description": "总结图片的高度，单位为像素。"
  },
  "group_history_summary.layout_params.title_x": {
    "label": "标题横坐标",
    "description": "标题起点的横向位置，单位为像素。"
  },
  "group_history_summary.layout_params.title_y": {
    "label": "标题纵坐标",
    "description": "标题起点的纵向位置，单位为像素。"
  },
  "group_history_summary.layout_params.title_size": {
    "label": "标题字号",
    "description": "标题文字大小。"
  },
  "group_history_summary.layout_params.body_x": {
    "label": "正文横坐标",
    "description": "正文起点的横向位置，单位为像素。"
  },
  "group_history_summary.layout_params.body_y": {
    "label": "正文纵坐标",
    "description": "正文起点的纵向位置，单位为像素。"
  },
  "group_history_summary.layout_params.body_size": {
    "label": "正文字号",
    "description": "正文文字大小。"
  },
  "group_history_summary.layout_params.body_line_gap": {
    "label": "正文行间距",
    "description": "正文行间的距离，单位为像素。"
  },
  "group_history_summary.layout_params.body_max_width": {
    "label": "正文宽度上限",
    "description": "正文区域的宽度上限，单位为像素。"
  },
  "group_history_summary.layout_params.char_scale": {
    "label": "角色图片缩放比例",
    "description": "设置角色图片的缩放比例。"
  },
  "group_history_summary.layout_params.char_max_height_ratio": {
    "label": "角色图片高度比例上限",
    "description": "角色图片相对画布高度的最大比例。"
  },
  "group_history_summary.layout_params.char_x_offset": {
    "label": "角色图片横向偏移",
    "description": "角色图片的横向偏移，单位为像素。"
  },
  "group_history_summary.layout_params.char_y_offset": {
    "label": "角色图片纵向偏移",
    "description": "角色图片的纵向偏移，单位为像素。"
  },
  "sr.sr_enabled": {
    "label": "启用神人榜",
    "description": "是否启用 sr 指令抽取神人榜"
  },
  "sr.list_chunk_size": {
    "label": "神人榜每页条数",
    "description": "list 命令每页显示条数"
  },
  "sr.redis_db": {
    "label": "Redis 数据库编号",
    "description": "神人榜插件使用的 Redis 数据库编号"
  },
  "sr.sr_list": {
    "label": "安科神人榜列表",
    "description": "配置位于抽取池中的神人榜列表"
  },
  "komari_roulette.roulette_enabled": {
    "label": "启用轮盘",
    "description": "开启后，将可以通过指令游玩轮盘小游戏。"
  },
  "komari_roulette.action_copy_pool": {
    "label": "动作文案",
    "description": "成功动作结果句文案池"
  },
  "komari_roulette.action_copy_pool.created": {
    "label": "新局创建文案",
    "description": "可用占位符：{name}。"
  },
  "komari_roulette.action_copy_pool.joined": {
    "label": "加入对局文案",
    "description": "可用占位符：{name}。"
  },
  "komari_roulette.action_copy_pool.left": {
    "label": "退出对局文案",
    "description": "可用占位符：{name}。"
  },
  "komari_roulette.action_copy_pool.host_transferred": {
    "label": "局主变更文案",
    "description": "可用占位符：{name}。"
  },
  "komari_roulette.action_copy_pool.started": {
    "label": "游戏开始文案",
    "description": "可用占位符：{name}。"
  },
  "komari_roulette.action_copy_pool.shoot": {
    "label": "射击文案",
    "description": "可用占位符：{name}、{kind}。"
  },
  "komari_roulette.action_copy_pool.reloaded": {
    "label": "装填文案",
    "description": "可用占位符：{name}、{kind}。"
  },
  "komari_roulette.action_copy_pool.turn_ended": {
    "label": "回合结束文案",
    "description": "可用占位符：{name}、{kind}。"
  },
  "komari_roulette.action_copy_pool.forfeited": {
    "label": "弃权文案",
    "description": "可用占位符：{name}。"
  },
  "komari_roulette.action_copy_pool.item_used": {
    "label": "使用道具文案",
    "description": "可用占位符：{name}。"
  },
  "komari_roulette.action_copy_pool.item_discarded": {
    "label": "丢弃道具文案",
    "description": "可用占位符：{name}。"
  },
  "komari_roulette.action_copy_pool.item_choice_pending": {
    "label": "获得道具文案",
    "description": "可用占位符：{name}、{kind}。"
  },
  "komari_roulette.action_copy_pool.item_choice_updated": {
    "label": "奖励选择更新文案",
    "description": "可用占位符：{name}、{kind}。"
  },
  "komari_roulette.action_copy_pool.lock_used": {
    "label": "使用锁文案",
    "description": "可用占位符：{actor}、{target}、{tag}。"
  },
  "komari_roulette.final_copy_pool": {
    "label": "轮盘终局文案池",
    "description": "completed 终局文案池"
  },
  "komari_roulette.final_copy_pool.shot": {
    "label": "射击终局文案",
    "description": "每条文案必须包含 {winner}、{event}、{wins}，各出现 1 次。"
  },
  "komari_roulette.final_copy_pool.forfeit": {
    "label": "弃权终局文案",
    "description": "每条文案必须包含 {winner}、{event}、{wins}，各出现 1 次。"
  },
  "komari_roulette.final_copy_pool.timeout": {
    "label": "超时终局文案",
    "description": "每条文案必须包含 {winner}、{event}、{wins}，各出现 1 次。"
  },
  "komari_roulette.item_weight_beer": {
    "label": "啤酒权重",
    "description": "配置抽取道具时，可以直接进行退弹的啤酒道具权重"
  },
  "komari_roulette.item_weight_burst": {
    "label": "连发器权重",
    "description": "配置抽取道具时，可以强行手枪连发两次的连发器道具权重"
  },
  "komari_roulette.item_weight_lock": {
    "label": "锁权重",
    "description": "配置抽取道具时，可以限制某个玩家行动的锁道具权重"
  },
  "komari_roulette.item_weight_magnifier": {
    "label": "放大镜权重",
    "description": "配置抽取道具时，可以直接看到枪内已上膛子弹的放大镜道具权重"
  },
  "komari_sentry.sentry_enabled": {
    "label": "启用错误上报",
    "description": "是否启用 Sentry 错误上报"
  },
  "komari_sentry.dsn": {
    "label": "Sentry 连接地址",
    "description": "配置 Sentry DSN。未配置时不会初始化。"
  },
  "komari_sentry.environment": {
    "label": "Sentry 环境标识",
    "description": "Sentry environment（为空时回退 ENVIRONMENT 环境变量）"
  },
  "komari_sentry.release": {
    "label": "Sentry 发布版本标识",
    "description": "Sentry release（可选）"
  },
  "komari_sentry.shutdown_timeout": {
    "label": "关闭阶段发送超时",
    "description": "关闭阶段 flush 超时秒数"
  },
  "komari_sentry.attach_stacktrace": {
    "label": "附带调用栈",
    "description": "是否附加堆栈"
  },
  "komari_sentry.debug": {
    "label": "启用 Sentry 调试日志",
    "description": "是否启用 Sentry SDK debug 日志"
  },
  "komari_sentry.breadcrumb_level": {
    "label": "诊断轨迹日志级别",
    "description": "记录为 breadcrumb 的日志级别"
  },
  "komari_sentry.event_level": {
    "label": "错误事件日志级别",
    "description": "转为 Sentry 事件的日志级别"
  },
  "komari_sentry.sentry_logs_level": {
    "label": "Sentry Logs 日志级别",
    "description": "发送到 Sentry Logs 的日志级别"
  },
  "komari_sentry.max_breadcrumbs": {
    "label": "诊断轨迹数量上限",
    "description": "最大 breadcrumb 数量"
  },
  "komari_sentry.send_default_pii": {
    "label": "发送个人信息",
    "description": "是否向 Sentry 上报 user 上下文（用户标识）；其余诊断数据默认全量上报并仅脱敏凭据"
  },
  "komari_sentry.error_sample_rate": {
    "label": "错误事件采样率",
    "description": "错误事件采样率（sample_rate）"
  },
  "komari_sentry.profiles_sample_rate": {
    "label": "性能剖析采样率",
    "description": "性能 profile 采样率（profiles_sample_rate）"
  },
  "komari_sentry.traces_sample_rate": {
    "label": "事务追踪采样率",
    "description": "事务追踪采样率（traces_sample_rate）"
  },
  "console-account.username": {
    "label": "管理员用户名",
    "description": "控制台管理员的用户名。"
  },
  "console-account.current-password": {
    "label": "当前密码",
    "description": "输入当前密码。"
  },
  "console-account.new-password": {
    "label": "新密码",
    "description": "使用 15 至 128 个字符。\n新密码必须与当前密码不同。"
  },
  "console-account.confirm-password": {
    "label": "确认新密码",
    "description": "再次输入新密码。"
  }
} as const satisfies Record<string, SettingsFieldCopyEntry>;

export type SettingsFieldCopyKey = keyof typeof SETTINGS_FIELD_COPY;

export function splitCopyLines(text: string): readonly string[] {
  return text ? text.split("\n") : [];
}

export function formatRowLabel(fieldLabel: string, rowNumber: number): string {
  return SETTINGS_TEXT_COPY.G09.replace("{字段名}", fieldLabel).replace(
    "{行号}",
    String(rowNumber),
  );
}

export function formatQueryRuleLabel(fieldLabel: string, rowNumber: number): string {
  return SETTINGS_TEXT_COPY.G10.replace("{字段名}", fieldLabel).replace(
    "{行号}",
    String(rowNumber),
  );
}

export function formatReplacementRuleLabel(fieldLabel: string, rowNumber: number): string {
  return SETTINGS_TEXT_COPY.G11.replace("{字段名}", fieldLabel).replace(
    "{行号}",
    String(rowNumber),
  );
}

export function formatRemoveRowLabel(rowNumber: number): string {
  return SETTINGS_TEXT_COPY.G08.replace("{行号}", String(rowNumber));
}

export function formatModelEntryTitle(index: number): string {
  return SETTINGS_TEXT_COPY["model.entry"].replace("{序号}", String(index));
}
