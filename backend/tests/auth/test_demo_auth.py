from __future__ import annotations

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from odrm.core.config import Settings
from odrm.main import create_app
from tests.auth.fakes import InMemoryUserRepository


@pytest.fixture()
def settings() -> Settings:
    return Settings(
        env="test",
        jwt_secret="test-secret-that-is-long-enough-for-tests",
        cors_origins="http://localhost:3000",
        rate_limit_enabled=False,
        demo_token_minutes=45,
    )


@pytest.fixture()
def client(settings: Settings) -> Iterator[TestClient]:
    app = create_app(settings=settings, user_repository=InMemoryUserRepository())
    with TestClient(app) as test_client:
        yield test_client


def test_demo_login_returns_sandboxed_user_and_cookie(
    client: TestClient,
    settings: Settings,
) -> None:
    response = client.post("/api/v1/auth/demo")

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == settings.demo_token_minutes * 60
    assert body["user"] == {
        "id": settings.demo_user_id,
        "email": settings.demo_user_email,
        "role": "demo_reviewer",
    }
    assert "password" not in body
    assert "password_hash" not in response.text

    set_cookie = response.headers["set-cookie"]
    assert "odrm_access_token=" in set_cookie
    assert "HttpOnly" in set_cookie
    assert "Path=/api/v1" in set_cookie
    assert f"Max-Age={settings.demo_token_minutes * 60}" in set_cookie
    assert response.headers["cache-control"] == "no-store"


def test_demo_token_authenticates_without_database_user(
    client: TestClient,
) -> None:
    token = client.post("/api/v1/auth/demo").json()["access_token"]

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["role"] == "demo_reviewer"
    assert response.json()["email"] == "demo@valoris.demo"


def test_demo_token_uses_configured_lifetime(
    client: TestClient,
    settings: Settings,
) -> None:
    token = client.post("/api/v1/auth/demo").json()["access_token"]

    claims = client.app.state.token_service.decode_access_token(token)

    assert claims.exp - claims.iat == settings.demo_token_minutes * 60


def test_demo_token_with_other_subject_is_rejected(
    client: TestClient,
    settings: Settings,
) -> None:
    token = client.app.state.token_service.issue_access_token(
        user_id="22222222-2222-2222-2222-222222222222",
        email=settings.demo_user_email,
        role="demo_reviewer",
    )

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "UNAUTHORIZED"


def test_demo_token_with_other_email_is_rejected(
    client: TestClient,
    settings: Settings,
) -> None:
    token = client.app.state.token_service.issue_access_token(
        user_id=settings.demo_user_id,
        email="attacker@example.com",
        role="demo_reviewer",
    )

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401
