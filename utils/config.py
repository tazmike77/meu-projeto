"""
Módulo de configuração do projeto.
Centraliza o acesso às configurações.
"""
import os
import yaml
from pathlib import Path
from typing import Any, Optional


class Config:
    """
    Classe singleton para gestão de configurações.
    Carrega configurações do YAML e permite override via variáveis de ambiente.
    """

    _instance: Optional["Config"] = None
    _config: dict = {}

    def __new__(cls) -> "Config":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._load_config()
        return cls._instance

    def _load_config(self) -> None:
        """Carrega as configurações do arquivo YAML."""
        config_path = Path(__file__).parent.parent / "config" / "config.yaml"

        if config_path.exists():
            with open(config_path, "r", encoding="utf-8") as f:
                self._config = yaml.safe_load(f) or {}

    def get(self, key: str, default: Any = None) -> Any:
        """
        Obtém um valor de configuração.
        Primeiro verifica variáveis de ambiente, depois o arquivo YAML.

        Args:
            key: Chave da configuração (suporta notação com ponto: "api.base_url")
            default: Valor padrão se não encontrado

        Returns:
            Valor da configuração
        """
        # Verificar variável de ambiente (converte pontos em underscores)
        env_key = key.upper().replace(".", "_")
        env_value = os.getenv(env_key)
        if env_value is not None:
            return env_value

        # Navegar pela configuração usando notação com ponto
        keys = key.split(".")
        value = self._config

        for k in keys:
            if isinstance(value, dict):
                value = value.get(k)
            else:
                return default

            if value is None:
                return default

        return value

    @property
    def api_base_url(self) -> str:
        """URL base da API."""
        return self.get("api.base_url", "")

    @property
    def api_timeout(self) -> int:
        """Timeout das requisições API."""
        return self.get("api.timeout", 30)

    @property
    def frontend_base_url(self) -> str:
        """URL base do frontend."""
        return self.get("frontend.base_url", "")

    @property
    def browser(self) -> str:
        """Browser para testes frontend."""
        return self.get("frontend.browser", "chrome")

    @property
    def headless(self) -> bool:
        """Executar browser em modo headless."""
        return self.get("frontend.headless", True)
