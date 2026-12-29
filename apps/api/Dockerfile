# The API, the worker and the migrations all run from this image, with different commands.
# Build it from the repository root: docker build -f apps/api/Dockerfile .

FROM python:3.12-slim AS build
# Keep this version in step with .github/actions/setup/action.yml.
RUN pip install --no-cache-dir uv==0.11.32
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
# app/core/config.py finds the repository root by its depth, so the folders match the repository.
WORKDIR /app/apps/api
COPY apps/api/pyproject.toml apps/api/uv.lock ./
# --locked fails when uv.lock is out of date.
RUN uv sync --locked --no-dev --no-cache

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH="/app/apps/api/.venv/bin:$PATH"
RUN useradd --system --uid 1001 eshop
WORKDIR /app/apps/api
COPY --from=build /app/apps/api/.venv ./.venv
COPY apps/api/alembic.ini ./
COPY apps/api/migrations ./migrations
COPY apps/api/scripts ./scripts
COPY apps/api/app ./app
USER eshop
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=5 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=2)"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
