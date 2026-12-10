import type { DigestDay } from '../types/digest'
import { INSIGHT_API_ORIGIN } from './insight-api'

/** 读取最新一日的每日精选；数据由本地抓取脚本生成，仅含标题/链接/来源/导读。 */
export async function loadDigest(): Promise<DigestDay> {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${INSIGHT_API_ORIGIN}/api/digest`, method: 'GET', timeout: 25000,
      success: (response) => {
        if (response.statusCode !== 200) { reject(new Error('每日精选服务暂不可用，请稍后重试。')); return }
        const data = response.data as DigestDay
        if (!data || data.schemaVersion !== 1 || !Array.isArray(data.entries)) { reject(new Error('每日精选数据格式异常。')); return }
        resolve(data)
      },
      fail: () => reject(new Error('无法连接本机服务（8000）。请先启动本机 API，或运行抓取脚本生成精选。')),
    })
  })
}
