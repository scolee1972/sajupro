export interface ChapterDefinition {
  id: string
  num: number
  part: string
  title: string
  description: string
  isFreePreview: boolean
}

// 15장 임원 보고서형 표준 목차
export const REPORT_CHAPTERS_15: ChapterDefinition[] = [
  // 1부. 결론부터 — 보고서 요약
  { id: 'ch1', num: 1, part: '1부. 결론부터', title: '제1장: 한 장 요약 (Executive Summary)', description: '올해의 핵심 결론, 중요한 시기, 실행 강령 3가지 & 주의점 3가지', isFreePreview: true },
  { id: 'ch2', num: 2, part: '1부. 결론부터', title: '제2장: 사주 원국 한눈에 보기 & 과거 검증', description: '사주 8글자 오행 분포 시각화 및 주요 과거 시기 대운 검증', isFreePreview: true },

  // 2부. 나를 아는 장
  { id: 'ch3', num: 3, part: '2부. 나를 아는 장', title: '제3장: 타고난 기질과 일하는 스타일', description: '리더형 vs 참모형 기질, 조직 내 의사결정 및 업무 성향 심층 분석', isFreePreview: false },
  { id: 'ch4', num: 4, part: '2부. 나를 아는 장', title: '제4장: 오행 균형과 보완 전략', description: '오행의 과다/부족 진단 및 일상과 업무에서 기운을 채우는 실전 습관', isFreePreview: false },
  { id: 'ch5', num: 5, part: '2부. 나를 아는 장', title: '제5장: 타고난 강점과 경계할 습관', description: '조직에서 인정받는 핵심 역량 TOP 5와 발목을 잡는 습관 3가지', isFreePreview: false },

  // 3부. 영역별 분석
  { id: 'ch6', num: 6, part: '3부. 영역별 분석', title: '제6장: 직업 적성과 커리어 타이밍', description: '최적의 직무·조직 유형, 승진·이직·독립의 최적 타이밍', isFreePreview: true },
  { id: 'ch7', num: 7, part: '3부. 영역별 분석', title: '제7장: 재물 흐름과 돈 버는 방식', description: '월급형 vs 사업형 vs 투자형 분석, 평생 재물운 및 자산 관리 전략', isFreePreview: false },
  { id: 'ch8', num: 8, part: '3부. 영역별 분석', title: '제8장: 대인 관계와 귀인(貴人)', description: '상사·동료·파트너 관계 역학 및 나를 돕는 귀인의 사주 유형', isFreePreview: false },
  { id: 'ch9', num: 9, part: '3부. 영역별 분석', title: '제9장: 연애·결혼과 배우자운', description: '애정 관계 스타일, 배우자 자리의 특징과 상호 보완 가이드', isFreePreview: false },
  { id: 'ch10', num: 10, part: '3부. 영역별 분석', title: '제10장: 생활 리듬과 컨디션 관리', description: '계절별 에너지 흐름, 스트레스 관리 및 체질별 추천 식단·운동', isFreePreview: false },

  // 4부. 시기와 실행 전략
  { id: 'ch11', num: 11, part: '4부. 시기와 실행 전략', title: '제11장: 10년 단위 대운 로드맵', description: '인생의 중대한 전환점과 10년 주기 대운별 핵심 전략', isFreePreview: false },
  { id: 'ch12', num: 12, part: '4부. 시기와 실행 전략', title: '제12장: 올해의 연간 운세', description: '올 한 해의 총체적 기운 흐름, 기회의 창과 위기 관리법', isFreePreview: true },
  { id: 'ch13', num: 13, part: '4부. 시기와 실행 전략', title: '제13장: 월별 상세 운세 (12개월)', description: '월별 운의 고저와 매달 즉시 실행 가능한 한 줄 액션 플랜', isFreePreview: false },
  { id: 'ch14', num: 14, part: '4부. 시기와 실행 전략', title: '제14장: 비즈니스 행운 요소 (색·방위·숫자)', description: '미팅, 계약, 이사, 중요한 날짜 결정에 활용하는 오행 에너지', isFreePreview: true },
  { id: 'ch15', num: 15, part: '4부. 시기와 실행 전략', title: '제15장: 담운의 편지 (Executive Letter)', description: '선배 임원이 후배에게 건네는 따뜻한 격려와 실전 인생 조언', isFreePreview: true },
]

export interface ProductDefinition {
  id: string
  name: string
  target: string
  price: number
  originalPrice: number
  description: string
  activeChapters: string[] // 포함될 챕터 ID 목록
  isMultiPerson?: boolean
}

// 5단계 상품 라인업
export const PRODUCTS: Record<string, ProductDefinition> = {
  newyear_2027: {
    id: 'newyear_2027',
    name: '2027 정미년 운세 전략 리포트',
    target: '전 연령 (신년 유입용 입문 상품)',
    price: 19900,
    originalPrice: 39000,
    description: '한 장 요약 + 원국표 + 연간 흐름 + 월별 운세 + 행운요소 + 담운의 편지 (PDF 10쪽 내외)',
    activeChapters: ['ch1', 'ch2', 'ch12', 'ch13', 'ch14', 'ch15'],
  },
  career_timing: {
    id: 'career_timing',
    name: '커리어 타이밍 사주 리포트',
    target: '30~50대 직장인·관리자',
    price: 49000,
    originalPrice: 89000,
    description: '승진·이직·퇴사 적기 및 조직 내 처세 전략을 담은 15장 풀버전 임원 보고서',
    activeChapters: REPORT_CHAPTERS_15.map(c => c.id),
  },
  business_partner: {
    id: 'business_partner',
    name: '사업가 사주 + 동업 궁합',
    target: '창업자·자영업자·CEO',
    price: 89000,
    originalPrice: 150000,
    description: '사업 확장/수비 적기 + 업종 오행 적합도 + 파트너/동업자 2인 궁합 정밀 분석',
    activeChapters: REPORT_CHAPTERS_15.map(c => c.id),
    isMultiPerson: true,
  },
  second_life: {
    id: 'second_life',
    name: '인생 2막 설계 사주 리포트',
    target: '50~60대 퇴직(예정)자',
    price: 99000,
    originalPrice: 180000,
    description: '향후 10년 대운 로드맵 + 재취업·창업·귀촌 방향 + 자산/건강 관리 맞춤 가이드',
    activeChapters: REPORT_CHAPTERS_15.map(c => c.id),
  },
  damun_premium: {
    id: 'damun_premium',
    name: '담운 프리미엄 1:1 컨설팅',
    target: '중대한 결정을 앞둔 VIP 고객',
    price: 199000,
    originalPrice: 350000,
    description: '15장 리포트 1종 + 60분 1:1 화상/전화 상담 + 3개월 내 후속 질의 2회',
    activeChapters: REPORT_CHAPTERS_15.map(c => c.id),
  },
}