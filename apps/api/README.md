# API Auth/DB Setup

## 1) PostgreSQL 실행

```bash
pnpm db:up
```

기본 접속 정보는 `docker-compose.yml` 기준입니다.

- host: `localhost`
- port: `5432`
- database: `ai_avatar`
- user: `ai_avatar`
- password: `ai_avatar`

## 2) 환경변수 설정

```bash
cp apps/api/.env.example apps/api/.env
```

필요 시 `DATABASE_URL`, JWT 시크릿 값을 수정하세요.

## 3) Prisma 초기화

```bash
pnpm --filter api prisma:generate
pnpm --filter api prisma:migrate:dev --name init_auth
```

개발 중 빠르게 스키마 반영만 원하면:

```bash
pnpm --filter api prisma:push
```

## 4) API 실행

```bash
pnpm --filter api dev
```

서버 기본 주소: `http://localhost:4000/api`

## 5) 스키마 구성

`apps/api/prisma/schema.prisma`

- `User`
- `SocialAccount` (provider + providerUserId unique)
- `RefreshToken` (token hash 저장)

## 참고

현재 구현된 인증 엔드포인트:

- `POST /api/auth/social/exchange`
  - body: `{ provider, providerUserId, email?, name?, profileImage? }`
  - provider: `google | naver | kakao`
  - 응답: `{ user, accessToken, refreshToken, accessTokenExpiresIn, refreshTokenExpiresIn }`

- `POST /api/auth/refresh`
  - body: `{ refreshToken }`
  - 응답: 새 `{ accessToken, refreshToken, ... }` (refresh rotation)

- `POST /api/auth/logout`
  - body: `{ refreshToken? }`
  - 동작: 해당 refresh token 무효화

다음 단계에서는 `apps/web` Auth.js 소셜 로그인 성공 후 `/api/auth/social/exchange` 연동을 구현하면 됩니다.
