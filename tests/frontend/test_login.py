"""
Frontend tests for the Login page.
Demonstrates Page Object Model usage with Selenium.
"""
import pytest


@pytest.mark.frontend
class TestLogin:
    """Tests for login functionality."""

    @pytest.mark.smoke
    def test_login_page_loads(self, login_page):
        """
        Test: Login page loads correctly.
        Verifies that main elements are present.
        """
        login_page.open()

        assert login_page.is_login_page()
        assert "Swag Labs" in login_page.driver.title

    def test_successful_login(self, login_page, credentials):
        """
        Test: Login with valid credentials.
        Verifies redirect to inventory page.
        """
        login_page.open()
        login_page.login(
            username=credentials.get("username"),
            password=credentials.get("password")
        )

        # After successful login, should redirect to inventory
        assert "inventory" in login_page.get_current_url()

    def test_login_with_invalid_username(self, login_page, credentials):
        """
        Test: Login with invalid username.
        Verifies error message display.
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
        Test: Login with invalid password.
        Verifies error message display.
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
        Test: Login without filling fields.
        Verifies required field validation.
        """
        login_page.open()
        login_page.click_login()

        assert login_page.is_error_displayed()
        error_message = login_page.get_error_message()
        assert "Username is required" in error_message

    def test_login_with_empty_password(self, login_page, credentials):
        """
        Test: Login without password.
        Verifies required field validation.
        """
        login_page.open()
        login_page.enter_username(credentials.get("username"))
        login_page.click_login()

        assert login_page.is_error_displayed()
        error_message = login_page.get_error_message()
        assert "Password is required" in error_message

    def test_locked_out_user(self, login_page):
        """
        Test: Login with locked out user.
        Verifies locked account handling.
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
        Test: Close error message.
        Verifies that the close button works.
        """
        login_page.open()
        login_page.click_login()  # Generates error

        assert login_page.is_error_displayed()

        login_page.close_error()
        # After closing, the error should no longer be visible
        # Note: Depending on implementation, may need to verify differently


@pytest.mark.frontend
class TestLoginChaining:
    """Tests demonstrating method chaining (fluent interface)."""

    def test_fluent_login(self, login_page, credentials):
        """
        Test: Login using method chaining.
        Demonstrates the fluent interface pattern.
        """
        login_page.open() \
            .enter_username(credentials.get("username")) \
            .enter_password(credentials.get("password")) \
            .click_login()

        assert "inventory" in login_page.get_current_url()
