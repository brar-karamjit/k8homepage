FROM nginx:alpine

# Remove default welcome page
RUN rm -rf /usr/share/nginx/html/*

# Copy custom nginx configuration and static site assets
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY src/ /usr/share/nginx/html/

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null 2>&1 || exit 1
