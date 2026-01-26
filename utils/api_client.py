"""
Cliente HTTP para testes de API.
Encapsula requests com funcionalidades comuns.
"""
import requests
from typing import Any, Optional
from utils.config import Config


class APIClient:
    """
    Cliente HTTP reutilizável para testes de API.
    Fornece métodos para GET, POST, PUT, DELETE com configuração centralizada.
    """

    def __init__(self, base_url: Optional[str] = None):
        """
        Inicializa o cliente API.

        Args:
            base_url: URL base da API. Se não fornecido, usa a configuração.
        """
        self.config = Config()
        self.base_url = base_url or self.config.api_base_url
        self.session = requests.Session()
        self.timeout = self.config.api_timeout

        # Configurar headers padrão
        self.session.headers.update({
            "Content-Type": "application/json",
            "Accept": "application/json"
        })

    def _build_url(self, endpoint: str) -> str:
        """Constrói a URL completa."""
        endpoint = endpoint.lstrip("/")
        return f"{self.base_url.rstrip('/')}/{endpoint}"

    def get(
        self,
        endpoint: str,
        params: Optional[dict] = None,
        headers: Optional[dict] = None
    ) -> requests.Response:
        """
        Executa requisição GET.

        Args:
            endpoint: Endpoint da API
            params: Parâmetros de query string
            headers: Headers adicionais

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
        Executa requisição POST.

        Args:
            endpoint: Endpoint da API
            data: Dados form-encoded
            json: Dados JSON
            headers: Headers adicionais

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
        Executa requisição PUT.

        Args:
            endpoint: Endpoint da API
            data: Dados form-encoded
            json: Dados JSON
            headers: Headers adicionais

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
        Executa requisição DELETE.

        Args:
            endpoint: Endpoint da API
            headers: Headers adicionais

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
        Executa requisição PATCH.

        Args:
            endpoint: Endpoint da API
            data: Dados form-encoded
            json: Dados JSON
            headers: Headers adicionais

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
