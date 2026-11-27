FROM ubuntu:26.04
RUN apt-get update && apt-get install -y --no-install-recommends socat coreutils libstdc++6 && rm -rf /var/lib/apt/lists/*
COPY --chmod=0555 ghost_run /opt/challenge
USER 1000:1000
EXPOSE 1337
ENTRYPOINT ["socat","TCP-LISTEN:1337,reuseaddr,fork,max-children=32","EXEC:timeout -s KILL 600 /opt/challenge --no-animation,stderr"]
