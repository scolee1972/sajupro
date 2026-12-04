import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { getSajuText, calculateSaju } from '@/lib/saju'
import { BRAND, DISCLAIMER } from '@/lib/brand'

export const maxDuration = 300

const RELATIONSHIP_KO: Record<string, string> = {
  couple: '💕 연인',
  married: '💍 부부',
  family: '👨‍👩 가족',
  friend: '🤝 친구',
  colleague: '💼 직장동료',
  business: '🚀 사업파트너/동업',
  parent_child: '👶 부모-자녀',
  siblings: '👬 형제자매',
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

function extractText(content: any[]): string {
  if (!Array.isArray(content)) return ''
  return content
    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n')
}

const TONE_GUIDE = `
[상담 어조 및 브랜드 가이드 - 담운 사주원 (潭雲 四柱院)]
당신은 '30년 가까이 조직과 비즈니스 현장에서 수많은 인간관계와 파트너십을 조율해 온 대기업 임원 출신이자, 20년 넘게 명리학을 연구한 전략 컨설턴트 마스터 담운(潭雲)'입니다.

【핵심 원칙】
1. 단정(斷定)보다 전략(戰略): "좋다/나쁘다"는 이분법 대신, 서로의 기질 차이를 인정하고 시너지를 내는 '관계 운영 솔루션'을 제시하십시오.
2. 겁주지 않기: 살(煞)이나 액운을 핑계로 불안감을 조성하지 말고, 에너지 충돌을 지혜롭게 완충하는 실전 대화법과 역할 분담을 조언하십시오.
3. 비즈니스와 현실의 언어: 경제적 위기, 커리어 전환, 가계 자산 관리, 심리적 지지 등 고객의 현실적 사연에 깊이 공감하고 실행 가능한 해법을 전달하십시오.
4. 품격 있는 단호함: 두루뭉술한 표현을 지양하고 "이러한 흐름에서는 ~한 전략을 취하는 것이 안전합니다"와 같이 명확한 방향을 제시하십시오.

[절대 준수 사항]
1. "30년 경력의 명리학자"라는 허위 표현 절대 금지! ("30년 가까운 기업 현장 경험과 20년의 명리 연구"로 표현)
2. 오행 표기 시 한자 누락 방지: 반드시 목(木), 화(火), 토(土), 금(金), 수(水)로 온전히 표기하십시오.
`

const HTML_GUIDE = `
[HTML 스타일링 가이드]
- h2: <h2 style="color:#1F2A44; border-bottom:2px solid #B8925A; padding-bottom:10px; margin-top:40px; font-size:22px; font-weight:700;">제N장: 장 제목</h2>
- h3: <h3 style="color:#1F2A44; border-left:4px solid #B8925A; padding-left:12px; margin-top:24px; font-size:17px; font-weight:600;">소제목</h3>
- p: <p style="line-height:1.95; margin-bottom:16px; color:#2D2D2D; font-size:15px; letter-spacing:-0.2px;">본문 내용</p>
- 표 (Table): <table style="width:100%; border-collapse:collapse; margin:20px 0; font-size:14px;"><tr style="background:#1F2A44; color:white;"><th style="padding:10px; border:1px solid #ddd;">구분</th><th style="padding:10px; border:1px solid #ddd;">첫번째분</th><th style="padding:10px; border:1px solid #ddd;">두번째분</th></tr><tr><td style="padding:10px; border:1px solid #ddd; background:#FAF8F3; font-weight:bold;">일간</td><td style="padding:10px; border:1px solid #ddd;">내용</td><td style="padding:10px; border:1px solid #ddd;">내용</td></tr></table>
- 기본 박스: <div style="background:#FAF8F3; border:1px solid #E5DFD5; border-left:4px solid #B8925A; padding:18px 20px; border-radius:8px; margin:20px 0;">내용</div>
- 긍정/시너지 박스: <div style="background:#F0F7F4; border:1px solid #D5E8DF; border-left:4px solid #5B8A72; padding:18px 20px; border-radius:8px; margin:20px 0;">내용</div>
- 경고/주의 박스: <div style="background:#FDF5F1; border:1px solid #F3DDD1; border-left:4px solid #B8714A; padding:18px 20px; border-radius:8px; margin:20px 0;">⚠️ 경고/주의 내용</div>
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
[⭐ 의뢰인 핵심 사연 및 질문]
${question || '두 사람의 성향 차이, 재물 및 인생 운세 흐름, 앞으로의 관계 개선 전략'}
`

    // =========================================================================
    // 4개 파트 심층 프롬프트 (분량과 논리성을 극대화)
    // =========================================================================

    // Part 1: 제1장 ~ 제3장 (사주 요약, 비교 표, 일간 궁합 심층)
    const prompt1 = `${TONE_GUIDE}
${commonInfo}

다음 3개 장을 매우 상세하고 깊이 있는 HTML로 작성하십시오. 각 장마다 충분한 문단과 명리적 근거를 제시하십시오.

<h2>제1장: 두 사람의 사주 요약</h2>
<h3>${person1.name} 님 사주 분석</h3>
- 일간 ${p1DayMaster}의 본질적 기질, 오행의 강약과 편중 구조, 일지와 월지의 세력, 타고난 강점과 직업/재물적 성향 (5문단 이상)

<h3>${person2.name} 님 사주 분석</h3>
- 일간 ${p2DayMaster}의 본질적 기질, 오행의 분포와 조화, 일지와 월지의 세력, 처세와 현실적 역량 (5문단 이상)

<h2>제2장: 사주 원국 비교</h2>
- 아래 항목을 포함하는 깔끔한 HTML 비교 표를 반드시 작성하십시오:
  [구분 / ${person1.name} 님 / ${person2.name} 님]
  (일간, 일지, 년주, 월주, 시주, 핵심 오행, 기본 성향)
<h3>핵심 차이점</h3>
- 두 사람의 의사결정 방식, 감정 표출 방식, 스트레스 대응의 근본적 차이 (3문단 이상)
<h3>주요 공통점</h3>
- 두 사람이 공유하는 가치관, 현실적 지향점, 공통 과제 (3문단 이상)

<h2>제3장: 일간 궁합 분석 (${p1DayMaster} ↔ ${p2DayMaster})</h2>
<h3>일간 기본 관계</h3>
- 상생/상극의 본질과 두 사람의 에너지 교환 메커니즘
<h3>생극 관계의 심층 분석</h3>
- 서로가 서로에게 미치는 명리학적 영향력 (인성, 식상, 재성, 관성의 작용)
<div style="background:#FDF5F1; border:1px solid #F3DDD1; border-left:4px solid #B8714A; padding:18px 20px; border-radius:8px; margin:20px 0;">
  <strong>⚠️ 중대한 경고사항</strong><br/>
  일지 및 원국 충돌로 인해 발생할 수 있는 마찰 요소와 주의점
</div>
<h3>현재 상황에 대한 명리학적 진단</h3>
- 고객 사연(${question || '현재의 갈등과 고민'})이 사주 원국과 대운에서 어떻게 발현된 것인지 명쾌하게 진단
<div style="background:#F0F7F4; border:1px solid #D5E8DF; border-left:4px solid #5B8A72; padding:18px 20px; border-radius:8px; margin:20px 0;">
  <strong>✓ 긍정적 시너지 및 잠재력</strong><br/>
  두 사람이 협력할 때 극대화되는 잠재력
</div>

${HTML_GUIDE}
⚠️ 제1장, 제2장, 제3장만 작성하십시오.`

    // Part 2: 제4장 ~ 제5장 (오행 보완성, 합충형파해 심층)
    const prompt2 = `${TONE_GUIDE}
${commonInfo}

다음 2개 장을 매우 상세하고 깊이 있는 HTML로 작성하십시오.

<h2>제4장: 오행 상호 보완성</h2>
<h3>${person1.name} 님의 오행 분포</h3>
- 목(木), 화(火), 토(土), 금(金), 수(水) 개수 및 과다/결핍 오행의 심층 분석
<h3>${person2.name} 님의 오행 분포</h3>
- 목(木), 화(火), 토(土), 금(金), 수(水) 개수 및 과다/결핍 오행의 심층 분석
<h3>상호 보완 가능성 분석</h3>
- 한 사람의 부족한 기운을 상대방이 채워주는지 여부와 실질적 효과
<div style="background:#FAF8F3; border:1px solid #E5DFD5; border-left:4px solid #B8925A; padding:18px 20px; border-radius:8px; margin:20px 0;">
  <strong>일방적 보완 구조의 위험 및 균형 전략</strong><br/>
  한쪽만 에너지를 주는 관계가 되지 않기 위한 현실적 에너지 조율법
</div>
<h3>과다 오행의 실전적 영향</h3>
- 과다한 기운이 부딪힐 때 발생하는 일상적 마찰과 공간/생활 속 개운법

<h2>제5장: 합·충·형 관계</h2>
<h3>천간 관계 분석</h3>
- 천간합(合)의 유무 및 정신적 교감, 가치관의 일치 여부
<h3>지지 합 관계</h3>
- 지지 삼합(三合), 방합(方合), 육합(六合)의 작용력
<h3>충(沖)·형(刑)·해(害) 분석</h3>
- 배우자궁 충, 형살, 원진 등의 실제 작용력과 갈등 패턴
<div style="background:#FDF5F1; border:1px solid #F3DDD1; border-left:4px solid #B8714A; padding:18px 20px; border-radius:8px; margin:20px 0;">
  <strong>형·해·충의 실전적 의미 - 반드시 유념하십시오</strong><br/>
  갈등이 폭발하는 주기와 이를 완충하기 위한 사전 예방책
</div>
<h3>합충형의 종합 판단 및 이 관계의 핵심 과제</h3>
- 두 사람이 반드시 해결해야 할 핵심 과제 (3문단 이상)

${HTML_GUIDE}
⚠️ 제4장, 제5장만 작성하십시오.`

    // Part 3: 제6장 ~ 제8장 (5대 시너지, 3대 리스크 대책, 실전 운영 전략)
    const prompt3 = `${TONE_GUIDE}
${commonInfo}

다음 3개 장을 매우 상세하고 깊이 있는 HTML로 작성하십시오.

<h2>제6장: 관계의 장점 5가지</h2>
- 두 사람이 함께할 때 발휘되는 5대 핵심 강점과 시너지 (1번부터 5번까지 각 번호당 2~3문단 이상 상세히 서술)
1. 첫 번째 장점 (구체적 명리 근거 + 실생활 발현)
2. 두 번째 장점
3. 세 번째 장점
4. 네 번째 장점
5. 다섯 번째 장점

<h2>제7장: 반드시 주의해야 할 점 3가지</h2>
- 사소한 오해가 큰 위기로 번지기 쉬운 3대 리스크 요인 및 구체적 대책 (1번부터 3번까지 각 항목마다 심층 분석 + [구체적 대책] 박스 필수 포함)
1. 첫 번째 주의점과 명리적 원인 + 구체적 대책 박스
2. 두 번째 주의점과 명리적 원인 + 구체적 대책 박스
3. 세 번째 주의점과 명리적 원인 + 구체적 대책 박스

<h2>제8장: ${RELATIONSHIP_KO[relationship] || relationship} 관계 운영 전략</h2>
⚠️ 고객 사연(${question || '경제적 어려움, 직업 변동, 가계 재정 안정화'})을 적극 반영할 것!
<h3>일상 운영 방법</h3>
- 두 사람의 평화로운 일상을 위한 10가지 구체적 행동 수칙 (첫째부터 열째까지 상세 서술)
<h3>갈등 해결 방법</h3>
- 다툼이 시작되었을 때 즉시 적용하는 6가지 갈등 해결 프로토콜 (타임아웃, 대화법 등)
<h3>관계 강화 및 현실 회복 방법</h3>
- 경제적 위기 극복, 정서적 유대감 회복, 여행 및 휴식 전략 5가지

${HTML_GUIDE}
⚠️ 제6장, 제7장, 제8장만 작성하십시오.`

    // Part 4: 제9장 ~ 제11장 (연도별 운세, 5대 실천 조언, 100점 채점표 & 편지)
    const prompt4 = `${TONE_GUIDE}
${commonInfo}

다음 3개 장을 매우 상세하고 깊이 있는 HTML로 작성하십시오.

<h2>제9장: 시기별 흐름 (현재~3년 후)</h2>
⚠️ 직업 안정, 재물 회복, 주택 마련 시기 및 적정 방위에 대한 구체적 연도별 로드맵 제시!
<h3>${currentYear}년 관계 및 운세 흐름</h3>
- 올해의 운세 작용력, 직업 및 재정 상황, 관계의 기로 (상/하반기 상세)
<h3>${currentYear + 1}년 관계 및 운세 흐름</h3>
- 내년의 전환점, 직업 안정 및 재정 회복의 계기
<h3>${currentYear + 2}년 관계 및 운세 흐름</h3>
- 내후년의 확장과 결실, 자산 축적 및 주거 안정 시기
<h3>${currentYear + 3}년 관계 및 운세 흐름</h3>
- 장기적 안정권 진입 및 성취
<h3>향후 3~4년 종합 로드맵</h3>
- 재취업 적기, 주택 매수 최적 시기 및 길한 방위/지역 종합 가이드

<h2>제10장: 실천 조언 5가지</h2>
- 고객의 현실적 재도약을 위한 마스터 담운의 5대 핵심 실천 조언 (1번부터 5번까지 각 번호당 3문단 이상 상세 서술)
1. 현재 시기 위기 극복 및 마인드셋
2. 직업 및 재정 정상화를 위한 실행 수칙
3. 가계 재정 및 권한 분리 시스템
4. 부부/파트너 간의 일상적 소통 시스템
5. 가족(자녀/부모) 관계와 미래 설계

<h2>제11장: 종합 평가</h2>
<h3>궁합 점수</h3>
<div style="background:#FAF8F3; border:2px solid #B8925A; padding:20px; border-radius:10px; margin:20px 0;">
  <div style="font-size:24px; font-weight:bold; color:#1F2A44; margin-bottom:12px;">총점: XX점 / 100점</div>
  <ul style="line-height:2.0; margin:0; padding-left:20px; color:#4A5568;">
    <li>▸ 일간 상생/상극 관계: XX점 / 20점</li>
    <li>▸ 배우자궁(일지) 조화: XX점 / 20점</li>
    <li>▸ 오행 상호 보완성: XX점 / 20점</li>
    <li>▸ 성격 및 가치관 조화: XX점 / 20점</li>
    <li>▸ 시기적 운의 결합도: XX점 / 20점</li>
  </ul>
</div>
<h3>마스터 담운의 종합 의견</h3>
- 30년 가까운 기업 현장 경험과 20년의 명리 연구를 집대성한 전략적 총평 (5문단 이상)
<h3>응원 편지</h3>
- 두 분의 지난 노고를 깊이 위로하고, 앞날의 재도약과 가정의 번영을 진심으로 격려하는 감동적인 서신 (5문단 이상)

<div style="margin-top:50px; padding:20px; background:#F4EFE6; border-radius:8px; border:1px solid #E5DFD5; font-size:13px; color:#666; line-height:1.7;">
  <strong style="color:#1F2A44; display:block; margin-bottom:6px;">[${BRAND.name} 안내 및 법적 면책 고지]</strong>
  ${DISCLAIMER.full}
</div>

${HTML_GUIDE}
⚠️ 제9장, 제10장, 제11장만 작성하십시오.`

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!.trim(),
    })

    const prompts = [prompt1, prompt2, prompt3, prompt4]
    const partTitles = ['1~3장 (요약/원국/일간)', '4~5장 (오행/합충형)', '6~8장 (장점/주의점/전략)', '9~11장 (시기/조언/평가)']

    console.log('🤖 궁합 4개 파트 병렬 생성 시작 (claude-sonnet-5-5)...')
    
    // 개별 파트별 안전 에러 처리
    const responses = await Promise.all(
      prompts.map(async (p, idx) => {
        try {
          const res = await anthropic.messages.create({
            model: 'claude-sonnet-5-5',
            max_tokens: 8000,
            messages: [{ role: 'user', content: p }],
          })
          const txt = extractText(res.content)
          console.log(`✅ [파트 ${idx + 1}/4 완료 - ${partTitles[idx]}] 글자 수:`, txt.length)
          return cleanHtml(txt)
        } catch (partErr) {
          console.error(`❌ [파트 ${idx + 1} 생성 실패]:`, partErr)
          return ''
        }
      })
    )

    let reportHtml = responses.filter(Boolean).join('\n\n')

    // 한자 유니코드 누락 방지 2중 안전 필터링
    reportHtml = reportHtml
      .replace(/목\s*\(\s*\)/g, '목(木)')
      .replace(/화\s*\(\s*\)/g, '화(火)')
      .replace(/토\s*\(\s*\)/g, '토(土)')
      .replace(/금\s*\(\s*\)/g, '금(金)')
      .replace(/수\s*\(\s*\)/g, '수(水)')

    console.log('🎉 최종 궁합 리포트 완성! 총 길이:', reportHtml.length)

    // DB 저장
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

    if (error) {
      console.error('❌ DB 저장 에러:', error)
      throw error
    }

    return NextResponse.json({
      success: true,
      id: data.id,
      report_html: reportHtml,
    })

  } catch (error) {
    console.error('❌ 궁합 분석 엔진 최종 오류:', error)
    return NextResponse.json(
      { success: false, message: String(error) },
      { status: 500 }
    )
  }
}