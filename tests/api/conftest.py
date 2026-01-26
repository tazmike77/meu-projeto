"""
Conftest for API tests.
Defines specific fixtures for API tests.
"""
import pytest
import sys
from pathlib import Path

# Add root directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from utils.api_client import APIClient


@pytest.fixture(scope="module")
def api_client(api_config):
    """
    Fixture that provides a configured API client.

    Args:
        api_config: API configurations from main conftest

    Returns:
        APIClient instance
    """
    base_url = api_config.get("base_url", "https://jsonplaceholder.typicode.com")
    return APIClient(base_url=base_url)


@pytest.fixture
def sample_user():
    """Fixture that provides sample user data."""
    return {
        "name": "John Smith",
        "username": "johnsmith",
        "email": "john.smith@example.com",
        "phone": "123-456-7890",
        "website": "johnsmith.com"
    }


@pytest.fixture
def sample_post():
    """Fixture that provides sample post data."""
    return {
        "title": "Test Post Title",
        "body": "This is the test post content.",
        "userId": 1
    }
