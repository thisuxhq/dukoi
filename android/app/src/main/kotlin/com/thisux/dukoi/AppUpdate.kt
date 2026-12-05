package com.thisux.dukoi

import android.content.Context
import java.net.HttpURLConnection
import java.net.URL

/**
 * Checks dukoi.com/download/VERSION for a newer APK. Fails quietly when offline,
 * and caches the result for 6 hours unless the user checks by hand in Settings.
 */
data class UpdateInfo(val current: String, val latest: String)

object AppUpdate {
  const val APK_URL = "https://dukoi.com/download/dukoi.apk"
  private const val VERSION_URL = "https://dukoi.com/download/VERSION"
  private const val PREFS = "dukoi_update"
  private const val KEY_CHECKED_AT = "checked_at"
  private const val KEY_LATEST = "latest"
  private const val KEY_DISMISSED = "dismissed"
  private const val CACHE_MS = 6L * 60 * 60 * 1000
  private val SEMVER = Regex("^\\d+\\.\\d+\\.\\d+$")

  fun currentVersion(context: Context): String = runCatching {
    context.packageManager.getPackageInfo(context.packageName, 0).versionName
  }.getOrNull().orEmpty().ifBlank { "0.0.0" }

  /** True when [latest] is a newer x.y.z release than [current]. */
  fun isNewer(latest: String, current: String): Boolean {
    if (!SEMVER.matches(latest) || !SEMVER.matches(current)) return false
    val a = latest.split(".").map(String::toInt)
    val b = current.split(".").map(String::toInt)
    for (i in 0..2) {
      if (a[i] != b[i]) return a[i] > b[i]
    }
    return false
  }

  /** Call off the main thread. Returns UpdateInfo if a newer APK is published. */
  fun check(context: Context, force: Boolean = false): UpdateInfo? {
    val current = currentVersion(context)
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val now = System.currentTimeMillis()
    val cached = prefs.getString(KEY_LATEST, null)
    val checkedAt = prefs.getLong(KEY_CHECKED_AT, 0L)

    val latest = if (!force && cached != null && now - checkedAt < CACHE_MS) {
      cached
    } else {
      val fetched = fetchLatest() ?: return cached?.takeIf { isNewer(it, current) }?.let { UpdateInfo(current, it) }
      prefs.edit().putString(KEY_LATEST, fetched).putLong(KEY_CHECKED_AT, now).apply()
      fetched
    }
    return if (isNewer(latest, current)) UpdateInfo(current, latest) else null
  }

  fun isDismissed(context: Context, version: String): Boolean =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_DISMISSED, null) == version

  fun dismiss(context: Context, version: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_DISMISSED, version).apply()
  }

  private fun fetchLatest(): String? = runCatching {
    val conn = URL(VERSION_URL).openConnection() as HttpURLConnection
    conn.requestMethod = "GET"
    conn.connectTimeout = 3000
    conn.readTimeout = 4000
    if (conn.responseCode != 200) return@runCatching null
    conn.inputStream.bufferedReader().use { it.readText() }.trim().takeIf { SEMVER.matches(it) }
  }.getOrNull()
}
