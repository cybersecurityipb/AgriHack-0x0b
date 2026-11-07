
FROM ubuntu:24.04

RUN apt-get update && apt-get install -y socat \
    && rm -rf /var/lib/apt/lists/*

RUN useradd -ms /bin/sh ctf

WORKDIR /home/ctf

COPY dist/chall /home/ctf/chall
COPY src/flag.txt /home/ctf/flag.txt

RUN chown -R root:ctf /home/ctf \
    && chmod 755 /home/ctf/chall \
    && chmod 440 /home/ctf/flag.txt

USER ctf

EXPOSE 31555

CMD ["socat", "TCP-LISTEN:31555,reuseaddr,fork", "EXEC:/home/ctf/chall"]

