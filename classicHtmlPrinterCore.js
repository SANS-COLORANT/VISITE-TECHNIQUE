// Native settlement is the only completion signal. There is deliberately no
// Promise.race: a timed out WebView must be cancelled and destroyed before a
// replacement starts or any of its pages enter the assembled PDF.
const RETRYABLE_CODES = new Set([
  'METRA_REPORT_PRINT_TIMEOUT',
  'METRA_REPORT_PRINT_RENDERER_GONE',
  'METRA_REPORT_PRINT_WRITE',
]);
const CANCEL_POLL_MS = 200;
let requestSequence = 0;

function nativeError(error, attempt, cleanupComplete = error?.userInfo?.cleanupComplete === true) {
  const out = error instanceof Error ? error : new Error(error?.message || 'Échec de l’impression du rapport.');
  out.code = error?.code || 'METRA_REPORT_PRINT_FAILED';
  out.metraNativePrint = true;
  out.nativePrintSettled = cleanupComplete;
  out.retryExhausted = attempt === 2;
  return out;
}

function cancelled(attempt, cleanupComplete = true) {
  return nativeError(Object.assign(new Error('Génération annulée. Aucun PDF incomplet enregistré.'), {
    code: 'METRA_REPORT_CANCELLED',
  }), attempt, cleanupComplete);
}

export function createClassicHtmlPrinter({
  platform, nativeModule, expoPrint, removeFile,
  now = () => Date.now(),
  schedule = (fn, delay) => setInterval(fn, delay),
  unschedule = (timer) => clearInterval(timer),
}) {
  return async function printClassicHtmlToFile(options, { shouldCancel, onAttempt } = {}) {
    if (shouldCancel?.()) throw cancelled(1);
    if (platform !== 'android') return expoPrint(options);
    if (typeof nativeModule?.printHtmlToFile !== 'function' || typeof nativeModule?.cancelHtmlPrint !== 'function') {
      throw nativeError(Object.assign(new Error('Le moteur PDF Android est indisponible. Une mise à jour de l’application est nécessaire.'), {
        code: 'METRA_REPORT_PRINT_UNAVAILABLE',
      }), 1, true);
    }
    const started = now();
    function diagnostic(event, attempt, code) {
      try { onAttempt?.({ event, attempt, elapsedMs: now() - started, ...(code ? { code } : {}) }); }
      catch (_) { /* A diagnostic cannot change the contents or outcome. */ }
    }
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      if (shouldCancel?.()) throw cancelled(attempt);
      const requestId = String(now()) + '-' + String(++requestSequence);
      let cancelRequested = false;
      let timer;
      let cancellationFailure;
      const requestCancel = () => {
        if (cancelRequested) return;
        let wanted = false;
        try { wanted = !!shouldCancel?.(); }
        catch (error) { cancellationFailure = error; wanted = true; }
        if (!wanted) return;
        cancelRequested = true;
        diagnostic('cancel', attempt);
        // The print promise settles after the native cleanup. Cancelling is
        // idempotent and its separate acknowledgement is never a substitute.
        try {
          Promise.resolve(nativeModule.cancelHtmlPrint(requestId)).catch((error) => {
            cancellationFailure = error;
          });
        } catch (error) { cancellationFailure = error; }
      };
      diagnostic('start', attempt);
      try {
        const pending = nativeModule.printHtmlToFile(requestId, options);
        timer = schedule(requestCancel, CANCEL_POLL_MS);
        const result = await pending;
        requestCancel();
        if (cancelRequested) {
          // A successful write can race with the UI cancellation. Its file has
          // not reached the caller or assembler; remove it before rejecting.
          try { if (result?.uri) await removeFile(result.uri); }
          catch (error) {
            throw nativeError(Object.assign(new Error('Le fichier PDF temporaire n’a pas pu être libéré.'), {
              code: 'METRA_REPORT_PRINT_CLEANUP', cause: error,
            }), attempt, false);
          }
          if (cancellationFailure) throw nativeError(cancellationFailure, attempt, true);
          throw cancelled(attempt);
        }
        if (!result?.uri) {
          throw nativeError(Object.assign(new Error('Le moteur PDF n’a pas renvoyé de fichier.'), {
            code: 'METRA_REPORT_PRINT_RESULT',
          }), attempt, true);
        }
        diagnostic('finish', attempt);
        return result;
      } catch (error) {
        const failure = nativeError(error, attempt, error?.nativePrintSettled ?? (error?.userInfo?.cleanupComplete === true));
        diagnostic('error', attempt, failure.code);
        if (failure.code === 'METRA_REPORT_PRINT_CLEANUP') throw failure;
        if (cancelRequested && failure.nativePrintSettled) {
          if (cancellationFailure) throw nativeError(cancellationFailure, attempt, true);
          throw cancelled(attempt);
        }
        if (attempt === 1 && RETRYABLE_CODES.has(failure.code) && failure.nativePrintSettled && !shouldCancel?.()) {
          diagnostic('retry', attempt, failure.code);
          continue;
        }
        throw failure;
      } finally {
        if (timer !== undefined) unschedule(timer);
      }
    }
    throw new Error('Unreachable print attempt');
  };
}
