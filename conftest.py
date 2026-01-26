"""
Main conftest - Global fixtures for all tests.
"""
import pytest
import yaml
from pathlib import Path


def load_config():
    """Loads configurations from the YAML file."""
    config_path = Path(__file__).parent / "config" / "config.yaml"
    with open(config_path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)


@pytest.fixture(scope="session")
def config():
    """
    Fixture that provides project configurations.
    Session scope to load only once.
    """
    return load_config()


@pytest.fixture(scope="session")
def api_config(config):
    """Returns only API configurations."""
    return config.get("api", {})


@pytest.fixture(scope="session")
def frontend_config(config):
    """Returns only frontend configurations."""
    return config.get("frontend", {})


@pytest.fixture(scope="session")
def credentials(config):
    """Returns test credentials."""
    return config.get("credentials", {})
