# Stage 1: Build Angular 19 / Ionic 8 production bundle
FROM node:24-slim AS builder

WORKDIR /build

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . ./
RUN npx ng build --configuration production

# Stage 2: Minimal Java 25 JRE Alpine + Javache 1.4 standalone SPA host
FROM eclipse-temurin:25-jre-alpine

ARG JAVACHE_VERSION=1.4

WORKDIR /app

RUN apk add --no-cache curl unzip \
    && curl -fsSL "https://mvn.cyecize.fun/releases/com/cyecize/javache-dist/${JAVACHE_VERSION}/javache-dist-${JAVACHE_VERSION}.zip" -o /tmp/javache.zip \
    && unzip -q /tmp/javache.zip -d /app \
    && mv "/app/javache-standard-${JAVACHE_VERSION}" /app/javache \
    && rm -f /tmp/javache.zip \
    && printf 'toyote-%s\n' "${JAVACHE_VERSION}" > /app/javache/config/request-handlers.ini \
    && apk del curl unzip \
    && addgroup -S app && adduser -S app -G app

COPY --from=builder /build/www /app/www
RUN chown -R app:app /app

USER app

ENV SERVER_PORT=8000 \
    SPA_ENABLED=true \
    SPA_INDEX_FILE=/index.html \
    SPA_EXCLUDE_PREFIXES=/api,/ws \
    STATIC_RESOURCE_DIRS=/app/www \
    ENABLE_GZIP_COMPRESSION=true \
    ENABLE_RESOURCE_CACHING=true \
    JAVACHE_PRINT_EXCEPTIONS=false

EXPOSE 8000

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS --add-opens java.base/java.time=ALL-UNNAMED --add-opens java.base/java.lang=ALL-UNNAMED --add-opens java.base/java.util=ALL-UNNAMED --add-opens java.base/java.math=ALL-UNNAMED --add-opens java.base/java.text=ALL-UNNAMED -cp '/app/javache/bin/*' com.cyecize.StartUp"]
