FROM python:3.11-slim-bookworm

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY server.py ./server.py
USER 65534:65534
EXPOSE 37337/tcp
CMD ["python", "server.py", "--host", "0.0.0.0", "--port", "37337"]
