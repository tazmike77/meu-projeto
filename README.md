# Projeto de Testes Automatizados em Python

Framework de testes automatizados utilizando **pytest**, dividido em testes de **API** e **Frontend** com implementação do padrão **Page Object Model (POM)**.

## Estrutura do Projeto

```
meu-projeto/
├── config/
│   └── config.yaml          # Configurações centralizadas
├── tests/
│   ├── api/                  # Testes de API
│   │   ├── conftest.py       # Fixtures específicas de API
│   │   ├── test_users_api.py # Testes do endpoint users
│   │   └── test_posts_api.py # Testes do endpoint posts
│   └── frontend/             # Testes de Frontend
│       ├── conftest.py       # Fixtures do Selenium
│       ├── pages/            # Page Objects (POM)
│       │   ├── base_page.py  # Classe base
│       │   ├── login_page.py # Página de login
│       │   └── inventory_page.py # Página de produtos
│       ├── test_login.py     # Testes de login
│       └── test_inventory.py # Testes de inventário
├── utils/
│   ├── config.py             # Gestão de configurações
│   └── api_client.py         # Cliente HTTP reutilizável
├── conftest.py               # Fixtures globais
├── pytest.ini                # Configuração do pytest
├── requirements.txt          # Dependências
└── README.md                 # Esta documentação
```

## Instalação

### 1. Criar ambiente virtual (recomendado)

```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# ou
venv\Scripts\activate     # Windows
```

### 2. Instalar dependências

```bash
pip install -r requirements.txt
```

## Executar os Testes

### Todos os testes

```bash
pytest
```

### Apenas testes de API

```bash
pytest tests/api/ -m api
```

### Apenas testes de Frontend

```bash
pytest tests/frontend/ -m frontend
```

### Testes smoke (rápidos)

```bash
pytest -m smoke
```

### Testes de regressão

```bash
pytest -m regression
```

### Com relatório HTML

```bash
pytest --html=reports/report.html --self-contained-html
```

### Em paralelo (mais rápido)

```bash
pytest -n auto  # Usa todos os cores disponíveis
```

---

## Arquitetura e Conceitos

### 1. Page Object Model (POM)

O **Page Object Model** é um padrão de design que separa a lógica dos testes da estrutura das páginas web.

#### Benefícios

- **Manutenção facilitada**: Quando a UI muda, apenas o Page Object precisa ser atualizado
- **Reutilização**: Os mesmos Page Objects podem ser usados em múltiplos testes
- **Legibilidade**: Testes ficam mais claros e descritivos
- **Encapsulamento**: Detalhes de implementação ficam escondidos

#### Como funciona

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Test File     │ --> │   Page Object   │ --> │   Web Page      │
│ (test_login.py) │     │ (login_page.py) │     │ (Browser DOM)   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

#### Exemplo prático

**Sem POM** (difícil manutenção):
```python
def test_login():
    driver.find_element(By.ID, "user-name").send_keys("user")
    driver.find_element(By.ID, "password").send_keys("pass")
    driver.find_element(By.ID, "login-button").click()
```

**Com POM** (recomendado):
```python
def test_login(login_page, credentials):
    login_page.open()
    login_page.login(credentials["username"], credentials["password"])
    assert "inventory" in login_page.get_current_url()
```

### 2. Estrutura de um Page Object

```python
class LoginPage(BasePage):
    # 1. Localizadores (constantes)
    USERNAME_INPUT = (By.ID, "user-name")
    PASSWORD_INPUT = (By.ID, "password")
    LOGIN_BUTTON = (By.ID, "login-button")

    # 2. Ações (métodos)
    def enter_username(self, username):
        self.type_text(self.USERNAME_INPUT, username)
        return self  # Permite encadeamento

    def login(self, username, password):
        self.enter_username(username)
        self.enter_password(password)
        self.click_login()
```

### 3. Fixtures do Pytest

**Fixtures** são funções que preparam dados ou recursos para os testes.

#### Hierarquia de Fixtures

```
conftest.py (raiz)           # Fixtures globais (config, credentials)
    │
    ├── tests/api/conftest.py     # Fixtures de API (api_client)
    │
    └── tests/frontend/conftest.py # Fixtures de Frontend (driver, pages)
```

#### Escopos de Fixtures

| Escopo     | Descrição                              | Exemplo           |
|------------|----------------------------------------|-------------------|
| `function` | Nova instância por teste               | WebDriver         |
| `class`    | Compartilhada na classe                | -                 |
| `module`   | Compartilhada no módulo                | api_client        |
| `session`  | Compartilhada em toda a sessão         | config            |

#### Exemplo de uso

```python
@pytest.fixture(scope="function")
def driver(frontend_config):
    """Cria WebDriver para cada teste."""
    driver = webdriver.Chrome()
    yield driver  # Fornece o driver ao teste
    driver.quit()  # Cleanup após o teste
```

### 4. Cliente de API

O `APIClient` encapsula todas as chamadas HTTP:

```python
class APIClient:
    def get(self, endpoint, params=None):
        return self.session.get(self._build_url(endpoint), params=params)

    def post(self, endpoint, json=None):
        return self.session.post(self._build_url(endpoint), json=json)
```

#### Uso nos testes

```python
def test_get_users(api_client):
    response = api_client.get("/users")
    assert response.status_code == 200
```

### 5. Configuração Centralizada

O ficheiro `config/config.yaml` centraliza todas as configurações:

```yaml
api:
  base_url: "https://api.example.com"
  timeout: 30

frontend:
  base_url: "https://www.example.com"
  browser: "chrome"
  headless: true
```

#### Override via variáveis de ambiente

```bash
export API_BASE_URL="https://staging.api.com"
pytest tests/api/
```

---

## Marcadores (Markers)

Os testes estão organizados com marcadores para execução seletiva:

| Marcador     | Descrição                         | Comando                |
|--------------|-----------------------------------|------------------------|
| `@pytest.mark.api`        | Testes de API          | `pytest -m api`        |
| `@pytest.mark.frontend`   | Testes de Frontend     | `pytest -m frontend`   |
| `@pytest.mark.smoke`      | Testes rápidos/críticos| `pytest -m smoke`      |
| `@pytest.mark.regression` | Testes de regressão    | `pytest -m regression` |

### Combinação de marcadores

```bash
pytest -m "api and smoke"           # Smoke tests de API
pytest -m "frontend and not smoke"  # Frontend exceto smoke
```

---

## APIs de Teste Utilizadas

### JSONPlaceholder (API)

- URL: https://jsonplaceholder.typicode.com
- Endpoints: `/users`, `/posts`, `/comments`
- Operações: GET, POST, PUT, PATCH, DELETE

### SauceDemo (Frontend)

- URL: https://www.saucedemo.com
- Credenciais de teste:
  - `standard_user` / `secret_sauce`
  - `locked_out_user` / `secret_sauce`

---

## Boas Práticas Implementadas

1. **Separação de responsabilidades**: Testes, Page Objects e configurações em locais distintos
2. **DRY (Don't Repeat Yourself)**: Reutilização via fixtures e classes base
3. **Configuração externa**: Nenhum valor hardcoded nos testes
4. **Esperas explícitas**: Uso de WebDriverWait em vez de `time.sleep()`
5. **Cleanup automático**: Fixtures com `yield` garantem limpeza
6. **Nomenclatura clara**: Nomes descritivos em testes e métodos
7. **Documentação**: Docstrings explicando propósito de cada componente

---

## Extensão do Projeto

### Adicionar nova página (POM)

1. Criar ficheiro em `tests/frontend/pages/nova_page.py`
2. Herdar de `BasePage`
3. Definir localizadores e métodos
4. Adicionar fixture em `tests/frontend/conftest.py`

### Adicionar novos testes de API

1. Criar ficheiro em `tests/api/test_novo_endpoint.py`
2. Usar fixture `api_client`
3. Marcar com `@pytest.mark.api`

### Adicionar novo endpoint à API

1. Utilizar os métodos do `APIClient` (get, post, put, delete)
2. Ou estender `APIClient` com métodos específicos

---

## Resolução de Problemas

### ChromeDriver não encontrado

O `webdriver-manager` faz download automático. Se falhar:

```bash
pip install --upgrade webdriver-manager
```

### Testes de frontend falham em CI/CD

Garantir modo headless:

```yaml
# config/config.yaml
frontend:
  headless: true
```

### Timeout em elementos

Aumentar o timeout em `config.yaml`:

```yaml
frontend:
  implicit_wait: 20
  explicit_wait: 30
```

---

## Relatórios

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

## Licença

Este projeto é disponibilizado para fins educacionais.
