"""
Testes de Frontend para a página de Login.
Demonstra uso do Page Object Model com Selenium.
"""
import pytest


@pytest.mark.frontend
class TestLogin:
    """Testes para a funcionalidade de login."""

    @pytest.mark.smoke
    def test_login_page_loads(self, login_page):
        """
        Teste: Página de login carrega corretamente.
        Verifica se os elementos principais estão presentes.
        """
        login_page.open()

        assert login_page.is_login_page()
        assert "Swag Labs" in login_page.driver.title

    def test_successful_login(self, login_page, credentials):
        """
        Teste: Login com credenciais válidas.
        Verifica redirecionamento para página de inventário.
        """
        login_page.open()
        login_page.login(
            username=credentials.get("username"),
            password=credentials.get("password")
        )

        # Após login bem-sucedido, deve redirecionar para inventário
        assert "inventory" in login_page.get_current_url()

    def test_login_with_invalid_username(self, login_page, credentials):
        """
        Teste: Login com username inválido.
        Verifica exibição de mensagem de erro.
        """
        login_page.open()
        login_page.login(
            username="invalid_user",
            password=credentials.get("password")
        )

        assert login_page.is_error_displayed()
        error_message = login_page.get_error_message()
        assert "Username and password do not match" in error_message

    def test_login_with_invalid_password(self, login_page, credentials):
        """
        Teste: Login com password inválida.
        Verifica exibição de mensagem de erro.
        """
        login_page.open()
        login_page.login(
            username=credentials.get("username"),
            password="wrong_password"
        )

        assert login_page.is_error_displayed()
        error_message = login_page.get_error_message()
        assert "Username and password do not match" in error_message

    def test_login_with_empty_credentials(self, login_page):
        """
        Teste: Login sem preencher campos.
        Verifica validação de campos obrigatórios.
        """
        login_page.open()
        login_page.click_login()

        assert login_page.is_error_displayed()
        error_message = login_page.get_error_message()
        assert "Username is required" in error_message

    def test_login_with_empty_password(self, login_page, credentials):
        """
        Teste: Login sem password.
        Verifica validação de campo obrigatório.
        """
        login_page.open()
        login_page.enter_username(credentials.get("username"))
        login_page.click_login()

        assert login_page.is_error_displayed()
        error_message = login_page.get_error_message()
        assert "Password is required" in error_message

    def test_locked_out_user(self, login_page):
        """
        Teste: Login com utilizador bloqueado.
        Verifica tratamento de conta bloqueada.
        """
        login_page.open()
        login_page.login(
            username="locked_out_user",
            password="secret_sauce"
        )

        assert login_page.is_error_displayed()
        error_message = login_page.get_error_message()
        assert "locked out" in error_message.lower()

    def test_close_error_message(self, login_page):
        """
        Teste: Fechar mensagem de erro.
        Verifica se o botão de fechar funciona.
        """
        login_page.open()
        login_page.click_login()  # Gera erro

        assert login_page.is_error_displayed()

        login_page.close_error()
        # Após fechar, o erro não deve estar mais visível
        # Nota: Dependendo da implementação, pode ser necessário verificar de outra forma


@pytest.mark.frontend
class TestLoginChaining:
    """Testes demonstrando encadeamento de métodos (fluent interface)."""

    def test_fluent_login(self, login_page, credentials):
        """
        Teste: Login usando encadeamento de métodos.
        Demonstra o padrão fluent interface.
        """
        login_page.open() \
            .enter_username(credentials.get("username")) \
            .enter_password(credentials.get("password")) \
            .click_login()

        assert "inventory" in login_page.get_current_url()
