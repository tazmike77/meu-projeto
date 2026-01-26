"""
Inventory Page - Page Object para a página de produtos.
Representa a página principal após login no SauceDemo.
"""
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver
from tests.frontend.pages.base_page import BasePage
from typing import List


class InventoryPage(BasePage):
    """
    Page Object para a página de inventário/produtos do SauceDemo.

    Esta página é exibida após um login bem-sucedido e contém
    a lista de produtos disponíveis.
    """

    # URL da página
    URL = "https://www.saucedemo.com/inventory.html"

    # Localizadores dos elementos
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
        Inicializa a página de inventário.

        Args:
            driver: Instância do WebDriver
            timeout: Tempo máximo de espera para elementos
        """
        super().__init__(driver, timeout)

    def is_inventory_page(self) -> bool:
        """
        Verifica se está na página de inventário.

        Returns:
            True se na página de inventário, False caso contrário
        """
        return self.is_element_visible(self.INVENTORY_LIST)

    def get_page_title(self) -> str:
        """
        Obtém o título da página.

        Returns:
            Texto do título
        """
        return self.get_text(self.PAGE_TITLE)

    def get_product_count(self) -> int:
        """
        Conta o número de produtos na página.

        Returns:
            Número de produtos
        """
        items = self.find_elements(self.INVENTORY_ITEM)
        return len(items)

    def get_product_names(self) -> List[str]:
        """
        Obtém os nomes de todos os produtos.

        Returns:
            Lista com os nomes dos produtos
        """
        elements = self.find_elements(self.ITEM_NAME)
        return [element.text for element in elements]

    def get_product_prices(self) -> List[str]:
        """
        Obtém os preços de todos os produtos.

        Returns:
            Lista com os preços dos produtos
        """
        elements = self.find_elements(self.ITEM_PRICE)
        return [element.text for element in elements]

    def add_first_product_to_cart(self) -> "InventoryPage":
        """
        Adiciona o primeiro produto ao carrinho.

        Returns:
            Self para encadeamento de métodos
        """
        self.click(self.ADD_TO_CART_BUTTON)
        return self

    def get_cart_count(self) -> int:
        """
        Obtém o número de itens no carrinho.

        Returns:
            Número de itens (0 se badge não visível)
        """
        if self.is_element_visible(self.SHOPPING_CART_BADGE):
            count_text = self.get_text(self.SHOPPING_CART_BADGE)
            return int(count_text)
        return 0

    def open_cart(self) -> None:
        """Abre o carrinho de compras."""
        self.click(self.SHOPPING_CART_LINK)

    def open_menu(self) -> "InventoryPage":
        """
        Abre o menu lateral.

        Returns:
            Self para encadeamento de métodos
        """
        self.click(self.BURGER_MENU)
        return self

    def logout(self) -> None:
        """Executa logout do sistema."""
        self.open_menu()
        # Aguardar animação do menu
        self.wait.until(
            lambda d: self.is_element_visible(self.LOGOUT_LINK)
        )
        self.click(self.LOGOUT_LINK)
