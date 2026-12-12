FROM python:3.12-slim

WORKDIR /app
COPY rank_api.py /app/rank_api.py

ENV PYTHONUNBUFFERED=1 \
    RANK_HOST=0.0.0.0 \
    RANK_PORT=8788 \
    RANK_BOARD=/data/board.json \
    RANK_ORIGINS=*

RUN mkdir -p /data && chown -R nobody:nogroup /data
USER nobody

EXPOSE 8788
VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD python -c "import urllib.request,sys;sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8788/health',timeout=2).status==200 else 1)"

CMD ["python", "rank_api.py"]
