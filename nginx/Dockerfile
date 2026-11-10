FROM nginx:1.30-alpine
EXPOSE 80/tcp
EXPOSE 443/tcp

# версия зафиксирована: скрипт с get.acme.sh каждый раз ставил свежий master
ARG ACME_SH_VERSION=3.1.2

RUN apk add --no-cache esh curl openssl
RUN curl -fsSL https://github.com/acmesh-official/acme.sh/archive/refs/tags/${ACME_SH_VERSION}.tar.gz | tar xz -C /tmp \
    && cd /tmp/acme.sh-${ACME_SH_VERSION} \
    && ./acme.sh --install \
    && rm -rf /tmp/acme.sh-${ACME_SH_VERSION}
RUN ln -s  /root/.acme.sh/acme.sh  /usr/local/bin/acme.sh
RUN rm /etc/nginx/conf.d/default.conf

COPY nginx.conf.esh ssl_params frontend /etc/nginx/
CMD ["/bin/sh", "-c", "esh -o /etc/nginx/conf.d/nginx.conf /etc/nginx/nginx.conf.esh && exec nginx -g 'daemon off;'"]
