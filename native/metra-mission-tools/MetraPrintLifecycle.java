package com.metra.missiontools;

/**
 * One HTML print operation, confined to Android's main thread. The terminal
 * state is entered before cleanup, because cancellation/destroy can themselves
 * synchronously deliver layout/write callbacks. Completion is delivered only
 * after all cleanup has been attempted.
 */
public final class MetraPrintLifecycle {
  public enum Stage { CREATED, LOADING, LAYOUT, WRITING, SETTLING, SETTLED }

  public interface Cleanup { void run() throws Exception; }
  public interface Completion { void run(Exception cleanupError); }

  private Stage stage = Stage.CREATED;

  public Stage getStage() { return stage; }

  public boolean beginLoading() { return advance(Stage.CREATED, Stage.LOADING); }
  public boolean beginLayout() { return advance(Stage.LOADING, Stage.LAYOUT); }
  public boolean beginWrite() { return advance(Stage.LAYOUT, Stage.WRITING); }

  private boolean advance(Stage expected, Stage next) {
    if (stage != expected) return false;
    stage = next;
    return true;
  }

  public boolean isActive() { return stage != Stage.SETTLING && stage != Stage.SETTLED; }

  public boolean finish(Cleanup cleanup, Completion completion) {
    if (!isActive()) return false;
    stage = Stage.SETTLING;
    Exception cleanupError = null;
    try { cleanup.run(); }
    catch (Exception error) { cleanupError = error; }
    stage = Stage.SETTLED;
    completion.run(cleanupError);
    return true;
  }
}
