package com.thisux.dukoi.ui

import androidx.compose.animation.core.animate
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.graphics.toArgb
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.thisux.dukoi.AppInfo
import com.thisux.dukoi.AppState
import com.thisux.dukoi.LogKind
import com.thisux.dukoi.LogLine
import com.thisux.dukoi.Phone
import com.thisux.dukoi.RequestDetail
import com.thisux.dukoi.RequestSummary
import com.thisux.dukoi.crashReason
import com.thisux.dukoi.formatUptime
import com.thisux.dukoi.ui.theme.Canvas
import com.thisux.dukoi.ui.theme.Card
import com.thisux.dukoi.ui.theme.Crashed
import com.thisux.dukoi.ui.theme.DeepRed
import com.thisux.dukoi.ui.theme.Faint
import com.thisux.dukoi.ui.theme.Ink
import com.thisux.dukoi.ui.theme.LogError
import com.thisux.dukoi.ui.theme.LogLive
import com.thisux.dukoi.ui.theme.LogNote
import com.thisux.dukoi.ui.theme.LogText
import com.thisux.dukoi.ui.theme.LogTime
import com.thisux.dukoi.ui.theme.Muted
import com.thisux.dukoi.ui.theme.Night
import com.thisux.dukoi.ui.theme.NightGrip
import com.thisux.dukoi.ui.theme.NightRaised
import com.thisux.dukoi.ui.theme.Restarting
import com.thisux.dukoi.ui.theme.SoftRed
import com.thisux.dukoi.ui.theme.Styles
import com.thisux.dukoi.ui.theme.Violet
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.URLEncoder

/** Release speed, in px per second, that counts as a flick. */
private const val FLING = 1500f

@Composable
fun AppScreen(
  app: AppInfo,
  logs: List<LogLine>,
  requests: List<RequestSummary> = emptyList(),
  onBack: () -> Unit,
  onAction: (String) -> Unit,
  onChanged: () -> Unit = {},
) {
  val crashed = app.state == AppState.CRASHED
  WithLogs(
    name = app.name,
    logs = logs,
    tall = crashed,
    requests = requests,
    appName = app.name,
    onRequestsChanged = onChanged,
  ) {
    BackLink("Apps", onBack)
    Column(Modifier.padding(horizontal = Gutter)) {
      Spacer(Modifier.height(12.dp))
      Text(app.name, style = Styles.Title.copy(fontSize = 44.sp, lineHeight = 48.sp))
      Spacer(Modifier.height(10.dp))
      StateLabel(app.state, bold = true)
      Spacer(Modifier.height(24.dp))
      if (crashed) CrashBanner(crashReason(app, logs), onRollBack = { onAction("rollback") }, onRetry = { onAction("restart") })
      else Details(app, onAction, onChanged)
    }
  }
}

/**
 * A screen with a dark logs sheet over its bottom: an app's or a database's.
 * [tall] starts the sheet higher, for a crash.
 * When [requests] is non-null, the sheet also offers a Requests tab with inspection and replay.
 */
@Composable
fun WithLogs(
  name: String,
  logs: List<LogLine>,
  tall: Boolean = false,
  requests: List<RequestSummary>? = null,
  appName: String? = null,
  onRequestsChanged: () -> Unit = {},
  content: @Composable ColumnScope.() -> Unit,
) {
  val density = LocalDensity.current
  val scope = rememberCoroutineScope()

  BoxWithConstraints(Modifier.fillMaxSize().background(Canvas)) {
    val (minPx, lowPx, highPx) = with(density) {
      Triple(96.dp.toPx(), (if (tall) 420.dp else 300.dp).toPx(), (maxHeight - 120.dp).toPx())
    }
    // The sheet stays wherever it's dragged to. The chevron opens or closes it fully.
    var heightPx by remember { mutableFloatStateOf(lowPx) }
    var settle by remember { mutableStateOf<Job?>(null) }
    val open = heightPx >= highPx - 1f

    Column(Modifier.fillMaxSize().statusBarsPadding(), content = content)

    LogsSheet(
      title = if (heightPx > (lowPx + highPx) / 2) "$name logs" else "Logs",
      lines = logs,
      requests = requests,
      appName = appName,
      onRequestsChanged = onRequestsChanged,
      open = open,
      onToggle = {
        settle?.cancel()
        settle = scope.launch {
          animate(heightPx, if (open) lowPx else highPx, animationSpec = tween(Durations.SHEET, easing = EaseDrawer)) { v, _ -> heightPx = v }
        }
      },
      onDrag = { delta ->
        settle?.cancel()
        heightPx = (heightPx - delta).coerceIn(minPx, highPx)
      },
      // A fast flick opens or closes it fully, carrying the finger's speed (a spring, no bounce).
      // Letting go close to an end snaps there.
      onRelease = { velocity ->
        val near = (highPx - lowPx) * 0.15f
        val target = when {
          velocity < -FLING -> highPx
          velocity > FLING -> lowPx
          heightPx > highPx - near -> highPx
          heightPx in (lowPx - near)..(lowPx + near) -> lowPx
          else -> null
        }
        if (target != null) {
          settle = scope.launch {
            animate(heightPx, target, initialVelocity = -velocity, animationSpec = spring(dampingRatio = 1f, stiffness = 420f)) { v, _ ->
              heightPx = v
            }
          }
        }
      },
      modifier = Modifier.align(Alignment.BottomCenter).height(with(density) { heightPx.toDp() }),
    )
  }
}

@Composable
private fun Details(app: AppInfo, onAction: (String) -> Unit, onChanged: () -> Unit) {
  val clipboard = LocalClipboardManager.current
  val toast = LocalToast.current
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  var editing by remember { mutableStateOf(false) }
  var managingAuth by remember { mutableStateOf(false) }
  var authBusy by remember { mutableStateOf(false) }
  // Tap a link to open it; the icons copy it or change how it's public.
  Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
    val url = app.publicUrl
    if (url != null) {
      LinkRow(
        "Public",
        url.removePrefix("https://"),
        Violet,
        onOpen = { openInTab(context, url) },
        onEdit = { editing = true },
      ) { clipboard.setText(AnnotatedString(url)); toast.show("URL copied") }
    } else {
      Row(Modifier.fillMaxWidth().background(Card).padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text("Public", style = Styles.Small.copy(fontSize = 12.sp, lineHeight = 16.sp))
          Text("Off", style = Styles.Log.copy(fontSize = 13.sp, lineHeight = 18.sp, color = Muted))
        }
        Text(
          "Make public",
          style = Styles.Label.copy(fontSize = 14.sp, fontWeight = Styles.Button.fontWeight),
          color = Violet,
          modifier = Modifier.tap { editing = true }.padding(vertical = 6.dp),
        )
      }
    }
    LinkRow("Wi-Fi", app.localUrl.removePrefix("http://"), Ink, onOpen = { openInTab(context, app.localUrl) }) {
      clipboard.setText(AnnotatedString(app.localUrl)); toast.show("URL copied")
    }
    Row(Modifier.fillMaxWidth().background(Card).padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
      Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text("Private access", style = Styles.Small.copy(fontSize = 12.sp, lineHeight = 16.sp))
        Text(
          if (app.auth) "On" else "Off",
          style = Styles.Log.copy(fontSize = 13.sp, lineHeight = 18.sp, color = if (app.auth) Ink else Muted),
        )
      }
      if (app.auth) {
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
          Text(
            "Copy link",
            style = Styles.Label.copy(fontSize = 14.sp, fontWeight = Styles.Button.fontWeight),
            color = Violet,
            modifier = Modifier.tap {
              if (authBusy) return@tap
              authBusy = true
              scope.launch {
                val res = withContext(Dispatchers.IO) { Phone.authStatus(app.name) }
                authBusy = false
                val token = res.token
                if (token != null) {
                  clipboard.setText(AnnotatedString(signInLink(app, token)))
                  toast.show("Sign-in link copied")
                } else {
                  toast.show(res.error ?: "Private access is off", error = true)
                }
              }
            }.padding(vertical = 6.dp),
          )
          Text(
            "Manage",
            style = Styles.Label.copy(fontSize = 14.sp, fontWeight = Styles.Button.fontWeight),
            color = Muted,
            modifier = Modifier.tap { managingAuth = true }.padding(vertical = 6.dp),
          )
        }
      } else {
        Text(
          if (authBusy) "Turning on…" else "Turn on",
          style = Styles.Label.copy(fontSize = 14.sp, fontWeight = Styles.Button.fontWeight),
          color = Violet,
          modifier = Modifier.tap {
            if (authBusy) return@tap
            authBusy = true
            scope.launch {
              val res = withContext(Dispatchers.IO) { Phone.enableAuth(app.name) }
              authBusy = false
              if (res.error != null) toast.show(res.error, error = true)
              else {
                toast.show("Private access is on")
                onChanged()
              }
            }
          }.padding(vertical = 6.dp),
        )
      }
    }
  }
  if (editing) PublicLinkSheet(app) { editing = false; onChanged() }
  if (managingAuth) PrivateAccessSheet(app, onChanged = onChanged, onDismiss = { managingAuth = false })
  // A template deployed on the phone: the next step is getting its code, so that
  // takes the stats card's place.
  val template = app.template
  if (template != null) {
    Spacer(Modifier.height(16.dp))
    MakeItYoursCard(template)
    Spacer(Modifier.height(16.dp))
  } else {
    Spacer(Modifier.height(12.dp))
    // Numbers only mean something while the app runs.
    val live = app.state == AppState.RUNNING
    StatsCard(
      listOf(
        (app.cpuPercent?.takeIf { live }?.let { "${Math.round(it)}%" } ?: "–") to "CPU",
        (app.memoryMb?.takeIf { live }?.let { "${Math.round(it)} MB" } ?: "–") to "Memory",
        (if (live) formatUptime(app.startedAt) else "–") to "Uptime",
      ),
    )
    Spacer(Modifier.height(12.dp))
  }
  Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
    SecondaryButton("Restart", Modifier.weight(1f), height = 44.dp, square = true) { onAction("restart") }
    if (app.state == AppState.STOPPED) {
      SecondaryButton("Start", Modifier.weight(1f), height = 44.dp, square = true) { onAction("start") }
    } else {
      SecondaryButton("Stop", Modifier.weight(1f), height = 44.dp, square = true) { onAction("stop") }
    }
  }
}

@Composable
private fun LinkRow(
  label: String,
  value: String,
  color: Color,
  onOpen: () -> Unit,
  onEdit: (() -> Unit)? = null,
  onCopy: (() -> Unit)?,
) {
  Row(Modifier.fillMaxWidth().background(Card).padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
    Column(Modifier.weight(1f).tap(onOpen), verticalArrangement = Arrangement.spacedBy(2.dp)) {
      Text(label, style = Styles.Small.copy(fontSize = 12.sp, lineHeight = 16.sp))
      Text(value, style = Styles.Log.copy(fontSize = 13.sp, lineHeight = 18.sp, color = color), maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
    if (onCopy != null) {
      CopyButton(Muted, 18.dp, 32.dp, onCopy)
    }
    if (onEdit != null) {
      Box(Modifier.size(32.dp).tap(onEdit), contentAlignment = Alignment.Center) { Icon("edit-02", 18.dp, Muted) }
    }
  }
}

@Composable
private fun CrashBanner(reason: String, onRollBack: () -> Unit, onRetry: () -> Unit) {
  Column(Modifier.fillMaxWidth().background(SoftRed).padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
      Icon("alert-02", 22.dp, Crashed)
      Text(reason, style = Styles.Body.copy(fontWeight = Styles.Button.fontWeight), color = DeepRed)
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
      Box(Modifier.weight(1f).height(44.dp).background(Violet).press(onRollBack), contentAlignment = Alignment.Center) {
        Text("Roll back", style = Styles.Button.copy(fontSize = 14.sp), color = Card)
      }
      Box(Modifier.weight(1f).height(44.dp).background(Card).press(onRetry), contentAlignment = Alignment.Center) {
        Text("Try again", style = Styles.Button.copy(fontSize = 14.sp), color = com.thisux.dukoi.ui.theme.Ink)
      }
    }
  }
}

/** Logs (and optionally HTTP requests) live in a dark sheet. Drag the handle to any height, or tap the chevron to open or close it fully. */
@Composable
private fun LogsSheet(
  title: String,
  lines: List<LogLine>,
  requests: List<RequestSummary>?,
  appName: String?,
  onRequestsChanged: () -> Unit,
  open: Boolean,
  onToggle: () -> Unit,
  onDrag: (Float) -> Unit,
  onRelease: (Float) -> Unit,
  modifier: Modifier,
) {
  val drag = rememberDraggableState(onDrag)
  val list = rememberLazyListState()
  val scope = rememberCoroutineScope()
  val toast = LocalToast.current
  var showRequests by remember { mutableStateOf(false) }
  var selectedId by remember { mutableStateOf<String?>(null) }
  var clearing by remember { mutableStateOf(false) }

  LaunchedEffect(lines.size, showRequests) {
    if (!showRequests && lines.isNotEmpty()) list.scrollToItem(lines.lastIndex)
  }

  Column(modifier.fillMaxWidth().background(Night).navigationBarsPadding()) {
    Column(
      Modifier.fillMaxWidth()
        .draggable(drag, Orientation.Vertical, onDragStopped = { onRelease(it) })
        .padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 14.dp),
    ) {
      Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) { Box(Modifier.size(40.dp, 4.dp).background(NightGrip)) }
      Spacer(Modifier.height(10.dp))
      Row(verticalAlignment = Alignment.CenterVertically) {
        if (requests == null) {
          Text(title, style = Styles.CardTitle.copy(fontSize = 18.sp, lineHeight = 22.sp, color = Color.White))
          Spacer(Modifier.width(10.dp))
          Dot(LogLive.copy(alpha = breathing()))
        } else {
          Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              modifier = Modifier.tap { showRequests = false },
            ) {
              Text(
                "Logs",
                style = Styles.CardTitle.copy(
                  fontSize = 17.sp,
                  lineHeight = 22.sp,
                  color = if (!showRequests) Color.White else LogTime,
                ),
              )
              if (!showRequests) Dot(LogLive.copy(alpha = breathing()))
            }
            Text(
              if (requests.isEmpty()) "Requests" else "Requests (${requests.size})",
              style = Styles.CardTitle.copy(
                fontSize = 17.sp,
                lineHeight = 22.sp,
                color = if (showRequests) Color.White else LogTime,
              ),
              modifier = Modifier.tap { showRequests = true },
            )
          }
        }
        Grow()
        if (showRequests && !requests.isNullOrEmpty() && appName != null) {
          Text(
            if (clearing) "Clearing…" else "Clear",
            style = Styles.Label.copy(fontSize = 13.sp),
            color = LogTime,
            modifier = Modifier.tap {
              if (clearing) return@tap
              clearing = true
              scope.launch {
                val err = withContext(Dispatchers.IO) { Phone.clearRequests(appName) }
                clearing = false
                if (err != null) toast.show(err, error = true)
                else {
                  toast.show("Cleared requests")
                  onRequestsChanged()
                }
              }
            }.padding(horizontal = 10.dp, vertical = 6.dp),
          )
        }
        Box(Modifier.size(32.dp).background(NightRaised).tap(onToggle), contentAlignment = Alignment.Center) {
          Icon(if (open) "arrow-down-01" else "arrow-up-01", 18.dp, Color.White)
        }
      }
    }
    if (!showRequests || requests == null) {
      if (lines.isEmpty()) {
        Text("No logs yet", style = Styles.Log.copy(color = LogTime), modifier = Modifier.padding(horizontal = 16.dp))
      }
      LazyColumn(state = list, modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
        items(lines) { line -> LogRow(line) }
        item { Spacer(Modifier.height(16.dp)) }
      }
    } else {
      val ordered = remember(requests) { requests.reversed() }
      if (ordered.isEmpty()) {
        Text(
          "No requests yet. Send a request to see it here.",
          style = Styles.Log.copy(color = LogTime),
          modifier = Modifier.padding(horizontal = 16.dp),
        )
      }
      LazyColumn(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        items(ordered, key = { it.id }) { req ->
          RequestRow(req) { selectedId = req.id }
        }
        item { Spacer(Modifier.height(16.dp)) }
      }
    }
  }

  val openId = selectedId
  if (openId != null && appName != null) {
    RequestDetailSheet(
      appName = appName,
      initialId = openId,
      onReplayed = onRequestsChanged,
      onDismiss = { selectedId = null },
    )
  }
}

@Composable
private fun RequestRow(req: RequestSummary, onClick: () -> Unit) {
  Row(
    Modifier.fillMaxWidth().background(NightRaised).tap(onClick).padding(horizontal = 12.dp, vertical = 10.dp),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(8.dp),
  ) {
    Text(
      if (req.status == 0) "ERR" else req.status.toString(),
      style = Styles.Log.copy(color = statusColor(req.status)),
      modifier = Modifier.width(30.dp),
    )
    Text(req.method, style = Styles.Log.copy(color = Color.White), maxLines = 1, modifier = Modifier.width(44.dp))
    Text(
      req.path,
      style = Styles.Log.copy(color = LogText),
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
      modifier = Modifier.weight(1f),
    )
    Text("${req.durationMs}ms", style = Styles.Log.copy(color = LogTime), maxLines = 1)
  }
}

private fun statusColor(status: Int): Color = when {
  status == 0 || status >= 500 -> LogError
  status >= 400 -> Restarting
  status >= 300 -> LogNote
  else -> LogLive
}

private fun signInLink(app: AppInfo, token: String): String {
  val base = app.publicUrl ?: app.localUrl
  return "$base/_dukoi/auth?token=${URLEncoder.encode(token, "UTF-8")}"
}

/** Manage proxy-level private access for an app: copy sign-in link/token, rotate, or turn off. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun PrivateAccessSheet(app: AppInfo, onChanged: () -> Unit, onDismiss: () -> Unit) {
  val clipboard = LocalClipboardManager.current
  val toast = LocalToast.current
  val scope = rememberCoroutineScope()
  val state = rememberModalBottomSheetState(skipPartiallyExpanded = true)

  var token by remember { mutableStateOf<String?>(null) }
  var busy by remember { mutableStateOf<String?>(null) }

  LaunchedEffect(app.name) {
    val res = withContext(Dispatchers.IO) { Phone.authStatus(app.name) }
    token = res.token
  }

  fun close() = scope.launch { state.hide() }.invokeOnCompletion { onDismiss() }

  ModalBottomSheet(
    onDismissRequest = onDismiss,
    sheetState = state,
    containerColor = Canvas,
    shape = RoundedCornerShape(topStart = 12.dp, topEnd = 12.dp),
    dragHandle = { Box(Modifier.padding(top = 10.dp).size(40.dp, 4.dp).background(Faint)) },
  ) {
    Column(Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = Gutter).padding(bottom = 24.dp)) {
      Spacer(Modifier.height(16.dp))
      Text("Private access", style = Styles.Section)
      Spacer(Modifier.height(8.dp))
      Text(
        "Visitors need the sign-in link or access token to open ${app.name}. Rotating the token signs out every browser.",
        style = Styles.Small.copy(fontSize = 14.sp, lineHeight = 20.sp),
      )
      Spacer(Modifier.height(16.dp))
      Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
        Row(
          Modifier.fillMaxWidth().background(Card).tap {
            val t = token ?: return@tap
            clipboard.setText(AnnotatedString(signInLink(app, t)))
            toast.show("Sign-in link copied")
          }.padding(horizontal = 16.dp, vertical = 14.dp),
          verticalAlignment = Alignment.CenterVertically,
        ) {
          Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text("One-click sign-in link", style = Styles.Body)
            Text("Opens in a browser and sets a 7-day cookie", style = Styles.Small)
          }
          Text("Copy", style = Styles.Label.copy(fontSize = 14.sp, fontWeight = Styles.Button.fontWeight), color = Violet)
        }
        Row(
          Modifier.fillMaxWidth().background(Card).tap {
            val t = token ?: return@tap
            clipboard.setText(AnnotatedString(t))
            toast.show("Access token copied")
          }.padding(horizontal = 16.dp, vertical = 14.dp),
          verticalAlignment = Alignment.CenterVertically,
        ) {
          Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text("Access token", style = Styles.Body)
            Text(
              token?.let { "${it.take(8)}••••••••" } ?: "Loading…",
              style = Styles.Log.copy(fontSize = 13.sp, color = Muted),
            )
          }
          Text("Copy", style = Styles.Label.copy(fontSize = 14.sp, fontWeight = Styles.Button.fontWeight), color = Violet)
        }
      }
      Spacer(Modifier.height(16.dp))
      PrimaryButton(busy ?: "Rotate token", busy = busy != null) {
        busy = "Rotating token"
        scope.launch {
          val res = withContext(Dispatchers.IO) { Phone.enableAuth(app.name, rotate = true) }
          busy = null
          if (res.error != null) toast.show(res.error, error = true)
          else {
            token = res.token
            toast.show("New access token ready")
            onChanged()
          }
        }
      }
      Spacer(Modifier.height(10.dp))
      Box(
        Modifier.fillMaxWidth().height(48.dp).background(SoftRed).then(
          if (busy != null) Modifier else Modifier.press {
            busy = "Turning off"
            scope.launch {
              val res = withContext(Dispatchers.IO) { Phone.disableAuth(app.name) }
              busy = null
              if (res.error != null) toast.show(res.error, error = true)
              else {
                toast.show("Private access is off")
                onChanged()
                close()
              }
            }
          },
        ),
        contentAlignment = Alignment.Center,
      ) {
        Text("Turn off private access", style = Styles.Button.copy(fontSize = 14.sp), color = Crashed)
      }
    }
  }
}

/** Full headers, body and Replay for one captured HTTP request. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RequestDetailSheet(
  appName: String,
  initialId: String,
  onReplayed: () -> Unit,
  onDismiss: () -> Unit,
) {
  val toast = LocalToast.current
  val scope = rememberCoroutineScope()
  val state = rememberModalBottomSheetState(skipPartiallyExpanded = true)

  var detail by remember(initialId) { mutableStateOf<RequestDetail?>(null) }
  var loading by remember(initialId) { mutableStateOf(true) }
  var error by remember(initialId) { mutableStateOf<String?>(null) }
  var replaying by remember { mutableStateOf(false) }
  var pane by remember { mutableIntStateOf(0) } // 0 = Request, 1 = Response

  LaunchedEffect(appName, initialId) {
    loading = true
    error = null
    val loaded = withContext(Dispatchers.IO) { Phone.requestDetail(appName, initialId) }
    detail = loaded
    if (loaded == null) error = "Couldn’t load request $initialId."
    loading = false
  }

  ModalBottomSheet(
    onDismissRequest = onDismiss,
    sheetState = state,
    containerColor = Night,
    shape = RoundedCornerShape(topStart = 12.dp, topEnd = 12.dp),
    dragHandle = { Box(Modifier.padding(top = 10.dp).size(40.dp, 4.dp).background(NightGrip)) },
  ) {
    Column(
      Modifier.fillMaxWidth()
        .navigationBarsPadding()
        .verticalScroll(rememberScrollState())
        .padding(horizontal = Gutter)
        .padding(bottom = 24.dp),
    ) {
      Spacer(Modifier.height(12.dp))
      val current = detail
      if (loading) {
        Text("Loading $initialId…", style = Styles.Log.copy(color = LogTime))
      } else if (current == null) {
        Text(error ?: "Request not found.", style = Styles.Log.copy(color = LogError))
      } else {
        val s = current.summary
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(s.id, style = Styles.Log.copy(color = LogTime))
          Spacer(Modifier.width(10.dp))
          Text(
            if (s.status == 0) "ERR" else s.status.toString(),
            style = Styles.Log.copy(color = statusColor(s.status)),
          )
          Spacer(Modifier.width(10.dp))
          Text("${s.durationMs}ms", style = Styles.Log.copy(color = LogTime))
          if (s.replayedFrom != null) {
            Spacer(Modifier.width(10.dp))
            Text("from ${s.replayedFrom}", style = Styles.Log.copy(color = LogNote))
          }
          Grow()
          Box(
            Modifier.background(Violet).then(
              if (replaying || current.reqTruncated) Modifier
              else Modifier.press {
                replaying = true
                scope.launch {
                  val (next, err) = withContext(Dispatchers.IO) { Phone.replayRequest(appName, s.id) }
                  replaying = false
                  if (next != null) {
                    detail = next
                    pane = 1
                    toast.show("Replayed as ${next.summary.id} (${next.summary.status}, ${next.summary.durationMs}ms)")
                    onReplayed()
                  } else {
                    toast.show(err ?: "Replay failed", error = true)
                  }
                }
              },
            ).padding(horizontal = 14.dp, vertical = 8.dp),
          ) {
            Text(
              when {
                replaying -> "Replaying…"
                current.reqTruncated -> "Too large"
                else -> "Replay"
              },
              style = Styles.Label.copy(fontSize = 13.sp, fontWeight = Styles.Button.fontWeight),
              color = Color.White,
            )
          }
        }
        Spacer(Modifier.height(8.dp))
        Text("${s.method} ${s.path}", style = Styles.Log.copy(fontSize = 14.sp, color = Color.White))
        Spacer(Modifier.height(16.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
          Text(
            "Request (${formatBytes(s.reqBytes)})",
            style = Styles.Label.copy(fontSize = 14.sp, fontWeight = Styles.Button.fontWeight),
            color = if (pane == 0) Color.White else LogTime,
            modifier = Modifier.tap { pane = 0 }.padding(vertical = 4.dp),
          )
          Text(
            "Response (${formatBytes(s.resBytes)})",
            style = Styles.Label.copy(fontSize = 14.sp, fontWeight = Styles.Button.fontWeight),
            color = if (pane == 1) Color.White else LogTime,
            modifier = Modifier.tap { pane = 1 }.padding(vertical = 4.dp),
          )
        }
        Spacer(Modifier.height(12.dp))

        val headers = if (pane == 0) current.reqHeaders else current.resHeaders
        val body = if (pane == 0) current.reqBody else current.resBody
        val binary = if (pane == 0) current.reqBinary else current.resBinary
        val truncated = if (pane == 0) current.reqTruncated else current.resTruncated
        val totalBytes = if (pane == 0) s.reqBytes else s.resBytes

        Text("Headers", style = Styles.Log.copy(color = LogTime))
        Spacer(Modifier.height(6.dp))
        Column(Modifier.fillMaxWidth().background(NightRaised).padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
          if (headers.isEmpty()) {
            Text("None", style = Styles.Log.copy(color = LogTime))
          } else {
            headers.forEach { (k, v) ->
              Text(
                "$k: $v",
                style = Styles.Log.copy(color = if (v == "[redacted]") LogTime else LogText),
              )
            }
          }
        }

        Spacer(Modifier.height(14.dp))
        Text("Body", style = Styles.Log.copy(color = LogTime))
        Spacer(Modifier.height(6.dp))
        Box(Modifier.fillMaxWidth().background(NightRaised).padding(12.dp)) {
          when {
            binary -> Text("Binary body (${formatBytes(totalBytes)})", style = Styles.Log.copy(color = LogTime))
            body.isNullOrEmpty() -> Text("Empty", style = Styles.Log.copy(color = LogTime))
            else -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Text(prettyBody(body), style = Styles.Log.copy(color = LogText))
              if (truncated) {
                Text("Truncated at 64 KB (${formatBytes(totalBytes)} total)", style = Styles.Log.copy(color = Restarting))
              }
            }
          }
        }
      }
    }
  }
}

private fun formatBytes(bytes: Int): String = when {
  bytes < 1024 -> "$bytes B"
  bytes < 1024 * 1024 -> "${"%.1f".format(bytes / 1024f)} KB"
  else -> "${"%.1f".format(bytes / (1024f * 1024f))} MB"
}

private fun prettyBody(raw: String): String {
  val trimmed = raw.trim()
  return when {
    trimmed.startsWith("{") -> runCatching { JSONObject(trimmed).toString(2) }.getOrDefault(raw)
    trimmed.startsWith("[") -> runCatching { JSONArray(trimmed).toString(2) }.getOrDefault(raw)
    else -> raw
  }
}

@Composable
private fun LogRow(line: LogLine) {
  val color = when (line.kind) {
    LogKind.NOTE -> LogNote
    LogKind.ERR -> LogError
    LogKind.OUT -> LogText
  }
  Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
    Text(line.time, style = Styles.Log.copy(color = LogTime), maxLines = 1, softWrap = false, modifier = Modifier.width(64.dp))
    Text(
      when (line.kind) { LogKind.NOTE -> "●"; LogKind.ERR -> "err"; LogKind.OUT -> "" },
      style = Styles.Log.copy(color = color),
      modifier = Modifier.width(22.dp),
    )
    Text(line.text, style = Styles.Log.copy(color = color), modifier = Modifier.weight(1f))
  }
}

/** Opens a link in an in-app browser tab, in Dukoi's colours. */
internal fun openInTab(context: Context, url: String) {
  val colors = CustomTabColorSchemeParams.Builder().setToolbarColor(Canvas.toArgb()).build()
  val tab = CustomTabsIntent.Builder().setDefaultColorSchemeParams(colors).setShowTitle(true).build()
  runCatching { tab.launchUrl(context, Uri.parse(url)) }
    .onFailure { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
}
