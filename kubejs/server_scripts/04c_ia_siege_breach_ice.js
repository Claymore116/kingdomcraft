// priority: 740
// Industrial Archipelago — Permanent No-Fluids Fort Zone, Zero-Drop Salvage Explosions/Breaching, Waypoint Siege Guidance & Native Enhanced AI Miners

;(function () {
  var IA = global.IA
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  var MutableBlockPos = Java.loadClass('net.minecraft.core.BlockPos$MutableBlockPos')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var DirectionAxis = Java.loadClass('net.minecraft.core.Direction$Axis')
  var ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  var SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  var SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  var InteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')
  var EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var Spider = Java.loadClass('net.minecraft.world.entity.monster.Spider')
  var PrimedTnt = Java.loadClass('net.minecraft.world.entity.item.PrimedTnt')
  var ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  var AxeItem = Java.loadClass('net.minecraft.world.item.AxeItem')
  var BowItem = Java.loadClass('net.minecraft.world.item.BowItem')
  var CrossbowItem = Java.loadClass('net.minecraft.world.item.CrossbowItem')
  var TridentItem = Java.loadClass('net.minecraft.world.item.TridentItem')
  var BlockItem = Java.loadClass('net.minecraft.world.item.BlockItem')
  var BucketItem = Java.loadClass('net.minecraft.world.item.BucketItem')
  var MobBucketItem = Java.loadClass('net.minecraft.world.item.MobBucketItem')
  var Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  var Fluids = Java.loadClass('net.minecraft.world.level.material.Fluids')
  var HeightmapTypes = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  var ClipContextBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  var ClipContextFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  var HitResultType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
  var BlockTags = Java.loadClass('net.minecraft.tags.BlockTags')
  var JavaInteger = Java.loadClass('java.lang.Integer')
  var ExplosionInteraction = Java.loadClass('net.minecraft.world.level.Level$ExplosionInteraction')
  var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var EntityType = Java.loadClass('net.minecraft.world.entity.EntityType')
  var JavaBoolean = Java.loadClass('java.lang.Boolean')
  var JavaDouble = Java.loadClass('java.lang.Double')
  var Arrays = Java.loadClass('java.util.Arrays')
  var RandomStrollGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.RandomStrollGoal')
  var FleeSunGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.FleeSunGoal')
  var RestrictSunGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.RestrictSunGoal')
  var MoveThroughVillageGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.MoveThroughVillageGoal')
  var FlyingPathNavigation = Java.loadClass('net.minecraft.world.entity.ai.navigation.FlyingPathNavigation')
  var MeleeAttackGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.MeleeAttackGoal')
  var FloatGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.FloatGoal')
  var PanicGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.PanicGoal')
  var AvoidEntityGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.AvoidEntityGoal')
  var NearestAttackableTargetGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal')
  var HurtByTargetGoal = Java.loadClass('net.minecraft.world.entity.ai.goal.target.HurtByTargetGoal')
  var ATTR_SCALE = ResourceLocation.parse('minecraft:generic.scale')
  var ATTR_MOVEMENT_SPEED = ResourceLocation.parse('minecraft:generic.movement_speed')
  var DETONATION_EFFECT_LOC = ResourceLocation.parse('born_in_chaos_v1:detonation')

  var FORT_ZONE_RADIUS = 72
  var minerStates = {}
  var breacherStates = {}
  var demomanStates = {}
  var combatStates = {}

  // Crash / restart recovery: clean up orphaned Fort Core Anchor entities 40 ticks after server load
  ServerEvents.loaded(function (event) {
    var server = event.server
    IA.scheduleDelay(server, 40, function () {
      IA.safeCall('04c_anchor:recovery', function () {
        server.getAllLevels().forEach(function (lvl) {
          var toRemove = []
          lvl.getAllEntities().forEach(function (ent) {
            if (!ent || !ent.tags || !ent.tags.contains('ia_fort_core_anchor')) return
            var keep = false
            var sKeys = Object.keys(IA.activeSieges)
            for (var si = 0; si < sKeys.length; si++) {
              var tid = sKeys[si]
              if (IA.activeSieges[tid] && IA.activeSieges[tid].phase === 'active' && ent.tags.contains('ia_fort_anchor_' + tid)) {
                keep = true
                break
              }
            }
            if (!keep) toRemove.push(ent)
          })
          for (var ri = 0; ri < toRemove.length; ri++) {
            toRemove[ri].discard()
          }
        })
      })
    })
  })

  // --- Permanent No-Fluids Fort Zone (7x7 claim + 72-block radius) ---
  function isInsideAnyFortZone(level, x, z) {
    if (!level) return false
    if (IA.getFortChunkZone && IA.getFortChunkZone(String(level.dimension), Math.floor(x) >> 4, Math.floor(z) >> 4)) return true
    if (IA.getFortCoreNear && IA.getFortCoreNear(level, x, z, FORT_ZONE_RADIUS)) return true
    return false
  }

  function isLiquidBucketStack(stack) {
    if (!stack || stack.isEmpty()) return false
    var id = String(stack.id)
    if (id === 'minecraft:bucket' || id === 'minecraft:milk_bucket' || id === 'minecraft:powder_snow_bucket') return false
    var item = stack.getItem()
    if (item instanceof MobBucketItem) return true
    if (item instanceof BucketItem) {
      try {
        return item.content !== Fluids.EMPTY
      } catch (e) {
        return true
      }
    }
    if (id.endsWith('_bucket')) return true
    return false
  }

  ItemEvents.rightClicked(function (event) {
    var player = event.player
    if (!player || player.level.clientSide) return
    if (!isLiquidBucketStack(event.item)) return
    var blocked = isInsideAnyFortZone(player.level, player.x, player.z)
    if (!blocked) {
      try {
        var hit = player.rayTrace(6.0, false)
        if (hit && hit.block) {
          blocked = isInsideAnyFortZone(player.level, hit.block.x, hit.block.z)
        }
      } catch (e) {}
    }
    if (blocked) {
      player.tell('§c[Frontier Fort] §7Fluids cannot be placed within a Fort Core\'s 72-block zone!')
      event.cancel()
    }
  })

  BlockEvents.rightClicked(function (event) {
    var player = event.player
    if (!player || player.level.clientSide) return
    if (!isLiquidBucketStack(event.item)) return
    var pos = event.block.pos
    var blocked = isInsideAnyFortZone(event.level, pos.x, pos.z)
    if (!blocked && event.facing) {
      var adj = pos.relative(event.facing)
      blocked = isInsideAnyFortZone(event.level, adj.x, adj.z)
    }
    if (blocked) {
      player.tell('§c[Frontier Fort] §7Fluids cannot be placed within a Fort Core\'s 72-block zone!')
      event.cancel()
    }
  })

  BlockEvents.placed(function (event) {
    if (event.level.clientSide) return
    var pos = event.block.pos
    if (!isInsideAnyFortZone(event.level, pos.x, pos.z)) return
    try {
      var st = event.block.blockState
      if (st && !st.getFluidState().isEmpty()) {
        event.cancel()
        if (event.entity && event.entity.isPlayer()) {
          event.entity.tell('§c[Frontier Fort] §7Fluids cannot be placed within a Fort Core\'s 72-block zone!')
        }
      }
    } catch (e) {}
  })

  BlockEvents.broken('minecraft:ice', function (event) {
    if (event.level.clientSide) return
    var pos = event.block.pos
    if (!isInsideAnyFortZone(event.level, pos.x, pos.z)) return
    try {
      event.level.setBlock(pos, Blocks.AIR.defaultBlockState(), 3)
      event.cancel()
    } catch (e) {}
  })

  // --- Outer Ring Explosion Immunity + Inner 3x3 Zero-Drop 50%-Capped Salvage ---
  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', function (event) {
      IA.safeCall('04c_breach:fortExplosionScale', function () {
        var level = event.getLevel()
        if (!level || level.clientSide) return
        var blocks = event.getAffectedBlocks()
        if (!blocks || blocks.isEmpty()) return

        var exp = event.getExplosion()
        var center = exp && exp.center ? exp.center() : null
        var ex = center ? Number(center.x()) : 0
        var ey = center ? Number(center.y()) : 0
        var ez = center ? Number(center.z()) : 0
        var dimStr = String(level.dimension)

        var removeKeys = new Set()
        var innerByTeam = {}
        var airState = Blocks.AIR.defaultBlockState()

        for (var i = 0; i < blocks.size(); i++) {
          var pos = blocks.get(i)
          if (!pos) continue
          var hit = IA.getFortChunkZone ? IA.getFortChunkZone(dimStr, pos.x >> 4, pos.z >> 4) : null
          if (!hit) continue

          var key = pos.x + ',' + pos.y + ',' + pos.z
          removeKeys.add(key)

          if (hit.zone !== 'inner') continue
          var siege = IA.activeSieges ? IA.activeSieges[hit.fort.teamId] : null
          if (!siege || siege.phase !== 'active') continue

          try {
            var st = level.getBlockState(pos)
            if (st.isAir() || !st.getFluidState().isEmpty()) continue
            if (st.getDestroySpeed(level, pos) < 0.0) continue
            var bId = String(BuiltInRegistries.BLOCK.getKey(st.getBlock()))
            if (bId === 'kubejs:fort_core' || bId.startsWith('lootr:')) continue

            var dx = (pos.x + 0.5) - ex
            var dy = (pos.y + 0.5) - ey
            var dz = (pos.z + 0.5) - ez
            var tid = hit.fort.teamId
            if (!innerByTeam[tid]) innerByTeam[tid] = []
            innerByTeam[tid].push({ pos: pos, state: st, fort: hit.fort, dSq: dx * dx + dy * dy + dz * dz })
          } catch (ignored) {}
        }

        var teamKeys = Object.keys(innerByTeam)
        for (var tk = 0; tk < teamKeys.length; tk++) {
          var list = innerByTeam[teamKeys[tk]]
          list.sort(function (a, b) { return a.dSq - b.dSq })
          var keepCount = Math.max(1, Math.floor(list.length * 0.5))
          for (var f = 0; f < keepCount; f++) {
            var item = list[f]
            if (IA.recordSalvagedBlock) IA.recordSalvagedBlock(item.fort, item.state)
            level.setBlock(item.pos, airState, 3)
          }
        }

        if (removeKeys.size > 0) {
          for (var r = blocks.size() - 1; r >= 0; r--) {
            var rp = blocks.get(r)
            if (!rp) continue
            if (removeKeys.has(rp.x + ',' + rp.y + ',' + rp.z)) {
              blocks.remove(r)
            }
          }
        }
      })
    })
  } catch (e) {
    IA.logError('04c_breach:registerExplosionHook', e)
  }

  // Intercept stray non-player BlockItem drops inside active Fort inner 3x3 -> Salvage Vault
  EntityEvents.spawned('minecraft:item', function (event) {
    if (!IA.activeSiegeNight) return
    var ent = event.entity
    if (!ent || ent.level.clientSide) return
    IA.safeCall('04c_breach:salvageItemDrop', function () {
      var hit = IA.getFortChunkZone ? IA.getFortChunkZone(String(ent.level.dimension), ent.blockX >> 4, ent.blockZ >> 4) : null
      if (!hit || hit.zone !== 'inner') return
      var siege = IA.activeSieges ? IA.activeSieges[hit.fort.teamId] : null
      if (!siege || siege.phase !== 'active') return
      var stack = ent.getItem ? ent.getItem() : null
      if (!stack || stack.isEmpty() || !(stack.getItem() instanceof BlockItem)) return
      try {
        if (ent.getOwner && ent.getOwner() != null) return
      } catch (e) {}
      if (IA.recordSalvagedItemId) {
        IA.recordSalvagedItemId(hit.fort, String(stack.id), stack.getCount())
      }
      event.cancel()
    })
  })

  // --- Waypoint Siege Movement, Native Enhanced AI Miners & Wall-TNT Breachers ---
  EntityEvents.death(function (event) {
    var ent = event.entity
    if (!ent || ent.level.clientSide) return
    var uuidStr = String(ent.uuid)
    if (minerStates[uuidStr]) {
      delete minerStates[uuidStr]
    }
    if (breacherStates[uuidStr]) {
      delete breacherStates[uuidStr]
    }
    if (demomanStates[uuidStr]) {
      delete demomanStates[uuidStr]
    }
    if (combatStates[uuidStr]) {
      delete combatStates[uuidStr]
    }
  })

  var eaiControlCache = null

  function getEaiControlClasses() {
    if (eaiControlCache !== null) return eaiControlCache
    try {
      eaiControlCache = {
        ModNBTData: Java.loadClass('insane96mcp.insanelib.core.ModNBTData'),
        Targeting: Java.loadClass('insane96mcp.enhancedai.module.mobs.targeting.Targeting'),
        Patrol: Java.loadClass('insane96mcp.enhancedai.module.mobs.patrol.Patrol')
      }
    } catch (e) {
      IA.logError('04c_breach:loadEaiControl', e)
      eaiControlCache = false
    }
    return eaiControlCache
  }

  function isFlyingSiegeMob(mob) {
    if (!mob) return false
    try {
      if (mob.getNavigation() instanceof FlyingPathNavigation) return true
    } catch (e) {}
    var t = String(mob.type)
    return t.indexOf('phantom') !== -1 || t.indexOf('corpse_fly') !== -1 || t.indexOf('bloody_gadfly') !== -1 ||
      t.indexOf('dark_vortex') !== -1 || t.indexOf('restless_spirit') !== -1 || t.indexOf('firelight') !== -1 ||
      t.indexOf('teletor') !== -1 || t.indexOf('flying_scarab') !== -1
  }

  function hasDirectCoreLineOfSight(level, mob, fort) {
    if (!level || !mob || !fort) return true
    try {
      var target = new Vec3(fort.x + 0.5, fort.y + 0.5, fort.z + 0.5)
      var eyeOff = Math.min(1.2, mob.getBbHeight() * 0.65)
      var origins = [
        new Vec3(mob.x, mob.y + eyeOff, mob.z),
        new Vec3(mob.x, mob.y + 0.45, mob.z)
      ]
      for (var i = 0; i < origins.length; i++) {
        var hit = level.clip(new ClipContext(origins[i], target, ClipContextBlock.COLLIDER, ClipContextFluid.NONE, mob))
        if (hit == null || hit.getType() === HitResultType.MISS) return true
        var hp = hit.getBlockPos ? hit.getBlockPos() : null
        if (hp && hp.getX() === fort.x && hp.getY() === fort.y && hp.getZ() === fort.z) return true
      }
      return false
    } catch (e) {
      return true
    }
  }

  function isWithinCoreStrikeRange(mob, fort) {
    if (!mob || !fort) return false
    var dx = 0
    var dy = 0
    var dz = 0
    try {
      var bb = mob.getBoundingBox()
      if (bb) {
        dx = Math.max(0, Math.max(fort.x - bb.maxX, bb.minX - (fort.x + 1)))
        dy = Math.max(0, Math.max(fort.y - bb.maxY, bb.minY - (fort.y + 1)))
        dz = Math.max(0, Math.max(fort.z - bb.maxZ, bb.minZ - (fort.z + 1)))
      } else {
        dx = Math.abs(mob.x - (fort.x + 0.5))
        dy = Math.abs(mob.y - (fort.y + 0.5))
        dz = Math.abs(mob.z - (fort.z + 0.5))
      }
    } catch (e) {
      dx = Math.abs(mob.x - (fort.x + 0.5))
      dy = Math.abs(mob.y - (fort.y + 0.5))
      dz = Math.abs(mob.z - (fort.z + 0.5))
    }
    var hEdge = Math.hypot(dx, dz)
    var flyingOrMounted = isFlyingSiegeMob(mob) || (mob.isPassenger && mob.isPassenger())
    if (flyingOrMounted) {
      if (!(hEdge <= 1.75 && dy <= 2.25)) return false
    } else {
      if (!(hEdge <= 0.90 && dy <= 1.25)) return false
    }
    return hasDirectCoreLineOfSight(mob.level, mob, fort)
  }
  IA.isWithinCoreStrikeRange = isWithinCoreStrikeRange

  function guideMobTowardCore(level, mob, fort, speed, st, now, forceRepath) {
    var coreX = fort.x + 0.5
    var coreY = fort.y
    var coreZ = fort.z + 0.5
    var dx = coreX - mob.x
    var dz = coreZ - mob.z
    var hDist = Math.hypot(dx, dz)
    if (hDist <= 1.05) return

    var flying = isFlyingSiegeMob(mob)
    var nav = mob.getNavigation()
    if (!forceRepath && st && !flying && !nav.isDone() && (st.stuckTicks || 0) < 15 && now != null) {
      var activeWindow = st.fullCorePath ? 80 : 25
      if ((now - (st.lastGuideTick || -100)) < activeWindow) {
        if (st.fullCorePath || st.wpX == null || Math.hypot(mob.x - st.wpX, mob.z - st.wpZ) > 3.0) {
          return
        }
      }
    }

    if (flying) {
      try {
        nav.moveTo(coreX, coreY + 1.4, coreZ, speed)
      } catch (e) {}
      try {
        var fStep = Math.min(10.0, hDist)
        mob.getMoveControl().setWantedPosition(mob.x + (dx / hDist) * fStep, coreY + 1.4, mob.z + (dz / hDist) * fStep, speed)
      } catch (e) {}
      if (st) {
        st.fullCorePath = true
        st.wpX = coreX
        st.wpZ = coreZ
        if (now != null) st.lastGuideTick = now
      }
      return
    }

    // 1. Try full A* path to Fort Core first so mobs path around walls to any open doorway/breach
    var corePath = null
    try {
      corePath = nav.createPath(new BlockPos(fort.x, fort.y, fort.z), 1)
    } catch (e) {}
    if (corePath != null && corePath.canReach()) {
      if (nav.moveTo(corePath, speed)) {
        if (st) {
          st.fullCorePath = true
          st.wpX = coreX
          st.wpZ = coreZ
          if (now != null) st.lastGuideTick = now
        }
        return
      }
    }

    // 2. Accept partial A* path if it makes meaningful progress toward the Core
    var moved = false
    if (corePath != null) {
      try {
        var endNode = corePath.getEndNode()
        if (endNode != null) {
          var endDistToCore = Math.hypot((endNode.x + 0.5) - coreX, (endNode.z + 0.5) - coreZ)
          var endDistFromMob = Math.hypot((endNode.x + 0.5) - mob.x, (endNode.z + 0.5) - mob.z)
          if (endDistToCore < hDist - 2.0 && endDistFromMob >= 2.5) {
            if (nav.moveTo(corePath, speed)) {
              moved = true
              if (st) {
                st.fullCorePath = false
                st.wpX = endNode.x + 0.5
                st.wpZ = endNode.z + 0.5
                if (now != null) st.lastGuideTick = now
              }
              return
            }
          }
        }
      } catch (e) {}
    }

    // 3. Persistent-direction perimeter flank sweep when direct path is blocked
    if (st) {
      if (st.flankSign !== 1 && st.flankSign !== -1) {
        st.flankSign = Math.random() < 0.5 ? 1 : -1
      }
      if ((st.stuckTicks || 0) >= 20) {
        st.flankSign = -st.flankSign
        st.stuckTicks = 0
      }
    }
    var fSign = st ? st.flankSign : 1
    var baseAng = Math.atan2(dz, dx)
    var stepDists = [Math.min(24.0, hDist), Math.min(14.0, hDist), Math.min(7.0, hDist)]
    var angOffsets = [0.0, fSign * 0.45, -fSign * 0.45, fSign * 0.95, fSign * 1.4, -fSign * 0.95, -fSign * 1.4]
    for (var si = 0; si < stepDists.length && !moved; si++) {
      var step = stepDists[si]
      if (step < 1.5) continue
      for (var ai = 0; ai < angOffsets.length; ai++) {
        var ang = baseAng + angOffsets[ai]
        var wx = mob.x + Math.cos(ang) * step
        var wz = mob.z + Math.sin(ang) * step
        var wy = coreY
        try {
          var surf = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, Math.floor(wx), Math.floor(wz))
          if (surf >= -170 && surf <= 572) wy = surf
        } catch (e) {}
        if (nav.moveTo(wx, wy, wz, speed)) {
          moved = true
          if (st) {
            st.fullCorePath = false
            st.wpX = wx
            st.wpZ = wz
            if (now != null) st.lastGuideTick = now
          }
          break
        }
      }
    }

    // Only jump over a 1-block step if colliding; do not blindly push straight into tall walls
    if (mob.horizontalCollision && hDist > 2.5) {
      try {
        var nx = dx / hDist
        var nz = dz / hDist
        var aheadX = Math.floor(mob.x + nx * 0.9)
        var aheadZ = Math.floor(mob.z + nz * 0.9)
        var feetPos = new BlockPos(aheadX, mob.blockY, aheadZ)
        var headPos = new BlockPos(aheadX, mob.blockY + 1, aheadZ)
        if (!level.getBlockState(feetPos).getCollisionShape(level, feetPos).isEmpty() &&
            level.getBlockState(headPos).getCollisionShape(level, headPos).isEmpty()) {
          mob.getJumpControl().jump()
        }
      } catch (e) {}
      if (st && now != null) st.lastGuideTick = now
    }
  }

  IA.prepareSiegeMobPreSpawn = function (ent) {
    if (!ent || !(ent instanceof Mob)) return
    var cls = getEaiControlClasses()
    if (!cls) return
    try {
      cls.ModNBTData.put(ent, cls.Targeting.NEUTRAL, JavaBoolean.valueOf(false))
    } catch (e) {}
  }

  IA.prepareSiegeMobPostSpawn = function (level, mob, opts) {
    if (!mob || !(mob instanceof Mob)) return
    var isMiner = (opts && opts.siegeRole === 'miner') || (mob.tags && mob.tags.contains('ia_siege_miner')) || String(mob.type) === 'rottencreatures:undead_miner'
    var cls = getEaiControlClasses()
    if (cls) {
      try {
        cls.Targeting.MUST_SENSE_TARGET.apply(mob, JavaBoolean.valueOf(!isMiner))
      } catch (e) {}
      try {
        cls.Patrol.PATROL.apply(mob, JavaBoolean.valueOf(false))
      } catch (e) {}
    }
    var isDemoman = String(mob.type) === 'born_in_chaos_v1:skeleton_demoman' || (opts && opts.siegeRole === 'demoman') || (mob.tags && mob.tags.contains('ia_siege_demoman'))
    try {
      var toRemove = []
      var goals = mob.goalSelector.getAvailableGoals()
      var it = goals.iterator()
      while (it.hasNext()) {
        var wg = it.next()
        if (!wg) continue
        var g = wg.getGoal()
        if (!g) continue
        var gName = String(g.getClass().getSimpleName())
        if (g instanceof RandomStrollGoal || g instanceof FleeSunGoal || g instanceof RestrictSunGoal ||
            g instanceof MoveThroughVillageGoal || g instanceof PanicGoal ||
            gName === 'PatrolGoal' || gName === 'StrollThroughVillageGoal' ||
            (isDemoman && (g instanceof MeleeAttackGoal || g instanceof FloatGoal || g instanceof AvoidEntityGoal))) {
          toRemove.push(g)
        }
      }
      for (var i = 0; i < toRemove.length; i++) {
        mob.goalSelector.removeGoal(toRemove[i])
      }
      if (isDemoman) {
        var tRemove = []
        var tGoals = mob.targetSelector.getAvailableGoals()
        var tIt = tGoals.iterator()
        while (tIt.hasNext()) {
          var twg = tIt.next()
          if (!twg) continue
          var tg = twg.getGoal()
          if (tg instanceof NearestAttackableTargetGoal || tg instanceof HurtByTargetGoal) {
            tRemove.push(tg)
          }
        }
        for (var ti = 0; ti < tRemove.length; ti++) {
          mob.targetSelector.removeGoal(tRemove[ti])
        }
        mob.goalSelector.addGoal(0, new FloatGoal(mob))
        if (IA.addAttrMod) {
          IA.addAttrMod(mob, ATTR_MOVEMENT_SPEED, 'ia_demoman_sprint', 0.45, 'multiply_base')
        }
        mob.setTarget(null)
        mob.setSprinting(true)
      }
    } catch (e) {}

    mob.addTag('ia_siege_ai_prepped')

    var teamId = opts && opts.teamId ? opts.teamId : null
    var fort = teamId && IA.forts ? IA.forts[teamId] : null
    if (fort && level && level.server) {
      if (opts && opts.siegeRole === 'miner' && IA.getOrSpawnFortCoreAnchor) {
        var anchor = IA.getOrSpawnFortCoreAnchor(level.server, fort)
        if (anchor) mob.setTarget(anchor)
      }
      guideMobTowardCore(level, mob, fort, isDemoman ? 1.45 : 1.15, null, level.server.tickCount, true)
    }
  }

  function isBreakableSiegeBlock(level, pos, fort) {
    if (pos.y < -170 || pos.y > 572) return null
    var dx = pos.x - fort.x
    var dz = pos.z - fort.z
    if ((dx * dx + dz * dz) > (76 * 76)) return null
    if (IA.isNearFactoryOpacClaim && IA.isNearFactoryOpacClaim(level, pos.x, pos.z, 0)) return null

    var state = level.getBlockState(pos)
    if (state.isAir() || !state.getFluidState().isEmpty()) return null
    if (state.getCollisionShape(level, pos).isEmpty()) return null

    var hardness = state.getDestroySpeed(level, pos)
    if (hardness < 0.0) return null

    var id = String(BuiltInRegistries.BLOCK.getKey(state.getBlock()))
    if (id === 'kubejs:fort_core' || id.startsWith('lootr:')) return null

    return { pos: pos, state: state, id: id, hardness: hardness }
  }

  var wallCheckMpos = new MutableBlockPos()

  function hasBreakableWallAhead(level, mob, fort) {
    var mx = mob.blockX
    var my = mob.blockY
    var mz = mob.blockZ
    var dx = fort.x - mx
    var dz = fort.z - mz
    var sx = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 1 : (dx < 0 ? -1 : 0)) : 0
    var sz = Math.abs(dx) < Math.abs(dz) ? (dz > 0 ? 1 : (dz < 0 ? -1 : 0)) : 0
    var ax = sx === 0 ? (dx > 0 ? 1 : (dx < 0 ? -1 : 0)) : 0
    var az = sz === 0 ? (dz > 0 ? 1 : (dz < 0 ? -1 : 0)) : 0

    if (sx !== 0 || sz !== 0) {
      wallCheckMpos.set(mx + sx, my + 1, mz + sz)
      if (isBreakableSiegeBlock(level, wallCheckMpos, fort)) return true
      wallCheckMpos.set(mx + sx, my, mz + sz)
      if (isBreakableSiegeBlock(level, wallCheckMpos, fort)) return true
    }
    if (ax !== 0 || az !== 0) {
      wallCheckMpos.set(mx + ax, my + 1, mz + az)
      if (isBreakableSiegeBlock(level, wallCheckMpos, fort)) return true
      wallCheckMpos.set(mx + ax, my, mz + az)
      if (isBreakableSiegeBlock(level, wallCheckMpos, fort)) return true
    }
    return false
  }

  function isInOrAdjacentToFortInner(fort, bx, bz, marginBlocks) {
    if (!fort) return false
    var m = Number(marginBlocks || 0)
    var cCx = fort.x >> 4
    var cCz = fort.z >> 4
    var minX = ((cCx - 1) * 16) - m
    var maxX = ((cCx + 2) * 16 - 1) + m
    var minZ = ((cCz - 1) * 16) - m
    var maxZ = ((cCz + 2) * 16 - 1) + m
    return bx >= minX && bx <= maxX && bz >= minZ && bz <= maxZ
  }

  function hasWallAheadForBomber(level, mob, fort, checkFeet, requireInnerBlock) {
    var dx = (fort.x + 0.5) - mob.x
    var dz = (fort.z + 0.5) - mob.z
    var hDist = Math.hypot(dx, dz)
    var my = mob.blockY

    var isBomberBarrierAt = function (bx, bz) {
      if (requireInnerBlock && !isInOrAdjacentToFortInner(fort, bx, bz, 0)) return false
      wallCheckMpos.set(bx, my + 1, bz)
      var eyeBlock = isBreakableSiegeBlock(level, wallCheckMpos, fort)
      if (eyeBlock && eyeBlock.id.indexOf('leaves') === -1) return true
      if (checkFeet) {
        wallCheckMpos.set(bx, my, bz)
        var footBlock = isBreakableSiegeBlock(level, wallCheckMpos, fort)
        if (footBlock && footBlock.id.indexOf('leaves') === -1) {
          var tallShape = false
          try {
            tallShape = footBlock.state.getCollisionShape(level, wallCheckMpos).max(DirectionAxis.Y) > 1.0
          } catch (e) {}
          if (tallShape || footBlock.id.indexOf('fence') !== -1 || footBlock.id.indexOf('wall') !== -1) {
            return true
          }
          wallCheckMpos.set(bx, my + 2, bz)
          var headBlock = isBreakableSiegeBlock(level, wallCheckMpos, fort)
          if (headBlock && headBlock.id.indexOf('leaves') === -1) {
            return true
          }
        }
      }
      return false
    }

    if (hDist > 0.25) {
      var nx = dx / hDist
      var nz = dz / hDist
      var x1 = Math.floor(mob.x + nx * 0.95)
      var z1 = Math.floor(mob.z + nz * 0.95)
      var x2 = Math.floor(mob.x + nx * 1.35)
      var z2 = Math.floor(mob.z + nz * 1.35)
      var x3 = Math.floor(mob.x + nx * 1.60)
      var z3 = Math.floor(mob.z + nz * 1.60)
      if (isBomberBarrierAt(x1, z1)) return true
      if ((x2 !== x1 || z2 !== z1) && isBomberBarrierAt(x2, z2)) return true
      if ((x3 !== x2 || z3 !== z2) && isBomberBarrierAt(x3, z3)) return true
    }
    var mx = mob.blockX
    var mz = mob.blockZ
    var sx = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 1 : (dx < 0 ? -1 : 0)) : 0
    var sz = Math.abs(dx) < Math.abs(dz) ? (dz > 0 ? 1 : (dz < 0 ? -1 : 0)) : 0
    if (sx !== 0 || sz !== 0) {
      if (isBomberBarrierAt(mx + sx, mz + sz)) return true
    }
    return false
  }

  function hasBlockTag(state, tagKey) {
    try {
      return state['is(net.minecraft.tags.TagKey)'](tagKey)
    } catch (e) {
      return false
    }
  }

  function dist3(a, b) {
    var dx = a.x - b.x
    var dy = a.y - b.y
    var dz = a.z - b.z
    return Math.sqrt(dx * dx + dy * dy + dz * dz)
  }

  function distSq3(a, b) {
    var dx = a.x - b.x
    var dy = a.y - b.y
    var dz = a.z - b.z
    return dx * dx + dy * dy + dz * dz
  }

  function isFlyingOrBossMob(mob, info) {
    if (info && info.isBoss) return true
    if (mob.tags && (mob.tags.contains('ia_boss_mob') || mob.tags.contains('ia_boss') || mob.tags.contains('ia_garrison_captain'))) return true
    var t = String(mob.type)
    return t.indexOf('phantom') !== -1 || t.indexOf('fly') !== -1 || t.indexOf('scarab') !== -1 ||
      t.indexOf('vortex') !== -1 || t.indexOf('spirit') !== -1 || t.indexOf('firelight') !== -1
  }

  // --- Native Enhanced AI Miners & Fort Core Anchor ---
  IA.fortCoreAnchors = IA.fortCoreAnchors || {}
  var eaiMinerCache = null

  function isChopperZombie(mob) {
    if (!mob || !(mob instanceof Mob)) return false
    try {
      var st = mob.getMainHandItem()
      return !!(st && !st.isEmpty() && (st.getItem() instanceof AxeItem))
    } catch (e) {}
    return false
  }

  var RANGED_SIEGE_MOB_TYPES = new Set([
    'minecraft:skeleton',
    'minecraft:stray',
    'minecraft:pillager',
    'born_in_chaos_v1:missionary_raider',
    'born_in_chaos_v1:bonescaller',
    'born_in_chaos_v1:supreme_bonescaller',
    'born_in_chaos_v1:firelight',
    'born_in_chaos_v1:infernal_spirit',
    'born_in_chaos_v1:seared_spirit',
    'cataclysm:the_watcher',
    'cataclysm:the_prowler',
    'cataclysm:the_harbinger',
    'cataclysm:deepling_warlock',
    'cataclysm:wadjet',
    'cataclysm:maledictus',
    'alexscaves:teletor'
  ])

  function isTurretEntity(ent) {
    return !!(ent && String(ent.type).startsWith('tacz_turrets:'))
  }

  function isRangedOrGunMob(mob) {
    if (!mob || !(mob instanceof Mob)) return false
    if (RANGED_SIEGE_MOB_TYPES.has(String(mob.type))) return true
    try {
      var st = mob.getMainHandItem()
      if (st && !st.isEmpty()) {
        var id = String(st.id)
        if (id.indexOf('tacz:') === 0) return true
        var item = st.getItem()
        if ((item instanceof BowItem) || (item instanceof CrossbowItem) || (item instanceof TridentItem)) return true
      }
    } catch (e) {}
    return false
  }

  function isSpiderMob(mob) {
    if (!mob) return false
    try {
      if (mob instanceof Spider) return true
    } catch (e) {}
    return String(mob.type).indexOf('spider') !== -1
  }

  function canTargetTurretsInSiege(mob) {
    return isRangedOrGunMob(mob) || isSpiderMob(mob)
  }

  function findNearestVisibleTurret(level, mob, range) {
    var r = range || 32.0
    var box = new AABB(mob.x - r, mob.y - 12, mob.z - r, mob.x + r, mob.y + 16, mob.z + r)
    var list = level.getEntities(mob, box)
    var best = null
    var bestDSq = r * r
    for (var i = 0; i < list.size(); i++) {
      var e = list.get(i)
      if (!e || !e.isAlive() || !isTurretEntity(e)) continue
      var dSq = distSq3(mob, e)
      if (dSq <= bestDSq) {
        try {
          if (mob.getSensing().hasLineOfSight(e)) {
            bestDSq = dSq
            best = e
          }
        } catch (eLos) {}
      }
    }
    return best ? { turret: best, dSq: bestDSq } : null
  }

  function getEaiMinerClasses() {
    if (eaiMinerCache !== null) return eaiMinerCache
    try {
      eaiMinerCache = {
        MinerMobs: Java.loadClass('insane96mcp.enhancedai.module.mobs.miner.MinerMobs'),
        ToolRequirement: Java.loadClass('insane96mcp.enhancedai.module.mobs.miner.MinerMobs$ToolRequirement'),
        MineTowardsTargetGoal: Java.loadClass('insane96mcp.enhancedai.module.mobs.miner.MineTowardsTargetGoal')
      }
    } catch (e) {
      IA.logError('04c_breach:loadEaiMinerMobs', e)
      eaiMinerCache = false
    }
    return eaiMinerCache
  }

  function ensurePriorityZeroMinerGoal(mob, cls) {
    try {
      var toRemove = []
      var goals = mob.goalSelector.getAvailableGoals()
      var it = goals.iterator()
      while (it.hasNext()) {
        var wg = it.next()
        if (wg && String(wg.getGoal().getClass().getSimpleName()) === 'MineTowardsTargetGoal') {
          toRemove.push(wg.getGoal())
        }
      }
      for (var i = 0; i < toRemove.length; i++) {
        mob.goalSelector.removeGoal(toRemove[i])
      }
      mob.goalSelector.addGoal(0, new cls.MineTowardsTargetGoal(mob))
    } catch (e) {
      IA.logError('04c_breach:ensurePriorityZeroMinerGoal', e)
    }
  }

  IA.applyNativeMinerAI = function (mob, enable) {
    if (!mob || !(mob instanceof Mob)) return false
    var cls = getEaiMinerClasses()
    if (!cls) return false
    try {
      if (enable) {
        cls.MinerMobs.OFFHAND.apply(mob, JavaBoolean.valueOf(false))
        cls.MinerMobs.TOOL_REQUIREMENT.apply(mob, cls.ToolRequirement.NO_TOOL)
        cls.MinerMobs.TIME_TO_BREAK_MULTIPLIER.apply(mob, JavaDouble.valueOf(1.5))
        cls.MinerMobs.MAX_Y.apply(mob, JavaInteger.valueOf(572))
        cls.MinerMobs.MAX_TARGET_DISTANCE.apply(mob, JavaInteger.valueOf(40))
        cls.MinerMobs.DIMENSION_WHITELIST.apply(mob, Arrays.asList(['minecraft:overworld', 'minecraft:the_nether', 'minecraft:the_end']))
        cls.MinerMobs.MINER.apply(mob, JavaBoolean.valueOf(true))
        ensurePriorityZeroMinerGoal(mob, cls)
        mob.addTag('ia_eai_miner_applied')
      } else {
        cls.MinerMobs.MINER.apply(mob, JavaBoolean.valueOf(false))
        mob.removeTag('ia_eai_miner_applied')
      }
      return true
    } catch (e) {
      IA.logError('04c_breach:applyNativeMinerAI', e)
    }
    return false
  }

  IA.applyNativeAxeMinerAI = function (mob, enable, stageOpt) {
    if (!mob || !(mob instanceof Mob)) return false
    var cls = getEaiMinerClasses()
    if (!cls) return false
    try {
      if (enable) {
        if (!isChopperZombie(mob)) return false
        cls.MinerMobs.OFFHAND.apply(mob, JavaBoolean.valueOf(false))
        cls.MinerMobs.TOOL_REQUIREMENT.apply(mob, cls.ToolRequirement.MATCHING_TOOL)
        cls.MinerMobs.TIME_TO_BREAK_MULTIPLIER.apply(mob, JavaDouble.valueOf(1.5))
        cls.MinerMobs.MAX_Y.apply(mob, JavaInteger.valueOf(572))
        cls.MinerMobs.MAX_TARGET_DISTANCE.apply(mob, JavaInteger.valueOf(40))
        cls.MinerMobs.DIMENSION_WHITELIST.apply(mob, Arrays.asList(['minecraft:overworld', 'minecraft:the_nether', 'minecraft:the_end']))
        cls.MinerMobs.MINER.apply(mob, JavaBoolean.valueOf(true))
        ensurePriorityZeroMinerGoal(mob, cls)
        mob.addTag('ia_eai_axe_miner')
      } else {
        cls.MinerMobs.MINER.apply(mob, JavaBoolean.valueOf(false))
        mob.removeTag('ia_eai_axe_miner')
      }
      return true
    } catch (e) {
      IA.logError('04c_breach:applyNativeAxeMinerAI', e)
    }
    return false
  }

  function getAnchorTargetY(level, fort) {
    try {
      var abovePos = new BlockPos(fort.x, fort.y + 1, fort.z)
      if (level.getBlockState(abovePos).getCollisionShape(level, abovePos).isEmpty()) {
        return fort.y + 1.05
      }
    } catch (e) {}
    return fort.y + 0.15
  }

  IA.getOrSpawnFortCoreAnchor = function (server, fort) {
    if (!server || !fort) return null
    var level = server.getLevel(fort.dim)
    if (!level) return null

    var cached = IA.fortCoreAnchors[fort.teamId]
    if (cached && cached.dim === fort.dim && cached.uuid) {
      var existing = IA.getEntityByUuid(level, cached.uuid)
      if (existing && existing.isAlive()) {
        return existing
      }
    }

    try {
      var anchor = EntityType.CHICKEN.create(level)
      if (!anchor) return null
      anchor.setPos(fort.x + 0.5, getAnchorTargetY(level, fort), fort.z + 0.5)
      anchor.setNoAi(true)
      anchor.setSilent(true)
      anchor.setNoGravity(true)
      anchor.setInvisible(true)
      anchor.setInvulnerable(true)
      anchor.setPersistenceRequired()
      anchor.noPhysics = true
      try { anchor.eggTime = 2147483647 } catch (eEgg) {}
      var scaleInst = IA.getAttributeHolder ? IA.getAttributeHolder(anchor, ATTR_SCALE) : null
      if (scaleInst) scaleInst.setBaseValue(0.2)
      anchor.addTag('ia_fort_core_anchor')
      anchor.addTag('ia_fort_anchor_' + fort.teamId)
      level.addFreshEntity(anchor)
      IA.fortCoreAnchors[fort.teamId] = {
        dim: String(level.dimension),
        uuid: String(anchor.uuid)
      }
      return anchor
    } catch (e) {
      IA.logError('04c_breach:spawnFortCoreAnchor', e)
    }
    return null
  }

  IA.despawnFortCoreAnchor = function (server, teamId) {
    if (!server) return
    var targets = teamId ? [teamId] : Object.keys(IA.fortCoreAnchors)
    for (var i = 0; i < targets.length; i++) {
      var tid = targets[i]
      var entry = IA.fortCoreAnchors[tid]
      if (entry && entry.dim && entry.uuid) {
        var lvl = server.getLevel(entry.dim)
        if (lvl) {
          var ent = IA.getEntityByUuid(lvl, entry.uuid)
          if (ent) ent.discard()
        }
      }
      delete IA.fortCoreAnchors[tid]
    }
  }

  EntityEvents.beforeHurt(function (event) {
    var ent = event.getEntity()
    if (!ent || ent.level.clientSide) return
    if (ent.tags && ent.tags.contains('ia_fort_core_anchor')) {
      event.cancel()
    }
  })

  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingDestroyBlockEvent', function (event) {
      IA.safeCall('04c_breach:livingDestroyBlock', function () {
        var ent = event.getEntity()
        if (!ent || ent.level.clientSide) return
        if (!ent.tags || (!ent.tags.contains('ia_siege_miner') && !ent.tags.contains('ia_siege_mob'))) return
        var level = ent.level
        var pos = event.getPos()
        var hit = IA.getFortChunkZone ? IA.getFortChunkZone(String(level.dimension), pos.x >> 4, pos.z >> 4) : null
        var fort = (hit && hit.zone === 'inner') ? hit.fort : null
        var siege = fort && IA.activeSieges ? IA.activeSieges[fort.teamId] : null
        if (!fort || !siege || siege.phase !== 'active') {
          event.setCanceled(true)
          return
        }
        var info = isBreakableSiegeBlock(level, pos, fort)
        if (!info) {
          event.setCanceled(true)
          return
        }
        if (ent.tags.contains('ia_eai_axe_miner') && !ent.tags.contains('ia_siege_miner')) {
          if (!hasBlockTag(info.state, BlockTags.MINEABLE_WITH_AXE)) {
            event.setCanceled(true)
            return
          }
        }
        if (IA.recordSalvagedBlock) IA.recordSalvagedBlock(fort, info.state)
        level.destroyBlock(pos, false, ent)
        event.setCanceled(true)
      })
    })
  } catch (e) {
    IA.logError('04c_breach:registerLivingDestroyHook', e)
  }

  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent', function (event) {
      IA.safeCall('04c_breach:minerTargetLock', function () {
        var ent = event.getEntity()
        if (!ent || ent.level.clientSide || !(ent instanceof Mob)) return
        var newTarget = event.getNewAboutToBeSetTarget()
        if (newTarget != null && isTurretEntity(newTarget) && ent.tags &&
            (ent.tags.contains('ia_siege_mob') || ent.tags.contains('ia_siege_miner') ||
             ent.tags.contains('ia_siege_demoman') || ent.tags.contains('ia_siege_breacher'))) {
          if (!canTargetTurretsInSiege(ent)) {
            event.setCanceled(true)
            return
          }
        }
        if (!ent.tags || !ent.tags.contains('ia_siege_miner')) return
        if (newTarget != null && newTarget.tags && newTarget.tags.contains('ia_fort_core_anchor')) return

        if (newTarget != null && newTarget.isPlayer() && newTarget.isAlive() &&
            !newTarget.isSpectator() && !newTarget.isCreative() &&
            !isRunningEaiMinerGoal(ent) && dist3(ent, newTarget) <= 2.2 &&
            ent.getSensing().hasLineOfSight(newTarget)) {
          return
        }

        if (newTarget == null) {
          var curTarget = ent.getTarget()
          if (curTarget != null && curTarget.isAlive() && curTarget.tags && curTarget.tags.contains('ia_fort_core_anchor')) {
            event.setCanceled(true)
          }
          return
        }

        event.setCanceled(true)
      })
    })
  } catch (e) {
    IA.logError('04c_breach:registerMinerTargetLock', e)
  }

  function isRunningEaiMinerGoal(mob) {
    try {
      var goals = mob.goalSelector.getAvailableGoals()
      var it = goals.iterator()
      while (it.hasNext()) {
        var wg = it.next()
        if (wg && wg.isRunning() && String(wg.getGoal().getClass().getSimpleName()) === 'MineTowardsTargetGoal') {
          return true
        }
      }
    } catch (e) {}
    return false
  }
  IA.isRunningEaiMinerGoal = isRunningEaiMinerGoal

  function findMinerWallBlockAhead(level, mob, fort) {
    if (!level || !mob || !fort) return null
    var dx = (fort.x + 0.5) - mob.x
    var dz = (fort.z + 0.5) - mob.z
    var hDist = Math.hypot(dx, dz)
    var my = mob.blockY

    var checkCol = function (bx, bz) {
      if (!isInOrAdjacentToFortInner(fort, bx, bz, 0)) return null
      for (var yOff = 1; yOff >= 0; yOff--) {
        var by = my + yOff
        if (bx === fort.x && by === fort.y && bz === fort.z) continue
        var pos = new BlockPos(bx, by, bz)
        var info = isBreakableSiegeBlock(level, pos, fort)
        if (info && info.id.indexOf('leaves') === -1) {
          return { pos: pos, info: info }
        }
      }
      return null
    }

    if (hDist > 0.25) {
      var nx = dx / hDist
      var nz = dz / hDist
      var dists = [0.95, 1.45]
      for (var di = 0; di < dists.length; di++) {
        var tx = Math.floor(mob.x + nx * dists[di])
        var tz = Math.floor(mob.z + nz * dists[di])
        var hit = checkCol(tx, tz)
        if (hit) return hit
      }
    }
    var mx = mob.blockX
    var mz = mob.blockZ
    var sx = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 1 : (dx < 0 ? -1 : 0)) : 0
    var sz = Math.abs(dx) < Math.abs(dz) ? (dz > 0 ? 1 : (dz < 0 ? -1 : 0)) : 0
    if (sx !== 0 || sz !== 0) {
      return checkCol(mx + sx, mz + sz)
    }
    return null
  }

  function tickSiegeMiner(server, level, mob, uuidStr, fort, siege, now) {
    var st = minerStates[uuidStr]
    if (!st) {
      st = {
        lastX: mob.x,
        lastY: mob.y,
        lastZ: mob.z,
        stuckTicks: 0,
        wallWaitTicks: 0,
        coreAttackCd: 0,
        lastAlertTick: -200
      }
      minerStates[uuidStr] = st
    }

    var coreX = fort.x + 0.5
    var coreY = fort.y + 0.5
    var coreZ = fort.z + 0.5
    var distToCore = Math.hypot(mob.x - coreX, mob.y - coreY, mob.z - coreZ)

    if (!mob.tags || !mob.tags.contains('ia_eai_miner_applied')) {
      IA.applyNativeMinerAI(mob, true)
    }

    if (isWithinCoreStrikeRange(mob, fort)) {
      try { mob.getNavigation().stop() } catch (e) {}
      try { mob.getLookControl().setLookAt(coreX, coreY, coreZ, 30.0, 30.0) } catch (e) {}
      try { mob.swing(InteractionHand.MAIN_HAND) } catch (e) {}
      st.coreAttackCd -= 5
      if (st.coreAttackCd <= 0) {
        st.coreAttackCd = 60
        siege.coreIntegrity = Math.max(0, (siege.coreIntegrity != null ? siege.coreIntegrity : 100) - 5)
        level.playSound(null, coreX, coreY, coreZ, SoundEvents.ANVIL_LAND, SoundSource.BLOCKS, 0.8, 0.9)
        level.sendParticles(ParticleTypes.CRIT, coreX, coreY + 0.6, coreZ, 8, 0.3, 0.3, 0.3, 0.1)
        if ((now - st.lastAlertTick) >= 100) {
          st.lastAlertTick = now
          var plsN = IA.getTeamPlayers(server, fort.teamId)
          for (var pn = 0; pn < plsN.length; pn++) {
            plsN[pn].tell('§4[CORE BREACH!] §cA Siege Sapper is attacking your Fort Core! Integrity: §f' + Math.max(0, siege.coreIntegrity) + '%')
          }
        }
        if (siege.coreIntegrity <= 0) {
          IA.resolveSiegeFail(server, fort.teamId)
        }
      }
      st.lastX = mob.x
      st.lastY = mob.y
      st.lastZ = mob.z
      return
    }

    var anchor = IA.getOrSpawnFortCoreAnchor(server, fort)
    if (anchor) {
      anchor.setPos(fort.x + 0.5, getAnchorTargetY(level, fort), fort.z + 0.5)
      try { if (anchor.eggTime < 100000) anchor.eggTime = 2147483647 } catch (eEgg) {}
    }

    var movedN = Math.hypot(mob.x - st.lastX, mob.y - st.lastY, mob.z - st.lastZ)
    if (movedN < 0.25) st.stuckTicks += 5
    else st.stuckTicks = 0

    var eaiMining = isRunningEaiMinerGoal(mob)
    var curTargetN = mob.getTarget()
    var keepPlayer = false
    if (!eaiMining && curTargetN != null && curTargetN.isPlayer() && curTargetN.isAlive() && dist3(mob, curTargetN) <= 2.2 && mob.getSensing().hasLineOfSight(curTargetN)) {
      keepPlayer = true
    }
    if (!keepPlayer && anchor && (curTargetN == null || String(curTargetN.uuid) !== String(anchor.uuid))) {
      mob.setTarget(anchor)
    }

    if (eaiMining) {
      st.wallWaitTicks = 0
    } else if (!keepPlayer) {
      var wallHit = findMinerWallBlockAhead(level, mob, fort)
      var coreReachable = isFortCoreReachableCached(mob, fort, st, now)
      if (wallHit != null && !coreReachable) {
        try { mob.getNavigation().stop() } catch (e) {}
        try {
          mob.getLookControl().setLookAt(wallHit.pos.getX() + 0.5, wallHit.pos.getY() + 0.5, wallHit.pos.getZ() + 0.5, 30.0, 30.0)
        } catch (e) {}
        st.wallWaitTicks = (st.wallWaitTicks || 0) + 5
        if (st.wallWaitTicks >= 60) {
          try { mob.swing(InteractionHand.MAIN_HAND) } catch (e) {}
          if (IA.recordSalvagedBlock) IA.recordSalvagedBlock(fort, wallHit.info.state)
          level.destroyBlock(wallHit.pos, false, mob)
          st.wallWaitTicks = 0
          st.stuckTicks = 0
          guideMobTowardCore(level, mob, fort, 1.15, st, now, true)
        }
      } else {
        st.wallWaitTicks = 0
        if (mob.getNavigation().isDone() || st.stuckTicks >= 10) {
          guideMobTowardCore(level, mob, fort, 1.15, st, now, false)
        }
      }
    }

    st.lastX = mob.x
    st.lastY = mob.y
    st.lastZ = mob.z
  }

  function tickSiegeBreacher(server, level, mob, uuidStr, fort, siege, now) {
    var st = breacherStates[uuidStr]
    if (!st) {
      st = {
        lastX: mob.x,
        lastY: mob.y,
        lastZ: mob.z,
        stuckTicks: 0,
        tntLeft: 2,
        tntCd: 20,
        coreAttackCd: 0
      }
      breacherStates[uuidStr] = st
    }

    var coreX = fort.x + 0.5
    var coreY = fort.y + 0.5
    var coreZ = fort.z + 0.5
    var distToCore = Math.hypot(mob.x - coreX, mob.y - coreY, mob.z - coreZ)

    var curTarget = mob.getTarget()
    var fightingNearPlayer = curTarget != null && curTarget.isPlayer() && curTarget.isAlive() && dist3(mob, curTarget) <= 2.5 && mob.getSensing().hasLineOfSight(curTarget)
    if (!fightingNearPlayer) {
      if (curTarget != null) mob.setTarget(null)
      guideMobTowardCore(level, mob, fort, 1.15, st, now, false)
    }

    var moved = Math.hypot(mob.x - st.lastX, mob.y - st.lastY, mob.z - st.lastZ)
    if (moved < 0.25) st.stuckTicks += 5
    else st.stuckTicks = 0
    st.lastX = mob.x
    st.lastY = mob.y
    st.lastZ = mob.z
    if (st.tntCd > 0) st.tntCd -= 5

    if (st.tntLeft > 0 && st.tntCd <= 0 && !(IA.isNearFactoryOpacClaim && IA.isNearFactoryOpacClaim(level, mob.x, mob.z, 1))) {
      var atCore = distToCore <= 3.5
      var atWall = (st.stuckTicks >= 10 || mob.horizontalCollision) && distToCore <= 52.0 && hasBreakableWallAhead(level, mob, fort)
      if (atCore || atWall) {
        var tnt = new PrimedTnt(level, mob.x, mob.y, mob.z, mob)
        tnt.setFuse(45)
        tnt.setDeltaMovement(new Vec3(0.0, 0.0, 0.0))
        level.addFreshEntity(tnt)
        level.playSound(null, mob.x, mob.y, mob.z, SoundEvents.TNT_PRIMED, SoundSource.BLOCKS, 1.0, 1.0)
        st.tntLeft--
        st.tntCd = 100
        st.stuckTicks = 0

        if (st.tntLeft <= 0) {
          mob.setItemSlot(EquipmentSlot.OFFHAND, ItemStack.EMPTY)
        }

        if (distToCore <= 4.5) {
          siege.coreIntegrity = Math.max(0, (siege.coreIntegrity != null ? siege.coreIntegrity : 100) - 8)
          if (siege.coreIntegrity <= 0) {
            IA.resolveSiegeFail(server, fort.teamId)
          }
        }
        return
      }
    }

    if (st.tntLeft <= 0 && isWithinCoreStrikeRange(mob, fort)) {
      try { mob.setTarget(null) } catch (e) {}
      try { mob.getNavigation().stop() } catch (e) {}
      try { mob.getLookControl().setLookAt(coreX, coreY, coreZ, 30.0, 30.0) } catch (e) {}
      try { mob.swing(InteractionHand.MAIN_HAND) } catch (e) {}
      st.coreAttackCd = (st.coreAttackCd || 0) - 5
      if (st.coreAttackCd <= 0) {
        st.coreAttackCd = 60
        siege.coreIntegrity = Math.max(0, (siege.coreIntegrity != null ? siege.coreIntegrity : 100) - 4)
        level.playSound(null, coreX, coreY, coreZ, SoundEvents.ZOMBIE_ATTACK_WOODEN_DOOR, SoundSource.HOSTILE, 0.95, 0.85)
        level.sendParticles(ParticleTypes.CRIT, coreX, coreY + 0.5, coreZ, 8, 0.3, 0.3, 0.3, 0.08)
        if ((now - (siege.lastCombatCoreAlertTick || -200)) >= 100) {
          siege.lastCombatCoreAlertTick = now
          var plsBr = IA.getTeamPlayers(server, fort.teamId)
          for (var pbr = 0; pbr < plsBr.length; pbr++) {
            plsBr[pbr].tell('§4[CORE BREACH!] §cA Siege Breacher is attacking your Fort Core! (-4%) Integrity: §f' + Math.max(0, siege.coreIntegrity) + '%')
          }
        }
        if (siege.coreIntegrity <= 0) {
          IA.resolveSiegeFail(server, fort.teamId)
        }
      }
    }
  }

  function clearNativeDetonationEffect(mob) {
    try {
      var registry = mob.level.registryAccess().registryOrThrow(Registries.MOB_EFFECT)
      var holder = registry.getHolder(DETONATION_EFFECT_LOC)
      if (holder.isPresent() && mob.hasEffect(holder.get())) {
        mob.removeEffect(holder.get())
        return true
      }
    } catch (e) {}
    return false
  }

  function isDemomanLowHp(mob) {
    if (!mob || !mob.isAlive()) return false
    var maxHp = mob.maxHealth || 25.0
    var thresh = Math.max(15.0, maxHp * 0.35)
    return mob.health <= thresh && mob.health < maxHp
  }

  EntityEvents.afterHurt(function (event) {
    var ent = event.getEntity()
    if (!ent || ent.level.clientSide) return
    if (!ent.tags || !ent.tags.contains('ia_siege_demoman')) return
    if (!ent.isAlive()) return
    var uuidStr = String(ent.uuid)
    var nowTick = ent.level.server ? ent.level.server.tickCount : 0
    var st = demomanStates[uuidStr]
    if (!st) {
      st = {
        spawnTick: nowTick,
        lastX: ent.x,
        lastY: ent.y,
        lastZ: ent.z,
        stuckTicks: 0,
        fusing: false,
        fuseTicks: 0,
        lowHpDetonate: false
      }
      demomanStates[uuidStr] = st
    }
    if (st.fusing) return

    var hadNativeDet = clearNativeDetonationEffect(ent)
    var lowHp = isDemomanLowHp(ent)
    var isExplosionHit = false
    try {
      var src = event.getSource()
      var msgId = src && src.getMsgId ? String(src.getMsgId()) : ''
      if (msgId.indexOf('explosion') !== -1 && (nowTick - (st.spawnTick || 0)) >= 40 && !(IA.isNearFactoryOpacClaim && IA.isNearFactoryOpacClaim(ent.level, ent.x, ent.z, 1))) {
        var dimStr = String(ent.level.dimension)
        var sKeys = Object.keys(IA.activeSieges)
        for (var sk = 0; sk < sKeys.length; sk++) {
          var fItem = IA.forts[sKeys[sk]]
          if (fItem && fItem.dim === dimStr && isInOrAdjacentToFortInner(fItem, ent.blockX, ent.blockZ, 2)) {
            isExplosionHit = true
            break
          }
        }
      }
    } catch (e) {}

    if (hadNativeDet || lowHp || isExplosionHit) {
      st.fusing = true
      st.fuseTicks = 0
      st.lowHpDetonate = !!(hadNativeDet || lowHp)
      ent.setSprinting(false)
      try { ent.getNavigation().stop() } catch (e) {}
      if (!hadNativeDet) {
        ent.level.playSound(null, ent.x, ent.y, ent.z, SoundEvents.CREEPER_PRIMED, SoundSource.HOSTILE, 1.0, 0.7)
      }
    }
  })

  function tickSiegeDemoman(server, level, mob, uuidStr, fort, siege, now) {
    var st = demomanStates[uuidStr]
    var isNew = false
    if (!st) {
      st = {
        spawnTick: now,
        lastX: mob.x,
        lastY: mob.y,
        lastZ: mob.z,
        stuckTicks: 0,
        fusing: false,
        fuseTicks: 0
      }
      demomanStates[uuidStr] = st
      isNew = true
    }

    var coreX = fort.x + 0.5
    var coreY = fort.y + 0.5
    var coreZ = fort.z + 0.5
    var distToCore = Math.hypot(mob.x - coreX, mob.y - coreY, mob.z - coreZ)

    var hadNativeDet = clearNativeDetonationEffect(mob)
    if (mob.getTarget() != null) {
      mob.setTarget(null)
    }

    if (!st.fusing && (hadNativeDet || isDemomanLowHp(mob))) {
      st.fusing = true
      st.fuseTicks = 0
      st.lowHpDetonate = true
      mob.setSprinting(false)
      try { mob.getNavigation().stop() } catch (e) {}
      if (!hadNativeDet) {
        level.playSound(null, mob.x, mob.y, mob.z, SoundEvents.CREEPER_PRIMED, SoundSource.HOSTILE, 1.0, 0.7)
      }
    }

    var nearFactory = IA.isNearFactoryOpacClaim && IA.isNearFactoryOpacClaim(level, mob.x, mob.z, 1)

    if (isNew) {
      mob.setSprinting(true)
      guideMobTowardCore(level, mob, fort, 1.45, st, now, false)
      return
    }

    if (!st.fusing) {
      mob.setSprinting(true)
      guideMobTowardCore(level, mob, fort, 1.45, st, now, false)
      level.sendParticles(ParticleTypes.SMOKE, mob.x, mob.y + 0.9, mob.z, 2, 0.15, 0.15, 0.15, 0.01)
      level.sendParticles(ParticleTypes.FLAME, mob.x, mob.y + 0.9, mob.z, 1, 0.1, 0.1, 0.1, 0.01)

      var moved = Math.hypot(mob.x - st.lastX, mob.y - st.lastY, mob.z - st.lastZ)
      if (moved < 0.25) st.stuckTicks += 5
      else st.stuckTicks = 0
      st.lastX = mob.x
      st.lastY = mob.y
      st.lastZ = mob.z

      var graceDone = (now - (st.spawnTick || 0)) >= 40
      if (!nearFactory && graceDone) {
        var inFortClaims = isInOrAdjacentToFortInner(fort, mob.blockX, mob.blockZ, 2)
        var atCore = distToCore <= 4.0
        var atWall = inFortClaims && hasWallAheadForBomber(level, mob, fort, st.stuckTicks >= 25 && mob.horizontalCollision, true)

        if (atCore || atWall) {
          st.fusing = true
          st.fuseTicks = 0
          mob.setSprinting(false)
          mob.getNavigation().stop()
          level.playSound(null, mob.x, mob.y, mob.z, SoundEvents.CREEPER_PRIMED, SoundSource.HOSTILE, 1.0, 0.7)
        }
      }
      return
    }

    // Active wall-bomber fuse (30 ticks = 1.5s Creeper-length telegraph)
    st.fuseTicks += 5
    mob.getNavigation().stop()
    mob.getLookControl().setLookAt(coreX, coreY, coreZ, 30.0, 30.0)

    level.sendParticles(ParticleTypes.SMOKE, mob.x, mob.y + 1.1, mob.z, 4, 0.2, 0.25, 0.2, 0.02)
    level.sendParticles(ParticleTypes.FLAME, mob.x, mob.y + 1.1, mob.z, 2, 0.15, 0.2, 0.15, 0.02)
    if (st.fuseTicks >= 20) {
      level.sendParticles(ParticleTypes.LAVA, mob.x, mob.y + 1.0, mob.z, 3, 0.2, 0.2, 0.2, 0.04)
    }

    if (st.fuseTicks >= 30) {
      var expInteraction = nearFactory ? ExplosionInteraction.NONE : ExplosionInteraction.TNT
      level['explode(net.minecraft.world.entity.Entity,double,double,double,float,net.minecraft.world.level.Level$ExplosionInteraction)'](
        mob, mob.x, mob.y + 0.5, mob.z, 3.8, expInteraction
      )

      if (distToCore <= 5.5) {
        siege.coreIntegrity = Math.max(0, (siege.coreIntegrity != null ? siege.coreIntegrity : 100) - 10)
        var pls = IA.getTeamPlayers(server, fort.teamId)
        for (var pIdx = 0; pIdx < pls.length; pIdx++) {
          pls[pIdx].tell('§4[CORE BREACH!] §cA Skeleton Demoman detonated near your Fort Core! Integrity: §f' + Math.max(0, siege.coreIntegrity) + '%')
        }
        if (siege.coreIntegrity <= 0) {
          IA.resolveSiegeFail(server, fort.teamId)
        }
      }

      delete demomanStates[uuidStr]
      delete IA.activeMobs[uuidStr]
      IA.removeFromSiegeTeam(server, uuidStr)
      mob.discard()
      IA.drainSpawnQueue(server)
    }
  }

  function isFortCoreReachable(mob, fort) {
    try {
      var path = mob.getNavigation().createPath(new BlockPos(fort.x, fort.y, fort.z), 2)
      return !!(path && path.canReach())
    } catch (e) {}
    return false
  }

  function isFortCoreReachableCached(mob, fort, st, now) {
    if (st.coreReachTick == null || (now - st.coreReachTick) >= 20) {
      st.coreReachTick = now
      st.coreReachable = isFortCoreReachable(mob, fort)
    }
    return !!st.coreReachable
  }

  function tickSiegeCombatMob(server, level, mob, uuidStr, fort, siege, info, now) {
    var st = combatStates[uuidStr]
    if (!st) {
      st = {
        lastX: mob.x,
        lastY: mob.y,
        lastZ: mob.z,
        stuckTicks: 0,
        coreAttackCd: 0,
        coreReachTick: -100,
        coreReachable: false,
        turretScanTick: -100,
        noLosTicks: 0
      }
      combatStates[uuidStr] = st
    }
    var hMoved = Math.hypot(mob.x - st.lastX, mob.z - st.lastZ)
    if (hMoved < 0.20) st.stuckTicks += 5
    else st.stuckTicks = 0
    st.lastX = mob.x
    st.lastY = mob.y
    st.lastZ = mob.z

    var coreX = fort.x + 0.5
    var coreY = fort.y + 0.5
    var coreZ = fort.z + 0.5

    if (isWithinCoreStrikeRange(mob, fort)) {
      try { mob.setTarget(null) } catch (e) {}
      try { mob.getNavigation().stop() } catch (e) {}
      try { mob.getLookControl().setLookAt(coreX, coreY, coreZ, 30.0, 30.0) } catch (e) {}
      try { mob.swing(InteractionHand.MAIN_HAND) } catch (e) {}
      st.coreAttackCd -= 5
      if (st.coreAttackCd <= 0) {
        st.coreAttackCd = 60
        var isBossStrike = !!((info && info.isBoss) || (mob.tags && (mob.tags.contains('ia_boss_mob') || mob.tags.contains('ia_boss'))))
        var coreDmg = isBossStrike ? 6 : 4
        siege.coreIntegrity = Math.max(0, (siege.coreIntegrity != null ? siege.coreIntegrity : 100) - coreDmg)
        level.playSound(null, coreX, coreY, coreZ, SoundEvents.ZOMBIE_ATTACK_WOODEN_DOOR, SoundSource.HOSTILE, 0.95, 0.85)
        level.sendParticles(ParticleTypes.CRIT, coreX, coreY + 0.5, coreZ, 8, 0.3, 0.3, 0.3, 0.08)
        if ((now - (siege.lastCombatCoreAlertTick || -200)) >= 100) {
          siege.lastCombatCoreAlertTick = now
          var mobName = 'A siege hostile'
          try {
            if (mob.getDisplayName) mobName = String(mob.getDisplayName().getString())
          } catch (eName) {}
          var plsC = IA.getTeamPlayers(server, fort.teamId)
          for (var pc = 0; pc < plsC.length; pc++) {
            plsC[pc].tell('§4[CORE BREACH!] §c' + mobName + ' is attacking your Fort Core! (-' + coreDmg + '%) Integrity: §f' + Math.max(0, siege.coreIntegrity) + '%')
          }
        }
        if (siege.coreIntegrity <= 0) {
          IA.resolveSiegeFail(server, fort.teamId)
        }
      }
      return
    }

    var axeMob = !isFlyingOrBossMob(mob, info) && isChopperZombie(mob)
    if (axeMob) {
      if (!mob.tags || !mob.tags.contains('ia_eai_axe_miner')) {
        IA.applyNativeAxeMinerAI(mob, true, 1)
      }
      var eaiChopping = isRunningEaiMinerGoal(mob)
      var playersA = level.players
      var bestPA = null
      var bestDSqA = 32.0 * 32.0
      for (var ai = 0; ai < playersA.size(); ai++) {
        var ap = playersA.get(ai)
        if (!ap || !ap.isAlive() || ap.isSpectator() || ap.isCreative()) continue
        var adSq = distSq3(mob, ap)
        if (adSq <= bestDSqA && (adSq <= (2.25 * 2.25) || mob.getSensing().hasLineOfSight(ap))) {
          bestDSqA = adSq
          bestPA = ap
        }
      }
      var curTgtA = mob.getTarget()
      if (curTgtA != null && curTgtA.isPlayer()) {
        if (mob.getSensing().hasLineOfSight(curTgtA) || distSq3(mob, curTgtA) <= (2.25 * 2.25)) st.noLosTicks = 0
        else st.noLosTicks = (st.noLosTicks || 0) + 5
      } else {
        st.noLosTicks = 0
      }
      var fallbackToCoreA = false
      if (curTgtA != null && curTgtA.isPlayer() && st.noLosTicks >= 25) {
        fallbackToCoreA = true
      } else if (bestPA != null && !eaiChopping && st.stuckTicks >= 25 && isFortCoreReachableCached(mob, fort, st, now)) {
        fallbackToCoreA = true
      }

      if (bestPA != null && !fallbackToCoreA) {
        if (curTgtA == null || !curTgtA.isPlayer() || !curTgtA.isAlive() || curTgtA.isSpectator() || curTgtA.isCreative() || distSq3(mob, curTgtA) > (36.0 * 36.0)) {
          mob.setTarget(bestPA)
          st.noLosTicks = 0
        }
        if (!eaiChopping && st.stuckTicks >= 15 && dist3(mob, bestPA) > 3.5 && mob.getNavigation().isDone()) {
          var movedA = mob.getNavigation().moveTo(bestPA, 1.15)
          if (!movedA) {
            var pdxA = bestPA.x - mob.x
            var pdzA = bestPA.z - mob.z
            var phA = Math.hypot(pdxA, pdzA)
            if (phA > 2.0) {
              var stepA = Math.min(12.0, phA)
              var wxA = mob.x + (pdxA / phA) * stepA
              var wzA = mob.z + (pdzA / phA) * stepA
              var wyA = bestPA.y
              try {
                var surfA = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, Math.floor(wxA), Math.floor(wzA))
                if (surfA >= -170 && surfA <= 572) wyA = surfA
              } catch (e) {}
              mob.getNavigation().moveTo(wxA, wyA, wzA, 1.15)
            }
          }
        }
      } else {
        if (curTgtA != null && (fallbackToCoreA || !curTgtA.isAlive() || !curTgtA.isPlayer() || (curTgtA.tags && curTgtA.tags.contains('ia_fort_core_anchor')) || distSq3(mob, curTgtA) > (36.0 * 36.0))) {
          mob.setTarget(null)
        }
        if (!eaiChopping && mob.getTarget() == null) {
          guideMobTowardCore(level, mob, fort, 1.15, st, now, false)
        }
      }
      return
    }

    var isBig = isFlyingOrBossMob(mob, info)
    var allowsTurrets = canTargetTurretsInSiege(mob)
    var losRange = isBig ? 40.0 : 28.0
    var keepRange = isBig ? 48.0 : 36.0
    var curTarget = mob.getTarget()
    if (curTarget != null) {
      var validPlayer = curTarget.isPlayer() && curTarget.isAlive() && !curTarget.isSpectator() && !curTarget.isCreative()
      var validTurret = allowsTurrets && isTurretEntity(curTarget) && curTarget.isAlive()
      var keep = (validPlayer || validTurret) && distSq3(mob, curTarget) <= (keepRange * keepRange)
      if (keep) {
        var hasLos = mob.getSensing().hasLineOfSight(curTarget) || distSq3(mob, curTarget) <= (2.25 * 2.25)
        if (hasLos) st.noLosTicks = 0
        else st.noLosTicks = (st.noLosTicks || 0) + 5
        if (st.noLosTicks >= 25) keep = false
      }
      if (keep && st.stuckTicks >= 20 && !isBig && isFortCoreReachableCached(mob, fort, st, now)) {
        keep = false
      }
      if (!keep) {
        mob.setTarget(null)
        curTarget = null
        st.noLosTicks = 0
      }
    }

    if (curTarget == null && st.stuckTicks < 20) {
      var bestP = null
      var bestDSq = losRange * losRange
      var hurtBy = mob.getLastHurtByMob ? mob.getLastHurtByMob() : null
      if (hurtBy != null && hurtBy.isAlive() && distSq3(mob, hurtBy) <= (40.0 * 40.0)) {
        var hurtPlayer = hurtBy.isPlayer() && !hurtBy.isSpectator() && !hurtBy.isCreative()
        var hurtTurret = allowsTurrets && isTurretEntity(hurtBy)
        if ((hurtPlayer || hurtTurret) && (mob.getSensing().hasLineOfSight(hurtBy) || distSq3(mob, hurtBy) <= (2.25 * 2.25))) {
          bestP = hurtBy
          bestDSq = distSq3(mob, hurtBy)
        }
      }
      if (!bestP) {
        var players = level.players
        for (var i = 0; i < players.size(); i++) {
          var p = players.get(i)
          if (!p || !p.isAlive() || p.isSpectator() || p.isCreative()) continue
          var dSq = distSq3(mob, p)
          if (dSq <= bestDSq && (dSq <= (2.25 * 2.25) || mob.getSensing().hasLineOfSight(p))) {
            bestDSq = dSq
            bestP = p
          }
        }
        if (allowsTurrets && (now - (st.turretScanTick || -100)) >= 20) {
          st.turretScanTick = now
          if (isRangedOrGunMob(mob)) {
            var tHit = findNearestVisibleTurret(level, mob, 32.0)
            if (tHit && (!bestP || (bestDSq > (12.0 * 12.0) && tHit.dSq <= bestDSq))) {
              bestP = tHit.turret
            }
          } else if (isSpiderMob(mob) && !bestP) {
            var tNear = findNearestVisibleTurret(level, mob, 24.0)
            if (tNear) {
              bestP = tNear.turret
            }
          }
        }
      }
      if (bestP) {
        mob.setTarget(bestP)
        curTarget = bestP
      }
    }

    if (curTarget == null) {
      guideMobTowardCore(level, mob, fort, 1.15, st, now, false)
    } else if (!isBig && st.stuckTicks >= 15 && dist3(mob, curTarget) > 3.5 && mob.getNavigation().isDone()) {
      mob.getNavigation().moveTo(curTarget, 1.15)
    }
  }

  ServerEvents.tick(function (event) {
    var server = event.server
    var now = server.tickCount
    if (now % 5 !== 0) return

    var activeSiegeKeys = Object.keys(IA.activeSieges)
    if (activeSiegeKeys.length === 0 && Object.keys(minerStates).length === 0 && Object.keys(breacherStates).length === 0 && Object.keys(demomanStates).length === 0 && Object.keys(combatStates).length === 0) return

    IA.safeCall('04c_breach:tick', function () {
      var seenMiners = {}
      var seenBreachers = {}
      var seenDemomen = {}
      var seenCombat = {}
      var entries = []
      var queuedUuids = {}
      var mobKeys = Object.keys(IA.activeMobs)
      for (var i = 0; i < mobKeys.length; i++) {
        var uuidStr = mobKeys[i]
        var info = IA.activeMobs[uuidStr]
        if (!info || !info.teamId) continue
        var siege = IA.activeSieges[info.teamId]
        if (!siege || siege.phase !== 'active') continue
        var fort = IA.forts[info.teamId]
        if (!fort) continue
        var level = server.getLevel(info.dim)
        if (!level) continue
        var ent = IA.getEntityByUuid(level, uuidStr)
        if (!ent || !ent.isAlive() || !(ent instanceof Mob)) continue

        queuedUuids[uuidStr] = true
        entries.push({ uuidStr: uuidStr, info: info, siege: siege, fort: fort, level: level, ent: ent })
      }

      // Fallback scan near active siege Fort Cores for any untagged summons/splits/custom modded hostiles
      for (var si = 0; si < activeSiegeKeys.length; si++) {
        var sTid = activeSiegeKeys[si]
        var sObj = IA.activeSieges[sTid]
        if (!sObj || sObj.phase !== 'active' || sObj.mode === 'pvp') continue
        var sFort = IA.forts[sTid]
        if (!sFort) continue
        var sLvl = server.getLevel(sFort.dim)
        if (!sLvl) continue
        var nearBox = new AABB(sFort.x - 7, sFort.y - 5, sFort.z - 7, sFort.x + 8, sFort.y + 8, sFort.z + 8)
        var nearEnts = sLvl.getEntities(null, nearBox)
        for (var ni = 0; ni < nearEnts.size(); ni++) {
          var ne = nearEnts.get(ni)
          if (!ne || !ne.isAlive() || !(ne instanceof Mob)) continue
          if (ne.tags && ne.tags.contains('ia_fort_core_anchor')) continue
          var nu = String(ne.uuid)
          if (queuedUuids[nu]) continue
          var isTaggedHostile = ne.tags && (ne.tags.contains('ia_siege_mob') || ne.tags.contains('ia_encounter_mob'))
          if (isTaggedHostile || (IA.isHostileEntity && IA.isHostileEntity(ne))) {
            queuedUuids[nu] = true
            entries.push({
              uuidStr: nu,
              info: {
                teamId: sTid,
                isBoss: !!(ne.tags && ne.tags.contains('ia_boss_mob')),
                siegeRole: null
              },
              siege: sObj,
              fort: sFort,
              level: sLvl,
              ent: ne
            })
          }
        }
      }

      for (var idx = 0; idx < entries.length; idx++) {
        var eItem = entries[idx]
        var u = eItem.uuidStr
        var ent = eItem.ent
        var inf = eItem.info
        try {
          if (!ent.tags || !ent.tags.contains('ia_siege_ai_prepped')) {
            IA.prepareSiegeMobPostSpawn(eItem.level, ent, { teamId: inf.teamId, siegeRole: inf.siegeRole })
          }
          var isMiner = inf.siegeRole === 'miner' || (ent.tags && ent.tags.contains('ia_siege_miner'))
          var isDemoman = inf.siegeRole === 'demoman' || (ent.tags && ent.tags.contains('ia_siege_demoman')) || String(ent.type) === 'born_in_chaos_v1:skeleton_demoman'
          var isBreacher = inf.siegeRole === 'breacher' || (ent.tags && ent.tags.contains('ia_siege_breacher'))

          if (isMiner) {
            seenMiners[u] = true
            tickSiegeMiner(server, eItem.level, ent, u, eItem.fort, eItem.siege, now)
          } else if (isDemoman) {
            seenDemomen[u] = true
            tickSiegeDemoman(server, eItem.level, ent, u, eItem.fort, eItem.siege, now)
          } else if (isBreacher) {
            seenBreachers[u] = true
            tickSiegeBreacher(server, eItem.level, ent, u, eItem.fort, eItem.siege, now)
          } else {
            seenCombat[u] = true
            tickSiegeCombatMob(eItem.server || server, eItem.level, ent, u, eItem.fort, eItem.siege, inf, now)
          }
        } catch (mobErr) {
          IA.logError('04c_breach:mobTick', mobErr)
        }
      }

      var mKeys = Object.keys(minerStates)
      for (var j = 0; j < mKeys.length; j++) {
        if (!seenMiners[mKeys[j]]) delete minerStates[mKeys[j]]
      }
      var bKeys = Object.keys(breacherStates)
      for (var k = 0; k < bKeys.length; k++) {
        if (!seenBreachers[bKeys[k]]) delete breacherStates[bKeys[k]]
      }
      var dKeys = Object.keys(demomanStates)
      for (var d = 0; d < dKeys.length; d++) {
        if (!seenDemomen[dKeys[d]]) delete demomanStates[dKeys[d]]
      }
      var cKeys = Object.keys(combatStates)
      for (var c = 0; c < cKeys.length; c++) {
        if (!seenCombat[cKeys[c]]) delete combatStates[cKeys[c]]
      }
    })
  })

  IA.tickSiegeCombatMob = tickSiegeCombatMob
  IA.guideMobTowardCore = guideMobTowardCore
  IA.isInOrAdjacentToFortInner = isInOrAdjacentToFortInner
  IA.hasWallAheadForBomber = hasWallAheadForBomber
  IA.findMinerWallBlockAhead = findMinerWallBlockAhead
  IA.tickSiegeDemoman = tickSiegeDemoman
  IA.getDemomanState = function (uuidStr) { return demomanStates[String(uuidStr)] || null }
  IA.canTargetTurretsInSiege = canTargetTurretsInSiege
})()
