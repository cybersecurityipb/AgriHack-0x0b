FROM php:apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends iputils-ping \
    && rm -rf /var/lib/apt/lists/*

COPY src/ /var/www/html/
COPY flag /flag

EXPOSE 80
