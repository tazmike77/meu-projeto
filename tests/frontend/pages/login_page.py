"""
Login Page - Page Object para a página de login.
Exemplo usando o site SauceDemo.
"""
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver
from tests.frontend.pages.base_page import BasePage


class LoginPage(BasePage):
    """
    Page Object para a página de login do SauceDemo.

    Esta classe encapsula todos os elementos e ações da página de login,
    seguindo o padrão Page Object Model.
    """

    # URL da página
    URL = "https://www.saucedemo.com"

    # Localizadores dos elementos (By.XXX, "valor")
    # Usar constantes facilita a manutenção quando os seletores mudam
    USERNAME_INPUT = (By.ID, "user-name")
    PASSWORD_INPUT = (By.ID, "password")
    LOGIN_BUTTON = (By.ID, "login-button")
    ERROR_MESSAGE = (By.CSS_SELECTOR, "[data-test='error']")
    ERROR_BUTTON = (By.CLASS_NAME, "error-button")

    def __init__(self, driver: WebDriver, timeout: int = 10):
        """
        Inicializa a página de login.

        Args:
            driver: Instância do WebDriver
            timeout: Tempo máximo de espera para elementos
        """
        super().__init__(driver, timeout)

    def open(self) -> "LoginPage":
        """
        Abre a página de login.

        Returns:
            Self para encadeamento de métodos
        """
        self.navigate_to(self.URL)
        return self

    def enter_username(self, username: str) -> "LoginPage":
        """
        Preenche o campo de username.

        Args:
            username: Nome de utilizador

        Returns:
            Self para encadeamento de métodos
        """
        self.type_text(self.USERNAME_INPUT, username)
        return self

    def enter_password(self, password: str) -> "LoginPage":
        """
        Preenche o campo de password.

        Args:
            password: Palavra-passe

        Returns:
            Self para encadeamento de métodos
        """
        self.type_text(self.PASSWORD_INPUT, password)
        return self

    def click_login(self) -> None:
        """Clica no botão de login."""
        self.click(self.LOGIN_BUTTON)

    def login(self, username: str, password: str) -> None:
        """
        Executa o fluxo completo de login.

        Args:
            username: Nome de utilizador
            password: Palavra-passe
        """
        self.enter_username(username)
        self.enter_password(password)
        self.click_login()

    def get_error_message(self) -> str:
        """
        Obtém a mensagem de erro exibida.

        Returns:
            Texto da mensagem de erro
        """
        return self.get_text(self.ERROR_MESSAGE)

    def is_error_displayed(self) -> bool:
        """
        Verifica se há mensagem de erro visível.

        Returns:
            True se erro visível, False caso contrário
        """
        return self.is_element_visible(self.ERROR_MESSAGE)

    def close_error(self) -> "LoginPage":
        """
        Fecha a mensagem de erro.

        Returns:
            Self para encadeamento de métodos
        """
        if self.is_error_displayed():
            self.click(self.ERROR_BUTTON)
        return self

    def is_login_page(self) -> bool:
        """
        Verifica se está na página de login.

        Returns:
            True se na página de login, False caso contrário
        """
        return self.is_element_visible(self.LOGIN_BUTTON)
