"""Compare outcomes using the same set of personal priorities."""

from math import isfinite


def score(weights: dict[str, float], ratings: dict[str, float]) -> float:
    """Return a weighted average on a 0–10 scale."""
    if weights.keys() != ratings.keys():
        raise ValueError("Provide one rating for each priority.")
    if any(not isfinite(w) or w < 0 for w in weights.values()):
        raise ValueError("Weights must be finite and nonnegative.")
    total = sum(weights.values())
    if not total or not isfinite(total):
        raise ValueError("Total weight must be positive and finite.")
    if any(not 0 <= r <= 10 for r in ratings.values()):
        raise ValueError("Ratings must be between 0 and 10.")
    return sum((w / total) * ratings[key] for key, w in weights.items())


if __name__ == "__main__":
    priorities = {"family": 5, "growth": 3, "income": 2}
    outcomes = {
        "Stay near family": {"family": 9, "growth": 6, "income": 7},
        "Move closer to work": {"family": 5, "growth": 9, "income": 9},
    }
    for name, ratings in outcomes.items():
        print(f"{name}: {score(priorities, ratings):.1f}/10")
