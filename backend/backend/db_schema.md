# db_schema.md

상태: final draft
최종 수정일: 2026-03-23

## 1. 개요

본 서비스는 Supabase Auth를 기반으로 회원 인증을 처리한다.

인증용 사용자 정보는 `auth.users`에 저장하고,  
서비스 전용 프로필 정보 및 기능 데이터는 별도의 테이블에서 관리한다.

또한 공개 가능한 프로필 정보와 비공개 정보를 분리하기 위해  
`profiles` 테이블과 `public_profiles` 조회 구조를 구분한다.

1차 MVP에서는 프로필, 공개 사용자 조회, 친구 요청, 친구 관계, 권한 처리를 우선 구현한다.  
채팅, 번개 모임, 소모임, 신고/차단, 알림 등은 2차 이후 확장 범위로 둔다.

---

## 2. 설계 원칙

- 인증 정보는 `auth.users` 에서 관리한다
- 서비스 전용 사용자 정보는 `profiles` 에서 관리한다
- `auth.users` 와 `profiles` 는 1:1 관계를 가진다
- 공개 가능한 정보와 비공개 정보를 분리한다
- 타인 프로필 조회 및 사용자 목록 조회는 `public_profiles` 기준으로 처리한다
- 친구 요청 데이터와 실제 친구 관계 데이터는 분리한다
- 권한은 프론트엔드뿐 아니라 DB / RLS 에서도 강제한다
- 현재 1차 MVP 범위에 집중하되, 추후 기능 확장을 고려한 구조를 유지한다

---

## 3. 1차 MVP 기준 우선 테이블 / 뷰

- profiles
- public_profiles
- friend_requests
- friendships

---

## 4. 2차 이후 예정 테이블

- chat_rooms
- chat_participants
- messages
- meetups
- meetup_members
- favorite_users
- blocked_users
- reports
- notifications
- places

---

## 5. 테이블 / 뷰 상세

### 5-1. profiles

회원의 서비스 전용 내부 프로필 정보를 저장하는 테이블

#### 주요 컬럼

- id (uuid, PK)
  - Supabase Auth의 `auth.users.id` 와 동일
- nickname (text, not null)
- role (text, not null)
  - `korean` / `international`
- student_id (text)
- department (text)
- nationality (text)
- languages_spoken (text[])
- languages_learning (text[])
- interests (text[])
- favorite_activities (text[])
- bio (text)
- profile_image_url (text)
- favorite_places (text[])
- friend_purpose (text[])
- created_at (timestamptz, not null)
- updated_at (timestamptz, not null)

#### 설명

- 회원가입 또는 최초 로그인 이후 서비스 전용 프로필 정보가 저장된다
- `auth.users` 와 1:1 관계를 가진다
- 이메일은 `auth.users` 에서 관리하므로 `profiles` 에 중복 저장하지 않는 것을 기본으로 한다
- 학번 등 비공개 정보가 포함될 수 있다
- 직접 공개 목록 용도로 사용하지 않고, 공개용 조회 구조를 따로 둔다

#### 권장 제약조건

- `id` 는 `auth.users.id` 참조
- `role` 은 허용된 값만 저장되도록 제한
- `nickname` 은 빈 문자열이 허용되지 않도록 제한
- `created_at`, `updated_at` 기본값 설정
- `updated_at` 자동 갱신 처리 권장

#### 권장 체크 예시

- `check (role in ('korean', 'international'))`
- `check (nickname <> '')`

#### 비고

- 배열형 필드는 초기 구현 편의상 `text[]` 로 통일하는 것을 우선 권장한다
- 추후 검색 구조 복잡도가 높아지면 `jsonb` 전환도 검토할 수 있다
- 현재 프론트 프로필 구조와 최대한 어긋나지 않도록 필드를 잡는다

---

### 5-2. public_profiles

공개 가능한 프로필 정보만 조회하기 위한 뷰 또는 공개 조회 구조

#### 권장 노출 컬럼

- id
- nickname
- role
- department
- nationality
- languages_spoken
- languages_learning
- interests
- favorite_activities
- bio
- profile_image_url
- favorite_places
- friend_purpose
- created_at

#### 설명

- 비로그인 사용자와 다른 사용자가 조회하는 프로필 목록 / 상세는 이 구조를 사용한다
- `student_id` 등 민감 정보는 제외한다
- 사용자 목록, 탐색 기능, 공개 프로필 조회에 활용한다

#### 구현 권장 방향

- 우선은 `view` 로 구현하는 것을 권장한다
- 필요 시 추후 `materialized view`, `rpc`, 별도 조회 쿼리로 확장 가능하다

---

### 5-3. friend_requests

친구 요청 정보를 저장하는 테이블

#### 주요 컬럼

- id (uuid, PK)
- sender_id (uuid, FK -> profiles.id)
- receiver_id (uuid, FK -> profiles.id)
- status (text, not null)
  - `pending` / `accepted` / `rejected`
- responded_at (timestamptz)
- created_at (timestamptz, not null)
- updated_at (timestamptz, not null)

#### 설명

- 친구 요청 전송 및 상태 변경에 사용한다
- 요청 이력을 관리할 수 있다
- `accepted` 상태가 되면 실제 친구 관계는 `friendships` 에 반영한다

#### 권장 제약조건

- `sender_id` 와 `receiver_id` 는 같을 수 없다
- `status` 는 허용된 값만 저장되도록 제한한다
- `pending` 상태의 동일 요청 중복 방지가 필요하다
- `sender_id`, `receiver_id`, `status` 기준 인덱스를 권장한다

#### 권장 체크 예시

- `check (sender_id <> receiver_id)`
- `check (status in ('pending', 'accepted', 'rejected'))`

#### 중복 방지 정책

- 동일한 `sender_id`, `receiver_id` 조합에 대해 `pending` 상태 요청은 1개만 허용한다
- 이미 친구 관계가 존재하면 새 친구 요청은 생성되면 안 된다
- 역방향 중복 요청(A→B 요청이 pending 인데 B→A 재요청)은 서비스 로직 또는 RPC 에서 함께 차단하는 것이 안전하다

#### 처리 규칙

- `pending` 상태의 요청만 수락 / 거절 가능하다
- 수락 / 거절 처리 권한은 `receiver` 에게만 있다
- `accepted` 처리 시 `friendships` 데이터가 생성되어야 한다
- `rejected` 처리 시 `friendships` 는 생성되지 않아야 한다

---

### 5-4. friendships

수락된 친구 관계를 저장하는 테이블

#### 주요 컬럼

- id (uuid, PK)
- user_a_id (uuid, FK -> profiles.id)
- user_b_id (uuid, FK -> profiles.id)
- created_at (timestamptz, not null)

#### 설명

- 친구 요청이 `accepted` 되면 생성되는 실제 친구 관계 테이블이다
- 친구 목록 조회는 이 테이블을 기준으로 처리하는 것이 단순하다
- 친구 관계는 방향성이 없는 관계로 간주한다

#### 권장 제약조건

- `user_a_id` 와 `user_b_id` 는 같을 수 없다
- 저장 시 순서를 정규화한다
  - 예: 항상 더 작은 uuid를 `user_a_id`, 더 큰 uuid를 `user_b_id` 에 저장
- `(user_a_id, user_b_id)` unique 제약조건을 둔다

#### 권장 체크 예시

- `check (user_a_id <> user_b_id)`

#### 설명 예시

- A 와 B 가 친구가 되면 항상 정렬된 순서로 1행만 저장한다
- 중복 친구 관계 생성 방지가 가능하다

---

## 6. 2차 이후 확장 테이블 초안

### 6-1. chat_rooms

1:1 채팅방 정보를 저장하는 테이블

- id (uuid, PK)
- created_at (timestamptz)

---

### 6-2. chat_participants

채팅방 참여자 정보를 저장하는 테이블

- id (uuid, PK)
- chat_room_id (uuid, FK -> chat_rooms.id)
- user_id (uuid, FK -> profiles.id)
- created_at (timestamptz)

권장 제약조건:

- 같은 `chat_room_id` 안에 같은 `user_id` 중복 금지

---

### 6-3. messages

채팅 메시지를 저장하는 테이블

- id (uuid, PK)
- chat_room_id (uuid, FK -> chat_rooms.id)
- sender_id (uuid, FK -> profiles.id)
- content (text)
- message_type (text)
  - `text` / `image`
- created_at (timestamptz)

---

### 6-4. meetups

번개 모임 또는 소모임 정보를 저장하는 테이블

- id (uuid, PK)
- host_id (uuid, FK -> profiles.id)
- title (text)
- description (text)
- place (text)
- meeting_time (timestamptz)
- max_members (integer)
- created_at (timestamptz)

설명:

- 기존 `groups` 보다 의미가 더 분명한 이름으로 `meetups` 사용을 권장한다

---

### 6-5. meetup_members

모임 참여자 정보를 저장하는 테이블

- id (uuid, PK)
- meetup_id (uuid, FK -> meetups.id)
- user_id (uuid, FK -> profiles.id)
- joined_at (timestamptz)

권장 제약조건:

- 같은 `meetup_id` 안에 같은 `user_id` 중복 금지

---

### 6-6. favorite_users

관심 친구 저장 기능을 위한 테이블

- id (uuid, PK)
- user_id (uuid, FK -> profiles.id)
- target_user_id (uuid, FK -> profiles.id)
- created_at (timestamptz)

권장 제약조건:

- 본인 자신을 관심 친구로 저장할 수 없도록 제한
- 같은 `user_id`, `target_user_id` 중복 금지

---

## 7. 관계 요약

- `auth.users` 1 : 1 `profiles`
- `profiles` 1 : 1 `public_profiles`(조회 구조)
- `profiles` 1 : N `friend_requests` (sender)
- `profiles` 1 : N `friend_requests` (receiver)
- `profiles` N : N `profiles` (`friendships` 를 통해 친구 관계 구성)

2차 이후:

- `chat_rooms` 1 : N `chat_participants`
- `chat_rooms` 1 : N `messages`
- `profiles` 1 : N `messages`
- `profiles` 1 : N `meetups`
- `meetups` 1 : N `meetup_members`

---

## 8. 권장 인덱스

### profiles

- `profiles(role)`
- `profiles(nationality)`
- `profiles(department)`

### friend_requests

- `friend_requests(sender_id)`
- `friend_requests(receiver_id)`
- `friend_requests(status)`

### friendships

- `friendships(user_a_id)`
- `friendships(user_b_id)`

### 추후 필터 검색이 많아질 경우 검토

- GIN index on `languages_spoken`
- GIN index on `languages_learning`
- GIN index on `interests`
- GIN index on `friend_purpose`

---

## 9. profiles 생성 방식

아래 두 방식 중 하나를 사용한다.

### 9-1. 트리거 방식

- `auth.users` insert 이후 trigger 로 `profiles` row 생성

### 9-2. 애플리케이션 보완 방식

- 최초 로그인 또는 회원가입 완료 직후 애플리케이션에서 `profiles upsert` 수행

### 권장 방향

- 가능하면 trigger 방식 우선
- 초기 개발 난이도나 디버깅 편의상 앱 보완 방식으로 시작 가능
- 최종적으로는 누락 없이 생성이 보장되는 방식이어야 한다

---

## 10. RLS 방향 초안

### 10-1. profiles

- 본인만 자신의 row 전체 조회 / 수정 가능
- 관리자 기능은 1차 MVP 범위에서 제외하므로 일반 사용자 기준으로 설계한다
- 공개 목록 용도는 `profiles` 직접 조회보다 `public_profiles` 사용을 권장한다

### 10-2. public_profiles

- 비로그인 포함 전체 사용자에게 select 허용 가능
- 공개 컬럼만 노출한다

### 10-3. friend_requests

- 로그인 사용자만 접근 가능
- `sender` / `receiver` 만 조회 가능
- `sender` 본인만 요청 생성 가능
- `receiver` 만 `accepted` / `rejected` 로 상태 변경 가능

### 10-4. friendships

- 로그인 사용자만 접근 가능
- 친구 관계 당사자만 조회 가능
- 직접 insert 하기보다 친구 요청 수락 로직 또는 RPC 를 통해 생성되도록 관리하는 것을 권장한다

---

## 11. 구현 우선순위

### 1차 MVP

1. profiles
2. public_profiles
3. friend_requests
4. friendships

### 2차 이후

5. chat_rooms
6. chat_participants
7. messages
8. meetups
9. meetup_members
10. favorite_users
11. blocked_users
12. reports
13. notifications

---

## 12. 예외 상황과 스키마 연관성

- 자기 자신에게 친구 요청: `check(sender_id <> receiver_id)`
- pending 중복 요청: partial unique index 또는 서비스 로직
- 이미 친구인 사용자에게 요청: friendship 존재 여부 검사
- 권한 없는 요청 처리: RLS
- 타인 프로필 수정 시도: RLS
- 비로그인 보호 기능 접근: RLS

---

## 13. 비고

- 현재 1차 MVP에서는 관리자 전용 DB 구조를 별도로 세분화하지 않는다
- `admin` role 은 추후 운영 기능이 실제 추가될 때 다시 확장한다
- `cancelled` 상태는 현재 MVP 범위에서 제외한다
- 프론트엔드에서 이미 UI가 존재하는 기능이라도, 백엔드 범위에 포함되지 않은 기능은 실제 DB 구현 대상과 구분해서 관리한다

---

## 14. 변경 이력

- 2026-03-18: 초안 작성
- 2026-03-20: 1차 MVP 기준으로 우선 테이블 재정리, friendships 및 public_profiles 구조 추가
- 2026-03-23: 프론트 문서와 백엔드 1차 MVP 범위를 반영하여 profiles / public_profiles / friend_requests / friendships 구조를 재정리
