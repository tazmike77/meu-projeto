"""
Testes de Frontend para a página de Inventário.
Demonstra testes após autenticação usando fixtures.
"""
import pytest


@pytest.mark.frontend
class TestInventory:
    """Testes para a página de inventário/produtos."""

    @pytest.mark.smoke
    def test_inventory_page_loads_after_login(self, logged_in_user, inventory_page):
        """
        Teste: Página de inventário carrega após login.
        Verifica se o utilizador é redirecionado corretamente.
        """
        assert inventory_page.is_inventory_page()
        assert "Products" in inventory_page.get_page_title()

    def test_products_are_displayed(self, logged_in_user, inventory_page):
        """
        Teste: Produtos são exibidos na página.
        Verifica se há produtos listados.
        """
        product_count = inventory_page.get_product_count()

        assert product_count > 0, "Nenhum produto encontrado na página"

    def test_product_count(self, logged_in_user, inventory_page):
        """
        Teste: Número correto de produtos.
        SauceDemo tem 6 produtos por padrão.
        """
        product_count = inventory_page.get_product_count()

        assert product_count == 6, f"Esperado 6 produtos, encontrado {product_count}"

    def test_product_names_not_empty(self, logged_in_user, inventory_page):
        """
        Teste: Nomes dos produtos não estão vazios.
        Verifica integridade dos dados exibidos.
        """
        product_names = inventory_page.get_product_names()

        assert len(product_names) > 0, "Nenhum nome de produto encontrado"
        for name in product_names:
            assert name.strip(), "Encontrado produto com nome vazio"

    def test_product_prices_format(self, logged_in_user, inventory_page):
        """
        Teste: Preços estão no formato correto.
        Verifica se os preços começam com $.
        """
        prices = inventory_page.get_product_prices()

        for price in prices:
            assert price.startswith("$"), f"Preço '{price}' não está no formato esperado"

    def test_add_product_to_cart(self, logged_in_user, inventory_page):
        """
        Teste: Adicionar produto ao carrinho.
        Verifica se o contador do carrinho é atualizado.
        """
        initial_count = inventory_page.get_cart_count()
        inventory_page.add_first_product_to_cart()
        new_count = inventory_page.get_cart_count()

        assert new_count == initial_count + 1, "Produto não foi adicionado ao carrinho"

    def test_cart_badge_appears_after_adding_product(self, logged_in_user, inventory_page):
        """
        Teste: Badge do carrinho aparece após adicionar produto.
        Verifica feedback visual.
        """
        # Inicialmente o carrinho está vazio
        assert inventory_page.get_cart_count() == 0

        inventory_page.add_first_product_to_cart()

        # Após adicionar, deve mostrar "1"
        assert inventory_page.get_cart_count() == 1

    @pytest.mark.regression
    def test_logout_functionality(self, logged_in_user, inventory_page, login_page):
        """
        Teste: Funcionalidade de logout.
        Verifica se o utilizador é desconectado corretamente.
        """
        # Verificar que está logado
        assert inventory_page.is_inventory_page()

        # Fazer logout
        inventory_page.logout()

        # Deve voltar para a página de login
        assert login_page.is_login_page()


@pytest.mark.frontend
class TestInventoryNavigation:
    """Testes de navegação na página de inventário."""

    def test_url_after_login(self, logged_in_user, inventory_page):
        """
        Teste: URL correta após login.
        Verifica se a URL contém 'inventory'.
        """
        current_url = inventory_page.get_current_url()

        assert "inventory.html" in current_url

    def test_page_title(self, logged_in_user, inventory_page):
        """
        Teste: Título da página.
        Verifica o título do browser.
        """
        title = inventory_page.get_title()

        assert "Swag Labs" in title
