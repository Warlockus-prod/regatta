package expo.modules.voxads

import android.content.Context
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import androidx.lifecycle.LifecycleOwner
import androidx.media3.common.Player
import androidx.media3.ui.PlayerView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import io.voxexchange.sdk.VoxVideoAdView
import io.voxexchange.sdk.VoxWebAdView

/**
 * Inline VOX placement on Android: a web banner (`kind == "banner"`, VoxWebAdView) or a VAST
 * video (`kind == "video"`, VoxVideoAdView); the twin of ios/VoxAdView.swift.
 *
 * The Android SDK reports only errors (`setOnError`, VoxNoFillException for "no ad"), not a
 * loaded ad or a finished video. The bridge watches the SDK's own views instead: the creative
 * is loaded when its WebView or player becomes visible (the SDK keeps them gone until then)
 * and the SDK has sized its container to the creative, which gives `onAdLoaded` its height;
 * the video is complete when the player reaches its end (`onAdCompleted`, the reward).
 */
class VoxAdView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onAdLoaded by EventDispatcher()
  private val onAdFailed by EventDispatcher()
  private val onAdCompleted by EventDispatcher()

  var placeId = ""
  var kind = "banner"
  var pageUrl = ""
  var language = ""
  var closeButtonDelay = 0.0
  var reloadKey = 0

  // The SDK adds and sizes its own child views; React Native would not lay them out.
  override val shouldUseAndroidLayout = true

  private var loadedSignature: String? = null
  private var pendingLoad = false
  private var generation = 0
  private var ad: View? = null
  private var layoutListener: ViewTreeObserver.OnGlobalLayoutListener? = null
  private var player: Player? = null
  private var playerListener: Player.Listener? = null

  init {
    clipChildren = true
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (pendingLoad) loadIfNeeded()
  }

  override fun onDetachedFromWindow() {
    // Ads live only on the Ads screens: once this slot leaves the screen nothing it created
    // may keep loading, refreshing or playing. Coming back loads a fresh ad.
    teardown()
    super.onDetachedFromWindow()
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    // The first props can arrive before Yoga gives the slot a width.
    if (pendingLoad && width > 0) post { loadIfNeeded() }
  }

  fun loadIfNeeded() {
    // No request without the app's address (Hybrid would record it on its fallback website)
    // or the app's language (kept for parity with iOS: the Android SDK sends the device's).
    if (placeId.isEmpty() || pageUrl.isEmpty() || language.isEmpty()) return
    if (width <= 0 || !isAttachedToWindow) {
      pendingLoad = true
      return
    }
    val signature = "$kind|$placeId|$pageUrl|$language|$reloadKey"
    if (signature == loadedSignature) return
    loadedSignature = signature
    pendingLoad = false
    load()
  }

  fun teardown() {
    generation += 1
    loadedSignature = null
    pendingLoad = true
    detachAd()
  }

  private fun detachAd() {
    layoutListener?.let { viewTreeObserver.takeIf { it.isAlive }?.removeOnGlobalLayoutListener(it) }
    layoutListener = null
    playerListener?.let { listener -> player?.removeListener(listener) }
    player?.pause()
    playerListener = null
    player = null
    when (val current = ad) {
      is VoxWebAdView -> current.clear()
      is VoxVideoAdView -> current.clear()
    }
    ad = null
    removeAllViews()
  }

  private fun load() {
    detachAd()
    generation += 1
    val current = generation
    val activity = VoxBridge.hostActivity(appContext.currentActivity)
    if (activity == null) {
      onAdFailed(mapOf("message" to "No activity to show the ad in"))
      return
    }
    VoxBridge.ensureInitialized(activity)
    VoxBridge.nameTheApp(pageUrl)
    val owner = activity as LifecycleOwner
    val delayMs = (closeButtonDelay * 1000).toLong()
    val onError: (Exception) -> Unit = { error ->
      post {
        if (current == generation) onAdFailed(mapOf("message" to VoxBridge.failureMessage(error)))
      }
    }

    val view: View = try {
      if (kind == "video") {
        VoxVideoAdView.create(context = activity, placeId = placeId, lifecycleOwner = owner, viewModelStoreOwner = null).apply {
          setTimeToShowClose(delayMs)
          setOnError(onError)
        }
      } else {
        VoxWebAdView.create(context = activity, placeId = placeId, lifecycleOwner = owner, viewModelStoreOwner = null).apply {
          setTimeToShowClose(delayMs)
          setOnError(onError)
        }
      }
    } catch (error: Exception) {
      onError(error)
      return
    }

    addView(view, LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    ad = view
    watchCreative(view, current)
    when (view) {
      is VoxWebAdView -> view.loadAd()
      is VoxVideoAdView -> view.loadAd()
    }
  }

  /** Reports the loaded creative once, and hooks the video player's end for the reward. */
  private fun watchCreative(view: View, current: Int) {
    val video = view is VoxVideoAdView
    val content: View? = view.findViewById(if (video) io.voxexchange.sdk.R.id.player_view else io.voxexchange.sdk.R.id.web_view)
    val frame: View? = view.findViewById(if (video) io.voxexchange.sdk.R.id.video_player_layout else io.voxexchange.sdk.R.id.container_layout)
    var reported = false
    val listener = ViewTreeObserver.OnGlobalLayoutListener {
      if (current != generation) return@OnGlobalLayoutListener
      if (video) hookPlayer(content as? PlayerView, current)
      val sized = frame?.takeIf { it.height > 0 && it.width > 0 } ?: return@OnGlobalLayoutListener
      if (!reported && content?.isShown == true) {
        reported = true
        val density = resources.displayMetrics.density
        onAdLoaded(mapOf("width" to (sized.width / density).toDouble(), "height" to (sized.height / density).toDouble()))
      }
    }
    layoutListener = listener
    viewTreeObserver.addOnGlobalLayoutListener(listener)
  }

  private fun hookPlayer(view: PlayerView?, current: Int) {
    val next = view?.player ?: return
    if (next === player) return
    playerListener?.let { listener -> player?.removeListener(listener) }
    val listener = object : Player.Listener {
      override fun onPlaybackStateChanged(playbackState: Int) {
        if (playbackState == Player.STATE_ENDED && current == generation) onAdCompleted(emptyMap())
      }
    }
    next.addListener(listener)
    player = next
    playerListener = listener
  }
}
