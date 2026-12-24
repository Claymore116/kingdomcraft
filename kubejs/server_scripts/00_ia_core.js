// priority: 1000
// Industrial Archipelago — Core State, TPS Guardrails (55-Entity Cap), Cleanup & Mob Trait Scaling
// NeoForge 1.21.1 (KubeJS 2101)

;(function () {
  var EntityType = Java.loadClass('net.minecraft.world.entity.EntityType')
  var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  var AttributeModifierOp = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  var EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var UUID = Java.loadClass('java.util.UUID')
  var TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var ServerBossEvent = Java.loadClass('net.minecraft.server.level.ServerBossEvent')
  var BossBarColor = Java.loadClass('net.minecraft.world.BossEvent$BossBarColor')
  var BossBarOverlay = Java.loadClass('net.minecraft.world.BossEvent$BossBarOverlay')
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var OpenPACServerAPI = null
  try { OpenPACServerAPI = Java.loadClass('xaero.pac.common.server.api.OpenPACServerAPI') } catch (e) {}
  var CollisionRule = Java.loadClass('net.minecraft.world.scores.Team$CollisionRule')
  var EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')

  var ATTR_MAX_HEALTH = ResourceLocation.parse('minecraft:generic.max_health')
  var ATTR_ATTACK_DAMAGE = ResourceLocation.parse('minecraft:generic.attack_damage')
  var ATTR_ARMOR = ResourceLocation.parse('minecraft:generic.armor')
  var ATTR_KNOCKBACK_RES = ResourceLocation.parse('minecraft:generic.knockback_resistance')
  var ATTR_MOVEMENT_SPEED = ResourceLocation.parse('minecraft:generic.movement_speed')
  var ATTR_FOLLOW_RANGE = ResourceLocation.parse('minecraft:generic.follow_range')
  var ATTR_SCALE = ResourceLocation.parse('minecraft:generic.scale')

  var STAGES = {
    0:  { name: 'Spawn',               base: 0,   cap: 0,   jump: 0 },
    1:  { name: 'Iron & Powder',       base: 10,  cap: 15,  jump: 10 },
    2:  { name: 'Sails & Shallows',    base: 25,  cap: 35,  jump: 15 },
    3:  { name: 'The Nether',          base: 45,  cap: 60,  jump: 20 },
    4:  { name: 'Primordial Caves',    base: 70,  cap: 90,  jump: 25 },
    5:  { name: 'Black Gold',          base: 95,  cap: 115, jump: 25 },
    6:  { name: 'Permafrost & Citadel',base: 120, cap: 140, jump: 25 },
    7:  { name: 'Magnetic Caves',      base: 145, cap: 165, jump: 25 },
    8:  { name: 'Iron Bastion',        base: 175, cap: 200, jump: 30 },
    9:  { name: 'Forlorn Hollows',     base: 200, cap: 220, jump: 25 },
    10: { name: 'Acropolis',           base: 225, cap: 245, jump: 25 },
    11: { name: 'Crush Depth',         base: 260, cap: 290, jump: 35 },
    12: { name: 'CelesTech',           base: 295, cap: 400, jump: 35 }
  }

  var DISCOVERY_FLAGS = [
    'flag_stage_1',
    'flag_reef',
    'flag_nether',
    'flag_primordial',
    'flag_cursed_pyramid',
    'flag_frosted_prison',
    'flag_magnetic_caves',
    'flag_ancient_factory',
    'flag_forlorn_hollows',
    'flag_acropolis',
    'flag_the_abyss',
    'flag_celestech'
  ]

  var IA = global.IA
  IA.MAX_ENCOUNTER_ENTITIES = 55
  IA.MAX_WORLD_Y = 572
  IA.STAGES = STAGES
  IA.DISCOVERY_FLAGS = DISCOVERY_FLAGS
  IA.STANDARD_ZOMBIE_TYPES = new Set([
    'minecraft:zombie',
    'minecraft:husk',
    'minecraft:drowned',
    'born_in_chaos_v1:decaying_zombie',
    'rottencreatures:zombie_lackey',
    'rottencreatures:undead_miner'
  ])
  IA.isStandardZombieClass = function (typeId) {
    return IA.STANDARD_ZOMBIE_TYPES.has(String(typeId))
  }

  IA.getMinerPickaxeForStage = function (stage) {
    var s = Math.floor(Number(stage || 0))
    if (s >= 11) return 'minecraft:netherite_pickaxe'
    if (s >= 5) return 'minecraft:diamond_pickaxe'
    if (s >= 3) return 'minecraft:iron_pickaxe'
    if (s >= 2) return 'minecraft:stone_pickaxe'
    return 'minecraft:wooden_pickaxe'
  }

  var ROTTEN_NON_ZOMBIE_SCALE = new Set([
    'rottencreatures:scarab',
    'rottencreatures:flying_scarab',
    'rottencreatures:hunter_wolf'
  ])

  IA.isZombieScaleLocked = function (typeId) {
    var t = String(typeId || '')
    if (IA.isStandardZombieClass(t)) return true
    if (t.indexOf('zombie') !== -1) return true
    if (t === 'minecraft:husk' || t === 'minecraft:drowned' || t === 'minecraft:zombified_piglin') return true
    if (t.startsWith('rottencreatures:') && !ROTTEN_NON_ZOMBIE_SCALE.has(t)) return true
    return false
  }

  IA.resetZombieScale = function (entity) {
    if (!entity || entity.level.clientSide || entity.isPlayer()) return
    if (entity.tags && entity.tags.contains('ia_siege_heavy_miner')) return
    if (!IA.isZombieScaleLocked(String(entity.type))) return
    var inst = IA.getAttributeHolder(entity, ATTR_SCALE)
    if (!inst) return
    try {
      inst.setBaseValue(1.0)
      if (inst.removeModifiers) {
        inst.removeModifiers()
      }
      var mods = inst.getModifiers()
      if (mods && mods.size() > 0) {
        var modIds = []
        mods.forEach(function (m) {
          if (m && m.id) modIds.push(m.id())
        })
        for (var i = 0; i < modIds.length; i++) {
          inst.removeModifier(modIds[i])
        }
      }
    } catch (e) {
      IA.logError('resetZombieScale', e)
    }
  }
  IA.activeMobs = {}
  IA.spawnQueue = []
  IA.activeSiegeNight = false
  IA.cleanupTasks = []
  IA.scheduledTasks = []
  IA.encountersById = {}
  IA.encountersBySlug = {}
  IA.UUID = UUID
  IA.errors = []

  IA.logError = function (context, err) {
    var msg = String(err)
    var tick = 0
    try {
      if (IA.server) tick = IA.server.tickCount
    } catch (ignored) {}
    IA.errors.push({ tick: tick, context: String(context), message: msg })
    if (IA.errors.length > 50) IA.errors.shift()
    console.error('[IA ERROR] [' + context + '] ' + msg + (err && err.stack ? '\n' + err.stack : ''))
  }

  IA.safeCall = function (context, fn) {
    try {
      return fn()
    } catch (e) {
      IA.logError(context, e)
      return undefined
    }
  }

  IA.getEntityByUuid = function (level, uuidStr) {
    if (!level || !uuidStr) return null
    try {
      var u = (typeof uuidStr === 'string') ? UUID.fromString(uuidStr) : UUID.fromString(String(uuidStr))
      if (level.getEntityByUUID) {
        return level.getEntityByUUID(u)
      }
      return level['getEntity(java.util.UUID)'](u)
    } catch (e) {
      IA.logError('getEntityByUuid', e)
      return null
    }
  }

  ServerEvents.loaded(function (event) {
    IA.server = event.server
  })

  IA.biomeInTag = function (level, pos, tagStr) {
    try {
      var biomeHolder = level.getBiome(pos)
      return biomeHolder.tags().anyMatch(function (t) { return String(t.location()) === tagStr })
    } catch (e) {
      IA.logError('biomeInTag', e)
    }
    return false
  }

  IA.biomeIsId = function (level, pos, biomeIdStr) {
    try {
      var biomeHolder = level.getBiome(pos)
      var keyOpt = biomeHolder.unwrapKey()
      if (keyOpt.isPresent()) {
        return String(keyOpt.get().location()) === biomeIdStr
      }
    } catch (e) {
      IA.logError('biomeIsId', e)
    }
    return false
  }

  IA.clampY = function (y) {
    return Math.min(IA.MAX_WORLD_Y, Math.max(-175, Math.floor(y)))
  }

  IA.entityExists = function (entityId) {
    try {
      return EntityType.byString(String(entityId)).isPresent()
    } catch (e) {
      return false
    }
  }

  IA.getAttributeHolder = function (entity, attrLoc) {
    try {
      var level = entity.level
      var registry = level.registryAccess().registryOrThrow(Registries.ATTRIBUTE)
      var holder = registry.getHolder(attrLoc)
      if (holder.isPresent()) {
        return entity.getAttribute(holder.get())
      }
    } catch (e) {
      IA.logError('getAttributeHolder', e)
    }
    return null
  }

  IA.addAttrMod = function (entity, attrLoc, modKey, amount, opName) {
    if (!amount || amount === 0) return
    var inst = IA.getAttributeHolder(entity, attrLoc)
    if (!inst) return
    try {
      var id = ResourceLocation.fromNamespaceAndPath('archipelago', modKey)
      if (inst.getModifier(id) != null) return
      var op = AttributeModifierOp.ADD_VALUE
      if (opName === 'multiply_base') op = AttributeModifierOp.ADD_MULTIPLIED_BASE
      else if (opName === 'multiply_total') op = AttributeModifierOp.ADD_MULTIPLIED_TOTAL
      inst.addPermanentModifier(new AttributeModifier(id, amount, op))
      if (attrLoc.equals(ATTR_MAX_HEALTH)) {
        entity.setHealth(entity.getMaxHealth())
      }
    } catch (e) {
      IA.logError('addAttrMod', e)
    }
  }

  IA.getActiveMobCount = function () {
    return Object.keys(IA.activeMobs).length
  }

  var HOSTILE_TYPE_PREFIXES = [
    'born_in_chaos_v1:',
    'rottencreatures:',
    'cataclysm:',
    'illagerinvasion:'
  ]

  IA.isHostileEntity = function (entity) {
    if (!entity || entity.isPlayer()) return false
    if (entity instanceof Enemy) return true
    var typeId = String(entity.type)
    for (var i = 0; i < HOSTILE_TYPE_PREFIXES.length; i++) {
      if (typeId.startsWith(HOSTILE_TYPE_PREFIXES[i])) return true
    }
    return false
  }

  IA.findNearestActiveSiegeFort = function (level, x, z, radius) {
    if (!level || !IA.activeSieges || !IA.forts) return null
    var dimStr = String(level.dimension)
    var rSq = (radius || 128) * (radius || 128)
    var best = null
    var bestDSq = rSq
    var keys = Object.keys(IA.activeSieges)
    for (var i = 0; i < keys.length; i++) {
      var tid = keys[i]
      var siege = IA.activeSieges[tid]
      if (!siege || siege.phase !== 'active' || siege.mode === 'pvp') continue
      var fort = IA.forts[tid]
      if (!fort || fort.dim !== dimStr) continue
      var dx = x - (fort.x + 0.5)
      var dz = z - (fort.z + 0.5)
      var dSq = dx * dx + dz * dz
      if (dSq <= bestDSq) {
        bestDSq = dSq
        best = { fort: fort, siege: siege, teamId: tid }
      }
    }
    return best
  }

  IA.isSiegeDropSuppressedEntity = function (ent) {
    if (!ent || ent.isPlayer()) return false
    if (ent.tags && (ent.tags.contains('ia_siege_mob') || ent.tags.contains('ia_garrison_captain') || ent.tags.contains('ia_siege_objective'))) return true
    var mInfo = IA.activeMobs ? IA.activeMobs[String(ent.uuid)] : null
    if (mInfo && mInfo.teamId != null) return true
    if (IA.activeSiegeNight && IA.isHostileEntity(ent) && IA.findNearestActiveSiegeFort(ent.level, ent.x, ent.z, 128) != null) {
      return true
    }
    return false
  }

  IA.clearNonSiegeHostiles = function (level, cx, cy, cz, radius) {
    if (!level) return 0
    var r = radius || 160
    var box = new AABB(cx - r, -176, cz - r, cx + r, 576, cz + r)
    var list = level.getEntities(null, box)
    var toDiscard = []
    for (var i = 0; i < list.size(); i++) {
      var e = list.get(i)
      if (!e || !e.isAlive() || e.isPlayer()) continue
      if (e.tags && (e.tags.contains('ia_encounter_mob') || e.tags.contains('ia_siege_mob') || e.tags.contains('ia_garrison_captain') || e.tags.contains('ia_boss_mob') || e.tags.contains('ia_fort_core_anchor') || e.tags.contains('ia_siege_objective'))) continue
      if (e.hasCustomName()) continue
      if (IA.isHostileEntity(e)) {
        toDiscard.push(e)
      }
    }
    for (var j = 0; j < toDiscard.length; j++) {
      toDiscard[j].discard()
    }
    return toDiscard.length
  }

  IA.getTeamId = function (player) {
    if (!player) return 'unknown'
    try {
      var FTBTeamsAPI = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')
      var mgr = FTBTeamsAPI.api().getManager()
      var teamOpt = mgr.getTeamForPlayer(player)
      if (teamOpt.isPresent()) {
        return String(teamOpt.get().getId())
      }
    } catch (e) {}
    return String(player.uuid)
  }

  IA.getTeamPlayers = function (server, teamId) {
    var out = []
    var players = server.playerList.players
    for (var i = 0; i < players.size(); i++) {
      var p = players.get(i)
      if (IA.getTeamId(p) === teamId) out.push(p)
    }
    return out
  }

  IA.isFortOpacChunk = function (level, cx, cz) {
    if (!level || !IA.forts) return false
    var dim = String(level.dimension)
    var keys = Object.keys(IA.forts)
    for (var i = 0; i < keys.length; i++) {
      var f = IA.forts[keys[i]]
      if (!f || f.dim !== dim) continue
      if (Math.abs(cx - (f.x >> 4)) <= 3 && Math.abs(cz - (f.z >> 4)) <= 3) {
        return true
      }
    }
    return false
  }

  IA.isNearOpacClaim = function (level, x, z, chunkRadius, ignoreFortClaims) {
    if (!OpenPACServerAPI) return false
    try {
      var pac = OpenPACServerAPI.get(level.server)
      if (!pac) return false
      var claims = pac.getServerClaimsManager()
      var dimId = ResourceLocation.parse(String(level.dimension))
      var cx = Math.floor(x) >> 4
      var cz = Math.floor(z) >> 4
      var r = chunkRadius || 0
      for (var dx = -r; dx <= r; dx++) {
        for (var dz = -r; dz <= r; dz++) {
          if (ignoreFortClaims && IA.isFortOpacChunk(level, cx + dx, cz + dz)) continue
          if (claims.get(dimId, cx + dx, cz + dz) != null) return true
        }
      }
    } catch (e) {}
    return false
  }

  IA.isNearFactoryOpacClaim = function (level, x, z, chunkRadius) {
    return IA.isNearOpacClaim(level, x, z, chunkRadius, true)
  }

  IA.isNearProtectedClaim = function (level, x, z, blockRadius) {
    var chunkR = Math.ceil((blockRadius || 120) / 16)
    if (IA.isNearOpacClaim(level, x, z, chunkR)) return true
    if (IA.getFortCoreNear && IA.getFortCoreNear(level, x, z, blockRadius || 120)) return true
    return false
  }

  IA.computePartySnapshot = function (level, x, y, z, triggeringPlayer) {
    var players = []
    var all = level.players
    var rSq = 100 * 100
    for (var i = 0; i < all.size(); i++) {
      var p = all.get(i)
      if (p.isSpectator()) continue
      var dx = p.x - x
      var dy = p.y - y
      var dz = p.z - z
      if ((dx * dx + dy * dy + dz * dz) <= rSq) {
        players.push(p)
      }
    }
    if (players.length === 0 && triggeringPlayer) {
      players.push(triggeringPlayer)
    }

    var n = Math.max(1, players.length)
    var sumD = 0
    var stages = []
    var flags = {}
    for (var j = 0; j < players.length; j++) {
      var pl = players[j]
      var pd = IA.getPlayerData ? IA.getPlayerData(pl) : { stage: 1, diff: 10, flags: [] }
      sumD += pd.diff
      stages.push(pd.stage)
      for (var k = 0; k < pd.flags.length; k++) {
        flags[pd.flags[k]] = true
      }
    }
    stages.sort(function (a, b) { return a - b })
    var medianStage = stages.length > 0 ? stages[Math.floor(stages.length / 2)] : 1
    var trigStage = triggeringPlayer && IA.getPlayerData ? IA.getPlayerData(triggeringPlayer).stage : medianStage
    var sEff = Math.min(medianStage, trigStage + 1)
    var dEff = players.length > 0 ? (sumD / n) : 10.0

    return {
      players: players,
      count: n,
      dEff: dEff,
      sEff: sEff,
      hpMult: 1.0 + (dEff * 0.008),
      dmgMult: 1.0 + (dEff * 0.004),
      bonusArmor: Math.min(12, Math.floor(dEff / 20)),
      waveCountMult: Math.min(3.0, 1.0 + 0.35 * (n - 1)),
      bossHpMult: 1.0 + 0.5 * (n - 1),
      flags: flags
    }
  }

  IA.getOrCreateSiegeTeam = function (server) {
    if (!server) return null
    try {
      var sb = server.getScoreboard()
      var team = sb.getPlayerTeam('ia_siege_horde')
      if (!team) {
        team = sb.addPlayerTeam('ia_siege_horde')
      }
      team.setAllowFriendlyFire(false)
      team.setSeeFriendlyInvisibles(true)
      team.setCollisionRule(CollisionRule.NEVER)
      return team
    } catch (e) {
      IA.logError('00_core:getOrCreateSiegeTeam', e)
    }
    return null
  }

  IA.removeFromSiegeTeam = function (server, uuidStr) {
    if (!server || !uuidStr) return
    try {
      var sb = server.getScoreboard()
      var cur = sb.getPlayersTeam(String(uuidStr))
      if (cur && String(cur.getName()) === 'ia_siege_horde') {
        sb.removePlayerFromTeam(String(uuidStr), cur)
      }
    } catch (e) {}
  }

  IA.spawnMobImmediate = function (level, entityId, x, y, z, opts) {
    if (!IA.entityExists(entityId)) return null
    var cy = IA.clampY(y)
    var ent = level.createEntity(entityId)
    if (!ent) return null

    var isSiegeMob = !!((opts && opts.siegeAggro) || (opts && opts.tags && opts.tags.indexOf('ia_siege_mob') !== -1))
    var isStandardZombie = IA.isStandardZombieClass(entityId)

    ent.setPos(x + 0.5, cy, z + 0.5)
    if (opts && opts.customName) {
      ent.setCustomName(opts.customName)
      ent.setCustomNameVisible(true)
    }
    if (ent instanceof Mob) {
      ent.setPersistenceRequired()
      if (isSiegeMob) {
        var allSlots = [
          EquipmentSlot.MAINHAND, EquipmentSlot.OFFHAND,
          EquipmentSlot.HEAD, EquipmentSlot.CHEST,
          EquipmentSlot.LEGS, EquipmentSlot.FEET
        ]
        for (var si = 0; si < allSlots.length; si++) {
          ent.setDropChance(allSlots[si], 0.0)
        }
        if (entityId === 'minecraft:zombie' && ent.setBaby) {
          ent.setBaby(false)
        }
      }
    }
    ent.addTag('ia_encounter_mob')
    if (isStandardZombie) ent.addTag('ia_standard_zombie')
    if (opts && opts.encounterId) ent.addTag('ia_enc_' + opts.encounterId)
    if (opts && opts.isBoss) ent.addTag('ia_boss_mob')
    if (opts && opts.tags) {
      for (var t = 0; t < opts.tags.length; t++) ent.addTag(opts.tags[t])
    }
    if (opts && opts.equipment && (ent instanceof Mob)) {
      var eqMap = [
        ['mainhand', EquipmentSlot.MAINHAND],
        ['offhand', EquipmentSlot.OFFHAND],
        ['head', EquipmentSlot.HEAD],
        ['chest', EquipmentSlot.CHEST],
        ['legs', EquipmentSlot.LEGS],
        ['feet', EquipmentSlot.FEET]
      ]
      for (var eqi = 0; eqi < eqMap.length; eqi++) {
        var eqKey = eqMap[eqi][0]
        var eqSlot = eqMap[eqi][1]
        if (opts.equipment[eqKey]) {
          ent.setItemSlot(eqSlot, Item.of(opts.equipment[eqKey], 1))
          ent.setDropChance(eqSlot, 0.0)
        }
      }
    }

    var snap = opts && opts.snapshot
    if (snap) {
      var hpExtra = (snap.hpMult - 1.0)
      if (opts.isBoss && snap.bossHpMult > 1.0) {
        hpExtra = (snap.hpMult * snap.bossHpMult) - 1.0
      }
      if (hpExtra > 0) IA.addAttrMod(ent, ATTR_MAX_HEALTH, 'ia_snap_hp', hpExtra, 'multiply_base')
      if (snap.dmgMult > 1.0) IA.addAttrMod(ent, ATTR_ATTACK_DAMAGE, 'ia_snap_dmg', snap.dmgMult - 1.0, 'multiply_base')
      if (snap.bonusArmor > 0) IA.addAttrMod(ent, ATTR_ARMOR, 'ia_snap_armor', snap.bonusArmor, 'addition')
      ent.addTag('ia_diff_scaled')
    }
    if (opts && opts.extraHpMult && opts.extraHpMult > 0) {
      IA.addAttrMod(ent, ATTR_MAX_HEALTH, 'ia_elite_hp', opts.extraHpMult, 'multiply_base')
    }
    if (isSiegeMob) {
      IA.addAttrMod(ent, ATTR_FOLLOW_RANGE, 'ia_siege_aggro', 112.0, 'addition')
      if (IA.prepareSiegeMobPreSpawn) {
        IA.prepareSiegeMobPreSpawn(ent)
      }
    }

    level.addFreshEntity(ent)

    if (isStandardZombie && IA.applyStagedZombieGear && (ent instanceof Mob)) {
      IA.applyStagedZombieGear(ent, {
        stage: snap ? snap.sEff : null,
        diff: snap ? snap.dEff : null,
        isSiege: isSiegeMob,
        role: opts ? opts.siegeRole : null,
        preservePreEquipped: !!(opts && opts.equipment)
      })
    }
    if (isSiegeMob && !(opts && (opts.siegeRole === 'miner' || opts.siegeRole === 'heavy_miner' || opts.siegeRole === 'thrasher_breaker')) && (ent instanceof Mob) && IA.applyNativeAxeMinerAI) {
      IA.applyNativeAxeMinerAI(ent, true, snap ? snap.sEff : 1)
    }
    IA.resetZombieScale(ent)

    if (isSiegeMob && level.server) {
      var sTeam = IA.getOrCreateSiegeTeam(level.server)
      if (sTeam) {
        try {
          level.server.getScoreboard().addPlayerToTeam(ent.getStringUUID(), sTeam)
        } catch (e) {}
      }
    }
    if (isSiegeMob && (ent instanceof Mob) && IA.prepareSiegeMobPostSpawn) {
      IA.prepareSiegeMobPostSpawn(level, ent, opts)
    }

    var uuidStr = String(ent.uuid)
    IA.activeMobs[uuidStr] = {
      encounterId: opts ? opts.encounterId : 'manual',
      wave: opts ? (opts.wave || 1) : 1,
      isBoss: !!(opts && opts.isBoss),
      teamId: opts ? (opts.teamId || null) : null,
      siegeRole: opts ? (opts.siegeRole || null) : null,
      spawnTick: level.server.tickCount,
      dim: String(level.dimension),
      x: x,
      y: cy,
      z: z
    }
    return ent
  }

  IA.queueOrSpawnMob = function (level, entityId, x, y, z, opts) {
    if (!IA.entityExists(entityId)) return null
    if (IA.getActiveMobCount() < IA.MAX_ENCOUNTER_ENTITIES) {
      return IA.spawnMobImmediate(level, entityId, x, y, z, opts)
    }
    IA.spawnQueue.push({
      dim: String(level.dimension),
      entityId: entityId,
      x: x,
      y: IA.clampY(y),
      z: z,
      opts: opts || {}
    })
    return null
  }

  IA.drainSpawnQueue = function (server) {
    while (IA.spawnQueue.length > 0 && IA.getActiveMobCount() < IA.MAX_ENCOUNTER_ENTITIES) {
      var item = IA.spawnQueue.shift()
      var lvl = server.getLevel(item.dim)
      if (lvl) {
        IA.spawnMobImmediate(lvl, item.entityId, item.x, item.y, item.z, item.opts)
      }
    }
  }

  IA.clearEncounterMobs = function (server, encounterId) {
    var toRemove = []
    var keys = Object.keys(IA.activeMobs)
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i]
      if (!encounterId || IA.activeMobs[k].encounterId === encounterId) {
        toRemove.push(k)
      }
    }
    var levels = server.getAllLevels()
    levels.forEach(function (lvl) {
      var toDiscard = []
      var allEnts = lvl.getAllEntities()
      allEnts.forEach(function (ent) {
        if (ent && ent.tags && ent.tags.contains('ia_encounter_mob')) {
          if (!encounterId || ent.tags.contains('ia_enc_' + encounterId)) {
            toDiscard.push(ent)
          }
        }
      })
      for (var d = 0; d < toDiscard.length; d++) {
        IA.removeFromSiegeTeam(server, String(toDiscard[d].uuid))
        toDiscard[d].discard()
      }
    })
    for (var j = 0; j < toRemove.length; j++) {
      IA.removeFromSiegeTeam(server, toRemove[j])
      delete IA.activeMobs[toRemove[j]]
    }
    IA.spawnQueue = IA.spawnQueue.filter(function (q) {
      return encounterId && q.opts && q.opts.encounterId !== encounterId
    })
  }

  IA.schedulePostEncounterCleanup = function (level, x, y, z, radius) {
    IA.cleanupTasks.push({
      tick: level.server.tickCount + 2400, // 2 minutes post-encounter
      dim: String(level.dimension),
      x: x,
      y: y,
      z: z,
      radius: radius || 96
    })
  }

  IA.runCleanupSweep = function (level, x, y, z, radius) {
    var r = radius || 96
    var box = new AABB(x - r, Math.max(-176, y - 64), z - r, x + r, Math.min(576, y + 64), z + r)
    var ents = level.getEntities(null, box)
    var removed = 0
    for (var i = 0; i < ents.size(); i++) {
      var e = ents.get(i)
      if (!e) continue
      var t = String(e.type)
      if (t === 'minecraft:arrow' || t === 'minecraft:spectral_arrow' || t.indexOf('bullet') !== -1 || t.indexOf('casing') !== -1 || (t === 'minecraft:item' && e.age > 200)) {
        e.discard()
        removed++
      }
    }
    return removed
  }

  IA.scheduleDelay = function (server, delayTicks, fn) {
    IA.scheduledTasks.push({
      tick: server.tickCount + Math.max(1, delayTicks),
      fn: fn
    })
  }

  IA.createRaidBar = function (title, colorStr, overlayStr) {
    var color = BossBarColor.RED
    if (colorStr === 'YELLOW') color = BossBarColor.YELLOW
    else if (colorStr === 'BLUE') color = BossBarColor.BLUE
    else if (colorStr === 'GREEN') color = BossBarColor.GREEN
    else if (colorStr === 'PURPLE') color = BossBarColor.PURPLE
    else if (colorStr === 'WHITE') color = BossBarColor.WHITE

    var overlay = BossBarOverlay.NOTCHED_10
    if (overlayStr === 'PROGRESS') overlay = BossBarOverlay.PROGRESS
    else if (overlayStr === 'NOTCHED_6') overlay = BossBarOverlay.NOTCHED_6
    else if (overlayStr === 'NOTCHED_12') overlay = BossBarOverlay.NOTCHED_12
    else if (overlayStr === 'NOTCHED_20') overlay = BossBarOverlay.NOTCHED_20

    var bar = new ServerBossEvent(Component.literal(String(title)), color, overlay)
    bar.setProgress(1.0)
    bar.setVisible(true)
    return bar
  }

  IA.updateRaidBar = function (bar, title, progress, level, x, z, radius, colorStr, alwaysPlayers) {
    if (!bar || !level) return
    var safeProg = Number(progress)
    if (!isFinite(safeProg)) safeProg = 0.0
    safeProg = Math.max(0.0, Math.min(1.0, safeProg))

    bar.setName(Component.literal(String(title)))
    bar.setProgress(safeProg)
    bar.setVisible(true)
    if (colorStr) {
      if (colorStr === 'RED') bar.setColor(BossBarColor.RED)
      else if (colorStr === 'YELLOW') bar.setColor(BossBarColor.YELLOW)
      else if (colorStr === 'BLUE') bar.setColor(BossBarColor.BLUE)
      else if (colorStr === 'GREEN') bar.setColor(BossBarColor.GREEN)
      else if (colorStr === 'PURPLE') bar.setColor(BossBarColor.PURPLE)
    }

    var alwaysSet = {}
    if (alwaysPlayers && alwaysPlayers.length) {
      for (var a = 0; a < alwaysPlayers.length; a++) {
        if (alwaysPlayers[a]) alwaysSet[String(alwaysPlayers[a].uuid)] = true
      }
    }

    var r = radius || 160
    var rSq = r * r
    var targetDim = String(level.dimension)
    var allPlayers = level.server.playerList.players
    for (var i = 0; i < allPlayers.size(); i++) {
      var p = allPlayers.get(i)
      var sameDim = String(p.level.dimension) === targetDim
      var forceShow = !!alwaysSet[String(p.uuid)]
      var inRange = sameDim && (forceShow || (((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)) <= rSq))
      if (inRange) bar.addPlayer(p)
      else bar.removePlayer(p)
    }
  }

  IA.destroyRaidBar = function (bar) {
    if (!bar) return
    try {
      bar.setVisible(false)
      bar.removeAllPlayers()
    } catch (e) {
      IA.logError('destroyRaidBar', e)
    }
  }

  // --- Global Baseline Mob Buffs & Regional Zombie Traits ---

  // --- Born in Chaos Sun-Burn Override (protects Sunscreen/helmeted/siege mobs while preserving real fire) ---
  var BORN_IN_CHAOS_SUNSCREEN_MOBS = new Set([
    'born_in_chaos_v1:decaying_zombie',
    'born_in_chaos_v1:decaying_zombie_not_despawn',
    'born_in_chaos_v1:zombie_bruiser',
    'born_in_chaos_v1:zombie_clown',
    'born_in_chaos_v1:zombie_clown_not_despawn',
    'born_in_chaos_v1:barrel_zombie',
    'born_in_chaos_v1:door_knight',
    'born_in_chaos_v1:door_knight_not_despawn',
    'born_in_chaos_v1:fallen_chaos_knight',
    'born_in_chaos_v1:zombie_fisherman',
    'born_in_chaos_v1:pumpkin_bruiser',
    'born_in_chaos_v1:mr_pumpkin',
    'born_in_chaos_v1:senor_pumpkin'
  ])
  var bicSunMobs = {}
  var bicRealFireUntil = {}

  function isBornInChaosSunProtected(entity) {
    if (!entity) return false
    var typeId = String(entity.type)
    if (!typeId.startsWith('born_in_chaos_v1:')) return false
    if (BORN_IN_CHAOS_SUNSCREEN_MOBS.has(typeId)) return true
    if (entity.tags && entity.tags.contains('ia_siege_mob')) return true
    if ((entity instanceof Mob) && !entity.getItemBySlot(EquipmentSlot.HEAD).isEmpty()) return true
    return false
  }

  EntityEvents.spawned(function (event) {
    var entity = event.entity
    if (!entity || entity.level.clientSide) return
    var typeId = String(entity.type)

    // Hard world-height ceiling rule
    if (entity.y > 576 && !entity.isPlayer()) {
      event.cancel()
      return
    }

    // Auto-adopt hostile summons/splits spawned inside an active Fort Siege
    if (IA.activeSiegeNight && (entity instanceof Mob) && !entity.isPlayer() && IA.isHostileEntity(entity)) {
      var hasSiegeTag = entity.tags && entity.tags.contains('ia_siege_mob')
      var isAnchor = entity.tags && entity.tags.contains('ia_fort_core_anchor')
      if (!hasSiegeTag && !isAnchor) {
        var nearSiege = IA.findNearestActiveSiegeFort(entity.level, entity.x, entity.z, 84)
        if (nearSiege) {
          entity.addTag('ia_siege_mob')
          entity.addTag('ia_encounter_mob')
          entity.addTag('ia_enc_siege_summon_' + nearSiege.teamId)
          entity.addTag('ia_siege_team_' + nearSiege.teamId)
          entity.addTag('ia_siege_summon')
          var allEqSlots = [
            EquipmentSlot.MAINHAND, EquipmentSlot.OFFHAND,
            EquipmentSlot.HEAD, EquipmentSlot.CHEST,
            EquipmentSlot.LEGS, EquipmentSlot.FEET
          ]
          for (var eqs = 0; eqs < allEqSlots.length; eqs++) {
            try { entity.setDropChance(allEqSlots[eqs], 0.0) } catch (eDrop) {}
          }
          if (entity.level.server) {
            var sTeamAdd = IA.getOrCreateSiegeTeam(entity.level.server)
            if (sTeamAdd) {
              try { entity.level.server.getScoreboard().addPlayerToTeam(entity.getStringUUID(), sTeamAdd) } catch (eTm) {}
            }
          }
          var sUuid = String(entity.uuid)
          if (!IA.activeMobs[sUuid]) {
            IA.activeMobs[sUuid] = {
              encounterId: 'siege_summon_' + nearSiege.teamId,
              wave: 1,
              isBoss: false,
              teamId: nearSiege.teamId,
              siegeRole: null,
              isSummon: true,
              spawnTick: entity.level.server ? entity.level.server.tickCount : 0,
              dim: String(entity.level.dimension),
              x: entity.x,
              y: entity.y,
              z: entity.z
            }
          }
        }
      }
    }

    if (typeId.startsWith('born_in_chaos_v1:') && (entity instanceof Mob)) {
      bicSunMobs[String(entity.uuid)] = entity
    }

    if (entity.tags && entity.tags.contains('ia_buffed')) return

    if (typeId.startsWith('rottencreatures:')) {
      if (typeId === 'rottencreatures:immortal') {
        IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_base_hp', 170.0, 'addition')
      } else {
        IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_base_hp', 0.40, 'multiply_base')
      }
      entity.addTag('ia_buffed')
    } else if (typeId.startsWith('cataclysm:')) {
      IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_base_hp', 0.30, 'multiply_base')
      IA.addAttrMod(entity, ATTR_KNOCKBACK_RES, 'ia_base_kb', 0.40, 'addition')
      entity.addTag('ia_buffed')
    } else if (typeId.startsWith('alexscaves:')) {
      IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_base_hp', 0.30, 'multiply_base')
      IA.addAttrMod(entity, ATTR_FOLLOW_RANGE, 'ia_base_aggro', 12.0, 'addition')
      entity.addTag('ia_buffed')
    } else if (typeId === 'hybrid_aquatic:great_white_shark' || typeId === 'hybrid_aquatic:hammerhead_shark' || typeId === 'hybrid_aquatic:bull_shark' || typeId === 'hybrid_aquatic:tiger_shark' || typeId === 'hybrid_aquatic:orca') {
      IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_base_hp', 1.75, 'multiply_base')
      entity.addTag('ia_buffed')
    } else if (typeId === 'minecraft:zombie' || typeId === 'minecraft:husk' || typeId === 'minecraft:drowned') {
      IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_base_hp', 0.25, 'multiply_base')
      IA.addAttrMod(entity, ATTR_ATTACK_DAMAGE, 'ia_base_dmg', 1.0, 'addition')

      // Regional traits
      var level = entity.level
      var pos = entity.blockPosition()
      try {
        var isNight = !level.isDay()
        if (IA.biomeInTag(level, pos, 'archipelago:island_biomes') && isNight) {
          IA.addAttrMod(entity, ATTR_MOVEMENT_SPEED, 'ia_reg_spd', 0.15, 'multiply_base')
        } else if (IA.biomeInTag(level, pos, 'archipelago:hot_south_biomes')) {
          entity.addTag('ia_trait_hot')
        } else if (IA.biomeInTag(level, pos, 'archipelago:cold_north_biomes')) {
          IA.addAttrMod(entity, ATTR_KNOCKBACK_RES, 'ia_reg_kb', 0.25, 'addition')
          IA.addAttrMod(entity, ATTR_MOVEMENT_SPEED, 'ia_reg_spd', -0.10, 'multiply_base')
          entity.addTag('ia_trait_cold')
        } else if (IA.biomeInTag(level, pos, 'archipelago:mountain_rich_biomes')) {
          IA.addAttrMod(entity, ATTR_KNOCKBACK_RES, 'ia_reg_kb', 0.25, 'addition')
          IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_reg_hp', 0.15, 'multiply_base')
          IA.addAttrMod(entity, ATTR_ATTACK_DAMAGE, 'ia_reg_dmg', 1.0, 'addition')
        }
      } catch (e) {}
      if (entity.y < 0) {
        IA.addAttrMod(entity, ATTR_ARMOR, 'ia_deep_arm', 0.20, 'multiply_base')
        IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_deep_hp', 0.10, 'multiply_base')
        IA.addAttrMod(entity, ATTR_ATTACK_DAMAGE, 'ia_deep_dmg', 1.0, 'addition')
      }
      entity.addTag('ia_buffed')
    }

    // Wild hostile mob Difficulty scaling (single-source KubeJS scaling; Improved Mobs ATTRIBUTES disabled)
    if ((entity instanceof Mob) && IA.isHostileEntity(entity) && !entity.tags.contains('ia_encounter_mob') && !entity.tags.contains('ia_diff_scaled')) {
      entity.addTag('ia_diff_scaled')
      try {
        var pls = entity.level.players
        var sumD = 0.0
        var pCount = 0
        var rSq = 128 * 128
        for (var pi = 0; pi < pls.size(); pi++) {
          var pl = pls.get(pi)
          if (!pl || pl.isSpectator()) continue
          var pdx = pl.x - entity.x
          var pdz = pl.z - entity.z
          if ((pdx * pdx + pdz * pdz) <= rSq && IA.getPlayerData) {
            sumD += IA.getPlayerData(pl).diff
            pCount++
          }
        }
        var dEff = pCount > 0 ? (sumD / pCount) : 0.0
        if (dEff > 0) {
          IA.addAttrMod(entity, ATTR_MAX_HEALTH, 'ia_wild_hp', dEff * 0.008, 'multiply_base')
          IA.addAttrMod(entity, ATTR_ATTACK_DAMAGE, 'ia_wild_dmg', dEff * 0.004, 'multiply_base')
          var bonusArm = Math.min(12, Math.floor(dEff / 20))
          if (bonusArm > 0) IA.addAttrMod(entity, ATTR_ARMOR, 'ia_wild_armor', bonusArm, 'addition')
        }
      } catch (eWild) {}
    }
  })

  function capDoorKnightResistance(entity) {
    if (!entity) return
    var typeId = String(entity.type)
    if (typeId !== 'born_in_chaos_v1:door_knight' && typeId !== 'born_in_chaos_v1:door_knight_not_despawn') return
    try {
      var res = entity.getEffect(MobEffects.DAMAGE_RESISTANCE)
      if (res && res.getAmplifier() >= 1) {
        entity.removeEffect(MobEffects.DAMAGE_RESISTANCE)
        entity.addEffect(new MobEffectInstance(MobEffects.DAMAGE_RESISTANCE, 20, 0, false, false))
      }
    } catch (e) {}
  }

  // Siege mob zero drops (items + XP + direct mod death-spawn interception) & no infighting
  var recentSiegeDeaths = []
  var recentPlayerDeaths = []
  var recentPlayerBlockBreaks = []

  function pruneRecent(arr, now) {
    if (arr.length === 0) return
    var kept = []
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].expireTick > now) kept.push(arr[i])
    }
    arr.length = 0
    for (var j = 0; j < kept.length; j++) arr.push(kept[j])
  }

  function hasRecentNear(arr, dimStr, x, y, z, radius, now) {
    if (arr.length === 0) return false
    var rSq = radius * radius
    for (var i = arr.length - 1; i >= 0; i--) {
      var rec = arr[i]
      if (rec.expireTick <= now || rec.dim !== dimStr) continue
      var dx = x - rec.x
      var dy = y - rec.y
      var dz = z - rec.z
      if ((dx * dx + dy * dy + dz * dz) <= rSq) return true
    }
    return false
  }

  try {
    NativeEvents.onEvent(EventPriority.HIGHEST, 'net.neoforged.neoforge.event.entity.living.LivingDeathEvent', function (event) {
      IA.safeCall('00_core:livingDeathTrack', function () {
        var ent = event.getEntity()
        if (!ent || ent.level.clientSide || !ent.level.server) return
        var now = ent.level.server.tickCount
        var dimStr = String(ent.level.dimension)
        if (ent.isPlayer()) {
          recentPlayerDeaths.push({ dim: dimStr, x: ent.x, y: ent.y, z: ent.z, expireTick: now + 20 })
        } else if (IA.isSiegeDropSuppressedEntity(ent)) {
          recentSiegeDeaths.push({ dim: dimStr, x: ent.x, y: ent.y, z: ent.z, expireTick: now + 60 })
        }
      })
    })
  } catch (e) {
    IA.logError('00_core:LivingDeathTrackHook', e)
  }

  BlockEvents.broken(function (event) {
    if (!IA.activeSiegeNight || event.level.clientSide || !event.player) return
    var srv = event.level.server
    if (!srv) return
    var pos = event.block.pos
    recentPlayerBlockBreaks.push({
      dim: String(event.level.dimension),
      x: pos.x + 0.5,
      y: pos.y + 0.5,
      z: pos.z + 0.5,
      expireTick: srv.tickCount + 5
    })
  })

  try {
    NativeEvents.onEvent(EventPriority.LOWEST, 'net.neoforged.neoforge.event.entity.living.LivingDropsEvent', function (event) {
      IA.safeCall('00_core:livingDrops', function () {
        var ent = event.getEntity()
        if (!ent || ent.level.clientSide) return
        if (IA.isSiegeDropSuppressedEntity(ent)) {
          event.getDrops().clear()
          event.setCanceled(true)
        }
      })
    })
  } catch (e) {
    IA.logError('00_core:LivingDropsHook', e)
  }

  try {
    NativeEvents.onEvent(EventPriority.LOWEST, 'net.neoforged.neoforge.event.entity.living.LivingExperienceDropEvent', function (event) {
      IA.safeCall('00_core:livingXpDrops', function () {
        var ent = event.getEntity()
        if (!ent || ent.level.clientSide) return
        if (IA.isSiegeDropSuppressedEntity(ent)) {
          event.setDroppedExperience(0)
          event.setCanceled(true)
        }
      })
    })
  } catch (e) {
    IA.logError('00_core:LivingXpDropsHook', e)
  }

  EntityEvents.spawned('minecraft:item', function (event) {
    if (recentSiegeDeaths.length === 0) return
    var ent = event.entity
    if (!ent || ent.level.clientSide || !ent.level.server) return
    try {
      if (ent.getOwner && ent.getOwner() != null) return
    } catch (e) {}
    var now = ent.level.server.tickCount
    var dimStr = String(ent.level.dimension)
    if (hasRecentNear(recentSiegeDeaths, dimStr, ent.x, ent.y, ent.z, 3.0, now)) {
      if (hasRecentNear(recentPlayerDeaths, dimStr, ent.x, ent.y, ent.z, 3.0, now)) return
      if (hasRecentNear(recentPlayerBlockBreaks, dimStr, ent.x, ent.y, ent.z, 1.8, now)) return
      event.cancel()
    }
  })

  EntityEvents.spawned('minecraft:experience_orb', function (event) {
    if (recentSiegeDeaths.length === 0) return
    var ent = event.entity
    if (!ent || ent.level.clientSide || !ent.level.server) return
    var now = ent.level.server.tickCount
    var dimStr = String(ent.level.dimension)
    if (hasRecentNear(recentSiegeDeaths, dimStr, ent.x, ent.y, ent.z, 3.0, now)) {
      if (hasRecentNear(recentPlayerDeaths, dimStr, ent.x, ent.y, ent.z, 3.0, now)) return
      event.cancel()
    }
  })

  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent', function (event) {
      IA.safeCall('00_core:changeTarget', function () {
        var ent = event.getEntity()
        if (!ent || ent.level.clientSide) return
        if (ent.tags && ent.tags.contains('ia_siege_mob')) {
          var newTarget = event.getNewAboutToBeSetTarget()
          if (newTarget != null && newTarget.tags && (newTarget.tags.contains('ia_siege_mob') || newTarget.tags.contains('ia_encounter_mob'))) {
            event.setNewAboutToBeSetTarget(null)
            event.setCanceled(true)
          }
        }
      })
    })
  } catch (e) {
    IA.logError('00_core:LivingChangeTargetHook', e)
  }

  // Ranged/bullet resistance & regional hit traits (KubeJS 2101 EntityEvents.beforeHurt)
  EntityEvents.beforeHurt(function (event) {
    var shouldCancel = false
    IA.safeCall('00_core:beforeHurt', function () {
      var entity = event.getEntity()
      if (!entity || entity.level.clientSide) return
      var source = event.getSource()
      var imm = source ? source.getImmediate() : null
      var act = source ? source.getActual() : null

      if (entity.tags && entity.tags.contains('ia_siege_mob')) {
        if ((act && act.tags && (act.tags.contains('ia_siege_mob') || act.tags.contains('ia_siege_objective'))) ||
            (imm && imm.tags && (imm.tags.contains('ia_siege_mob') || imm.tags.contains('ia_siege_objective')))) {
          shouldCancel = true
          if (act instanceof Mob && act.getTarget() === entity) {
            act.setTarget(null)
          }
          return
        }
      }
      if (entity.tags && entity.tags.contains('ia_siege_objective')) {
        if ((act && act.tags && (act.tags.contains('ia_siege_mob') || act.tags.contains('ia_siege_objective'))) ||
            (imm && imm.tags && (imm.tags.contains('ia_siege_mob') || imm.tags.contains('ia_siege_objective')))) {
          shouldCancel = true
          return
        }
      }

      capDoorKnightResistance(entity)
      var typeId = String(entity.type)
      var dmg = event.getDamage()
      var dmgType = source ? String(source.getType()) : ''

      if (typeId.startsWith('born_in_chaos_v1:')) {
        var msgId = source && source.getMsgId ? String(source.getMsgId()) : ''
        var nowTick = entity.level.server ? entity.level.server.tickCount : 0
        var eUuid = String(entity.uuid)
        if (msgId === 'inFire' || msgId === 'lava' || msgId === 'hotFloor' || msgId === 'campfire' || msgId === 'fireball' || msgId === 'unattributedFireball') {
          bicRealFireUntil[eUuid] = nowTick + 200
        } else if (msgId === 'onFire' && isBornInChaosSunProtected(entity)) {
          bicSunMobs[eUuid] = entity
          if (nowTick > (bicRealFireUntil[eUuid] || 0) && !entity.isInLava()) {
            entity.clearFire()
            shouldCancel = true
            return
          }
        }
      }

      // Ranged resistances (avoid non-existent source.isIndirect() in 1.21.1)
      var isIndirectProj = (imm != null && imm !== act)
      var isProjectile = source && (dmgType.indexOf('arrow') !== -1 || dmgType.indexOf('bullet') !== -1 || dmgType.indexOf('tacz') !== -1 || isIndirectProj)
      if (isProjectile) {
        if (entity.tags && entity.tags.contains('ia_siege_heavy_miner') && typeId !== 'born_in_chaos_v1:skeleton_thrasher') {
          event.setDamage(event.getDamage() * 0.70)
          dmg = event.getDamage()
        }
        if (typeId === 'rottencreatures:immortal') {
          event.setDamage(dmg * 0.75)
        } else if (typeId.startsWith('rottencreatures:')) {
          event.setDamage(dmg * 0.80)
        } else if (typeId === 'born_in_chaos_v1:fallen_chaos_knight' || typeId === 'born_in_chaos_v1:skeleton_thrasher') {
          event.setDamage(dmg * 0.50)
        } else if (typeId === 'born_in_chaos_v1:dark_vortex' || typeId === 'born_in_chaos_v1:restless_spirit') {
          event.setDamage(dmg * 0.40)
        }
      }

      if (entity.tags && entity.tags.contains('ia_trait_cold') && isProjectile) {
        event.setDamage(event.getDamage() * 0.75)
      }
      if (entity.tags && entity.tags.contains('ia_trait_hot') && dmgType.indexOf('fire') !== -1) {
        event.setDamage(event.getDamage() * 0.50)
      }

      // Attacker traits (Cold zombies apply Slowness I 6s, Sharks extend Bleeding)
      var attacker = act
      if (attacker && entity.isPlayer()) {
        if (attacker.tags && attacker.tags.contains('ia_trait_cold')) {
          entity.potionEffects.add('minecraft:slowness', 120, 0, false, true)
        }
        var atkType = String(attacker.type)
        if (atkType.indexOf('shark') !== -1 || atkType === 'hybrid_aquatic:orca') {
          entity.potionEffects.add('apothic_attributes:bleeding', 140, 0, false, true)
        }
      }
    })
    if (shouldCancel) event.cancel()
  })

  EntityEvents.afterHurt(function (event) {
    IA.safeCall('00_core:afterHurt', function () {
      var entity = event.getEntity()
      if (!entity || entity.level.clientSide) return
      capDoorKnightResistance(entity)
      if (String(entity.type).startsWith('born_in_chaos_v1:')) {
        var src = event.getSource()
        if (src && src.getActual() != null && entity.isOnFire()) {
          var nowTick = entity.level.server ? entity.level.server.tickCount : 0
          bicRealFireUntil[String(entity.uuid)] = nowTick + 200
        }
      }
    })
  })

  // Disable natural non-siege hostile spawns during active siege nights
  EntityEvents.checkSpawn(function (event) {
    if (!IA.activeSiegeNight) return
    var entity = event.entity
    if (!entity || entity.level.clientSide) return
    if (entity.tags && (entity.tags.contains('ia_encounter_mob') || entity.tags.contains('ia_siege_mob'))) return
    if (!IA.isHostileEntity(entity)) return
    var spawnType = event.type ? String(event.type) : ''
    if (spawnType === '' || spawnType === 'NATURAL' || spawnType === 'CHUNK_GENERATION' || spawnType === 'PATROL' || spawnType === 'REINFORCEMENT') {
      event.cancel()
    }
  })

  EntityEvents.death(function (event) {
    var ent = event.entity
    if (!ent || ent.level.clientSide) return
    var uuidStr = String(ent.uuid)
    delete bicSunMobs[uuidStr]
    delete bicRealFireUntil[uuidStr]
    if (IA.activeMobs[uuidStr]) {
      IA.removeFromSiegeTeam(ent.level.server, uuidStr)
      delete IA.activeMobs[uuidStr]
      IA.drainSpawnQueue(ent.level.server)
    }
  })

  ServerEvents.tick(function (event) {
    var server = event.server
    IA.server = server
    var now = server.tickCount

    IA.safeCall('00_core:bic_sun', function () {
      var ow = server.overworld()
      if (ow && ow.isDay() && !ow.isRaining() && !ow.isThundering()) {
        var bKeys = Object.keys(bicSunMobs)
        for (var bi = 0; bi < bKeys.length; bi++) {
          var bu = bKeys[bi]
          var bEnt = bicSunMobs[bu]
          if (!bEnt || !bEnt.isAlive()) {
            delete bicSunMobs[bu]
            continue
          }
          if (bEnt.isOnFire() && isBornInChaosSunProtected(bEnt) && now > (bicRealFireUntil[bu] || 0) && !bEnt.isInLava()) {
            bEnt.clearFire()
          }
        }
      }
      if (now % 100 === 0) {
        var pKeys = Object.keys(bicSunMobs)
        for (var pi = 0; pi < pKeys.length; pi++) {
          var pu = pKeys[pi]
          var pEnt = bicSunMobs[pu]
          if (!pEnt || !pEnt.isAlive()) delete bicSunMobs[pu]
        }
        var fKeys = Object.keys(bicRealFireUntil)
        for (var fi = 0; fi < fKeys.length; fi++) {
          if (now > bicRealFireUntil[fKeys[fi]]) delete bicRealFireUntil[fKeys[fi]]
        }
      }
    })

    if (now % 20 === 0) {
      pruneRecent(recentSiegeDeaths, now)
      pruneRecent(recentPlayerDeaths, now)
      pruneRecent(recentPlayerBlockBreaks, now)
      IA.safeCall('00_core:prune_mobs', function () {
        var levels = server.getAllLevels()
        var aliveSet = {}
        levels.forEach(function (lvl) {
          var dimStr = String(lvl.dimension)
          var keys = Object.keys(IA.activeMobs)
          for (var i = 0; i < keys.length; i++) {
            var k = keys[i]
            var mInfo = IA.activeMobs[k]
            if (mInfo.dim === dimStr) {
              var e = IA.getEntityByUuid(lvl, k)
              if (e && e.isAlive()) {
                aliveSet[k] = true
                mInfo.x = e.x
                mInfo.y = e.y
                mInfo.z = e.z
              }
            }
          }
        })
        var allKeys = Object.keys(IA.activeMobs)
        for (var j = 0; j < allKeys.length; j++) {
          var id = allKeys[j]
          if (!aliveSet[id] && (now - IA.activeMobs[id].spawnTick) > 60) {
            var deadInfo = IA.activeMobs[id]
            var dLvl = server.getLevel(deadInfo.dim)
            if (dLvl && !dLvl.hasChunk(Math.floor(deadInfo.x) >> 4, Math.floor(deadInfo.z) >> 4)) {
              continue
            }
            IA.removeFromSiegeTeam(server, id)
            delete IA.activeMobs[id]
          }
        }
        IA.drainSpawnQueue(server)
      })
    }

    // Post-encounter cleanup tasks
    if (IA.cleanupTasks.length > 0 && now % 20 === 0) {
      IA.safeCall('00_core:cleanup', function () {
        var remainingCleanup = []
        for (var c = 0; c < IA.cleanupTasks.length; c++) {
          var task = IA.cleanupTasks[c]
          if (now >= task.tick) {
            var lvl = server.getLevel(task.dim)
            if (lvl) IA.runCleanupSweep(lvl, task.x, task.y, task.z, task.radius)
          } else {
            remainingCleanup.push(task)
          }
        }
        IA.cleanupTasks = remainingCleanup
      })
    }

    // Scheduled delay tasks
    if (IA.scheduledTasks.length > 0) {
      IA.safeCall('00_core:scheduled_tasks', function () {
        var remainingTasks = []
        for (var s = 0; s < IA.scheduledTasks.length; s++) {
          var st = IA.scheduledTasks[s]
          if (now >= st.tick) {
            try { st.fn() } catch (err) { IA.logError('scheduledTask', err) }
          } else {
            remainingTasks.push(st)
          }
        }
        IA.scheduledTasks = remainingTasks
      })
    }
  })

  // Disable Born in Chaos seasonal/Christmas mob gear & events on world load
  ServerEvents.loaded(function (event) {
    IA.safeCall('00_core:disableSeasonalEvents', function () {
      var srv = event.server
      srv.runCommandSilent('gamerule seasonalEvents false')
      srv.runCommandSilent('gamerule chillingHorrorEvent false')
      srv.runCommandSilent('gamerule halloweenEvent false')
      srv.runCommandSilent('gamerule chaoticSpringEvent false')
      srv.runCommandSilent('gamerule krampusSpawn false')
    })
  })
})()
