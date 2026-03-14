"""Tests for landmark normalisation.

Verifies:
- Wrist (landmark 0) ends up at origin after normalisation
- All coordinates are bounded (no huge values)
- Zero bounding box (all same point) handled without division by zero
- Wrong input length raises ValueError
"""

import math
import pytest
from ml.normalisation import normalise_hand_landmarks


def _make_landmarks(coords: list[tuple[float, float, float]]) -> list[float]:
    """Flatten 21 (x,y,z) tuples to 63 floats."""
    flat: list[float] = []
    for x, y, z in coords:
        flat.extend([x, y, z])
    return flat


def _simple_hand() -> list[float]:
    """A simple hand with spread-out landmarks for testing."""
    # Wrist at (1.0, 2.0, 0.5), other landmarks spread around it
    coords: list[tuple[float, float, float]] = [(1.0, 2.0, 0.5)]
    for i in range(1, 21):
        coords.append((1.0 + i * 0.01, 2.0 + i * 0.02, 0.5 + i * 0.005))
    return _make_landmarks(coords)


class TestNormaliseHandLandmarks:
    def test_wrist_at_origin(self):
        """After normalisation, wrist (landmark 0) should be at (0, 0, 0)."""
        result = normalise_hand_landmarks(_simple_hand())
        assert result[0] == pytest.approx(0.0, abs=1e-10)
        assert result[1] == pytest.approx(0.0, abs=1e-10)
        assert result[2] == pytest.approx(0.0, abs=1e-10)

    def test_bounded_magnitude(self):
        """All normalised coordinates should be bounded [-1, 1]."""
        result = normalise_hand_landmarks(_simple_hand())
        for val in result:
            assert -1.5 <= val <= 1.5, f"Value {val} is out of expected bounds"

    def test_scale_invariance(self):
        """Scaling all landmarks by a factor should not change normalised output."""
        base = _simple_hand()
        scaled = [v * 3.0 for v in base]
        result_base = normalise_hand_landmarks(base)
        result_scaled = normalise_hand_landmarks(scaled)
        for a, b in zip(result_base, result_scaled):
            assert a == pytest.approx(b, abs=1e-10)

    def test_translation_invariance(self):
        """Translating all landmarks should not change normalised output."""
        base = _simple_hand()
        # Shift by (100, -50, 25)
        shifted: list[float] = []
        for i in range(0, len(base), 3):
            shifted.extend([base[i] + 100, base[i + 1] - 50, base[i + 2] + 25])
        result_base = normalise_hand_landmarks(base)
        result_shifted = normalise_hand_landmarks(shifted)
        for a, b in zip(result_base, result_shifted):
            assert a == pytest.approx(b, abs=1e-10)

    def test_zero_bbox_no_crash(self):
        """All landmarks at the same point should not crash (division by zero)."""
        same_point = _make_landmarks([(5.0, 5.0, 5.0)] * 21)
        result = normalise_hand_landmarks(same_point)
        # All should be zero (centered on wrist, no scaling because bbox=0)
        assert all(v == pytest.approx(0.0, abs=1e-10) for v in result)

    def test_wrong_length_raises(self):
        """Input with wrong number of values should raise ValueError."""
        with pytest.raises(ValueError, match="Expected 63"):
            normalise_hand_landmarks([1.0] * 42)

    def test_output_length(self):
        """Output should always be 63 floats."""
        result = normalise_hand_landmarks(_simple_hand())
        assert len(result) == 63

    def test_non_zero_landmarks_after_normalisation(self):
        """Non-wrist landmarks should NOT all be zero (unless degenerate)."""
        result = normalise_hand_landmarks(_simple_hand())
        non_wrist = result[3:]  # Skip first 3 (wrist)
        assert any(abs(v) > 1e-10 for v in non_wrist)
