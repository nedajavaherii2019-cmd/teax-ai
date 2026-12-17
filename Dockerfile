FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --system --uid 10001 teax
COPY index.html chat.html web.html profile.html about.html admin.html article.html 404.html game.html *.index.html _account.py robots.txt sitemap.xml updates.json ./
COPY assets/ assets/
COPY arcade.html pulse.html ./
COPY read/ read/
COPY space/index.html space/index.html
COPY logo.jpeg space.png ./
ENV TEAX_BIND=0.0.0.0 PORT=8080 PYTHONDONTWRITEBYTECODE=1
USER teax
EXPOSE 8080
CMD ["python", "_account.py"]
