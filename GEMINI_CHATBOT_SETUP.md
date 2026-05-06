# Gemini API Setup Notes

다음 작업에서 Gemini API를 다시 사용할 수 있도록 필요한 설정 정보만 남긴 문서입니다.

## 1. API 키 발급

Google AI Studio에서 Gemini API 키를 발급합니다.

- https://aistudio.google.com/

## 2. 로컬 환경 파일

로컬 Supabase Edge Function 실행과 secret 업로드에 사용할 파일입니다.

```text
backend/supabase/functions/.env
```

예시:

```env
GEMINI_API_KEY=발급받은_API_KEY
GEMINI_MODEL=gemini-2.5-flash
```

이 파일은 Git에 올리지 않습니다.

## 3. Supabase Secret 등록

```bash
cd backend
npx --yes supabase login
npx --yes supabase secrets set --env-file supabase/functions/.env --project-ref nsvvvbmcfhukawvttjot
```

## 4. 다음 개발 시 참고

- Gemini API 키는 React 프론트엔드에 직접 넣지 않습니다.
- Gemini 호출은 Supabase Edge Function 같은 서버 측 코드에서 처리합니다.
- 채팅 메시지 내용을 Gemini로 전송할 경우 개인정보나 민감정보가 포함될 수 있으므로 범위를 최소화해야 합니다.
