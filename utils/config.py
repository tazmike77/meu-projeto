"""
Project configuration module.
Centralizes access to configurations.
"""
import os
import yaml
from pathlib import Path
from typing import Any, Optional


class Config:
    """
    Singleton class for configuration management.
    Loads configurations from YAML and allows override via environment variables.
    """

    _instance: Optional["Config"] = None
    _config: dict = {}

    def __new__(cls) -> "Config":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._load_config()
        return cls._instance

    def _load_config(self) -> None:
        """Loads configurations from the YAML file."""
        config_path = Path(__file__).parent.parent / "config" / "config.yaml"

        if config_path.exists():
            with open(config_path, "r", encoding="utf-8") as f:
                self._config = yaml.safe_load(f) or {}

    def get(self, key: str, default: Any = None) -> Any:
        """
        Gets a configuration value.
        First checks environment variables, then the YAML file.

        Args:
            key: Configuration key (supports dot notation: "api.base_url")
            default: Default value if not found

        Returns:
            Configuration value
        """
        # Check environment variable (converts dots to underscores)
        env_key = key.upper().replace(".", "_")
        env_value = os.getenv(env_key)
        if env_value is not None:
            return env_value

        # Navigate configuration using dot notation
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
        """API base URL."""
        return self.get("api.base_url", "")

    @property
    def api_timeout(self) -> int:
        """API request timeout."""
        return self.get("api.timeout", 30)

    @property
    def frontend_base_url(self) -> str:
        """Frontend base URL."""
        return self.get("frontend.base_url", "")

    @property
    def browser(self) -> str:
        """Browser for frontend tests."""
        return self.get("frontend.browser", "chrome")

    @property
    def headless(self) -> bool:
        """Run browser in headless mode."""
        return self.get("frontend.headless", True)
