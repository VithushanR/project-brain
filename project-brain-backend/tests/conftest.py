import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["AI_PROVIDER"] = "gemini"
os.environ["AI_API_KEY"] = ""
os.environ["AI_MODEL"] = "gemini-2.5-flash"
os.environ["IQ_PROVIDER"] = "local"

from app.db.database import Base, get_db
from app.main import app
from app.services.rate_limit import reset_rate_limiter

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(bind=test_engine, autoflush=False, expire_on_commit=False)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture
def client():
    reset_rate_limiter()
    Base.metadata.create_all(bind=test_engine)
    with TestClient(app) as test_client:
        yield test_client
    Base.metadata.drop_all(bind=test_engine)
    reset_rate_limiter()


@pytest.fixture
def create_project(client):
    def _create(name: str = "CocoChain", description: str | None = None) -> dict:
        response = client.post(
            "/api/v1/projects",
            json={"name": name, "description": description},
        )
        assert response.status_code == 201
        return response.json()

    return _create
