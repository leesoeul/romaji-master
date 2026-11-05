from pydantic import BaseModel, Field
from typing import List, Optional


class AnalyzeRequest(BaseModel):
    """일본어 문장 분석 요청"""
    lines: List[str] = Field(..., description="분석할 일본어 문장 리스트")


class ItemResponse(BaseModel):
    """분석된 문장 하나"""
    ja: str = Field(..., description="일본어 원문")
    roma: str = Field(..., description="로마자 표기 (헵번식)")
    ko: str = Field(..., description="한국어 번역")
    ruby: Optional[str] = Field(None, description="후리가나 정보 (옵션, '漢字:かんじ|...' 형식)")


class AnalyzeResponse(BaseModel):
    """분석 결과 응답"""
    items: List[ItemResponse]
