// priority: 490
// Industrial Archipelago - Player Feedback (/bug, /suggest) & OP Inbox Commands
// Uses KubeJS JsonIO so zero restricted java.nio classes are loaded.
// Writes to server-root ia_feedback/ so packwiz sync never overwrites player reports.

;(function () {
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var FileUtils = null
  try { FileUtils = Java.loadClass('org.apache.commons.io.FileUtils') } catch (e) {}

  var BUGS_PATH = 'ia_feedback/bugs.json'
  var SUGGEST_PATH = 'ia_feedback/suggestions.json'
  var INBOX_MD_PATH = 'ia_feedback/inbox.md'
  var COOLDOWN_MS = 15000

  var lastSubmitBySender = {}

  function readProp(obj, key, fallback) {
    if (obj === null || obj === undefined) return fallback
    try {
      if (typeof obj.getString === 'function' && typeof obj.contains === 'function' && obj.contains(key)) {
        var s = obj.getString(key)
        if (s !== null && s !== undefined && String(s) !== '') return String(s)
      }
    } catch (e1) {}
    try {
      if (typeof obj.get === 'function') {
        var v = obj.get(key)
        if (v !== null && v !== undefined) {
          if (typeof v.getAsString === 'function') return v.getAsString()
          return v
        }
      }
    } catch (e2) {}
    if (obj[key] !== undefined && obj[key] !== null) return obj[key]
    return fallback
  }

  function normalizeEntry(raw) {
    if (raw === null || raw === undefined) return null
    var msg = readProp(raw, 'message', '')
    if (msg === null || msg === undefined || String(msg) === '') return null
    return {
      ts: String(readProp(raw, 'ts', '')),
      type: String(readProp(raw, 'type', '')),
      player: String(readProp(raw, 'player', '?')),
      uuid: String(readProp(raw, 'uuid', '')),
      dim: String(readProp(raw, 'dim', 'minecraft:overworld')),
      x: Number(readProp(raw, 'x', 0)) || 0,
      y: Number(readProp(raw, 'y', 0)) || 0,
      z: Number(readProp(raw, 'z', 0)) || 0,
      stage: Number(readProp(raw, 'stage', 0)) || 0,
      diff: Number(readProp(raw, 'diff', 0)) || 0,
      message: String(msg)
    }
  }

  function toJsEntries(rawList) {
    var out = []
    if (!rawList) return out
    if (Array.isArray(rawList)) {
      for (var i = 0; i < rawList.length; i++) {
        var n = normalizeEntry(rawList[i])
        if (n) out.push(n)
      }
      return out
    }
    if (typeof rawList.size === 'function' && typeof rawList.get === 'function') {
      for (var j = 0; j < rawList.size(); j++) {
        var n2 = normalizeEntry(rawList.get(j))
        if (n2) out.push(n2)
      }
      return out
    }
    return out
  }

  function readArray(relPath) {
    try {
      if (typeof JsonIO.readJson === 'function') {
        var je = JsonIO.readJson(relPath)
        if (je) {
          var parsed = JSON.parse(String(je.toString()))
          if (Array.isArray(parsed)) return toJsEntries(parsed)
          if (parsed && Array.isArray(parsed.entries)) return toJsEntries(parsed.entries)
        }
      }
    } catch (eJson) {}
    try {
      var data = JsonIO.read(relPath)
      if (!data) return []
      if (Array.isArray(data)) return toJsEntries(data)
      if (typeof data.get === 'function') {
        var inner = data.get('entries')
        if (inner) return toJsEntries(inner)
      }
      if (data.entries) return toJsEntries(data.entries)
      return toJsEntries(data)
    } catch (e) {}
    return []
  }

  function writeMarkdownInbox(bugs, suggestions) {
    if (!FileUtils) return
    try {
      var lines = ['# Industrial Archipelago - Feedback Inbox', '']
      lines.push('## Bugs (' + bugs.length + ')')
      for (var i = 0; i < bugs.length; i++) {
        var b = bugs[i]
        lines.push('- [' + b.ts + '] **BUG** by `' + b.player + '` @ `' + b.dim + ' (' + b.x + ', ' + b.y + ', ' + b.z + ')` [Stg ' + b.stage + ' / Diff ' + b.diff + ']: ' + String(b.message).replace(/\r?\n/g, ' '))
      }
      lines.push('', '## Suggestions (' + suggestions.length + ')')
      for (var j = 0; j < suggestions.length; j++) {
        var s = suggestions[j]
        lines.push('- [' + s.ts + '] **SUGGEST** by `' + s.player + '` @ `' + s.dim + ' (' + s.x + ', ' + s.y + ', ' + s.z + ')` [Stg ' + s.stage + ' / Diff ' + s.diff + ']: ' + String(s.message).replace(/\r?\n/g, ' '))
      }
      FileUtils.writeStringToFile(INBOX_MD_PATH, lines.join('\n') + '\n', 'UTF-8')
    } catch (eMd) {}
  }

  function reply(ctx, msg) {
    var comp = Component.literal(String(msg))
    if (ctx.source.player) {
      ctx.source.player.tell(comp)
    } else {
      ctx.source.sendSystemMessage(comp)
    }
    return 1
  }

  function recordFeedback(ctx, kind, message) {
    var src = ctx.source
    var player = src.player
    var senderKey = player ? String(player.uuid) : '__console__'
    var nowMs = Date.now()

    if (player) {
      var prev = lastSubmitBySender[senderKey] || 0
      var rem = Math.ceil((COOLDOWN_MS - (nowMs - prev)) / 1000)
      if (rem > 0) {
        src.sendFailure(Component.literal('§cPlease wait ' + rem + 's before submitting another report.'))
        return 0
      }
      lastSubmitBySender[senderKey] = nowMs
    }

    var cleanMsg = String(message || '').trim()
    if (!cleanMsg) {
      src.sendFailure(Component.literal('§cPlease include a message.'))
      return 0
    }
    if (cleanMsg.length > 500) {
      cleanMsg = cleanMsg.substring(0, 500)
    }

    var ts = new Date().toISOString()
    var playerName = player ? String(player.username) : 'CONSOLE'
    var uuidStr = player ? String(player.uuid) : 'console'
    var dim = player ? String(player.level.dimension) : String(src.level.dimension)
    var x = player ? Math.floor(player.x) : Math.floor(src.position.x())
    var y = player ? Math.floor(player.y) : Math.floor(src.position.y())
    var z = player ? Math.floor(player.z) : Math.floor(src.position.z())
    var stage = 0
    var diff = 0.0
    if (player && global.IA && global.IA.getPlayerData) {
      try {
        var pdata = global.IA.getPlayerData(player)
        stage = pdata.stage || 0
        diff = Number((pdata.diff || 0).toFixed(1))
      } catch (ePd) {}
    }

    var entry = {
      ts: ts,
      type: kind,
      player: playerName,
      uuid: uuidStr,
      dim: dim,
      x: x,
      y: y,
      z: z,
      stage: stage,
      diff: diff,
      message: cleanMsg
    }

    try {
      var bugs = readArray(BUGS_PATH)
      var suggestions = readArray(SUGGEST_PATH)
      if (kind === 'bug') {
        bugs.push(entry)
        JsonIO.write(BUGS_PATH, { entries: bugs })
      } else {
        suggestions.push(entry)
        JsonIO.write(SUGGEST_PATH, { entries: suggestions })
      }
      writeMarkdownInbox(bugs, suggestions)
    } catch (eWrite) {
      if (global.IA && global.IA.logError) global.IA.logError('09_feedback:record', eWrite)
      src.sendFailure(Component.literal('§cFailed to save report - check server logs.'))
      return 0
    }

    var label = kind === 'bug' ? 'BUG' : 'SUGGEST'
    var color = kind === 'bug' ? '§c' : '§b'
    reply(ctx, color + '[' + label + ' Saved] §aThank you, ' + playerName + '! Your report has been logged for review.')

    // Notify online OPs (level 2+)
    try {
      var players = src.server.playerList.players
      var note = Component.literal(color + '[' + label + '] §f' + playerName + '§7: ' + cleanMsg)
      for (var i = 0; i < players.size(); i++) {
        var p = players.get(i)
        if (p && p.hasPermissions(2) && (!player || String(p.uuid) !== String(player.uuid))) {
          p.sendSystemMessage(note)
        }
      }
    } catch (eNotify) {}

    return 1
  }

  function formatEntry(e) {
    if (!e) return ''
    var p = e.player || '?'
    var stg = (e.stage !== undefined) ? e.stage : 0
    var msg = e.message || String(e)
    return '§7[' + p + ' Stg' + stg + '] §f' + msg
  }

  function listFeedback(ctx, which) {
    var sections = []
    if (!which || which === 'all' || which === 'bugs') {
      sections.push({ name: 'BUGS', arr: readArray(BUGS_PATH), color: '§c' })
    }
    if (!which || which === 'all' || which === 'suggestions') {
      sections.push({ name: 'SUGGESTIONS', arr: readArray(SUGGEST_PATH), color: '§b' })
    }
    var total = 0
    for (var s = 0; s < sections.length; s++) {
      var arr = sections[s].arr
      var start = Math.max(0, arr.length - 10)
      reply(ctx, sections[s].color + '=== ' + sections[s].name + ' (' + arr.length + ' total) ===')
      for (var i = start; i < arr.length; i++) {
        var line = formatEntry(arr[i])
        if (line) {
          reply(ctx, line)
          total++
        }
      }
    }
    if (total === 0) reply(ctx, '§7(No feedback entries found.)')
    return total || 1
  }

  function archiveAndClear(ctx, which) {
    var tsSafe = new Date().toISOString().replace(/[:.]/g, '-')
    var isBugs = which === 'bugs'
    var srcPath = isBugs ? BUGS_PATH : SUGGEST_PATH
    var arr = readArray(srcPath)
    if (arr.length === 0) {
      return reply(ctx, '§7No active ' + which + ' entries to clear.')
    }
    var archPath = 'ia_feedback/archive_' + which + '_' + tsSafe + '.json'
    JsonIO.write(archPath, { entries: arr })
    JsonIO.write(srcPath, { entries: [] })
    var bugs = isBugs ? [] : readArray(BUGS_PATH)
    var suggestions = isBugs ? readArray(SUGGEST_PATH) : []
    writeMarkdownInbox(bugs, suggestions)
    return reply(ctx, '§aArchived ' + arr.length + ' ' + which + ' to ' + archPath + ' and cleared active queue.')
  }

  ServerEvents.commandRegistry(function (event) {
    var Commands = event.commands
    var Arguments = event.arguments

    // Public player commands (permission level 0)
    event.register(
      Commands.literal('bug')
        .then(Commands.argument('message', Arguments.GREEDY_STRING.create(event))
          .executes(function (ctx) {
            return recordFeedback(ctx, 'bug', Arguments.GREEDY_STRING.getResult(ctx, 'message'))
          })
        )
    )

    event.register(
      Commands.literal('suggest')
        .then(Commands.argument('message', Arguments.GREEDY_STRING.create(event))
          .executes(function (ctx) {
            return recordFeedback(ctx, 'suggest', Arguments.GREEDY_STRING.getResult(ctx, 'message'))
          })
        )
    )

    // OP-only inbox management under /ia feedback
    event.register(
      Commands.literal('ia')
        .requires(function (src) { return src.hasPermission(2) })
        .then(Commands.literal('feedback')
          .then(Commands.literal('list')
            .executes(function (ctx) { return listFeedback(ctx, 'all') })
            .then(Commands.literal('bugs')
              .executes(function (ctx) { return listFeedback(ctx, 'bugs') })
            )
            .then(Commands.literal('suggestions')
              .executes(function (ctx) { return listFeedback(ctx, 'suggestions') })
            )
          )
          .then(Commands.literal('clear')
            .then(Commands.literal('bugs')
              .executes(function (ctx) { return archiveAndClear(ctx, 'bugs') })
            )
            .then(Commands.literal('suggestions')
              .executes(function (ctx) { return archiveAndClear(ctx, 'suggestions') })
            )
          )
        )
    )
  })
})()
