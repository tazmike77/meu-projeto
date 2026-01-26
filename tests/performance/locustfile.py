"""
Locust Load Testing Configuration.
Run with: locust -f tests/performance/locustfile.py
Web UI available at: http://localhost:8089
"""
from locust import HttpUser, task, between, events
from locust.runners import MasterRunner
import random
import json
import time


class APIUser(HttpUser):
    """
    Simulates a typical API user.
    Performs various CRUD operations with realistic patterns.
    """

    # Wait between 1-3 seconds between tasks
    wait_time = between(1, 3)

    # Default host
    host = "https://jsonplaceholder.typicode.com"

    def on_start(self):
        """Called when a user starts. Initialize user data."""
        self.user_id = random.randint(1, 10)
        self.post_ids = list(range(1, 101))

    @task(10)
    def get_posts(self):
        """
        GET all posts.
        Weight: 10 (most common operation)
        """
        with self.client.get("/posts", catch_response=True) as response:
            if response.status_code == 200:
                posts = response.json()
                if len(posts) == 100:
                    response.success()
                else:
                    response.failure(f"Expected 100 posts, got {len(posts)}")
            else:
                response.failure(f"Status code: {response.status_code}")

    @task(8)
    def get_single_post(self):
        """
        GET a single post.
        Weight: 8 (very common)
        """
        post_id = random.choice(self.post_ids)
        with self.client.get(f"/posts/{post_id}", catch_response=True) as response:
            if response.status_code == 200:
                post = response.json()
                if post.get("id") == post_id:
                    response.success()
                else:
                    response.failure("Wrong post returned")
            else:
                response.failure(f"Status code: {response.status_code}")

    @task(5)
    def get_users(self):
        """
        GET all users.
        Weight: 5 (common)
        """
        with self.client.get("/users", catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Status code: {response.status_code}")

    @task(5)
    def get_comments(self):
        """
        GET comments for a post.
        Weight: 5 (common)
        """
        post_id = random.choice(self.post_ids)
        with self.client.get(f"/posts/{post_id}/comments", catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Status code: {response.status_code}")

    @task(3)
    def create_post(self):
        """
        POST create new post.
        Weight: 3 (less common)
        """
        post_data = {
            "title": f"Load Test Post {time.time()}",
            "body": "This is a load test post created by Locust",
            "userId": self.user_id
        }
        with self.client.post("/posts", json=post_data, catch_response=True) as response:
            if response.status_code == 201:
                response.success()
            else:
                response.failure(f"Status code: {response.status_code}")

    @task(2)
    def update_post(self):
        """
        PUT update post.
        Weight: 2 (less common)
        """
        post_id = random.choice(self.post_ids)
        update_data = {
            "id": post_id,
            "title": f"Updated Post {time.time()}",
            "body": "Updated content from load test",
            "userId": self.user_id
        }
        with self.client.put(f"/posts/{post_id}", json=update_data, catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Status code: {response.status_code}")

    @task(1)
    def delete_post(self):
        """
        DELETE post.
        Weight: 1 (rare)
        """
        post_id = random.choice(self.post_ids)
        with self.client.delete(f"/posts/{post_id}", catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Status code: {response.status_code}")

    @task(4)
    def filter_posts_by_user(self):
        """
        GET posts filtered by user.
        Weight: 4 (moderately common)
        """
        user_id = random.randint(1, 10)
        with self.client.get(f"/posts?userId={user_id}", catch_response=True) as response:
            if response.status_code == 200:
                posts = response.json()
                # Verify all posts belong to the user
                if all(p.get("userId") == user_id for p in posts):
                    response.success()
                else:
                    response.failure("Filter returned wrong posts")
            else:
                response.failure(f"Status code: {response.status_code}")


class HeavyAPIUser(HttpUser):
    """
    Simulates a heavy API user.
    Performs more intensive operations.
    """

    wait_time = between(0.5, 1.5)
    host = "https://jsonplaceholder.typicode.com"
    weight = 1  # Less common than regular users

    @task(5)
    def get_all_resources(self):
        """Fetch multiple resources in sequence."""
        self.client.get("/posts")
        self.client.get("/users")
        self.client.get("/comments")

    @task(3)
    def batch_post_requests(self):
        """Create multiple posts in sequence."""
        for i in range(3):
            post_data = {
                "title": f"Batch Post {i}",
                "body": "Batch created post",
                "userId": 1
            }
            self.client.post("/posts", json=post_data)

    @task(2)
    def deep_resource_fetch(self):
        """Fetch a post with all its comments."""
        post_id = random.randint(1, 100)
        self.client.get(f"/posts/{post_id}")
        self.client.get(f"/posts/{post_id}/comments")


# Event handlers for custom reporting
@events.request.add_listener
def on_request(request_type, name, response_time, response_length, exception, **kwargs):
    """Log slow requests for debugging."""
    if response_time > 2000:  # Log requests taking more than 2 seconds
        print(f"SLOW REQUEST: {request_type} {name} took {response_time}ms")


@events.test_start.add_listener
def on_test_start(environment, **kwargs):
    """Called when load test starts."""
    print("=" * 50)
    print("Load Test Started")
    print(f"Target host: {environment.host}")
    print("=" * 50)


@events.test_stop.add_listener
def on_test_stop(environment, **kwargs):
    """Called when load test stops."""
    print("=" * 50)
    print("Load Test Completed")
    print("=" * 50)


# Custom shape for ramping up users
class StagesShape:
    """
    Custom load test shape with stages.
    Use with: locust -f locustfile.py --headless --users 100 --spawn-rate 10
    """

    stages = [
        {"duration": 60, "users": 10, "spawn_rate": 2},    # Warm up
        {"duration": 120, "users": 50, "spawn_rate": 5},   # Ramp up
        {"duration": 180, "users": 100, "spawn_rate": 10}, # Peak load
        {"duration": 60, "users": 50, "spawn_rate": 5},    # Scale down
        {"duration": 30, "users": 10, "spawn_rate": 2},    # Cool down
    ]

    def tick(self):
        """Called every second to determine current stage."""
        run_time = self.get_run_time()

        for stage in self.stages:
            if run_time < stage["duration"]:
                return (stage["users"], stage["spawn_rate"])
            run_time -= stage["duration"]

        return None  # End test


"""
Usage:

1. Basic load test with web UI:
   locust -f tests/performance/locustfile.py
   Then open http://localhost:8089

2. Headless mode (CI/CD):
   locust -f tests/performance/locustfile.py --headless -u 50 -r 5 -t 60s

3. Generate HTML report:
   locust -f tests/performance/locustfile.py --headless -u 50 -r 5 -t 60s --html=report.html

4. With custom host:
   locust -f tests/performance/locustfile.py --host=https://your-api.com

Parameters:
   -u, --users: Number of concurrent users
   -r, --spawn-rate: Users to spawn per second
   -t, --run-time: Test duration (e.g., 60s, 5m, 1h)
   --headless: Run without web UI
   --html: Generate HTML report
"""
