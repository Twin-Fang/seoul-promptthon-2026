# 서울릿 프론트 이미지: 의존성 설치 > Next.js standalone 빌드 > 실행 전용 이미지
# BACKEND_ORIGIN, DATA_SERVER_ORIGIN 과 NEXT_PUBLIC_* 는 빌드할 때 값이 굳음 (rewrites 대상이 빌드 결과에 기록됨)
#   CI: ENV_FILE Secret > frontend/.env > 빌드가 그대로 읽음
#   로컬: docker build --build-arg BACKEND_ORIGIN=http://host.docker.internal:18080 -t seoulit-front .

# 1단계: 의존성 설치 (package-lock 기준)
FROM node:20-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2단계: 빌드
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
# 빌드 인자를 주면 .env 보다 우선 (비우면 .env 값, 그것도 없으면 next.config.ts 기본값. DATA_SERVER_ORIGIN 은 기본값 없음: 비면 웹훅을 전달하지 않음)
ARG BACKEND_ORIGIN=""
ARG DATA_SERVER_ORIGIN=""
ARG NEXT_PUBLIC_EXAMPLE_VIDEO_URL=""
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=""
ENV NEXT_TELEMETRY_DISABLED=1
RUN if [ -n "$BACKEND_ORIGIN" ]; then export BACKEND_ORIGIN; else unset BACKEND_ORIGIN; fi \
    && if [ -n "$DATA_SERVER_ORIGIN" ]; then export DATA_SERVER_ORIGIN; else unset DATA_SERVER_ORIGIN; fi \
    && if [ -n "$NEXT_PUBLIC_EXAMPLE_VIDEO_URL" ]; then export NEXT_PUBLIC_EXAMPLE_VIDEO_URL; else unset NEXT_PUBLIC_EXAMPLE_VIDEO_URL; fi \
    && if [ -n "$NEXT_PUBLIC_GOOGLE_MAPS_API_KEY" ]; then export NEXT_PUBLIC_GOOGLE_MAPS_API_KEY; else unset NEXT_PUBLIC_GOOGLE_MAPS_API_KEY; fi \
    && npm run build

# 3단계: 실행 이미지 (standalone 서버만, root 아님)
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# 컨테이너 밖에서 접속 가능하도록 전체 주소로 수신 (배포 워크플로가 호스트 포트를 3000에 연결)
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
