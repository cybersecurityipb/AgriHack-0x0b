
FROM ubuntu:24.04

RUN apt-get update && apt-get install -y --no-install-recommends socat coreutils \
    && rm -rf /var/lib/apt/lists/*

RUN useradd --system \
	--user-group \
	--uid 10001 \
    --create-home \
    --home-dir /home/ctf \
    --shell /bin/sh \
    ctf

WORKDIR /home/ctf

COPY dist/chall /home/ctf/chall
COPY dist/libc.so.6 /home/ctf/libc.so.6
COPY dump/ld-linux-x86-64.so.2 /home/ctf/ld-linux-x86-64.so.2
COPY src/flag.txt /home/ctf/flag.txt

RUN chown -R root:ctf /home/ctf \
	&& chmod 755 /home/ctf \
	&& chmod 755 /home/ctf/chall \
	&& chmod 755 /home/ctf/ld-linux-x86-64.so.2 \
    && chmod 644 /home/ctf/libc.so.6 \
    && chmod 440 /home/ctf/flag.txt

USER ctf

EXPOSE 31444

CMD ["socat", "TCP-LISTEN:31444,reuseaddr,fork", "EXEC:/home/ctf/chall,stderr"]
