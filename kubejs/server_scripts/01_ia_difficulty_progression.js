// priority: 900
// Industrial Archipelago — 12-Stage Progression, Difficulty Score, Creep, Decay & Discovery Firewall

;(function () {
  var IA = global.IA

  IA.getPlayerData = function (player) {
    var pdata = player.persistentData
    if (!pdata.contains('ia_stage')) pdata.putInt('ia_stage', 0)
    if (!pdata.contains('ia_diff')) pdata.putDouble('ia_diff', 0.0)
    if (!pdata.contains('ia_m_all')) pdata.putDouble('ia_m_all', 1.0)
    if (!pdata.contains('ia_flags')) pdata.putString('ia_flags', '')
    if (!pdata.contains('ia_unordered_done')) pdata.putString('ia_unordered_done', '')
    if (!pdata.contains('ia_last_decay_tick')) pdata.putLong('ia_last_decay_tick', 0)

    var flagStr = String(pdata.getString('ia_flags'))
    var flags = flagStr ? flagStr.split(',').filter(function (s) { return s.length > 0 }) : []
    var unordStr = String(pdata.getString('ia_unordered_done'))
    var unorderedDone = unordStr ? unordStr.split(',').filter(function (s) { return s.length > 0 }) : []

    return {
      stage: pdata.getInt('ia_stage'),
      diff: pdata.getDouble('ia_diff'),
      mAll: pdata.getDouble('ia_m_all'),
      flags: flags,
      unorderedDone: unorderedDone
    }
  }

  var UNORDERED_STAGE_FLAGS = {
    5: 'flag_cursed_pyramid',
    6: 'flag_frosted_prison',
    7: 'flag_magnetic_caves',
    8: 'flag_ancient_factory',
    9: 'flag_forlorn_hollows',
    10: 'flag_acropolis'
  }

  IA.syncProgressiveStages = function (player) {
    if (!player) return
    IA.safeCall('01_diff:syncProgressiveStages', function () {
      if (typeof ProgressiveStages === 'undefined' || !ProgressiveStages) return
      var pd = IA.getPlayerData(player)
      var want = {}
      var i = 1
      for (i = 1; i <= 4; i++) {
        want[i] = pd.stage >= i
      }
      for (i = 5; i <= 10; i++) {
        var fId = UNORDERED_STAGE_FLAGS[i]
        want[i] = pd.unorderedDone.indexOf(String(i)) !== -1 || (fId && pd.flags.indexOf(fId) !== -1)
      }
      want[11] = pd.stage >= 11
      want[12] = pd.stage >= 12

      for (i = 1; i <= 12; i++) {
        var sid = 'archipelago:stage_' + i
        if (!ProgressiveStages.exists(sid)) continue
        var hasIt = ProgressiveStages.has(player, sid)
        if (want[i] && !hasIt) {
          ProgressiveStages.grantBypass(player, sid)
        } else if (!want[i] && hasIt) {
          ProgressiveStages.revoke(player, sid)
        }
      }
    })
  }

  IA.syncImprovedMobs = function (player) {
    var pd = IA.getPlayerData(player)
    try {
      player.server.runCommandSilent('improvedmobs difficulty player ' + player.username + ' set ' + pd.diff.toFixed(2))
    } catch (e) {
      IA.logError('01_diff:syncImprovedMobs', e)
    }
  }

  IA.setStage = function (player, stage, opts) {
    var s = Math.max(0, Math.min(12, Math.floor(stage)))
    var info = IA.STAGES[s]
    var pdata = player.persistentData
    var oldStage = pdata.contains('ia_stage') ? pdata.getInt('ia_stage') : 0
    pdata.putInt('ia_stage', s)

    if (s === 0) {
      pdata.putDouble('ia_diff', 0.0)
      pdata.putString('ia_unordered_done', '')
    } else {
      var curD = pdata.getDouble('ia_diff')
      if (curD < info.base) {
        pdata.putDouble('ia_diff', info.base)
      }
      if (opts && opts.adminDirect && s >= 5) {
        var maxUnord = Math.min(10, s)
        var arr = []
        for (var ui = 5; ui <= maxUnord; ui++) arr.push(String(ui))
        pdata.putString('ia_unordered_done', arr.join(','))
      }
    }

    if (s > oldStage) {
      player.tell('§6[Progression] §eStage ' + s + ' Unlocked: §f' + info.name + ' §7(Base Difficulty: ' + info.base + ', Cap: ' + info.cap + ')')
    }
    IA.syncImprovedMobs(player)
    IA.syncProgressiveStages(player)
  }

  IA.setDiff = function (player, value, bypassCap) {
    var pd = IA.getPlayerData(player)
    var info = IA.STAGES[pd.stage]
    var v = Math.max(0.0, Math.min(400.0, Number(value)))
    if (!bypassCap) {
      if (pd.stage === 0) v = 0.0
      else v = Math.max(info.base, Math.min(info.cap, v))
    }
    player.persistentData.putDouble('ia_diff', v)
    IA.syncImprovedMobs(player)
    return v
  }

  IA.addDiff = function (player, delta, bypassCap) {
    var pd = IA.getPlayerData(player)
    return IA.setDiff(player, pd.diff + Number(delta), bypassCap)
  }

  IA.getMDiff = function (dEff, sEff) {
    var info = IA.STAGES[Math.max(0, Math.min(12, sEff || 0))]
    var baseD = info ? info.base : 0
    return Math.min(2.0, Math.max(1.0, 1.0 + ((dEff - baseD) * 0.03)))
  }

  IA.grantFlag = function (player, flag) {
    var pd = IA.getPlayerData(player)
    if (pd.flags.indexOf(flag) === -1) {
      pd.flags.push(flag)
      player.persistentData.putString('ia_flags', pd.flags.join(','))
      player.tell('§a[Discovery Firewall] §fUnlocked flag: §e' + flag)
      IA.syncProgressiveStages(player)
      return true
    }
    return false
  }

  IA.revokeFlag = function (player, flag) {
    var pd = IA.getPlayerData(player)
    var idx = pd.flags.indexOf(flag)
    if (idx !== -1) {
      pd.flags.splice(idx, 1)
      player.persistentData.putString('ia_flags', pd.flags.join(','))
      IA.syncProgressiveStages(player)
      return true
    }
    return false
  }

  IA.hasFlag = function (player, flag) {
    return IA.getPlayerData(player).flags.indexOf(flag) !== -1
  }

  IA.getMAll = function (player) {
    return Math.max(1.0, Math.min(1.5, IA.getPlayerData(player).mAll))
  }

  IA.setMAll = function (player, val) {
    var v = Math.max(1.0, Math.min(1.5, Number(val)))
    player.persistentData.putDouble('ia_m_all', v)
    return v
  }

  IA.getMVault = function (server, teamId) {
    var sdata = server.persistentData
    if (!sdata.contains('ia_vault_mults')) return 1.0
    var tag = sdata.getCompound('ia_vault_mults')
    return tag.contains(teamId) ? Math.max(1.0, Math.min(2.0, tag.getDouble(teamId))) : 1.0
  }

  IA.setMVault = function (server, teamId, val) {
    var v = Math.max(1.0, Math.min(2.0, Number(val)))
    var sdata = server.persistentData
    var tag = sdata.getCompound('ia_vault_mults')
    tag.putDouble(teamId, v)
    sdata.put('ia_vault_mults', tag)
    return v
  }

  IA.completeUnorderedStage = function (player, stageNum, flagId) {
    var pd = IA.getPlayerData(player)
    if (flagId) IA.grantFlag(player, flagId)
    var key = String(stageNum)
    if (pd.unorderedDone.indexOf(key) === -1) {
      pd.unorderedDone.push(key)
      player.persistentData.putString('ia_unordered_done', pd.unorderedDone.join(','))
      var newStage = Math.min(10, Math.max(pd.stage, 4 + pd.unorderedDone.length))
      IA.setStage(player, newStage)
      IA.addDiff(player, IA.STAGES[stageNum].jump)
    } else {
      IA.syncProgressiveStages(player)
    }
  }

  // Playtime Creep (+0.4 / real hour = +0.01 every 1800 ticks) & Stage 1 / Biome Triggers
  PlayerEvents.tick(function (event) {
    var player = event.player
    if (!player || player.level.clientSide) return
    var now = player.server.tickCount
    if (now % 100 !== 0 && now % 1800 !== 0) return

    IA.safeCall('01_diff:playerTick', function () {
      if (now % 1800 === 0) {
        var pd = IA.getPlayerData(player)
        if (pd.stage >= 1) {
          IA.addDiff(player, 0.01, false)
        }
      }

      if (now % 100 === 0) {
        var pdata = IA.getPlayerData(player)
        // Stage 1 check: Iron pick + iron ingot OR TaCZ gun
        if (pdata.stage === 0) {
          var inv = player.inventory
          var hasPick = inv.count('minecraft:iron_pickaxe') > 0
          var hasIron = inv.count('minecraft:iron_ingot') >= 1
          var hasGun = false
          for (var i = 0; i < inv.getContainerSize(); i++) {
            var st = inv.getItem(i)
            if (!st.isEmpty() && String(st.id) === 'tacz:modern_kinetic_gun') {
              hasGun = true
              break
            }
          }
          if ((hasPick && hasIron) || hasGun) {
            IA.setStage(player, 1)
            IA.grantFlag(player, 'flag_stage_1')
          }
        }

        // Stage 4 check: Primordial Caves biome discovery
        if (pdata.stage === 3) {
          if (IA.biomeIsId(player.level, player.blockPosition(), 'alexscaves:primordial_caves')) {
            IA.setStage(player, 4)
            IA.grantFlag(player, 'flag_primordial')
          }
        }

        // Dimension triggers: Stage 3 Nether, Stage 11 Abyss entry flag
        var curDim = String(player.level.dimension)
        if (curDim === 'minecraft:the_nether' && pdata.stage < 3) {
          IA.setStage(player, 3)
          IA.grantFlag(player, 'flag_nether')
        } else if (curDim === 'archipelago:the_abyss') {
          IA.grantFlag(player, 'flag_the_abyss')
        }

        // Stage 12 check: CelesTech item milestone after Stage 11
        if (pdata.stage === 11) {
          var inv11 = player.inventory
          for (var j = 0; j < inv11.getContainerSize(); j++) {
            var st11 = inv11.getItem(j)
            if (!st11.isEmpty() && String(st11.id).startsWith('celestech:')) {
              IA.setStage(player, 12)
              IA.grantFlag(player, 'flag_celestech')
              break
            }
          }
        }
      }
    })
  })

  // Dimension checks are handled in PlayerEvents.tick above (every 100 ticks)

  // Boss kills -> Stage & Discovery Flag unlocks + Combat Mastery (+1.0)
  var BOSS_UNLOCKS = {
    'hybrid_aquatic:karkinos':     { type: 'linear', stage: 2, flag: 'flag_reef' },
    'cataclysm:ancient_remnant':   { type: 'unordered', stage: 5, flag: 'flag_cursed_pyramid' },
    'cataclysm:maledictus':        { type: 'unordered', stage: 6, flag: 'flag_frosted_prison' },
    'alexscaves:magnetron':        { type: 'unordered', stage: 7, flag: 'flag_magnetic_caves' },
    'cataclysm:the_harbinger':     { type: 'unordered', stage: 8, flag: 'flag_ancient_factory' },
    'alexscaves:forsaken':         { type: 'unordered', stage: 9, flag: 'flag_forlorn_hollows' },
    'cataclysm:scylla':            { type: 'unordered', stage: 10, flag: 'flag_acropolis' },
    'cataclysm:the_leviathan':     { type: 'linear', stage: 11, flag: 'flag_the_abyss' }
  }

  EntityEvents.death(function (event) {
    var entity = event.entity
    if (!entity || entity.level.clientSide) return
    var killer = event.source ? event.source.player : null
    if (!killer || !killer.isPlayer()) return

    var typeId = String(entity.type)
    var unlock = BOSS_UNLOCKS[typeId]
    if (unlock) {
      var nearby = entity.level.players
      for (var i = 0; i < nearby.size(); i++) {
        var p = nearby.get(i)
        if (p.distanceToEntity(entity) <= 100) {
          var pd = IA.getPlayerData(p)
          if (unlock.type === 'linear') {
            if (pd.stage < unlock.stage) IA.setStage(p, unlock.stage)
            IA.grantFlag(p, unlock.flag)
          } else {
            IA.completeUnorderedStage(p, unlock.stage, unlock.flag)
          }
          IA.addDiff(p, 1.0, false)
        }
      }
    } else if (entity.tags && entity.tags.contains('ia_boss_mob')) {
      IA.addDiff(killer, 1.0, false)
    }
  })

  // Anti-softlock decay: -2.0 on death during active encounter/siege (20-minute cooldown)
  EntityEvents.death(function (event) {
    var player = event.entity
    if (!player || !player.isPlayer() || player.level.clientSide) return
    var inCombat = (IA.activeEncounters && Object.keys(IA.activeEncounters).length > 0) || IA.activeSiegeNight
    if (!inCombat) return

    var now = player.server.tickCount
    var last = player.persistentData.getLong('ia_last_decay_tick')
    if (now - last >= 24000) { // 20 minutes
      player.persistentData.putLong('ia_last_decay_tick', now)
      var newD = IA.addDiff(player, -2.0, false)
      player.tell('§e[Anti-Softlock] §7Difficulty eased by -2.0 (now §f' + newD.toFixed(1) + '§7).')
    }
  })

  PlayerEvents.loggedIn(function (event) {
    IA.syncImprovedMobs(event.player)
    IA.syncProgressiveStages(event.player)
  })
})()
