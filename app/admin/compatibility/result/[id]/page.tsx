'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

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

interface CompatibilityData {
  id: string
  person1_name: string
  person1_gender: string
  person1_birth_date: string
  person1_birth_time: string
  person1_birth_city: string
  person1_calendar: string
  person2_name: string
  person2_gender: string
  person2_birth_date: string
  person2_birth_time: string
  person2_birth_city: string
  person2_calendar: string
  relationship_type: string
  question?: string
  report_html?: string
  created_at: string
}

export default function CompatibilityResultPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id as string

  const [mounted, setMounted] = useState(false)
  const [data, setData] = useState<CompatibilityData | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  // 1. 하이드레이션 에러(#418) 방지를 위한 마운트 확인
  useEffect(() => {
    setMounted(true)
  }, [])

  // 2. DB에서 데이터 불러오기
  useEffect(() => {
    if (!mounted || !id) return

    async function loadData() {
      setLoading(true)
      try {
        const { data: result, error } = await supabase
          .from('compatibility_readings')
          .select('*')
          .eq('id', id)
          .single()

        if (error || !result) {
          setErrorMsg('해당 궁합 분석 데이터를 찾을 수 없습니다.')
        } else {
          setData(result)
        }
      } catch (err) {
        setErrorMsg('데이터 로딩 중 오류가 발생했습니다: ' + String(err))
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [mounted, id])

  // SSR / CSR 불일치 방지
  if (!mounted) return null

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', background: '#F4EFE6',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'Pretendard, -apple-system, sans-serif',
      }}>
        <div style={{ textAlign: 'center', color: '#1F2A44' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold' }}>담운 사주원 궁합 리포트를 불러오는 중...</div>
        </div>
      </div>
    )
  }

  if (errorMsg || !data) {
    return (
      <div style={{
        minHeight: '100vh', background: '#F4EFE6',
        padding: '40px 20px', textAlign: 'center',
        fontFamily: 'Pretendard, -apple-system, sans-serif',
      }}>
        <div style={{
          maxWidth: '600px', margin: '0 auto', background: 'white',
          padding: '40px', borderRadius: '16px', border: '1px solid #E5DFD5'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
          <h2 style={{ color: '#1F2A44', marginBottom: '12px' }}>분석 결과를 불러올 수 없습니다</h2>
          <p style={{ color: '#666', marginBottom: '24px' }}>{errorMsg}</p>
          <Link href="/admin/compatibility" style={{
            background: '#1F2A44', color: 'white', padding: '12px 24px',
            borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold'
          }}>
            새 궁합 분석하기
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#F4EFE6',
      padding: '30px 20px 80px',
      fontFamily: 'Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      color: '#1F2A44',
    }}>
      {/* 상단 네비게이션 & 버튼 */}
      <div style={{
        maxWidth: '920px', margin: '0 auto 20px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px'
      }}>
        <Link href="/admin/compatibility/list" style={{
          color: '#1F2A44', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold',
          background: 'white', padding: '8px 16px', borderRadius: '8px', border: '1px solid #E5DFD5'
        }}>
          ← 궁합 목록으로
        </Link>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => router.push('/admin/compatibility')}
            style={{
              padding: '8px 16px', background: '#B8925A', color: 'white',
              border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px'
            }}
          >
            🔮 새 궁합
          </button>
          <button
            onClick={() => window.print()}
            style={{
              padding: '8px 16px', background: '#1F2A44', color: 'white',
              border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px'
            }}
          >
            🖨️ 인쇄 / PDF 저장
          </button>
        </div>
      </div>

      {/* 두 사람 프로필 카드 */}
      <div style={{
        maxWidth: '920px', margin: '0 auto 20px',
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px',
      }}>
        {/* Person 1 */}
        <div style={{
          background: 'linear-gradient(135deg, #1F2A44, #2C3E66)',
          color: 'white', padding: '20px', borderRadius: '14px',
          boxShadow: '0 4px 12px rgba(31, 42, 68, 0.15)',
        }}>
          <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>
            👤 {data.person1_name} ({data.person1_gender === 'male' ? '남성' : '여성'})
          </div>
          <div style={{ fontSize: '13px', opacity: 0.9, lineHeight: '1.8' }}>
            🎂 {data.person1_birth_date} ({data.person1_calendar === 'lunar' ? '음력' : '양력'})<br />
            ⏰ {data.person1_birth_time || '시간 미입력'}<br />
            📍 {data.person1_birth_city}
          </div>
        </div>

        {/* Person 2 */}
        <div style={{
          background: 'linear-gradient(135deg, #8B6914, #B8925A)',
          color: 'white', padding: '20px', borderRadius: '14px',
          boxShadow: '0 4px 12px rgba(184, 146, 90, 0.15)',
        }}>
          <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>
            👤 {data.person2_name} ({data.person2_gender === 'male' ? '남성' : '여성'})
          </div>
          <div style={{ fontSize: '13px', opacity: 0.9, lineHeight: '1.8' }}>
            🎂 {data.person2_birth_date} ({data.person2_calendar === 'lunar' ? '음력' : '양력'})<br />
            ⏰ {data.person2_birth_time || '시간 미입력'}<br />
            📍 {data.person2_birth_city}
          </div>
        </div>
      </div>

      {/* 관계 및 의뢰 사연 카드 */}
      <div style={{
        maxWidth: '920px', margin: '0 auto 24px',
        background: '#FAF8F3', border: '1px solid #E5DFD5',
        borderRadius: '14px', padding: '20px',
      }}>
        <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#1F2A44', marginBottom: '8px' }}>
          관계: <span style={{ color: '#B8925A' }}>{RELATIONSHIP_KO[data.relationship_type] || data.relationship_type}</span>
        </div>
        {data.question && (
          <div style={{
            background: 'white', border: '1px solid #E5DFD5',
            padding: '14px 16px', borderRadius: '10px', fontSize: '14px',
            color: '#4A5568', lineHeight: '1.8', marginTop: '10px'
          }}>
            💬 <strong>의뢰 사연:</strong> {data.question}
          </div>
        )}
      </div>

      {/* 리포트 본문 출력 영역 (HTML 렌더링) */}
      <div style={{
        maxWidth: '920px', margin: '0 auto',
        background: 'white', border: '1px solid #E5DFD5',
        borderRadius: '16px', padding: '40px 30px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
      }}>
        {data.report_html && data.report_html.trim().length > 0 ? (
          <div
            className="damun-report-content"
            dangerouslySetInnerHTML={{ __html: data.report_html }}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#666' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>📄</div>
            <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#1F2A44' }}>
              리포트 본문이 생성되지 않았거나 비어 있습니다.
            </p>
            <p style={{ fontSize: '14px', color: '#888', marginTop: '6px' }}>
              새로 궁합 분석을 시작해 주시기 바랍니다.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}