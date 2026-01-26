"""
Conftest para testes de API.
Define fixtures específicas para testes de API.
"""
import pytest
import sys
from pathlib import Path

# Adicionar o diretório raiz ao path para imports
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from utils.api_client import APIClient


@pytest.fixture(scope="module")
def api_client(api_config):
    """
    Fixture que fornece um cliente API configurado.

    Args:
        api_config: Configurações de API do conftest principal

    Returns:
        Instância do APIClient
    """
    base_url = api_config.get("base_url", "https://jsonplaceholder.typicode.com")
    return APIClient(base_url=base_url)


@pytest.fixture
def sample_user():
    """Fixture que fornece dados de um utilizador de exemplo."""
    return {
        "name": "João Silva",
        "username": "joaosilva",
        "email": "joao.silva@example.com",
        "phone": "123-456-7890",
        "website": "joaosilva.com"
    }


@pytest.fixture
def sample_post():
    """Fixture que fornece dados de um post de exemplo."""
    return {
        "title": "Título do Post de Teste",
        "body": "Este é o conteúdo do post de teste.",
        "userId": 1
    }
