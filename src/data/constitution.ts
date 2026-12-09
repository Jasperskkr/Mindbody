import type { AssessmentScale } from '../types/screening'

const options = [
  { value: 1, label: '没有' },
  { value: 2, label: '很少' },
  { value: 3, label: '有时' },
  { value: 4, label: '经常' },
  { value: 5, label: '总是' },
]

// 九种体质（参考版）：依据《中医体质分类与判定》(GB/T 46939-2025) 思路整理的代表性条目。
// 各体质条目按 1–5 计分，转化分 = [(原始分 − 条目数) / (条目数 × 4)] × 100，仅用于养生参考。
export const tcmConstitution: AssessmentScale = {
  id: 'tcm-constitution',
  category: 'constitution',
  name: '中医体质辨识（九种体质）',
  shortName: '体质辨识',
  instruction: '请根据最近一年的实际感受，选择最符合的选项。没有对错之分，凭第一感觉作答即可。',
  recall: '最近一年',
  options,
  resultKind: 'dimensions',
  transform: true,
  dimensions: [
    { id: 'pinghe', label: '平和质', description: '阴阳气血调和，体态适中、精力充沛、适应力强，是理想的健康状态。' },
    { id: 'qixu', label: '气虚质', description: '元气不足，易疲乏、气短、自汗，常见于容易累、懒得动。' },
    { id: 'yangxu', label: '阳虚质', description: '阳气不足，怕冷、手脚发凉，喜暖畏寒。' },
    { id: 'yinxu', label: '阴虚质', description: '阴液亏少，口干咽燥、手足心热，常见于偏瘦、怕热。' },
    { id: 'tanshi', label: '痰湿质', description: '痰湿凝聚，形体偏胖、腹部松软、口黏痰多。' },
    { id: 'shire', label: '湿热质', description: '湿热内蕴，面油、易生痤疮、口苦、大便黏滞。' },
    { id: 'xueyu', label: '血瘀质', description: '血行不畅，肤色晦暗、易有瘀斑、口唇偏黯。' },
    { id: 'qiyu', label: '气郁质', description: '气机郁滞，情绪低沉、多愁善感、易焦虑紧张。' },
    { id: 'tebing', label: '特禀质', description: '先天禀赋特殊，易过敏、易打喷嚏、皮肤易起风团。' },
  ],
  items: [
    { id: 'ph-1', text: '您精力充沛吗？', kind: 'likert', dimensionId: 'pinghe' },
    { id: 'ph-2', text: '您能适应自然环境和社会环境的变化吗？', kind: 'likert', dimensionId: 'pinghe' },
    { id: 'ph-3', text: '您睡眠良好吗？', kind: 'likert', dimensionId: 'pinghe' },
    { id: 'ph-4', text: '您性格开朗、心态平和吗？', kind: 'likert', dimensionId: 'pinghe' },
    { id: 'ph-5', text: '您面色红润、目光有神吗？', kind: 'likert', dimensionId: 'pinghe' },
    { id: 'ph-6', text: '您很少生病、身体抵抗力好吗？', kind: 'likert', dimensionId: 'pinghe' },

    { id: 'qx-1', text: '您容易疲乏吗？', kind: 'likert', dimensionId: 'qixu' },
    { id: 'qx-2', text: '您容易气短（呼吸短促、接不上气）吗？', kind: 'likert', dimensionId: 'qixu' },
    { id: 'qx-3', text: '您容易心慌吗？', kind: 'likert', dimensionId: 'qixu' },
    { id: 'qx-4', text: '您容易头晕或站起时晕眩吗？', kind: 'likert', dimensionId: 'qixu' },
    { id: 'qx-5', text: '您比别人容易患感冒吗？', kind: 'likert', dimensionId: 'qixu' },
    { id: 'qx-6', text: '您喜欢安静、懒得说话吗？', kind: 'likert', dimensionId: 'qixu' },
    { id: 'qx-7', text: '您活动量稍大就容易出虚汗吗？', kind: 'likert', dimensionId: 'qixu' },

    { id: 'yx-1', text: '您手脚发凉吗？', kind: 'likert', dimensionId: 'yangxu' },
    { id: 'yx-2', text: '您胃脘部、背部或腰膝部怕冷吗？', kind: 'likert', dimensionId: 'yangxu' },
    { id: 'yx-3', text: '您感到怕冷、衣服比别人穿得多吗？', kind: 'likert', dimensionId: 'yangxu' },
    { id: 'yx-4', text: '您比一般人耐受不了寒冷吗？', kind: 'likert', dimensionId: 'yangxu' },
    { id: 'yx-5', text: '您吃（喝）凉的东西会感到不舒服或怕吃凉的吗？', kind: 'likert', dimensionId: 'yangxu' },
    { id: 'yx-6', text: '您受凉或吃凉东西后容易腹泻吗？', kind: 'likert', dimensionId: 'yangxu' },
    { id: 'yx-7', text: '您比别人容易患感冒吗？', kind: 'likert', dimensionId: 'yangxu' },

    { id: 'yinx-1', text: '您感到手脚心发热吗？', kind: 'likert', dimensionId: 'yinxu' },
    { id: 'yinx-2', text: '您感觉身体或脸上发热吗？', kind: 'likert', dimensionId: 'yinxu' },
    { id: 'yinx-3', text: '您皮肤或口唇干吗？', kind: 'likert', dimensionId: 'yinxu' },
    { id: 'yinx-4', text: '您口唇颜色比一般人红吗？', kind: 'likert', dimensionId: 'yinxu' },
    { id: 'yinx-5', text: '您容易便秘或大便干燥吗？', kind: 'likert', dimensionId: 'yinxu' },
    { id: 'yinx-6', text: '您感到眼睛干涩吗？', kind: 'likert', dimensionId: 'yinxu' },
    { id: 'yinx-7', text: '您感到口干咽燥、总想喝水吗？', kind: 'likert', dimensionId: 'yinxu' },

    { id: 'ts-1', text: '您感到胸闷或腹部胀满吗？', kind: 'likert', dimensionId: 'tanshi' },
    { id: 'ts-2', text: '您感到身体沉重、不轻松吗？', kind: 'likert', dimensionId: 'tanshi' },
    { id: 'ts-3', text: '您腹部肥满松软吗？', kind: 'likert', dimensionId: 'tanshi' },
    { id: 'ts-4', text: '您有额部油脂分泌多的现象吗？', kind: 'likert', dimensionId: 'tanshi' },
    { id: 'ts-5', text: '您上眼睑比别人肿吗？', kind: 'likert', dimensionId: 'tanshi' },
    { id: 'ts-6', text: '您嘴里有黏黏的感觉吗？', kind: 'likert', dimensionId: 'tanshi' },
    { id: 'ts-7', text: '您平时痰多、咽喉部总感到有痰堵着吗？', kind: 'likert', dimensionId: 'tanshi' },

    { id: 'sr-1', text: '您面部或鼻部有油腻感或油亮发光吗？', kind: 'likert', dimensionId: 'shire' },
    { id: 'sr-2', text: '您容易生痤疮或疮疖吗？', kind: 'likert', dimensionId: 'shire' },
    { id: 'sr-3', text: '您感到口苦或嘴里有异味吗？', kind: 'likert', dimensionId: 'shire' },
    { id: 'sr-4', text: '您大便黏滞不爽、有解不尽的感觉吗？', kind: 'likert', dimensionId: 'shire' },
    { id: 'sr-5', text: '您小便时尿道有发热感、尿色浓（深）吗？', kind: 'likert', dimensionId: 'shire' },
    { id: 'sr-6', text: '您带下色黄（女性）或阴囊部位潮湿（男性）吗？', kind: 'likert', dimensionId: 'shire' },

    { id: 'xy-1', text: '您的皮肤在不知不觉中会出现青紫瘀斑吗？', kind: 'likert', dimensionId: 'xueyu' },
    { id: 'xy-2', text: '您两颧部有细微红丝吗？', kind: 'likert', dimensionId: 'xueyu' },
    { id: 'xy-3', text: '您身体上有哪里疼痛吗？', kind: 'likert', dimensionId: 'xueyu' },
    { id: 'xy-4', text: '您面色晦暗或容易出现褐斑吗？', kind: 'likert', dimensionId: 'xueyu' },
    { id: 'xy-5', text: '您容易有黑眼圈吗？', kind: 'likert', dimensionId: 'xueyu' },
    { id: 'xy-6', text: '您容易忘事（健忘）吗？', kind: 'likert', dimensionId: 'xueyu' },
    { id: 'xy-7', text: '您口唇颜色偏黯吗？', kind: 'likert', dimensionId: 'xueyu' },

    { id: 'qy-1', text: '您感到闷闷不乐、情绪低沉吗？', kind: 'likert', dimensionId: 'qiyu' },
    { id: 'qy-2', text: '您容易精神紧张、焦虑不安吗？', kind: 'likert', dimensionId: 'qiyu' },
    { id: 'qy-3', text: '您多愁善感、感情脆弱吗？', kind: 'likert', dimensionId: 'qiyu' },
    { id: 'qy-4', text: '您容易感到害怕或受到惊吓吗？', kind: 'likert', dimensionId: 'qiyu' },
    { id: 'qy-5', text: '您胁肋部或乳房胀痛吗？', kind: 'likert', dimensionId: 'qiyu' },
    { id: 'qy-6', text: '您无缘无故叹气吗？', kind: 'likert', dimensionId: 'qiyu' },
    { id: 'qy-7', text: '您咽喉部有异物感、吐之不出咽之不下吗？', kind: 'likert', dimensionId: 'qiyu' },

    { id: 'tb-1', text: '您没有感冒时也会打喷嚏吗？', kind: 'likert', dimensionId: 'tebing' },
    { id: 'tb-2', text: '您没有感冒时也会鼻塞、流鼻涕吗？', kind: 'likert', dimensionId: 'tebing' },
    { id: 'tb-3', text: '您有因季节、温度变化或异味等原因而咳喘的现象吗？', kind: 'likert', dimensionId: 'tebing' },
    { id: 'tb-4', text: '您容易过敏（对药物、食物、气味、花粉等）吗？', kind: 'likert', dimensionId: 'tebing' },
    { id: 'tb-5', text: '您的皮肤容易起荨麻疹（风团、风疙瘩）吗？', kind: 'likert', dimensionId: 'tebing' },
    { id: 'tb-6', text: '您的皮肤一抓就红、并出现抓痕吗？', kind: 'likert', dimensionId: 'tebing' },
  ],
  reference: {
    title: '中医体质分类与判定（九种体质）',
    authors: '中华中医药学会 / 王琦 等',
    year: '2025',
    source: 'GB/T 46939-2025（国家标准）',
    licenseNote: '依据国标《中医体质分类与判定》思路整理的代表性条目（参考版，非完整国标量表）；原始文献为行业/国家标准，仅供学习与养生参考。',
  },
  disclaimer: '体质辨识仅供养生参考，不是疾病诊断，也不能据此辨证开方或自行用药。如有不适，请咨询合格的中医或医疗专业人员。',
}

export const constitutionScales: AssessmentScale[] = [tcmConstitution]
