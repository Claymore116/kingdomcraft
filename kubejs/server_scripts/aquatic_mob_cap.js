// Industrial Archipelago — Aquatic Mob Density Cap
// Prevents Hybrid Aquatic's 10 extra spawn categories + vanilla fish from flooding oceans
// with 80-150+ concurrent underwater mobs around each player.

;(function () {
  var MAX_AQUATIC_NEARBY = 24
  var CHECK_RADIUS = 96.0
  var CACHE_TICKS = 40

  var VANILLA_AQUATIC = {
    'minecraft:cod': true,
    'minecraft:salmon': true,
    'minecraft:tropical_fish': true,
    'minecraft:pufferfish': true,
    'minecraft:squid': true,
    'minecraft:glow_squid': true,
    'minecraft:dolphin': true,
    'minecraft:axolotl': true,
    'minecraft:turtle': true
  }

  var AC_PASSIVE_AQUATIC = {
    'alexscaves:lanternfish': true,
    'alexscaves:sea_pig': true,
    'alexscaves:tripodfish': true,
    'alexscaves:gossamer_worm': true
  }

  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var regionCache = new Map()

  function isCappedAquatic(typeId) {
    if (typeId.startsWith('hybrid_aquatic:')) return true
    if (VANILLA_AQUATIC[typeId]) return true
    if (AC_PASSIVE_AQUATIC[typeId]) return true
    return false
  }

  EntityEvents.spawned(function (event) {
    var entity = event.entity
    if (!entity || entity.level.clientSide) return

    var typeId = String(entity.type)
    if (!isCappedAquatic(typeId)) return
    if (entity.hasCustomName()) return

    var level = entity.level
    var now = level.server ? level.server.tickCount : 0
    var rx = Math.floor(entity.x / 64)
    var rz = Math.floor(entity.z / 64)
    var key = String(level.dimension) + ':' + rx + ',' + rz

    var entry = regionCache.get(key)
    var count = 0
    if (entry && (now - entry.tick) < CACHE_TICKS) {
      count = entry.count
    } else {
      var box = new AABB(
        entity.x - CHECK_RADIUS, Math.max(-176, entity.y - 64), entity.z - CHECK_RADIUS,
        entity.x + CHECK_RADIUS, Math.min(128, entity.y + 64), entity.z + CHECK_RADIUS
      )
      var list = level.getEntities(entity, box)
      for (var i = 0; i < list.size(); i++) {
        var other = list.get(i)
        if (other && isCappedAquatic(String(other.type))) {
          count++
        }
      }
      regionCache.set(key, { tick: now, count: count })
      if (regionCache.size > 256) {
        regionCache.clear()
      }
    }

    if (count >= MAX_AQUATIC_NEARBY) {
      event.cancel()
    } else if (entry) {
      entry.count = count + 1
    }
  })
})()
