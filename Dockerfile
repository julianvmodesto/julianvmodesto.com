FROM ghcr.io/gohugoio/hugo:v0.171.2 AS hugo

COPY --chown=hugo:hugo blog /tmp/src
WORKDIR /tmp/src

RUN hugo

FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY static /site
COPY --from=hugo /tmp/src/public /site/blog
