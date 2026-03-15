"""Tests for eval suite and eval API endpoints."""

import pytest
from evals.eval_suite import eval_fingerspelling, eval_word, EvalResult

# ── Eval Suite Tests ──


class TestEvalSuite:
    def test_fingerspelling_eval_returns_result(self):
        result = eval_fingerspelling()
        if result is None:
            pytest.skip("No golden data available")
        assert isinstance(result, EvalResult)
        assert result.model_name == "fingerspelling"
        assert result.sample_count > 0

    def test_fingerspelling_accuracy_above_target(self, accuracy_threshold):
        result = eval_fingerspelling()
        if result is None:
            pytest.skip("No golden data available")
        target = accuracy_threshold if accuracy_threshold > 0 else 0.95
        assert result.accuracy >= target, (
            f"Fingerspelling accuracy {result.accuracy:.4f} < {target}"
        )

    def test_fingerspelling_per_class_accuracy(self):
        result = eval_fingerspelling()
        if result is None:
            pytest.skip("No golden data available")
        assert result.worst_class_accuracy >= 0.80, (
            f"Worst class '{result.worst_class}' accuracy "
            f"{result.worst_class_accuracy:.4f} < 0.80"
        )

    def test_fingerspelling_confusion_matrix_shape(self):
        result = eval_fingerspelling()
        if result is None:
            pytest.skip("No golden data available")
        n = len(result.confusion_labels)
        assert len(result.confusion_matrix) == n
        assert all(len(row) == n for row in result.confusion_matrix)

    def test_fingerspelling_latency(self):
        result = eval_fingerspelling()
        if result is None:
            pytest.skip("No golden data available")
        assert result.latency_mean_ms > 0

    def test_word_eval_returns_result_or_none(self):
        """Word eval returns None if no golden data (expected for fresh clones)."""
        result = eval_word()
        if result is not None:
            assert isinstance(result, EvalResult)
            assert result.model_name == "word"

    def test_word_accuracy_above_target(self, accuracy_threshold):
        result = eval_word()
        if result is None:
            pytest.skip("No word golden data available")
        target = accuracy_threshold if accuracy_threshold > 0 else 0.80
        assert result.accuracy >= target, (
            f"Word accuracy {result.accuracy:.4f} < {target}"
        )


# ── Eval API Tests ──


class TestEvalAPI:
    @pytest.fixture
    def api_client(self):
        """Sync client for eval endpoints (they're slow, run synchronously)."""
        from httpx import ASGITransport, AsyncClient
        from main import app
        return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")

    @pytest.mark.asyncio
    async def test_eval_metrics_endpoint(self, api_client):
        async with api_client as c:
            resp = await c.get("/api/v1/eval/metrics")
        assert resp.status_code == 200
        data = resp.json()
        assert "models" in data

    @pytest.mark.asyncio
    async def test_eval_latency_endpoint(self, api_client):
        async with api_client as c:
            resp = await c.get("/api/v1/eval/latency")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    @pytest.mark.asyncio
    async def test_eval_confusion_matrix_unknown_model(self, api_client):
        async with api_client as c:
            resp = await c.get("/api/v1/eval/confusion-matrix/nonexistent")
        assert resp.status_code == 404
