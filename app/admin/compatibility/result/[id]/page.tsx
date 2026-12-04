'use client'

import React, { useEffect, useState, useTransition } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const supabase = createClient(supabaseUrl, supabaseAnonKey)

interface PersonData {
  name: string
  gender: 'male' | 'female'
  birth_year: number
  birth_month: number
  birth_day: number
  birth_hour: string
  birth_minute: string
  calendar_type: 'solar' | 'lunar'
  birth_place?: string
  saju?: any
}

interface CompatibilityRecord {
  id: string
  created_at: string
  relation_type: string
  user_notes?: string
  person1: PersonData
  person2: PersonData
  report_html?: string
  status?: string
}

export default function CompatibilityResultPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id as string

  const [record, setRecord] = useState<CompatibilityRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [regenerating, setRegenerating] = useState(false)
  const [regenProgress, setRegenProgress] = useState<string>('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      const { data, error: dbError } = await supabase
        .from('compatibility_results')
        .select('*')
        .eq('id', id)
        .single()

      if (dbError) throw dbError
      setRecord(data)
    } catch (err: any) {
      console.error('데이터 로드 실패:', err)
      setError(err.message || '데이터를 불러오는 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (mounted && id) {
      loadData()
    }
  }, [mounted, id])

  // 빈 리포트일 때 즉시 AI 생성/재생성 실행
  const handleRegenerate = async () => {
    if (!record) return
    setRegenerating(true)
    setRegenProgress('담운 사주원 AI 엔진이 11개 챕터 정밀 궁합 리포트를 작성하고 있습니다... (약 20~30초 소요)')

    try {
      const res = await fetch('/api/compatibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          existing_id: record.id,
          person1: record.person1,
          person2: record.person2,
          relation_type: record.relation_type,
          user_notes: record.user_notes || ''
        })
      })

      const result = await res.json()

      if (!res.ok || !result.success) {
        throw new Error(result.error || '리포트 생성에 실패했습니다.')
      }

      setRegenProgress('리포트 생성이 완료되었습니다! 화면을 갱신합니다.')
      // 최신 데이터 다시 로드
      await loadData()
    } catch (err: any) {
      alert(`생성 실패: ${err.message}`)
    } finally {
      setRegenerating(false)
      setRegenProgress('')
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (!mounted || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F4EFE6', color: '#1F2A44', fontFamily: 'Pretendard, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', marginBottom: '16px' }}>⏳</div>
          <div style={{ fontSize: '16px', fontWeight: 600 }}>궁합 데이터를 불러오는 중입니다...</div>
        </div>
      </div>
    )
  }

  if (error || !record) {
    return (
      <div style={{ minHeight: '100vh', padding: '40px 20px', background: '#F4EFE6', color: '#1F2A44', fontFamily: 'Pretendard, sans-serif' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', background: '#FAF8F3', padding: '30px', borderRadius: '16px', border: '1px solid #E5DFD3', textAlign: 'center' }}>
          <h2 style={{ color: '#B8714A', marginBottom: '12px' }}>데이터를 찾을 수 없습니다</h2>
          <p style={{ color: '#666', marginBottom: '24px' }}>{error || '해당 ID의 궁합 결과가 존재하지 않습니다.'}</p>
          <Link href="/admin/compatibility" style={{ display: 'inline-block', padding: '10px 20px', background: '#1F2A44', color: '#fff', borderRadius: '8px', textDecoration: 'none' }}>
            ← 궁합 목록으로 돌아가기
          </Link>
        </div>
      </div>
    )
  }

  const p1 = record.person1
  const p2 = record.person2
  const relationLabels: Record<string, string> = {
    couple: '연인 / 결혼 예정',
    married: '부부',
    business: '동업 / 비즈니스 파트너',
    friend: '친구 / 동료'
  }

  const hasReport = record.report_html && record.report_html.trim().length > 100

  return (
    <div style={{ minHeight: '100vh', background: '#F4EFE6', fontFamily: 'Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', padding: '30px 20px 80px', color: '#1F2A44' }}>
      
      {/* 상단 컨트롤 바 (인쇄 시 숨김) */}
      <div className="no-print" style={{ maxWidth: '1000px', margin: '0 auto 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <Link href="/admin/compatibility" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: '#FAF8F3', border: '1px solid #E5DFD3', borderRadius: '8px', color: '#1F2A44', textDecoration: 'none', fontSize: '14px', fontWeight: 600 }}>
          ← 궁합 목록으로
        </Link>
        
        <div style={{ display: 'flex', gap: '10px' }}>
          <Link href="/admin/compatibility/new" style={{ padding: '8px 16px', background: '#B8925A', color: '#fff', borderRadius: '8px', textDecoration: 'none', fontSize: '14px', fontWeight: 600 }}>
            ✨ 새 궁합
          </Link>
          <button onClick={handlePrint} style={{ padding: '8px 16px', background: '#1F2A44', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            🖨️ 인쇄 / PDF 저장
          </button>
        </div>
      </div>

      {/* 두 사람 기본 정보 카드 */}
      <div style={{ maxWidth: '1000px', margin: '0 auto 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        {/* Person 1 */}
        <div style={{ background: '#1F2A44', color: '#FAF8F3', padding: '20px', borderRadius: '14px', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '18px' }}>👤</span>
            <span style={{ fontSize: '18px', fontWeight: 700 }}>{p1.name}</span>
            <span style={{ fontSize: '13px', background: 'rgba(255,255,255,0.15)', padding: '2px 8px', borderRadius: '4px' }}>
              {p1.gender === 'male' ? '남성' : '여성'}
            </span>
          </div>
          <div style={{ fontSize: '13px', opacity: 0.9, lineHeight: 1.8 }}>
            🎂 {p1.birth_year}년 {p1.birth_month}월 {p1.birth_day}일 ({p1.calendar_type === 'solar' ? '양력' : '음력'})<br />
            ⏰ {p1.birth_hour || '00'}:{p1.birth_minute || '00'} {p1.birth_place ? `• 📍 ${p1.birth_place}` : ''}
          </div>
        </div>

        {/* Person 2 */}
        <div style={{ background: '#B8925A', color: '#FAF8F3', padding: '20px', borderRadius: '14px', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '18px' }}>👤</span>
            <span style={{ fontSize: '18px', fontWeight: 700 }}>{p2.name}</span>
            <span style={{ fontSize: '13px', background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '4px' }}>
              {p2.gender === 'male' ? '남성' : '여성'}
            </span>
          </div>
          <div style={{ fontSize: '13px', opacity: 0.95, lineHeight: 1.8 }}>
            🎂 {p2.birth_year}년 {p2.birth_month}월 {p2.birth_day}일 ({p2.calendar_type === 'solar' ? '양력' : '음력'})<br />
            ⏰ {p2.birth_hour || '00'}:{p2.birth_minute || '00'} {p2.birth_place ? `• 📍 ${p2.birth_place}` : ''}
          </div>
        </div>
      </div>

      {/* 관계 및 의뢰 사연 요약 */}
      <div style={{ maxWidth: '1000px', margin: '0 auto 24px', background: '#FAF8F3', border: '1px solid #E5DFD3', borderRadius: '14px', padding: '20px' }}>
        <div style={{ fontSize: '14px', fontWeight: 700, color: '#1F2A44', marginBottom: '8px' }}>
          관계: <span style={{ color: '#B8925A' }}>💍 {relationLabels[record.relation_type] || record.relation_type}</span>
        </div>
        {record.user_notes && (
          <div style={{ marginTop: '10px', padding: '12px 16px', background: '#F4EFE6', borderRadius: '8px', fontSize: '13px', lineHeight: 1.7, color: '#444' }}>
            💭 <strong>의뢰 사연:</strong> {record.user_notes}
          </div>
        )}
      </div>

      {/* 리포트 본문 또는 재생성 안내 영역 */}
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        {hasReport ? (
          <div 
            style={{ background: '#FAF8F3', border: '1px solid #E5DFD3', borderRadius: '16px', padding: '40px 32px', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}
            dangerouslySetInnerHTML={{ __html: record.report_html! }}
          />
        ) : (
          <div style={{ background: '#FAF8F3', border: '1px solid #E5DFD3', borderRadius: '16px', padding: '60px 20px', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📄</div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1F2A44', marginBottom: '8px' }}>
              리포트 본문이 비어 있습니다.
            </h3>
            <p style={{ fontSize: '14px', color: '#666', maxWidth: '500px', margin: '0 auto 24px', lineHeight: 1.6 }}>
              이전에 생성되지 않았거나 비어있는 기록입니다. 아래 버튼을 누르면 입력된 사연을 바탕으로 <strong>11개 챕터 정밀 궁합 리포트</strong>를 즉시 생성합니다.
            </p>

            {regenerating ? (
              <div style={{ padding: '20px', background: '#F4EFE6', borderRadius: '12px', display: 'inline-block', maxWidth: '600px' }}>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#1F2A44', marginBottom: '4px' }}>
                  {regenProgress}
                </div>
                <div style={{ fontSize: '12px', color: '#777' }}>
                  대기업 임원 30년 현장 경험과 20년 명리학 연구를 융합하여 정밀 분석 중입니다.
                </div>
              </div>
            ) : (
              <button
                onClick={handleRegenerate}
                style={{
                  padding: '14px 28px',
                  background: '#1F2A44',
                  color: '#FAF8F3',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '15px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(31,42,68,0.2)'
                }}
              >
                🔄 AI 궁합 리포트 즉시 생성하기
              </button>
            )}
          </div>
        )}
      </div>

      {/* 인쇄 스타일 */}
      <style jsx global>{`
        @media print {
          body { background: #fff !important; }
          .no-print { display: none !important; }
          div { box-shadow: none !important; }
        }
      `}</style>
    </div>
  )
}