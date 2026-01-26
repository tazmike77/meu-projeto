"""
Frontend tests for the Inventory page.
Demonstrates tests after authentication using fixtures.
"""
import pytest


@pytest.mark.frontend
class TestInventory:
    """Tests for the inventory/products page."""

    @pytest.mark.smoke
    def test_inventory_page_loads_after_login(self, logged_in_user, inventory_page):
        """
        Test: Inventory page loads after login.
        Verifies that user is redirected correctly.
        """
        assert inventory_page.is_inventory_page()
        assert "Products" in inventory_page.get_page_title()

    def test_products_are_displayed(self, logged_in_user, inventory_page):
        """
        Test: Products are displayed on the page.
        Verifies that products are listed.
        """
        product_count = inventory_page.get_product_count()

        assert product_count > 0, "No products found on page"

    def test_product_count(self, logged_in_user, inventory_page):
        """
        Test: Correct number of products.
        SauceDemo has 6 products by default.
        """
        product_count = inventory_page.get_product_count()

        assert product_count == 6, f"Expected 6 products, found {product_count}"

    def test_product_names_not_empty(self, logged_in_user, inventory_page):
        """
        Test: Product names are not empty.
        Verifies data integrity.
        """
        product_names = inventory_page.get_product_names()

        assert len(product_names) > 0, "No product names found"
        for name in product_names:
            assert name.strip(), "Found product with empty name"

    def test_product_prices_format(self, logged_in_user, inventory_page):
        """
        Test: Prices are in correct format.
        Verifies that prices start with $.
        """
        prices = inventory_page.get_product_prices()

        for price in prices:
            assert price.startswith("$"), f"Price '{price}' is not in expected format"

    def test_add_product_to_cart(self, logged_in_user, inventory_page):
        """
        Test: Add product to cart.
        Verifies that cart counter is updated.
        """
        initial_count = inventory_page.get_cart_count()
        inventory_page.add_first_product_to_cart()
        new_count = inventory_page.get_cart_count()

        assert new_count == initial_count + 1, "Product was not added to cart"

    def test_cart_badge_appears_after_adding_product(self, logged_in_user, inventory_page):
        """
        Test: Cart badge appears after adding product.
        Verifies visual feedback.
        """
        # Initially cart is empty
        assert inventory_page.get_cart_count() == 0

        inventory_page.add_first_product_to_cart()

        # After adding, should show "1"
        assert inventory_page.get_cart_count() == 1

    @pytest.mark.regression
    def test_logout_functionality(self, logged_in_user, inventory_page, login_page):
        """
        Test: Logout functionality.
        Verifies that user is logged out correctly.
        """
        # Verify logged in
        assert inventory_page.is_inventory_page()

        # Logout
        inventory_page.logout()

        # Should return to login page
        assert login_page.is_login_page()


@pytest.mark.frontend
class TestInventoryNavigation:
    """Navigation tests for inventory page."""

    def test_url_after_login(self, logged_in_user, inventory_page):
        """
        Test: Correct URL after login.
        Verifies that URL contains 'inventory'.
        """
        current_url = inventory_page.get_current_url()

        assert "inventory.html" in current_url

    def test_page_title(self, logged_in_user, inventory_page):
        """
        Test: Page title.
        Verifies browser title.
        """
        title = inventory_page.get_title()

        assert "Swag Labs" in title
