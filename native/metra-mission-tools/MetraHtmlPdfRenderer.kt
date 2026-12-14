package com.metra.missiontools

import android.content.Context
import android.net.Uri
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentAdapterLayoutCallback
import android.print.PrintDocumentAdapterWriteCallback
import android.print.PrintDocumentInfo
import android.util.Log
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReadableMap
import java.io.File
import kotlin.math.roundToInt

/**
 * Offscreen HTML printing with the same WebView options/media profile as
 * expo-print 15.0.8. The active task owns a strong WebView reference until native
 * cleanup completes. Only the classic fragmented report uses this renderer.
 */
internal class MetraHtmlPdfRenderer(private val context: Context) {
  companion object {
    // A native deadline, not a JS race or an extension of the QA time budget.
    const val PRINT_TIMEOUT_MS = 120_000L
    private const val POINTS_PER_INCH = 72
    private const val POINTS_PER_MIL = POINTS_PER_INCH / 1000.0
  }

  private val main = Handler(Looper.getMainLooper())
  private var activeTask: Task? = null
  @Volatile private var invalidated = false

  fun print(requestId: String, options: ReadableMap, promise: Promise) {
    main.post {
      if (invalidated) {
        reject(promise, "METRA_REPORT_PRINT_UNAVAILABLE", "Le moteur PDF a été fermé.", true)
        return@post
      }
      if (activeTask != null) {
        val cleanupFailed = activeTask?.lifecycle?.stage == MetraPrintLifecycle.Stage.SETTLED
        reject(promise, if (cleanupFailed) "METRA_REPORT_PRINT_CLEANUP" else "METRA_REPORT_PRINT_BUSY",
          if (cleanupFailed) "Le moteur PDF n’a pas pu être libéré. Rouvrez l’application avant de réessayer."
          else "Une impression PDF est déjà en cours.", false)
        return@post
      }
      val task = try {
        require(Regex("^[0-9-]{1,80}$").matches(requestId)) { "Invalid request" }
        val html = options.getString("html") ?: throw IllegalArgumentException("Missing HTML")
        require(html.isNotEmpty()) { "Empty HTML" }
        fun dimension(key: String, default: Int): Int {
          val value = if (options.hasKey(key) && !options.isNull(key)) options.getDouble(key) else default.toDouble()
          require(value.isFinite() && value >= 1 && value <= 20_000 && value == value.toInt().toDouble()) { "Invalid size" }
          return value.toInt()
        }
        val width = dimension("width", 612)
        val height = dimension("height", 792)
        val textZoom = if (options.hasKey("textZoom") && !options.isNull("textZoom")) dimension("textZoom", 100) else null
        val landscape = options.hasKey("orientation") && options.getString("orientation") == "landscape"
        Task(requestId, html, width, height, textZoom, landscape, promise)
      } catch (error: Exception) {
        // Creation failures before the task owns resources cannot leave work
        // behind. Task.start handles errors after ownership has been installed.
        reject(promise, "METRA_REPORT_PRINT_OPTIONS", "Les paramètres d’impression PDF sont invalides.", true, error)
        return@post
      }
      activeTask = task
      task.start()
    }
  }

  fun cancel(requestId: String, promise: Promise) {
    main.post {
      val task = activeTask
      if (task == null || task.requestId != requestId) {
        promise.resolve(false)
      } else {
        task.fail("METRA_REPORT_CANCELLED", "Génération annulée. Aucun PDF incomplet enregistré.")
        // Acknowledgement follows cancellation, close, onFinish and destroy.
        promise.resolve(task.cleanupComplete)
      }
    }
  }

  fun invalidate() {
    invalidated = true
    main.post {
      activeTask?.fail("METRA_REPORT_CANCELLED", "Le moteur PDF a été fermé.")
    }
  }

  private fun reject(promise: Promise, code: String, message: String, cleanupComplete: Boolean, cause: Exception? = null) {
    val info = Arguments.createMap()
    info.putBoolean("cleanupComplete", cleanupComplete)
    promise.reject(code, message, cause, info)
  }

  private inner class Task(
    val requestId: String,
    private var html: String?,
    private val width: Int,
    private val height: Int,
    private val textZoom: Int?,
    private val landscape: Boolean,
    private val promise: Promise,
  ) {
    val lifecycle = MetraPrintLifecycle()
    var cleanupComplete = false
      private set
    private val started = SystemClock.elapsedRealtime()
    private val cancellation = CancellationSignal()
    private var webView: WebView? = null
    private var document: PrintDocumentAdapter? = null
    private var descriptor: ParcelFileDescriptor? = null
    private var output: File? = null
    private var numberOfPages = 0
    private val timeout = Runnable {
      fail("METRA_REPORT_PRINT_TIMEOUT", "L’impression de ce fragment a dépassé le délai prévu.")
    }

    private fun trace(event: String) {
      // Counts/timings only; never HTML, text, file paths or customer data.
      Log.i("MetraPdf", "METRA_REPORT_NATIVE_PRINT event=$event elapsedMs=${SystemClock.elapsedRealtime() - started}")
    }

    fun start() {
      if (!lifecycle.beginLoading()) return
      main.postDelayed(timeout, PRINT_TIMEOUT_MS)
      trace("load")
      try {
        val file = File.createTempFile("metra-classic-print-", ".pdf", context.cacheDir)
        output = file
        descriptor = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_TRUNCATE or ParcelFileDescriptor.MODE_WRITE_ONLY)
        val view = WebView(context)
        webView = view
        view.settings.defaultTextEncodingName = "UTF-8"
        textZoom?.let { view.settings.textZoom = it }
        view.webViewClient = object : WebViewClient() {
          override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean = false

          override fun onPageFinished(view: WebView, url: String) {
            // Some WebView versions deliver this more than once. One layout,
            // one write and one terminal callback are allowed for a task.
            if (!lifecycle.beginLayout()) return
            trace("layout")
            try {
              val attributes = attributes()
              val pageHeight = POINTS_PER_MIL * attributes.mediaSize!!.heightMils
              numberOfPages = 1 + (view.contentHeight / pageHeight).toInt()
              val adapter = view.createPrintDocumentAdapter("Document")
              document = adapter
              adapter.onStart()
              adapter.onLayout(null, attributes, cancellation, object : PrintDocumentAdapterLayoutCallback() {
                override fun onLayoutFinished(info: PrintDocumentInfo, changed: Boolean) {
                  // Let the layout callback return before entering the next
                  // native phase, including implementations that call it inline.
                  main.post {
                    if (!lifecycle.beginWrite()) return@post
                    trace("write")
                    try {
                      val destination = descriptor ?: throw IllegalStateException("Missing PDF descriptor")
                      adapter.onWrite(arrayOf(PageRange.ALL_PAGES), destination, cancellation, object : PrintDocumentAdapterWriteCallback() {
                        override fun onWriteFinished(pages: Array<PageRange>) {
                          // Never destroy a WebView while its native write
                          // completion callback is still on the stack.
                          main.post writeFinished@{
                            if (lifecycle.stage != MetraPrintLifecycle.Stage.WRITING) return@writeFinished
                            if (output?.length()?.let { it > 0L } == true) finish(null, null)
                            else fail("METRA_REPORT_PRINT_EMPTY", "Le moteur d’impression a produit un fichier vide.")
                          }
                        }

                        override fun onWriteFailed(error: CharSequence?) {
                          main.post { fail("METRA_REPORT_PRINT_WRITE", "Le moteur n’a pas pu écrire le fragment PDF.") }
                        }

                        override fun onWriteCancelled() {
                          main.post { fail("METRA_REPORT_CANCELLED", "Génération annulée. Aucun PDF incomplet enregistré.") }
                        }
                      })
                    } catch (error: Exception) {
                      fail("METRA_REPORT_PRINT_WRITE", "Le moteur n’a pas pu écrire le fragment PDF.", error)
                    }
                  }
                }

                override fun onLayoutFailed(error: CharSequence?) {
                  main.post { fail("METRA_REPORT_PRINT_LAYOUT", "Le moteur n’a pas pu mettre en page le fragment PDF.") }
                }

                override fun onLayoutCancelled() {
                  main.post { fail("METRA_REPORT_CANCELLED", "Génération annulée. Aucun PDF incomplet enregistré.") }
                }
              }, null)
            } catch (error: Exception) {
              fail("METRA_REPORT_PRINT_LAYOUT", "Le moteur n’a pas pu mettre en page le fragment PDF.", error)
            }
          }

          override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) fail("METRA_REPORT_PRINT_LOAD", "Le document à imprimer n’a pas pu être chargé.")
          }

          override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            fail("METRA_REPORT_PRINT_RENDERER_GONE", "Le moteur d’impression Android s’est arrêté.")
            return true
          }
        }
        val content = html ?: throw IllegalStateException("Missing HTML")
        html = null
        view.loadDataWithBaseURL(null, content, "text/html; charset=utf-8", "UTF-8", null)
      } catch (error: Exception) {
        fail("METRA_REPORT_PRINT_LOAD", "Le document à imprimer n’a pas pu être chargé.", error)
      }
    }

    private fun attributes(): PrintAttributes {
      var media = PrintAttributes.MediaSize("id", "label",
        (width / POINTS_PER_MIL).roundToInt(), (height / POINTS_PER_MIL).roundToInt())
      if (landscape) media = media.asLandscape()
      return PrintAttributes.Builder()
        .setMediaSize(media)
        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
        .setResolution(PrintAttributes.Resolution("id", "label", POINTS_PER_INCH, POINTS_PER_INCH))
        .build()
    }

    fun fail(code: String, message: String, cause: Exception? = null) = finish(code, message, cause)

    private fun finish(code: String?, message: String?, cause: Exception? = null) {
      if (Looper.myLooper() != Looper.getMainLooper()) {
        main.post { finish(code, message, cause) }
        return
      }
      lifecycle.finish({
        main.removeCallbacks(timeout)
        html = null
        val failures = mutableListOf<Exception>()
        fun release(action: () -> Unit) {
          try { action() } catch (error: Exception) { failures.add(error) }
        }
        release { cancellation.cancel() }
        release { document?.onFinish() }
        release { webView?.stopLoading() }
        release { webView?.webViewClient = WebViewClient() }
        release { webView?.destroy() }
        release { descriptor?.close() }
        if (code != null || failures.isNotEmpty()) {
          release {
            val file = output
            if (file != null && file.exists() && !file.delete()) throw IllegalStateException("Temporary PDF cleanup failed")
          }
        }
        if (failures.isNotEmpty()) throw IllegalStateException("Native print cleanup failed", failures.first())
        document = null
        webView = null
        descriptor = null
        cleanupComplete = true
        if (activeTask === this) activeTask = null
      }, { cleanupError ->
        trace(if (cleanupError != null) "cleanup-failed" else if (code == null) "finished" else "failed")
        if (cleanupError != null) {
          // Keep the task retained and reject later prints. A failed cleanup
          // must never be treated as permission to start another WebView.
          reject(promise, "METRA_REPORT_PRINT_CLEANUP", "Le moteur PDF n’a pas pu être libéré. Rouvrez l’application avant de réessayer.", false, cleanupError)
        } else if (code != null) {
          reject(promise, code, message ?: "Échec de l’impression du rapport.", true, cause)
        } else {
          val completedFile = output
          if (completedFile == null) {
            reject(promise, "METRA_REPORT_PRINT_RESULT", "Le moteur PDF n’a pas renvoyé de fichier.", true)
          } else {
            val result = Arguments.createMap()
            result.putString("uri", Uri.fromFile(completedFile).toString())
            result.putInt("numberOfPages", numberOfPages)
            promise.resolve(result)
          }
        }
      })
    }
  }
}
