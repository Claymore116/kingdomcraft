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
    .then(Commands.literal('builder_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var fort = IA.forts[tid]
        var siege = IA.activeSieges[tid]
        if (!fort || !siege || siege.phase !== 'active') return reply(ctx, '§cRequires an active Fort Siege.')
        var snap = IA.computePartySnapshot(p.level, fort.x, fort.y, fort.z, p)
        var ent = IA.queueOrSpawnMob(p.level, 'minecraft:zombie', p.x + 2, p.y, p.z + 2, {
          encounterId: siege.encInstId || ('siege_' + tid), wave: 1, isBoss: false, snapshot: snap,
          customName: '§eSiege Builder',
          tags: ['ia_siege_mob', 'ia_siege_builder', 'ia_standard_zombie', 'ia_siege_team_' + tid],
          teamId: tid, siegeRole: 'builder', siegeAggro: true,
          equipment: { offhand: 'minecraft:scaffolding', head: 'minecraft:golden_helmet' }
        })
        return reply(ctx, ent ? '§aSpawned Siege Builder!' : '§eQueued Siege Builder.')
      })
    )
    .then(Commands.literal('heavy_miner_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var fort = IA.forts[tid]
        var siege = IA.activeSieges[tid]
        if (!fort || !siege || siege.phase !== 'active') return reply(ctx, '§cRequires an active Fort Siege.')
        var snap = IA.computePartySnapshot(p.level, fort.x, fort.y, fort.z, p)
        var hmId = snap.sEff >= 5 ? 'born_in_chaos_v1:pumpkin_bruiser' : 'born_in_chaos_v1:zombie_bruiser'
        var ent = IA.queueOrSpawnMob(p.level, hmId, p.x + 2, p.y, p.z + 2, {
          encounterId: siege.encInstId || ('siege_' + tid), wave: 1, isBoss: false, snapshot: snap,
          customName: '§c§lHeavy Siege Miner', extraHpMult: 1.5,
          tags: ['ia_siege_mob', 'ia_siege_heavy_miner', 'ia_siege_3x3_breaker', 'ia_siege_team_' + tid],
          teamId: tid, siegeRole: 'heavy_miner', siegeAggro: true
        })
        if (ent && IA.addAttrMod) {
          IA.addAttrMod(ent, 'minecraft:generic.armor', 'ia_hm_armor', 6.0, 'addition')
          IA.addAttrMod(ent, 'minecraft:generic.knockback_resistance', 'ia_hm_kb', 0.8, 'addition')
          IA.addAttrMod(ent, 'minecraft:generic.movement_speed', 'ia_hm_slow', -0.15, 'multiply_base')
        }
        return reply(ctx, ent ? ('§aSpawned Heavy 3x3 Siege Miner (' + hmId + ')!') : '§eQueued Heavy Siege Miner.')
      })
    )
    .then(Commands.literal('thrasher_breaker_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var fort = IA.forts[tid]
        var siege = IA.activeSieges[tid]
        if (!fort || !siege || siege.phase !== 'active') return reply(ctx, '§cRequires an active Fort Siege.')
        var snap = IA.computePartySnapshot(p.level, fort.x, fort.y, fort.z, p)
        var ent = IA.queueOrSpawnMob(p.level, 'born_in_chaos_v1:skeleton_thrasher', p.x + 2, p.y, p.z + 2, {
          encounterId: siege.encInstId || ('siege_' + tid), wave: 1, isBoss: false, snapshot: snap,
          tags: ['ia_siege_mob', 'ia_siege_heavy_miner', 'ia_siege_3x3_breaker', 'ia_siege_team_' + tid],
          teamId: tid, siegeRole: 'thrasher_breaker', siegeAggro: true
        })
        return reply(ctx, ent ? '§aSpawned 3x3-breaking Skeleton Thrasher (keeps native weapon)!' : '§eQueued Skeleton Thrasher 3x3 Breaker.')
      })
    )
    .then(Commands.literal('lobber_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var tid = IA.getTeamId(p)
        var fort = IA.forts[tid]
        var siege = IA.activeSieges[tid]
        if (!fort || !siege || siege.phase !== 'active') return reply(ctx, '§cRequires an active Fort Siege.')
        var snap = IA.computePartySnapshot(p.level, fort.x, fort.y, fort.z, p)
        var ent = IA.queueOrSpawnMob(p.level, 'born_in_chaos_v1:zombie_bruiser', p.x + 2, p.y, p.z + 2, {
          encounterId: siege.encInstId || ('siege_' + tid), wave: 1, isBoss: false, snapshot: snap,
          customName: '§dSiege Lobber', extraHpMult: 0.6,
          tags: ['ia_siege_mob', 'ia_siege_lobber', 'ia_siege_team_' + tid],
          teamId: tid, siegeRole: 'lobber', siegeAggro: true,
          equipment: { head: 'minecraft:iron_helmet' }
        })
        return reply(ctx, ent ? '§aSpawned Ballistic Siege Lobber!' : '§eQueued Siege Lobber.')
      })
    )
    .then(Commands.literal('obj_spawn')
      .then(Commands.argument('type', Arguments.WORD.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var tid = IA.getTeamId(p)
          var fort = IA.forts[tid]
          var siege = IA.activeSieges[tid]
          if (!fort || !siege || siege.phase !== 'active') return reply(ctx, '§cRequires an active Fort Siege.')
          var t = String(Arguments.WORD.getResult(ctx, 'type')).toLowerCase()
          var st = Math.max(1, IA.getPlayerData(p).stage)
          var obj = IA.spawnSiegeObjective ? IA.spawnSiegeObjective(ctx.source.server, p.level, fort, siege, t, st, -1) : null
          return reply(ctx, obj ? ('§aSpawned ' + obj.type + ' objective at ' + obj.x + ',' + obj.y + ',' + obj.z) : '§cFailed to spawn objective.')
        })
      )
    )
    .then(Commands.literal('modifier')
      .then(Commands.literal('list')
        .executes(function (ctx) {
          var keys = Object.keys(IA.SIEGE_MODIFIERS || {})
          reply(ctx, '§6=== Siege Modifiers ===')
          for (var i = 0; i < keys.length; i++) {
            var m = IA.SIEGE_MODIFIERS[keys[i]]
            reply(ctx, '§e' + m.id + ' §7(Stg ' + m.minStage + '+): §f' + m.desc)
          }
          return keys.length
        })
      )
      .then(Commands.literal('set')
        .then(Commands.argument('mod_id', Arguments.WORD.create(event))
          .executes(function (ctx) {
            var p = ctx.source.player
            if (!p) return reply(ctx, 'Run as player.')
            var mid = String(Arguments.WORD.getResult(ctx, 'mod_id')).toLowerCase()
            if (!IA.SIEGE_MODIFIERS || !IA.SIEGE_MODIFIERS[mid]) return reply(ctx, '§cUnknown modifier: ' + mid)
            IA.forcedNextModifiers[IA.getTeamId(p)] = [mid]
            return reply(ctx, '§aNext Fort Siege forced to use modifier: §e' + mid)
          })
        )
      )
      .then(Commands.literal('clear')
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          delete IA.forcedNextModifiers[IA.getTeamId(p)]
          return reply(ctx, '§eCleared forced Siege Modifier override.')
        })
      )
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
    .then(Commands.literal('tamper_clear')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var n = IA.clearChunkTamperRadius ? IA.clearChunkTamperRadius(p.blockPosition().x >> 4, p.blockPosition().z >> 4, 4) : 0
        return reply(ctx, '§aCleared chunk tamper tracking for §f' + n + ' §achunk(s) in radius 4.')
      })
      .then(Commands.argument('radius_chunks', Arguments.INTEGER.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var r = Math.max(0, Math.min(16, Arguments.INTEGER.getResult(ctx, 'radius_chunks')))
          var n = IA.clearChunkTamperRadius ? IA.clearChunkTamperRadius(p.blockPosition().x >> 4, p.blockPosition().z >> 4, r) : 0
          return reply(ctx, '§aCleared chunk tamper tracking for §f' + n + ' §achunk(s) in radius ' + r + '.')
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
    .then(Commands.literal('restore_blocks')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var fort = IA.forts[IA.getTeamId(p)]
        if (!fort) return reply(ctx, '§cNo Fort Core found.')
        var n = IA.restoreFortDamagedBlocks ? IA.restoreFortDamagedBlocks(ctx.source.server, fort, false) : 0
        return reply(ctx, '§aRestoring ' + n + ' damaged Fort block(s) into the world.')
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

  // --- /ia loot spawn <stage:1-12> [mult] [airdrop|siege] & /ia loot affix_test [stage] ---
  root.then(Commands.literal('loot')
    .then(Commands.literal('spawn')
      .then(Commands.argument('stage', Arguments.INTEGER.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var st = Arguments.INTEGER.getResult(ctx, 'stage')
          var res = IA.spawnLootrChest(p.level, p.x, p.y, p.z, st, 1.0, false, 'Admin Airdrop Stage ' + st, { lootType: 'airdrop' })
          return reply(ctx, '§aSpawned Airdrop Lootr Chest (' + res.table + ') at ' + res.x + ', ' + res.y + ', ' + res.z)
        })
        .then(Commands.argument('mult', Arguments.DOUBLE.create(event))
          .executes(function (ctx) {
            var p = ctx.source.player
            if (!p) return reply(ctx, 'Run as player.')
            var st = Arguments.INTEGER.getResult(ctx, 'stage')
            var m = Arguments.DOUBLE.getResult(ctx, 'mult')
            var res = IA.spawnLootrChest(p.level, p.x, p.y, p.z, st, m, false, 'Admin Airdrop Stage ' + st, { lootType: 'airdrop' })
            return reply(ctx, '§aSpawned Airdrop Lootr Chest (' + res.table + ', mult=' + m.toFixed(2) + 'x) at ' + res.x + ', ' + res.y + ', ' + res.z)
          })
          .then(Commands.argument('type', Arguments.WORD.create(event))
            .suggests(function (ctx, b) { b.suggest('airdrop'); b.suggest('siege'); return b.buildFuture() })
            .executes(function (ctx) {
              var p = ctx.source.player
              if (!p) return reply(ctx, 'Run as player.')
              var st = Arguments.INTEGER.getResult(ctx, 'stage')
              var m = Arguments.DOUBLE.getResult(ctx, 'mult')
              var lt = String(Arguments.WORD.getResult(ctx, 'type')).toLowerCase() === 'siege' ? 'siege' : 'airdrop'
              var lbl = (lt === 'siege' ? 'Admin Siege Spoils Stage ' : 'Admin Airdrop Stage ') + st
              var res = IA.spawnLootrChest(p.level, p.x, p.y, p.z, st, m, false, lbl, { lootType: lt })
              return reply(ctx, '§aSpawned ' + lt.toUpperCase() + ' Lootr Chest (' + res.table + ', mult=' + m.toFixed(2) + 'x) at ' + res.x + ', ' + res.y + ', ' + res.z)
            })
          )
        )
      )
    )
    .then(Commands.literal('affix_test')
      .executes(function (ctx) {
        var p = ctx.source.player
        if (!p) return reply(ctx, 'Run as player.')
        var st = Math.max(1, IA.getPlayerData(p).stage || 8)
        var g = IA.buildSpecItemStack({ id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mcx_spear_lt', fireMode: 'AUTO', stage: st }, 1)
        var a = Item.of('packengine:fracturepoint_killa_chestplate', 1)
        var w = Item.of('born_in_chaos_v1:darkwarblade', 1)
        if (IA.applySiegeAffixes) {
          IA.applySiegeAffixes(g, st, true, p.server)
          IA.applySiegeAffixes(a, st, true, p.server)
          IA.applySiegeAffixes(w, st, true, p.server)
        }
        p.give(g); p.give(a); p.give(w)
        return reply(ctx, '§aGave Stage ' + st + ' Siege-affixed gun, armor, and melee!')
      })
      .then(Commands.argument('stage', Arguments.INTEGER.create(event))
        .executes(function (ctx) {
          var p = ctx.source.player
          if (!p) return reply(ctx, 'Run as player.')
          var st = Math.max(1, Math.min(12, Arguments.INTEGER.getResult(ctx, 'stage')))
          var g = IA.buildSpecItemStack({ id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mcx_spear_lt', fireMode: 'AUTO', stage: st }, 1)
          var a = Item.of('packengine:fracturepoint_killa_chestplate', 1)
          var w = Item.of('born_in_chaos_v1:darkwarblade', 1)
          if (IA.applySiegeAffixes) {
            IA.applySiegeAffixes(g, st, true, p.server)
            IA.applySiegeAffixes(a, st, true, p.server)
            IA.applySiegeAffixes(w, st, true, p.server)
          }
          p.give(g); p.give(a); p.give(w)
          return reply(ctx, '§aGave Stage ' + st + ' Siege-affixed gun, armor, and melee!')
        })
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
        var total = 22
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

        // 12. Global Obsidian Hardness Cap (6.5) + Preserved Blast Res + Heavy Miner 3x3 + Exact World Block Restoration
        try {
          var Blocks12 = Java.loadClass('net.minecraft.world.level.block.Blocks')
          var BlockPos12 = Java.loadClass('net.minecraft.core.BlockPos')
          var Direction12 = Java.loadClass('net.minecraft.core.Direction')
          var StairBlock12 = Java.loadClass('net.minecraft.world.level.block.StairBlock')
          var BuiltIn12 = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
          var RL12 = Java.loadClass('net.minecraft.resources.ResourceLocation')

          var obsBlock = Blocks12.OBSIDIAN
          var obsHard = Number(obsBlock.defaultBlockState().getDestroySpeed(null, null))
          var obsBlast = Number(obsBlock.getExplosionResistance())
          var fcBlock = BuiltIn12.BLOCK.get(RL12.parse('kubejs:fort_core'))
          var fcHard = Number(fcBlock.defaultBlockState().getDestroySpeed(null, null))
          var okObs = obsHard <= 6.51 && obsHard > 0 && obsBlast >= 1200.0 && fcHard >= 49.0

          var tid12 = '_selftest_hm'
          var fort12 = { teamId: tid12, dim: 'minecraft:overworld', x: 80, y: 120, z: 80, damagedBlocks: {} }
          var siege12 = { teamId: tid12, phase: 'active', coreIntegrity: 100, tempBlocks: {} }
          var saved12 = []
          var hmEnt = null
          try {
            IA.forts[tid12] = fort12
            IA.activeSieges[tid12] = siege12
            var stairState = Blocks12.STONE_BRICK_STAIRS.defaultBlockState().setValue(StairBlock12.FACING, Direction12.EAST)
            for (var wy12 = 120; wy12 <= 122; wy12++) {
              for (var wz12 = 79; wz12 <= 81; wz12++) {
                var bp12 = new BlockPos12(76, wy12, wz12)
                saved12.push({ pos: bp12, state: ov.getBlockState(bp12) })
                ov.setBlock(bp12, (wy12 === 121 && wz12 === 80) ? stairState : Blocks12.STONE_BRICKS.defaultBlockState(), 2)
              }
            }
            hmEnt = ov.createEntity('minecraft:zombie')
            hmEnt.setPos(74.5, 120.0, 80.5)
            hmEnt.addTag('ia_siege_heavy_miner')
            ov.addFreshEntity(hmEnt)
            var carved = IA.breakHeavyMiner3x3 ? IA.breakHeavyMiner3x3(ov, hmEnt, new BlockPos12(76, 121, 80), fort12) : 0
            var dmgCount12 = Object.keys(fort12.damagedBlocks).length
            var restored12 = IA.restoreFortDamagedBlocks ? IA.restoreFortDamagedBlocks(server, fort12, true) : 0
            var checkStair = ov.getBlockState(new BlockPos12(76, 121, 80))
            var stairOk = String(BuiltIn12.BLOCK.getKey(checkStair.getBlock())) === 'minecraft:stone_brick_stairs' &&
              String(checkStair.getValue(StairBlock12.FACING)) === 'east'
            var newErrs12 = (IA.errors || []).length - errStart
            if (okObs && carved === 9 && dmgCount12 === 9 && restored12 === 9 && stairOk && newErrs12 === 0) passed++
            else failures.push('12:hardness/3x3/restore failed (obsHard=' + obsHard + ', obsBlast=' + obsBlast + ', fcHard=' + fcHard + ', carved=' + carved + ', dmg=' + dmgCount12 + ', rest=' + restored12 + ', stairOk=' + stairOk + ')')
          } finally {
            if (hmEnt && hmEnt.isAlive()) hmEnt.discard()
            for (var s12 = saved12.length - 1; s12 >= 0; s12--) ov.setBlock(saved12[s12].pos, saved12[s12].state, 2)
            delete IA.activeSieges[tid12]
            delete IA.forts[tid12]
          }
        } catch (e12) {
          failures.push('12:' + e12)
        }

        // 13. Temp Siege Block Exclusion & Auto-Decay Cleanup
        try {
          var Blocks13 = Java.loadClass('net.minecraft.world.level.block.Blocks')
          var BlockPos13 = Java.loadClass('net.minecraft.core.BlockPos')
          var tid13 = '_selftest_tmp'
          var fort13 = { teamId: tid13, dim: 'minecraft:overworld', x: 96, y: 120, z: 96, damagedBlocks: {} }
          var siege13 = { teamId: tid13, phase: 'active', coreIntegrity: 100, tempBlocks: {} }
          var bp13 = new BlockPos13(98, 125, 98)
          var orig13 = ov.getBlockState(bp13)
          try {
            IA.forts[tid13] = fort13
            IA.activeSieges[tid13] = siege13
            ov.setBlock(bp13, Blocks13.AIR.defaultBlockState(), 2)
            var placed13 = IA.placeTempSiegeBlock(server, ov, fort13, siege13, bp13, Blocks13.PACKED_MUD.defaultBlockState())
            var isTmp13 = IA.isTempSiegeBlock(fort13, bp13)
            var recRejected13 = !IA.recordDamagedBlock(fort13, ov, bp13, Blocks13.PACKED_MUD.defaultBlockState())
            var cleaned13 = IA.cleanupSiegeTempBlocks(server, tid13)
            var isAirAfter13 = ov.getBlockState(bp13).isAir()
            if (placed13 && isTmp13 && recRejected13 && cleaned13 === 1 && isAirAfter13) passed++
            else failures.push('13:temp block failed (placed=' + placed13 + ', isTmp=' + isTmp13 + ', recRej=' + recRejected13 + ', clean=' + cleaned13 + ', air=' + isAirAfter13 + ')')
          } finally {
            ov.setBlock(bp13, orig13, 2)
            delete IA.activeSieges[tid13]
            delete IA.forts[tid13]
          }
        } catch (e13) {
          failures.push('13:' + e13)
        }

        // 14. External Objective (>18b Anti-Snipe Shield, Zero Drops, +0.05 BonusVault, No Core Heal)
        try {
          var AABB14 = Java.loadClass('net.minecraft.world.phys.AABB')
          var tid14 = '_selftest_obj'
          var fort14 = { teamId: tid14, dim: 'minecraft:overworld', x: 120, y: 120, z: 120, damagedBlocks: {} }
          var siege14 = { teamId: tid14, phase: 'active', coreIntegrity: 70, tempBlocks: {}, objectives: {}, bonusVaultMult: 0.0 }
          var farAtk = null
          var nearAtk = null
          var objRec14 = null
          try {
            IA.forts[tid14] = fort14
            IA.activeSieges[tid14] = siege14
            objRec14 = IA.spawnSiegeObjective(server, ov, fort14, siege14, 'mortar', 1, -1)
            var objEnt = objRec14 ? IA.getEntityByUuid(ov, objRec14.uuid) : null
            var okType14 = !!(objEnt && String(objEnt.type) === 'minecraft:witch')
            var BlockPos14 = Java.loadClass('net.minecraft.core.BlockPos')
            var okBeacon14 = !!(objRec14 && String(ov.getBlockState(new BlockPos14(objRec14.x, objRec14.y + 1, objRec14.z)).block.id) === 'minecraft:beacon')
            var okHeight14 = !!(objEnt && Math.abs(objEnt.y - (objRec14.y + 3.0)) < 0.25)
            var okSpawn14 = !!(objRec14 && objEnt && objEnt.isAlive() && okType14 && okBeacon14 && okHeight14)
            var hpPreWall = objEnt ? objEnt.getHealth() : 0
            if (objEnt) { objEnt.attack(ov.damageSources().inWall(), 10.0); objEnt.invulnerableTime = 0 }
            var okNoSuffoc14 = !!(objEnt && objEnt.getHealth() === hpPreWall)
            var hpBefore = objEnt ? objEnt.getHealth() : 0
            farAtk = ov.createEntity('minecraft:skeleton')
            farAtk.setPos(objEnt.x + 28, objEnt.y, objEnt.z)
            ov.addFreshEntity(farAtk)
            objEnt.attack(ov.damageSources().mobAttack(farAtk), 20.0)
            var dmgFar = hpBefore - objEnt.getHealth()
            objEnt.invulnerableTime = 0
            var hpMid = objEnt.getHealth()
            nearAtk = ov.createEntity('minecraft:zombie')
            nearAtk.setPos(objEnt.x + 5, objEnt.y, objEnt.z)
            ov.addFreshEntity(nearAtk)
            objEnt.attack(ov.damageSources().mobAttack(nearAtk), 20.0)
            var dmgNear = hpMid - objEnt.getHealth()
            objEnt.kill()
            var noHeal14 = siege14.coreIntegrity === 70
            var bonusOk14 = Math.abs((siege14.bonusVaultMult || 0) - 0.05) < 0.001
            var postBox14 = new AABB14(objRec14.x - 4, objRec14.y - 3, objRec14.z - 4, objRec14.x + 5, objRec14.y + 5, objRec14.z + 5)
            var dropCount14 = 0
            var list14 = ov.getEntities(null, postBox14)
            for (var l14 = 0; l14 < list14.size(); l14++) {
              var e14x = list14.get(l14)
              if (String(e14x.type) === 'minecraft:item' || String(e14x.type) === 'minecraft:experience_orb') {
                dropCount14++
                e14x.discard()
              }
            }
            if (okSpawn14 && okNoSuffoc14 && dmgFar > 0 && dmgFar < dmgNear && dmgNear >= 15.0 && noHeal14 && bonusOk14 && dropCount14 === 0) passed++
            else failures.push('14:objective failed (spawn=' + okSpawn14 + ', type=' + (objEnt ? String(objEnt.type) : 'null') + ', beacon=' + okBeacon14 + ', h=' + okHeight14 + ', noSuffoc=' + okNoSuffoc14 + ', dmgFar=' + dmgFar.toFixed(1) + ', dmgNear=' + dmgNear.toFixed(1) + ', noHeal=' + noHeal14 + ', bonus=' + siege14.bonusVaultMult + ', drops=' + dropCount14 + ')')
          } finally {
            if (farAtk) farAtk.discard()
            if (nearAtk) nearAtk.discard()
            IA.onSiegeEndedMechanics(server, tid14)
            delete IA.activeSieges[tid14]
            delete IA.forts[tid14]
          }
        } catch (e14) {
          failures.push('14:' + e14)
        }

        // 15. Test Siege #25 (9 Waves, no tunneler, testOnly), Orbital Drop Pods, Assault Vector, TurretEnableType & No Disabled Turrets
        try {
          var enc25 = IA.findEncounter(25)
          var okEnc25 = !!(enc25 && enc25.testOnly === true && enc25.waves.length === 9 &&
            enc25.waves[0][0].role === 'miner' && enc25.waves[1][0].role === 'demoman' &&
            enc25.waves[2][0].role === 'builder' && enc25.waves[3][0].role === 'heavy_miner' &&
            enc25.waves[3][0].id === 'born_in_chaos_v1:zombie_bruiser' &&
            enc25.waves[3][1].id === 'born_in_chaos_v1:pumpkin_bruiser' &&
            enc25.waves[3][2].id === 'born_in_chaos_v1:skeleton_thrasher' &&
            enc25.waves[4][0].role === 'lobber' &&
            enc25.siegeConfig && enc25.siegeConfig.waveModifiers && enc25.siegeConfig.waveModifiers[8].indexOf('orbital_drop') !== -1)
          var disabledTurrets = ['tacz_turrets:scrap_turret', 'tacz_turrets:basic_turret', 'tacz_turrets:steel_turret', 'tacz_turrets:tactical_turret', 'tacz_turrets:advanced_turret', 'tacz_turrets:elite_turret', 'tacz_turrets:ultimate_turret']
          var badTurrets = []
          for (var tst = 8; tst <= 12; tst++) {
            var vp = IA.VAULT_STAGE_POOLS && IA.VAULT_STAGE_POOLS[tst] ? IA.VAULT_STAGE_POOLS[tst] : []
            for (var vpi = 0; vpi < vp.length; vpi++) {
              if (disabledTurrets.indexOf(String(vp[vpi].id)) !== -1) badTurrets.push('V' + tst + ':' + vp[vpi].id)
            }
            var jst = JsonIO.read('config/openloader/packs/industrial_archipelago_skills/data/archipelago/loot_table/chests/siege_stage_' + tst + '.json')
            if (jst && jst.pools) {
              for (var jp = 0; jp < jst.pools.length; jp++) {
                var je = jst.pools[jp].entries || []
                for (var jei = 0; jei < je.length; jei++) {
                  if (je[jei].name && disabledTurrets.indexOf(String(je[jei].name)) !== -1) badTurrets.push('J' + tst + ':' + je[jei].name)
                }
              }
            }
          }
          var okTurretLoot = badTurrets.length === 0
          var okSeasonal = true
          try {
            var BICGR = Java.loadClass('net.mcreator.borninchaosv.init.BornInChaosV1ModGameRules')
            okSeasonal = !ov.getGameRules().getBoolean(BICGR.SEASONAL_EVENTS)
          } catch (eGR) {}
          var eligCheck = ctx.source.player ? IA.getEligibleEncounters(ctx.source.player, true) : []
          var excluded25 = true
          for (var el = 0; el < eligCheck.length; el++) {
            if (eligCheck[el].id === 25) excluded25 = false
          }
          var fort15 = { teamId: '_selftest_15', dim: 'minecraft:overworld', x: 160, y: 120, z: 160 }
          var siege15 = { teamId: '_selftest_15', assaultVector: null }
          var v1 = IA.pickAssaultVector(siege15)
          var v2 = IA.pickAssaultVector(siege15)
          var pod15 = IA.scheduleOrbitalDropPod(server, ov, fort15, siege15, { id: '_st_enc15' }, { entityId: 'minecraft:zombie', opts: {} })
          var podCnt15 = IA.countPendingDropPodsForEncounter('_st_enc15')
          IA.onSiegeEndedMechanics(server, '_selftest_15')
          var podAfter15 = IA.countPendingDropPodsForEncounter('_st_enc15')
          var TetClass = Java.loadClass('com.entropy.tacz_turrets.turret.TurretEnableType')
          var okTurretEnum = String(TetClass.ALWAYS_OFF.name()) === 'ALWAYS_OFF'
          if (okEnc25 && excluded25 && okTurretLoot && okSeasonal && v1 !== v2 && pod15 && podCnt15 === 1 && podAfter15 === 0 && okTurretEnum) passed++
          else failures.push('15:enc25/pod/vector/emp failed (ok25=' + okEnc25 + ', excl=' + excluded25 + ', turretLoot=' + okTurretLoot + '[' + badTurrets.join(',') + '], noSeason=' + okSeasonal + ', vec=' + v1 + '/' + v2 + ', pods=' + podCnt15 + '->' + podAfter15 + ', enum=' + okTurretEnum + ')')
        } catch (e15) {
          failures.push('15:' + e15)
        }

        // 16. Siege Loot Tables 1..12 Load + All Item IDs Valid in BuiltInRegistries.ITEM (incl. VAULT_STAGE_POOLS)
        try {
          var BIR16 = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
          var RL16 = Java.loadClass('net.minecraft.resources.ResourceLocation')
          var RK16 = Java.loadClass('net.minecraft.resources.ResourceKey')
          var Reg16 = Java.loadClass('net.minecraft.core.registries.Registries')
          var LT16 = Java.loadClass('net.minecraft.world.level.storage.loot.LootTable')
          var missingItems = []
          var emptyTables = []
          for (var st16 = 1; st16 <= 12; st16++) {
            var k16 = RK16.create(Reg16.LOOT_TABLE, RL16.parse('archipelago:chests/siege_stage_' + st16))
            var t16 = server.reloadableRegistries().getLootTable(k16)
            if (!t16 || t16 == LT16.EMPTY) emptyTables.push('siege_stage_' + st16)
            var vPool = IA.VAULT_STAGE_POOLS && IA.VAULT_STAGE_POOLS[st16] ? IA.VAULT_STAGE_POOLS[st16] : []
            for (var vi16 = 0; vi16 < vPool.length; vi16++) {
              var id16 = String(vPool[vi16].id)
              var it16 = BIR16.ITEM.get(RL16.parse(id16))
              if (!it16 || String(BIR16.ITEM.getKey(it16)) === 'minecraft:air') {
                if (missingItems.indexOf('V' + st16 + ':' + id16) === -1) missingItems.push('V' + st16 + ':' + id16)
              }
            }
            var parsed16 = JsonIO.read('config/openloader/packs/industrial_archipelago_skills/data/archipelago/loot_table/chests/siege_stage_' + st16 + '.json')
            if (parsed16 && parsed16.pools) {
              var pools16 = parsed16.pools
              for (var pi16 = 0; pi16 < pools16.length; pi16++) {
                var ents16 = pools16[pi16].entries || []
                for (var ei16 = 0; ei16 < ents16.length; ei16++) {
                  var eName = ents16[ei16].name
                  if (!eName) continue
                  var eIt = BIR16.ITEM.get(RL16.parse(String(eName)))
                  if (!eIt || String(BIR16.ITEM.getKey(eIt)) === 'minecraft:air') {
                    if (missingItems.indexOf('J' + st16 + ':' + eName) === -1) missingItems.push('J' + st16 + ':' + eName)
                  }
                }
              }
            }
          }
          if (emptyTables.length === 0 && missingItems.length === 0) passed++
          else failures.push('16:siegeTables/items failed (empty=' + emptyTables.join(',') + ', missing=' + missingItems.slice(0, 20).join(',') + ')')
        } catch (e16) {
          failures.push('16:' + e16)
        }

        // 17. Non-Stackable Deduplication (Lootr + War Vault) & 80/15/5 Preview Distribution
        try {
          var RL17 = Java.loadClass('net.minecraft.resources.ResourceLocation')
          var RK17 = Java.loadClass('net.minecraft.resources.ResourceKey')
          var Reg17 = Java.loadClass('net.minecraft.core.registries.Registries')
          var Vec317 = Java.loadClass('net.minecraft.world.phys.Vec3')
          var siege8Key = RK17.create(Reg17.LOOT_TABLE, RL17.parse('archipelago:chests/siege_stage_8'))
          var dupLootr = 0
          for (var lr17 = 0; lr17 < 10; lr17++) {
            var res17 = IA.rollScaledStageLoot(server, ov, siege8Key, new Vec317(0.5, 100.5, 0.5), null, 3.0, { lootType: 'siege' })
            var seen17 = {}
            for (var si17 = 0; si17 < res17.stacks.length; si17++) {
              var stObj17 = res17.stacks[si17]
              if (stObj17.getMaxStackSize() > 1) continue
              var k17 = IA.getNonStackKey(stObj17)
              if (seen17[k17]) dupLootr++
              seen17[k17] = true
            }
          }
          // Test War Vault buildSplitStacksForPlayer at 3.0x with 3 non-stackables
          var snap17 = [
            { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:ak47', fireMode: 'AUTO', count: 1, stage: 5 },
            { id: 'packengine:fracturepoint_killa_chestplate', count: 1, stage: 8 },
            { id: 'born_in_chaos_v1:darkwarblade', count: 1, stage: 6 }
          ]
          var out17 = IA.buildSplitStacksForPlayer(snap17, 3.0)
          var seenV17 = {}
          var dupVault = 0
          for (var oi17 = 0; oi17 < out17.length; oi17++) {
            var vo = out17[oi17]
            var vk17 = String(vo.id || '') + '|' + String(vo.gunId || '') + '|' + String(vo.attachmentId || '')
            if (seenV17[vk17]) dupVault++
            seenV17[vk17] = true
          }
          // Empirical 400-roll check of rollSiegePreviewStage(5) & (9)
          var n1_5 = 0, n2_5 = 0, n1_9 = 0, n2_9 = 0
          for (var p17 = 0; p17 < 400; p17++) {
            var s5 = IA.rollSiegePreviewStage(5)
            if (s5 === 6) n1_5++
            else if (s5 === 7) n2_5++
            var s9 = IA.rollSiegePreviewStage(9)
            if (s9 === 10) n1_9++
            else if (s9 === 11) n2_9++
          }
          var okDist = (n1_5 >= 30 && n1_5 <= 95 && n2_5 >= 5 && n2_5 <= 45 && n1_9 >= 30 && n1_9 <= 95 && n2_9 >= 5 && n2_9 <= 45)
          if (dupLootr === 0 && dupVault === 0 && out17.length === 9 && okDist) passed++
          else failures.push('17:dedup/preview failed (dupLootr=' + dupLootr + ', dupVault=' + dupVault + ', vaultLen=' + out17.length + ', s5=' + n1_5 + '/' + n2_5 + ', s9=' + n1_9 + '/' + n2_9 + ')')
        } catch (e17) {
          failures.push('17:' + e17)
        }

        // 18. Siege Apothic Affixes & Gun Perks Component Preservation + Unloaded Guns + Concise Tooltips
        try {
          var DC18 = Java.loadClass('net.minecraft.core.component.DataComponents')
          var IAM18 = Java.loadClass('net.minecraft.world.item.component.ItemAttributeModifiers')
          var g18 = IA.buildSpecItemStack({ id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mcx_spear_lt', fireMode: 'AUTO', stage: 9 }, 1)
          var a18 = Item.of('packengine:fracturepoint_killa_chestplate', 1)
          var m18 = Item.of('born_in_chaos_v1:darkwarblade', 1)
          var okG = IA.applySiegeAffixes(g18, 9, true, server)
          var okA = IA.applySiegeAffixes(a18, 9, true, server)
          var okM = IA.applySiegeAffixes(m18, 9, true, server)
          var gCd = g18.get(DC18.CUSTOM_DATA)
          var gTag = gCd ? gCd.copyTag() : null
          var gMods = g18.getOrDefault(DC18.ATTRIBUTE_MODIFIERS, IAM18.EMPTY)
          var aMods = a18.getOrDefault(DC18.ATTRIBUTE_MODIFIERS, IAM18.EMPTY)
          var mMods = m18.getOrDefault(DC18.ATTRIBUTE_MODIFIERS, IAM18.EMPTY)
          var gunPreserved = !!(gTag && String(gTag.getString('GunId')) === 'tacz:mcx_spear_lt' && gTag.contains('IASiegeRarity'))
          var gunUnloaded = !!(gTag && gTag.getInt('GunCurrentAmmoCount') === 0 && !gTag.getBoolean('HasBulletInBarrel'))
          var gCustomName = g18.get(DC18.CUSTOM_NAME)
          var gNameStr = gCustomName ? String(gCustomName) : ''
          var realGunKey = gNameStr.indexOf('tacz.gun.mcx_spear_lt.name') !== -1 && gNameStr.indexOf('Mcx Spear Lt') === -1
          var gLore = g18.get(DC18.LORE)
          var aLore = a18.get(DC18.LORE)
          var gLoreLines = gLore ? gLore.lines() : null
          var aLoreLines = aLore ? aLore.lines() : null
          var loreOk = !!(gLoreLines && gLoreLines.size() >= 1 && gLoreLines.size() <= 2 && aLoreLines && aLoreLines.size() === 1)
          if (loreOk) {
            var gLine0 = String(gLoreLines.get(0).getString())
            if (gLine0.indexOf('★ ') === -1) loreOk = false
            for (var li18 = 0; li18 < gLoreLines.size(); li18++) {
              var gs18 = String(gLoreLines.get(li18).getString())
              if (gs18.indexOf('[Stage') !== -1 || gs18.indexOf('Bonus Enchant') !== -1 || gs18.indexOf('•') !== -1) loreOk = false
            }
            for (var al18 = 0; al18 < aLoreLines.size(); al18++) {
              var as18 = String(aLoreLines.get(al18).getString())
              if (as18.indexOf('[Stage') !== -1 || as18.indexOf('Bonus Enchant') !== -1 || as18.indexOf('•') !== -1) loreOk = false
            }
          }
          if (okG && okA && okM && gunPreserved && gunUnloaded && realGunKey && loreOk && !gMods.modifiers().isEmpty() && !aMods.modifiers().isEmpty() && !mMods.modifiers().isEmpty()) passed++
          else failures.push('18:affix check failed (ok=' + okG + '/' + okA + '/' + okM + ', preserved=' + gunPreserved + ', unloaded=' + gunUnloaded + ', realGunKey=' + realGunKey + ', name=' + gNameStr + ', loreOk=' + loreOk + ', gLore=' + (gLoreLines ? gLoreLines.size() : -1) + ', aLore=' + (aLoreLines ? aLoreLines.size() : -1) + ', gMods=' + gMods.modifiers().size() + ', aMods=' + aMods.modifiers().size() + ', mMods=' + mMods.modifiers().size() + ')')
        } catch (e18) {
          failures.push('18:' + e18)
        }

        // 19. Miner 1-Block Step Exemption, Straight Cardinal Breach & Skeleton Thrasher 3x3 Breaker (Native Weapon)
        try {
          var Blocks19 = Java.loadClass('net.minecraft.world.level.block.Blocks')
          var BlockPos19 = Java.loadClass('net.minecraft.core.BlockPos')
          var BuiltIn19 = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
          var RL19 = Java.loadClass('net.minecraft.resources.ResourceLocation')
          var tid19 = '_selftest_m19'
          var fort19 = { teamId: tid19, dim: 'minecraft:overworld', x: 68, y: 120, z: 64, damagedBlocks: {} }
          var siege19 = { teamId: tid19, phase: 'active', coreIntegrity: 100, tempBlocks: {} }
          var saved19 = []
          var minerZ = null
          var thrasher = null
          var saveBlock19 = function (bp) {
            saved19.push({ pos: bp, state: ov.getBlockState(bp) })
          }
          var hasEaiMinerGoal = function (mob) {
            try {
              var itG = mob.goalSelector.getAvailableGoals().iterator()
              while (itG.hasNext()) {
                var wgG = itG.next()
                if (wgG && String(wgG.getGoal().getClass().getSimpleName()) === 'MineTowardsTargetGoal') return true
              }
            } catch (eG) {}
            return false
          }
          try {
            IA.forts[tid19] = fort19
            IA.activeSieges[tid19] = siege19
            // Clear a clean box around x=58..62, y=119..124, z=58..62
            for (var cx19 = 58; cx19 <= 62; cx19++) {
              for (var cz19 = 58; cz19 <= 62; cz19++) {
                var fl19 = new BlockPos19(cx19, 119, cz19)
                saveBlock19(fl19)
                ov.setBlock(fl19, Blocks19.STONE_BRICKS.defaultBlockState(), 2)
                for (var cy19 = 120; cy19 <= 124; cy19++) {
                  var air19 = new BlockPos19(cx19, cy19, cz19)
                  saveBlock19(air19)
                  ov.setBlock(air19, Blocks19.AIR.defaultBlockState(), 2)
                }
              }
            }
            minerZ = IA.spawnMobImmediate(ov, 'minecraft:zombie', 59, 120.0, 60, {
              encounterId: 'selftest_m19',
              teamId: tid19,
              siegeRole: 'miner',
              siegeAggro: true,
              tags: ['ia_siege_mob', 'ia_siege_miner', 'ia_standard_zombie', 'ia_siege_team_' + tid19],
              equipment: { mainhand: 'minecraft:iron_pickaxe' }
            })
            var st19 = { stuckTicks: 0, breachAxis: null }

            // 19a. Walkable 1-block step at (60, 120, 60) -> MUST return null
            ov.setBlock(new BlockPos19(60, 120, 60), Blocks19.STONE_BRICKS.defaultBlockState(), 2)
            var stepHit = minerZ ? IA.findMinerWallBlockAhead(ov, minerZ, fort19, st19) : 'missing'
            var okStep = (stepHit === null)

            // 19b. Unjumpable 1-block cobblestone wall (1.5 height) -> MUST detect hit
            ov.setBlock(new BlockPos19(60, 120, 60), Blocks19.COBBLESTONE_WALL.defaultBlockState(), 2)
            var fenceHit = minerZ ? IA.findMinerWallBlockAhead(ov, minerZ, fort19, st19) : null
            var okFence = !!(fenceHit && fenceHit.pos.getX() === 60 && fenceHit.pos.getY() === 120 && fenceHit.pos.getZ() === 60)

            // 19c. 2-high diagonal wall -> locks breachAxis 'x', breaks top then bottom straight down same column
            ov.setBlock(new BlockPos19(60, 120, 60), Blocks19.STONE_BRICKS.defaultBlockState(), 2)
            ov.setBlock(new BlockPos19(60, 121, 60), Blocks19.STONE_BRICKS.defaultBlockState(), 2)
            st19.breachAxis = null
            var hitTop = minerZ ? IA.findMinerWallBlockAhead(ov, minerZ, fort19, st19) : null
            var axisTop = st19.breachAxis
            ov.setBlock(new BlockPos19(60, 121, 60), Blocks19.AIR.defaultBlockState(), 2)
            var hitBot = minerZ ? IA.findMinerWallBlockAhead(ov, minerZ, fort19, st19) : null
            // Now top cleared (y=121 air, y=122 air), remaining (60, 120, 60) is a walkable 1-block step -> MUST return null and clear breachAxis!
            var okStraight = !!(hitTop && hitTop.pos.getX() === 60 && hitTop.pos.getY() === 121 && hitTop.pos.getZ() === 60 && axisTop === 'x' && hitBot === null && st19.breachAxis === null)

            // 19d. 3-high wall -> after removing (60, 121, 60) with ceiling (60, 122, 60) still blocking, mines (60, 120, 60) same column
            ov.setBlock(new BlockPos19(60, 122, 60), Blocks19.STONE_BRICKS.defaultBlockState(), 2)
            var hitUnderCeil = minerZ ? IA.findMinerWallBlockAhead(ov, minerZ, fort19, st19) : null
            var okUnderCeil = !!(hitUnderCeil && hitUnderCeil.pos.getX() === 60 && hitUnderCeil.pos.getY() === 120 && hitUnderCeil.pos.getZ() === 60 && st19.breachAxis === 'x')

            // 19e. Verify no MineTowardsTargetGoal on miner zombie
            var okNoEaiMiner = minerZ ? !hasEaiMinerGoal(minerZ) : false

            // 19f. Skeleton Thrasher 3x3 breaker: keeps native weapon (no pickaxe), keeps natural scale (!= 1.45), no EAI miner goal, breaks 3x3
            for (var wy19 = 120; wy19 <= 122; wy19++) {
              for (var wz19 = 59; wz19 <= 61; wz19++) {
                ov.setBlock(new BlockPos19(60, wy19, wz19), Blocks19.STONE_BRICKS.defaultBlockState(), 2)
              }
            }
            thrasher = IA.spawnMobImmediate(ov, 'born_in_chaos_v1:skeleton_thrasher', 59, 120.0, 60, {
              encounterId: 'selftest_m19',
              teamId: tid19,
              siegeRole: 'thrasher_breaker',
              siegeAggro: true,
              tags: ['ia_siege_mob', 'ia_siege_heavy_miner', 'ia_siege_3x3_breaker', 'ia_siege_team_' + tid19]
            })
            var thHand = thrasher ? String(BuiltIn19.ITEM.getKey(thrasher.getMainHandItem().getItem())) : 'null'
            var thScaleInst = (thrasher && IA.getAttributeHolder) ? IA.getAttributeHolder(thrasher, 'minecraft:generic.scale') : null
            var thScale = thScaleInst ? Number(thScaleInst.getBaseValue()) : 1.0
            var thCarved = thrasher ? IA.breakHeavyMiner3x3(ov, thrasher, new BlockPos19(60, 121, 60), fort19, { breachAxis: 'x' }) : 0
            var okThrasher = !!(thrasher && thHand.indexOf('pickaxe') === -1 && Math.abs(thScale - 1.45) > 0.05 && !hasEaiMinerGoal(thrasher) && thCarved === 9)

            var newErrs19 = (IA.errors || []).length - errStart
            if (okStep && okFence && okStraight && okUnderCeil && okNoEaiMiner && okThrasher && newErrs19 === 0) passed++
            else failures.push('19:miner/thrasher failed (step=' + okStep + ', fence=' + okFence + ', straight=' + okStraight + ', underCeil=' + okUnderCeil + ', noEai=' + okNoEaiMiner + ', thrasher=' + okThrasher + ' [hand=' + thHand + ', scale=' + thScale.toFixed(2) + ', carved=' + thCarved + '], newErrs=' + newErrs19 + ')')
          } finally {
            if (minerZ) {
              var mu = String(minerZ.uuid)
              if (IA.activeMobs && IA.activeMobs[mu]) delete IA.activeMobs[mu]
              if (IA.removeFromSiegeTeam) IA.removeFromSiegeTeam(server, mu)
              if (minerZ.isAlive()) minerZ.discard()
            }
            if (thrasher) {
              var tu = String(thrasher.uuid)
              if (IA.activeMobs && IA.activeMobs[tu]) delete IA.activeMobs[tu]
              if (IA.removeFromSiegeTeam) IA.removeFromSiegeTeam(server, tu)
              if (thrasher.isAlive()) thrasher.discard()
            }
            for (var s19 = saved19.length - 1; s19 >= 0; s19--) ov.setBlock(saved19[s19].pos, saved19[s19].state, 2)
            delete IA.activeSieges[tid19]
            delete IA.forts[tid19]
          }
        } catch (e19) {
          failures.push('19:' + e19)
        }

        // 20. Builder Target Lock + 4-Block Wall Tower, Bruiser/Pumpkin Bruiser 3x3 Miners & Decaying Zombie Unreachable Fallback
        try {
          var Blocks20 = Java.loadClass('net.minecraft.world.level.block.Blocks')
          var BlockPos20 = Java.loadClass('net.minecraft.core.BlockPos')
          var BuiltIn20 = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
          var tid20 = '_selftest_b20'
          var fort20 = { teamId: tid20, dim: 'minecraft:overworld', x: 68, y: 120, z: 60, damagedBlocks: {} }
          var siege20 = { teamId: tid20, phase: 'active', coreIntegrity: 100, tempBlocks: {} }
          var saved20 = []
          var bEnt = null
          var zbEnt = null
          var pbEnt = null
          var dzEnt = null
          var dummyTarget = null
          var saveBlk20 = function (bp) { saved20.push({ pos: bp, state: ov.getBlockState(bp) }) }
          var cleanupEnt20 = function (e) {
            if (!e) return
            var eu = String(e.uuid)
            if (IA.activeMobs && IA.activeMobs[eu]) delete IA.activeMobs[eu]
            if (IA.removeFromSiegeTeam) IA.removeFromSiegeTeam(server, eu)
            if (e.isAlive()) e.discard()
          }
          try {
            IA.forts[tid20] = fort20
            IA.activeSieges[tid20] = siege20
            // Build flat floor x=58..69, z=58..62, y=119 and clear air y=120..128
            for (var bx20 = 58; bx20 <= 69; bx20++) {
              for (var bz20 = 58; bz20 <= 62; bz20++) {
                var fl20 = new BlockPos20(bx20, 119, bz20)
                saveBlk20(fl20)
                ov.setBlock(fl20, Blocks20.STONE_BRICKS.defaultBlockState(), 2)
                for (var by20 = 120; by20 <= 128; by20++) {
                  var air20 = new BlockPos20(bx20, by20, bz20)
                  saveBlk20(air20)
                  ov.setBlock(air20, Blocks20.AIR.defaultBlockState(), 2)
                }
              }
            }
            // Build 4-block-tall enclosed wall chute across x=60 (plus side walls at z=58,62 for x=58..60) so builder must pillar straight up
            for (var wy20 = 120; wy20 <= 123; wy20++) {
              for (var wz20 = 58; wz20 <= 62; wz20++) {
                ov.setBlock(new BlockPos20(60, wy20, wz20), Blocks20.STONE_BRICKS.defaultBlockState(), 2)
              }
            }
            for (var sx20 = 58; sx20 <= 59; sx20++) {
              for (var sy20w = 120; sy20w <= 125; sy20w++) {
                ov.setBlock(new BlockPos20(sx20, sy20w, 58), Blocks20.STONE_BRICKS.defaultBlockState(), 2)
                ov.setBlock(new BlockPos20(sx20, sy20w, 62), Blocks20.STONE_BRICKS.defaultBlockState(), 2)
              }
            }
            for (var bx20w = 120; bx20w <= 125; bx20w++) {
              for (var bz20w = 58; bz20w <= 62; bz20w++) {
                ov.setBlock(new BlockPos20(58, bx20w, bz20w), Blocks20.STONE_BRICKS.defaultBlockState(), 2)
              }
            }
            // 20a. Builder ignores players (no targeting/melee goals) & towers all the way up 4-block wall with 0 sideways mud
            bEnt = IA.spawnMobImmediate(ov, 'minecraft:zombie', 59, 120.0, 60, {
              encounterId: 'selftest_b20',
              teamId: tid20,
              siegeRole: 'builder',
              siegeAggro: true,
              tags: ['ia_siege_mob', 'ia_siege_builder', 'ia_standard_zombie', 'ia_siege_team_' + tid20],
              equipment: { offhand: 'minecraft:scaffolding', head: 'minecraft:golden_helmet' }
            })
            var noTargetGoals = true
            if (bEnt) {
              var itTg = bEnt.targetSelector.getAvailableGoals().iterator()
              while (itTg.hasNext()) {
                var tgObj = itTg.next()
                var tgG = tgObj ? tgObj.getGoal() : null
                var tgName = ''
                if (tgG) {
                  try { tgName = String(tgG.getClass().getSimpleName()) } catch (eTgN) { tgName = String(tgG) }
                }
                if (tgName.indexOf('NearestAttackableTarget') !== -1 || tgName.indexOf('HurtByTarget') !== -1) noTargetGoals = false
              }
              var itGg = bEnt.goalSelector.getAvailableGoals().iterator()
              while (itGg.hasNext()) {
                var ggObj = itGg.next()
                var ggG = ggObj ? ggObj.getGoal() : null
                var ggName = ''
                if (ggG) {
                  try { ggName = String(ggG.getClass().getSimpleName()) } catch (eGgN) { ggName = String(ggG) }
                }
                if (ggName.indexOf('MeleeAttackGoal') !== -1) noTargetGoals = false
              }
            } else {
              noTargetGoals = false
            }
            var baseNow = server.tickCount
            for (var ti20 = 0; ti20 < 45 && bEnt; ti20++) {
              IA.tickSiegeBuilder(server, ov, bEnt, String(bEnt.uuid), fort20, siege20, baseNow + ti20 * 5)
              if (bEnt.blockY >= 124 && bEnt.blockX >= 60) break
            }
            var bClimbed = !!(bEnt && bEnt.blockY >= 124 && bEnt.blockX >= 60)
            var sideMud = 0
            for (var sy20 = 120; sy20 <= 125; sy20++) {
              var sIdN = String(BuiltIn20.BLOCK.getKey(ov.getBlockState(new BlockPos20(59, sy20, 59)).getBlock()))
              var sIdS = String(BuiltIn20.BLOCK.getKey(ov.getBlockState(new BlockPos20(59, sy20, 61)).getBlock()))
              if (sIdN === 'minecraft:packed_mud') sideMud++
              if (sIdS === 'minecraft:packed_mud') sideMud++
            }
            var okBuilder = noTargetGoals && bClimbed && sideMud === 0

            // 20b. Zombie Bruiser & Pumpkin Bruiser 3x3 heavy miners (no pickaxe, natural scale != 1.45, carve 9/9)
            zbEnt = IA.spawnMobImmediate(ov, 'born_in_chaos_v1:zombie_bruiser', 59, 120.0, 60, {
              encounterId: 'selftest_b20',
              teamId: tid20,
              siegeRole: 'heavy_miner',
              siegeAggro: true,
              tags: ['ia_siege_mob', 'ia_siege_heavy_miner', 'ia_siege_3x3_breaker', 'ia_siege_team_' + tid20]
            })
            pbEnt = IA.spawnMobImmediate(ov, 'born_in_chaos_v1:pumpkin_bruiser', 59, 120.0, 60, {
              encounterId: 'selftest_b20',
              teamId: tid20,
              siegeRole: 'heavy_miner',
              siegeAggro: true,
              tags: ['ia_siege_mob', 'ia_siege_heavy_miner', 'ia_siege_3x3_breaker', 'ia_siege_team_' + tid20]
            })
            var zbHand = zbEnt ? String(BuiltIn20.ITEM.getKey(zbEnt.getMainHandItem().getItem())) : 'null'
            var pbHand = pbEnt ? String(BuiltIn20.ITEM.getKey(pbEnt.getMainHandItem().getItem())) : 'null'
            var zbScInst = (zbEnt && IA.getAttributeHolder) ? IA.getAttributeHolder(zbEnt, 'minecraft:generic.scale') : null
            var pbScInst = (pbEnt && IA.getAttributeHolder) ? IA.getAttributeHolder(pbEnt, 'minecraft:generic.scale') : null
            var zbScale = zbScInst ? Number(zbScInst.getBaseValue()) : 1.0
            var pbScale = pbScInst ? Number(pbScInst.getBaseValue()) : 1.0
            for (var cy20b = 120; cy20b <= 122; cy20b++) {
              for (var cz20b = 59; cz20b <= 61; cz20b++) {
                ov.setBlock(new BlockPos20(60, cy20b, cz20b), Blocks20.STONE_BRICKS.defaultBlockState(), 2)
              }
            }
            var zbCarved = zbEnt ? IA.breakHeavyMiner3x3(ov, zbEnt, new BlockPos20(60, 121, 60), fort20, { breachAxis: 'x' }) : 0
            for (var cy20c = 120; cy20c <= 122; cy20c++) {
              for (var cz20c = 59; cz20c <= 61; cz20c++) {
                ov.setBlock(new BlockPos20(60, cy20c, cz20c), Blocks20.STONE_BRICKS.defaultBlockState(), 2)
              }
            }
            var pbCarved = pbEnt ? IA.breakHeavyMiner3x3(ov, pbEnt, new BlockPos20(60, 121, 60), fort20, { breachAxis: 'x' }) : 0
            var okBruisers = !!(zbEnt && pbEnt && zbHand.indexOf('pickaxe') === -1 && pbHand.indexOf('pickaxe') === -1 &&
              Math.abs(zbScale - 1.45) > 0.05 && Math.abs(pbScale - 1.45) > 0.05 && zbCarved === 9 && pbCarved === 9)

            // 20c. Decaying Zombie unreachable target fallback (drops target & doesn't freeze)
            dzEnt = IA.spawnMobImmediate(ov, 'born_in_chaos_v1:decaying_zombie', 58, 120.0, 60, {
              encounterId: 'selftest_b20',
              teamId: tid20,
              siegeAggro: true,
              tags: ['ia_siege_mob', 'ia_siege_team_' + tid20]
            })
            dummyTarget = ov.createEntity('minecraft:villager')
            dummyTarget.setPos(58.5, 132.0, 60.5)
            ov.addFreshEntity(dummyTarget)
            var okDecaying = false
            if (dzEnt) {
              dzEnt.setTarget(dummyTarget)
              for (var dti = 0; dti < 6; dti++) {
                IA.tickSiegeCombatMob(server, ov, dzEnt, String(dzEnt.uuid), fort20, siege20, { teamId: tid20, isBoss: false }, baseNow + dti * 5)
              }
              okDecaying = (dzEnt.getTarget() == null)
            }

            var dbgPlan20 = ''
            if (bEnt && !bClimbed && IA.computeBuilder3DPlan) {
              var dp20 = IA.computeBuilder3DPlan(ov, bEnt, fort20, 36)
              dbgPlan20 = ', planReached=' + dp20.reached + ', planLen=' + (dp20.plan ? dp20.plan.length : -1) + ', first=' + (dp20.plan && dp20.plan.length > 0 ? (dp20.plan[0].action + '@' + dp20.plan[0].x + ',' + dp20.plan[0].y + ',' + dp20.plan[0].z) : 'none')
            }
            var newErrs20 = (IA.errors || []).length - errStart
            if (okBuilder && okBruisers && okDecaying && newErrs20 === 0) passed++
            else failures.push('20:builder/bruisers/decaying failed (builder=' + okBuilder + '[noTgt=' + noTargetGoals + ', climbed=' + bClimbed + ', bPos=' + (bEnt ? (bEnt.blockX + ',' + bEnt.blockY + ',' + bEnt.blockZ) : 'null') + ', sideMud=' + sideMud + dbgPlan20 + '], bruisers=' + okBruisers + '[zb=' + zbHand + '/' + zbScale.toFixed(2) + '/' + zbCarved + ', pb=' + pbHand + '/' + pbScale.toFixed(2) + '/' + pbCarved + '], decaying=' + okDecaying + ', newErrs=' + newErrs20 + ')')
          } finally {
            cleanupEnt20(bEnt)
            cleanupEnt20(zbEnt)
            cleanupEnt20(pbEnt)
            cleanupEnt20(dzEnt)
            if (dummyTarget && dummyTarget.isAlive()) dummyTarget.discard()
            if (IA.cleanupSiegeTempBlocks) IA.cleanupSiegeTempBlocks(server, tid20)
            for (var s20 = saved20.length - 1; s20 >= 0; s20--) ov.setBlock(saved20[s20].pos, saved20[s20].state, 2)
            delete IA.activeSieges[tid20]
            delete IA.forts[tid20]
          }
        } catch (e20) {
          failures.push('20:' + e20)
        }

        // 21. Fort Outer Perimeter Side-Face & Multi-Block Placement Lock (no 1-block bleed into ring)
        try {
          var FakePlayerFactory21 = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayerFactory')
          var Direction21 = Java.loadClass('net.minecraft.core.Direction')
          var BlockPos21 = Java.loadClass('net.minecraft.core.BlockPos')
          var Blocks21 = Java.loadClass('net.minecraft.world.level.block.Blocks')
          var fakeP21 = FakePlayerFactory21.getMinecraft(ov)
          var tid21 = IA.getTeamId(fakeP21)
          var prevFort21 = IA.forts[tid21] || null
          var fort21 = { teamId: tid21, dim: 'minecraft:overworld', x: 1600, y: 70, z: 1600, damagedBlocks: {} }
          var pInnerEdge = new BlockPos21(1631, 70, 1600) // chunk 101 (inner) bordering chunk 102 (ring)
          var pRingEdge = new BlockPos21(1632, 70, 1600)  // chunk 102 (ring)
          var pWildEdge = new BlockPos21(1664, 70, 1600)  // chunk 104 (wild) bordering chunk 103 (ring)
          var origIn = ov.getBlockState(pInnerEdge)
          var origWild = ov.getBlockState(pWildEdge)
          try {
            IA.forts[tid21] = fort21
            ov.setBlock(pInnerEdge, Blocks21.STONE_BRICKS.defaultBlockState(), 2)
            ov.setBlock(pWildEdge, Blocks21.STONE_BRICKS.defaultBlockState(), 2)

            var rInBlock = IA.isFortPerimeterPlacementBlocked(ov, fakeP21, pInnerEdge, Direction21.EAST, Item.of('minecraft:stone_bricks', 1))
            var rInTurret = IA.isFortPerimeterPlacementBlocked(ov, fakeP21, pInnerEdge, Direction21.EAST, Item.of('tacz_turrets:modern_turret', 1))
            var rWildBlock = IA.isFortPerimeterPlacementBlocked(ov, fakeP21, pWildEdge, Direction21.WEST, Item.of('minecraft:stone_bricks', 1))
            var rInward = IA.isFortPerimeterPlacementBlocked(ov, fakeP21, pInnerEdge, Direction21.WEST, Item.of('minecraft:stone_bricks', 1))
            var rSword = IA.isFortPerimeterPlacementBlocked(ov, fakeP21, pInnerEdge, Direction21.EAST, Item.of('minecraft:iron_sword', 1))
            var rMulti = IA.isFortMultiPlaceBlocked(ov, fakeP21, [pInnerEdge, pRingEdge])

            var ok21 = !!(
              rInBlock.blocked && rInBlock.reason === 'ring' &&
              rInTurret.blocked && rInTurret.reason === 'ring' &&
              rWildBlock.blocked && rWildBlock.reason === 'ring' &&
              !rInward.blocked &&
              !rSword.blocked &&
              rMulti.blocked && rMulti.reason === 'ring'
            )
            var newErrs21 = (IA.errors || []).length - errStart
            if (ok21 && newErrs21 === 0) passed++
            else failures.push('21:perimeter lock failed (inBlk=' + rInBlock.blocked + '/' + rInBlock.reason + ', inTur=' + rInTurret.blocked + '/' + rInTurret.reason + ', wild=' + rWildBlock.blocked + '/' + rWildBlock.reason + ', inward=' + rInward.blocked + ', sword=' + rSword.blocked + ', multi=' + rMulti.blocked + '/' + rMulti.reason + ', newErrs=' + newErrs21 + ')')
          } finally {
            ov.setBlock(pInnerEdge, origIn, 2)
            ov.setBlock(pWildEdge, origWild, 2)
            if (prevFort21) IA.forts[tid21] = prevFort21
            else delete IA.forts[tid21]
          }
        } catch (e21) {
          failures.push('21:' + e21)
        }

        // 22. Slow 3x3 Miner, Builder Open-Core Path, Lobber >=6b No-Man's-Land, CBC Mortar Shell & Cataclysm EMP Triple Pulse
        try {
          var BlockPos22 = Java.loadClass('net.minecraft.core.BlockPos')
          var Blocks22 = Java.loadClass('net.minecraft.world.level.block.Blocks')
          var BuiltIn22 = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
          var RL22 = Java.loadClass('net.minecraft.resources.ResourceLocation')
          var sbPos22 = new BlockPos22(1600, 120, 1600)
          var origSb22 = ov.getBlockState(sbPos22)
          var shell22 = null
          var prevWaveLen = IA.empShockwaves ? IA.empShockwaves.length : 0
          try {
            ov.setBlock(sbPos22, Blocks22.STONE_BRICKS.defaultBlockState(), 2)
            var hmTicks22 = IA.computeMinerBreakTicks ? IA.computeMinerBreakTicks(ov, sbPos22, true) : 0
            var nmTicks22 = IA.computeMinerBreakTicks ? IA.computeMinerBreakTicks(ov, sbPos22, false) : 0
            var okHmSlow = hmTicks22 >= 80 && nmTicks22 >= 50

            var fort22 = { teamId: '_selftest_22', dim: 'minecraft:overworld', x: 1600, y: 70, z: 1600, damagedBlocks: {} }
            var outIn = IA.getDistanceOutsideFortInner ? IA.getDistanceOutsideFortInner(fort22, 1631.5, 1600.5) : -1
            var outSix = IA.getDistanceOutsideFortInner ? IA.getDistanceOutsideFortInner(fort22, 1638.5, 1600.5) : -1
            var okLobDist = (outIn === 0 && outSix >= 6.0)

            var okRegs = !!(
              BuiltIn22.ENTITY_TYPE.containsKey(RL22.parse('createbigcannons:drop_mortar_shell')) &&
              BuiltIn22.ITEM.containsKey(RL22.parse('createbigcannons:impact_fuze')) &&
              BuiltIn22.SOUND_EVENT.containsKey(RL22.parse('createbigcannons:fire_drop_mortar')) &&
              BuiltIn22.SOUND_EVENT.containsKey(RL22.parse('createbigcannons:shell_flying')) &&
              BuiltIn22.PARTICLE_TYPE.containsKey(RL22.parse('cataclysm:spark')) &&
              BuiltIn22.PARTICLE_TYPE.containsKey(RL22.parse('cataclysm:em_pulse')) &&
              BuiltIn22.SOUND_EVENT.containsKey(RL22.parse('cataclysm:emp_activated'))
            )

            var obj22 = { x: 1640, y: 70, z: 1600 }
            shell22 = IA.launchSiegeMortarShell ? IA.launchSiegeMortarShell(ov, fort22, obj22, null, 1605, 70, 1605) : null
            var okShell = !!(shell22 && shell22.isAlive() && String(shell22.type) === 'createbigcannons:drop_mortar_shell' && Number(shell22.getDeltaMovement().y()) > 0.5)

            IA.triggerEmpShockwave(ov, 1640, 70, 1600, fort22)
            var lastWave = IA.empShockwaves.length > prevWaveLen ? IA.empShockwaves[IA.empShockwaves.length - 1] : null
            var okEmp = !!(lastWave && lastWave.pulsesLeft === 3 && lastWave.scale === 5.0)
            while (IA.empShockwaves.length > prevWaveLen) IA.empShockwaves.pop()

            // 3D Builder A* opening-finder, courtyard-drop & grass-replaceability assertions
            var savedB22 = []
            var b22 = null
            var tidB22 = '_selftest_b22'
            var fortB22 = { teamId: tidB22, dim: 'minecraft:overworld', x: 68, y: 120, z: 60, damagedBlocks: {} }
            var siegeB22 = { teamId: tidB22, phase: 'active', coreIntegrity: 100, tempBlocks: {} }
            var okBunk = false
            var okDrop = false
            var okGrass = false
            var saveBlkB22 = function (bp) { savedB22.push({ pos: bp, state: ov.getBlockState(bp) }) }
            try {
              IA.forts[tidB22] = fortB22
              IA.activeSieges[tidB22] = siegeB22
              for (var bx22 = 60; bx22 <= 71; bx22++) {
                for (var bz22 = 56; bz22 <= 65; bz22++) {
                  var fl22 = new BlockPos22(bx22, 119, bz22)
                  saveBlkB22(fl22)
                  ov.setBlock(fl22, Blocks22.STONE_BRICKS.defaultBlockState(), 2)
                  for (var by22 = 120; by22 <= 126; by22++) {
                    var air22 = new BlockPos22(bx22, by22, bz22)
                    saveBlkB22(air22)
                    ov.setBlock(air22, Blocks22.AIR.defaultBlockState(), 2)
                  }
                }
              }
              // Bunker enclosing Core (68,120,60): x=64..70, z=58..62, y=120..124, solid roof at y=124
              for (var wx22 = 64; wx22 <= 70; wx22++) {
                for (var wz22 = 58; wz22 <= 62; wz22++) {
                  var isWall22 = (wx22 === 64 || wx22 === 70 || wz22 === 58 || wz22 === 62)
                  if (isWall22) {
                    for (var wy22 = 120; wy22 <= 123; wy22++) {
                      // Elevated 2-tall open window on side wall at (66, 122..123, 62)
                      if (wz22 === 62 && wx22 === 66 && (wy22 === 122 || wy22 === 123)) continue
                      ov.setBlock(new BlockPos22(wx22, wy22, wz22), Blocks22.STONE_BRICKS.defaultBlockState(), 2)
                    }
                  }
                  ov.setBlock(new BlockPos22(wx22, 124, wz22), Blocks22.STONE_BRICKS.defaultBlockState(), 2)
                }
              }
              b22 = IA.spawnMobImmediate(ov, 'minecraft:zombie', 62, 120.0, 60, {
                encounterId: 'selftest_b22',
                teamId: tidB22,
                siegeRole: 'builder',
                siegeAggro: true,
                tags: ['ia_siege_mob', 'ia_siege_builder', 'ia_standard_zombie', 'ia_siege_team_' + tidB22],
                equipment: { offhand: 'minecraft:scaffolding', head: 'minecraft:golden_helmet' }
              })
              if (b22 && IA.computeBuilder3DPlan) {
                var bunkPlan = IA.computeBuilder3DPlan(ov, b22, fortB22, 36)
                var hasPillar = false
                var hasWalk = false
                if (bunkPlan && bunkPlan.plan) {
                  for (var pi22 = 0; pi22 < bunkPlan.plan.length; pi22++) {
                    if (bunkPlan.plan[pi22].action === 'pillar') hasPillar = true
                    if (bunkPlan.plan[pi22].action === 'walk') hasWalk = true
                  }
                }
                okBunk = !!(bunkPlan && bunkPlan.reached && hasPillar && hasWalk)

                // Open courtyard drop: remove roof, place builder on top of front wall (64, 125, 60) -> drop into courtyard
                for (var rx22 = 64; rx22 <= 70; rx22++) {
                  for (var rz22 = 58; rz22 <= 62; rz22++) {
                    ov.setBlock(new BlockPos22(rx22, 124, rz22), Blocks22.AIR.defaultBlockState(), 2)
                  }
                }
                b22.setPos(64.5, 124.0, 60.5)
                var dropPlan = IA.computeBuilder3DPlan(ov, b22, fortB22, 36)
                var hasDrop = false
                var bridgeCount = 0
                if (dropPlan && dropPlan.plan) {
                  for (var di22 = 0; di22 < dropPlan.plan.length; di22++) {
                    if (dropPlan.plan[di22].action === 'drop') hasDrop = true
                    if (dropPlan.plan[di22].action === 'bridge') bridgeCount++
                  }
                }
                okDrop = !!(dropPlan && dropPlan.reached && hasDrop && bridgeCount === 0)
              }

              // Grass replaceability check for temp siege blocks
              var grassPos22 = new BlockPos22(62, 120, 62)
              ov.setBlock(grassPos22, Blocks22.SHORT_GRASS.defaultBlockState(), 2)
              okGrass = !!(IA.placeTempSiegeBlock && IA.placeTempSiegeBlock(server, ov, fortB22, siegeB22, grassPos22, Blocks22.SCAFFOLDING.defaultBlockState()))
              if (IA.cleanupSiegeTempBlocks) IA.cleanupSiegeTempBlocks(server, tidB22)
            } finally {
              if (b22) {
                var bu22 = String(b22.uuid)
                if (IA.activeMobs && IA.activeMobs[bu22]) delete IA.activeMobs[bu22]
                if (IA.removeFromSiegeTeam) IA.removeFromSiegeTeam(server, bu22)
                if (b22.isAlive()) b22.discard()
              }
              if (IA.cleanupSiegeTempBlocks) IA.cleanupSiegeTempBlocks(server, tidB22)
              for (var sbB = savedB22.length - 1; sbB >= 0; sbB--) ov.setBlock(savedB22[sbB].pos, savedB22[sbB].state, 2)
              delete IA.activeSieges[tidB22]
              delete IA.forts[tidB22]
            }

            var newErrs22 = (IA.errors || []).length - errStart
            if (okHmSlow && okLobDist && okRegs && okShell && okEmp && okBunk && okDrop && okGrass && newErrs22 === 0) passed++
            else failures.push('22:siege polish failed (hmTicks=' + hmTicks22 + ', nmTicks=' + nmTicks22 + ', lobOut=' + outIn + '/' + outSix + ', regs=' + okRegs + ', shell=' + okShell + ', emp=' + okEmp + ', bunk=' + okBunk + ', drop=' + okDrop + ', grass=' + okGrass + ', newErrs=' + newErrs22 + ')')
          } finally {
            if (shell22 && shell22.isAlive()) shell22.discard()
            ov.setBlock(sbPos22, origSb22, 2)
            while (IA.empShockwaves && IA.empShockwaves.length > prevWaveLen) IA.empShockwaves.pop()
          }
        } catch (e22) {
          failures.push('22:' + e22)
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
