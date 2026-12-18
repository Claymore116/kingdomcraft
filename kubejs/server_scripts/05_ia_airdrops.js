// priority: 700
// Industrial Archipelago — Channel 2: Simply Airdrops 2.0.0 -> KubeJS Defense -> Lootr

;(function () {
  var IA = global.IA
  var HeightmapTypes = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  var InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
  var ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  var HitResultType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')

  IA.airdrops = {} // entityUuidStr -> state
  var nextAutoAirdropTick = 120000 // ~100 min

  var ARCHETYPES = ['simple', 'koth', 'pillars', 'protect']
  var BLOCKED_DROP_ITEMS = new Set([
    'rks_airdrops:airdrop_box',
    'rks_airdrops:medic_crate',
    'rks_airdrops:ammo_crate',
    'rks_airdrops:weapon_crate'
  ])

  IA.spawnAirdropAt = function (level, x, z, archetype, underwater) {
    var server = level.server
    var cx = Math.floor(x)
    var cz = Math.floor(z)
    var surfY = 80
    try {
      surfY = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, cx, cz)
    } catch (e) {}
    var dropY = IA.clampY(Math.max(surfY + 48, 192))

    var ent = level.createEntity('rks_airdrops:airdrop')
    if (!ent) return null
    ent.setPos(cx + 0.5, dropY, cz + 0.5)
    ent.addTag('ia_airdrop')
    ent.mergeNbt({ Descending: 1 })
    level.addFreshEntity(ent)

    var arch = ARCHETYPES.indexOf(archetype) !== -1 ? archetype : 'simple'
    var uuidStr = String(ent.uuid)
    IA.airdrops[uuidStr] = {
      uuid: uuidStr,
      dim: String(level.dimension),
      x: cx,
      y: surfY,
      z: cz,
      archetype: arch,
      underwater: !!underwater,
      state: 'dormant', // dormant -> defending -> done
      expireTick: server.tickCount + 48000, // 40m dormant timer
      buoyPlaced: false,
      captureProgress: 0,
      crateIntegrity: 100,
      encInstId: null
    }

    if (underwater) {
      var seaY = Math.max(63, surfY + 1)
      server.runCommandSilent('execute in ' + String(level.dimension) + ' run setblock ' + cx + ' ' + seaY + ' ' + cz + ' minecraft:orange_wool replace')
      server.runCommandSilent('execute in ' + String(level.dimension) + ' run setblock ' + cx + ' ' + (seaY + 1) + ' ' + cz + ' minecraft:redstone_torch replace')
      IA.airdrops[uuidStr].buoyPlaced = true
    }

    var players = server.playerList.players
    for (var i = 0; i < players.size(); i++) {
      players.get(i).tell('§c§l[SUPPLY AIRDROP] §eAirdrop inbound at §f' + cx + ', ' + cz + ' §7(Archetype: §b' + arch.toUpperCase() + '§7, 40m dormant timer).')
    }
    return IA.airdrops[uuidStr]
  }

  function startAirdropDefense(dropState, player) {
    return IA.safeCall('05_airdrops:startDefense', function () {
      var server = player.server
      var level = server.getLevel(dropState.dim)
      if (!level) return null

      var ent = IA.getEntityByUuid(level, dropState.uuid)
      if (ent) {
        dropState.x = Math.floor(ent.x)
        dropState.y = Math.floor(ent.y)
        dropState.z = Math.floor(ent.z)
      }
      var dx = ent ? ent.x : dropState.x
      var dy = ent ? ent.y : dropState.y
      var dz = ent ? ent.z : dropState.z

      var eligible = IA.getEligibleEncounters(player, false)
      if (eligible.length === 0) eligible = IA.getEligibleEncounters(player, true)
      var encId = eligible.length > 0 ? eligible[Math.floor(Math.random() * eligible.length)].id : 1

      if (dropState.archetype === 'pillars') {
        encId = 8 // Pharaoh's Toll style destructible pillars
      }

      dropState.state = 'defending'
      player.tell('§6[Airdrop Defense] §eMode: §b' + dropState.archetype.toUpperCase() + ' §7— Defeat the incoming waves to unlock the Lootr Crate!')

      var inst = IA.startEncounter(encId, level, { x: dx, y: dy, z: dz }, player, {
        source: 'airdrop',
        extraBarPlayers: [player],
        customBarUpdater: function (eInst, lvl, alive) {
          var wNum = eInst.waveIndex + 1
          var wMax = eInst.encounter.waves.length
          var arch = dropState.archetype
          if (arch === 'koth') {
            var heldNow = false
            var plsK = lvl.players
            for (var pk = 0; pk < plsK.size(); pk++) {
              if (!plsK.get(pk).isSpectator() && Math.hypot(plsK.get(pk).x - dropState.x, plsK.get(pk).z - dropState.z) <= 14) {
                heldNow = true
                break
              }
            }
            var pct = Math.min(100, Math.round(((dropState.captureProgress || 0) / 60.0) * 100))
            var titleK = 'AIRDROP KOTH — Capture: ' + pct + '% | ' + alive + ' Hostiles Nearby'
            IA.updateRaidBar(eInst.raidBar, titleK, (dropState.captureProgress || 0) / 60.0, lvl, dx, dz, 160, heldNow ? 'GREEN' : 'YELLOW', eInst.alwaysBarPlayers)
          } else if (arch === 'protect') {
            var integ = Math.max(0, dropState.crateIntegrity != null ? dropState.crateIntegrity : 100)
            var titleP = 'AIRDROP PROTECT — Crate: ' + integ + '% | Wave ' + wNum + '/' + wMax + ' | ' + alive + ' Left'
            IA.updateRaidBar(eInst.raidBar, titleP, integ / 100.0, lvl, dx, dz, 160, 'RED', eInst.alwaysBarPlayers)
          } else if (arch === 'pillars') {
            var titleOb = 'AIRDROP (PILLARS) — Wave ' + wNum + '/' + wMax + ' | ' + alive + ' Left'
            var progOb = eInst.waveTotal > 0 ? (alive / eInst.waveTotal) : 0.0
            IA.updateRaidBar(eInst.raidBar, titleOb, progOb, lvl, dx, dz, 160, 'PURPLE', eInst.alwaysBarPlayers)
          } else {
            var titleS = 'AIRDROP — Wave ' + wNum + '/' + wMax + ' | ' + alive + ' Hostiles Left'
            var progS = eInst.waveTotal > 0 ? (alive / eInst.waveTotal) : 0.0
            IA.updateRaidBar(eInst.raidBar, titleS, progS, lvl, dx, dz, 160, 'BLUE', eInst.alwaysBarPlayers)
          }
        },
        onComplete: function (won, inst2) {
          var e2 = IA.getEntityByUuid(level, dropState.uuid)
          if (e2) e2.discard()
          delete IA.airdrops[dropState.uuid]
          if (won) {
            var mDiff = IA.getMDiff(inst2.snapshot.dEff, inst2.snapshot.sEff)
            var cy = Math.floor(dy)
            IA.spawnLootrChest(level, dx, cy, dz, Math.max(1, inst2.snapshot.sEff), mDiff, false, 'Airdrop (' + dropState.archetype + ')')
            player.tell('§a[Airdrop Secured] §eLootr Crate unlocked at §f' + Math.floor(dx) + ', ' + cy + ', ' + Math.floor(dz))
          }
        }
      })

      if (!inst) {
        dropState.state = 'dormant'
        IA.logError('05_airdrops:startDefense', 'IA.startEncounter returned null for encId=' + encId)
        return null
      }
      dropState.encInstId = inst.id
      return inst
    }) || null
  }
  IA.startAirdropDefense = startAirdropDefense

  IA.abortAllAirdrops = function (server) {
    var keys = Object.keys(IA.airdrops)
    var aborted = 0
    for (var i = 0; i < keys.length; i++) {
      var d = IA.airdrops[keys[i]]
      if (d.encInstId) IA.abortEncounter(server, d.encInstId)
      var lvl = server.getLevel(d.dim)
      if (lvl) {
        var ent = IA.getEntityByUuid(lvl, d.uuid)
        if (ent) ent.discard()
      }
      aborted++
    }
    IA.airdrops = {}

    // Safety sweep: collect first, then discard to avoid mutating entity map during iteration
    server.getAllLevels().forEach(function (lvl) {
      var toDiscard = []
      lvl.getAllEntities().forEach(function (ent) {
        if (ent && String(ent.type) === 'rks_airdrops:airdrop') {
          toDiscard.push(ent)
        }
      })
      for (var i = 0; i < toDiscard.length; i++) {
        toDiscard[i].discard()
        aborted++
      }
    })
    return aborted
  }

  // Intercept right-click on Simply Airdrops entity via NeoForge NativeEvents so default breakOpen() never fires
  function handleAirdropInteract(event) {
    IA.safeCall('05_airdrops:interact', function () {
      var target = event.getTarget()
      if (!target || String(target.type) !== 'rks_airdrops:airdrop') return
      event.setCanceled(true)
      event.setCancellationResult(InteractionResult.SUCCESS)

      if (String(event.getHand()) !== 'MAIN_HAND') return
      var player = event.getEntity()
      if (!player || player.level.clientSide) return

      var now = player.server.tickCount
      var uuidStr = String(target.uuid)
      var dropState = IA.airdrops[uuidStr]
      if (!dropState) {
        dropState = {
          uuid: uuidStr,
          dim: String(target.level.dimension),
          x: Math.floor(target.x),
          y: Math.floor(target.y),
          z: Math.floor(target.z),
          archetype: 'simple',
          underwater: target.isInWater(),
          state: 'dormant',
          expireTick: now + 48000,
          captureProgress: 0,
          crateIntegrity: 100,
          encInstId: null,
          lastInteractTick: -10
        }
        IA.airdrops[uuidStr] = dropState
      }

      if (dropState.lastInteractTick != null && (now - dropState.lastInteractTick) < 5) return
      dropState.lastInteractTick = now

      if (dropState.state === 'dormant') {
        startAirdropDefense(dropState, player)
      } else {
        player.tell('§e[Airdrop] §7Defense already in progress!')
      }
    })
  }

  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract', handleAirdropInteract)
    NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteractSpecific', handleAirdropInteract)
  } catch (e) {
    IA.logError('05_airdrops:EntityInteractHook', e)
  }

  // Intercept left-click/punch on Simply Airdrops entity (Entity, not LivingEntity)
  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.AttackEntityEvent', function (event) {
      IA.safeCall('05_airdrops:attack', function () {
        var target = event.getTarget()
        if (!target || String(target.type) !== 'rks_airdrops:airdrop') return
        event.setCanceled(true)
        var player = event.getEntity()
        if (player && !player.level.clientSide) {
          player.tell('§e[Airdrop] §7Right-click the crate to begin the defense encounter!')
        }
      })
    })
  } catch (e) {
    IA.logError('05_airdrops:AttackEntityHook', e)
  }

  // Defense-in-depth against projectiles, explosions, and TaCZ bullets hitting airdrops
  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.entity.ProjectileImpactEvent', function (event) {
      IA.safeCall('05_airdrops:projectile', function () {
        var ray = event.getRayTraceResult()
        if (!ray || ray.getType() !== HitResultType.ENTITY) return
        var hitEnt = ray.getEntity()
        if (hitEnt && String(hitEnt.type) === 'rks_airdrops:airdrop') {
          event.setCanceled(true)
          var proj = event.getProjectile()
          if (proj && !proj.isPlayer()) proj.discard()
        }
      })
    })
  } catch (e) {
    IA.logError('05_airdrops:ProjectileImpactHook', e)
  }

  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', function (event) {
      IA.safeCall('05_airdrops:explosion', function () {
        var list = event.getAffectedEntities()
        if (!list) return
        for (var i = list.size() - 1; i >= 0; i--) {
          var ent = list.get(i)
          if (ent && String(ent.type) === 'rks_airdrops:airdrop') {
            list.remove(i)
          }
        }
      })
    })
  } catch (e) {
    IA.logError('05_airdrops:ExplosionHook', e)
  }

  try {
    NativeEvents.onEvent('com.tacz.guns.api.event.common.EntityHurtByGunEvent$Pre', function (event) {
      IA.safeCall('05_airdrops:taczPre', function () {
        var target = event.getHurtEntity()
        if (target && String(target.type) === 'rks_airdrops:airdrop') {
          event.setCanceled(true)
        }
      })
    })
  } catch (e) {
    IA.logError('05_airdrops:TaczGunHook', e)
  }

  // Safeguard: cancel any default Simply Airdrops loot crate item drops near tracked airdrops
  EntityEvents.spawned(function (event) {
    var ent = event.entity
    if (!ent || ent.level.clientSide || String(ent.type) !== 'minecraft:item') return
    var st = ent.item
    if (!st || st.isEmpty() || !BLOCKED_DROP_ITEMS.has(String(st.id))) return
    var dim = String(ent.level.dimension)
    var keys = Object.keys(IA.airdrops)
    for (var i = 0; i < keys.length; i++) {
      var d = IA.airdrops[keys[i]]
      if (d.dim === dim && Math.hypot(ent.x - d.x, ent.z - d.z) <= 10) {
        event.cancel()
        return
      }
    }
  })

  // Auto-airdrop scheduler + 40-min dormant expiration + KOTH particle circle / Protect crate mechanics
  ServerEvents.tick(function (event) {
    var server = event.server
    var now = server.tickCount
    if (now % 10 !== 0) return

    IA.safeCall('05_airdrops:tick', function () {
      var keys = Object.keys(IA.airdrops)
      for (var i = 0; i < keys.length; i++) {
        var d = IA.airdrops[keys[i]]
        var lvl = server.getLevel(d.dim)
        if (!lvl) continue

        // Draw 14-block KOTH capture circle every 10 ticks
        if (d.state === 'defending' && d.archetype === 'koth') {
          var heldVisual = false
          var plsV = lvl.players
          for (var pv = 0; pv < plsV.size(); pv++) {
            if (!plsV.get(pv).isSpectator() && Math.hypot(plsV.get(pv).x - d.x, plsV.get(pv).z - d.z) <= 14) {
              heldVisual = true
              break
            }
          }
          var pType = heldVisual ? ParticleTypes.HAPPY_VILLAGER : ParticleTypes.FLAME
          var centerY = d.y + 0.6
          for (var pt = 0; pt < 36; pt++) {
            var a = (pt * 10) * Math.PI / 180
            var px = d.x + 0.5 + Math.cos(a) * 14.0
            var pz = d.z + 0.5 + Math.sin(a) * 14.0
            lvl.sendParticles(pType, px, centerY, pz, 1, 0.0, 0.05, 0.0, 0.0)
          }
          for (var cm = 0; cm < 4; cm++) {
            var ca = (cm * 90) * Math.PI / 180
            var mx = d.x + 0.5 + Math.cos(ca) * 14.0
            var mz = d.z + 0.5 + Math.sin(ca) * 14.0
            lvl.sendParticles(pType, mx, centerY + 1.2, mz, 2, 0.0, 0.4, 0.0, 0.01)
          }
        }

        if (now % 20 !== 0) continue

        if (d.state === 'dormant' && now >= d.expireTick) {
          var ent = IA.getEntityByUuid(lvl, d.uuid)
          if (ent) ent.discard()
          delete IA.airdrops[keys[i]]
          continue
        }

        if (d.state === 'defending') {
          if (d.archetype === 'koth') {
            var held = false
            var pls = lvl.players
            for (var pi = 0; pi < pls.size(); pi++) {
              var pl = pls.get(pi)
              if (!pl.isSpectator() && Math.hypot(pl.x - d.x, pl.z - d.z) <= 14) {
                held = true
                break
              }
            }
            if (held) {
              d.captureProgress = (d.captureProgress || 0) + 1
              if (d.captureProgress === 15 || d.captureProgress === 30 || d.captureProgress === 45) {
                var pct = Math.round((d.captureProgress / 60) * 100)
                for (var p2 = 0; p2 < pls.size(); p2++) {
                  if (Math.hypot(pls.get(p2).x - d.x, pls.get(p2).z - d.z) <= 48) {
                    pls.get(p2).tell('§6[Airdrop KOTH] §eCapture Progress: §f' + pct + '%')
                  }
                }
              }
              if (d.captureProgress >= 60 && d.encInstId && IA.activeEncounters[d.encInstId]) {
                var inst = IA.activeEncounters[d.encInstId]
                IA.destroyRaidBar(inst.raidBar)
                IA.clearEncounterMobs(server, d.encInstId)
                delete IA.activeEncounters[d.encInstId]
                if (inst.onComplete) inst.onComplete(true, inst)
              }
            }
          } else if (d.archetype === 'protect') {
            var breaching = false
            var mKeys = Object.keys(IA.activeMobs)
            for (var mk = 0; mk < mKeys.length; mk++) {
              var m = IA.activeMobs[mKeys[mk]]
              if (m.encounterId === d.encInstId) {
                var mobEnt = IA.getEntityByUuid(lvl, mKeys[mk])
                if (mobEnt && mobEnt.isAlive() && Math.hypot(mobEnt.x - d.x, mobEnt.z - d.z) <= 4.5) {
                  breaching = true
                  break
                }
              }
            }
            if (breaching) {
              d.crateIntegrity = (d.crateIntegrity != null ? d.crateIntegrity : 100) - 5
              var plsP = lvl.players
              for (var pp = 0; pp < plsP.size(); pp++) {
                if (Math.hypot(plsP.get(pp).x - d.x, plsP.get(pp).z - d.z) <= 48) {
                  plsP.get(pp).tell('§c[Airdrop Protect] §7Hostiles damaging crate! Integrity: §f' + Math.max(0, d.crateIntegrity) + '%')
                }
              }
              if (d.crateIntegrity <= 0) {
                if (d.encInstId) IA.abortEncounter(server, d.encInstId)
                var crateEnt = IA.getEntityByUuid(lvl, d.uuid)
                if (crateEnt) crateEnt.discard()
                delete IA.airdrops[keys[i]]
              }
            }
          }
        }
      }

      if (now % 100 !== 0) return

      // Scheduled every 90-120 minutes when 2+ players online and Stage 1+
      if (now >= nextAutoAirdropTick) {
        nextAutoAirdropTick = now + 108000 + Math.floor(Math.random() * 36000)
        var players = server.playerList.players
        if (players.size() < 2) return
        var anchor = players.get(Math.floor(Math.random() * players.size()))
        if (IA.getPlayerData(anchor).stage < 1) return

        var ov = server.overworld()
        var ang = Math.random() * Math.PI * 2
        var dist = 280 + Math.random() * 160
        var tx = Math.max(-5800, Math.min(5800, anchor.x + Math.cos(ang) * dist))
        var tz = Math.max(-5800, Math.min(5800, anchor.z + Math.sin(ang) * dist))
        if (IA.isNearProtectedClaim(ov, tx, tz, 250)) return

        var arch = ARCHETYPES[Math.floor(Math.random() * ARCHETYPES.length)]
        IA.spawnAirdropAt(ov, tx, tz, arch, false)
      }
    })
  })
})()
