/**
 * Custom Practice Manager
 * 
 * 사용자가 추가한 커스텀 연습 항목을 localStorage에서 관리합니다.
 * 노래 가사나 문단을 제목과 함께 저장하고, 각 문장의 로마자/번역을 관리합니다.
 */

class CustomPracticeManager {
  static STORAGE_KEY = 'myPracticeContents';
  
  /**
   * 모든 커스텀 항목 가져오기
   */
  static getAll() {
    try {
      const json = localStorage.getItem(this.STORAGE_KEY);
      return json ? JSON.parse(json) : [];
    } catch (e) {
      console.error('localStorage 로드 실패:', e);
      return [];
    }
  }
  
  /**
   * ID로 항목 찾기
   */
  static getById(id) {
    return this.getAll().find(c => c.id === id);
  }
  
  /**
   * 전체 목록 저장
   */
  static save(contents) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(contents));
      return true;
    } catch (e) {
      console.error('localStorage 저장 실패:', e);
      return false;
    }
  }
  
  /**
   * 새 항목 추가
   */
  static add(content) {
    const contents = this.getAll();
    content.id = `custom_${Date.now()}`;
    content.createdAt = new Date().toISOString();
    content.updatedAt = content.createdAt;
    contents.push(content);
    this.save(contents);
    return content.id;
  }
  
  /**
   * 항목 수정
   */
  static update(id, updates) {
    const contents = this.getAll();
    const index = contents.findIndex(c => c.id === id);
    if (index === -1) return false;
    
    contents[index] = {
      ...contents[index],
      ...updates,
      id: contents[index].id, // ID는 변경 불가
      createdAt: contents[index].createdAt, // 생성일 유지
      updatedAt: new Date().toISOString()
    };
    
    this.save(contents);
    return true;
  }
  
  /**
   * 항목 삭제
   */
  static delete(id) {
    const contents = this.getAll().filter(c => c.id !== id);
    this.save(contents);
  }
  
  /**
   * 전체 삭제
   */
  static clear() {
    localStorage.removeItem(this.STORAGE_KEY);
  }
}

/**
 * Mock API - 일본어 문장 분석
 * 
 * Phase 1: 간단한 변환만 수행 (사용자가 직접 수정)
 * Phase 2: 실제 Crew AI 백엔드 호출로 교체
 */
async function analyzeJapaneseLines(lines) {
  // Phase 2: 실제 백엔드 API 호출
  const API_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
     ? 'http://localhost:8001/api/analyze-japanese'
     : 'https://romaji-master.onrender.com/api/analyze-japanese';
  
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ lines })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'API 호출 실패');
    }
    
    const data = await response.json();
    return data.items;
    
  } catch (error) {
    console.error('API 호출 에러:', error);
    
    // 백엔드가 실행되지 않은 경우 Mock으로 폴백
    if (error.message.includes('Failed to fetch')) {
      console.warn('백엔드 서버에 연결할 수 없습니다. Mock 데이터를 사용합니다.');
      return mockAnalyzeJapaneseLines(lines);
    }
    
    throw error;
  }
}

/**
 * Mock 분석 함수 (백엔드 연결 실패 시 폴백)
 */
function mockAnalyzeJapaneseLines(lines) {
  return lines.map(ja => ({
    ja: ja.trim(),
    roma: convertToMockRomaji(ja.trim()),
    ko: "(번역을 입력하세요)",
    ruby: null
  }));
}

/**
 * 간단한 히라가나 → 로마자 변환 (Mock용)
 * 실제로는 백엔드 AI가 처리합니다.
 */
function convertToMockRomaji(text) {
  const hiraganaMap = {
    'あ': 'a', 'い': 'i', 'う': 'u', 'え': 'e', 'お': 'o',
    'か': 'ka', 'き': 'ki', 'く': 'ku', 'け': 'ke', 'こ': 'ko',
    'さ': 'sa', 'し': 'si', 'す': 'su', 'せ': 'se', 'そ': 'so',
    'た': 'ta', 'ち': 'chi', 'つ': 'tsu', 'て': 'te', 'と': 'to',
    'な': 'na', 'に': 'ni', 'ぬ': 'nu', 'ね': 'ne', 'の': 'no',
    'は': 'ha', 'ひ': 'hi', 'ふ': 'hu', 'へ': 'he', 'ほ': 'ho',
    'ま': 'ma', 'み': 'mi', 'む': 'mu', 'め': 'me', 'も': 'mo',
    'や': 'ya', 'ゆ': 'yu', 'よ': 'yo',
    'ら': 'ra', 'り': 'ri', 'る': 'ru', 'れ': 're', 'ろ': 'ro',
    'わ': 'wa', 'を': 'wo', 'ん': 'nn',
    'が': 'ga', 'ぎ': 'gi', 'ぐ': 'gu', 'げ': 'ge', 'ご': 'go',
    'ざ': 'za', 'じ': 'zi', 'ず': 'zu', 'ぜ': 'ze', 'ぞ': 'zo',
    'だ': 'da', 'ぢ': 'di', 'づ': 'du', 'で': 'de', 'ど': 'do',
    'ば': 'ba', 'び': 'bi', 'ぶ': 'bu', 'べ': 'be', 'ぼ': 'bo',
    'ぱ': 'pa', 'ぴ': 'pi', 'ぷ': 'pu', 'ぺ': 'pe', 'ぽ': 'po',
    'ゃ': 'ya', 'ゅ': 'yu', 'ょ': 'yo',
    'ー': '-', '、': ',', '。': '.',
  };
  
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (hiraganaMap[char]) {
      result += hiraganaMap[char];
    } else {
      // 히라가나가 아니면 그대로 (한자, 가타카나 등)
      result += char;
    }
  }
  
  return result || "(로마자를 입력하세요)";
}

/**
 * 랜덤 아이콘 선택
 */
function getRandomIcon() {
  const icons = ['🎵', '🎤', '🎧', '🎼', '📝', '✨', '🌸', '🎨', '📖', '💫'];
  return icons[Math.floor(Math.random() * icons.length)];
}
