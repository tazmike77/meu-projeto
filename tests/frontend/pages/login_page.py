"""
Login Page - Page Object for the login page.
Example using the SauceDemo website.
"""
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver
from tests.frontend.pages.base_page import BasePage


class LoginPage(BasePage):
    """
    Page Object for the SauceDemo login page.

    This class encapsulates all elements and actions of the login page,
    following the Page Object Model pattern.
    """

    # Page URL
    URL = "https://www.saucedemo.com"

    # Element locators (By.XXX, "value")
    # Using constants facilitates maintenance when selectors change
    USERNAME_INPUT = (By.ID, "user-name")
    PASSWORD_INPUT = (By.ID, "password")
    LOGIN_BUTTON = (By.ID, "login-button")
    ERROR_MESSAGE = (By.CSS_SELECTOR, "[data-test='error']")
    ERROR_BUTTON = (By.CLASS_NAME, "error-button")

    def __init__(self, driver: WebDriver, timeout: int = 10):
        """
        Initializes the login page.

        Args:
            driver: WebDriver instance
            timeout: Maximum wait time for elements
        """
        super().__init__(driver, timeout)

    def open(self) -> "LoginPage":
        """
        Opens the login page.

        Returns:
            Self for method chaining
        """
        self.navigate_to(self.URL)
        return self

    def enter_username(self, username: str) -> "LoginPage":
        """
        Fills the username field.

        Args:
            username: Username

        Returns:
            Self for method chaining
        """
        self.type_text(self.USERNAME_INPUT, username)
        return self

    def enter_password(self, password: str) -> "LoginPage":
        """
        Fills the password field.

        Args:
            password: Password

        Returns:
            Self for method chaining
        """
        self.type_text(self.PASSWORD_INPUT, password)
        return self

    def click_login(self) -> None:
        """Clicks the login button."""
        self.click(self.LOGIN_BUTTON)

    def login(self, username: str, password: str) -> None:
        """
        Executes the complete login flow.

        Args:
            username: Username
            password: Password
        """
        self.enter_username(username)
        self.enter_password(password)
        self.click_login()

    def get_error_message(self) -> str:
        """
        Gets the displayed error message.

        Returns:
            Error message text
        """
        return self.get_text(self.ERROR_MESSAGE)

    def is_error_displayed(self) -> bool:
        """
        Checks if there is a visible error message.

        Returns:
            True if error visible, False otherwise
        """
        return self.is_element_visible(self.ERROR_MESSAGE)

    def close_error(self) -> "LoginPage":
        """
        Closes the error message.

        Returns:
            Self for method chaining
        """
        if self.is_error_displayed():
            self.click(self.ERROR_BUTTON)
        return self

    def is_login_page(self) -> bool:
        """
        Checks if on the login page.

        Returns:
            True if on login page, False otherwise
        """
        return self.is_element_visible(self.LOGIN_BUTTON)
