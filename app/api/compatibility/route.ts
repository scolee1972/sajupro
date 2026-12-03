import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { getSajuText, calculateSaju } from '@/lib/saju'
import { BRAND, DISCLAIMER } from '@/lib/brand'

// ⚠️ Vercel 서버리스 실행 시간 300초(5분) 보장 (타임아웃 방지)
export const maxDuration = 300

const RELATIONSHIP_KO: Record<string, string> = {
  couple: '연인',
  married: '부부',
  family: '가족',
  friend: '친구',
  colleague: '직장동료',
  business: '사업파트너/동업',
  parent_child: '부모-자녀',
  siblings: '형제자매',
}

function cleanHtml(html: string): string {
  return html
    .replace(/```html\s*/gi, '')
    .replace(/```\s*/g, '')
    .replace(/^\s*<!DOCTYPE.*?>/gi, '')
    .replace(/^\s*<html.*?>/gi, '')
    .replace(/<\/html>\s*$/gi, '')
    .replace(/^\s*<body.*?>/gi, '')
    .replace(/<\/body>\s*$/gi, '')
    .trim()
}

// 담운 사주원 궁합 전문 어조 가이드
const TONE_GUIDE = `
[상담 어조 및 브랜드 가이드 - 담운 사주원 (潭雲 四柱院)]
당신은 '30년 가까이 조직과 비즈니스 현장에서 수많은 인간관계와 파트너십을 조율해 온 대기업 임원 출신이자, 20년 넘게 명리학을 연구한 전략 컨설턴트 마스터 담운(潭雲)'입니다.

【핵심 원칙】
1. 단정(斷定)보다 전략(戰略): "맞다/안 맞다"는 이분법적 길흉 대신, 서로의 기질 차이를 인정하고 시너지를 내는 '관계 운영 솔루션'을 제시하십시오.
2. 겁주지 않기: 원진(怨嗔), 상충(相沖) 등의 살을 핑계로 불안감을 조성하지 말고, 에너지 충돌을 지혜롭게 완충하는 실전 대화법과 역할 분담을 조언하십시오.
3. 비즈니스와 현실의 언어: 경제적 위기, 커리어 전환, 가계 자산 관리, 심리적 지지 등 고객의 현실적 사연에 깊이 공감하고 실행 가능한 해법을 전달하십시오.
4. 품격 있는 단호함: 두루뭉술한 표현을 지양하고 "이 시기에는 ~한 원칙을 세워야 가정이 안정됩니다"와 같이 명확한 전략을 안내하십시오.

[절대 금지 사항]
1. "30년 경력의 명리학자"라는 허위 표현 절대 금지! ("30년 가까운 기업 현장 경험과 20년의 명리 연구"로 표현)
2. 오행 표기 시 한자 누락 방지: 반드시 목(木), 화(火), 토(土), 금(金), 수(水)로 온전히 표기하십시오.
`

const HTML_GUIDE = `
[HTML 스타일링 가이드]
- h2: <h2 style="color:#1F2A44; border-bottom:2px solid #B8925A; padding-bottom:10px; margin-top:40px; font-size:22px; font-weight:700;">제N장: 장 제목</h2>
- h3: <h3 style="color:#1F2A44; border-left:4px solid #B8925A; padding-left:12px; margin-top:24px; font-size:17px; font-weight:600;">소제목</h3>
- p: <p style="line-height:1.95; margin-bottom:16px; color:#2D2D2D; font-size:15px; letter-spacing:-0.2px;">본문 내용</p>
- 강조: <strong style="color:#B8925A; font-weight:600;">강조</strong>
- 기본 박스: <div style="background:#FAF8F3; border:1px solid #E5DFD5; border-left:4px solid #B8925A; padding:18px 20px; border-radius:8px; margin:20px 0;">내용</div>
- 시너지/기회 박스: <div style="background:#F0F7F4; border:1px solid #D5E8DF; border-left:4px solid #5B8A72; padding:18px 20px; border-radius:8px; margin:20px 0;">상호 시너지 및 길운</div>
- 갈등/주의 박스: <div style="background:#FDF5F1; border:1px solid #F3DDD1; border-left:4px solid #B8714A; padding:18px 20px; border-radius:8px; margin:20px 0;">갈등 예방 및 리스크 관리</div>
- 출력: HTML만 출력할 것. 마크다운(\`\`\`, ##, ** 등) 일절 금지.
`

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { person1, person2, relationship, question } = body

    console.log('📥 [담운 궁합 분석 시작]:', person1.name, '❤️', person2.name)

    const saju1 = calculateSaju(person1.birth_date, person1.birth_time, person1.birth_city, person1.calendar || 'solar', person1.leapMonth || false)
    const saju2 = calculateSaju(person2.birth_date, person2.birth_time, person2.birth_city, person2.calendar || 'solar', person2.leapMonth || false)
    const sajuText1 = getSajuText(person1.birth_date, person1.birth_time, person1.birth_city, person1.calendar || 'solar', person1.leapMonth || false)
    const sajuText2 = getSajuText(person2.birth_date, person2.birth_time, person2.birth_city, person2.calendar || 'solar', person2.leapMonth || false)

    const today = new Date().toLocaleDateString('ko-KR')
    const currentYear = new Date().getFullYear()
    const p1Age = currentYear - parseInt(person1.birth_date.split('-')[0])
    const p2Age = currentYear - parseInt(person2.birth_date.split('-')[0])

    const p1DayMaster = saju1.dayMaster
    const p2DayMaster = saju2.dayMaster

    const commonInfo = `
[첫 번째 의뢰인: ${person1.name}]
- 성별: ${person1.gender === 'male' ? '남성' : '여성'} / 만 ${p1Age}세
- 생년월일시: ${person1.birth_date} (${person1.calendar === 'lunar' ? '음력' : '양력'}) ${person1.birth_time}
- 출생지: ${person1.birth_city}
${sajuText1}
⭐ ${person1.name} 님 일간(본원): ${p1DayMaster}

[두 번째 의뢰인: ${person2.name}]
- 성별: ${person2.gender === 'male' ? '남성' : '여성'} / 만 ${p2Age}세
- 생년월일시: ${person2.birth_date} (${person2.calendar === 'lunar' ? '음력' : '양력'}) ${person2.birth_time}
- 출생지: ${person2.birth_city}
${sajuText2}
⭐ ${person2.name} 님 일간(본원): ${p2DayMaster}

[두 사람의 관계] ${RELATIONSHIP_KO[relationship] || relationship}
[상담일] ${today}
[⭐ 고객의 구체적 고민 및 질문]
${question || '두 사람의 성향 차이, 재물 및 인생 운세 흐름, 앞으로의 관계 개선 전략'}
`

    // Prompt 1: 1~3장 (원국 비교 및 일간 궁합)
    const prompt1 = `${TONE_GUIDE}
${commonInfo}

다음 3개 장을 완성도 높은 HTML로 작성하십시오.

<h2>제1장: 두 사람의 기질과 사주 핵심 요약</h2>
- ${person1.name} 님의 사주 원국과 본질적 성향 요약 (6문장 이상, 비즈니스/인생 관점)
- ${person2.name} 님의 사주 원국과 본질적 성향 요약 (6문장 이상, 현실적 관점)

<h2>제2장: 사주 원국 구조 비교</h2>
- 두 사람의 음양(陰陽) 비율 및 오행(木火土金水) 에너지 분포 비교
- 서로 다른 의사결정 방식과 스트레스 반응 양상

<h2>제3장: 일간(日干) 본원의 역학 관계 (${p1DayMaster} ↔ ${p2DayMaster})</h2>
- 두 사람의 일간 상호작용 (생조/극제 관계의 본질)
- 서로가 서로에게 무의식적으로 주는 영향력과 매력 포인트

${HTML_GUIDE}
⚠️ 제1장, 제2장, 제3장만 작성하십시오.`

    // Prompt 2: 4~5장 (오행 보완 및 합충 분석)
    const prompt2 = `${TONE_GUIDE}
${commonInfo}

다음 2개 장을 완성도 높은 HTML로 작성하십시오.

<h2>제4장: 오행 상호 보완성과 에너지 균형</h2>
- 한 사람에게 부족한 오행을 상대방이 채워주는지 여부 심층 분석
- 과다한 오행이 부딪힐 때 발생하는 일상적 마찰 요인
- 두 사람의 공간 및 생활 환경에서 오행을 조화시키는 실전 팁

<h2>제5장: 천간합(合)·지지합(合)과 충(沖)·형(刑) 분석</h2>
- 두 사주 간의 합(끌림과 유대감)과 충/형(갈등과 긴장감)의 실제 작용력
- 갈등이 일어나는 명리학적 원인과 이를 건강한 긴장감으로 전환하는 지혜

${HTML_GUIDE}
⚠️ 제4장, 제5장만 작성하십시오.`

    // Prompt 3: 6~8장 (장점, 주의점, 현실적 관계 운영 전략)
    const prompt3 = `${TONE_GUIDE}
${commonInfo}

다음 3개 장을 완성도 높은 HTML로 작성하십시오.

<h2>제6장: 두 사람이 함께할 때 발휘되는 5대 시너지 (장점)</h2>
- 함께 있을 때 가장 강해지는 5가지 역량과 축복 (각 4문장 이상 상세 서술)

<h2>제7장: 반드시 경계해야 할 3대 리스크 요인</h2>
- 사소한 오해가 큰 갈등으로 번지기 쉬운 3가지 취약점 (각 4문장 이상 단호하게 경고)

<h2>제8장: ${RELATIONSHIP_KO[relationship]} 맞춤형 현실 운영 전략</h2>
⚠️ 고객 사연 반영 필수: 경제적 어려움, 직업 변동기, 가계 재정 안정화에 대한 실질적 조언 포함!
- 일상 소통 및 감정 교류 원칙
- 재정 위기 및 전환기를 극복하기 위한 부부/파트너 간의 역할 분담과 마인드셋

${HTML_GUIDE}
⚠️ 제6장, 제7장, 제8장만 작성하십시오.`

    // Prompt 4: 9~11장 (시기별 흐름, 실천 조언, 담운의 종합 평가 & 면책 고지)
    const prompt4 = `${TONE_GUIDE}
${commonInfo}

다음 3개 장을 완성도 높은 HTML로 작성하십시오.

<h2>제9장: 향후 3개년 (${currentYear}~${currentYear + 2}년) 흐름과 재물·운세 전환점</h2>
- ${currentYear}년 올해: 두 사람에게 작용하는 운의 흐름과 수입/직업 안정화 타이밍
- ${currentYear + 1}년 내년: 관계 및 자산 형성의 진전 흐름
- ${currentYear + 2}년 내후년: 장기적 안정권 진입 및 주거/자산 목표 달성 가이드

<h2>제10장: 위기를 기회로 바꾸는 5대 실천 수칙</h2>
- 오늘부터 즉시 실행해야 할 5가지 구체적 행동 지침 (각 4문장 이상)

<h2>제11장: 마스터 담운의 종합 평가와 응원 편지</h2>
- 종합 궁합 지수 (100점 만점 기준 점수 및 핵심 평가)
- 30년 가까운 기업 현장 경험과 20년의 명리 연구를 집대성한 마스터 담운의 진심 어린 조언
- ${person1.name} 님과 ${person2.name} 님 두 분의 재도약과 가정의 번영을 격려하는 따뜻한 서신

<div style="margin-top:40px; padding:18px; background:#F4EFE6; border-radius:8px; border:1px solid #E5DFD5; font-size:13px; color:#666; line-height:1.7;">
  <strong style="color:#1F2A44; display:block; margin-bottom:6px;">[${BRAND.name} 안내 및 법적 면책 고지]</strong>
  ${DISCLAIMER.full}
</div>

${HTML_GUIDE}
⚠️ 제9장, 제10장, 제11장만 작성하십시오.`

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!.trim(),
    })

    console.log('🤖 궁합 4개 프롬프트 병렬 생성 시작 (claude-sonnet-5-5)...')
    const messages = await Promise.all([
      anthropic.messages.create({
        model: 'claude-sonnet-5-5',
        max_tokens: 8000,
        messages: [{ role: 'user', content: prompt1 }],
      }),
      anthropic.messages.create({
        model: 'claude-sonnet-5-5',
        max_tokens: 8000,
        messages: [{ role: 'user', content: prompt2 }],
      }),
      anthropic.messages.create({
        model: 'claude-sonnet-5-5',
        max_tokens: 8000,
        messages: [{ role: 'user', content: prompt3 }],
      }),
      anthropic.messages.create({
        model: 'claude-sonnet-5-5',
        max_tokens: 8000,
        messages: [{ role: 'user', content: prompt4 }],
      }),
    ])

    const parts = messages.map((m, i) => {
      const part = cleanHtml(m.content[0].type === 'text' ? m.content[0].text : '')
      console.log(`✅ [${i + 1}/4 완료] 파트 길이:`, part.length)
      return part
    })

    let reportHtml = parts.join('\n\n')

    // 한자 유니코드 누락 방지 안전장치
    reportHtml = reportHtml
      .replace(/목\s*\(\s*\)/g, '목(木)')
      .replace(/화\s*\(\s*\)/g, '화(火)')
      .replace(/토\s*\(\s*\)/g, '토(土)')
      .replace(/금\s*\(\s*\)/g, '금(金)')
      .replace(/수\s*\(\s*\)/g, '수(水)')

    console.log('🎉 궁합 리포트 생성 완료. 총 길이:', reportHtml.length)

    // Supabase DB 저장 (RLS 우회 키 적용)
    let savedId = null
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )

      const { data, error } = await supabase
        .from('compatibility_readings')
        .insert({
          person1_name: person1.name,
          person1_gender: person1.gender,
          person1_birth_date: person1.birth_date,
          person1_birth_time: person1.birth_time,
          person1_birth_city: person1.birth_city,
          person1_calendar: person1.calendar,
          person2_name: person2.name,
          person2_gender: person2.gender,
          person2_birth_date: person2.birth_date,
          person2_birth_time: person2.birth_time,
          person2_birth_city: person2.birth_city,
          person2_calendar: person2.calendar,
          relationship_type: relationship,
          question: question || '',
          report_html: reportHtml,
        })
        .select()
        .single()

      if (!error && data) {
        savedId = data.id
      }
    } catch (dbErr) {
      console.error('⚠️ DB 저장 경고 (리포트는 정상 반환됨):', dbErr)
    }

    // ⭐ 프론트엔드가 요구하는 모든 필드(reportHtml, report_html, id)를 완벽 반환
    return NextResponse.json({
      success: true,
      id: savedId,
      reportHtml: reportHtml,
      report_html: reportHtml,
    })

  } catch (error) {
    console.error('❌ 궁합 분석 엔진 오류:', error)
    return NextResponse.json(
      { success: false, message: String(error) },
      { status: 500 }
    )
  }
}