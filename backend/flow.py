import os
from openai import OpenAI
from schemas import ItemResponse
from typing import List
import json
from dotenv import load_dotenv

# 환경변수 로드
load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# 프롬프트 템플릿
ANALYSIS_SYSTEM_PROMPT = """
당신은 일본어 타자 연습 콘텐츠 생성 전문가입니다.

각 문장에 대해 다음을 생성해주세요:

1. **roma (로마자 표기)**:
   - 헵번식 로마자 표기를 사용하세요
   - 장음은 하이픈(-) 사용 (예: とうきょう → toukyou-)
   - 촉음(っ)은 다음 자음을 두 번 (예: がっこう → gakkou)
   - ん은 nn으로 표기 (단어 끝에서)
   - し는 si, ち는 chi, つ는 tsu, ふ는 hu

2. **ko (한국어 번역)**:
   - 자연스럽고 정확한 한국어 번역
   - 존댓말/반말은 원문의 뉘앙스에 맞게
   - 문맥을 고려한 의역

3. **ruby (후리가나 정보, 옵션)**:
   - 한자가 포함된 경우에만 제공
   - 형식: "漢字:かんじ|普通:ふつう|の文字"
   - **중요**: 한자 부분만 "한자:よみ" 형식으로, 히라가나/가타카나는 독립된 조각으로
   - 예: "君の街に白い雪" → "君:きみ|の|街:まち|に|白:しろ|い|雪:ゆき"
   - 히라가나를 한자와 붙이지 말 것 (❌ "い雪:ゆき", ✅ "白:しろ|い|雪:ゆき")
   - 한자가 없으면 null

**중요**: 반드시 아래 JSON 배열 형식으로만 반환하세요. 추가 설명 없이 JSON만 출력하세요.

예시:
[
  {
    "ja": "沈むように溶けてゆくように",
    "roma": "shizumu youni tokete yuku youni",
    "ko": "가라앉듯이 녹아가듯이",
    "ruby": "沈:しず|むように|溶:と|けてゆくように"
  },
  {
    "ja": "君の街に白い雪が降った時",
    "roma": "kimi no machi ni shiroi yuki ga futta toki",
    "ko": "너의 마을에 하얀 눈이 내렸을 때",
    "ruby": "君:きみ|の|街:まち|に|白:しろ|い|雪:ゆき|が|降:ふ|った|時:とき"
  },
  {
    "ja": "こんにちは",
    "roma": "konnichiha",
    "ko": "안녕하세요",
    "ruby": null
  }
]
"""


async def analyze_japanese_lines(lines: List[str]) -> List[ItemResponse]:
    """
    일본어 문장들을 분석하여 로마자, 번역, 후리가나 정보 반환
    """
    user_message = "\n".join([f"{i+1}. {line}" for i, line in enumerate(lines)])
    user_message += f"\n\n위 {len(lines)}개의 문장에 대해 JSON 형식으로 반환해주세요."
    
    try:
        response = client.chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": ANALYSIS_SYSTEM_PROMPT},
                {"role": "user", "content": user_message}
            ],
            temperature=0.3,
        )
        
        result_text = response.choices[0].message.content.strip()
        
        # ```json ... ``` 형태 처리
        if "```json" in result_text:
            result_text = result_text.split("```json")[1].split("```")[0]
        elif "```" in result_text:
            result_text = result_text.split("```")[1].split("```")[0]
        
        # JSON 파싱
        result_text = result_text.strip()
        data = json.loads(result_text)
        
        # Pydantic 모델로 변환
        items = [ItemResponse(**item) for item in data]
        
        return items
        
    except json.JSONDecodeError as e:
        print(f"JSON 파싱 실패: {e}")
        print(f"원본 결과: {result_text}")
        # 실패 시 기본값 반환
        return [
            ItemResponse(
                ja=line,
                roma="(로마자 생성 실패)",
                ko="(번역 생성 실패)",
                ruby=None
            )
            for line in lines
        ]
    except Exception as e:
        print(f"결과 파싱 중 에러: {e}")
        return [
            ItemResponse(
                ja=line,
                roma="(처리 실패)",
                ko="(처리 실패)",
                ruby=None
            )
            for line in lines
        ]
