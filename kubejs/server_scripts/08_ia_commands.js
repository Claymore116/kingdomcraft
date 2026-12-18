// priority: 500
// Industrial Archipelago — /ia Admin & QA Testing Command Suite (OP Level 2+)

ServerEvents.commandRegistry(function (event) {
  var Commands = event.commands
  var Arguments = event.arguments
  var IA = global.IA
  var Component = Java.loadClass('net.minecraft.network.chat.Component')

  var FileUtils = null
  var KubeJSPaths = null
  var IGun = null
  var IAmmo = null
  var IAttachment = null
  try { FileUtils = Java.loadClass('org.apache.commons.io.FileUtils') } catch (e) {}
  try { KubeJSPaths = Java.loadClass('dev.latvian.mods.kubejs.KubeJSPaths') } catch (e) {}
  try { IGun = Java.loadClass('com.tacz.guns.api.item.IGun') } catch (e) {}
  try { IAmmo = Java.loadClass('com.tacz.guns.api.item.IAmmo') } catch (e) {}
  try { IAttachment = Java.loadClass('com.tacz.guns.api.item.IAttachment') } catch (e) {}

  IA.writeInvDumpFile = function (relPath, entries, isJson) {
    if (isJson) {
      JsonIO.write(relPath, entries)
      return { ok: true, relPath: relPath }
    }
    var content = entries.join('\n') + '\n'
    if (FileUtils) {
      FileUtils.writeStringToFile(relPath, content, 'UTF-8')
      return { ok: true, relPath: relPath }
    }
    var jsonPath = relPath.replace(/\.txt$/i, '.json')
    JsonIO.write(jsonPath, entries)
    return { ok: true, relPath: jsonPath, fallbackJson: true }
  }

  function formatInventoryEntry(stack) {
    var id = String(stack.id)
    try {
      if (IGun) {
        var gun = IGun.getIGunOrNull(stack)
        if (gun) {
          var gunId = gun.getGunId(stack)
          if (gunId) return id + ' [gun=' + String(gunId) + ']'
        }
      }
      if (IAmmo) {
        var ammo = IAmmo.getIAmmoOrNull(stack)
        if (ammo) {
          var ammoId = ammo.getAmmoId(stack)
          if (ammoId) return id + ' [ammo=' + String(ammoId) + ']'
        }
      }
      if (IAttachment) {
        var att = IAttachment.getIAttachmentOrNull(stack)
        if (att) {
          var attId = att.getAttachmentId(stack)
          if (attId) return id + ' [attachment=' + String(attId) + ']'
        }
      }
    } catch (e) {}
    return id
  }

  function dumpInventoryCommand(ctx, rawName) {
    var p = ctx.source.player
    if (!p) {
      reply(ctx, '§cRun this command as a player in-game: /invdump <filename>')
      return 0
    }
    var trimmed = String(rawName || '').trim()
    if (!trimmed) {
      reply(ctx, '§cUsage: /invdump <filename>')
      return 0
    }
    var isJson = /\.json$/i.test(trimmed)
    var baseRaw = trimmed.replace(/\.(json|txt)$/i, '')
    var safeBase = baseRaw.replace(/\.{2,}/g, '_').replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^[._]+|[._]+$/g, '')
    if (!safeBase) {
      reply(ctx, '§cInvalid filename. Use letters, numbers, dashes, or underscores.')
      return 0
    }
    var relPath = 'kubejs/exported/' + safeBase + (isJson ? '.json' : '.txt')
    var inv = p.inventory
    var entries = []
    var seen = {}
    for (var i = 0; i < inv.getContainerSize(); i++) {
      var st = inv.getItem(i)
      if (!st || st.isEmpty()) continue
      var entry = formatInventoryEntry(st)
      if (!seen[entry]) {
        seen[entry] = true
        entries.push(entry)
      }
    }
    if (entries.length === 0) {
      reply(ctx, '§e[InvDump] §7Your inventory is empty — no file was written.')
      return 0
    }
    var res = null
    try {
      res = IA.writeInvDumpFile(relPath, entries, isJson)
    } catch (e) {
      if (IA.logError) IA.logError('invdump', e)
      reply(ctx, '§c[InvDump] Failed to write file: ' + e)
      return 0
    }
    var fullPath = res.relPath
    try {
      if (KubeJSPaths) fullPath = String(KubeJSPaths.GAMEDIR) + '/' + res.relPath
    } catch (e2) {}
    reply(ctx, '§a[InvDump] §fSaved §e' + entries.length + ' §fitem ID(s) to §b' + res.relPath)
    reply(ctx, '§7Path: ' + fullPath)
    return entries.length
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

  function resolvePlayer(ctx, argName) {
    try {
      return Arguments[argName ? 'PLAYER' : 'PLAYER'].getResult(ctx, argName)
    } catch (e) {
      return ctx.source.player
    }
  }

  function getTargetPlayer(ctx, hasArg) {
    if (hasArg) {
      return Arguments.PLAYER.getResult(ctx, 'player')
    }
    return ctx.source.player
  }

  function suggestEncounters(ctx, builder) {
    for (var i = 0; i < IA.ENCOUNTERS.length; i++) {
      builder.suggest(IA.ENCOUNTERS[i].slug)
    }
    return builder.buildFuture()
  }

  function suggestFlags(ctx, builder) {
    for (var i = 0; i < IA.DISCOVERY_FLAGS.length; i++) {
      builder.suggest(IA.DISCOVERY_FLAGS[i])
    }
    return builder.buildFuture()
  }

  function suggestAirdropArchetypes(ctx, builder) {
    var list = ['simple', 'koth', 'pillars', 'protect']
    for (var i = 0; i < list.length; i++) {
      builder.suggest(list[i])
    }
    return builder.buildFuture()
  }

  var root = Commands.literal('ia').requires(function (src) { return src.hasPermission(2) })

  // --- /ia diff ---
  root.then(Commands.literal('diff')
    .then(Commands.literal('get')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Specify a player from console: /ia diff get <player>')
        var pd = IA.getPlayerData(p)
        var info = IA.STAGES[pd.stage]
        var snap = IA.computePartySnapshot(p.level, p.x, p.y, p.z, p)
        var mDiff = IA.getMDiff(snap.dEff, snap.sEff)
        return reply(ctx, '§6[' + p.username + '] §eStage: §f' + pd.stage + ' (' + info.name + ') §7| §eDiff: §f' + pd.diff.toFixed(2) + ' §7(Base ' + info.base + ', Cap ' + info.cap + ') | §eM_diff: §f' + mDiff.toFixed(2) + 'x | §eParty D_eff: §f' + snap.dEff.toFixed(1) + ', §eS_eff: §f' + snap.sEff)
      })
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          var pd = IA.getPlayerData(p)
          var info = IA.STAGES[pd.stage]
          var snap = IA.computePartySnapshot(p.level, p.x, p.y, p.z, p)
          var mDiff = IA.getMDiff(snap.dEff, snap.sEff)
          return reply(ctx, '§6[' + p.username + '] §eStage: §f' + pd.stage + ' (' + info.name + ') §7| §eDiff: §f' + pd.diff.toFixed(2) + ' §7(Base ' + info.base + ', Cap ' + info.cap + ') | §eM_diff: §f' + mDiff.toFixed(2) + 'x | §eParty D_eff: §f' + snap.dEff.toFixed(1) + ', §eS_eff: §f' + snap.sEff)
        })
      )
    )
    .then(Commands.literal('set')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .then(Commands.argument('value', Arguments.DOUBLE.create(event))
          .executes(function (ctx) {
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var val = Arguments.DOUBLE.getResult(ctx, 'value')
            var res = IA.setDiff(p, val, false)
            return reply(ctx, '§aSet ' + p.username + ' Difficulty to ' + res.toFixed(2))
          })
          .then(Commands.argument('bypass_cap', Arguments.BOOLEAN.create(event))
            .executes(function (ctx) {
              var p = Arguments.PLAYER.getResult(ctx, 'player')
              var val = Arguments.DOUBLE.getResult(ctx, 'value')
              var byp = Arguments.BOOLEAN.getResult(ctx, 'bypass_cap')
              var res = IA.setDiff(p, val, byp)
              return reply(ctx, '§aSet ' + p.username + ' Difficulty to ' + res.toFixed(2) + (byp ? ' (bypassed cap)' : ''))
            })
          )
        )
      )
    )
    .then(Commands.literal('add')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .then(Commands.argument('delta', Arguments.DOUBLE.create(event))
          .executes(function (ctx) {
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var d = Arguments.DOUBLE.getResult(ctx, 'delta')
            var res = IA.addDiff(p, d, false)
            return reply(ctx, '§aUpdated ' + p.username + ' Difficulty to ' + res.toFixed(2))
          })
        )
      )
    )
  )

  // --- /ia stage set <player> <0-12> ---
  root.then(Commands.literal('stage')
    .then(Commands.literal('set')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .then(Commands.argument('stage', Arguments.INTEGER.create(event))
          .executes(function (ctx) {
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var st = Arguments.INTEGER.getResult(ctx, 'stage')
            IA.setStage(p, st, { adminDirect: true })
            return reply(ctx, '§aSet ' + p.username + ' to Stage ' + IA.getPlayerData(p).stage)
          })
        )
      )
    )
  )

  // --- /ia flag ---
  root.then(Commands.literal('flag')
    .then(Commands.literal('grant')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .then(Commands.argument('flag_id', Arguments.WORD.create(event)).suggests(suggestFlags)
          .executes(function (ctx) {
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var fl = Arguments.WORD.getResult(ctx, 'flag_id')
            IA.grantFlag(p, fl)
            return reply(ctx, '§aGranted ' + fl + ' to ' + p.username)
          })
        )
      )
    )
    .then(Commands.literal('revoke')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .then(Commands.argument('flag_id', Arguments.WORD.create(event)).suggests(suggestFlags)
          .executes(function (ctx) {
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var fl = Arguments.WORD.getResult(ctx, 'flag_id')
            IA.revokeFlag(p, fl)
            return reply(ctx, '§eRevoked ' + fl + ' from ' + p.username)
          })
        )
      )
    )
    .then(Commands.literal('list')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          var flags = IA.getPlayerData(p).flags
          return reply(ctx, '§6[' + p.username + ' Flags] §f' + (flags.length > 0 ? flags.join(', ') : '(none)'))
        })
      )
    )
    .then(Commands.literal('grant_all')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          for (var i = 0; i < IA.DISCOVERY_FLAGS.length; i++) IA.grantFlag(p, IA.DISCOVERY_FLAGS[i])
          return reply(ctx, '§aGranted all ' + IA.DISCOVERY_FLAGS.length + ' Discovery Flags to ' + p.username)
        })
      )
    )
    .then(Commands.literal('clear_all')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          p.persistentData.putString('ia_flags', '')
          return reply(ctx, '§eCleared all Discovery Flags for ' + p.username)
        })
      )
    )
  )

  // --- /ia raid ---
  root.then(Commands.literal('raid')
    .then(Commands.literal('list_all')
      .executes(function (ctx) {
        reply(ctx, '§6=== 21 Curated Encounters ===')
        for (var i = 0; i < IA.ENCOUNTERS.length; i++) {
          var e = IA.ENCOUNTERS[i]
          reply(ctx, '§e#' + e.id + ' §f' + e.slug + ' §7(' + e.tier + ', Stg ' + e.minStage + '+, Diff ' + e.minDiff + '+) - §b' + e.name)
        }
        return IA.ENCOUNTERS.length
      })
    )
    .then(Commands.literal('list_eligible')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Specify a player from console: /ia raid list_eligible <player>')
        var list = IA.getEligibleEncounters(p, false)
        return reply(ctx, '§6[Eligible Encounters for ' + p.username + '] §f' + (list.length > 0 ? list.map(function (e) { return '#' + e.id + ' ' + e.slug }).join(', ') : '(none — Stage 0 or requirements unmet)'))
      })
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          var list = IA.getEligibleEncounters(p, false)
          return reply(ctx, '§6[Eligible Encounters for ' + p.username + '] §f' + (list.length > 0 ? list.map(function (e) { return '#' + e.id + ' ' + e.slug }).join(', ') : '(none)'))
        })
      )
    )
    .then(Commands.literal('trigger_pool')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Specify a player from console.')
        var list = IA.getEligibleEncounters(p, false)
        if (list.length === 0) return reply(ctx, '§cNo eligible encounters for current Stage/Difficulty/Flags/Biome.')
        var pick = list[Math.floor(Math.random() * list.length)]
        IA.startEncounter(pick.id, p.level, { x: p.x, y: p.y, z: p.z }, p, { source: 'command' })
        return reply(ctx, '§aSpawned eligible encounter #' + pick.id + ' (' + pick.name + ')')
      })
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          var list = IA.getEligibleEncounters(p, false)
          if (list.length === 0) return reply(ctx, '§cNo eligible encounters for ' + p.username)
          var pick = list[Math.floor(Math.random() * list.length)]
          IA.startEncounter(pick.id, p.level, { x: p.x, y: p.y, z: p.z }, p, { source: 'command' })
          return reply(ctx, '§aSpawned eligible encounter #' + pick.id + ' (' + pick.name + ') at ' + p.username)
        })
      )
    )
    .then(Commands.literal('trigger_id')
      .then(Commands.argument('id', Arguments.INTEGER.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Specify a player from console: /ia raid trigger_id <1-21> <player>')
          var id = Arguments.INTEGER.getResult(ctx, 'id')
          var inst = IA.startEncounter(id, p.level, { x: p.x, y: p.y, z: p.z }, p, { source: 'command', force: true })
          if (!inst) return reply(ctx, '§cUnknown encounter ID: ' + id + ' (valid: 1-21)')
          return reply(ctx, '§aForce-spawned encounter #' + id + ' (' + inst.encounter.name + ')')
        })
        .then(Commands.argument('player', Arguments.PLAYER.create(event))
          .executes(function (ctx) {
            var id = Arguments.INTEGER.getResult(ctx, 'id')
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var inst = IA.startEncounter(id, p.level, { x: p.x, y: p.y, z: p.z }, p, { source: 'command', force: true })
            if (!inst) return reply(ctx, '§cUnknown encounter ID: ' + id)
            return reply(ctx, '§aForce-spawned encounter #' + id + ' (' + inst.encounter.name + ') at ' + p.username)
          })
        )
      )
    )
    .then(Commands.literal('trigger_name')
      .then(Commands.argument('slug', Arguments.WORD.create(event)).suggests(suggestEncounters)
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Specify a player from console.')
          var slug = Arguments.WORD.getResult(ctx, 'slug')
          var inst = IA.startEncounter(slug, p.level, { x: p.x, y: p.y, z: p.z }, p, { source: 'command', force: true })
          if (!inst) return reply(ctx, '§cUnknown encounter slug: ' + slug)
          return reply(ctx, '§aForce-spawned encounter ' + inst.encounter.name)
        })
        .then(Commands.argument('player', Arguments.PLAYER.create(event))
          .executes(function (ctx) {
            var slug = Arguments.WORD.getResult(ctx, 'slug')
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var inst = IA.startEncounter(slug, p.level, { x: p.x, y: p.y, z: p.z }, p, { source: 'command', force: true })
            if (!inst) return reply(ctx, '§cUnknown encounter slug: ' + slug)
            return reply(ctx, '§aForce-spawned encounter ' + inst.encounter.name + ' at ' + p.username)
          })
        )
      )
    )
    .then(Commands.literal('abort')
      .executes(function (ctx) {
        IA.abortEncounter(ctx.source.server, null)
        return reply(ctx, '§eAborted all active encounters.')
      })
    )
  )

  // --- /ia siege ---
  root.then(Commands.literal('siege')
    .then(Commands.literal('telegraph')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player or pass team.')
        var ok = IA.triggerSiegeTelegraph(ctx.source.server, IA.getTeamId(p))
        return reply(ctx, ok ? '§eDawn Telegraph triggered!' : '§cNo Fort Core found or siege already active.')
      })
    )
    .then(Commands.literal('start')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var ok = IA.startSiegeNow(ctx.source.server, IA.getTeamId(p), null)
        return reply(ctx, ok ? '§cActive Fort Siege started!' : '§cNo Fort Core found for your team.')
      })
    )
    .then(Commands.literal('start_id')
      .then(Commands.argument('id', Arguments.INTEGER.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var id = Arguments.INTEGER.getResult(ctx, 'id')
          var ok = IA.startSiegeNow(ctx.source.server, IA.getTeamId(p), id)
          return reply(ctx, ok ? '§cActive Fort Siege started with Encounter #' + id + '!' : '§cNo Fort Core found.')
        })
      )
    )
    .then(Commands.literal('win')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var s = IA.activeSieges[tid]
        if (s && s.encInstId) {
          if (IA.activeEncounters[s.encInstId] && IA.activeEncounters[s.encInstId].raidBar) {
            IA.destroyRaidBar(IA.activeEncounters[s.encInstId].raidBar)
          }
          IA.clearEncounterMobs(ctx.source.server, s.encInstId)
          delete IA.activeEncounters[s.encInstId]
        }
        IA.resolveSiegeWin(ctx.source.server, tid, null)
        return reply(ctx, '§aForced Siege Win for team ' + tid)
      })
    )
    .then(Commands.literal('fail')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        IA.resolveSiegeFail(ctx.source.server, IA.getTeamId(p))
        return reply(ctx, '§cForced Siege Fail for team.')
      })
    )
    .then(Commands.literal('abort')
      .executes(function (ctx) {
        var keys = Object.keys(IA.activeSieges)
        for (var i = 0; i < keys.length; i++) {
          if (IA.abortSiege) {
            IA.abortSiege(ctx.source.server, keys[i])
          } else {
            var s = IA.activeSieges[keys[i]]
            if (s.telegraphBar) IA.destroyRaidBar(s.telegraphBar)
            if (s.encInstId) IA.abortEncounter(ctx.source.server, s.encInstId, true)
            delete IA.activeSieges[keys[i]]
          }
        }
        IA.activeSiegeNight = false
        return reply(ctx, '§eAborted all active Fort Sieges.')
      })
    )
    .then(Commands.literal('solo_opt_in')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        IA.soloOptIn[tid] = !IA.soloOptIn[tid]
        return reply(ctx, '§eSolo Siege Opt-In (60% waves): §f' + (IA.soloOptIn[tid] ? 'ENABLED' : 'DISABLED'))
      })
    )
    .then(Commands.literal('pvp')
      .then(Commands.literal('start')
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var ok = IA.startPvpSiege(ctx.source.server, IA.getTeamId(p), true)
          return reply(ctx, ok ? '§4PvP Siege mode enabled on Fort 3x3 claim.' : '§cCannot start PvP Siege (no Fort Core or active PvE Siege in progress).')
        })
      )
      .then(Commands.literal('stop')
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var ok = IA.stopPvpSiege(ctx.source.server, IA.getTeamId(p))
          return reply(ctx, ok ? '§aPvP Siege mode disabled; Peacetime claim protection restored.' : '§cNo Fort Core found.')
        })
      )
    )
    .then(Commands.literal('miner_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var fort = IA.forts[tid]
        var siege = IA.activeSieges[tid]
        if (!fort || !siege || siege.phase !== 'active') {
          return reply(ctx, '§cRequires an active Fort Siege (place a Fort Core and run /ia siege start first).')
        }
        var snap = IA.computePartySnapshot(p.level, fort.x, fort.y, fort.z, p)
        var pickId = IA.getMinerPickaxeForStage ? IA.getMinerPickaxeForStage(snap.sEff) : 'minecraft:wooden_pickaxe'
        var ent = IA.queueOrSpawnMob(p.level, 'minecraft:zombie', p.x + 2, p.y, p.z + 2, {
          encounterId: siege.encInstId || ('siege_' + tid),
          wave: 1,
          isBoss: false,
          snapshot: snap,
          customName: '§6Siege Sapper',
          tags: ['ia_siege_mob', 'ia_siege_miner', 'ia_standard_zombie', 'ia_siege_team_' + tid],
          teamId: tid,
          siegeRole: 'miner',
          siegeAggro: true,
          equipment: {
            mainhand: pickId,
            head: 'minecraft:iron_helmet'
          }
        })
        return reply(ctx, ent ? ('§aSpawned Siege Sapper (' + pickId + ') targeting Fort Core!') : ('§eQueued Siege Sapper (' + pickId + ') (55-mob cap).'))
      })
    )
    .then(Commands.literal('axe_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var fort = IA.forts[tid]
        var siege = IA.activeSieges[tid]
        if (!fort || !siege || siege.phase !== 'active') {
          return reply(ctx, '§cRequires an active Fort Siege (place a Fort Core and run /ia siege start first).')
        }
        var snap = IA.computePartySnapshot(p.level, fort.x, fort.y, fort.z, p)
        var axeId = (IA.getMinerPickaxeForStage ? IA.getMinerPickaxeForStage(snap.sEff) : 'minecraft:wooden_pickaxe').replace('_pickaxe', '_axe')
        var ent = IA.queueOrSpawnMob(p.level, 'minecraft:zombie', p.x + 2, p.y, p.z + 2, {
          encounterId: siege.encInstId || ('siege_' + tid),
          wave: 1,
          isBoss: false,
          snapshot: snap,
          customName: '§eSiege Chopper',
          tags: ['ia_siege_mob', 'ia_standard_zombie', 'ia_siege_team_' + tid],
          teamId: tid,
          siegeRole: null,
          siegeAggro: true,
          equipment: {
            mainhand: axeId,
            head: 'minecraft:iron_helmet'
          }
        })
        return reply(ctx, ent ? ('§aSpawned Siege Chopper (' + axeId + ') — targets player first, chops wood to reach!') : ('§eQueued Siege Chopper (' + axeId + ') (55-mob cap).'))
      })
    )
    .then(Commands.literal('demoman_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var fort = IA.forts[tid]
        var siege = IA.activeSieges[tid]
        if (!fort || !siege || siege.phase !== 'active') {
          return reply(ctx, '§cRequires an active Fort Siege (place a Fort Core and run /ia siege start first).')
        }
        var snap = IA.computePartySnapshot(p.level, fort.x, fort.y, fort.z, p)
        var ent = IA.queueOrSpawnMob(p.level, 'born_in_chaos_v1:skeleton_demoman', p.x + 2, p.y, p.z + 2, {
          encounterId: siege.encInstId || ('siege_' + tid),
          wave: 1,
          isBoss: false,
          snapshot: snap,
          tags: ['ia_siege_mob', 'ia_siege_demoman', 'ia_siege_team_' + tid],
          teamId: tid,
          siegeRole: 'demoman',
          siegeAggro: true
        })
        return reply(ctx, ent ? '§aSpawned Siege Wall Bomber Demoman (sprints at fort walls & detonates)!' : '§eQueued Siege Demoman (55-mob cap).')
      })
    )
    .then(Commands.literal('breacher_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var fort = IA.forts[tid]
        var siege = IA.activeSieges[tid]
        if (!fort || !siege || siege.phase !== 'active') {
          return reply(ctx, '§cRequires an active Fort Siege (place a Fort Core and run /ia siege start first).')
        }
        var snap = IA.computePartySnapshot(p.level, fort.x, fort.y, fort.z, p)
        var ent = IA.queueOrSpawnMob(p.level, 'minecraft:zombie', p.x + 2, p.y, p.z + 2, {
          encounterId: siege.encInstId || ('siege_' + tid),
          wave: 1,
          isBoss: false,
          snapshot: snap,
          customName: '§cSiege Breacher',
          tags: ['ia_siege_mob', 'ia_siege_breacher', 'ia_siege_team_' + tid],
          teamId: tid,
          siegeRole: 'breacher',
          siegeAggro: true,
          equipment: {
            offhand: 'minecraft:tnt',
            head: 'minecraft:iron_helmet'
          }
        })
        return reply(ctx, ent ? '§aSpawned offhand-TNT Siege Breacher targeting Fort Core!' : '§eQueued Siege Breacher (55-mob cap).')
      })
    )
  )

  // --- /ia airdrop spawn <simple|koth|pillars|protect> [underwater:bool] | abort ---
  root.then(Commands.literal('airdrop')
    .then(Commands.literal('spawn')
      .then(Commands.argument('archetype', Arguments.WORD.create(event)).suggests(suggestAirdropArchetypes)
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var arch = Arguments.WORD.getResult(ctx, 'archetype')
          IA.spawnAirdropAt(p.level, p.x + 8, p.z + 8, arch, false)
          return reply(ctx, '§aSpawned ' + arch + ' airdrop near you.')
        })
        .then(Commands.argument('underwater', Arguments.BOOLEAN.create(event))
          .executes(function (ctx) {
            var p = ctx.source.player
            if (!p) return reply(ctx, 'Run as player.')
            var arch = Arguments.WORD.getResult(ctx, 'archetype')
            var uw = Arguments.BOOLEAN.getResult(ctx, 'underwater')
            IA.spawnAirdropAt(p.level, p.x + 8, p.z + 8, arch, uw)
            return reply(ctx, '§aSpawned ' + arch + ' airdrop (underwater=' + uw + ') near you.')
          })
        )
      )
    )
    .then(Commands.literal('abort')
      .executes(function (ctx) {
        var count = IA.abortAllAirdrops(ctx.source.server)
        return reply(ctx, '§eAborted and cleared ' + count + ' airdrop(s).')
      })
    )
  )

  // --- /ia mult ---
  root.then(Commands.literal('mult')
    .then(Commands.literal('get')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          var tid = IA.getTeamId(p)
          return reply(ctx, '§6[' + p.username + '] §eM_all: §f' + IA.getMAll(p).toFixed(2) + 'x §7| §eTeam M_vault: §f' + IA.getMVault(ctx.source.server, tid).toFixed(2) + 'x')
        })
      )
    )
    .then(Commands.literal('set_all')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .then(Commands.argument('value', Arguments.DOUBLE.create(event))
          .executes(function (ctx) {
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var v = IA.setMAll(p, Arguments.DOUBLE.getResult(ctx, 'value'))
            return reply(ctx, '§aSet ' + p.username + ' M_all to ' + v.toFixed(2) + 'x')
          })
        )
      )
    )
    .then(Commands.literal('set_vault')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .then(Commands.argument('value', Arguments.DOUBLE.create(event))
          .executes(function (ctx) {
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var v = IA.setMVault(ctx.source.server, IA.getTeamId(p), Arguments.DOUBLE.getResult(ctx, 'value'))
            return reply(ctx, '§aSet team M_vault to ' + v.toFixed(2) + 'x')
          })
        )
      )
    )
  )

  // --- /ia fort ---
  root.then(Commands.literal('fort')
    .then(Commands.literal('info')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§7Your team has no active Frontier Fort Core.')
        var tier = IA.getFactoryTier(fort.wins)
        return reply(ctx, '§6[Fort] §ePos: §f' + fort.x + ',' + fort.y + ',' + fort.z + ' §7| §eWins: §f' + fort.wins + ' §7| §eFactory Tier: §f' + tier.chunks + ' chunks / ' + tier.forceloads + ' forceloads / ' + tier.cores + ' cores')
      })
    )
    .then(Commands.literal('place_here')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var pos = p.blockPosition()
        var res = IA.placeFortForPlayer(p, pos, false)
        if (!res.ok) return reply(ctx, '§c' + res.msg)
        ctx.source.server.runCommandSilent('execute in ' + String(p.level.dimension) + ' run setblock ' + pos.x + ' ' + pos.y + ' ' + pos.z + ' kubejs:fort_core replace')
        return reply(ctx, '§aPlaced Fort Core at ' + pos.x + ',' + pos.y + ',' + pos.z)
      })
      .then(Commands.literal('force')
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var pos = p.blockPosition()
          var res = IA.placeFortForPlayer(p, pos, true)
          if (!res.ok) return reply(ctx, '§c' + res.msg)
          ctx.source.server.runCommandSilent('execute in ' + String(p.level.dimension) + ' run setblock ' + pos.x + ' ' + pos.y + ' ' + pos.z + ' kubejs:fort_core replace')
          return reply(ctx, '§aForce-placed Fort Core at ' + pos.x + ',' + pos.y + ',' + pos.z)
        })
      )
    )
    .then(Commands.literal('remove')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Specify a player from console: /ia fort remove <player>')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found.')
        var fx = fort.x, fy = fort.y, fz = fort.z
        IA.adminRemoveFort(ctx.source.server, fort)
        return reply(ctx, '§a[Frontier Fort] §eRemoved Fort Core at §f' + fx + ', ' + fy + ', ' + fz + ' §ewithout penalties.')
      })
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          var fort = IA.forts[IA.getTeamId(p)]
          if (!fort) return reply(ctx, '§cNo Fort Core found for ' + p.username + '.')
          var fx = fort.x, fy = fort.y, fz = fort.z
          IA.adminRemoveFort(ctx.source.server, fort)
          return reply(ctx, '§a[Frontier Fort] §eRemoved ' + p.username + '\'s Fort Core at §f' + fx + ', ' + fy + ', ' + fz + ' §ewithout penalties.')
        })
      )
    )
    .then(Commands.literal('claim_sync')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found.')
        var claimed = IA.claimFortChunks(ctx.source.server, p, fort)
        return reply(ctx, '§a[Frontier Fort] §eSynced 3x3 OPAC claim & rules (newly claimed: §f' + claimed + ' §echunks).')
      })
    )
    .then(Commands.literal('wins_set')
      .then(Commands.argument('wins', Arguments.INTEGER.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var fort = IA.forts[IA.getTeamId(p)]
          if (!fort) return reply(ctx, '§cNo Fort Core found.')
          fort.wins = Math.max(0, Arguments.INTEGER.getResult(ctx, 'wins'))
          if (IA.getTeamMeta) {
            IA.getTeamMeta(fort.teamId).wins = fort.wins
            if (IA.saveTeamMeta) IA.saveTeamMeta(ctx.source.server, fort.teamId)
          }
          if (IA.syncTeamFactoryOpacLimits) IA.syncTeamFactoryOpacLimits(ctx.source.server, fort.teamId, fort.ownerUuid)
          IA.saveFort(ctx.source.server, fort)
          var tier = IA.getFactoryTier(fort.wins)
          return reply(ctx, '§aSet Fort wins to ' + fort.wins + ' -> Factory Tier: ' + tier.chunks + ' chunks, ' + tier.forceloads + ' forceloads, ' + tier.cores + ' cores.')
        })
      )
    )
    .then(Commands.literal('occupy')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found.')
        IA.spawnOccupationGarrison(ctx.source.server, fort)
        return reply(ctx, '§cSpawned Occupation Garrison Captain & Squad at Fort.')
      })
    )
    .then(Commands.literal('salvage')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found.')
        IA.openFortSalvageMenu(p, fort, 0)
        return 1
      })
    )
    .then(Commands.literal('salvage_add_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found.')
        IA.recordSalvagedItemId(fort, 'minecraft:stone_bricks', 32)
        IA.recordSalvagedItemId(fort, 'minecraft:oak_planks', 16)
        IA.saveFort(ctx.source.server, fort)
        return reply(ctx, '§aAdded 32x Stone Bricks & 16x Oak Planks to Block Salvage Vault.')
      })
    )
    .then(Commands.literal('cashout')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found.')
        IA.cashOutWarVault(ctx.source.server, p, fort)
        return 1
      })
      .then(Commands.literal('fast')
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var fort = IA.forts[IA.getTeamId(p)]
          if (!fort) return reply(ctx, '§cNo Fort Core found.')
          IA.cashOutWarVault(ctx.source.server, p, fort, 300)
          return 1
        })
      )
    )
    .then(Commands.literal('menu')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found for your team.')
        IA.openFortCoreMenu(p, fort)
        return 1
      })
    )
    .then(Commands.literal('vault_add_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found.')
        var st = Math.max(1, IA.getPlayerData(p).stage)
        var added = IA.rollWarVaultBank(ctx.source.server, fort, st, 1.0)
        var mv = IA.setMVault(ctx.source.server, fort.teamId, IA.getMVault(ctx.source.server, fort.teamId) + 0.20)
        return reply(ctx, '§aBanked +' + added + ' Stage ' + st + ' items into War Vault (M_vault=' + mv.toFixed(2) + 'x, stacks=' + fort.vaultItems.length + ').')
      })
    )
  )

  // --- /ia loot spawn <stage:1-12> [mult] ---
  root.then(Commands.literal('loot')
    .then(Commands.literal('spawn')
      .then(Commands.argument('stage', Arguments.INTEGER.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var st = Arguments.INTEGER.getResult(ctx, 'stage')
          var res = IA.spawnLootrChest(p.level, p.x, p.y, p.z, st, 1.0, false, 'Admin Stage ' + st)
          return reply(ctx, '§aSpawned Lootr Chest (' + res.table + ') at ' + res.x + ', ' + res.y + ', ' + res.z)
        })
        .then(Commands.argument('mult', Arguments.DOUBLE.create(event))
          .executes(function (ctx) {
            var p = ctx.source.player
            if (!p) return reply(ctx, 'Run as player.')
            var st = Arguments.INTEGER.getResult(ctx, 'stage')
            var m = Arguments.DOUBLE.getResult(ctx, 'mult')
            var res = IA.spawnLootrChest(p.level, p.x, p.y, p.z, st, m, false, 'Admin Stage ' + st)
            return reply(ctx, '§aSpawned Lootr Chest (' + res.table + ', mult=' + m.toFixed(2) + 'x) at ' + res.x + ', ' + res.y + ', ' + res.z)
          })
        )
      )
    )
  )

  // --- /ia skill ---
  root.then(Commands.literal('skill')
    .then(Commands.literal('synergy_check')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          var syns = IA.getActiveSynergies(p)
          return reply(ctx, '§6[' + p.username + ' Synergies] §f' + (syns.length > 0 ? syns.map(function (s) { return s.name }).join(', ') : '(none)'))
        })
      )
    )
    .then(Commands.literal('give_points')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .then(Commands.argument('amount', Arguments.INTEGER.create(event))
          .executes(function (ctx) {
            var p = Arguments.PLAYER.getResult(ctx, 'player')
            var amt = Arguments.INTEGER.getResult(ctx, 'amount')
            ctx.source.server.runCommandSilent('puffish_skills points add ' + p.username + ' archipelago:frontier ' + amt + ' archipelago:admin')
            return reply(ctx, '§aGranted +' + amt + ' Frontier skill points to ' + p.username)
          })
        )
      )
    )
    .then(Commands.literal('reset')
      .then(Commands.argument('player', Arguments.PLAYER.create(event))
        .executes(function (ctx) {
          var p = Arguments.PLAYER.getResult(ctx, 'player')
          ctx.source.server.runCommandSilent('puffish_skills skills reset ' + p.username + ' archipelago:frontier')
          return reply(ctx, '§eReset Frontier skill tree for ' + p.username)
        })
      )
    )
  )

  // --- /ia tps ---
  root.then(Commands.literal('tps')
    .then(Commands.literal('status')
      .executes(function (ctx) {
        return reply(ctx, '§6[IA TPS] §eActive Mobs: §f' + IA.getActiveMobCount() + '/' + IA.MAX_ENCOUNTER_ENTITIES + ' §7| §eQueued Overflow: §f' + IA.spawnQueue.length + ' §7| §eActive Encounters: §f' + Object.keys(IA.activeEncounters).length + ' §7| §eSiege Night: §f' + IA.activeSiegeNight)
      })
    )
    .then(Commands.literal('cleanup')
      .executes(function (ctx) {
        var p = ctx.source.player
        var lvl = p ? p.level : ctx.source.server.overworld()
        var x = p ? p.x : 0
        var y = p ? p.y : 64
        var z = p ? p.z : 0
        var n = IA.runCleanupSweep(lvl, x, y, z, 128)
        return reply(ctx, '§aCleanup sweep removed ' + n + ' stray projectiles/drops.')
      })
    )
    .then(Commands.literal('cap_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        for (var i = 0; i < 65; i++) {
          IA.queueOrSpawnMob(p.level, 'minecraft:zombie', p.x + (i % 8) - 4, p.y, p.z + Math.floor(i / 8) - 4, { encounterId: 'cap_test' })
        }
        return reply(ctx, '§aSpawned 65 test mobs -> Active: ' + IA.getActiveMobCount() + '/' + IA.MAX_ENCOUNTER_ENTITIES + ', Queued: ' + IA.spawnQueue.length)
      })
    )
  )

  // --- /ia abyss breach_test ---
  root.then(Commands.literal('abyss')
    .then(Commands.literal('breach_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        ctx.source.server.runCommandSilent('execute in ' + String(p.level.dimension) + ' run playsound minecraft:entity.zombie.break_wooden_door master @a ' + p.x + ' ' + p.y + ' ' + p.z + ' 1.0 0.6')
        return reply(ctx, '§c[Hullbreaker Breach Test] §7Triggered Abyssal sub breach crunch at your location.')
      })
    )
  )

  // --- /ia debug <errors|clear_errors|selftest> ---
  root.then(Commands.literal('debug')
    .then(Commands.literal('errors')
      .executes(function (ctx) {
        var errs = IA.errors || []
        if (errs.length === 0) {
          return reply(ctx, '§a[IA Debug] 0 recorded runtime errors.')
        }
        reply(ctx, '§c[IA Debug] ' + errs.length + ' recorded runtime error(s) (latest 10):')
        var start = Math.max(0, errs.length - 10)
        for (var i = start; i < errs.length; i++) {
          var e = errs[i]
          reply(ctx, '§7[t=' + e.tick + '] §e' + e.context + ': §f' + e.message)
        }
        return errs.length
      })
    )
    .then(Commands.literal('clear_errors')
      .executes(function (ctx) {
        IA.errors = []
        return reply(ctx, '§a[IA Debug] Cleared error buffer.')
      })
    )
    .then(Commands.literal('selftest')
      .executes(function (ctx) {
        var server = ctx.source.server
        var ov = server.overworld()
        var passed = 0
        var total = 11
        var failures = []
        var errStart = (IA.errors || []).length

        // 1. UUID entity lookup
        try {
          var z1 = ov.createEntity('minecraft:zombie')
          z1.setPos(0.5, 100, 0.5)
          ov.addFreshEntity(z1)
          var foundZ1 = IA.getEntityByUuid(ov, String(z1.uuid))
          var ok1 = foundZ1 != null && String(foundZ1.uuid) === String(z1.uuid)
          z1.discard()
          if (ok1) passed++
          else failures.push('1:getEntityByUuid returned null/mismatch')
        } catch (e1) {
          failures.push('1:' + e1)
        }

        // 2. EntityEvents.beforeHurt (fall & onFire)
        try {
          var z2 = ov.createEntity('minecraft:zombie')
          z2.setPos(2.5, 100, 2.5)
          ov.addFreshEntity(z2)
          z2.attack(z2.damageSources().fall(), 1.0)
          z2.attack(z2.damageSources().onFire(), 1.0)
          z2.discard()
          passed++
        } catch (e2) {
          failures.push('2:' + e2)
        }

        // 3. Airdrop spawn + Mixin damage immunity + Encounter mob spawn + Abort
        try {
          var drop = IA.spawnAirdropAt(ov, 16, 16, 'koth', false)
          var dropEnt = drop ? IA.getEntityByUuid(ov, drop.uuid) : null
          var survivedHurt = false
          if (dropEnt) {
            dropEnt.attack(dropEnt.damageSources().generic(), 20.0)
            survivedHurt = !dropEnt.isRemoved()
          }
          var enc = IA.startEncounter(1, ov, { x: 16, y: 80, z: 16 }, ctx.source.player || null, { source: 'airdrop' })
          var activeAfterStart = IA.getActiveMobCount()
          IA.abortAllAirdrops(server)
          IA.abortEncounter(server, null)
          if (drop && dropEnt && survivedHurt && enc && activeAfterStart > 0) passed++
          else failures.push('3:airdrop/encounter check failed (survived=' + survivedHurt + ', mobs=' + activeAfterStart + ')')
        } catch (e3) {
          IA.abortAllAirdrops(server)
          IA.abortEncounter(server, null)
          if (e3 && e3.javaException) e3.javaException.printStackTrace()
          failures.push('3:' + e3)
        }

        // 4. ServerBossEvent Raid Bar + NaN guard
        try {
          var bar = IA.createRaidBar('SELFTEST BAR', 'BLUE', 'NOTCHED_10')
          IA.updateRaidBar(bar, 'SELFTEST', NaN, ov, 0, 0, 160, 'GREEN', [])
          IA.destroyRaidBar(bar)
          passed++
        } catch (e4) {
          failures.push('4:' + e4)
        }

        // 5. Fort War Vault + ChestGuiMenu + 49-chunk OPAC claim/unclaim
        try {
          var testFort = {
            teamId: '_selftest_team',
            dim: 'minecraft:overworld',
            x: 1600, y: 70, z: 1600,
            wins: 2,
            pendingSiege: false,
            cooldownUntilDay: 0,
            decommissionEndDay: 0,
            vaultRides: 0,
            cashoutEndTick: 0,
            occupied: false,
            soloOptIn: false,
            ownerUuid: '00000000-0000-4000-8000-00000000f047',
            subConfigIndex: -1,
            ringSubConfigIndex: -1,
            bonusClaimsGranted: 0,
            vaultItems: [],
            salvageItems: [],
            _salvageDirty: false
          }
          try {
            IA.forts['_selftest_team'] = testFort
            var metaST = IA.getTeamMeta ? IA.getTeamMeta('_selftest_team') : null
            if (metaST) {
              metaST.wins = 2
              metaST.abandonCooldownUntilDay = 99
            }
            var gtCheck = IA.getWorldGameTime ? IA.getWorldGameTime(server) : -1
            IA.recordSalvagedItemId(testFort, 'minecraft:stone_bricks', 12)
            var zInner = IA.getFortChunkZone('minecraft:overworld', 100, 100)
            var zRing1 = IA.getFortChunkZone('minecraft:overworld', 102, 100)
            var zRing2 = IA.getFortChunkZone('minecraft:overworld', 103, 97)
            var zOut = IA.getFortChunkZone('minecraft:overworld', 104, 100)
            var banked = IA.rollWarVaultBank(server, testFort, 3, 1.25)
            var built = IA.buildFortMenuContainersForTest(server, testFort)

            var claimedTotal = IA.ensureFortChunkClaims ? IA.ensureFortChunkClaims(server, testFort) : 0
            var pacST = Java.loadClass('xaero.pac.common.server.api.OpenPACServerAPI').get(server)
            var claimsST = pacST ? pacST.getServerClaimsManager() : null
            var dimST = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('minecraft:overworld')
            var innerOkCount = 0
            var ringOkCount = 0
            if (claimsST) {
              for (var cdx = -3; cdx <= 3; cdx++) {
                for (var cdz = -3; cdz <= 3; cdz++) {
                  var cClaim = claimsST.get(dimST, 100 + cdx, 100 + cdz)
                  if (cClaim != null && String(cClaim.getPlayerId()) === testFort.ownerUuid) {
                    var cSub = cClaim.getSubConfigIndex()
                    if (Math.max(Math.abs(cdx), Math.abs(cdz)) <= 1) {
                      if (cSub === testFort.subConfigIndex) innerOkCount++
                    } else {
                      if (cSub === testFort.ringSubConfigIndex) ringOkCount++
                    }
                  }
                }
              }
            }
            var unclaimedTotal = IA.unclaimFortChunks ? IA.unclaimFortChunks(server, testFort) : 0

            var okZones = !!(zInner && zInner.zone === 'inner' && zRing1 && zRing1.zone === 'ring' && zRing2 && zRing2.zone === 'ring' && zOut == null)
            var okMeta = !!(gtCheck >= 0 && metaST && metaST.wins === 2 && metaST.abandonCooldownUntilDay === 99)
            var okClaims = !!(testFort.subConfigIndex >= 0 && testFort.ringSubConfigIndex >= 0 && testFort.ringSubConfigIndex !== testFort.subConfigIndex &&
              claimedTotal === 49 && innerOkCount === 9 && ringOkCount === 40 && unclaimedTotal === 49)
            var ok5 = okZones && okMeta && okClaims && banked > 0 && testFort.vaultItems.length > 0 && !built.main.getItem(13).isEmpty() && !built.main.getItem(20).isEmpty() && !built.vault.getItem(0).isEmpty()
            if (ok5) passed++
            else failures.push('5:fort/menu/zone/claim check failed (zones=' + okZones + ', meta=' + okMeta + ', claims=' + okClaims + ' [' + claimedTotal + ',' + innerOkCount + ',' + ringOkCount + ',' + unclaimedTotal + ',sub=' + testFort.subConfigIndex + ',ring=' + testFort.ringSubConfigIndex + '])')
          } finally {
            if (IA.unclaimFortChunks) IA.unclaimFortChunks(server, testFort)
            IA.removeFort(server, '_selftest_team')
            if (IA.teamMeta) delete IA.teamMeta['_selftest_team']
          }
        } catch (e5) {
          IA.removeFort(server, '_selftest_team')
          failures.push('5:' + e5)
        }

        // 6. All 21 encounters valid entity IDs + zero new runtime errors
        try {
          var missingMobs = []
          for (var ei = 0; ei < IA.ENCOUNTERS.length; ei++) {
            var eObj = IA.ENCOUNTERS[ei]
            for (var wi = 0; wi < eObj.waves.length; wi++) {
              var wArr = eObj.waves[wi]
              for (var mi = 0; mi < wArr.length; mi++) {
                if (!IA.entityExists(wArr[mi].id)) missingMobs.push(wArr[mi].id)
              }
            }
          }
          var newErrs = (IA.errors || []).length - errStart
          if (missingMobs.length === 0 && newErrs === 0) passed++
          else failures.push('6:missingMobs=' + missingMobs.join(',') + ' newErrs=' + newErrs)
        } catch (e6) {
          failures.push('6:' + e6)
        }

        // 7. Base Wall-Opening Pathing & Demoman Outer-Wall Detection
        try {
          var BlockPosT = Java.loadClass('net.minecraft.core.BlockPos')
          var BlocksT = Java.loadClass('net.minecraft.world.level.block.Blocks')
          var savedBlocks = []
          var spawnedTestMobs = []
          var setTempBlock = function (bx, by, bz, st) {
            var bp = new BlockPosT(bx, by, bz)
            savedBlocks.push({ pos: bp, state: ov.getBlockState(bp) })
            ov.setBlock(bp, st, 2)
          }
          try {
            // 7a: 7x7 walled room at (36,120,36) with single doorway at east wall (x=39, z=36..37)
            for (var fx = 30; fx <= 42; fx++) {
              for (var fz = 30; fz <= 42; fz++) {
                setTempBlock(fx, 119, fz, BlocksT.STONE_BRICKS.defaultBlockState())
                for (var fy = 120; fy <= 123; fy++) {
                  setTempBlock(fx, fy, fz, BlocksT.AIR.defaultBlockState())
                }
              }
            }
            for (var wx = 33; wx <= 39; wx++) {
              for (var wz = 33; wz <= 39; wz++) {
                if (wx === 33 || wx === 39 || wz === 33 || wz === 39) {
                  if (wx === 39 && (wz === 36 || wz === 37)) continue
                  for (var wy = 120; wy <= 122; wy++) {
                    setTempBlock(wx, wy, wz, BlocksT.STONE_BRICKS.defaultBlockState())
                  }
                }
              }
            }
            var pathFort = { teamId: 'selftest_path', dim: 'minecraft:overworld', x: 36, y: 120, z: 36 }
            var zmb = ov.createEntity('minecraft:zombie')
            zmb.setPos(31.5, 120.0, 36.5)
            zmb.setOnGround(true)
            IA.addAttrMod(zmb, 'minecraft:generic.follow_range', 'ia_siege_aggro', 112.0, 'addition')
            ov.addFreshEntity(zmb)
            spawnedTestMobs.push(zmb)
            var zSt = { stuckTicks: 0, lastGuideTick: -100 }
            if (IA.guideMobTowardCore) IA.guideMobTowardCore(ov, zmb, pathFort, 1.15, zSt, ov.server.tickCount, true)
            var zPath = zmb.getNavigation().getPath()
            var okPath = !!(zPath != null && zPath.canReach())

            // 7b: Demoman 1 block outside Fort inner 3x3 boundary (x=1584..1631, z=1584..1631)
            for (var dx = 1582; dx <= 1585; dx++) {
              for (var dz = 1607; dz <= 1609; dz++) {
                setTempBlock(dx, 119, dz, BlocksT.STONE_BRICKS.defaultBlockState())
                for (var dy = 120; dy <= 122; dy++) {
                  setTempBlock(dx, dy, dz, BlocksT.AIR.defaultBlockState())
                }
              }
            }
            setTempBlock(1584, 120, 1608, BlocksT.STONE_BRICKS.defaultBlockState())
            setTempBlock(1584, 121, 1608, BlocksT.STONE_BRICKS.defaultBlockState())
            var demoFort = { teamId: 'selftest_demo', dim: 'minecraft:overworld', x: 1608, y: 120, z: 1608 }
            var demo = ov.createEntity('born_in_chaos_v1:skeleton_demoman')
            demo.setPos(1583.5, 120.0, 1608.5)
            ov.addFreshEntity(demo)
            spawnedTestMobs.push(demo)
            var okAdj = !!(IA.isInOrAdjacentToFortInner && IA.isInOrAdjacentToFortInner(demoFort, 1583, 1608, 2))
            var okWall = !!(IA.hasWallAheadForBomber && IA.hasWallAheadForBomber(ov, demo, demoFort, true, true))

            var demoLow = ov.createEntity('born_in_chaos_v1:skeleton_demoman')
            demoLow.setPos(1540.5, 120.0, 1608.5)
            demoLow.setHealth(10.0)
            ov.addFreshEntity(demoLow)
            spawnedTestMobs.push(demoLow)
            if (IA.tickSiegeDemoman) IA.tickSiegeDemoman(server, ov, demoLow, String(demoLow.uuid), demoFort, { coreIntegrity: 100 }, ov.server.tickCount)
            var lowSt = IA.getDemomanState ? IA.getDemomanState(String(demoLow.uuid)) : null
            var okLowHp = !!(lowSt && lowSt.fusing === true)

            var newErrs7 = (IA.errors || []).length - errStart
            if (okPath && okAdj && okWall && okLowHp && newErrs7 === 0) passed++
            else failures.push('7:path/demoman failed (okPath=' + okPath + ', okAdj=' + okAdj + ', okWall=' + okWall + ', okLowHp=' + okLowHp + ')')
          } finally {
            for (var sm = 0; sm < spawnedTestMobs.length; sm++) {
              try { spawnedTestMobs[sm].discard() } catch (eD) {}
            }
            for (var sb = savedBlocks.length - 1; sb >= 0; sb--) {
              ov.setBlock(savedBlocks[sb].pos, savedBlocks[sb].state, 2)
            }
          }
        } catch (e7) {
          failures.push('7:' + e7)
        }

        // 8. ProgressiveStages 12-stage integration (zero showcase stages)
        try {
          if (typeof ProgressiveStages === 'undefined' || !ProgressiveStages) {
            failures.push('8:ProgressiveStages binding undefined')
          } else {
            var missingPs = []
            for (var psI = 1; psI <= 12; psI++) {
              if (!ProgressiveStages.exists('archipelago:stage_' + psI)) missingPs.push(psI)
            }
            var allPs = ProgressiveStages.all()
            var showcaseHits = []
            for (var ai = 0; ai < allPs.size(); ai++) {
              var sName = String(allPs.get(ai))
              if (sName.indexOf('showcase:') === 0) showcaseHits.push(sName)
            }
            if (missingPs.length === 0 && showcaseHits.length === 0) passed++
            else failures.push('8:PS check failed (missing=' + JSON.stringify(missingPs) + ', showcase=' + showcaseHits.length + ')')
          }
        } catch (e8) {
          failures.push('8:' + e8)
        }

        // 9. Scaled Lootr Chest Math & Native LootrInventory Population
        try {
          var ResourceLocationL = Java.loadClass('net.minecraft.resources.ResourceLocation')
          var ResourceKeyL = Java.loadClass('net.minecraft.resources.ResourceKey')
          var RegistriesL = Java.loadClass('net.minecraft.core.registries.Registries')
          var BlockPosL = Java.loadClass('net.minecraft.core.BlockPos')
          var Vec3L = Java.loadClass('net.minecraft.world.phys.Vec3')
          var UUIDL = Java.loadClass('java.util.UUID')
          var LootrAPIL = Java.loadClass('noobanidus.mods.lootr.common.api.LootrAPI')
          var ILootrInfoProviderL = Java.loadClass('noobanidus.mods.lootr.common.api.data.ILootrInfoProvider')
          var EmptyLootFillerL = Java.loadClass('noobanidus.mods.lootr.common.api.data.EmptyLootFiller')

          var stage5Key = ResourceKeyL.create(RegistriesL.LOOT_TABLE, ResourceLocationL.parse('archipelago:chests/stage_5'))
          var testVec = new Vec3L(0.5, 100.5, 0.5)
          var sumBaseStack = 0
          var sumBaseNon = 0
          var sumScaledStack = 0
          var sumScaledNon = 0
          var rollOk = true
          for (var r1 = 0; r1 < 20; r1++) {
            var res1 = IA.rollScaledStageLoot(server, ov, stage5Key, testVec, null, 1.0)
            var res3 = IA.rollScaledStageLoot(server, ov, stage5Key, testVec, null, 3.0)
            if (!res1.ok || !res3.ok) { rollOk = false; break }
            sumBaseStack += res1.scaledStackables
            sumBaseNon += res1.finalNonStack
            sumScaledStack += res3.scaledStackables
            sumScaledNon += res3.finalNonStack
          }
          var stackRatio = sumBaseStack > 0 ? (sumScaledStack / sumBaseStack) : 0
          var nonRatio = sumBaseNon > 0 ? (sumScaledNon / sumBaseNon) : 0

          var chestRes = IA.spawnLootrChest(ov, 16, 120, 16, 5, 2.5, false, 'Selftest Chest')
          var chestPos = new BlockPosL(16, 120, 16)
          var prov = ILootrInfoProviderL.of(chestPos, ov)
          var synthUuid = UUIDL.fromString('00000000-0000-4000-8000-000000001007')
          var savedData = prov ? LootrAPIL.getData(prov) : null
          var lootInv = savedData ? savedData.createInventory(prov, synthUuid, EmptyLootFillerL.INSTANCE) : null
          var rolledChest = IA.rollScaledStageLoot(server, ov, stage5Key, new Vec3L(16.5, 120.5, 16.5), null, 2.5)
          var fillRes = (lootInv && rolledChest.ok) ? IA.fillContainerWithScaledLoot(lootInv, rolledChest.stacks) : null
          var nonEmptySlots = 0
          if (lootInv) {
            for (var si = 0; si < lootInv.getContainerSize(); si++) {
              if (!lootInv.getItem(si).isEmpty()) nonEmptySlots++
            }
          }
          if (savedData) savedData.clearInventories(synthUuid)
          IA.removeTimedLootChest(server, chestRes.key)

          var newErrs9 = (IA.errors || []).length - errStart
          var okRatio = rollOk && stackRatio >= 2.1 && stackRatio <= 3.9 && nonRatio >= 1.8 && nonRatio <= 4.5
          var okInv = !!(prov && savedData && lootInv && fillRes && fillRes.placed > 0 && nonEmptySlots === fillRes.placed)
          if (okRatio && okInv && newErrs9 === 0) passed++
          else failures.push('9:loot scaling/inv check failed (rollOk=' + rollOk + ', stackRatio=' + stackRatio.toFixed(2) + ', nonRatio=' + nonRatio.toFixed(2) + ', blk=' + String(ov.getBlockState(chestPos).block.id) + ', prov=' + (prov != null) + ', sd=' + (savedData != null) + ', inv=' + (lootInv != null) + ', placed=' + (fillRes ? fillRes.placed : -1) + ', nonEmpty=' + nonEmptySlots + ', newErrs=' + newErrs9 + ')')
        } catch (e9) {
          try { IA.removeTimedLootChest(server, 'minecraft:overworld:16,120,16') } catch (ignore9) {}
          failures.push('9:' + e9)
        }

        // 10. Siege Zero-Drops & Non-Zombie Core Damage
        try {
          var AABBT = Java.loadClass('net.minecraft.world.phys.AABB')
          var testTid = '_selftest_siege'
          var testFortS = {
            teamId: testTid,
            dim: 'minecraft:overworld',
            x: 48,
            y: 120,
            z: 48,
            wins: 0,
            ownerUuid: '00000000-0000-4000-8000-000000001010'
          }
          var testSiegeS = {
            teamId: testTid,
            phase: 'active',
            coreIntegrity: 100,
            lastEngagementTick: server.tickCount,
            lastCombatCoreAlertTick: server.tickCount
          }
          var spawnedTestEnts = []
          var savedWallBlocks = []
          try {
            IA.forts[testTid] = testFortS
            IA.activeSieges[testTid] = testSiegeS

            // Clear any stray items/xp in the test area beforehand
            var preBox = new AABBT(42, 114, 42, 55, 128, 55)
            var preList = ov.getEntities(null, preBox)
            for (var pl = 0; pl < preList.size(); pl++) {
              var pe = preList.get(pl)
              var pt = String(pe.type)
              if (pt === 'minecraft:item' || pt === 'minecraft:experience_orb') pe.discard()
            }

            var knight = IA.spawnMobImmediate(ov, 'born_in_chaos_v1:door_knight', 49, 120, 48, {
              encounterId: 'selftest_siege',
              teamId: testTid,
              siegeAggro: true,
              tags: ['ia_siege_mob']
            })
            var fly = IA.spawnMobImmediate(ov, 'born_in_chaos_v1:corpse_fly', 48, 121.8, 49, {
              encounterId: 'selftest_siege',
              teamId: testTid,
              siegeAggro: true,
              tags: ['ia_siege_mob']
            })
            var ravager = IA.spawnMobImmediate(ov, 'minecraft:ravager', 46, 120, 48, {
              encounterId: 'selftest_siege',
              teamId: testTid,
              isBoss: true,
              siegeAggro: true,
              tags: ['ia_siege_mob']
            })
            var siegeZom = IA.spawnMobImmediate(ov, 'minecraft:zombie', 49, 120, 49, {
              encounterId: 'selftest_siege',
              teamId: testTid,
              siegeAggro: true,
              tags: ['ia_siege_mob']
            })
            var farZom = IA.spawnMobImmediate(ov, 'minecraft:zombie', 50, 120, 48, {
              encounterId: 'selftest_siege',
              teamId: testTid,
              siegeAggro: true,
              tags: ['ia_siege_mob']
            })
            if (knight) spawnedTestEnts.push(knight)
            if (fly) spawnedTestEnts.push(fly)
            if (ravager) spawnedTestEnts.push(ravager)
            if (siegeZom) spawnedTestEnts.push(siegeZom)
            if (farZom) spawnedTestEnts.push(farZom)

            var rKnight = knight ? IA.isWithinCoreStrikeRange(knight, testFortS) : false
            var rFly = fly ? IA.isWithinCoreStrikeRange(fly, testFortS) : false
            var rRav = ravager ? IA.isWithinCoreStrikeRange(ravager, testFortS) : false
            var rFar = farZom ? IA.isWithinCoreStrikeRange(farZom, testFortS) : true

            var nowS = server.tickCount
            if (knight) IA.tickSiegeCombatMob(server, ov, knight, String(knight.uuid), testFortS, testSiegeS, { teamId: testTid, isBoss: false }, nowS)
            if (fly) IA.tickSiegeCombatMob(server, ov, fly, String(fly.uuid), testFortS, testSiegeS, { teamId: testTid, isBoss: false }, nowS)
            if (ravager) IA.tickSiegeCombatMob(server, ov, ravager, String(ravager.uuid), testFortS, testSiegeS, { teamId: testTid, isBoss: true }, nowS)

            var integAfter = testSiegeS.coreIntegrity

            var BPosS = Java.loadClass('net.minecraft.core.BlockPos')
            var BlksS = Java.loadClass('net.minecraft.world.level.block.Blocks')
            var wPos1 = new BPosS(47, 120, 48)
            var wPos2 = new BPosS(47, 121, 48)
            savedWallBlocks.push({ pos: wPos1, state: ov.getBlockState(wPos1) })
            savedWallBlocks.push({ pos: wPos2, state: ov.getBlockState(wPos2) })
            ov.setBlock(wPos1, BlksS.STONE_BRICKS.defaultBlockState(), 2)
            ov.setBlock(wPos2, BlksS.STONE_BRICKS.defaultBlockState(), 2)
            var wallZom = IA.spawnMobImmediate(ov, 'minecraft:zombie', 46, 120, 48, {
              encounterId: 'selftest_siege',
              teamId: testTid,
              siegeAggro: true,
              tags: ['ia_siege_mob']
            })
            if (wallZom) spawnedTestEnts.push(wallZom)
            var rWall = wallZom ? IA.isWithinCoreStrikeRange(wallZom, testFortS) : true

            // Kill door_knight and siege zombie and verify 0 items + 0 XP orbs spawn
            if (knight && knight.isAlive()) knight.kill()
            if (siegeZom && siegeZom.isAlive()) siegeZom.kill()

            var postList = ov.getEntities(null, preBox)
            var droppedItems = 0
            var droppedXp = 0
            for (var po = 0; po < postList.size(); po++) {
              var poe = postList.get(po)
              var pot = String(poe.type)
              if (pot === 'minecraft:item') {
                droppedItems++
                poe.discard()
              } else if (pot === 'minecraft:experience_orb') {
                droppedXp++
                poe.discard()
              }
            }

            var newErrs10 = (IA.errors || []).length - errStart
            var okRange = rKnight && rFly && rRav && !rFar && !rWall
            var okDmg = (integAfter === 86)
            var okZeroDrops = (droppedItems === 0 && droppedXp === 0)
            if (okRange && okDmg && okZeroDrops && newErrs10 === 0) passed++
            else failures.push('10:siege drop/core check failed (range=' + [rKnight, rFly, rRav, rFar, rWall].join('/') + ', integ=' + integAfter + ', items=' + droppedItems + ', xp=' + droppedXp + ', newErrs=' + newErrs10 + ')')
          } finally {
            for (var sw = savedWallBlocks.length - 1; sw >= 0; sw--) {
              ov.setBlock(savedWallBlocks[sw].pos, savedWallBlocks[sw].state, 2)
            }
            for (var se = 0; se < spawnedTestEnts.length; se++) {
              var sEnt = spawnedTestEnts[se]
              if (sEnt) {
                var su = String(sEnt.uuid)
                if (IA.activeMobs && IA.activeMobs[su]) delete IA.activeMobs[su]
                if (IA.removeFromSiegeTeam) IA.removeFromSiegeTeam(server, su)
                if (sEnt.isAlive()) sEnt.discard()
              }
            }
            delete IA.activeSieges[testTid]
            delete IA.forts[testTid]
          }
        } catch (e10) {
          failures.push('10:' + e10)
        }

        // 11. Global Lootr Everything Multiplier (M_all) on World Lootr Chests
        try {
          var FakePlayerFactoryL = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayerFactory')
          var DefaultLootFillerL = Java.loadClass('noobanidus.mods.lootr.common.api.data.DefaultLootFiller')
          var ChestBlockEntityL = Java.loadClass('net.minecraft.world.level.block.entity.ChestBlockEntity')
          var BlocksL11 = Java.loadClass('net.minecraft.world.level.block.Blocks')
          var BlockPosL11 = Java.loadClass('net.minecraft.core.BlockPos')
          var dummyPos11 = new BlockPosL11(0, 100, 0)
          var dummyState11 = BlocksL11.CHEST.defaultBlockState()
          var ResourceLocationL11 = Java.loadClass('net.minecraft.resources.ResourceLocation')
          var ResourceKeyL11 = Java.loadClass('net.minecraft.resources.ResourceKey')
          var RegistriesL11 = Java.loadClass('net.minecraft.core.registries.Registries')
          var LootParamsBuilderL11 = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
          var LootContextParamsL11 = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams')
          var LootContextParamSetsL11 = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
          var Vec3L11 = Java.loadClass('net.minecraft.world.phys.Vec3')

          var fakeP = FakePlayerFactoryL.getMinecraft(ov)
          var dungeonKey = ResourceKeyL11.create(RegistriesL11.LOOT_TABLE, ResourceLocationL11.parse('minecraft:chests/simple_dungeon'))
          var dungeonTable = server.reloadableRegistries().getLootTable(dungeonKey)
          var params11 = new LootParamsBuilderL11(ov)
            .withParameter(LootContextParamsL11.ORIGIN, new Vec3L11(0.5, 100.5, 0.5))
            .withParameter(LootContextParamsL11.THIS_ENTITY, fakeP)
            .create(LootContextParamSetsL11.CHEST)

          var sumStackBase = 0
          var sumNonBase = 0
          var sumStackMult = 0
          var sumNonMult = 0
          try {
            for (var t11 = 0; t11 < 30; t11++) {
              var seed11 = 100000 + t11
              fakeP.persistentData.putDouble('ia_m_all', 1.0)
              var contBase = new ChestBlockEntityL(dummyPos11, dummyState11)
              DefaultLootFillerL.performFill(null, fakeP, dungeonKey, dungeonTable, contBase, params11, seed11)
              for (var sb = 0; sb < 27; sb++) {
                var stB = contBase.getItem(sb)
                if (!stB.isEmpty()) {
                  if (stB.getMaxStackSize() <= 1) sumNonBase += stB.getCount()
                  else sumStackBase += stB.getCount()
                }
              }

              fakeP.persistentData.putDouble('ia_m_all', 1.5)
              var contMult = new ChestBlockEntityL(dummyPos11, dummyState11)
              DefaultLootFillerL.performFill(null, fakeP, dungeonKey, dungeonTable, contMult, params11, seed11)
              for (var sm = 0; sm < 27; sm++) {
                var stM = contMult.getItem(sm)
                if (!stM.isEmpty()) {
                  if (stM.getMaxStackSize() <= 1) sumNonMult += stM.getCount()
                  else sumStackMult += stM.getCount()
                }
              }
            }
          } finally {
            fakeP.persistentData.putDouble('ia_m_all', 1.0)
          }

          var ratio11 = sumStackBase > 0 ? (sumStackMult / sumStackBase) : 0
          var newErrs11 = (IA.errors || []).length - errStart
          if (ratio11 >= 1.25 && ratio11 <= 1.80 && sumNonMult >= sumNonBase && newErrs11 === 0) passed++
          else failures.push('11:global lootr M_all failed (ratio=' + ratio11.toFixed(2) + ', stackBase=' + sumStackBase + ', stackMult=' + sumStackMult + ', nonBase=' + sumNonBase + ', nonMult=' + sumNonMult + ', newErrs=' + newErrs11 + ')')
        } catch (e11) {
          failures.push('11:' + e11)
        }

        var summary = '[IA SELFTEST] PASSED ' + passed + '/' + total + ' | Runtime Errors: ' + (IA.errors || []).length
        if (failures.length > 0) {
          reply(ctx, '§c' + summary + ' | Failures: ' + failures.join(' ; '))
          return 0
        }
        return reply(ctx, '§a' + summary)
      })
    )
  )

  // --- /ia gear test [stage] [diff] ---
  function spawnGearTestZombie(ctx, p, stOverride, diffOverride) {
    var pd = IA.getPlayerData(p)
    var st = stOverride != null ? Math.max(0, Math.min(12, stOverride)) : pd.stage
    var df = diffOverride != null ? Math.max(0, Math.min(400, diffOverride)) : (stOverride != null && IA.STAGES[st] ? IA.STAGES[st].base : pd.diff)
    var lvl = p.level
    var ent = lvl.createEntity('minecraft:zombie')
    if (!ent) return reply(ctx, '§cFailed to create test zombie.')
    var look = p.getLookAngle()
    ent.setPos(p.x + look.x() * 3.0, p.y, p.z + look.z() * 3.0)
    ent.addTag('ia_standard_zombie')
    lvl.addFreshEntity(ent)
    var res = IA.applyStagedZombieGear ? IA.applyStagedZombieGear(ent, { stage: st, diff: df, isSiege: true, preservePreEquipped: false }) : null
    if (!res) return reply(ctx, '§capplyStagedZombieGear not loaded.')
    return reply(ctx, '§6[Gear Test] §eStage §f' + res.stage + ' §7(Diff §f' + res.diff.toFixed(1) + '§7) -> Main: §a' + (res.mainhand || 'none') + ' §7| Off: §b' + (res.offhand || 'none') + ' §7| Armor: §f' + (res.armor.length > 0 ? res.armor.join(', ') : 'none'))
  }

  root.then(Commands.literal('gear')
    .then(Commands.literal('test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        return spawnGearTestZombie(ctx, p, null, null)
      })
      .then(Commands.argument('stage', Arguments.INTEGER.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var st = Arguments.INTEGER.getResult(ctx, 'stage')
          return spawnGearTestZombie(ctx, p, st, null)
        })
        .then(Commands.argument('diff', Arguments.DOUBLE.create(event))
          .executes(function (ctx) {
            var p = ctx.source.player
            if (!p) return reply(ctx, 'Run as player.')
            var st = Arguments.INTEGER.getResult(ctx, 'stage')
            var df = Arguments.DOUBLE.getResult(ctx, 'diff')
            return spawnGearTestZombie(ctx, p, st, df)
          })
        )
      )
    )
  )

  // --- /ia invdump <filename> & /invdump <filename> ---
  root.then(Commands.literal('invdump')
    .then(Commands.argument('filename', Arguments.GREEDY_STRING.create(event))
      .executes(function (ctx) {
        return dumpInventoryCommand(ctx, Arguments.GREEDY_STRING.getResult(ctx, 'filename'))
      })
    )
  )

  event.register(root)
  event.register(
    Commands.literal('invdump')
      .requires(function (src) { return src.hasPermission(2) })
      .then(Commands.argument('filename', Arguments.GREEDY_STRING.create(event))
        .executes(function (ctx) {
          return dumpInventoryCommand(ctx, Arguments.GREEDY_STRING.getResult(ctx, 'filename'))
        })
      )
  )
})
