'use client'

import React, { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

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
  const rawId = params?.id
  const id = typeof rawId === 'string' ? rawId : Array.isArray(rawId) ? rawId[0] : ''

  const [record, setRecord] = useState<CompatibilityRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [progressMsg, setProgressMsg] = useState('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // 서버 API를 통해 안전하게 데이터 조회
  const loadRecordData = async () => {
    if (!id || id === 'undefined') return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(`/api/compatibility?id=${encodeURIComponent(id)}`, {
        cache: 'no-store'
      })
      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.error || '데이터를 불러오지 못했습니다.')
      }

      setRecord(data.record)
    } catch (err: any) {
      console.error('데이터 로드 실패:', err)
      setError(err.message || '데이터를 불러오는 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (mounted && id && id !== 'undefined') {
      loadRecordData()
    }
  }, [mounted, id])

  // AI 리포트 생성 및 재생성 핸들러
  const handleGenerateReport = async () => {
    if (!record) return
    setGenerating(true)
    setProgressMsg('담운 사주원 AI 엔진이 11개 챕터 정밀 궁합 리포트를 작성하고 있습니다. (약 20~30초 소요)')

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
        throw new Error(result.error || '리포트 생성 중 오류가 발생했습니다.')
      }

      setProgressMsg('리포트 생성이 완료되었습니다! 화면을 갱신합니다.')
      await loadRecordData()
    } catch (err: any) {
      alert(`생성 실패 안내:\n${err.message}`)
    } finally {
      setGenerating(false)
      setProgressMsg('')
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (!mounted || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F4EFE6', color: '#1F2A44', fontFamily: 'Pretendard, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '36px', marginBottom: '16px' }}>⏳</div>
          <div style={{ fontSize: '16px', fontWeight: 600 }}>궁합 데이터를 안전하게 불러오는 중입니다...</div>
        </div>
      </div>
    )
  }

  if (error || !record) {
    return (
      <div style={{ minHeight: '100vh', padding: '60px 20px', background: '#F4EFE6', color: '#1F2A44', fontFamily: 'Pretendard, sans-serif' }}>
        <div style={{ maxWidth: '650px', margin: '0 auto', background: '#FAF8F3', padding: '36px', borderRadius: '16px', border: '1px solid #E5DFD3', textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>⚠️</div>
          <h2 style={{ color: '#B8714A', marginBottom: '12px', fontSize: '20px' }}>데이터를 불러올 수 없습니다</h2>
          <p style={{ color: '#666', fontSize: '14px', lineHeight: 1.6, marginBottom: '24px' }}>{error}</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button onClick={loadRecordData} style={{ padding: '10px 20px', background: '#1F2A44', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
              다시 시도
            </button>
            <Link href="/admin/compatibility" style={{ display: 'inline-block', padding: '10px 20px', background: '#FAF8F3', color: '#1F2A44', border: '1px solid #CCC', borderRadius: '8px', textDecoration: 'none', fontWeight: 600 }}>
              ← 궁합 목록으로
            </Link>
          </div>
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

  const hasReport = record.report_html && record.report_html.trim().length > 150

  return (
    <div style={{ minHeight: '100vh', background: '#F4EFE6', fontFamily: 'Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', padding: '30px 20px 80px', color: '#1F2A44' }}>
      
      {/* 상단 컨트롤 바 */}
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
          <div style={{ marginTop: '10px', padding: '14px 18px', background: '#F4EFE6', borderRadius: '8px', fontSize: '14px', lineHeight: 1.7, color: '#333' }}>
            💭 <strong>의뢰 사연:</strong> {record.user_notes}
          </div>
        )}
      </div>

      {/* 리포트 본문 또는 생성 버튼 */}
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
              리포트 본문이 아직 생성되지 않았습니다.
            </h3>
            <p style={{ fontSize: '14px', color: '#666', maxWidth: '520px', margin: '0 auto 24px', lineHeight: 1.6 }}>
              입력해주신 사연과 두 분의 사주 정보를 바탕으로 <strong>11개 챕터 정밀 궁합 리포트</strong>를 작성합니다.
            </p>

            {generating ? (
              <div style={{ padding: '24px', background: '#F4EFE6', borderRadius: '12px', display: 'inline-block', maxWidth: '600px' }}>
                <div style={{ fontSize: '28px', marginBottom: '10px' }}>⏳</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#1F2A44', marginBottom: '6px' }}>
                  {progressMsg}
                </div>
                <div style={{ fontSize: '13px', color: '#666' }}>
                  대기업 임원 30년의 현실 비즈니스 시각과 20년 명리학 연구를 융합하여 분석 중입니다.
                </div>
              </div>
            ) : (
              <button
                onClick={handleGenerateReport}
                style={{
                  padding: '14px 32px',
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