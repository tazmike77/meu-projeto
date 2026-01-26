"""
Base Page - Classe base para todos os Page Objects.
Implementa o padrão Page Object Model (POM).
"""
from selenium.webdriver.remote.webdriver import WebDriver
from selenium.webdriver.remote.webelement import WebElement
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException
from typing import List, Tuple


class BasePage:
    """
    Classe base que fornece métodos comuns para todas as páginas.

    O Page Object Model (POM) é um padrão de design que:
    - Separa a lógica de teste da estrutura da página
    - Encapsula os elementos e ações de cada página
    - Facilita a manutenção quando a UI muda
    - Promove reutilização de código
    """

    def __init__(self, driver: WebDriver, timeout: int = 10):
        """
        Inicializa a página base.

        Args:
            driver: Instância do WebDriver
            timeout: Tempo máximo de espera para elementos (segundos)
        """
        self.driver = driver
        self.timeout = timeout
        self.wait = WebDriverWait(driver, timeout)

    def find_element(self, locator: Tuple[str, str]) -> WebElement:
        """
        Encontra um elemento com espera explícita.

        Args:
            locator: Tupla (By.XXX, "valor") para localizar o elemento

        Returns:
            WebElement encontrado

        Raises:
            TimeoutException: Se o elemento não for encontrado no tempo limite
        """
        return self.wait.until(EC.presence_of_element_located(locator))

    def find_elements(self, locator: Tuple[str, str]) -> List[WebElement]:
        """
        Encontra múltiplos elementos.

        Args:
            locator: Tupla (By.XXX, "valor") para localizar os elementos

        Returns:
            Lista de WebElements encontrados
        """
        return self.driver.find_elements(*locator)

    def click(self, locator: Tuple[str, str]) -> None:
        """
        Clica num elemento após esperar que seja clicável.

        Args:
            locator: Tupla (By.XXX, "valor") para localizar o elemento
        """
        element = self.wait.until(EC.element_to_be_clickable(locator))
        element.click()

    def type_text(self, locator: Tuple[str, str], text: str) -> None:
        """
        Digita texto num campo após limpá-lo.

        Args:
            locator: Tupla (By.XXX, "valor") para localizar o elemento
            text: Texto a ser digitado
        """
        element = self.find_element(locator)
        element.clear()
        element.send_keys(text)

    def get_text(self, locator: Tuple[str, str]) -> str:
        """
        Obtém o texto de um elemento.

        Args:
            locator: Tupla (By.XXX, "valor") para localizar o elemento

        Returns:
            Texto do elemento
        """
        return self.find_element(locator).text

    def is_element_visible(self, locator: Tuple[str, str]) -> bool:
        """
        Verifica se um elemento está visível.

        Args:
            locator: Tupla (By.XXX, "valor") para localizar o elemento

        Returns:
            True se visível, False caso contrário
        """
        try:
            self.wait.until(EC.visibility_of_element_located(locator))
            return True
        except TimeoutException:
            return False

    def is_element_present(self, locator: Tuple[str, str]) -> bool:
        """
        Verifica se um elemento está presente no DOM.

        Args:
            locator: Tupla (By.XXX, "valor") para localizar o elemento

        Returns:
            True se presente, False caso contrário
        """
        try:
            self.wait.until(EC.presence_of_element_located(locator))
            return True
        except TimeoutException:
            return False

    def wait_for_element_to_disappear(self, locator: Tuple[str, str]) -> bool:
        """
        Aguarda um elemento desaparecer.

        Args:
            locator: Tupla (By.XXX, "valor") para localizar o elemento

        Returns:
            True se desapareceu, False caso contrário
        """
        try:
            self.wait.until(EC.invisibility_of_element_located(locator))
            return True
        except TimeoutException:
            return False

    def get_current_url(self) -> str:
        """Retorna a URL atual."""
        return self.driver.current_url

    def get_title(self) -> str:
        """Retorna o título da página."""
        return self.driver.title

    def navigate_to(self, url: str) -> None:
        """
        Navega para uma URL.

        Args:
            url: URL de destino
        """
        self.driver.get(url)

    def refresh(self) -> None:
        """Recarrega a página atual."""
        self.driver.refresh()

    def take_screenshot(self, filename: str) -> None:
        """
        Captura screenshot da página.

        Args:
            filename: Nome do arquivo (incluir extensão .png)
        """
        self.driver.save_screenshot(filename)
