FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --system --uid 10001 teax && install -d -o teax -g teax -m 0700 /data
COPY *.html _account.py account.css ./
COPY assets/ assets/
COPY space/index.html space/index.html
COPY logo.jpeg space.png ./
ENV TEAX_DATABASE=/data/accounts.sqlite3 TEAX_BIND=0.0.0.0 PORT=8080 PYTHONDONTWRITEBYTECODE=1
USER teax
EXPOSE 8080
CMD ["python", "_account.py"]
