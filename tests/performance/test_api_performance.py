"""
API Performance Tests.
Tests response times and throughput using pytest-benchmark.
"""
import pytest
import requests
import statistics
import time
from concurrent.futures import ThreadPoolExecutor, as_completed


@pytest.mark.performance
class TestAPIResponseTime:
    """Tests for API response time measurements."""

    def test_get_single_post_response_time(self, benchmark, base_url):
        """
        Benchmark: GET single post response time.
        Measures average response time for fetching a single resource.
        """
        def fetch_post():
            response = requests.get(f"{base_url}/posts/1")
            assert response.status_code == 200
            return response

        result = benchmark(fetch_post)
        assert result.status_code == 200

    def test_get_all_posts_response_time(self, benchmark, base_url):
        """
        Benchmark: GET all posts response time.
        Measures response time for fetching a large collection.
        """
        def fetch_posts():
            response = requests.get(f"{base_url}/posts")
            assert response.status_code == 200
            return response

        result = benchmark(fetch_posts)
        assert len(result.json()) == 100

    def test_get_users_response_time(self, benchmark, base_url):
        """
        Benchmark: GET users response time.
        """
        def fetch_users():
            response = requests.get(f"{base_url}/users")
            assert response.status_code == 200
            return response

        result = benchmark(fetch_users)
        assert len(result.json()) == 10

    def test_post_create_response_time(self, benchmark, base_url):
        """
        Benchmark: POST create resource response time.
        """
        post_data = {
            "title": "Performance Test Post",
            "body": "This is a test post for performance measurement",
            "userId": 1
        }

        def create_post():
            response = requests.post(f"{base_url}/posts", json=post_data)
            assert response.status_code == 201
            return response

        result = benchmark(create_post)
        assert "id" in result.json()


@pytest.mark.performance
class TestAPIConcurrency:
    """Tests for concurrent API requests."""

    def test_concurrent_get_requests(self, base_url, performance_thresholds):
        """
        Test: Concurrent GET requests.
        Verifies API handles multiple simultaneous requests.
        """
        num_requests = 50
        results = []
        errors = []

        def make_request(request_id):
            start = time.time()
            try:
                response = requests.get(f"{base_url}/posts/{(request_id % 100) + 1}")
                elapsed = time.time() - start
                return {
                    "id": request_id,
                    "status": response.status_code,
                    "time": elapsed,
                    "success": response.status_code == 200
                }
            except Exception as e:
                elapsed = time.time() - start
                return {
                    "id": request_id,
                    "status": 0,
                    "time": elapsed,
                    "success": False,
                    "error": str(e)
                }

        start_time = time.time()
        with ThreadPoolExecutor(max_workers=10) as executor:
            futures = [executor.submit(make_request, i) for i in range(num_requests)]
            for future in as_completed(futures):
                results.append(future.result())
        total_time = time.time() - start_time

        # Calculate metrics
        response_times = [r["time"] for r in results]
        successful = [r for r in results if r["success"]]
        error_rate = 1 - (len(successful) / len(results))

        avg_time = statistics.mean(response_times)
        p95_time = sorted(response_times)[int(len(response_times) * 0.95)]
        throughput = num_requests / total_time

        # Assertions
        assert error_rate <= performance_thresholds["error_rate_max"], \
            f"Error rate {error_rate:.2%} exceeds threshold"
        assert avg_time <= performance_thresholds["response_time_avg"], \
            f"Average response time {avg_time:.2f}s exceeds threshold"
        assert p95_time <= performance_thresholds["response_time_p95"], \
            f"P95 response time {p95_time:.2f}s exceeds threshold"

        print(f"\n--- Concurrency Test Results ---")
        print(f"Total requests: {num_requests}")
        print(f"Successful: {len(successful)}")
        print(f"Error rate: {error_rate:.2%}")
        print(f"Average response time: {avg_time:.3f}s")
        print(f"P95 response time: {p95_time:.3f}s")
        print(f"Throughput: {throughput:.2f} req/s")

    def test_concurrent_mixed_operations(self, base_url, performance_thresholds):
        """
        Test: Mixed CRUD operations under load.
        Simulates realistic API usage patterns.
        """
        num_requests = 30
        results = []

        operations = [
            ("GET", "/posts/1", None),
            ("GET", "/users", None),
            ("POST", "/posts", {"title": "Test", "body": "Content", "userId": 1}),
            ("PUT", "/posts/1", {"title": "Updated", "body": "Content", "userId": 1}),
            ("DELETE", "/posts/1", None),
        ]

        def make_request(request_id):
            op_type, endpoint, data = operations[request_id % len(operations)]
            start = time.time()
            try:
                if op_type == "GET":
                    response = requests.get(f"{base_url}{endpoint}")
                elif op_type == "POST":
                    response = requests.post(f"{base_url}{endpoint}", json=data)
                elif op_type == "PUT":
                    response = requests.put(f"{base_url}{endpoint}", json=data)
                elif op_type == "DELETE":
                    response = requests.delete(f"{base_url}{endpoint}")
                elapsed = time.time() - start
                return {
                    "operation": op_type,
                    "status": response.status_code,
                    "time": elapsed,
                    "success": response.status_code in [200, 201]
                }
            except Exception as e:
                elapsed = time.time() - start
                return {
                    "operation": op_type,
                    "status": 0,
                    "time": elapsed,
                    "success": False
                }

        with ThreadPoolExecutor(max_workers=5) as executor:
            futures = [executor.submit(make_request, i) for i in range(num_requests)]
            for future in as_completed(futures):
                results.append(future.result())

        # Calculate metrics per operation type
        for op in ["GET", "POST", "PUT", "DELETE"]:
            op_results = [r for r in results if r["operation"] == op]
            if op_results:
                times = [r["time"] for r in op_results]
                success_rate = len([r for r in op_results if r["success"]]) / len(op_results)
                print(f"{op}: avg={statistics.mean(times):.3f}s, success={success_rate:.0%}")

        # Overall assertions
        error_rate = 1 - (len([r for r in results if r["success"]]) / len(results))
        assert error_rate <= performance_thresholds["error_rate_max"]


@pytest.mark.performance
class TestAPIStress:
    """Stress tests for API endpoints."""

    def test_rapid_sequential_requests(self, session, base_url):
        """
        Test: Rapid sequential requests.
        Tests API behavior under rapid fire requests.
        """
        num_requests = 100
        response_times = []

        for i in range(num_requests):
            start = time.time()
            response = session.get(f"{base_url}/posts/{(i % 100) + 1}")
            elapsed = time.time() - start
            response_times.append(elapsed)
            assert response.status_code == 200

        avg_time = statistics.mean(response_times)
        max_time = max(response_times)
        min_time = min(response_times)

        print(f"\n--- Rapid Sequential Test Results ---")
        print(f"Requests: {num_requests}")
        print(f"Avg time: {avg_time:.3f}s")
        print(f"Min time: {min_time:.3f}s")
        print(f"Max time: {max_time:.3f}s")

        assert avg_time < 1.0, f"Average response time {avg_time:.2f}s too slow"

    def test_large_payload_response(self, benchmark, base_url):
        """
        Benchmark: Large payload response time.
        Tests handling of large data responses.
        """
        def fetch_all_data():
            # Fetch multiple resources to simulate large payload
            posts = requests.get(f"{base_url}/posts").json()
            comments = requests.get(f"{base_url}/comments").json()
            return {"posts": posts, "comments": comments}

        result = benchmark(fetch_all_data)
        assert len(result["posts"]) == 100
        assert len(result["comments"]) == 500


@pytest.mark.performance
class TestAPILatency:
    """Tests for measuring API latency percentiles."""

    def test_latency_percentiles(self, session, base_url, performance_thresholds):
        """
        Test: Calculate latency percentiles.
        Measures P50, P90, P95, P99 latencies.
        """
        num_requests = 100
        latencies = []

        for _ in range(num_requests):
            start = time.time()
            response = session.get(f"{base_url}/posts/1")
            latency = time.time() - start
            latencies.append(latency)
            assert response.status_code == 200

        latencies.sort()
        p50 = latencies[int(num_requests * 0.50)]
        p90 = latencies[int(num_requests * 0.90)]
        p95 = latencies[int(num_requests * 0.95)]
        p99 = latencies[int(num_requests * 0.99)]

        print(f"\n--- Latency Percentiles ---")
        print(f"P50: {p50:.3f}s")
        print(f"P90: {p90:.3f}s")
        print(f"P95: {p95:.3f}s")
        print(f"P99: {p99:.3f}s")

        assert p95 <= performance_thresholds["response_time_p95"], \
            f"P95 latency {p95:.2f}s exceeds threshold"
        assert p99 <= performance_thresholds["response_time_p99"], \
            f"P99 latency {p99:.2f}s exceeds threshold"

    def test_first_byte_time(self, base_url):
        """
        Test: Time to first byte (TTFB).
        Measures how quickly the server starts responding.
        """
        num_requests = 20
        ttfb_times = []

        for _ in range(num_requests):
            start = time.time()
            response = requests.get(f"{base_url}/posts/1", stream=True)
            # Read first chunk to measure TTFB
            next(response.iter_content(chunk_size=1))
            ttfb = time.time() - start
            ttfb_times.append(ttfb)
            response.close()

        avg_ttfb = statistics.mean(ttfb_times)
        print(f"\n--- Time to First Byte ---")
        print(f"Average TTFB: {avg_ttfb:.3f}s")

        assert avg_ttfb < 0.5, f"Average TTFB {avg_ttfb:.2f}s too slow"
