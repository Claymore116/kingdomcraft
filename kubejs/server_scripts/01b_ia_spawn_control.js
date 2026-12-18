// priority: 875
// Industrial Archipelago — Stage-Gated & Low-Density Natural Nighttime Mob Spawns

;(function () {
  var IA = global.IA
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var Monster = Java.loadClass('net.minecraft.world.entity.monster.Monster')
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  var PickaxeItem = Java.loadClass('net.minecraft.world.item.PickaxeItem')

  var FORBIDDEN_MOB_ITEMS = new Set([
    'minecraft:ender_pearl',
    'minecraft:snowball',
    'minecraft:splash_potion',
    'minecraft:fishing_rod',
    'supplementaries:bomb',
    'supplementaries:bomb_blue',
    'minecraft:enchanted_book',
    'minecraft:lava_bucket'
  ])
  var NO_EQUIPMENT_MOBS = new Set([
    'born_in_chaos_v1:corpse_fly',
    'born_in_chaos_v1:maggot',
    'born_in_chaos_v1:bloody_gadfly',
    'born_in_chaos_v1:swarmer',
    'born_in_chaos_v1:dread_hound',
    'born_in_chaos_v1:dread_hound_not_despawn',
    'born_in_chaos_v1:dire_hound_leader',
    'born_in_chaos_v1:baby_spider',
    'born_in_chaos_v1:mother_spider',
    'born_in_chaos_v1:corpse_fish',
    'born_in_chaos_v1:glutton_fish',
    'born_in_chaos_v1:diamond_termite',
    'born_in_chaos_v1:thornshell_crab',
    'born_in_chaos_v1:firelight',
    'born_in_chaos_v1:dark_vortex',
    'born_in_chaos_v1:restless_spirit',
    'born_in_chaos_v1:seared_spirit',
    'born_in_chaos_v1:seared_spirit_not_despawn',
    'born_in_chaos_v1:infernal_spirit',
    'born_in_chaos_v1:spirit_guide',
    'born_in_chaos_v1:spiritof_chaos',
    'rottencreatures:scarab',
    'rottencreatures:flying_scarab',
    'rottencreatures:hunter_wolf',
    'minecraft:spider',
    'minecraft:cave_spider',
    'minecraft:silverfish',
    'minecraft:endermite',
    'minecraft:phantom',
    'minecraft:slime',
    'minecraft:magma_cube'
  ])
  var STAGED_ONLY_ITEMS = new Set([
    'minecraft:wind_charge',
    'minecraft:flint_and_steel'
  ])
  var pendingSanitize = []

  var MAX_AMBIENT_HOSTILES = 10
  var CHECK_RADIUS = 64.0
  var CACHE_TICKS = 30
  var regionCache = new Map()

  var HOSTILE_NAMESPACES = [
    'born_in_chaos_v1:',
    'rottencreatures:',
    'cataclysm:',
    'alexscaves:'
  ]

  // Encounter-only bosses & high-tier entities that must NEVER spawn naturally in the wild Overworld
  var WILD_OVERWORLD_BLACKLIST = new Set([
    'minecraft:creeper',
    'born_in_chaos_v1:lord_pumpkinhead',
    'born_in_chaos_v1:lord_pumpkinhead_head',
    'born_in_chaos_v1:lord_pumpkinhead_withouta_horse',
    'born_in_chaos_v1:lord_the_headless',
    'born_in_chaos_v1:lords_felsteed',
    'cataclysm:the_harbinger',
    'cataclysm:maledictus',
    'cataclysm:ancient_remnant',
    'cataclysm:ancient_ancient_remnant',
    'cataclysm:scylla',
    'cataclysm:the_leviathan',
    'cataclysm:ignis',
    'cataclysm:netherite_monstrosity',
    'cataclysm:ender_guardian',
    'cataclysm:aptrgangr',
    'cataclysm:wadjet',
    'cataclysm:kobolediator',
    'cataclysm:coralssus',
    'cataclysm:amethyst_crab',
    'alexscaves:luxtructosaurus',
    'alexscaves:tremorzilla',
    'alexscaves:magnetron',
    'alexscaves:forsaken',
    'alexscaves:hullbreaker'
  ])

  var MIN_STAGE_BY_MOB = {
    // Stage 1
    'rottencreatures:burned': 1,
    'rottencreatures:frostbitten': 1,
    'rottencreatures:mummy': 1,
    'rottencreatures:swampy': 1,
    'rottencreatures:undead_miner': 1,
    'rottencreatures:zombie_lackey': 1,
    'rottencreatures:skeleton_lackey': 1,
    'born_in_chaos_v1:decaying_zombie': 1,
    'born_in_chaos_v1:decrepit_skeleton': 1,
    'born_in_chaos_v1:baby_skeleton': 1,
    'born_in_chaos_v1:zombie_fisherman': 1,
    'born_in_chaos_v1:skeleton_demoman': 1,
    'born_in_chaos_v1:dread_hound': 1,
    'born_in_chaos_v1:corpse_fly': 1,
    'born_in_chaos_v1:maggot': 1,
    'born_in_chaos_v1:swarmer': 1,
    'born_in_chaos_v1:barrel_zombie': 1,

    // Stage 2
    'rottencreatures:dead_beard': 2,
    'rottencreatures:glacial_hunter': 2,
    'rottencreatures:hunter_wolf': 2,
    'rottencreatures:scarab': 2,
    'rottencreatures:flying_scarab': 2,
    'born_in_chaos_v1:door_knight': 2,
    'born_in_chaos_v1:bonescaller': 2,
    'born_in_chaos_v1:zombie_bruiser': 2,
    'born_in_chaos_v1:bloody_gadfly': 2,
    'born_in_chaos_v1:siamese_skeletons': 2,
    'born_in_chaos_v1:mr_pumpkin': 2,
    'born_in_chaos_v1:pumpkin_dunce': 2,
    'cataclysm:deepling': 2,

    // Stage 3
    'rottencreatures:zap': 3,
    'born_in_chaos_v1:spirit_guide': 3,
    'born_in_chaos_v1:restless_spirit': 3,
    'born_in_chaos_v1:dark_vortex': 3,
    'born_in_chaos_v1:zombie_clown': 3,
    'born_in_chaos_v1:mother_spider': 3,
    'born_in_chaos_v1:dire_hound_leader': 3,
    'born_in_chaos_v1:seared_spirit': 3,
    'born_in_chaos_v1:firelight': 3,
    'born_in_chaos_v1:bone_imp': 3,
    'born_in_chaos_v1:infernal_spirit': 3,

    // Stage 4
    'rottencreatures:immortal': 4,
    'born_in_chaos_v1:fallen_chaos_knight': 4,
    'born_in_chaos_v1:skeleton_thrasher': 4,
    'born_in_chaos_v1:nightmare_stalker': 4,
    'born_in_chaos_v1:lifestealer': 4,
    'born_in_chaos_v1:pumpkin_bruiser': 4,
    'born_in_chaos_v1:pumpkin_spirit': 4,

    // Stage 5+
    'born_in_chaos_v1:missioner': 5,
    'born_in_chaos_v1:missionary_raider': 5,
    'born_in_chaos_v1:supreme_bonescaller': 5,
    'born_in_chaos_v1:scarlet_persecutor': 5,
    'born_in_chaos_v1:sir_pumpkinhead': 5,
    'born_in_chaos_v1:krampus': 5
  }

  var REQUIRED_FLAG_BY_MOB = {
    'cataclysm:deepling': 'flag_reef',
    'cataclysm:deepling_angler': 'flag_reef',
    'cataclysm:deepling_brute': 'flag_reef'
  }

  function isHostileMob(entity, typeId) {
    if (entity instanceof Monster) return true
    for (var i = 0; i < HOSTILE_NAMESPACES.length; i++) {
      if (typeId.startsWith(HOSTILE_NAMESPACES[i])) return true
    }
    return false
  }

  function isModdedHostile(typeId) {
    for (var i = 0; i < HOSTILE_NAMESPACES.length; i++) {
      if (typeId.startsWith(HOSTILE_NAMESPACES[i])) return true
    }
    return false
  }

  EntityEvents.checkSpawn(function (event) {
    var entity = event.entity
    if (!entity || entity.level.clientSide) return
    if (entity.tags && entity.tags.contains('ia_encounter_mob')) return

    var typeId = String(entity.type)
    if (typeId === 'minecraft:creeper') {
      event.cancel()
      return
    }

    var spawnType = event.type ? String(event.type) : ''
    if (spawnType !== 'NATURAL' && spawnType !== 'CHUNK_GENERATION') return

    if (!isHostileMob(entity, typeId)) return

    var level = event.level
    var dim = String(level.dimension)
    if (dim !== 'minecraft:overworld') return

    // Preserve native Alex's Caves mobs inside their own cave biomes
    if (typeId.startsWith('alexscaves:')) {
      try {
        var bOpt = level.getBiome(entity.blockPosition()).unwrapKey()
        if (bOpt.isPresent() && String(bOpt.get().location()).startsWith('alexscaves:')) {
          return
        }
      } catch (e) {
        IA.logError('01b_spawn:alexscavesBiome', e)
      }
    }

    if (WILD_OVERWORLD_BLACKLIST.has(typeId)) {
      event.cancel()
      return
    }

    // Find nearby players within 128 blocks to determine maxStage & flags
    var maxStage = -1
    var partyFlags = {}
    var players = level.players
    var rSq = 128 * 128
    for (var i = 0; i < players.size(); i++) {
      var p = players.get(i)
      if (p.isSpectator()) continue
      var dx = p.x - event.x
      var dz = p.z - event.z
      if ((dx * dx + dz * dz) <= rSq) {
        var pd = IA.getPlayerData(p)
        if (pd.stage > maxStage) maxStage = pd.stage
        for (var f = 0; f < pd.flags.length; f++) {
          partyFlags[pd.flags[f]] = true
        }
      }
    }

    if (maxStage < 0) {
      if (isModdedHostile(typeId)) event.cancel()
      return
    }

    // Stage & Discovery Firewall gating for modded hostiles
    if (isModdedHostile(typeId)) {
      if (maxStage === 0) {
        event.cancel()
        return
      }
      var reqStage = MIN_STAGE_BY_MOB[typeId]
      if (reqStage == null) {
        // Any unlisted modded hostile defaults to Stage 4+
        reqStage = 4
      }
      if (maxStage < reqStage) {
        event.cancel()
        return
      }
      var reqFlag = REQUIRED_FLAG_BY_MOB[typeId]
      if (reqFlag && !partyFlags[reqFlag]) {
        event.cancel()
        return
      }
    }

    // Low ambient nighttime hostile density outside siege nights
    if (!IA.activeSiegeNight) {
      if (Math.random() < 0.50) {
        event.cancel()
        return
      }

      var now = level.server ? level.server.tickCount : 0
      var rx = Math.floor(event.x / 64)
      var rz = Math.floor(event.z / 64)
      var key = dim + ':' + rx + ',' + rz
      var entry = regionCache.get(key)
      var count = 0

      if (entry && (now - entry.tick) < CACHE_TICKS) {
        count = entry.count
      } else {
        var box = new AABB(
          event.x - CHECK_RADIUS, Math.max(-176, event.y - 48), event.z - CHECK_RADIUS,
          event.x + CHECK_RADIUS, Math.min(576, event.y + 48), event.z + CHECK_RADIUS
        )
        var list = level.getEntities(entity, box)
        for (var j = 0; j < list.size(); j++) {
          var other = list.get(j)
          if (other && !other.tags.contains('ia_encounter_mob') && isHostileMob(other, String(other.type))) {
            count++
          }
        }
        entry = { tick: now, count: count }
        regionCache.set(key, entry)
        if (regionCache.size > 256) regionCache.clear()
      }

      if (count >= MAX_AMBIENT_HOSTILES) {
        event.cancel()
      } else {
        entry.count = count + 1
      }
    }
  })

  function sanitizeMobEquipment(entity) {
    if (!entity || entity.level.clientSide || entity.isPlayer() || !(entity instanceof Mob)) return
    if (IA.resetZombieScale) IA.resetZombieScale(entity)
    var typeId = String(entity.type)
    if (NO_EQUIPMENT_MOBS.has(typeId)) {
      var clearAll = [
        EquipmentSlot.MAINHAND, EquipmentSlot.OFFHAND,
        EquipmentSlot.HEAD, EquipmentSlot.CHEST,
        EquipmentSlot.LEGS, EquipmentSlot.FEET
      ]
      for (var c = 0; c < clearAll.length; c++) {
        entity.setItemSlot(clearAll[c], ItemStack.EMPTY)
      }
      try { entity.setCanPickUpLoot(false) } catch (e) {}
      return
    }
    var isBoss = entity.tags && (entity.tags.contains('ia_boss_mob') || entity.tags.contains('ia_garrison_captain'))
    var headStack = entity.getItemBySlot(EquipmentSlot.HEAD)
    if (!isBoss && headStack && !headStack.isEmpty() && String(headStack.id).indexOf('banner') !== -1) {
      entity.setItemSlot(EquipmentSlot.HEAD, ItemStack.EMPTY)
    }
    var isSiege = entity.tags && (entity.tags.contains('ia_siege_mob') || entity.tags.contains('ia_siege_miner'))
    var isBreacher = entity.tags && entity.tags.contains('ia_siege_breacher')
    var hasStagedGear = entity.tags && entity.tags.contains('ia_staged_gear')
    var slots = [EquipmentSlot.MAINHAND, EquipmentSlot.OFFHAND]
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i]
      var stack = entity.getItemBySlot(slot)
      if (!stack || stack.isEmpty()) continue
      var itemId = String(stack.id)
      if (FORBIDDEN_MOB_ITEMS.has(itemId) || (!hasStagedGear && STAGED_ONLY_ITEMS.has(itemId)) || itemId.indexOf('bomb') !== -1 || (itemId === 'minecraft:tnt' && !isBreacher)) {
        entity.setItemSlot(slot, ItemStack.EMPTY)
      } else if (!isSiege && (stack.getItem() instanceof PickaxeItem || itemId.indexOf('pickaxe') !== -1)) {
        entity.setItemSlot(slot, ItemStack.EMPTY)
      }
    }
  }

  EntityEvents.spawned(function (event) {
    var entity = event.entity
    if (!entity || entity.level.clientSide || entity.isPlayer() || !(entity instanceof Mob)) return
    IA.safeCall('01b_spawn:sanitize', function () {
      sanitizeMobEquipment(entity)
      if (pendingSanitize.length < 512) {
        pendingSanitize.push({
          dim: String(entity.level.dimension),
          uuid: String(entity.uuid)
        })
      }
    })
  })

  ServerEvents.tick(function (event) {
    if (pendingSanitize.length === 0) return
    var server = event.server
    var batch = pendingSanitize
    pendingSanitize = []
    IA.safeCall('01b_spawn:sanitizeTick', function () {
      for (var i = 0; i < batch.length; i++) {
        var entry = batch[i]
        var lvl = server.getLevel(entry.dim)
        if (!lvl) continue
        var ent = IA.getEntityByUuid(lvl, entry.uuid)
        if (ent && ent.isAlive()) {
          sanitizeMobEquipment(ent)
        }
      }
    })
  })
})()
