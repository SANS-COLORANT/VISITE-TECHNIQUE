package com.metra.missiontools;

import java.util.ArrayList;
import java.util.List;

public final class MetraPrintLifecycleTest {
  private static void check(boolean value, String message) {
    if (!value) throw new AssertionError(message);
  }

  public static void main(String[] args) {
    normalAndDuplicates();
    for (int phase = 0; phase <= 3; phase++) cancelOrTimeoutAt(phase);
    cleanupFailure();
    completionThrows();
    System.out.println("MetraPrintLifecycle: 7 lifecycle scenarios passed");
  }

  private static void normalAndDuplicates() {
    MetraPrintLifecycle state = new MetraPrintLifecycle();
    check(!state.beginWrite(), "write cannot precede layout");
    check(!state.beginLayout(), "layout cannot precede loading");
    check(state.beginLoading(), "loading starts");
    check(state.beginLayout(), "first page-finished starts layout");
    check(!state.beginLayout(), "duplicate page-finished ignored");
    check(state.beginWrite(), "layout callback starts write");
    check(!state.beginWrite(), "duplicate layout callback ignored");
    List<String> events = new ArrayList<>();
    check(state.finish(() -> events.add("cleanup"), error -> {
      check(error == null, "successful cleanup");
      check(state.getStage() == MetraPrintLifecycle.Stage.SETTLED, "settled before JS resolution");
      events.add("resolve");
    }), "write finished settles");
    check(events.equals(List.of("cleanup", "resolve")), "cleanup precedes resolution");
    check(!state.finish(() -> { throw new AssertionError("duplicate cleanup"); }, error -> {
      throw new AssertionError("late callback resolves twice");
    }), "late write/error ignored");
    check(!state.beginLayout() && !state.beginWrite(), "late callbacks never restart");
  }

  private static void cancelOrTimeoutAt(int phase) {
    MetraPrintLifecycle state = new MetraPrintLifecycle();
    if (phase >= 1) check(state.beginLoading(), "loading");
    if (phase >= 2) check(state.beginLayout(), "layout");
    if (phase >= 3) check(state.beginWrite(), "write");
    List<String> events = new ArrayList<>();
    state.finish(() -> {
      events.add("cancel-native");
      check(state.getStage() == MetraPrintLifecycle.Stage.SETTLING, "terminal guard before cancellation");
      // CancellationSignal.cancel / adapter.onFinish / WebView.destroy may
      // synchronously invoke another completion callback. It must do nothing.
      check(!state.finish(() -> { throw new AssertionError("reentrant cleanup"); }, ignored -> {
        throw new AssertionError("reentrant settlement");
      }), "reentrant callback blocked");
      check(!state.beginWrite(), "late layout during cleanup blocked");
      events.add("destroy");
      events.add("close");
    }, error -> {
      check(error == null, "cleanup succeeded");
      events.add("reject");
    });
    check(events.equals(List.of("cancel-native", "destroy", "close", "reject")), "reject only after cleanup");
    check(!state.isActive(), "cancel/timeout terminal in every stage");
  }

  private static void cleanupFailure() {
    MetraPrintLifecycle state = new MetraPrintLifecycle();
    Exception original = new Exception("destroy failed");
    state.beginLoading();
    state.finish(() -> { throw original; }, error -> {
      check(error == original, "cleanup failure is surfaced, not success");
      check(!state.isActive(), "failure still fences off late callbacks");
    });
    check(!state.finish(() -> {}, ignored -> { throw new AssertionError("second settlement"); }), "no second settlement after cleanup failure");
  }

  private static void completionThrows() {
    MetraPrintLifecycle state = new MetraPrintLifecycle();
    try {
      state.finish(() -> {}, ignored -> { throw new IllegalStateException("bridge closed"); });
      throw new AssertionError("completion failure expected");
    } catch (IllegalStateException expected) {
      check(state.getStage() == MetraPrintLifecycle.Stage.SETTLED, "bridge failure cannot reopen task");
    }
  }
}
