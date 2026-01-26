"""
Inventory Page - Page Object for the products page.
Represents the main page after login in SauceDemo.
"""
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver
from tests.frontend.pages.base_page import BasePage
from typing import List


class InventoryPage(BasePage):
    """
    Page Object for the SauceDemo inventory/products page.

    This page is displayed after a successful login and contains
    the list of available products.
    """

    # Page URL
    URL = "https://www.saucedemo.com/inventory.html"

    # Element locators
    PAGE_TITLE = (By.CLASS_NAME, "title")
    INVENTORY_LIST = (By.CLASS_NAME, "inventory_list")
    INVENTORY_ITEM = (By.CLASS_NAME, "inventory_item")
    ITEM_NAME = (By.CLASS_NAME, "inventory_item_name")
    ITEM_PRICE = (By.CLASS_NAME, "inventory_item_price")
    ADD_TO_CART_BUTTON = (By.CSS_SELECTOR, "button[data-test^='add-to-cart']")
    REMOVE_BUTTON = (By.CSS_SELECTOR, "button[data-test^='remove']")
    SHOPPING_CART_BADGE = (By.CLASS_NAME, "shopping_cart_badge")
    SHOPPING_CART_LINK = (By.CLASS_NAME, "shopping_cart_link")
    BURGER_MENU = (By.ID, "react-burger-menu-btn")
    LOGOUT_LINK = (By.ID, "logout_sidebar_link")
    SORT_DROPDOWN = (By.CLASS_NAME, "product_sort_container")

    def __init__(self, driver: WebDriver, timeout: int = 10):
        """
        Initializes the inventory page.

        Args:
            driver: WebDriver instance
            timeout: Maximum wait time for elements
        """
        super().__init__(driver, timeout)

    def is_inventory_page(self) -> bool:
        """
        Checks if on the inventory page.

        Returns:
            True if on inventory page, False otherwise
        """
        return self.is_element_visible(self.INVENTORY_LIST)

    def get_page_title(self) -> str:
        """
        Gets the page title.

        Returns:
            Title text
        """
        return self.get_text(self.PAGE_TITLE)

    def get_product_count(self) -> int:
        """
        Counts the number of products on the page.

        Returns:
            Number of products
        """
        items = self.find_elements(self.INVENTORY_ITEM)
        return len(items)

    def get_product_names(self) -> List[str]:
        """
        Gets the names of all products.

        Returns:
            List with product names
        """
        elements = self.find_elements(self.ITEM_NAME)
        return [element.text for element in elements]

    def get_product_prices(self) -> List[str]:
        """
        Gets the prices of all products.

        Returns:
            List with product prices
        """
        elements = self.find_elements(self.ITEM_PRICE)
        return [element.text for element in elements]

    def add_first_product_to_cart(self) -> "InventoryPage":
        """
        Adds the first product to the cart.

        Returns:
            Self for method chaining
        """
        self.click(self.ADD_TO_CART_BUTTON)
        return self

    def get_cart_count(self) -> int:
        """
        Gets the number of items in the cart.

        Returns:
            Number of items (0 if badge not visible)
        """
        if self.is_element_visible(self.SHOPPING_CART_BADGE):
            count_text = self.get_text(self.SHOPPING_CART_BADGE)
            return int(count_text)
        return 0

    def open_cart(self) -> None:
        """Opens the shopping cart."""
        self.click(self.SHOPPING_CART_LINK)

    def open_menu(self) -> "InventoryPage":
        """
        Opens the side menu.

        Returns:
            Self for method chaining
        """
        self.click(self.BURGER_MENU)
        return self

    def logout(self) -> None:
        """Logs out of the system."""
        self.open_menu()
        # Wait for menu animation
        self.wait.until(
            lambda d: self.is_element_visible(self.LOGOUT_LINK)
        )
        self.click(self.LOGOUT_LINK)
