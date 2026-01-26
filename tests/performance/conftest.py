"""
Conftest for Performance Tests.
Defines fixtures for performance and load testing.
"""
import sys
from pathlib import Path

# Add root directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

import pytest
import requests
from utils.api_client import APIClient


@pytest.fixture(scope="module")
def api_client():
    """Fixture that provides a configured API client."""
    return APIClient()


@pytest.fixture(scope="module")
def session():
    """
    Fixture that provides a requests session for performance tests.
    Uses connection pooling for better performance.
    """
    session = requests.Session()
    adapter = requests.adapters.HTTPAdapter(
        pool_connections=10,
        pool_maxsize=100,
        max_retries=3
    )
    session.mount("http://", adapter)
    session.mount("https://", adapter)
    return session


@pytest.fixture
def base_url():
    """Base URL for API tests."""
    return "https://jsonplaceholder.typicode.com"


@pytest.fixture
def performance_thresholds():
    """
    Performance thresholds for tests.
    Adjust these values based on your requirements.
    """
    return {
        "response_time_p95": 2.0,      # 95th percentile response time (seconds)
        "response_time_p99": 5.0,      # 99th percentile response time (seconds)
        "response_time_avg": 1.0,      # Average response time (seconds)
        "response_time_max": 10.0,     # Maximum response time (seconds)
        "min_throughput": 10,          # Minimum requests per second
        "error_rate_max": 0.01,        # Maximum error rate (1%)
    }
