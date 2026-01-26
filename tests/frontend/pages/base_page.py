"""
Base Page - Base class for all Page Objects.
Implements the Page Object Model (POM) pattern.
"""
from selenium.webdriver.remote.webdriver import WebDriver
from selenium.webdriver.remote.webelement import WebElement
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException
from typing import List, Tuple


class BasePage:
    """
    Base class that provides common methods for all pages.

    The Page Object Model (POM) is a design pattern that:
    - Separates test logic from page structure
    - Encapsulates the elements and actions of each page
    - Facilitates maintenance when the UI changes
    - Promotes code reuse
    """

    def __init__(self, driver: WebDriver, timeout: int = 10):
        """
        Initializes the base page.

        Args:
            driver: WebDriver instance
            timeout: Maximum wait time for elements (seconds)
        """
        self.driver = driver
        self.timeout = timeout
        self.wait = WebDriverWait(driver, timeout)

    def find_element(self, locator: Tuple[str, str]) -> WebElement:
        """
        Finds an element with explicit wait.

        Args:
            locator: Tuple (By.XXX, "value") to locate the element

        Returns:
            Found WebElement

        Raises:
            TimeoutException: If element is not found within timeout
        """
        return self.wait.until(EC.presence_of_element_located(locator))

    def find_elements(self, locator: Tuple[str, str]) -> List[WebElement]:
        """
        Finds multiple elements.

        Args:
            locator: Tuple (By.XXX, "value") to locate the elements

        Returns:
            List of found WebElements
        """
        return self.driver.find_elements(*locator)

    def click(self, locator: Tuple[str, str]) -> None:
        """
        Clicks an element after waiting for it to be clickable.

        Args:
            locator: Tuple (By.XXX, "value") to locate the element
        """
        element = self.wait.until(EC.element_to_be_clickable(locator))
        element.click()

    def type_text(self, locator: Tuple[str, str], text: str) -> None:
        """
        Types text into a field after clearing it.

        Args:
            locator: Tuple (By.XXX, "value") to locate the element
            text: Text to be typed
        """
        element = self.find_element(locator)
        element.clear()
        element.send_keys(text)

    def get_text(self, locator: Tuple[str, str]) -> str:
        """
        Gets the text of an element.

        Args:
            locator: Tuple (By.XXX, "value") to locate the element

        Returns:
            Element text
        """
        return self.find_element(locator).text

    def is_element_visible(self, locator: Tuple[str, str]) -> bool:
        """
        Checks if an element is visible.

        Args:
            locator: Tuple (By.XXX, "value") to locate the element

        Returns:
            True if visible, False otherwise
        """
        try:
            self.wait.until(EC.visibility_of_element_located(locator))
            return True
        except TimeoutException:
            return False

    def is_element_present(self, locator: Tuple[str, str]) -> bool:
        """
        Checks if an element is present in the DOM.

        Args:
            locator: Tuple (By.XXX, "value") to locate the element

        Returns:
            True if present, False otherwise
        """
        try:
            self.wait.until(EC.presence_of_element_located(locator))
            return True
        except TimeoutException:
            return False

    def wait_for_element_to_disappear(self, locator: Tuple[str, str]) -> bool:
        """
        Waits for an element to disappear.

        Args:
            locator: Tuple (By.XXX, "value") to locate the element

        Returns:
            True if disappeared, False otherwise
        """
        try:
            self.wait.until(EC.invisibility_of_element_located(locator))
            return True
        except TimeoutException:
            return False

    def get_current_url(self) -> str:
        """Returns the current URL."""
        return self.driver.current_url

    def get_title(self) -> str:
        """Returns the page title."""
        return self.driver.title

    def navigate_to(self, url: str) -> None:
        """
        Navigates to a URL.

        Args:
            url: Destination URL
        """
        self.driver.get(url)

    def refresh(self) -> None:
        """Reloads the current page."""
        self.driver.refresh()

    def take_screenshot(self, filename: str) -> None:
        """
        Captures a screenshot of the page.

        Args:
            filename: File name (include .png extension)
        """
        self.driver.save_screenshot(filename)
