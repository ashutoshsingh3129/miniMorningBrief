FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY price_import ./price_import
USER nobody
ENTRYPOINT ["python", "-m", "price_import"]
