# Python Automated Testing Project

Automated testing framework using **pytest**, divided into **API** and **Frontend** tests with **Page Object Model (POM)** implementation.

## Project Structure

```
meu-projeto/
├── config/
│   └── config.yaml          # Centralized configurations
├── tests/
│   ├── api/                  # API Tests
│   │   ├── conftest.py       # API-specific fixtures
│   │   ├── test_users_api.py # Users endpoint tests
│   │   └── test_posts_api.py # Posts endpoint tests
│   └── frontend/             # Frontend Tests
│       ├── conftest.py       # Selenium fixtures
│       ├── pages/            # Page Objects (POM)
│       │   ├── base_page.py  # Base class
│       │   ├── login_page.py # Login page
│       │   └── inventory_page.py # Products page
│       ├── test_login.py     # Login tests
│       └── test_inventory.py # Inventory tests
├── utils/
│   ├── config.py             # Configuration management
│   └── api_client.py         # Reusable HTTP client
├── conftest.py               # Global fixtures
├── pytest.ini                # Pytest configuration
├── requirements.txt          # Dependencies
└── README.md                 # This documentation
```

## Installation

### 1. Create virtual environment (recommended)

```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# or
venv\Scripts\activate     # Windows
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

## Running Tests

### All tests

```bash
pytest
```

### API tests only

```bash
pytest tests/api/ -m api
```

### Frontend tests only

```bash
pytest tests/frontend/ -m frontend
```

### Smoke tests (quick)

```bash
pytest -m smoke
```

### Regression tests

```bash
pytest -m regression
```

### With HTML report

```bash
pytest --html=reports/report.html --self-contained-html
```

### In parallel (faster)

```bash
pytest -n auto  # Uses all available cores
```

---

## Architecture and Concepts

### 1. Page Object Model (POM)

The **Page Object Model** is a design pattern that separates test logic from web page structure.

#### Benefits

- **Easy maintenance**: When the UI changes, only the Page Object needs updating
- **Reusability**: The same Page Objects can be used in multiple tests
- **Readability**: Tests become clearer and more descriptive
- **Encapsulation**: Implementation details are hidden

#### How it works

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Test File     │ --> │   Page Object   │ --> │   Web Page      │
│ (test_login.py) │     │ (login_page.py) │     │ (Browser DOM)   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

#### Practical example

**Without POM** (hard to maintain):
```python
def test_login():
    driver.find_element(By.ID, "user-name").send_keys("user")
    driver.find_element(By.ID, "password").send_keys("pass")
    driver.find_element(By.ID, "login-button").click()
```

**With POM** (recommended):
```python
def test_login(login_page, credentials):
    login_page.open()
    login_page.login(credentials["username"], credentials["password"])
    assert "inventory" in login_page.get_current_url()
```

### 2. Page Object Structure

```python
class LoginPage(BasePage):
    # 1. Locators (constants)
    USERNAME_INPUT = (By.ID, "user-name")
    PASSWORD_INPUT = (By.ID, "password")
    LOGIN_BUTTON = (By.ID, "login-button")

    # 2. Actions (methods)
    def enter_username(self, username):
        self.type_text(self.USERNAME_INPUT, username)
        return self  # Allows method chaining

    def login(self, username, password):
        self.enter_username(username)
        self.enter_password(password)
        self.click_login()
```

### 3. Pytest Fixtures

**Fixtures** are functions that prepare data or resources for tests.

#### Fixture Hierarchy

```
conftest.py (root)           # Global fixtures (config, credentials)
    │
    ├── tests/api/conftest.py     # API fixtures (api_client)
    │
    └── tests/frontend/conftest.py # Frontend fixtures (driver, pages)
```

#### Fixture Scopes

| Scope     | Description                            | Example           |
|-----------|----------------------------------------|-------------------|
| `function` | New instance per test                 | WebDriver         |
| `class`    | Shared within class                   | -                 |
| `module`   | Shared within module                  | api_client        |
| `session`  | Shared across entire session          | config            |

#### Usage example

```python
@pytest.fixture(scope="function")
def driver(frontend_config):
    """Creates WebDriver for each test."""
    driver = webdriver.Chrome()
    yield driver  # Provides the driver to the test
    driver.quit()  # Cleanup after test
```

### 4. API Client

The `APIClient` encapsulates all HTTP calls:

```python
class APIClient:
    def get(self, endpoint, params=None):
        return self.session.get(self._build_url(endpoint), params=params)

    def post(self, endpoint, json=None):
        return self.session.post(self._build_url(endpoint), json=json)
```

#### Usage in tests

```python
def test_get_users(api_client):
    response = api_client.get("/users")
    assert response.status_code == 200
```

### 5. Centralized Configuration

The `config/config.yaml` file centralizes all configurations:

```yaml
api:
  base_url: "https://api.example.com"
  timeout: 30

frontend:
  base_url: "https://www.example.com"
  browser: "chrome"
  headless: true
```

#### Override via environment variables

```bash
export API_BASE_URL="https://staging.api.com"
pytest tests/api/
```

---

## Markers

Tests are organized with markers for selective execution:

| Marker     | Description                         | Command                |
|--------------|-----------------------------------|------------------------|
| `@pytest.mark.api`        | API tests              | `pytest -m api`        |
| `@pytest.mark.frontend`   | Frontend tests         | `pytest -m frontend`   |
| `@pytest.mark.smoke`      | Quick/critical tests   | `pytest -m smoke`      |
| `@pytest.mark.regression` | Regression tests       | `pytest -m regression` |

### Combining markers

```bash
pytest -m "api and smoke"           # API smoke tests
pytest -m "frontend and not smoke"  # Frontend except smoke
```

---

## Test APIs Used

### JSONPlaceholder (API)

- URL: https://jsonplaceholder.typicode.com
- Endpoints: `/users`, `/posts`, `/comments`
- Operations: GET, POST, PUT, PATCH, DELETE

### SauceDemo (Frontend)

- URL: https://www.saucedemo.com
- Test credentials:
  - `standard_user` / `secret_sauce`
  - `locked_out_user` / `secret_sauce`

---

## Best Practices Implemented

1. **Separation of concerns**: Tests, Page Objects, and configurations in distinct locations
2. **DRY (Don't Repeat Yourself)**: Reuse via fixtures and base classes
3. **External configuration**: No hardcoded values in tests
4. **Explicit waits**: Using WebDriverWait instead of `time.sleep()`
5. **Automatic cleanup**: Fixtures with `yield` ensure cleanup
6. **Clear naming**: Descriptive names in tests and methods
7. **Documentation**: Docstrings explaining the purpose of each component

---

## Extending the Project

### Adding a new page (POM)

1. Create file in `tests/frontend/pages/new_page.py`
2. Inherit from `BasePage`
3. Define locators and methods
4. Add fixture in `tests/frontend/conftest.py`

### Adding new API tests

1. Create file in `tests/api/test_new_endpoint.py`
2. Use `api_client` fixture
3. Mark with `@pytest.mark.api`

### Adding a new API endpoint

1. Use `APIClient` methods (get, post, put, delete)
2. Or extend `APIClient` with specific methods

---

## Troubleshooting

### ChromeDriver not found

The `webdriver-manager` auto-downloads it. If it fails:

```bash
pip install --upgrade webdriver-manager
```

### Frontend tests fail in CI/CD

Ensure headless mode:

```yaml
# config/config.yaml
frontend:
  headless: true
```

### Element timeout

Increase timeout in `config.yaml`:

```yaml
frontend:
  implicit_wait: 20
  explicit_wait: 30
```

---

## Reports

### HTML Report

```bash
pytest --html=reports/report.html --self-contained-html
```

### Allure Report

```bash
pytest --alluredir=allure-results
allure serve allure-results
```

---

## License

This project is provided for educational purposes.
