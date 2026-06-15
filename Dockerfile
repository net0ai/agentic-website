FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY index.html style.css script.js /usr/share/nginx/html/
COPY assets /usr/share/nginx/html/assets/
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080
HEALTHCHECK CMD wget -q --spider http://localhost:8080/ || exit 1
