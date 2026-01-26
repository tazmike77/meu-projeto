"""
Testes de API para o endpoint de Users.
Utiliza a API pública JSONPlaceholder para demonstração.
"""
import pytest


@pytest.mark.api
class TestUsersAPI:
    """Testes para o endpoint /users."""

    def test_get_all_users(self, api_client):
        """
        Teste: Listar todos os utilizadores.
        Verifica se a API retorna uma lista de utilizadores.
        """
        response = api_client.get("/users")

        assert response.status_code == 200
        users = response.json()
        assert isinstance(users, list)
        assert len(users) > 0

    def test_get_single_user(self, api_client):
        """
        Teste: Obter um utilizador específico.
        Verifica se a API retorna os dados corretos do utilizador.
        """
        user_id = 1
        response = api_client.get(f"/users/{user_id}")

        assert response.status_code == 200
        user = response.json()
        assert user["id"] == user_id
        assert "name" in user
        assert "email" in user
        assert "username" in user

    def test_get_nonexistent_user(self, api_client):
        """
        Teste: Obter utilizador inexistente.
        Verifica se a API retorna 404 para ID inválido.
        """
        response = api_client.get("/users/99999")

        assert response.status_code == 404

    def test_create_user(self, api_client, sample_user):
        """
        Teste: Criar novo utilizador.
        Verifica se a API aceita criação de utilizador.
        """
        response = api_client.post("/users", json=sample_user)

        assert response.status_code == 201
        created_user = response.json()
        assert created_user["name"] == sample_user["name"]
        assert created_user["email"] == sample_user["email"]
        assert "id" in created_user

    def test_update_user(self, api_client):
        """
        Teste: Atualizar utilizador existente.
        Verifica se a API aceita atualização de dados.
        """
        user_id = 1
        update_data = {
            "name": "Nome Atualizado",
            "email": "atualizado@example.com"
        }

        response = api_client.put(f"/users/{user_id}", json=update_data)

        assert response.status_code == 200
        updated_user = response.json()
        assert updated_user["name"] == update_data["name"]

    def test_patch_user(self, api_client):
        """
        Teste: Atualização parcial de utilizador.
        Verifica se PATCH funciona para campos individuais.
        """
        user_id = 1
        patch_data = {"name": "Nome Parcialmente Atualizado"}

        response = api_client.patch(f"/users/{user_id}", json=patch_data)

        assert response.status_code == 200
        patched_user = response.json()
        assert patched_user["name"] == patch_data["name"]

    def test_delete_user(self, api_client):
        """
        Teste: Eliminar utilizador.
        Verifica se a API aceita eliminação.
        """
        user_id = 1
        response = api_client.delete(f"/users/{user_id}")

        assert response.status_code == 200

    def test_get_user_posts(self, api_client):
        """
        Teste: Obter posts de um utilizador.
        Verifica relacionamento user -> posts.
        """
        user_id = 1
        response = api_client.get(f"/users/{user_id}/posts")

        assert response.status_code == 200
        posts = response.json()
        assert isinstance(posts, list)
        # Todos os posts devem pertencer ao utilizador
        for post in posts:
            assert post["userId"] == user_id

    @pytest.mark.smoke
    def test_users_response_structure(self, api_client):
        """
        Teste Smoke: Verificar estrutura da resposta.
        Garante que os campos esperados estão presentes.
        """
        response = api_client.get("/users/1")
        user = response.json()

        required_fields = ["id", "name", "username", "email", "address", "phone", "website", "company"]
        for field in required_fields:
            assert field in user, f"Campo '{field}' não encontrado na resposta"
