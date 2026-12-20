FROM node:24-alpine
RUN apk add --no-cache nginx
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund && npm cache clean --force && chown node /app
COPY .eleventy.js nginx.conf ./
COPY src src
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
CMD ["sh", "-ec", "npm run clean && npm run build:prod && exec env -i /usr/sbin/nginx -e stderr -c /app/nginx.conf -g 'daemon off;'"]
