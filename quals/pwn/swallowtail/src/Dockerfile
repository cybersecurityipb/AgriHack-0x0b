FROM ubuntu:24.04

RUN apt-get update \
    && apt-get install -y --no-install-recommends socat \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --shell /bin/sh ctf

WORKDIR /home/ctf

COPY dist/chall /home/ctf/chall
COPY src/flag.txt /home/ctf/flag.txt

RUN chown root:ctf /home/ctf/chall /home/ctf/flag.txt \
    && chmod 755 /home/ctf/chall \
    && chmod 440 /home/ctf/flag.txt

USER ctf
EXPOSE 31767
CMD ["socat", "TCP-LISTEN:31767,reuseaddr,fork", "EXEC:/home/ctf/chall,stderr"]
