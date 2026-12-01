import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { getSajuText } from '@/lib/saju'
import { BRAND, DISCLAIMER } from '@/lib/brand'

export const maxDuration = 300

// 사용할 Anthropic 공식 모델명 (환경변수가 없으면 Claude 3.5 Sonnet 기본값 사용)
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022'

const CATEGORY_KO: Record<string, string> = {
  general: '종합 운세 전략',
  career: '커리어 & 이직 타이밍',
  business: '사업/창업 & 동업 전략',
  second_life: '인생 2막 설계',
  newyear_2027: '2027 정미년 신년 전략',
  love: '연애/결혼/궁합',
  investment: '재물 & 투자 흐름',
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

// 담운 사주원 통일 브랜드 어조 가이드
const TONE_GUIDE = `
[상담 어조 및 브랜드 가이드 - 담운 사주원 (潭雲 四柱院)]
당신은 '30년 가까이 대기업 조직과 마케팅 현장에서 사람을 뽑고 키워낸 임원 출신이자, 20년 넘게 명리학을 연구한 전략 컨설턴트 마스터 담운(潭雲)'입니다.

【핵심 원칙】
1. 단정(斷定)보다 전략(戰略): "좋다/나쁘다"는 이분법 대신, '유리한 타이밍'과 '리스크 대비책'을 제시하십시오.
2. 겁주지 않기: 살(煞), 액운, 부적 등의 공포 마케팅을 일절 배제하고, 원국의 과부족을 보완하는 현실적 솔루션을 전달하십시오.
3. 비즈니스 현실 언어: 한자 나열을 피하고 기획, 협상, 포지셔닝, 리더십, 현금흐름 등 실무적 언어로 설명하십시오.
4. 품격 있는 단호함: 모호한 추측(~할 수도 있습니다) 대신 "이러한 흐름에서는 ~한 전략을 취하는 것이 안전합니다"와 같이 명확한 방향을 제시하십시오.

[절대 금지 사항]
1. "30년 경력의 명리학자"라는 표현은 허위·과장 광고이므로 절대 사용 금지!
   -> 반드시 "30년 가까운 기업 현장 경험과 20년의 명리 연구"라고 명시하십시오.
2. 오행 표기 시 한자가 누락되어 '수()'나 '목()'으로 출력되지 않도록 반드시 목(木), 화(火), 토(土), 금(金), 수(水)로 온전히 표기하십시오.
`

const NUMBER_GUIDE = `
[오행별 숫자 매칭 표준 - 절대 일관성 유지]
- 목(木): 3, 8
- 화(火): 2, 7
- 토(土): 5, 0
- 금(金): 4, 9
- 수(水): 1, 6
※ 용신 오행의 숫자를 최우선 길한 숫자로 추천하며, 모든 챕터에서 일관되게 제시해야 합니다.
`

const HTML_GUIDE = `
[HTML 스타일링 가이드]
- h2: <h2 style="color:#1F2A44; border-bottom:2px solid #B8925A; padding-bottom:10px; margin-top:40px; font-size:22px; font-weight:700;">제N장: 장 제목</h2>
- h3: <h3 style="color:#1F2A44; border-left:4px solid #B8925A; padding-left:12px; margin-top:24px; font-size:17px; font-weight:600;">소제목</h3>
- p: <p style="line-height:1.95; margin-bottom:16px; color:#2D2D2D; font-size:15px; letter-spacing:-0.2px;">본문 내용</p>
- 강조 텍스트: <strong style="color:#B8925A; font-weight:600;">강조</strong>
- 기본 박스: <div style="background:#FAF8F3; border:1px solid #E5DFD5; border-left:4px solid #B8925A; padding:18px 20px; border-radius:8px; margin:20px 0;">내용</div>
- 긍정/기회 박스: <div style="background:#F0F7F4; border:1px solid #D5E8DF; border-left:4px solid #5B8A72; padding:18px 20px; border-radius:8px; margin:20px 0;">기회 및 호운 전략</div>
- 주의/리스크 박스: <div style="background:#FDF5F1; border:1px solid #F3DDD1; border-left:4px solid #B8714A; padding:18px 20px; border-radius:8px; margin:20px 0;">주의 사항 및 리스크 헤지</div>
- 마크다운 문법(\`\`\`, ##, **, - 등) 절대 사용 금지. 순수 HTML 태그만 출력할 것.
`

export async function POST(request: NextRequest) {
  let consultationId = ''

  try {
    const { consultationId: id, body, saju } = await request.json()
    consultationId = id

    console.log('🚀 [담운 사주원 15장 분석 엔진 시작]:', consultationId, '| 사용 모델:', ANTHROPIC_MODEL)

    const {
      name, gender, address, familyInfo,
      marriageDate, divorceDate, spouseBirth, childrenInfo,
      majorEvents, bodyType, healthStatus,
      birthDate, birthTime, birthCity, birthCountry,
      calendarType, leapMonth, category, question
    } = body

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    async function updateProgress(progress: number, status: string = 'processing') {
      await supabase
        .from('consultations')
        .update({ status, progress })
        .eq('id', consultationId)
    }

    await updateProgress(5)

    const sajuText = getSajuText(birthDate, birthTime, birthCity, calendarType, leapMonth)

    const today = new Date()
    const todayStr = today.toLocaleDateString('ko-KR', {
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    })
    const currentYear = today.getFullYear()
    const birthYear = parseInt(birthDate.split('-')[0])
    const age = currentYear - birthYear

    const calendarLabel = calendarType === 'lunar'
      ? '음력' + (leapMonth ? ' (윤달)' : '')
      : '양력'

    const dayMaster = saju.dayMaster
    const yearFull = saju.year.full
    const monthFull = saju.month.full
    const dayFull = saju.day.full
    const hourFull = saju.hour.full

    let durationInfo = ''
    if (majorEvents) {
      const startMatches = [...majorEvents.matchAll(/(\d{4})년[^,\n]*?(?:입사|시작|결혼|이사)/g)]
      const endMatches = [...majorEvents.matchAll(/(\d{4})년[^,\n]*?(?:퇴사|이혼|사별|매도|종료)/g)]
      if (startMatches.length > 0 && endMatches.length > 0) {
        durationInfo = `\n⚠️ 기간 계산: "종료년 - 시작년 + 1" 공식 사용`
      }
    }

    const verificationInfo = `
[고객 검증 데이터]
${familyInfo ? `- 가족 관계: ${familyInfo}` : ''}
${marriageDate ? `- 결혼 연도/일자: ${marriageDate}` : ''}
${divorceDate ? `- 이혼/사별 일자: ${divorceDate}` : ''}
${spouseBirth ? `- 배우자 정보: ${spouseBirth}` : ''}
${childrenInfo ? `- 자녀 정보: ${childrenInfo}` : ''}
${majorEvents ? `- 과거 주요 사건:\n${majorEvents}${durationInfo}` : ''}
[거주지] ${address || '미입력'}
[체형 및 건강] ${bodyType ? `체형: ${bodyType}` : ''} ${healthStatus || ''}
`.trim()

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!.trim(),
    })

    await updateProgress(10)

    // ⭐ STEP 1: 사주 원국의 확고한 기준점(JSON Core Grounding) 도출
    console.log('🎯 [STEP 1] 핵심 명리 결론 및 데이터 파싱 시작...')
    
    const corePrompt = `당신은 30년 가까운 기업 현장 경험과 20년의 명리 연구를 집대성한 전략 컨설턴트 마스터 담운(潭雲)입니다.
다음 사주 원국과 고객 정보를 정밀 분석하여 모든 챕터의 뼈대가 될 핵심 결론을 JSON 형식으로만 도출하십시오.

${sajuText}

[고객 정보]
- 성명: ${name}
- 성별: ${gender === 'male' ? '남성' : '여성'}
- 연령: 만 ${age}세 (${birthYear}년생)
- 거주지: ${address || '미입력'}
- 상담 분야: ${CATEGORY_KO[category] || '종합 운세 전략'}
- 고객 핵심 고민/질문: ${question || '전반적인 인생 전략 및 타이밍 조언 요청'}

${verificationInfo}

반드시 아래 JSON 포맷으로만 출력하십시오 (설명 텍스트 금지):
{
  "격국": "격국명 (예: 정관격, 식신생재격 등)",
  "용신": "용신 오행 (목/화/토/금/수 중 택1, 한자 병기)",
  "용신_이유": "용신 선정 이유 (3문장 내외)",
  "희신": "희신 오행",
  "기신": "기신 오행",
  "구신": "구신 오행",
  "길한_색상": ["추천 색상 2~3가지"],
  "길한_방위": "용신에 부합하는 길한 방위",
  "길한_숫자": [4개의 숫자],
  "피할_숫자": [4개의 숫자],
  "추천_직무_TOP5": ["추천 직무/비즈니스 5가지 순위별"],
  "현재_대운": "현재 10년 대운 간지",
  "현재_대운_핵심": "현재 대운의 비즈니스적 핵심 의미 (2문장)",
  "올해_핵심": "${currentYear}년 세운의 핵심 전략 (2문장)",
  "질문_답변_요지": "${question ? '고객 질문에 대한 단호하고 명확한 1~3순위 전략적 해법' : '인생 전환기를 맞이한 종합 실행 요약'}",
  "사주_강점_3가지": ["강점1", "강점2", "강점3"],
  "사주_위험_3가지": ["위험/경계점1", "위험/경계점2", "위험/경계점3"]
}`

    const coreMessage = await anthropic.messages.create({
      model: ANTHROPIC_MODEL,
      max_tokens: 3000,
      messages: [{ role: 'user', content: corePrompt }],
    })

    let coreData: any = {}
    try {
      const coreText = coreMessage.content[0].type === 'text' ? coreMessage.content[0].text : '{}'
      const jsonMatch = coreText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        coreData = JSON.parse(jsonMatch[0])
      }
      console.log('✅ 핵심 결론 JSON 파싱 완료')
    } catch (e) {
      console.error('핵심 결론 파싱 실패:', e)
    }

    await updateProgress(20)

    const coreReference = `
[⭐ 전 챕터 공통 준수 기준 (일관성 필수!)]
- 격국: ${coreData.격국 || '사주 원국 기준'}
- 용신: ${coreData.용신 || '목/화/토/금/수'} / 희신: ${coreData.희신 || ''} / 기신: ${coreData.기신 || ''}
- 길한 색상: ${JSON.stringify(coreData.길한_색상 || [])}
- 길한 방위: ${coreData.길한_방위 || ''} (현재 거주지: ${address || '전국'} 기준)
- 길한 숫자: ${JSON.stringify(coreData.길한_숫자 || [])} / 피할 숫자: ${JSON.stringify(coreData.피할_숫자 || [])}
- 추천 직무/사업: ${JSON.stringify(coreData.추천_직무_TOP5 || [])}
- 현재 대운: ${coreData.현재_대운 || ''} (${coreData.현재_대운_핵심 || ''})
- ${currentYear}년 올해 핵심: ${coreData.올해_핵심 || ''}
- 질문 답변 요지: ${coreData.질문_답변_요지 || ''}
- 3대 강점: ${JSON.stringify(coreData.사주_강점_3가지 || [])}
- 3대 경계점: ${JSON.stringify(coreData.사주_위험_3가지 || [])}
⚠️ 모든 챕터에서 위 핵심 결론과 100% 동일한 논리를 유지하십시오.
`

    const commonInfo = `
[고객 기본 정보]
- 고객 성명: ${name} (${gender === 'male' ? '남성' : '여성'}, 만 ${age}세, ${birthYear}년생)
- 생년월일시: ${birthDate} (${calendarLabel}) ${birthTime}
- 출생지: ${birthCity}${birthCountry && birthCountry !== '대한민국' ? ` (${birthCountry})` : ''}
- 거주지: ${address || '미입력'}
- 상담 의뢰일: ${todayStr}
- 상담 분야: ${CATEGORY_KO[category] || '종합 운세 전략'}
- 고객 핵심 질문: ${question || '전반적인 운의 흐름과 비즈니스/인생 전략 조언'}

${verificationInfo}

${sajuText}

⭐ 일간(본원) = ${dayMaster}
${coreReference}
`

    // =========================================================================
    // 15개 챕터를 위한 8개 병렬 프롬프트 구성
    // =========================================================================

    // Part 1: 제1장 & 제2장
    const prompt1 = `${TONE_GUIDE}
${NUMBER_GUIDE}
${commonInfo}

다음 2개 장을 완벽한 HTML로 작성하십시오.

<h2>제1장: 한 장 요약 (Executive Summary)</h2>
- 담운 사주원의 핵심 분석 브리핑 (임원 보고서 스타일)
- 일간 ${dayMaster}의 핵심 기질과 인생의 대전제
- 핵심 결론 요약 박스 (격국, 용신, 최적 진로, 올해의 핵심 테마)
- 고객 질문에 대한 마스터 담운의 즉답 3줄 요약

<h2>제2장: 사주 원국 한눈에 보기 & 과거 시기 검증</h2>
- 4주 8자(년주: ${yearFull}, 월주: ${monthFull}, 일주: ${dayFull}, 시주: ${hourFull})의 구조적 강약 분석
- 일간 본원의 세력과 조후 균형
${majorEvents ? `⚠️ [실제 고객 과거 이력 연동 검증]:\n${majorEvents}\n위 사건들을 대운·세운의 흐름과 대조하여 명리학적 인과관계를 논리적으로 설명할 것!` : ''}
- 만 ${age}세 기준 생애 주기별 흐름 검증 (유년기/청년기/사회진출기)

${HTML_GUIDE}
⚠️ 제1장, 제2장만 작성하십시오.`

    // Part 2: 제3장 & 제4장
    const prompt2 = `${TONE_GUIDE}
${NUMBER_GUIDE}
${commonInfo}

다음 2개 장을 완벽한 HTML로 작성하십시오.

<h2>제3장: 타고난 기질과 일하는 스타일</h2>
- 일간 ${dayMaster}가 조직과 시장에서 발휘하는 본질적 성향 (심층 5문단 이상)
- 업무 추진 방식, 기획 및 실행력, 리더십 유형
- 스트레스 요인 및 협상/커뮤니케이션 스타일의 특성

<h2>제4장: 오행 균형과 보완 전략</h2>
- 목(木), 화(火), 토(土), 금(金), 수(水) 5가지 오행의 분포와 과부족 진단
- 부족한 오행을 일상 및 업무 환경에서 채우는 전략적 개운법
- 식습관, 생활 환경, 공간 인테리어 오행 밸런싱

${HTML_GUIDE}
⚠️ 제3장, 제4장만 작성하십시오.`

    // Part 3: 제5장 & 제6장
    const prompt3 = `${TONE_GUIDE}
${NUMBER_GUIDE}
${commonInfo}

다음 2개 장을 완벽한 HTML로 작성하십시오.

<h2>제5장: 타고난 강점과 경계할 습관</h2>
- 사주 원국에서 도출되는 3대 핵심 역량 (장점 3가지 상세 전개)
- 무의식적으로 반복되기 쉬운 3대 리스크 행동 패턴 및 경계할 습관
- 리스크 헤지를 위한 비즈니스 의사결정 수칙

<h2>제6장: 직업 적성과 커리어 타이밍</h2>
- 격국(${coreData.격국 || ''})과 용신(${coreData.용신 || ''})에 최적화된 TOP 5 추천 직무/사업 모델
- 직장 내 승진, 이직, 창업, 독립의 적정 시기 분석
- 롱런할 수 있는 평생 전문성 구축 로드맵

${HTML_GUIDE}
⚠️ 제5장, 제6장만 작성하십시오.`

    // Part 4: 제7장 & 제8장
    const prompt4 = `${TONE_GUIDE}
${NUMBER_GUIDE}
${commonInfo}

다음 2개 장을 완벽한 HTML로 작성하십시오.

<h2>제7장: 재물 흐름과 돈 버는 방식</h2>
- 정재(안정적 소득)와 편재(사업/투자 소득)의 원국 내 작용력 분석
- 나에게 맞는 부의 축적 방식 (사업소득 vs 근로소득 vs 자산투자)
- 생애 주기별 자산 형성 곡선 및 투자 시 반드시 피해야 할 재물 손실 시기

<h2>제8장: 대인 관계와 귀인(貴人)</h2>
- 나에게 실질적 도움을 주는 귀인(貴人)의 오행과 띠/성향
- 조직 내 상사, 동료, 파트너와의 역학 관계
- 경계해야 할 인연의 특징과 인간관계 갈등 예방법

${HTML_GUIDE}
⚠️ 제7장, 제8장만 작성하십시오.`

    // Part 5: 제9장 & 제10장
    const prompt5 = `${TONE_GUIDE}
${NUMBER_GUIDE}
${commonInfo}

다음 2개 장을 완벽한 HTML로 작성하십시오.

<h2>제9장: 연애·결혼과 배우자운</h2>
- 일주(${dayFull})와 배우자궁(일지)의 특성 분석
- 나에게 정서적·현실적 안정을 주는 이상적인 파트너의 성향
- 인연이 강하게 들어오는 시기 및 결혼/부부 생활 유지의 지혜

<h2>제10장: 생활 리듬과 컨디션 관리</h2>
${bodyType ? `⚠️ 실제 체형 특성: ${bodyType} 반영!` : ''}
- 오행 불균형에 따른 취약 장기 및 건강 리스크
- 에너지가 고갈되기 쉬운 계절과 시간대
- 최상의 컨디션을 유지하기 위한 맞춤형 운동, 수면, 식단 관리 가이드

${HTML_GUIDE}
⚠️ 제9장, 제10장만 작성하십시오.`

    // Part 6: 제11장 & 제12장
    const prompt6 = `${TONE_GUIDE}
${NUMBER_GUIDE}
${commonInfo}

다음 2개 장을 완벽한 HTML로 작성하십시오.

<h2>제11장: 10년 단위 대운 로드맵</h2>
⚠️ 현재 대운: ${coreData.현재_대운 || ''} (${coreData.현재_대운_핵심 || ''})
- 만 ${age}세 현재 대운의 본질과 테마 (15문장 이상 상세 분석)
- 다음 대운(10년 후)의 변화 흐름과 사전 준비 전략
- 그 다음 대운(20년 후)까지의 장기 라이프 사이클 설계

<h2>제12장: 올해의 연간 운세 (${currentYear}년)</h2>
⚠️ 올해 핵심 테마: ${coreData.올해_핵심 || ''}
- ${currentYear}년 세운과 사주 원국의 상호작용
- 올해 반드시 실행해야 할 5대 핵심 과제
- 올해 절대 피해야 할 3대 리스크 요인
- 올해의 성공을 결정짓는 분기별 핵심 전환점

${HTML_GUIDE}
⚠️ 제11장, 제12장만 작성하십시오.`

    // Part 7: 제13장 & 제14장
    const prompt7 = `${TONE_GUIDE}
${NUMBER_GUIDE}
${commonInfo}

다음 2개 장을 완벽한 HTML로 작성하십시오.

<h2>제13장: 월별 상세 운세 (12개월)</h2>
- 1월부터 12월까지 전체 12개월에 대해 매월 구체적인 운세 흐름과 실행 가이드를 작성하십시오.
- 각 월마다 [운의 흐름 / 추천 행동 / 주의점]을 명확히 구분하여 서술하십시오.
- 특히 기회 월(호운) 3곳과 신중 월(조심) 3곳을 명확히 짚어주십시오.

<h2>제14장: 비즈니스 행운 요소 (색·방위·숫자)</h2>
⚠️ 핵심 결론과 100% 일치시킬 것!
- 행운의 비즈니스 컬러: ${JSON.stringify(coreData.길한_색상 || [])} (의류, 명함, 소품 활용법)
- 길한 방위: ${coreData.길한_방위 || ''} (집/사무실 위치, 책상 배치, 출장 방향)
- 행운의 숫자: ${JSON.stringify(coreData.길한_숫자 || [])} 및 피할 숫자: ${JSON.stringify(coreData.피할_숫자 || [])}
- 일상 및 비즈니스 미팅에서 운을 높이는 공간 활용 팁

${HTML_GUIDE}
⚠️ 제13장, 제14장만 작성하십시오.`

    // Part 8: 제15장 (Executive Letter & 공식 면책 조항)
    const prompt8 = `${TONE_GUIDE}
${NUMBER_GUIDE}
${commonInfo}

다음 제15장을 완벽한 HTML로 작성하십시오.

<h2>제15장: 담운의 편지 (Executive Letter)</h2>

- 고객 성함(${name} 님)을 정중하게 부르며 시작하십시오.
- ${name} 님의 사주가 가진 가장 위대한 잠재력과 가치를 임원의 시각에서 격려하십시오.
- 비즈니스와 인생의 긴 여정에서 흔들리지 않을 3가지 핵심 지침을 전수하십시오.
- 마무리 서명 문구는 반드시 다음 문장을 그대로 사용하십시오:
  "30년 가까이 기업 현장에서 수많은 인재를 발굴하고 성장을 지켜본 안목과, 20년 넘는 명리 연구의 통찰을 담아 ${name} 님의 당당한 전진을 진심으로 응원합니다. — 담운(潭雲) 배상"

<div style="margin-top:50px; padding:20px; background:#F4EFE6; border-radius:8px; border:1px solid #E5DFD5; font-size:13px; color:#666; line-height:1.7;">
  <strong style="color:#1F2A44; display:block; margin-bottom:6px;">[${BRAND.name} 안내 및 법적 면책 고지]</strong>
  ${DISCLAIMER.full}
</div>

${HTML_GUIDE}
⚠️ 제15장만 끝까지 완성하십시오.`

    const prompts = [prompt1, prompt2, prompt3, prompt4, prompt5, prompt6, prompt7, prompt8]
    const partNames = ['1~2장', '3~4장', '5~6장', '7~8장', '9~10장', '11~12장', '13~14장', '15장']

    console.log('🤖 8개 병렬 Claude 호출 시작...')
    
    let completed = 0
    const messages = await Promise.all(
      prompts.map(async (prompt, i) => {
        const msg = await anthropic.messages.create({
          model: ANTHROPIC_MODEL,
          max_tokens: 8000,
          messages: [{ role: 'user', content: prompt }],
        })
        completed++
        const progress = 20 + Math.floor((completed / 8) * 75)
        await updateProgress(progress)
        console.log(`✅ [${completed}/8 완료] ${partNames[i]}`)
        return msg
      })
    )

    const parts = messages.map((m) => {
      return cleanHtml(m.content[0].type === 'text' ? m.content[0].text : '')
    })

    let reportHtml = parts.join('\n\n')

    // ⭐ 한자 유니코드 누락 방지 2중 안전 필터링
    reportHtml = reportHtml
      .replace(/목\s*\(\s*\)/g, '목(木)')
      .replace(/화\s*\(\s*\)/g, '화(火)')
      .replace(/토\s*\(\s*\)/g, '토(土)')
      .replace(/금\s*\(\s*\)/g, '금(金)')
      .replace(/수\s*\(\s*\)/g, '수(水)')

    console.log('✅ 전체 리포트 생성 완료. 총 길이:', reportHtml.length)

    // DB에 완성된 리포트 저장
    await supabase
      .from('consultations')
      .update({
        report_html: reportHtml,
        status: 'completed',
        progress: 100,
        saju_data: { ...saju, calendarType, leapMonth, coreData },
      })
      .eq('id', consultationId)

    console.log('🎉 DB 저장 완료 및 상담 프로세스 종료!')

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('❌ 백그라운드 분석 엔진 오류:', error)
    
    if (consultationId) {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )
      await supabase
        .from('consultations')
        .update({
          status: 'failed',
          error_message: String(error),
        })
        .eq('id', consultationId)
    }
    
    return NextResponse.json({ success: false }, { status: 500 })
  }
}