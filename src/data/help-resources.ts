// 求助与危机转介资源（单一事实来源）。
// 只提供经过核对的求助入口，不提供紧急救援、诊断或治疗；号码可能调整，请以官方发布为准。
export interface HelpResource {
  id: string
  name: string
  contact: string
  note: string
  /** 官方/来源页面，便于自行核对；仅作展示，不会在应用内联网抓取。 */
  source: string | null
}

export const safetyGuidance =
  '如果此刻可能伤害自己或他人，或有急性身体危险，请立即拨打当地急救或报警电话（120 / 110），并请可信任的人陪伴，不要独自应对。此应用无法提供紧急救援。'

export const helpResources: HelpResource[] = [
  {
    id: 'psych-12356',
    name: '全国统一心理援助热线',
    contact: '12356',
    note: '国家卫生健康委设立的全国心理援助热线，可提供心理支持。',
    source: 'https://www.gov.cn/zhengce/zhengceku/202412/content_6994470.htm',
  },
  {
    id: 'beijing-crisis',
    name: '北京心理危机研究与干预中心',
    contact: '010-82951332',
    note: '提供心理危机干预支持。',
    source: 'https://www.crisis.org.cn/',
  },
  {
    id: 'hope-24',
    name: '希望24热线（生命教育与危机干预）',
    contact: '400-161-9995',
    note: '提供危机干预与心理支持。',
    source: 'http://www.hope9995.com/',
  },
]

export const helpNote =
  '号码与开放时间可能调整，请以官方最新发布为准。以上为求助资源参考，本应用不提供紧急救援、诊断或治疗；持续困扰或影响生活时，请联系合格的医疗或心理专业人员。'
