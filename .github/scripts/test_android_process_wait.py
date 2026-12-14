#!/usr/bin/env python3
"""Deterministic startup-wait regressions; no ADB, emulator or wall-clock wait."""
import subprocess
import unittest
from unittest.mock import patch

import android_emulator_smoke as ui


class Clock:
    def __init__(self):
        self.value = 0.0
        self.sleeps = []

    def now(self):
        return self.value

    def sleep(self, seconds):
        self.sleeps.append(seconds)
        self.value += seconds


class WaitForAppProcessTests(unittest.TestCase):
    def test_transient_negative_keeps_waiting_for_two_spaced_positives(self):
        clock = Clock()
        observations = iter([True, False, True, True])
        sampled_at = []

        def probe():
            sampled_at.append(clock.now())
            return next(observations)

        self.assertTrue(ui.wait_for_app_process(90, probe=probe, clock=clock.now, sleep=clock.sleep))
        self.assertEqual(sampled_at, [0, 1, 2, 3])
        self.assertEqual(clock.sleeps, [1, 1, 1])

    def test_absent_process_exhausts_the_original_deadline(self):
        clock = Clock()
        sampled_at = []

        def probe():
            sampled_at.append(clock.now())
            return False

        self.assertFalse(ui.wait_for_app_process(90, probe=probe, clock=clock.now, sleep=clock.sleep))
        self.assertEqual(clock.now(), 90)
        self.assertEqual(sampled_at, list(range(90)))
        self.assertEqual(len(clock.sleeps), 90)

    def test_stable_process_needs_exactly_two_observations(self):
        clock = Clock()
        observations = iter([True, True])
        self.assertTrue(ui.wait_for_app_process(90, probe=lambda: next(observations), clock=clock.now, sleep=clock.sleep))
        self.assertEqual(clock.sleeps, [1])
        self.assertEqual(clock.now(), 1)

    def test_one_positive_at_the_deadline_is_not_stable(self):
        clock = Clock()
        self.assertFalse(ui.wait_for_app_process(0.5, probe=lambda: True, clock=clock.now, sleep=clock.sleep))
        self.assertEqual(clock.sleeps, [0.5])
        self.assertEqual(clock.now(), 0.5)

    def test_probe_exceptions_are_not_swallowed_or_retried(self):
        for error in [RuntimeError("ADB unavailable"), subprocess.TimeoutExpired("adb", 12)]:
            with self.subTest(error=type(error).__name__):
                clock = Clock()

                def probe():
                    raise error

                with self.assertRaises(type(error)) as caught:
                    ui.wait_for_app_process(90, probe=probe, clock=clock.now, sleep=clock.sleep)
                self.assertIs(caught.exception, error)
                self.assertEqual(clock.sleeps, [])

    def test_existing_process_probe_still_handles_its_adb_timeouts(self):
        clock = Clock()
        responses = [subprocess.TimeoutExpired("pidof", 12), subprocess.TimeoutExpired("ps", 20), "3900\n", "3900\n"]
        with patch.object(ui, "adb", side_effect=responses) as adb:
            self.assertTrue(ui.wait_for_app_process(90, clock=clock.now, sleep=clock.sleep))
        self.assertEqual(adb.call_count, 4)
        self.assertEqual(clock.sleeps, [1, 1])

    def test_a_slow_final_probe_cannot_report_success_after_the_deadline(self):
        clock = Clock()
        observations = iter([0, 2])

        def probe():
            clock.value += next(observations)
            return True

        self.assertFalse(ui.wait_for_app_process(2, probe=probe, clock=clock.now, sleep=clock.sleep))
        self.assertEqual(clock.sleeps, [1])


if __name__ == "__main__":
    unittest.main()
