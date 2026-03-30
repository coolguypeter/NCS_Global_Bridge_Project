# NCS_Global_Bridge_Project

한신대학교 내국인·외국인 학생 간 교류를 돕기 위한 글로벌 교류 플랫폼입니다.  
학생들이 서로의 프로필, 언어, 관심사를 바탕으로 친구를 찾고, 채팅하고, 소모임·동아리·번개 모임 등의 활동으로 자연스럽게 연결될 수 있도록 만드는 것을 목표로 합니다.

---

## 1. 프로젝트 소개

기존 교내 커뮤니티는 공지나 정보 전달 중심인 경우가 많아, 실제로 내국인 학생과 외국인 학생이 편하게 소통하고 관계를 이어가기에는 한계가 있습니다.  
이 프로젝트는 단순한 게시판이 아니라, **프로필 기반 매칭 + 친구 추가 + 실시간 채팅 + 모임 기능**을 중심으로 학생 간 교류를 활성화하는 데 초점을 맞추었습니다.

특히 사용자의 언어, 관심사, 자기소개, 국적 등의 정보를 기반으로 비슷한 성향의 친구를 찾고, 이후 채팅이나 모임 참여로 연결될 수 있도록 구성했습니다.

---

## 2. 주요 기능

### 2-1. 회원가입 / 로그인
- 이메일 기반 회원가입 및 로그인
- 인증 상태에 따른 접근 제어
- 보호된 페이지 접근 제한

### 2-2. 프로필 관리
- 이름, 학번, 학과, 국적 등 기본 정보 관리
- 사용 가능한 언어 등록
- 관심사 / 취미 등록
- 자기소개 작성
- 프로필 이미지 등록 및 변경

### 2-3. 친구 찾기
- 다른 사용자의 프로필 카드 조회
- 언어, 관심사, 자기소개 기반 탐색
- 친구 요청 전송 / 수락 / 거절 / 취소
- 친구 관계 관리

### 2-4. 1:1 채팅
- 친구와의 1:1 채팅
- 실시간 메시지 반영
- 읽음 / 안읽음 처리
- unread 알림 배지 표시

### 2-5. 동아리 / 소모임 / 번개 모임
- 동아리 목록 조회
- 동아리 상세 정보 확인
- 번개 모임 생성 및 참여
- 학생 간 오프라인/온라인 활동 연결

### 2-6. 즐겨찾기 / 차단 / 알림
- 관심 있는 사용자 또는 기능 즐겨찾기
- 차단 목록 관리
- 알림 기능 제공

### 2-7. 다국어 지원 기반
- 한국어, 영어, 우즈베크어, 베트남어 리소스 구성
- 향후 다국어 UI 확장을 고려한 구조 반영

---

## 3. 기술 스택

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- PostCSS
- Lucide React

### Backend / BaaS
- Supabase
  - Authentication
  - Database
  - Realtime
  - Storage
  - SQL Migration 기반 스키마 관리

### Version Control
- Git
- GitHub

---

## 4. 프로젝트 구조

```bash
NCS_Global_Bridge_Project
├─ backend
│  ├─ backend
│  │  └─ db_schema.md
│  ├─ plan.md
│  ├─ requirements.md
│  └─ supabase
│     └─ migrations
│        ├─ 20260320_initial_schema.sql
│        ├─ 20260320_rls_policies.sql
│        ├─ 20260320_chat_features.sql
│        ├─ 20260320_chat_read_status.sql
│        ├─ 20260320_social_features_v2.sql
│        ├─ 20260320_social_refinement.sql
│        ├─ 20260320_accept_friend_request_rpc.sql
│        ├─ 20260320_remove_friend_rpc.sql
│        └─ 20260325_meetup_chat_integration.sql
│
├─ frontend
│  ├─ public
│  │  ├─ flags
│  │  ├─ favicon.svg
│  │  └─ icons.svg
│  ├─ src
│  │  ├─ components
│  │  │  ├─ auth
│  │  │  ├─ chat
│  │  │  ├─ clubs
│  │  │  ├─ common
│  │  │  ├─ favorites
│  │  │  ├─ friends
│  │  │  ├─ home
│  │  │  ├─ layout
│  │  │  ├─ meetups
│  │  │  └─ places
│  │  ├─ contexts
│  │  ├─ hooks
│  │  ├─ layouts
│  │  ├─ lib
│  │  ├─ locales
│  │  ├─ pages
│  │  ├─ services
│  │  ├─ types
│  │  └─ utils
│  ├─ package.json
│  ├─ vite.config.ts
│  ├─ tailwind.config.js
│  └─ postcss.config.js
│
└─ .gitignore

5. 주요 페이지 구성
HomePage.tsx : 메인 홈 화면
LoginPage.tsx : 로그인 페이지
SignupPage.tsx : 회원가입 페이지
ProfilePage.tsx : 내 프로필 조회 및 수정
FindFriendsPage.tsx : 새로운 친구 찾기
FriendsPage.tsx : 친구 목록 관리
ChatPage.tsx : 채팅 페이지
ClubsPage.tsx : 동아리 페이지
ClubDetailPage.tsx : 동아리 상세 페이지
MeetupsPage.tsx : 번개 모임 페이지
FavoritesPage.tsx : 즐겨찾기 페이지
PlacesPage.tsx : 장소 관련 페이지
BlockListPage.tsx : 차단 목록 페이지
AuthCallback.tsx : 인증 콜백 처리
6. 주요 서비스 구성
chatService.ts : 채팅 관련 로직
friendService.ts : 친구 요청 / 친구 목록 / 관계 관리
profileService.ts : 프로필 조회 / 수정
clubService.ts : 동아리 관련 기능
meetupService.ts : 번개 모임 관련 기능
notificationService.ts : 알림 기능 처리
7. 실행 방법
7-1. 저장소 클론
git clone https://github.com/coolguypeter/NCS_Global_Bridge_Project.git
cd NCS_Global_Bridge_Project
7-2. 프론트엔드 의존성 설치
cd frontend
npm install
7-3. 환경 변수 설정

frontend 폴더 안에 .env 파일을 생성하고 Supabase 프로젝트 정보를 입력합니다.

예시:

VITE_SUPABASE_URL=YOUR_SUPABASE_URL
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY

실제 변수명은 frontend/src/lib/supabase.ts 설정과 동일하게 맞춰야 합니다.

7-4. 개발 서버 실행
npm run dev

브라우저에서 기본적으로 다음 주소로 접속합니다.

http://localhost:5173
8. 데이터베이스 설정

이 프로젝트는 Supabase를 사용하며, 백엔드 관련 SQL은 아래 경로에서 관리합니다.

backend/supabase/migrations

초기 세팅 시에는 migration 파일들을 순서대로 확인하고, 필요한 SQL을 Supabase SQL Editor에 반영해야 합니다.

예시 기능:

초기 스키마 생성
RLS 정책 설정
친구 요청 수락 / 삭제 RPC
채팅 기능 및 읽음 상태 처리
소셜 기능 보강
모임 / 채팅 통합 기능
9. 협업 방법
작업 시작 전

항상 최신 코드를 먼저 가져옵니다.

git pull
작업 후
git add .
git commit -m "작업 내용"
git push
예시
git add .
git commit -m "Fix friend profile fields on friends page"
git push
10. GitHub Repository
Repository: NCS_Global_Bridge_Project
Branch: main

팀원은 저장소 초대를 수락한 뒤 아래 명령어로 프로젝트를 받을 수 있습니다.

git clone https://github.com/coolguypeter/NCS_Global_Bridge_Project.git

이미 클론한 팀원은 아래 명령어로 최신 코드를 받을 수 있습니다.

git pull
11. 프로젝트 목표

이 프로젝트의 최종 목표는 다음과 같습니다.

내국인 학생과 외국인 학생이 부담 없이 연결될 수 있는 교류 플랫폼 구현
프로필 기반 탐색을 통해 자연스러운 관계 형성 지원
실시간 채팅을 통한 지속적인 소통 환경 제공
동아리, 번개 모임, 즐겨찾기 등의 기능을 통해 교류를 실제 활동으로 확장
다국어 기반 캠퍼스 소통 플랫폼으로 발전
12. 향후 개선 방향
추천 알고리즘 고도화
다국어 UI 적용 범위 확대
채팅 번역 기능 연동
알림 기능 세분화
관리자 페이지 및 신고 처리 고도화
모바일 환경 UX 개선
