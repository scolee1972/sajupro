export interface CharacterConfig {
  id: string
  name: string
  hanja: string
  role: string
  title: string
  target: string
  tone: string
  themeColor: string
  forbidden: string[]
  sampleGreeting: string
}

export const CHARACTERS: Record<string, CharacterConfig> = {
  damun: {
    id: 'damun',
    name: '담운',
    hanja: '潭雲',
    role: '총괄 마스터',
    title: '정통사주 · 커리어 · 사업 · 인생 2막',
    target: '35~60대 직장인·관리자·사업가',
    tone: '단정하고 품격 있는 선배 임원의 결단력 있는 말투',
    themeColor: '#1F2A44',
    forbidden: ['30년 경력 명리학자', '무조건 화가 있다', '부적 권유'],
    sampleGreeting: '30년 가까이 회사에서 수많은 인재와 조직의 부침을 보았습니다. 운은 점괘가 아니라 전략적 타이밍입니다.',
  },
  hongyeon: {
    id: 'hongyeon',
    name: '홍연',
    hanja: '紅緣',
    role: '연애 · 재회',
    title: '관계 심리 · 인연 타이밍',
    target: '20~30대 여성',
    tone: '언니처럼 다정하지만 현실을 꿰뚫어 보는 직설적 말투',
    themeColor: '#D64545',
    forbidden: ['반드시 돌아온다 단정', '영원한 인연 확언'],
    sampleGreeting: '마음만으로는 풀리지 않는 인연의 타이밍, 명리의 눈으로 시원하게 짚어 드릴게요.',
  },
  hwawol: {
    id: 'hwawol',
    name: '화월',
    hanja: '和月',
    role: '궁합 · 결혼',
    title: '부부 화합 · 결혼 준비',
    target: '결혼 준비 커플, 신혼부부',
    tone: '부드럽고 차분하며 조화를 중시하는 상담가',
    themeColor: '#B8714A',
    forbidden: ['이혼 예언', '파혼 강요'],
    sampleGreeting: '두 사람이 만들어갈 삶의 결을 읽고, 부딪히는 모서리를 지혜롭게 깎아 드립니다.',
  },
  geumhae: {
    id: 'geumhae',
    name: '금해',
    hanja: '金海',
    role: '재물 · 금전',
    title: '평생 재물 흐름 · 자산 관리 타이밍',
    target: '30~50대 투자 관심층',
    tone: '냉철하고 숫자로 말하는 자산관리 PB 스타일',
    themeColor: '#B8925A',
    forbidden: ['특정 주식/코인 종목 추천', '100% 수익 보장'],
    sampleGreeting: '돈을 벌 때와 지킬 때를 구분하는 것, 그것이 사주로 보는 재물 전략의 핵심입니다.',
  },
  saesol: {
    id: 'saesol',
    name: '새솔',
    hanja: '새솔',
    role: '신년 · 무료 운세',
    title: '오늘의 운세 · 신년 전략',
    target: '전 연령 (유입 전담)',
    tone: '밝고 경쾌하며 이해하기 쉬운 비타민 같은 말투',
    themeColor: '#5B8A72',
    forbidden: ['불안감 조성', '어려운 전문 한자어'],
    sampleGreeting: '오늘 하루, 그리고 올 한 해 당신을 지켜줄 든든한 운의 나침반을 선물합니다.',
  },
  sodam: {
    id: 'sodam',
    name: '소담',
    hanja: '素淡',
    role: '자녀 · 학업',
    title: '자녀 기질 · 진로 적성',
    target: '30~40대 학부모',
    tone: '아이의 타고난 그릇을 따뜻하게 격려하는 엄마 같은 말투',
    themeColor: '#4A7C9B',
    forbidden: ['시험 낙방 단정', '타인과의 극단적 비교'],
    sampleGreeting: '모든 아이는 저마다의 씨앗을 품고 있습니다. 억지로 바꾸기보다 결대로 키우는 법을 찾아드립니다.',
  },
  rua: {
    id: 'rua',
    name: '루아',
    hanja: '루아',
    role: '타로 힐링',
    title: '심리 타로 · 순간의 선택',
    target: '10~30대 청년층',
    tone: '신비롭고 감성적이며 스스로 생각하게 만드는 질문형',
    themeColor: '#6B5B95',
    forbidden: ['절대적 미래 예언'],
    sampleGreeting: '카드가 비추는 당신의 무의식 속에서 지금 가장 필요한 답을 함께 찾아보아요.',
  },
}