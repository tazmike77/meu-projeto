"""
Testes de API para o endpoint de Posts.
Demonstra testes CRUD completos.
"""
import pytest


@pytest.mark.api
class TestPostsAPI:
    """Testes para o endpoint /posts."""

    def test_get_all_posts(self, api_client):
        """
        Teste: Listar todos os posts.
        Verifica paginação e estrutura.
        """
        response = api_client.get("/posts")

        assert response.status_code == 200
        posts = response.json()
        assert isinstance(posts, list)
        assert len(posts) == 100  # JSONPlaceholder retorna 100 posts

    def test_get_single_post(self, api_client):
        """
        Teste: Obter post específico.
        Verifica dados do post.
        """
        post_id = 1
        response = api_client.get(f"/posts/{post_id}")

        assert response.status_code == 200
        post = response.json()
        assert post["id"] == post_id
        assert "title" in post
        assert "body" in post
        assert "userId" in post

    def test_get_posts_by_user(self, api_client):
        """
        Teste: Filtrar posts por utilizador.
        Verifica query parameters.
        """
        user_id = 1
        response = api_client.get("/posts", params={"userId": user_id})

        assert response.status_code == 200
        posts = response.json()
        assert len(posts) > 0
        for post in posts:
            assert post["userId"] == user_id

    def test_create_post(self, api_client, sample_post):
        """
        Teste: Criar novo post.
        Verifica criação com dados válidos.
        """
        response = api_client.post("/posts", json=sample_post)

        assert response.status_code == 201
        created_post = response.json()
        assert created_post["title"] == sample_post["title"]
        assert created_post["body"] == sample_post["body"]
        assert created_post["userId"] == sample_post["userId"]
        assert "id" in created_post

    def test_update_post(self, api_client, sample_post):
        """
        Teste: Atualizar post existente.
        Verifica PUT completo.
        """
        post_id = 1
        response = api_client.put(f"/posts/{post_id}", json=sample_post)

        assert response.status_code == 200
        updated_post = response.json()
        assert updated_post["id"] == post_id
        assert updated_post["title"] == sample_post["title"]

    def test_partial_update_post(self, api_client):
        """
        Teste: Atualização parcial de post.
        Verifica PATCH.
        """
        post_id = 1
        patch_data = {"title": "Título Atualizado via PATCH"}

        response = api_client.patch(f"/posts/{post_id}", json=patch_data)

        assert response.status_code == 200
        patched_post = response.json()
        assert patched_post["title"] == patch_data["title"]

    def test_delete_post(self, api_client):
        """
        Teste: Eliminar post.
        Verifica DELETE.
        """
        post_id = 1
        response = api_client.delete(f"/posts/{post_id}")

        assert response.status_code == 200

    def test_get_post_comments(self, api_client):
        """
        Teste: Obter comentários de um post.
        Verifica nested resources.
        """
        post_id = 1
        response = api_client.get(f"/posts/{post_id}/comments")

        assert response.status_code == 200
        comments = response.json()
        assert isinstance(comments, list)
        for comment in comments:
            assert comment["postId"] == post_id
            assert "email" in comment
            assert "body" in comment

    @pytest.mark.smoke
    def test_posts_response_structure(self, api_client):
        """
        Teste Smoke: Verificar estrutura da resposta.
        Validação básica de schema.
        """
        response = api_client.get("/posts/1")
        post = response.json()

        required_fields = ["id", "title", "body", "userId"]
        for field in required_fields:
            assert field in post, f"Campo '{field}' não encontrado"

    @pytest.mark.regression
    def test_post_title_not_empty(self, api_client):
        """
        Teste de Regressão: Títulos não devem estar vazios.
        Verifica integridade dos dados.
        """
        response = api_client.get("/posts")
        posts = response.json()

        for post in posts[:10]:  # Verificar primeiros 10
            assert post["title"].strip(), f"Post {post['id']} tem título vazio"
