FROM node:24-alpine AS dependencies
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

FROM alpine:3.25
RUN apk upgrade --no-cache && apk add --no-cache nginx nodejs && mkdir /app && chown nginx:nginx /app
WORKDIR /app
COPY --from=dependencies /app/node_modules node_modules
COPY .eleventy.js nginx.conf ./
COPY src src
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
CMD ["sh", "-ec", "rm -rf _site && ELEVENTY_ENV=production ./node_modules/.bin/eleventy && exec env -i /usr/sbin/nginx -e stderr -c /app/nginx.conf -g 'daemon off;'"]
