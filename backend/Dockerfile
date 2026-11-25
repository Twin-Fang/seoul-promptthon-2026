# 서울릿 백엔드 이미지: 실행 jar 선택 > 계층 분리 > 실행 전용 이미지
# jar는 CI가 먼저 만든다 (PROJECT-SPRING-SIMPLE-CICD: ./gradlew clean build -x test > docker build)
# 로컬 확인: cd backend && ./gradlew clean build -x test && docker build -t seoulit-back .

# 1단계: 실행 jar 고르기 (-plain.jar 제외) > 계층 분리
FROM eclipse-temurin:21-jre AS extractor
WORKDIR /extract
COPY build/libs/ ./libs/
RUN cp "$(ls libs/*.jar | grep -v -- '-plain\.jar$' | head -n 1)" app.jar \
    && java -Djarmode=tools -jar app.jar extract --layers --destination layers

# 2단계: 실행 이미지 (Java 21 JRE, root 아님)
FROM eclipse-temurin:21-jre
# 실행 계정 번호: 서버의 backend.env 소유자와 같아야 읽힘 (docs/dev/DEPLOYMENT.md 4절)
ARG APPLICATION_USER_ID=10001
RUN groupadd --gid "${APPLICATION_USER_ID}" seoulit \
    && useradd --uid "${APPLICATION_USER_ID}" --gid seoulit --no-create-home --shell /usr/sbin/nologin seoulit \
    && mkdir -p /app/data \
    && chown -R seoulit:seoulit /app
WORKDIR /app
# 자주 안 바뀌는 계층 먼저 (의존성 > 로더 > 스냅샷 > 애플리케이션)
COPY --from=extractor --chown=seoulit:seoulit /extract/layers/dependencies/ ./
COPY --from=extractor --chown=seoulit:seoulit /extract/layers/spring-boot-loader/ ./
COPY --from=extractor --chown=seoulit:seoulit /extract/layers/snapshot-dependencies/ ./
COPY --from=extractor --chown=seoulit:seoulit /extract/layers/application/ ./
USER seoulit
# 힙 상한 (NAS에 컨테이너 메모리 제한이 없어 기본값이면 호스트 메모리의 1/4까지 잡음)
ENV JAVA_OPTS="-Xmx768m"
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
