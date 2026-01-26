"""
API tests for the Posts endpoint.
Demonstrates complete CRUD tests.
"""
import pytest


@pytest.mark.api
class TestPostsAPI:
    """Tests for the /posts endpoint."""

    def test_get_all_posts(self, api_client):
        """
        Test: List all posts.
        Verifies pagination and structure.
        """
        response = api_client.get("/posts")

        assert response.status_code == 200
        posts = response.json()
        assert isinstance(posts, list)
        assert len(posts) == 100  # JSONPlaceholder returns 100 posts

    def test_get_single_post(self, api_client):
        """
        Test: Get specific post.
        Verifies post data.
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
        Test: Filter posts by user.
        Verifies query parameters.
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
        Test: Create new post.
        Verifies creation with valid data.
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
        Test: Update existing post.
        Verifies complete PUT.
        """
        post_id = 1
        response = api_client.put(f"/posts/{post_id}", json=sample_post)

        assert response.status_code == 200
        updated_post = response.json()
        assert updated_post["id"] == post_id
        assert updated_post["title"] == sample_post["title"]

    def test_partial_update_post(self, api_client):
        """
        Test: Partial post update.
        Verifies PATCH.
        """
        post_id = 1
        patch_data = {"title": "Title Updated via PATCH"}

        response = api_client.patch(f"/posts/{post_id}", json=patch_data)

        assert response.status_code == 200
        patched_post = response.json()
        assert patched_post["title"] == patch_data["title"]

    def test_delete_post(self, api_client):
        """
        Test: Delete post.
        Verifies DELETE.
        """
        post_id = 1
        response = api_client.delete(f"/posts/{post_id}")

        assert response.status_code == 200

    def test_get_post_comments(self, api_client):
        """
        Test: Get comments from a post.
        Verifies nested resources.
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
        Smoke Test: Verify response structure.
        Basic schema validation.
        """
        response = api_client.get("/posts/1")
        post = response.json()

        required_fields = ["id", "title", "body", "userId"]
        for field in required_fields:
            assert field in post, f"Field '{field}' not found"

    @pytest.mark.regression
    def test_post_title_not_empty(self, api_client):
        """
        Regression Test: Titles should not be empty.
        Verifies data integrity.
        """
        response = api_client.get("/posts")
        posts = response.json()

        for post in posts[:10]:  # Check first 10
            assert post["title"].strip(), f"Post {post['id']} has empty title"
