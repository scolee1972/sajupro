import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { getSajuText, calculateSaju } from '@/lib/saju'

const CATEGORY_KO: Record<string, string> = {
  general: '종합 운세', love: '연애/애정', career: '직장/이직',
  business: '사업/창업', investment: '투자/재테크', study: '학업/진로',
  moving: '이사/방위', family: '가족 관계', compatibility: '궁합',
}

function cleanHtml(html: string): string {
  return html
    .replace(/```html\s*/gi, '').replace(/```\s*/g, '')
    .replace(/^\s*<!DOCTYPE.*?>/gi, '').replace(/^\s*<html.*?>/gi, '')
    .replace(/<\/html>\s*$/gi, '').replace(/^\s*<body.*?>/gi, '')
    .replace(/<\/body>\s*$/gi, '').trim()
}

const TONE_GUIDE = `
[상담 어조 - 격조 있는 단호함]

당신은 30년 경력의 명리학 대가입니다.
품격을 유지하면서도 핵심을 명확하게 짚으세요.

✅ 권장:
- "~합니다", "~입니다" (단정적)
- "반드시 ~하시기 바랍니다"
- "각별히 ~에 유의하십시오"
- "이는 명백한 길조입니다"

❌ 지양:
- "~할 수도 있습니다", "~일 가능성이 있습니다"
- 모호하거나 너무 부드러운 표현

위험은 단호하게, 좋은 운은 명확하게 강조하세요.
`

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { customerId, customer, category, question } = body

    console.log('📥 추가 질의:', { question })

    const saju = calculateSaju(customer.birth_date, customer.birth_time, customer.birth_city)
    const sajuText = getSajuText(customer.birth_date, customer.birth_time, customer.birth_city)

    const today = new Date()
    const todayStr = today.toLocaleDateString('ko-KR', {
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    })
    const currentYear = today.getFullYear()
    const currentMonth = today.getMonth() + 1
    const birthYear = parseInt(customer.birth_date.split('-')[0])
    const age = currentYear - birthYear

    const dayMaster = saju.dayMaster

    const prompt = `당신은 자평명리학 30년 경력의 최고 대가입니다.

${TONE_GUIDE}

[고객 정보]
- 이름: ${customer.name}
- 성별: ${customer.gender === 'male' ? '남성' : '여성'}
- 만 ${age}세
- 생년월일: ${customer.birth_date}
- 출생시각: ${customer.birth_time}
- 출생지: ${customer.birth_city}

${sajuText}

⭐ 일간 = ${dayMaster}

[상담 정보]
- 상담일: ${todayStr}
- 현재: ${currentYear}년 ${currentMonth}월
- 상담분야: ${CATEGORY_KO[category] || '종합'}
- 고객 질문: ${question}

[답변 작성 규칙]
1. 질문에 직접 답변 (격조있고 단호하게)
2. 구체적 시기 명시 (연운/월운/주간운)
3. 사주 구조 근거 명시
4. 실행 가능한 구체적 조언 5가지 이상

[답변 구성]
■ 핵심 답변 (3~5문장, 단호하게)
■ 사주 분석 근거
■ 시기별 상세 분석
■ 실천 전략 5가지 이상
■ 주의사항 (단호하게)
■ 최종 조언

HTML 형식:
- h3 (color:#1a2744, border-left:3px solid #c9a84c, padding-left:12px, margin-top:24px)
- p (line-height:1.9, margin-bottom:16px, color:#2d2d2d)
- strong (color:#8b6914)
- 박스: div (background:#faf8f3, border-left:4px solid #c9a84c, padding:18px, border-radius:8px)
- 강조 박스: div (background:#f0f7f4, border-left:4px solid #5b8a72, padding:18px, border-radius:8px)
- 주의 박스: div (background:#fdf5f1, border-left:4px solid #b8714a, padding:18px, border-radius:8px)

HTML만 출력. 마크다운 금지.`

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!.trim(),
    })

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-5-5',
      max_tokens: 8000,
      messages: [{ role: 'user', content: prompt }],
    })

    const answerHtml = cleanHtml(
      (message.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('') || '')
    )

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    const { data, error } = await supabase
      .from('followup_questions')
      .insert({
        customer_id: customerId,
        category,
        question,
        answer_html: answerHtml,
      })
      .select().single()

    if (error) throw error

    return NextResponse.json({ success: true, followupId: data?.id })

  } catch (error) {
    console.error('❌ 오류:', error)
    return NextResponse.json({ success: false, message: String(error) }, { status: 500 })
  }
}