import unittest

from scoring import score


class ScoreTests(unittest.TestCase):
    def test_relative_weights(self):
        for scale in (1, 10):
            self.assertAlmostEqual(
                score({"a": 3 * scale, "b": scale}, {"b": 2, "a": 10}), 8
            )

    def test_zero_weight_ignores_rating(self):
        self.assertEqual(score({"a": 1, "b": 0}, {"a": 6, "b": 10}), 6)

    def test_invalid_inputs(self):
        for weight, rating in [(0, 5), (-1, 5), (1, 11), (1, -1), (1, float("nan"))]:
            with self.subTest(weight=weight, rating=rating), self.assertRaises(ValueError):
                score({"a": weight}, {"a": rating})

    def test_missing_rating(self):
        with self.assertRaises(ValueError):
            score({"a": 1}, {})
