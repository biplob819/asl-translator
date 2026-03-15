"""Eval API endpoints — GET /eval/metrics, /eval/confusion-matrix/{model}, /eval/latency."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from evals.eval_suite import eval_fingerspelling, eval_word

router = APIRouter(prefix="/eval")


class EvalMetrics(BaseModel):
    model_name: str
    accuracy: float
    worst_class: str
    worst_class_accuracy: float
    sample_count: int


class MetricsResponse(BaseModel):
    models: list[EvalMetrics]


class ConfusionMatrixResponse(BaseModel):
    model_name: str
    labels: list[str]
    matrix: list[list[int]]


class LatencyResponse(BaseModel):
    model_name: str
    p50_ms: float
    p95_ms: float
    p99_ms: float
    mean_ms: float
    sample_count: int


def _get_result(model: str):
    if model == "fingerspelling":
        return eval_fingerspelling()
    elif model == "word":
        return eval_word()
    else:
        raise HTTPException(status_code=404, detail=f"Unknown model: {model}")


@router.get("/metrics", response_model=MetricsResponse)
async def get_metrics() -> MetricsResponse:
    """Latest eval metrics for all available models."""
    models = []
    for eval_fn, name in [(eval_fingerspelling, "fingerspelling"), (eval_word, "word")]:
        result = eval_fn()
        if result is not None:
            models.append(EvalMetrics(
                model_name=name,
                accuracy=round(result.accuracy, 4),
                worst_class=result.worst_class,
                worst_class_accuracy=round(result.worst_class_accuracy, 4),
                sample_count=result.sample_count,
            ))
    return MetricsResponse(models=models)


@router.get("/confusion-matrix/{model}", response_model=ConfusionMatrixResponse)
async def get_confusion_matrix(model: str) -> ConfusionMatrixResponse:
    """NxN confusion matrix for a specific model."""
    result = _get_result(model)
    if result is None:
        raise HTTPException(status_code=404, detail=f"No golden data for model: {model}")
    return ConfusionMatrixResponse(
        model_name=result.model_name,
        labels=result.confusion_labels,
        matrix=result.confusion_matrix,
    )


@router.get("/latency", response_model=list[LatencyResponse])
async def get_latency() -> list[LatencyResponse]:
    """Latency percentiles for all available models."""
    results = []
    for eval_fn, name in [(eval_fingerspelling, "fingerspelling"), (eval_word, "word")]:
        result = eval_fn()
        if result is not None:
            results.append(LatencyResponse(
                model_name=name,
                p50_ms=round(result.latency_p50_ms, 2),
                p95_ms=round(result.latency_p95_ms, 2),
                p99_ms=round(result.latency_p99_ms, 2),
                mean_ms=round(result.latency_mean_ms, 2),
                sample_count=result.sample_count,
            ))
    return results
