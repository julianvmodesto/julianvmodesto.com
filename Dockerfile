FROM ghcr.io/gohugoio/hugo:v0.171.0 AS hugo

COPY --chown=hugo:hugo blog /project

RUN hugo

FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY static /site
COPY --from=hugo /project/public /site/blog
