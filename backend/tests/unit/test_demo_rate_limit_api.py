from __future__ import annotations

from types import SimpleNamespace
from typing import Any

from fastapi.testclient import TestClient

from odrm.auth.models import User
from odrm.auth.passwords import PasswordHasher
from odrm.core.config import Settings
from odrm.main import create_app
from odrm.ml.features import TARGETS
from tests.auth.fakes import InMemoryUserRepository

_PREDICT_PAYLOAD = {
    "temperature_c": 800.0,
    "pressure_bar": 10.0,
    "ch4_o2_ratio": 2.0,
    "co2_ch4_ratio": 0.5,
    "h2o_ch4_ratio": 0.2,
    "ghsv_per_h": 5000.0,
    "catalyst": "Ni/Al2O3",
    "catalyst_loading_wt_pct": 10.0,
    "n2_dilution_mol_pct": 0.0,
}


class StubAgentService:
    def chat(self, messages: list[Any], request_id: str) -> SimpleNamespace:
        return SimpleNamespace(
            status="needs_input",
            reply="Tell me the reactor temperature.",
            result=None,
            error_code=None,
            error_message=None,
            guardrail_error=None,
        )


def _settings(tmp_path: Any, *, limit: int) -> Settings:
    return Settings(
        env="test",
        jwt_secret="test-secret-that-is-long-enough-for-tests",
        cors_origins="http://localhost:3000",
        model_dir=str(tmp_path / "models"),
        database_url=f"sqlite:///{tmp_path / 'rate-limit.db'}",
        rate_limit_enabled=True,
        demo_rate_limit_per_minute=limit,
        demo_rate_limit_window_seconds=60,
    )


def _client(tmp_path: Any, *, limit: int, agent_service: Any = None) -> TestClient:
    app = create_app(
        settings=_settings(tmp_path, limit=limit),
        user_repository=InMemoryUserRepository(),
        agent_service=agent_service,
    )
    return TestClient(app)


def _demo_headers(client: TestClient) -> dict[str, str]:
    token = client.post("/api/v1/auth/demo").json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_predict_rate_limits_demo_sessions(tmp_path: Any, tiny_model: Any) -> None:
    client = _client(tmp_path, limit=2)
    client.app.state.models = {
        target: (tiny_model, {"model_version": "test"}) for target in TARGETS
    }
    headers = _demo_headers(client)

    first = client.post("/api/v1/predict", json=_PREDICT_PAYLOAD, headers=headers)
    second = client.post("/api/v1/predict", json=_PREDICT_PAYLOAD, headers=headers)
    third = client.post("/api/v1/predict", json=_PREDICT_PAYLOAD, headers=headers)

    assert first.status_code == 200
    assert second.status_code == 200
    assert third.status_code == 429
    assert third.json()["detail"]["code"] == "RATE_LIMITED"
    assert third.headers["retry-after"]


def test_chat_rate_limits_demo_sessions(tmp_path: Any) -> None:
    client = _client(tmp_path, limit=1, agent_service=StubAgentService())
    headers = _demo_headers(client)
    payload = {"messages": [{"role": "user", "content": "Screen my flare."}]}

    first = client.post("/api/v1/chat", json=payload, headers=headers)
    second = client.post("/api/v1/chat", json=payload, headers=headers)

    assert first.status_code == 200
    assert second.status_code == 429
    assert second.json()["detail"]["code"] == "RATE_LIMITED"


def test_rate_limit_is_scoped_per_forwarded_ip(tmp_path: Any, tiny_model: Any) -> None:
    client = _client(tmp_path, limit=1)
    client.app.state.models = {
        target: (tiny_model, {"model_version": "test"}) for target in TARGETS
    }
    token = client.post("/api/v1/auth/demo").json()["access_token"]
    base_headers = {"Authorization": f"Bearer {token}"}

    first = client.post(
        "/api/v1/predict",
        json=_PREDICT_PAYLOAD,
        headers={**base_headers, "X-Forwarded-For": "203.0.113.10"},
    )
    other = client.post(
        "/api/v1/predict",
        json=_PREDICT_PAYLOAD,
        headers={**base_headers, "X-Forwarded-For": "203.0.113.11"},
    )
    repeat = client.post(
        "/api/v1/predict",
        json=_PREDICT_PAYLOAD,
        headers={**base_headers, "X-Forwarded-For": "203.0.113.10"},
    )

    assert first.status_code == 200
    assert other.status_code == 200
    assert repeat.status_code == 429


def test_non_demo_users_are_not_rate_limited(tmp_path: Any, tiny_model: Any) -> None:
    hasher = PasswordHasher()
    user = User(
        id="11111111-1111-1111-1111-111111111111",
        email="engineer@example.com",
        password_hash=hasher.hash("correct horse battery staple"),
        role="commercial",
        is_active=True,
    )
    repository = InMemoryUserRepository()
    repository.add(user)
    app = create_app(
        settings=_settings(tmp_path, limit=1),
        user_repository=repository,
    )
    app.state.models = {target: (tiny_model, {"model_version": "test"}) for target in TARGETS}
    client = TestClient(app)
    token = app.state.token_service.issue_access_token(
        user_id=user.id,
        email=user.email,
        role=user.role,
    )
    headers = {"Authorization": f"Bearer {token}"}

    for _ in range(3):
        response = client.post("/api/v1/predict", json=_PREDICT_PAYLOAD, headers=headers)
        assert response.status_code == 200
