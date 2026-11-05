# Romaji Master Backend

일본어 타자 연습 콘텐츠 자동 생성 API

## 설치

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

## 환경변수 설정

`.env` 파일이 이미 생성되어 있습니다. OpenAI API 키가 포함되어 있습니다.

## 서버 실행

```bash
cd backend
source venv/bin/activate
python main.py
```

또는

```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

서버가 실행되면:
- API: http://localhost:8000
- 문서: http://localhost:8000/docs
- 헬스체크: http://localhost:8000/health

## API 엔드포인트

### POST /api/analyze-japanese

일본어 문장들을 분석하여 로마자 표기, 한국어 번역, 후리가나 정보 반환

**요청:**
```json
{
  "lines": [
    "沈むように溶けてゆくように",
    "二人だけの空が広がる夜に"
  ]
}
```

**응답:**
```json
{
  "items": [
    {
      "ja": "沈むように溶けてゆくように",
      "roma": "shizumu youni tokete yuku youni",
      "ko": "가라앉듯이 녹아가듯이",
      "ruby": "沈:しず|むように|溶:と|けてゆくように"
    },
    {
      "ja": "二人だけの空が広がる夜に",
      "roma": "futari dake no sora ga hirogaru yoru ni",
      "ko": "둘만의 하늘이 펼쳐지는 밤에",
      "ruby": "二人:ふたり|だけの|空:そら|が|広:ひろ|がる|夜:よる|に"
    }
  ]
}
```

## 사용된 기술

- **FastAPI**: 고성능 웹 프레임워크
- **OpenAI GPT-4o-mini**: 언어 모델 (CrewAI 대신 직접 사용)
- **Pydantic**: 데이터 검증

## 프론트엔드 연동

프론트엔드 (`js/custom-practice.js`)는 자동으로 백엔드 API를 호출합니다.
백엔드가 실행되지 않으면 자동으로 Mock 데이터로 폴백됩니다.

## 테스트

서버가 실행되면 브라우저에서 http://localhost:8000/docs 로 접속하여 API 문서를 확인하고 테스트할 수 있습니다.

또는 curl로 테스트:

```bash
curl -X POST http://localhost:8000/api/analyze-japanese \
  -H "Content-Type: application/json" \
  -d '{"lines": ["こんにちは", "ありがとう"]}'
```

