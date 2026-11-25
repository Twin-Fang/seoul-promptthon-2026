# 라이선스 점검 보고서

`scripts/check-licenses.sh`가 생성하는 파일. 직접 고치지 않음.

- 점검일: 2026-11-25
- 결과: PASS
- 실패 0건, 미확인 0건, 예외 2건, 검토 필요 0건, 이중 라이선스 4건, 통과 133건 (전체 139개)
- 대상: `sbom-backend.cdx.json` (Gradle runtimeClasspath), `sbom-frontend.cdx.json` (npm 운영 의존성, 개발 의존성 제외)

## 판정 규칙

| 판정 | 조건 | 종료 코드 |
|---|---|---|
| 실패 | 선택할 수 있는 라이선스가 전부 GPL, AGPL, LGPL (SPDX 식별자와 이름 모두 검사) | 1 |
| 미확인 | SBOM에 라이선스 없음, npm은 `node_modules/<패키지>/package.json`으로 보완 후에도 없음 | 1 |
| 검토 필요 | GPL 계열이 아닌 선택지 없이 `GPL-2.0-with-classpath-exception`만 있음 | 0 |
| 통과(이중 라이선스) | `A OR B` 중 GPL 계열이 아닌 선택지가 있음. 그쪽을 선택한 것으로 봄 | 0 |
| 통과 | 그 외 | 0 |

- Maven POM에 라이선스가 여러 개 적힌 경우 선택 관계(OR)로 해석함. POM만으로는 OR과 AND를 구분할 수 없어 관례를 따른 것이며, 아래 이중 라이선스 목록의 항목은 각 프로젝트 공지로 확인이 필요함
- 선택 의존성(optional)도 운영 의존성과 같은 규칙으로 판정함
- 이 점검은 SBOM에 적힌 선언 라이선스만 봄. 법률 검토가 아님

## 실패 항목

- 없음

## 미확인 항목

- 없음

### 예외 (LGPL 계열, 검토 완료)

- [백엔드] org.hibernate.orm:hibernate-core 6.6.53.Final: GNU Library General Public License v2.1 or later · 이유: Spring Data JPA 기본 구현체. 수정 없이 별도 jar로 연결해 쓰는 라이브러리 사용이며 LGPL이 허용하는 형태. 소스 수정·정적 결합 없음 (검토 2026-11-25)
- [프론트엔드] @img/sharp-libvips-darwin-arm64 1.3.4: LGPL-3.0-or-later · 이유: Next.js 이미지 최적화가 쓰는 sharp의 플랫폼별 선택 의존성(미리 빌드된 동적 라이브러리). 수정 없이 동적으로 불러 쓰며 서울릿 코드는 이 기능을 직접 호출하지 않음 (검토 2026-11-25)

## 검토 필요 항목 (클래스패스 예외만 있음)

- 없음

## 이중 라이선스 (GPL 계열이 아닌 선택지를 선택)

- [백엔드] ch.qos.logback:logback-classic 1.5.34: EPL-2.0 OR LGPL-2.1-only
- [백엔드] ch.qos.logback:logback-core 1.5.34: EPL-2.0 OR LGPL-2.1-only
- [백엔드] jakarta.annotation:jakarta.annotation-api 2.1.1: EPL-2.0 OR GPL-2.0-with-classpath-exception
- [백엔드] jakarta.transaction:jakarta.transaction-api 2.0.1: EPL-2.0 OR GPL-2.0-with-classpath-exception

## 클래스패스 예외가 포함된 항목

- [백엔드] jakarta.annotation:jakarta.annotation-api 2.1.1: EPL-2.0 OR GPL-2.0-with-classpath-exception
- [백엔드] jakarta.transaction:jakarta.transaction-api 2.0.1: EPL-2.0 OR GPL-2.0-with-classpath-exception

## 라이선스별 개수

### 백엔드 (컴포넌트 88개)

| 라이선스 | 개수 |
|---|---|
| Apache-2.0 | 68 |
| BSD-3-Clause | 8 |
| MIT | 3 |
| EPL-2.0 OR GPL-2.0-with-classpath-exception | 2 |
| EPL-2.0 OR LGPL-2.1-only | 2 |
| BSD-2-Clause | 1 |
| EPL-2.0 | 1 |
| EPL-2.0 OR BSD-3-Clause | 1 |
| GNU Library General Public License v2.1 or later | 1 |
| MPL-2.0 OR EPL-1.0 | 1 |

### 프론트엔드 (컴포넌트 51개)

| 라이선스 | 개수 |
|---|---|
| MIT | 28 |
| ISC | 8 |
| Apache-2.0 | 5 |
| OFL-1.1 | 5 |
| 0BSD | 1 |
| BSD-2-Clause | 1 |
| BSD-3-Clause | 1 |
| CC-BY-4.0 | 1 |
| LGPL-3.0-or-later | 1 |

## 글꼴과 비패키지 자산

| 글꼴 패키지 | package.json 선언 | 설치된 라이선스 | layout.tsx에서 불러옴 |
|---|---|---|---|
| pretendard | ^1.3.9 | OFL-1.1 | 예 |
| @fontsource-variable/inter | ^5.3.0 | OFL-1.1 | 예 |

- 글꼴 적재 방식: npm 패키지의 CSS를 `frontend/src/app/layout.tsx`에서 import > Next.js 빌드가 woff2를 번들에 포함 (자체 호스팅, 외부 글꼴 CDN 호출 코드 없음)
- 저장소에 직접 넣은 글꼴 파일 (frontend/public, frontend/src): 없음
- 지도 타일: `frontend/src/design/components/NumberedRouteMap.tsx`가 실행 시 `tile.openstreetmap.org`에서 받아 옴 (저장소에 미포함, 데이터 라이선스 ODbL, 화면에 출처 표기). 패키지가 아니므로 SBOM과 위 판정에 포함되지 않음
- `frontend/public/icons/icon-192.png`, `icon-512.png`: 저장소에 들어 있는 이미지. 출처와 라이선스는 이 점검에서 확인하지 않음

## 전체 목록

| 구분 | 패키지 | 버전 | 라이선스 | 판정 | 출처 |
|---|---|---|---|---|---|
| 백엔드 | ch.qos.logback:logback-classic | 1.5.34 | EPL-2.0 OR LGPL-2.1-only | 통과(이중 라이선스) | SBOM |
| 백엔드 | ch.qos.logback:logback-core | 1.5.34 | EPL-2.0 OR LGPL-2.1-only | 통과(이중 라이선스) | SBOM |
| 백엔드 | com.anthropic:anthropic-java-client-okhttp | 3.14.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.anthropic:anthropic-java-core | 3.14.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.anthropic:anthropic-java | 3.14.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml.jackson.core:jackson-annotations | 2.21 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml.jackson.core:jackson-core | 2.21.4 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml.jackson.core:jackson-databind | 2.21.4 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml.jackson.datatype:jackson-datatype-jdk8 | 2.21.4 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml.jackson.datatype:jackson-datatype-jsr310 | 2.21.4 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml.jackson.module:jackson-module-kotlin | 2.21.4 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml.jackson.module:jackson-module-parameter-names | 2.21.4 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml.jackson:jackson-bom | 2.21.4 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.fasterxml:classmate | 1.7.3 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.github.victools:jsonschema-generator | 4.38.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.github.victools:jsonschema-module-jackson | 4.38.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.github.victools:jsonschema-module-swagger-2 | 4.38.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.google.errorprone:error_prone_annotations | 2.50.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.h2database:h2 | 2.3.232 | MPL-2.0 OR EPL-1.0 | 통과 | SBOM |
| 백엔드 | com.squareup.okhttp3:okhttp | 4.12.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.squareup.okio:okio-jvm | 3.6.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.squareup.okio:okio | 3.6.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | com.standardwebhooks:standardwebhooks | 1.2.0 | MIT | 통과 | SBOM |
| 백엔드 | com.sun.istack:istack-commons-runtime | 4.1.2 | BSD-3-Clause | 통과 | SBOM |
| 백엔드 | com.zaxxer:HikariCP | 6.3.3 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | io.micrometer:micrometer-commons | 1.15.12 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | io.micrometer:micrometer-observation | 1.15.12 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | io.opentelemetry:opentelemetry-api | 1.49.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | io.opentelemetry:opentelemetry-context | 1.49.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | io.smallrye:jandex | 3.2.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | io.swagger.core.v3:swagger-annotations | 2.2.50 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | jakarta.activation:jakarta.activation-api | 2.1.4 | BSD-3-Clause | 통과 | SBOM |
| 백엔드 | jakarta.annotation:jakarta.annotation-api | 2.1.1 | EPL-2.0 OR GPL-2.0-with-classpath-exception | 통과(이중 라이선스) | SBOM |
| 백엔드 | jakarta.inject:jakarta.inject-api | 2.0.1 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | jakarta.persistence:jakarta.persistence-api | 3.1.0 | EPL-2.0 OR BSD-3-Clause | 통과 | SBOM |
| 백엔드 | jakarta.transaction:jakarta.transaction-api | 2.0.1 | EPL-2.0 OR GPL-2.0-with-classpath-exception | 통과(이중 라이선스) | SBOM |
| 백엔드 | jakarta.validation:jakarta.validation-api | 3.0.2 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | jakarta.xml.bind:jakarta.xml.bind-api | 4.0.5 | BSD-3-Clause | 통과 | SBOM |
| 백엔드 | net.bytebuddy:byte-buddy | 1.17.8 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.antlr:antlr4-runtime | 4.13.2 | BSD-3-Clause | 통과 | SBOM |
| 백엔드 | org.apache.logging.log4j:log4j-api | 2.24.3 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.apache.logging.log4j:log4j-to-slf4j | 2.24.3 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.apache.tomcat.embed:tomcat-embed-core | 10.1.55 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.apache.tomcat.embed:tomcat-embed-el | 10.1.55 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.apache.tomcat.embed:tomcat-embed-websocket | 10.1.55 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.aspectj:aspectjweaver | 1.9.25.1 | EPL-2.0 | 통과 | SBOM |
| 백엔드 | org.eclipse.angus:angus-activation | 2.0.3 | BSD-3-Clause | 통과 | SBOM |
| 백엔드 | org.glassfish.jaxb:jaxb-core | 4.0.9 | BSD-3-Clause | 통과 | SBOM |
| 백엔드 | org.glassfish.jaxb:jaxb-runtime | 4.0.9 | BSD-3-Clause | 통과 | SBOM |
| 백엔드 | org.glassfish.jaxb:txw2 | 4.0.9 | BSD-3-Clause | 통과 | SBOM |
| 백엔드 | org.hibernate.common:hibernate-commons-annotations | 7.0.3.Final | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.hibernate.orm:hibernate-core | 6.6.53.Final | GNU Library General Public License v2.1 or later | 예외(검토 완료) | SBOM |
| 백엔드 | org.hibernate.validator:hibernate-validator | 8.0.3.Final | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.jboss.logging:jboss-logging | 3.6.3.Final | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.jetbrains.kotlin:kotlin-reflect | 1.9.25 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.jetbrains.kotlin:kotlin-stdlib-common | 1.9.25 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.jetbrains.kotlin:kotlin-stdlib-jdk7 | 1.9.25 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.jetbrains.kotlin:kotlin-stdlib-jdk8 | 1.9.25 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.jetbrains.kotlin:kotlin-stdlib | 1.9.25 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.jetbrains:annotations | 13.0 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.postgresql:postgresql | 42.7.11 | BSD-2-Clause | 통과 | SBOM |
| 백엔드 | org.slf4j:jul-to-slf4j | 2.0.18 | MIT | 통과 | SBOM |
| 백엔드 | org.slf4j:slf4j-api | 2.0.18 | MIT | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-autoconfigure | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-starter-data-jpa | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-starter-jdbc | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-starter-json | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-starter-logging | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-starter-tomcat | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-starter-validation | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-starter-web | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot-starter | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.boot:spring-boot | 3.5.16 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.data:spring-data-commons | 3.5.13 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework.data:spring-data-jpa | 3.5.13 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-aop | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-aspects | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-beans | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-context | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-core | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-expression | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-jcl | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-jdbc | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-orm | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-tx | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-web | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.springframework:spring-webmvc | 6.2.19 | Apache-2.0 | 통과 | SBOM |
| 백엔드 | org.yaml:snakeyaml | 2.4 | Apache-2.0 | 통과 | SBOM |
| 프론트엔드 | @fontsource-variable/fraunces | 5.3.0 | OFL-1.1 | 통과 | SBOM |
| 프론트엔드 | @fontsource-variable/inter | 5.3.0 | OFL-1.1 | 통과 | SBOM |
| 프론트엔드 | @fontsource-variable/jetbrains-mono | 5.3.0 | OFL-1.1 | 통과 | SBOM |
| 프론트엔드 | @fontsource/gowun-batang | 5.3.0 | OFL-1.1 | 통과 | SBOM |
| 프론트엔드 | leaflet | 1.9.4 | BSD-2-Clause | 통과 | SBOM |
| 프론트엔드 | next | 16.4.6 | MIT | 통과 | SBOM |
| 프론트엔드 | pretendard | 1.3.9 | OFL-1.1 | 통과 | SBOM |
| 프론트엔드 | qrcode | 1.5.4 | MIT | 통과 | SBOM |
| 프론트엔드 | react-dom | 19.3.0 | MIT | 통과 | SBOM |
| 프론트엔드 | react | 19.3.0 | MIT | 통과 | SBOM |
| 프론트엔드 | @next/env | 16.4.6 | MIT | 통과 | SBOM |
| 프론트엔드 | @next/swc-darwin-arm64 | 16.4.6 | MIT | 통과 | SBOM |
| 프론트엔드 | @swc/helpers | 0.5.23 | Apache-2.0 | 통과 | SBOM |
| 프론트엔드 | baseline-browser-mapping | 2.11.39 | Apache-2.0 | 통과 | SBOM |
| 프론트엔드 | caniuse-lite | 1.0.30001828 | CC-BY-4.0 | 통과 | SBOM |
| 프론트엔드 | postcss | 8.5.23 | MIT | 통과 | SBOM |
| 프론트엔드 | sharp | 0.35.5 | Apache-2.0 | 통과 | SBOM |
| 프론트엔드 | styled-jsx | 5.1.6 | MIT | 통과 | SBOM |
| 프론트엔드 | dijkstrajs | 1.0.3 | MIT | 통과 | SBOM |
| 프론트엔드 | pngjs | 5.0.0 | MIT | 통과 | SBOM |
| 프론트엔드 | yargs | 15.4.1 | MIT | 통과 | SBOM |
| 프론트엔드 | scheduler | 0.28.0 | MIT | 통과 | SBOM |
| 프론트엔드 | tslib | 2.9.1 | 0BSD | 통과 | SBOM |
| 프론트엔드 | nanoid | 3.3.20 | MIT | 통과 | SBOM |
| 프론트엔드 | picocolors | 1.1.1 | ISC | 통과 | SBOM |
| 프론트엔드 | source-map-js | 1.2.4 | BSD-3-Clause | 통과 | SBOM |
| 프론트엔드 | @img/colour | 1.1.0 | MIT | 통과 | SBOM |
| 프론트엔드 | @img/sharp-darwin-arm64 | 0.35.5 | Apache-2.0 | 통과 | SBOM |
| 프론트엔드 | @img/sharp-libvips-darwin-arm64 | 1.3.4 | LGPL-3.0-or-later | 예외(검토 완료) | SBOM |
| 프론트엔드 | detect-libc | 2.1.2 | Apache-2.0 | 통과 | SBOM |
| 프론트엔드 | client-only | 0.0.1 | MIT | 통과 | SBOM |
| 프론트엔드 | cliui | 6.0.0 | ISC | 통과 | SBOM |
| 프론트엔드 | decamelize | 1.2.0 | MIT | 통과 | SBOM |
| 프론트엔드 | get-caller-file | 2.0.5 | ISC | 통과 | SBOM |
| 프론트엔드 | require-directory | 2.1.1 | MIT | 통과 | SBOM |
| 프론트엔드 | require-main-filename | 2.0.0 | ISC | 통과 | SBOM |
| 프론트엔드 | set-blocking | 2.0.0 | ISC | 통과 | SBOM |
| 프론트엔드 | string-width | 4.2.3 | MIT | 통과 | SBOM |
| 프론트엔드 | which-module | 2.0.1 | ISC | 통과 | SBOM |
| 프론트엔드 | y18n | 4.0.3 | ISC | 통과 | SBOM |
| 프론트엔드 | yargs-parser | 18.1.3 | ISC | 통과 | SBOM |
| 프론트엔드 | strip-ansi | 6.0.1 | MIT | 통과 | SBOM |
| 프론트엔드 | wrap-ansi | 6.2.0 | MIT | 통과 | SBOM |
| 프론트엔드 | path-exists | 4.0.0 | MIT | 통과 | SBOM |
| 프론트엔드 | is-fullwidth-code-point | 3.0.0 | MIT | 통과 | SBOM |
| 프론트엔드 | camelcase | 5.3.1 | MIT | 통과 | SBOM |
| 프론트엔드 | ansi-regex | 5.0.1 | MIT | 통과 | SBOM |
| 프론트엔드 | ansi-styles | 4.3.0 | MIT | 통과 | SBOM |
| 프론트엔드 | color-convert | 2.0.1 | MIT | 통과 | SBOM |
| 프론트엔드 | color-name | 1.1.4 | MIT | 통과 | SBOM |
| 프론트엔드 | p-try | 2.2.0 | MIT | 통과 | SBOM |
