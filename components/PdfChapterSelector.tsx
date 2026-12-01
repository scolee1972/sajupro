'use client'

import { useState } from 'react'
import { REPORT_CHAPTERS_15, ChapterDefinition } from '@/lib/products'
import { BRAND } from '@/lib/brand'

interface Props {
  reportHtml: string
  customer: any
  followups?: any[]
  sajuData?: any
  isPremium: boolean
  isAdmin: boolean
}

function generateSajuChartHtml(sajuData: any, customerName: string): string {
  if (!sajuData) return ''

  const STEM_INFO: Record<string, any> = {
    '갑': { hanja: '甲', element: '목', color: '#22c55e', bg: '#dcfce7' },
    '을': { hanja: '乙', element: '목', color: '#22c55e', bg: '#dcfce7' },
    '병': { hanja: '丙', element: '화', color: '#ef4444', bg: '#fee2e2' },
    '정': { hanja: '丁', element: '화', color: '#ef4444', bg: '#fee2e2' },
    '무': { hanja: '戊', element: '토', color: '#f59e0b', bg: '#fef3c7' },
    '기': { hanja: '己', element: '토', color: '#f59e0b', bg: '#fef3c7' },
    '경': { hanja: '庚', element: '금', color: '#94a3b8', bg: '#f1f5f9' },
    '신': { hanja: '辛', element: '금', color: '#94a3b8', bg: '#f1f5f9' },
    '임': { hanja: '壬', element: '수', color: '#3b82f6', bg: '#dbeafe' },
    '계': { hanja: '癸', element: '수', color: '#3b82f6', bg: '#dbeafe' },
  }

  const BRANCH_INFO: Record<string, any> = {
    '자': { hanja: '子', element: '수', color: '#3b82f6', bg: '#dbeafe' },
    '축': { hanja: '丑', element: '토', color: '#f59e0b', bg: '#fef3c7' },
    '인': { hanja: '寅', element: '목', color: '#22c55e', bg: '#dcfce7' },
    '묘': { hanja: '卯', element: '목', color: '#22c55e', bg: '#dcfce7' },
    '진': { hanja: '辰', element: '토', color: '#f59e0b', bg: '#fef3c7' },
    '사': { hanja: '巳', element: '화', color: '#ef4444', bg: '#fee2e2' },
    '오': { hanja: '午', element: '화', color: '#ef4444', bg: '#fee2e2' },
    '미': { hanja: '未', element: '토', color: '#f59e0b', bg: '#fef3c7' },
    '신': { hanja: '申', element: '금', color: '#94a3b8', bg: '#f1f5f9' },
    '유': { hanja: '酉', element: '금', color: '#94a3b8', bg: '#f1f5f9' },
    '술': { hanja: '戌', element: '토', color: '#f59e0b', bg: '#fef3c7' },
    '해': { hanja: '亥', element: '수', color: '#3b82f6', bg: '#dbeafe' },
  }

  const elementCount = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 }
  ;[sajuData.year, sajuData.month, sajuData.day, sajuData.hour].forEach((p: any) => {
    const stemElem = STEM_INFO[p?.stem]?.element
    const branchElem = BRANCH_INFO[p?.branch]?.element
    if (stemElem) elementCount[stemElem as keyof typeof elementCount]++
    if (branchElem) elementCount[branchElem as keyof typeof elementCount]++
  })

  const total = 8

  function renderPillar(pillar: any, label: string, sublabel: string, isMain: boolean = false) {
    if (!pillar) return ''
    const stemInfo = STEM_INFO[pillar.stem]
    const branchInfo = BRANCH_INFO[pillar.branch]
    return `
      <td style="padding:0;width:25%;vertical-align:top">
        <div style="background:${isMain ? '#fffbeb' : 'white'};border:${isMain ? '2px solid ' + BRAND.colors.warmGold : '1px solid #e5e7eb'};border-radius:8px;overflow:hidden">
          <div style="background:${isMain ? BRAND.colors.warmGold : BRAND.colors.primaryNavy};color:white;padding:6px 4px;text-align:center">
            <div style="font-weight:bold;font-size:12px">${label}</div>
            <div style="font-size:9px;opacity:0.8">${sublabel}</div>
          </div>
          <div style="background:${stemInfo?.bg || '#FAF8F3'};padding:12px 4px;text-align:center;border-bottom:1px dashed #ddd">
            <div style="font-size:24px;font-weight:bold;color:${stemInfo?.color || BRAND.colors.primaryNavy};font-family:'Noto Serif KR', serif;">${stemInfo?.hanja || pillar.stem}</div>
            <div style="font-size:10px;color:#666;margin-top:2px">${pillar.stem}(${stemInfo?.element || ''})</div>
          </div>
          <div style="background:${branchInfo?.bg || '#FAF8F3'};padding:12px 4px;text-align:center">
            <div style="font-size:24px;font-weight:bold;color:${branchInfo?.color || BRAND.colors.primaryNavy};font-family:'Noto Serif KR', serif;">${branchInfo?.hanja || pillar.branch}</div>
            <div style="font-size:10px;color:#666;margin-top:2px">${pillar.branch}(${branchInfo?.element || ''})</div>
          </div>
        </div>
      </td>
    `
  }

  const elements = [
    { name: '목(木)', key: '목', color: '#22c55e' },
    { name: '화(火)', key: '화', color: '#ef4444' },
    { name: '토(土)', key: '토', color: '#f59e0b' },
    { name: '금(金)', key: '금', color: '#94a3b8' },
    { name: '수(水)', key: '수', color: '#3b82f6' },
  ]

  const elementBars = elements.map(elem => {
    const count = elementCount[elem.key as keyof typeof elementCount] || 0
    const percentage = (count / total) * 100
    const status = count >= 3 ? '과다' : count === 0 ? '부족' : '적정'
    const statusColor = count >= 3 ? '#ef4444' : count === 0 ? '#94a3b8' : BRAND.colors.positiveGreen
    return `
      <tr>
        <td style="padding:4px 8px;font-size:12px;font-weight:bold;color:${elem.color};width:80px">${elem.name}</td>
        <td style="padding:4px">
          <div style="background:#f1f5f9;border-radius:6px;height:18px;position:relative;overflow:hidden">
            <div style="width:${percentage}%;height:100%;background:${elem.color};border-radius:6px"></div>
            <div style="position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold;color:${percentage > 30 ? 'white' : BRAND.colors.primaryNavy}">${count}/8 (${percentage.toFixed(0)}%)</div>
          </div>
        </td>
        <td style="padding:4px 8px;font-size:11px;font-weight:bold;color:${statusColor};width:50px;text-align:center">${status}</td>
      </tr>
    `
  }).join('')

  const dayStemInfo = STEM_INFO[sajuData.dayMaster]
  const lacking = Object.entries(elementCount).filter(([, v]) => v === 0).map(([k]) => k).join(', ')
  const overflow = Object.entries(elementCount).filter(([, v]) => v >= 3).map(([k]) => k).join(', ')

  return `
    <div style="margin:20px 0;page-break-inside:avoid">
      <h2 style="color:${BRAND.colors.primaryNavy};font-size:19px;border-bottom:2px solid ${BRAND.colors.warmGold};padding-bottom:8px;margin:0 0 14px">
        📊 ${customerName}님의 사주 원국표 및 오행 분포
      </h2>

      <table style="width:100%;border-collapse:separate;border-spacing:4px;margin-bottom:14px">
        <tr>
          ${renderPillar(sajuData.hour, '시주', '자녀·말년')}
          ${renderPillar(sajuData.day, '일주', '본인·배우자', true)}
          ${renderPillar(sajuData.month, '월주', '부모·사회운')}
          ${renderPillar(sajuData.year, '년주', '근본·초년운')}
        </tr>
      </table>

      <div style="background:#FAF8F3;border:1px solid ${BRAND.colors.warmGold};border-radius:8px;padding:10px;margin-bottom:14px;text-align:center">
        <div style="font-size:12px;color:#666;margin-bottom:2px">⭐ 일간(日干) - 본인의 기질과 에너지 중심</div>
        <div style="font-size:17px;font-weight:bold;color:${dayStemInfo?.color || BRAND.colors.primaryNavy}">
          <span style="font-family:'Noto Serif KR', serif;">${dayStemInfo?.hanja || ''}</span> (${sajuData.dayMaster}) · ${dayStemInfo?.element || ''} 기운
        </div>
      </div>

      <h3 style="color:${BRAND.colors.primaryNavy};font-size:14px;margin:10px 0 6px">오행(五行) 에너지 균형 진단</h3>
      <table style="width:100%;border-collapse:collapse">
        ${elementBars}
      </table>

      <div style="background:#FAF8F3;border-left:3px solid ${BRAND.colors.warmGold};padding:10px;border-radius:6px;font-size:12px;margin-top:10px">
        <strong style="color:${BRAND.colors.primaryNavy}">💡 오행 핵심 요약:</strong>
        ${lacking ? `<div>• <strong style="color:#ef4444">보완이 필요한 기운:</strong> ${lacking}</div>` : ''}
        ${overflow ? `<div>• <strong style="color:${BRAND.colors.cautionRust}">강하게 작용하는 기운:</strong> ${overflow}</div>` : ''}
        <div>• <strong>본원(일간) 오행:</strong> ${dayStemInfo?.element || ''}</div>
      </div>
    </div>
  `
}

export default function PdfChapterSelector({ reportHtml, customer, followups = [], sajuData, isPremium, isAdmin }: Props) {
  const [show, setShow] = useState(false)
  const canSelectAll = isAdmin || isPremium
  const [selected, setSelected] = useState<Set<string>>(
    new Set(REPORT_CHAPTERS_15.filter(c => c.isFreePreview || canSelectAll).map(c => c.id))
  )
  const [includeFollowups, setIncludeFollowups] = useState(false)
  const [includeSajuChart, setIncludeSajuChart] = useState(true)

  function toggle(id: string) {
    const ch = REPORT_CHAPTERS_15.find(c => c.id === id)
    if (!ch) return
    if (!ch.isFreePreview && !canSelectAll) {
      alert('🔒 프리미엄 챕터입니다.')
      return
    }
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  function selectAll() {
    setSelected(new Set(REPORT_CHAPTERS_15.map(c => c.id)))
  }

  function deselectAll() {
    setSelected(new Set())
  }

  function handleDownload() {
    if (selected.size === 0 && !includeSajuChart) {
      alert('최소 1개 챕터를 선택해주세요')
      return
    }

    const selectedChapters = Array.from(selected)
    const sections = reportHtml.split(/(?=<h2)/g).filter((s: string) => s.trim().length > 0)
    
    let filteredHtml = ''
    sections.forEach((section: string) => {
      const titleMatch = section.match(/<h2[^>]*>([^<]+)<\/h2>/i)
      if (!titleMatch) return
      
      const title = titleMatch[1]
      const chapterMatch = title.match(/제\s*(\d+)\s*장/)
      
      if (chapterMatch) {
        const chapterId = 'ch' + chapterMatch[1]
        if (selectedChapters.includes(chapterId)) {
          filteredHtml += section
        }
      }
    })

    // 한자 유실 자동 복원 안전장치
    filteredHtml = filteredHtml
      .replace(/목\s*\(\s*\)/g, '목(木)')
      .replace(/화\s*\(\s*\)/g, '화(火)')
      .replace(/토\s*\(\s*\)/g, '토(土)')
      .replace(/금\s*\(\s*\)/g, '금(金)')
      .replace(/수\s*\(\s*\)/g, '수(水)')

    let followupsHtml = ''
    if (includeFollowups && followups.length > 0) {
      followupsHtml += `<h2 style="color:${BRAND.colors.primaryNavy};border-bottom:2px solid ${BRAND.colors.warmGold};padding-bottom:10px;margin-top:36px;font-size:20px">💬 1:1 추가 질의응답 요약</h2>`
      followups.forEach(fup => {
        followupsHtml += `
          <div style="background:#FAF8F3;border-left:4px solid ${BRAND.colors.warmGold};padding:12px;border-radius:6px;margin:12px 0;font-weight:bold;color:${BRAND.colors.primaryNavy}">
            질문: ${fup.question}
          </div>
          <div style="line-height:1.8;font-size:13px">${fup.answer_html}</div>
        `
      })
    }

    const today = new Date().toLocaleDateString('ko-KR')
    const printWindow = window.open('', '_blank', 'width=900,height=800')
    if (!printWindow) {
      alert('팝업이 차단되었습니다. 브라우저 팝업 차단을 해제해주세요.')
      return
    }

    const sajuChartHtml = (includeSajuChart && sajuData) 
      ? generateSajuChartHtml(sajuData, customer?.name || '내담자')
      : ''

    const printHtml = `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>${BRAND.name}_${customer?.name || '고객'}_전략리포트_${today}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@500;700&display=swap');

    @page {
      size: A4;
      margin: 14mm 16mm;
    }
    
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    
    body {
      font-family: 'Noto Sans KR', 'Malgun Gothic', sans-serif;
      line-height: 1.8;
      color: #2D2D2D;
      margin: 0;
      padding: 0;
      background: white;
    }
    
    .hanja, span[lang="zh"] {
      font-family: 'Noto Serif KR', serif !important;
    }

    .print-header {
      text-align: center;
      padding: 20px 0 16px;
      border-bottom: 2px solid ${BRAND.colors.warmGold};
      margin-bottom: 16px;
    }
    
    .print-header .brand-tag {
      font-size: 13px;
      letter-spacing: 2px;
      color: ${BRAND.colors.warmGold};
      font-weight: bold;
      margin-bottom: 4px;
    }
    
    .print-header h1 {
      color: ${BRAND.colors.primaryNavy};
      font-size: 24px;
      margin: 4px 0 6px;
      font-weight: bold;
      letter-spacing: -0.5px;
    }

    .print-header .master-subtitle {
      font-size: 13px;
      color: #555;
      margin-bottom: 12px;
    }
    
    .print-info {
      padding: 10px 14px;
      background: ${BRAND.colors.cardBg};
      border-radius: 8px;
      text-align: left;
      font-size: 12px;
      color: #444;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 16px;
    }
    
    h2 {
      color: ${BRAND.colors.primaryNavy};
      border-bottom: 2px solid ${BRAND.colors.warmGold};
      padding-bottom: 8px;
      margin-top: 28px;
      font-size: 18px;
      page-break-after: avoid;
    }
    
    h3 {
      color: ${BRAND.colors.primaryNavy};
      border-left: 3px solid ${BRAND.colors.warmGold};
      padding-left: 10px;
      margin-top: 18px;
      font-size: 15px;
      page-break-after: avoid;
    }
    
    p {
      line-height: 1.85;
      margin-bottom: 12px;
      font-size: 13px;
      color: #2D2D2D;
    }
    
    strong {
      color: #8B6914;
      font-weight: bold;
    }
    
    .print-footer {
      margin-top: 40px;
      padding-top: 14px;
      border-top: 1px solid #ddd;
      text-align: center;
      color: #777;
      font-size: 11px;
      line-height: 1.6;
    }
    
    .print-controls {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      background: ${BRAND.colors.primaryNavy};
      color: white;
      padding: 12px;
      text-align: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      z-index: 1000;
    }
    
    .print-controls button {
      background: ${BRAND.colors.warmGold};
      color: white;
      border: none;
      padding: 8px 18px;
      border-radius: 6px;
      font-weight: bold;
      cursor: pointer;
      font-size: 13px;
      margin: 0 6px;
    }
    
    .content {
      padding-top: 60px;
    }
    
    @media print {
      .print-controls { display: none !important; }
      .content { padding-top: 0; }
    }
  </style>
</head>
<body>
  <div class="print-controls">
    <button onclick="window.print()">📄 PDF로 저장 / 인쇄</button>
    <button onclick="window.close()" style="background:#718096">❌ 닫기</button>
  </div>
  
  <div class="content">
    <div class="print-header">
      <div class="brand-tag">${BRAND.name} (${BRAND.brandNameHanja})</div>
      <h1>${customer?.name || '고객'}님 사주 운명 전략 보고서</h1>
      <div class="master-subtitle">${BRAND.masterTitle} ${BRAND.masterName} 감수</div>
      
      <div class="print-info">
        <div><strong>👤 내담자:</strong> ${customer?.name || '-'} (${customer?.gender === 'male' ? '남성' : '여성'})</div>
        <div><strong>📅 생년월일:</strong> ${customer?.birth_date || '-'} ${customer?.birth_time || ''}</div>
        <div><strong>📍 출생지:</strong> ${customer?.birth_city || '-'}</div>
        <div><strong>🗓️ 분석일자:</strong> ${today}</div>
      </div>
    </div>
    
    ${sajuChartHtml}
    ${filteredHtml}
    ${followupsHtml}
    
    <div class="print-footer">
      <strong>${BRAND.name} | ${BRAND.masterTitle} ${BRAND.masterName}</strong><br/>
      ${BRAND.disclaimer}
    </div>
  </div>
</body>
</html>
    `

    printWindow.document.write(printHtml)
    printWindow.document.close()
    setShow(false)
  }

  // 챕터 목록을 부(Part)별로 묶어 표시
  const groupedChapters = REPORT_CHAPTERS_15.reduce((acc, ch) => {
    if (!acc[ch.part]) acc[ch.part] = []
    acc[ch.part].push(ch)
    return acc
  }, {} as Record<string, ChapterDefinition[]>)

  return (
    <>
      <button onClick={() => setShow(true)} style={{
        background: BRAND.colors.primaryNavy, color: 'white',
        padding: '10px 20px', borderRadius: '8px',
        border: '1px solid ' + BRAND.colors.warmGold, fontWeight: 'bold', fontSize: '14px', cursor: 'pointer',
      }}>
        📄 15장 전략 보고서 PDF 출력
      </button>

      {show && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '20px',
        }}>
          <div style={{
            background: 'white', borderRadius: '16px',
            padding: '24px', maxWidth: '650px', width: '100%',
            maxHeight: '88vh', overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ margin: 0, color: BRAND.colors.primaryNavy, fontSize: '20px' }}>
                📄 {BRAND.name} 15장 리포트 챕터 선택
              </h2>
              <button onClick={() => setShow(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            </div>

            <p style={{ fontSize: '12px', color: '#666', margin: '0 0 14px' }}>
              원하시는 챕터를 선택하여 나만의 전략 보고서 PDF로 인쇄/저장하실 수 있습니다.
            </p>

            {isAdmin && (
              <div style={{
                background: '#eff6ff', borderLeft: '4px solid #3b82f6',
                padding: '8px 12px', borderRadius: '6px', marginBottom: '14px',
                fontSize: '12px', color: '#1e40af',
              }}>
                👑 관리자 모드: 전체 15개 챕터 자유 선택 가능
              </div>
            )}

            {sajuData && (
              <label style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 14px', background: BRAND.colors.cardBg,
                border: '1px solid ' + BRAND.colors.warmGold,
                borderRadius: '8px', cursor: 'pointer', marginBottom: '14px',
              }}>
                <input type="checkbox" checked={includeSajuChart}
                  onChange={e => setIncludeSajuChart(e.target.checked)}
                  style={{ width: '18px', height: '18px' }} />
                <div>
                  <div style={{ fontSize: '13px', color: BRAND.colors.primaryNavy, fontWeight: 'bold' }}>
                    📊 사주 원국표 및 오행 분포 시각화 포함
                  </div>
                </div>
              </label>
            )}

            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <button onClick={selectAll} style={{
                padding: '6px 12px', background: BRAND.colors.primaryNavy, color: 'white',
                border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px',
              }}>전체 선택</button>
              <button onClick={deselectAll} style={{
                padding: '6px 12px', background: '#94a3b8', color: 'white',
                border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px',
              }}>전체 해제</button>
            </div>

            <div style={{ display: 'grid', gap: '14px', marginBottom: '20px' }}>
              {Object.entries(groupedChapters).map(([partName, chapters]) => (
                <div key={partName} style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 'bold', color: BRAND.colors.warmGold, marginBottom: '6px' }}>
                    {partName}
                  </div>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    {chapters.map(ch => {
                      const isLocked = !ch.isFreePreview && !canSelectAll
                      const isChecked = selected.has(ch.id)
                      return (
                        <div key={ch.id} onClick={() => toggle(ch.id)} style={{
                          padding: '8px 10px', border: '1px solid',
                          borderColor: isChecked ? BRAND.colors.primaryNavy : '#e2e8f0',
                          background: isLocked ? '#f1f5f9' : isChecked ? '#FAF8F3' : 'white',
                          borderRadius: '6px', cursor: isLocked ? 'not-allowed' : 'pointer',
                          opacity: isLocked ? 0.6 : 1,
                          display: 'flex', alignItems: 'center', gap: '10px',
                        }}>
                          <input type="checkbox" checked={isChecked} readOnly
                            style={{ width: '16px', height: '16px', flexShrink: 0 }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 'bold', fontSize: '13px', color: BRAND.colors.primaryNavy }}>
                              {ch.title}
                              {ch.isFreePreview ? (
                                <span style={{ marginLeft: '6px', padding: '1px 5px', background: '#22c55e', color: 'white', borderRadius: '4px', fontSize: '10px' }}>무료</span>
                              ) : (
                                <span style={{ marginLeft: '6px', padding: '1px 5px', background: isLocked ? '#94a3b8' : BRAND.colors.warmGold, color: 'white', borderRadius: '4px', fontSize: '10px' }}>
                                  {isLocked ? '🔒 프리미엄' : '💎 프리미엄'}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>
                              {ch.description}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setShow(false)} style={{
                flex: 1, padding: '10px', background: '#f1f5f9',
                border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer',
              }}>취소</button>
              <button onClick={handleDownload} style={{
                flex: 2, padding: '10px', background: BRAND.colors.primaryNavy,
                color: 'white', border: '1px solid ' + BRAND.colors.warmGold,
                borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer',
              }}>
                📄 PDF 리포트 생성 ({selected.size}개 장)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}