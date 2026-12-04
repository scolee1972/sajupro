import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const maxDuration = 300 // Vercel 5분 타임아웃
export const dynamic = 'force-dynamic'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const supabase = createClient(supabaseUrl, supabaseKey)

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || ''
const CLAUDE_MODEL = 'claude-sonnet-5-5'

// Claude 응답 텍스트 추출 헬퍼 (thinking 블록 및 일반 text 블록 완벽 처리)
function extractText(content: any[]): string {
  if (!Array.isArray(content)) return ''
  return content
    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { existing_id, person1, person2, relation_type, user_notes } = body

    if (!person1 || !person2) {
      return NextResponse.json({ success: false, error: '두 사람의 정보가 필요합니다.' }, { status: 400 })
    }

    if (!ANTHROPIC_API_KEY) {
      return NextResponse.json({ success: false, error: 'ANTHROPIC_API_KEY가 설정되지 않았습니다.' }, { status: 500 })
    }

    // 공통 프롬프트 시스템 지침
    const systemInstruction = `
당신은 대한민국 최고의 현대 명리학 자문가 '담운(潭雲)'입니다.
- 프로필: 30년 가까이 조직·마케팅 현장에서 사람을 뽑고 키운 대기업 임원 출신 + 20년 넘는 명리학 연구.
- 철학: "단정보다 전략", "겁주지 않기", "현실 비즈니스/재무/심리 언어".
- 미신적 공포(살, 액운, 부적)는 일절 배제하고, 두 사람의 기질 상호작용과 구체적 실행 로드맵(연도별/재무/주거 전략)을 제공합니다.
- HTML 형식으로 작성하며 (<section>, <h3>, <table>, <ul>, <p> 등), style은 inline으로 깔끔하고 품격 있게 작성하세요.
`

    const baseContext = `
[의뢰 정보]
- 첫 번째 인물: ${person1.name} (${person1.gender === 'male' ? '남성' : '여성'}, ${person1.birth_year}년 ${person1.birth_month}월 ${person1.birth_day}일 ${person1.birth_hour || '00'}:${person1.birth_minute || '00'}, ${person1.calendar_type === 'solar' ? '양력' : '음력'})
- 두 번째 인물: ${person2.name} (${person2.gender === 'male' ? '남성' : '여성'}, ${person2.birth_year}년 ${person2.birth_month}월 ${person2.birth_day}일 ${person2.birth_hour || '00'}:${person2.birth_minute || '00'}, ${person2.calendar_type === 'solar' ? '양력' : '음력'})
- 관계 유형: ${relation_type}
- 집중 의뢰 사연: ${user_notes || '전반적인 평생 궁합 및 기질 조화'}
`

    // 4개 파트 병렬 호출
    const [part1Res, part2Res, part3Res, part4Res] = await Promise.all([
      // Part 1: Ch 1 ~ 3
      fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: CLAUDE_MODEL,
          max_tokens: 4000,
          system: systemInstruction,
          messages: [
            {
              role: 'user',
              content: `${baseContext}\n\n아래 챕터를 풍부하고 깊이 있게 HTML로 작성해 주세요:\n- 제1장: 두 사람의 원국(四柱)과 오행 에너지 비교 분석 (오행 분포 비교표 table 포함)\n- 제2장: 핵심 기질 및 행동 패턴 비교\n- 제3장: 궁합 총평 및 종합 조화도 점수 (100점 만점 기준 점수 카드 및 핵심 요약)`
            }
          ]
        })
      }),

      // Part 2: Ch 4 ~ 5
      fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: CLAUDE_MODEL,
          max_tokens: 4000,
          system: systemInstruction,
          messages: [
            {
              role: 'user',
              content: `${baseContext}\n\n아래 챕터를 사연 맞춤형으로 풍부하게 HTML로 작성해 주세요:\n- 제4장: 소통 및 갈등 관리 전략 (갈등 원인 3가지 및 해결 공식)\n- 제5장: 재물운 및 경제적 시너지 분석 (의뢰 사연의 사업/직장/재무 상황 반영)`
            }
          ]
        })
      }),

      // Part 3: Ch 6 ~ 8
      fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: CLAUDE_MODEL,
          max_tokens: 4000,
          system: systemInstruction,
          messages: [
            {
              role: 'user',
              content: `${baseContext}\n\n아래 챕터를 연도별로 상세하게 HTML로 작성해 주세요:\n- 제6장: 향후 5개년(2026~2030) 부부/동반자 운세 흐름 및 전환점 (연도별 테이블 포함)\n- 제7장: 주거/부동산/문서운 및 이사/매매 최적 타이밍 (사연의 주택 구매 시기 및 방위 조언)\n- 제8장: 자녀운 및 가족 역학 관계 (자녀와의 합, 학업/진로 시너지)`
            }
          ]
        })
      }),

      // Part 4: Ch 9 ~ 11
      fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: CLAUDE_MODEL,
          max_tokens: 4000,
          system: systemInstruction,
          messages: [
            {
              role: 'user',
              content: `${baseContext}\n\n아래 챕터를 현실적인 실행 전략으로 HTML로 작성해 주세요:\n- 제9장: 직업/커리어 전환 및 안정화 전략 (남편의 직장 안정화 시기 및 아내의 조력 포인트)\n- 제10장: 건강 및 스트레스 관리 상호 보완 가이드\n- 제11장: 담운의 최종 제언 (두 사람을 위한 3대 황금 수칙 및 담운 사주원 공식 면책조항)`
            }
          ]
        })
      })
    ])

    const p1Json = await part1Res.json()
    const p2Json = await part2Res.json()
    const p3Json = await part3Res.json()
    const p4Json = await part4Res.json()

    const p1Text = extractText(p1Json.content)
    const p2Text = extractText(p2Json.content)
    const p3Text = extractText(p3Json.content)
    const p4Text = extractText(p4Json.content)

    const combinedHtml = cleanHanja([p1Text, p2Text, p3Text, p4Text].join('\n\n'))

    if (!combinedHtml || combinedHtml.length < 200) {
      throw new Error('Claude AI로부터 리포트 내용을 받아오지 못했습니다. API 응답 상태를 확인하세요.')
    }

    let recordId = existing_id

    if (existing_id) {
      // 기존 레코드 업데이트
      const { error: updateError } = await supabase
        .from('compatibility_results')
        .update({
          report_html: combinedHtml,
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', existing_id)

      if (updateError) throw updateError
    } else {
      // 새 레코드 생성
      const { data: newRecord, error: insertError } = await supabase
        .from('compatibility_results')
        .insert({
          relation_type,
          user_notes,
          person1,
          person2,
          report_html: combinedHtml,
          status: 'completed'
        })
        .select()
        .single()

      if (insertError) throw insertError
      recordId = newRecord.id
    }

    return NextResponse.json({
      success: true,
      id: recordId,
      report_html: combinedHtml
    })
  } catch (error: any) {
    console.error('궁합 리포트 생성 오류:', error)
    return NextResponse.json({ success: false, error: error.message || '서버 처리 중 오류가 발생했습니다.' }, { status: 500 })
  }
}