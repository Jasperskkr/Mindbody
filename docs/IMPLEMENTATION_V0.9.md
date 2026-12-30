# V0.9 双视角知识库交接与验收

2026-12-30 · [学习与技术路线](KNOWLEDGE_STUDY.md) · [维护流程](KNOWLEDGE_MAINTENANCE.md) · [检索原理](KNOWLEDGE_RETRIEVAL.md)

## 这一批核对了什么

在 V0.8 基础上新增 9 个来源、16 张卡。对原有 3 个来源及 4 张卡重新核对并保留稳定 ID。共 12 个来源、20 张卡，两个知识域各 10 张。以下书目来自作者目录，卡片所用具体段落见知识库的「查看出处与核对记录」。

| 来源与原文 | 来源 ID | 关联卡片 |
| --- | --- | --- |
| [Caring for Your Mental Health](https://www.nimh.nih.gov/health/topics/caring-for-your-mental-health) | SRC-NIMH-SELFCARE | PSY-SELFCARE-01, PSY-SLEEP-01 |
| [黄帝内经·素问第一卷](https://zh.wikisource.org/wiki/黃帝內經/素問第一卷) | SRC-SUWEN-01 | TCM-DAILY-01, TCM-SEASONS-01 |
| [WHO international standard terminologies on traditional Chinese medicine](https://www.who.int/publications/i/item/9789240042322) | SRC-WHO-TCM-TERMS | TCM-FRAME-01 |
| [Stress](https://www.who.int/news-room/questions-and-answers/item/stress) | SRC-WHO-STRESS | PSY-STRESS-01, PSY-NEWS-01 |
| [I’m So Stressed Out! Fact Sheet](https://www.nimh.nih.gov/health/publications/so-stressed-out-fact-sheet) | SRC-NIMH-STRESS | PSY-WORRY-01, PSY-JOURNAL-01 |
| [Social Connection](https://www.cdc.gov/social-connectedness/about/index.html) | SRC-CDC-SOCIAL | PSY-SUPPORT-01 |
| [About Sleep](https://www.cdc.gov/sleep/about/index.html) | SRC-CDC-SLEEP | PSY-QUALITY-01, PSY-DIARY-01 |
| [Improving sleep quality leads to better mental health: A meta-analysis of randomised controlled trials](https://eprints.whiterose.ac.uk/178923/7/1-s2.0-S1087079221001416-main.pdf) | SRC-SCOTT-SLEEP | PSY-META-01 |
| [中国公民中医养生保健素养](https://www.szft.gov.cn/bmxx_qt/jkjy/jkzx/content/post_10799424.html) | SRC-CN-LITERACY | TCM-LIFE-01, TCM-EMOTION-01, TCM-MOVEMENT-01 |
| [中医药健康促进行动（附件 3）](https://www.nhc.gov.cn/guihuaxxs/c100133/202504/b5d296bc536e42aa95baead98e792c67/files/1745214586421_69934.pdf) | SRC-NHC-ACTION | TCM-RHYTHM-01, TCM-READING-01 |
| [Qigong: What You Need To Know](https://www.nccih.nih.gov/health/qigong-what-you-need-to-know) | SRC-NCCIH-QIGONG | TCM-QIGONG-01 |
| [Effects of Tai Chi or Exercise on Sleep in Older Adults With Insomnia: A Randomized Clinical Trial](https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2776441) | SRC-SIU-TAICHI | TCM-TRIAL-01 |

## 证据边界

- 15 张健康教育卡、2 张传统文本卡、1 张术语卡和 2 张研究卡。所有卡均为原创转述。材料类别不等同于证据质量等级。
- 来源核对由本次 AI 辅助整理完成。核对了列出的网页、章节或论文段落，未做古籍校勘、系统综述、原始数据复算或临床审核。20 张卡均未经过合格专业人员审核。
- 研究卡核对了题名、期刊、作者、发表年、DOI、研究对象和结局。两篇论文的出版页或馆藏版显示 CC BY。其余 10 个来源未核定全文复制授权。本批不导入全文，不把许可范围自动扩大至模型训练。
- 原文定位与版本可追溯到本次核对材料。网页内容可能变化，未建立不可变原文档案和自动撤稿监控。维护者应留意期刊更新，证据变化时撤回或重新审核，离线页面需刷新。

## 代码路径

1. 首页打开 `src/pages/knowledge/index.vue`。搜索框匹配正式卡和来源元数据，双域可各自为空。学习不要求当天记录。复制出处链接由用户主动触发。
2. `backend/knowledge_models.py` 中 Study 定义论文信息。发布时拒绝不完整的研究范围、重复 DOI、空白核对说明和占位定位。有效论文卡需提供明确关键词，不使用日常指标标签。
3. 检索规则只在 `knowledge/retrieval.json` 定义。`pnpm knowledge:build` 重建两端实现、快照和版本清单。应用版本 0.9.0，检索规则版本 3，健康存储仍为 v1。
4. `scripts/knowledge.py` 的 study 在读取前核验本地快照，用空标签分域检索，不读取个人信息或调用模型。结果可作为未来研究助手的只读输入。
5. 学习页和身心洞察共用 `src/components/StudyDetails.vue`，每篇研究展示人群、对照、结局、作者与 DOI。原有洞察授权、风险拦截和引用验证继续生效。

## 验证

- `pnpm check` 通过。正式快照哈希前缀为 `40cd68bb92f0`。类型检查、75 项 Node 测试、33 项 Python 测试和 H5 生产构建均通过。
- 校验 48 组跨语言检索结果、12 个指定主题首位命中、无关问题、单域缺失、来源绑定和研究卡限制。它们是固定回归样例，不能作为医学准确率或未知问题检索效果的估计。
- 用隔离的 Edge 上下文验证 H5，开发端口 5919，生产构建端口 5920。320、390、768、1280px 下首页与知识库无水平溢出。验证双域阅读、论文筛选、DOI 查找、展开出处、切换单域、清空和返回。阅读过程没有请求本机 API。
- 用虚构记录和本机 Mock 验证「睡眠研究」追问。取消时没有 POST，明确授权后发出一次 POST，两个引用详情各自显示正确 DOI。未调用真实大模型，未接触日常浏览器记录。
- 未验证真机、微信小程序、App、真实模型或外部网络长期可用性。未训练模型，未新增项目依赖，未部署。
