import os
import traceback
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from schemas import AnalyzeRequest, AnalyzeResponse
from flow import analyze_japanese_lines

# 환경변수 로드
load_dotenv()

# FastAPI 앱
app = FastAPI(
    title="Romaji Master AI Backend",
    description="일본어 문장 분석 및 로마자/번역 자동 생성 API",
    version="1.0.0"
)

# CORS 설정 (개발 환경)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 프로덕션에서는 특정 도메인으로 제한
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """루트 엔드포인트"""
    return {
        "message": "Romaji Master AI Backend",
        "docs": "/docs",
        "health": "/health"
    }


@app.get("/health")
async def health_check():
    """헬스 체크"""
    return {
        "status": "healthy",
        "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    }


@app.post("/api/analyze-japanese", response_model=AnalyzeResponse)
async def analyze_japanese(request: AnalyzeRequest):
    """
    일본어 문장들을 분석하여 로마자 표기, 한국어 번역, 후리가나 정보 반환
    
    - **lines**: 분석할 일본어 문장 리스트
    
    반환값:
    - **items**: 각 문장의 ja, roma, ko, ruby 정보
    """
    try:
        # 입력 검증
        if not request.lines:
            raise HTTPException(status_code=400, detail="최소 1개 이상의 문장이 필요합니다.")
        
        if len(request.lines) > 50:
            raise HTTPException(status_code=400, detail="한 번에 최대 50개 문장까지 처리 가능합니다.")
        
        # AI 분석 실행
        items = await analyze_japanese_lines(request.lines)
        
        return AnalyzeResponse(items=items)
        
    except HTTPException:
        raise
    except Exception as e:
        print("\n" + "=" * 50)
        print("🔥 [백엔드 에러 발생] 상세 내용:")
        traceback.print_exc()
        print("=" * 50 + "\n")
        raise HTTPException(status_code=500, detail=f"AI 분석 실패: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    print(f"\n🚀 서버 시작: http://localhost:{port}")
    print(f"📚 API 문서: http://localhost:{port}/docs\n")
    uvicorn.run(app, host="0.0.0.0", port=port)
