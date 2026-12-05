package expo.modules.voxads

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.view.View
import androidx.lifecycle.LifecycleOwner
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import io.voxexchange.sdk.VoxAdDialog

/**
 * Android bridge to the VOX SDK (Hybrid SSP), the twin of ios/VoxAdsModule.swift. Used only by
 * the Ads section (Settings > Ads); nothing else in the app requests ads. The Android SDK has
 * no native ads and no "last answer" record, so VoxNativeAd, lastAdInfo and setAppStoreId do
 * not exist here and the JS side falls back as it does without a bridge.
 */
class VoxAdsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VoxAds")

    Constant("sdkName") { "VOX SDK 1" }
    Constant("sdkVersion") { VOX_SDK_ANDROID_VERSION }

    OnCreate {
      appContext.reactContext?.let { VoxBridge.ensureInitialized(it) }
    }

    // Interstitial: the SDK's full-screen dialog. Resolves once the creative is on screen,
    // rejects with "no-fill" when the place has no ad (the JS then tries the next place).
    AsyncFunction("showFullScreen") { placeId: String, closeButtonDelay: Double, pageUrl: String, _: String, promise: Promise ->
      val activity = VoxBridge.hostActivity(appContext.currentActivity)
      if (activity == null) {
        promise.reject("E_NO_ACTIVITY", "No activity to present the ad from", null)
        return@AsyncFunction
      }
      VoxBridge.ensureInitialized(activity)
      VoxBridge.nameTheApp(pageUrl)
      FullScreenAd(activity, placeId, closeButtonDelay, promise).show()
    }.runOnQueue(Queues.MAIN)

    View(VoxAdView::class) {
      Events("onAdLoaded", "onAdFailed", "onAdCompleted")

      Prop("placeId") { view: VoxAdView, value: String -> view.placeId = value }
      Prop("kind") { view: VoxAdView, value: String -> view.kind = value }
      Prop("pageUrl") { view: VoxAdView, value: String -> view.pageUrl = value }
      Prop("language") { view: VoxAdView, value: String -> view.language = value }
      Prop("closeButtonDelay") { view: VoxAdView, value: Double -> view.closeButtonDelay = value }
      Prop("reloadKey") { view: VoxAdView, value: Int -> view.reloadKey = value }

      OnViewDidUpdateProps { view: VoxAdView -> view.loadIfNeeded() }
      OnViewDestroys { view: VoxAdView -> view.teardown() }
    }
  }
}

/**
 * One full-screen request. The SDK opens its dialog at once with a loader and has no "loaded"
 * callback, so the creative counts as shown when the dialog's WebView becomes visible; a dialog
 * that closes before that without an error ends the request as "no-fill".
 */
private class FullScreenAd(
  private val activity: Activity,
  private val placeId: String,
  private val closeButtonDelay: Double,
  private val promise: Promise,
) {
  private val handler = Handler(Looper.getMainLooper())
  private var settled = false
  private var startedAt = 0L

  fun show() {
    val owner = activity as LifecycleOwner
    val dialog = try {
      VoxAdDialog.create(context = activity, placeId = placeId, lifecycleOwner = owner, viewModelStoreOwner = null)
    } catch (error: Exception) {
      promise.reject("E_VOX_AD", VoxBridge.failureMessage(error), error)
      return
    }
    dialog.setTimeToShowClose((closeButtonDelay * 1000).toLong())
    dialog.setOnError { error -> settle { promise.reject("E_VOX_AD", VoxBridge.failureMessage(error), error) } }
    dialog.setOnClose { settle { promise.resolve(null) } }
    val webView: View? = dialog.findViewById(io.voxexchange.sdk.R.id.web_view)
    startedAt = System.currentTimeMillis()
    dialog.showBanner()
    watch(dialog, webView)
  }

  private fun watch(dialog: VoxAdDialog, webView: View?) {
    handler.postDelayed({
      when {
        settled -> Unit
        webView != null && webView.isShown -> settle { promise.resolve(null) }
        !dialog.isShowing -> settle { promise.reject("E_VOX_AD", "no-fill", null) }
        System.currentTimeMillis() - startedAt > TIMEOUT_MS -> settle {
          dialog.dismiss()
          promise.reject("E_VOX_AD", "timeout", null)
        }
        else -> watch(dialog, webView)
      }
    }, POLL_MS)
  }

  private fun settle(block: () -> Unit) {
    if (settled) return
    settled = true
    block()
  }

  companion object {
    private const val POLL_MS = 250L
    private const val TIMEOUT_MS = 20_000L
  }
}
