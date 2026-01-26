"""
Conftest para testes de Frontend.
Define fixtures para Selenium WebDriver e Page Objects.
"""
import pytest
import sys
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.chrome.service import Service as ChromeService
from selenium.webdriver.firefox.service import Service as FirefoxService
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.firefox.options import Options as FirefoxOptions
from webdriver_manager.chrome import ChromeDriverManager
from webdriver_manager.firefox import GeckoDriverManager

# Adicionar o diretório raiz ao path para imports
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from tests.frontend.pages.login_page import LoginPage
from tests.frontend.pages.inventory_page import InventoryPage


@pytest.fixture(scope="function")
def driver(frontend_config):
    """
    Fixture que fornece uma instância do WebDriver.

    Suporta Chrome e Firefox, com opção de modo headless.
    O driver é encerrado automaticamente após cada teste.

    Args:
        frontend_config: Configurações de frontend

    Yields:
        WebDriver: Instância configurada do browser
    """
    browser = frontend_config.get("browser", "chrome").lower()
    headless = frontend_config.get("headless", True)
    window_size = frontend_config.get("window_size", {"width": 1920, "height": 1080})

    if browser == "chrome":
        options = ChromeOptions()
        if headless:
            options.add_argument("--headless=new")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument(f"--window-size={window_size['width']},{window_size['height']}")

        service = ChromeService(ChromeDriverManager().install())
        driver = webdriver.Chrome(service=service, options=options)

    elif browser == "firefox":
        options = FirefoxOptions()
        if headless:
            options.add_argument("--headless")

        service = FirefoxService(GeckoDriverManager().install())
        driver = webdriver.Firefox(service=service, options=options)
        driver.set_window_size(window_size["width"], window_size["height"])

    else:
        raise ValueError(f"Browser '{browser}' não suportado. Use 'chrome' ou 'firefox'.")

    # Configurar waits implícitos
    implicit_wait = frontend_config.get("implicit_wait", 10)
    driver.implicitly_wait(implicit_wait)

    yield driver

    # Cleanup: fechar o browser após o teste
    driver.quit()


@pytest.fixture
def login_page(driver):
    """
    Fixture que fornece a página de login.

    Args:
        driver: WebDriver fixture

    Returns:
        LoginPage: Instância da página de login
    """
    return LoginPage(driver)


@pytest.fixture
def inventory_page(driver):
    """
    Fixture que fornece a página de inventário.

    Args:
        driver: WebDriver fixture

    Returns:
        InventoryPage: Instância da página de inventário
    """
    return InventoryPage(driver)


@pytest.fixture
def logged_in_user(login_page, credentials):
    """
    Fixture que fornece um utilizador já autenticado.
    Navega para a página de login e faz login automático.

    Args:
        login_page: LoginPage fixture
        credentials: Credenciais do conftest principal

    Returns:
        LoginPage: Página após login (para navegação)
    """
    login_page.open()
    login_page.login(
        username=credentials.get("username", "standard_user"),
        password=credentials.get("password", "secret_sauce")
    )
    return login_page
