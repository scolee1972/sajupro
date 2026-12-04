import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const maxDuration = 300 // 5분 타임아웃
export const dynamic = 'force-dynamic'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const supabase = createClient(supabaseUrl, supabaseKey)

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || ''

// 사용 가능한 Claude 모델 목록 (실패 시 순차적 자동 전환)
const CANDIDATE_MODELS = [
  'claude-sonnet-5-5',
  'claude-3-7-sonnet-20250219',
  'claude-3-5-sonnet-20241022',
  'claude-3-5-sonnet-latest',
  'claude-3-5-haiku-20241022'
]

// Claude 응답 텍스트 추출 함수 (thinking 블록 및 일반 text 블록 완벽 처리)
function extractText(content: any): string {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .filter((b) => b && (b.type === 'text' || typeof b.text === 'string'))
    .map((b) => b.text || '')
    .join('\n')
}

// 한자 표기 정규화
function cleanHanja(text: string): string {
  return text
    .replace(/목\(\s*\)/g, '목(木)')
    .replace(/화\(\s*\)/g, '화(火)')
    .replace(/토\(\s*\)/g, '토(土)')
    .replace(/금\(\s*\)/g, '금(金)')
    .replace(/수\(\s*\)/g, '수(水)')
}

// 모델 폴백 지원 Claude 호출 함수
async function callClaudeWithFallback(system: string, userPrompt: string, maxTokens: number = 4000): Promise<string> {
  if (!ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY 환경변수가 설정되어 있지 않습니다. Vercel 환경변수를 확인하세요.')
  }

  let lastError = ''
  for (const model of CANDIDATE_MODELS) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          system,
          messages: [{ role: 'user', content: userPrompt }]
        })
      })

      const data = await response.json()

      if (!response.ok) {
        lastError = `[${model}] ${data.error?.message || response.statusText}`
        console.warn(`Claude API (${model}) 호출 실패:`, lastError)
        continue // 다음 후보 모델로 재시도
      }

      const text = extractText(data.content)
      if (text && text.trim().length > 50) {
        return text
      }
    } catch (err: any) {
      lastError = `[${model}] 네트워크 에러: ${err.message}`
      console.warn(`Claude API (${model}) 요청 중단:`, lastError)
    }
  }

  throw new Error(`모든 Claude 모델 호출에 실패했습니다. 마지막 오류: ${lastError}`)
}

// 1. GET: 특정 ID의 궁합 결과 안전 조회 (RLS 우회)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID 파라미터가 필요합니다.' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('compatibility_results')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !data) {
      return NextResponse.json({ success: false, error: error?.message || '데이터를 찾을 수 없습니다.' }, { status: 404 })
    }

    return NextResponse.json({ success: true, record: data })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

// 2. POST: 궁합 리포트 생성 및 저장
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { existing_id, person1, person2, relation_type, user_notes } = body

    if (!person1 || !person2) {
      return NextResponse.json({ success: false, error: '두 사람의 사주 정보가 필요합니다.' }, { status: 400 })
    }

    const systemInstruction = `
당신은 대한민국 최고의 현대 명리학 자문가 '담운(潭雲)'입니다.
- 프로필: 30년 가까이 조직·마케팅 현장에서 사람을 뽑고 키운 대기업 임원 출신 + 20년 넘는 명리학 연구.
- 철학: "단정보다 전략", "겁주지 않기", "현실 비즈니스/재무/심리 언어".
- 미신적 공포(살, 액운, 부적)는 일절 배제하고, 두 사람의 기질 상호작용과 구체적 실행 로드맵(연도별/재무/주거 전략)을 제공합니다.
- HTML 형식으로 작성하며 (<section>, <h3>, <table>, <ul>, <p> 등), style은 inline으로 품격 있고 정갈하게 작성하세요.
- 테이블 스타일: table style="width:100%; border-collapse:collapse; margin:16px 0;" th/td style="border:1px solid #E5DFD3; padding:10px; text-align:center;"
`

    const baseContext = `
[의뢰 정보]
- 첫 번째 인물: ${person1.name} (${person1.gender === 'male' ? '남성' : '여성'}, ${person1.birth_year}년 ${person1.birth_month}월 ${person1.birth_day}일 ${person1.birth_hour || '00'}:${person1.birth_minute || '00'}, ${person1.calendar_type === 'solar' ? '양력' : '음력'}, ${person1.birth_place || '지역 미기재'})
- 두 번째 인물: ${person2.name} (${person2.gender === 'male' ? '남성' : '여성'}, ${person2.birth_year}년 ${person2.birth_month}월 ${person2.birth_day}일 ${person2.birth_hour || '00'}:${person2.birth_minute || '00'}, ${person2.calendar_type === 'solar' ? '양력' : '음력'}, ${person2.birth_place || '지역 미기재'})
- 관계 유형: ${relation_type}
- 의뢰인의 집중 사연: ${user_notes || '평생 궁합 및 전반적 기질 분석'}
`

    // 안정적인 2단계 통합 생성
    // Part A: 제1장 ~ 제5장 (기질, 오행, 조화도 스코어, 소통/갈등, 재물 시너지)
    const promptPartA = `
${baseContext}

다음 목차에 따라 제1장부터 제5장까지 풍부하고 깊이 있게 HTML 본문으로 작성해 주세요:
- 제1장: 두 사람의 원국(四柱)과 오행 에너지 비교 분석 (오행 목/화/토/금/수 분포 비교 테이블 필수 포함)
- 제2장: 핵심 기질 및 성향 행동 패턴 심층 비교
- 제3장: 궁합 총평 및 종합 조화도 점수 (100점 만점 스코어카드 및 3대 핵심 요약)
- 제4장: 소통 방식과 갈등 관리 전략 (사연에 나타난 갈등 원인 분석 및 실전 대화 공식)
- 제5장: 재물운 및 경제적 시너지 분석 (남편의 직장/사업 전환기 및 부부 공동 재정 안정화 룰)
`

    // Part B: 제6장 ~ 제11장 (연도별 5개년 흐름, 주거/부동산, 자녀운, 커리어 안정화, 건강, 최종 제언)
    const promptPartB = `
${baseContext}

다음 목차에 따라 제6장부터 제11장까지 구체적이고 실전적인 HTML 본문으로 작성해 주세요:
- 제6장: 향후 5개년(2026~2030) 부부/동반자 운세 흐름 및 전환점 (연도별 운세/주의점 테이블 필수 포함)
- 제7장: 주거/부동산/문서운 및 내 집 마련 최적 타이밍 (사연의 주택 재구매 적기, 추천 지역/방위 가이드)
- 제8장: 자녀운 및 가족 역학 관계 (자녀들과의 기운 조화, 대학/군복무 시기 부모의 지원 방향)
- 제9장: 직업/커리어 전환 및 안정화 전략 (남편의 직장 안착 시기 및 현실적 커리어 로드맵)
- 제10장: 건강 및 스트레스 관리 상호 보완 가이드
- 제11장: 담운(潭雲)의 최종 제언 (두 사람을 위한 3대 황금 수칙 및 담운 사주원 공식 면책조항)
`

    // 2단계 순차/안정 호출
    const textA = await callClaudeWithFallback(systemInstruction, promptPartA, 4000)
    const textB = await callClaudeWithFallback(systemInstruction, promptPartB, 4000)

    const fullReportHtml = cleanHanja(`${textA}\n\n<hr style="border:none; border-top:1px solid #E5DFD3; margin:40px 0;" />\n\n${textB}`)

    let finalId = existing_id

    if (existing_id) {
      // 기존 레코드에 결과 업데이트
      const { error: updateErr } = await supabase
        .from('compatibility_results')
        .update({
          report_html: fullReportHtml,
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', existing_id)

      if (updateErr) {
        console.error('Supabase 업데이트 실패:', updateErr)
      }
    } else {
      // 신규 레코드 등록
      const { data: newRow, error: insertErr } = await supabase
        .from('compatibility_results')
        .insert({
          person1,
          person2,
          relation_type,
          user_notes,
          report_html: fullReportHtml,
          status: 'completed'
        })
        .select()
        .single()

      if (insertErr) {
        console.error('Supabase 등록 실패:', insertErr)
      } else if (newRow) {
        finalId = newRow.id
      }
    }

    return NextResponse.json({
      success: true,
      id: finalId,
      report_html: fullReportHtml
    })
  } catch (err: any) {
    console.error('API Error in /api/compatibility:', err)
    return NextResponse.json(
      { success: false, error: err.message || '서버 처리 중 예상치 못한 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}