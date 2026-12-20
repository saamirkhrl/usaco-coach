FROM debian:bookworm-slim
RUN mkdir -p /usr/share/man/man1 && apt-get update \
 && apt-get install -y --no-install-recommends g++ openjdk-17-jdk-headless python3 util-linux \
 && rm -rf /var/lib/apt/lists/*
RUN useradd -u 1000 -m runner
COPY harness.py /opt/harness/harness.py
RUN chmod 755 /opt/harness && chmod 644 /opt/harness/harness.py
USER 1000
WORKDIR /work
