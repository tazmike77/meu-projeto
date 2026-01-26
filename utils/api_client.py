"""
HTTP client for API testing.
Encapsulates requests with common functionality.
"""
import requests
from typing import Any, Optional
from utils.config import Config


class APIClient:
    """
    Reusable HTTP client for API testing.
    Provides methods for GET, POST, PUT, DELETE with centralized configuration.
    """

    def __init__(self, base_url: Optional[str] = None):
        """
        Initializes the API client.

        Args:
            base_url: API base URL. If not provided, uses configuration.
        """
        self.config = Config()
        self.base_url = base_url or self.config.api_base_url
        self.session = requests.Session()
        self.timeout = self.config.api_timeout

        # Configure default headers
        self.session.headers.update({
            "Content-Type": "application/json",
            "Accept": "application/json"
        })

    def _build_url(self, endpoint: str) -> str:
        """Builds the complete URL."""
        endpoint = endpoint.lstrip("/")
        return f"{self.base_url.rstrip('/')}/{endpoint}"

    def get(
        self,
        endpoint: str,
        params: Optional[dict] = None,
        headers: Optional[dict] = None
    ) -> requests.Response:
        """
        Executes GET request.

        Args:
            endpoint: API endpoint
            params: Query string parameters
            headers: Additional headers

        Returns:
            Response object
        """
        url = self._build_url(endpoint)
        return self.session.get(
            url,
            params=params,
            headers=headers,
            timeout=self.timeout
        )

    def post(
        self,
        endpoint: str,
        data: Optional[dict] = None,
        json: Optional[dict] = None,
        headers: Optional[dict] = None
    ) -> requests.Response:
        """
        Executes POST request.

        Args:
            endpoint: API endpoint
            data: Form-encoded data
            json: JSON data
            headers: Additional headers

        Returns:
            Response object
        """
        url = self._build_url(endpoint)
        return self.session.post(
            url,
            data=data,
            json=json,
            headers=headers,
            timeout=self.timeout
        )

    def put(
        self,
        endpoint: str,
        data: Optional[dict] = None,
        json: Optional[dict] = None,
        headers: Optional[dict] = None
    ) -> requests.Response:
        """
        Executes PUT request.

        Args:
            endpoint: API endpoint
            data: Form-encoded data
            json: JSON data
            headers: Additional headers

        Returns:
            Response object
        """
        url = self._build_url(endpoint)
        return self.session.put(
            url,
            data=data,
            json=json,
            headers=headers,
            timeout=self.timeout
        )

    def delete(
        self,
        endpoint: str,
        headers: Optional[dict] = None
    ) -> requests.Response:
        """
        Executes DELETE request.

        Args:
            endpoint: API endpoint
            headers: Additional headers

        Returns:
            Response object
        """
        url = self._build_url(endpoint)
        return self.session.delete(
            url,
            headers=headers,
            timeout=self.timeout
        )

    def patch(
        self,
        endpoint: str,
        data: Optional[dict] = None,
        json: Optional[dict] = None,
        headers: Optional[dict] = None
    ) -> requests.Response:
        """
        Executes PATCH request.

        Args:
            endpoint: API endpoint
            data: Form-encoded data
            json: JSON data
            headers: Additional headers

        Returns:
            Response object
        """
        url = self._build_url(endpoint)
        return self.session.patch(
            url,
            data=data,
            json=json,
            headers=headers,
            timeout=self.timeout
        )
