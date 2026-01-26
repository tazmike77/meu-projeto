"""
Conftest for Frontend tests.
Defines fixtures for Selenium WebDriver and Page Objects.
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

# Add root directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from tests.frontend.pages.login_page import LoginPage
from tests.frontend.pages.inventory_page import InventoryPage


@pytest.fixture(scope="function")
def driver(frontend_config):
    """
    Fixture that provides a WebDriver instance.

    Supports Chrome and Firefox, with headless mode option.
    The driver is automatically closed after each test.

    Args:
        frontend_config: Frontend configurations

    Yields:
        WebDriver: Configured browser instance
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
        raise ValueError(f"Browser '{browser}' not supported. Use 'chrome' or 'firefox'.")

    # Configure implicit waits
    implicit_wait = frontend_config.get("implicit_wait", 10)
    driver.implicitly_wait(implicit_wait)

    yield driver

    # Cleanup: close browser after test
    driver.quit()


@pytest.fixture
def login_page(driver):
    """
    Fixture that provides the login page.

    Args:
        driver: WebDriver fixture

    Returns:
        LoginPage: Login page instance
    """
    return LoginPage(driver)


@pytest.fixture
def inventory_page(driver):
    """
    Fixture that provides the inventory page.

    Args:
        driver: WebDriver fixture

    Returns:
        InventoryPage: Inventory page instance
    """
    return InventoryPage(driver)


@pytest.fixture
def logged_in_user(login_page, credentials):
    """
    Fixture that provides an already authenticated user.
    Navigates to the login page and performs automatic login.

    Args:
        login_page: LoginPage fixture
        credentials: Credentials from main conftest

    Returns:
        LoginPage: Page after login (for navigation)
    """
    login_page.open()
    login_page.login(
        username=credentials.get("username", "standard_user"),
        password=credentials.get("password", "secret_sauce")
    )
    return login_page
