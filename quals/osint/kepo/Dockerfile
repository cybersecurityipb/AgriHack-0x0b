
FROM alpine:3.22

RUN apk add --no-cache socat \
    && adduser -D -H -s /sbin/nologin ctf

WORKDIR /home/ctf

COPY challenge.sh /home/ctf/challenge.sh

RUN chmod 0555 /home/ctf/challenge.sh

USER ctf

EXPOSE 3600

CMD ["socat", "TCP-LISTEN:3600,reuseaddr,fork", "EXEC:/home/ctf/challenge.sh,stderr"]

