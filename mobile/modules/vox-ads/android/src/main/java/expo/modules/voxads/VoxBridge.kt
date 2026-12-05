package expo.modules.voxads

import android.app.Activity
import android.content.Context
import androidx.lifecycle.LifecycleOwner
import io.voxexchange.sdk.VoxAppIdentity
import io.voxexchange.sdk.VoxConsent
import io.voxexchange.sdk.VoxNoFillException
import io.voxexchange.sdk.VoxSdk

/** Version of the vendored VOX SDK for Android; equal to the dependency in ../../../../../../build.gradle. */
internal const val VOX_SDK_ANDROID_VERSION = "1.1.1"

/**
 * What the Android bridge shares with the iOS one (ios/VoxAdsModule.swift):
 * - every request names the app through the address JS gives (VOX_APP_PAGE_URL), so Hybrid
 *   does not record it on its fallback website;
 * - gdpr 1 with no consent string: the SSP serves only non-personalised ads (owner 2026-11-03);
 * - "no ad for this place" reaches JS as the message "no-fill".
 *
 * Unlike iOS, the Android SDK takes the request language from the device locale: it has no
 * field for the language chosen in the app.
 */
internal object VoxBridge {
  fun ensureInitialized(context: Context) {
    VoxSdk.initialize(context.applicationContext)
    VoxConsent.set(gdprApplies = 1)
  }

  fun nameTheApp(pageUrl: String) {
    VoxSdk.appIdentity = VoxAppIdentity.Custom(pageUrl)
  }

  fun failureMessage(error: Throwable): String =
    if (error is VoxNoFillException) "no-fill" else error.message ?: error.javaClass.simpleName

  /** The React activity: the SDK scopes its observers to a LifecycleOwner. */
  fun hostActivity(activity: Activity?): Activity? = activity?.takeIf { it is LifecycleOwner && !it.isFinishing }
}
