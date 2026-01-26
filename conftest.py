"""
Conftest principal - Fixtures globais para todos os testes.
"""
import pytest
import yaml
from pathlib import Path


def load_config():
    """Carrega as configurações do arquivo YAML."""
    config_path = Path(__file__).parent / "config" / "config.yaml"
    with open(config_path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)


@pytest.fixture(scope="session")
def config():
    """
    Fixture que fornece as configurações do projeto.
    Escopo de sessão para carregar apenas uma vez.
    """
    return load_config()


@pytest.fixture(scope="session")
def api_config(config):
    """Retorna apenas as configurações de API."""
    return config.get("api", {})


@pytest.fixture(scope="session")
def frontend_config(config):
    """Retorna apenas as configurações de frontend."""
    return config.get("frontend", {})


@pytest.fixture(scope="session")
def credentials(config):
    """Retorna as credenciais de teste."""
    return config.get("credentials", {})
