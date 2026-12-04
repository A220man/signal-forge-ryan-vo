"""Tests for OIDC Keycloak realm configuration endpoint."""

import pytest
from fastapi.testclient import TestClient
from app.main import create_app


@pytest.fixture
def app():
    return create_app()


@pytest.fixture
async def client(app):
    from httpx import ASGITransport, AsyncClient
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


class TestOIDCRealm:
    """Tests for OIDC Keycloak realm configuration endpoint."""

    def test_realm_endpoint_returns_config(self, client: TestClient):
        """The /api/oidc/realm endpoint returns the Keycloak realm configuration."""
        response = client.get("/api/oidc/realm")
        assert response.status_code == 200
        data = response.json()
        assert "realm" in data
        assert data["realm"] == "signal-forge-realm"
        assert data["enabled"] is True
        assert "displayName" in data
        assert "frontendUrl" in data

    def test_realm_endpoint_json_valid(self, client: TestClient):
        """The /api/oidc/realm endpoint returns valid JSON."""
        response = client.get("/api/oidc/realm")
        assert response.status_code == 200
        # Verify it's valid JSON (already ensured by status 200 + json parsing)
        data = response.json()
        assert isinstance(data, dict)
        assert len(data) > 0
