// priority: 735
// Industrial Archipelago — Per-Siege Configurable Modifiers, Helldivers Orbital Drop-Pods,
// External Sally-Out Objectives (Mortar, Obelisk, EMP Jammer) & Silent Directional Flanks

;(function () {
  var IA = global.IA
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  var Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  var SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  var SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  var HeightmapTypes = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var ExplosionInteraction = Java.loadClass('net.minecraft.world.level.Level$ExplosionInteraction')
  var EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')

  function lookupSoundOr(idStr, fallback) {
    try {
      var rl = ResourceLocation.parse(idStr)
      if (BuiltInRegistries.SOUND_EVENT.containsKey(rl)) return BuiltInRegistries.SOUND_EVENT.get(rl)
    } catch (e) {}
    return fallback
  }
  function lookupParticleOr(idStr, fallback) {
    try {
      var rl = ResourceLocation.parse(idStr)
      if (BuiltInRegistries.PARTICLE_TYPE.containsKey(rl)) return BuiltInRegistries.PARTICLE_TYPE.get(rl)
    } catch (e) {}
    return fallback
  }

  var CBC_SOUND_FIRE_MORTAR = lookupSoundOr('createbigcannons:fire_drop_mortar', SoundEvents.FIREWORK_ROCKET_LAUNCH)
  var CBC_SOUND_SHELL_FLYING = lookupSoundOr('createbigcannons:shell_flying', SoundEvents.FIREWORK_ROCKET_LAUNCH)
  var CAT_SPARK = lookupParticleOr('cataclysm:spark', ParticleTypes.ELECTRIC_SPARK)
  var CAT_EM_PULSE = lookupParticleOr('cataclysm:em_pulse', ParticleTypes.SONIC_BOOM)
  var CAT_EMP_SOUND = lookupSoundOr('cataclysm:emp_activated', SoundEvents.WARDEN_SONIC_BOOM)

  var ATTR_SCALE = ResourceLocation.parse('minecraft:generic.scale')
  var ATTR_MAX_HEALTH = ResourceLocation.parse('minecraft:generic.max_health')
  var ATTR_ARMOR = ResourceLocation.parse('minecraft:generic.armor')
  var ATTR_KNOCKBACK_RES = ResourceLocation.parse('minecraft:generic.knockback_resistance')

  var TurretEntity = null
  var TurretEnableType = null
  try { TurretEntity = Java.loadClass('com.entropy.tacz_turrets.turret.TurretEntity') } catch (e) {}
  try { TurretEnableType = Java.loadClass('com.entropy.tacz_turrets.turret.TurretEnableType') } catch (e) {}

  var SIEGE_MODIFIERS = {
    orbital_drop:      { id: 'orbital_drop',      name: 'Orbital Drop-Pods',  minStage: 2, desc: 'All wave mobs descend from the sky in flaming drop-pods.' },
    artillery_barrage: { id: 'artillery_barrage', name: 'Artillery Barrage',  minStage: 2, desc: 'Spawns 1-2 external Siege Mortars.' },
    necrotic_conduit:  { id: 'necrotic_conduit',  name: 'Necrotic Conduit',   minStage: 2, desc: 'Spawns 2 external Necrotic Obelisks.' },
    emp_blackout:      { id: 'emp_blackout',      name: 'EMP Blackout',       minStage: 5, desc: 'Spawns an external EMP Jammer targeting Fort turrets.' },
    sapper_swarm:      { id: 'sapper_swarm',      name: 'Sapper Swarm',       minStage: 1, desc: 'Extra Builders & Sappers.' },
    heavy_vanguard:    { id: 'heavy_vanguard',    name: 'Heavy Vanguard',     minStage: 2, desc: 'Extra 3x3 Heavy Miners & Ballistic Lobbers.' }
  }
  IA.SIEGE_MODIFIERS = SIEGE_MODIFIERS
  IA.forcedNextModifiers = {} // teamId -> [modifierId, ...]
  IA.activeDropPods = []      // [{ dim, teamId, encInstId, x, y, z, ticksLeft, totalTicks, mobSpec }]
  IA.empJammedTurrets = {}    // turretUuid -> { dim, unjamAtTick, teamId }
  IA.empShockwaves = []       // [{ dim, x, y, z, step, maxSteps }]

  function hasActiveEmpForTeam(teamId) {
    if (!teamId || !IA.activeSieges || !IA.activeSieges[teamId]) return false
    var objs = IA.activeSieges[teamId].objectives
    if (!objs) return false
    var keys = Object.keys(objs)
    for (var i = 0; i < keys.length; i++) {
      if (objs[keys[i]].type === 'emp') return true
    }
    return false
  }
  IA.hasActiveEmpForTeam = hasActiveEmpForTeam

  IA.launchSiegeMortarShell = function (level, fort, obj, ownerEnt, tx, ty, tz) {
    if (!level || !fort || !obj) return null
    var sx = obj.x + 0.5
    var sy = obj.y + 3.8
    var sz = obj.z + 0.5
    try {
      level.playSound(null, sx, sy, sz, CBC_SOUND_FIRE_MORTAR, SoundSource.HOSTILE, 2.5, 0.85)
      level.playSound(null, fort.x + 0.5, fort.y + 1.5, fort.z + 0.5, CBC_SOUND_FIRE_MORTAR, SoundSource.HOSTILE, 1.0, 0.75)
      level.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, sx, sy, sz, 10, 0.35, 0.5, 0.35, 0.04)
      level.sendParticles(ParticleTypes.FLAME, sx, sy, sz, 8, 0.25, 0.4, 0.25, 0.06)
    } catch (eFx) {}

    try {
      var shell = level.createEntity('createbigcannons:drop_mortar_shell')
      if (!shell) return null
      shell.setPos(sx, sy, sz)
      try {
        shell.setFuze(Item.of('createbigcannons:impact_fuze', 1))
      } catch (eFz) {}

      // Exact ballistic arc solution for CBC drag=0.01, gravity=0.05, flightTime=50 ticks
      var T = 50.0
      var d = 0.01
      var g = 0.05
      var S = (1.0 - Math.pow(1.0 - d, T)) / d
      var vx = ((tx + 0.5) - sx) / S
      var vz = ((tz + 0.5) - sz) / S
      var vy = (((ty + 0.5) - sy) + (g / d) * (T - S)) / S
      var vel = new Vec3(vx, vy, vz)
      shell.setDeltaMovement(vel)
      try {
        if (shell.setOrientation) shell.setOrientation(vel.normalize())
      } catch (eOri) {}
      try {
        if (ownerEnt && shell.setOwner) shell.setOwner(ownerEnt)
      } catch (eOwn) {}
      shell.addTag('ia_siege_mortar_shell')
      level.addFreshEntity(shell)
      return shell
    } catch (eSh) {
      IA.logError('04d_siege:launchMortarShell', eSh)
    }
    return null
  }

  function emitScaledEmPulse(level, x, y, z, scale) {
    try {
      var pls = level.players
      for (var i = 0; i < pls.size(); i++) {
        var pl = pls.get(i)
        if (!pl) continue
        if (Math.hypot(pl.x - x, pl.z - z) > 140) continue
        level['sendParticles(net.minecraft.server.level.ServerPlayer,net.minecraft.core.particles.ParticleOptions,boolean,double,double,double,int,double,double,double,double)'](
          pl, CAT_EM_PULSE, true, x, y, z, 0, 0.0, scale, 0.0, 1.0
        )
      }
      level.sendParticles(CAT_SPARK, x, y, z, 18, 1.2, 0.9, 1.2, 0.14)
    } catch (eEm) {
      IA.logError('04d_siege:emitEmPulse', eEm)
    }
  }

  function triggerEmpShockwave(level, ox, oy, oz, fort) {
    if (!level) return
    try {
      var now = level.server ? level.server.tickCount : 0
      level.playSound(null, ox + 0.5, oy + 2.0, oz + 0.5, CAT_EMP_SOUND, SoundSource.HOSTILE, 2.5, 0.9)
      level.playSound(null, ox + 0.5, oy + 2.0, oz + 0.5, SoundEvents.BEACON_DEACTIVATE, SoundSource.HOSTILE, 1.8, 0.55)
      if (fort) {
        level.playSound(null, fort.x + 0.5, fort.y + 1.5, fort.z + 0.5, CAT_EMP_SOUND, SoundSource.HOSTILE, 1.8, 0.95)
        level.playSound(null, fort.x + 0.5, fort.y + 1.5, fort.z + 0.5, SoundEvents.BEACON_DEACTIVATE, SoundSource.HOSTILE, 1.6, 0.6)
      }
      IA.empShockwaves.push({
        dim: String(level.dimension),
        x: ox + 0.5,
        y: oy + 2.5,
        z: oz + 0.5,
        pulsesLeft: 3,
        nextPulseTick: now,
        scale: 5.0
      })
    } catch (e) {}
  }
  IA.triggerEmpShockwave = triggerEmpShockwave

  var shieldMsgCooldowns = {} // playerUuid -> tick

  var OBJ_LABELS = {
    mortar:  '§c§l[SIEGE MORTAR]',
    obelisk: '§5§l[NECROTIC OBELISK]',
    emp:     '§b§l[EMP JAMMER]'
  }
  var OBJ_NAMES = {
    mortar:  'Siege Mortar',
    obelisk: 'Necrotic Obelisk',
    emp:     'EMP Jammer'
  }

  var COMPASS_VECTORS = ['NORTH', 'EAST', 'SOUTH', 'WEST']

  // --- Per-Siege Config & Modifier Resolution ---
  IA.resolveSiegeConfig = function (teamId, stage, encounter) {
    var cfg = (encounter && encounter.siegeConfig) ? encounter.siegeConfig : {}
    var st = Math.max(1, Math.floor(stage || 1))
    var mods = []

    if (IA.forcedNextModifiers[teamId] && IA.forcedNextModifiers[teamId].length > 0) {
      mods = IA.forcedNextModifiers[teamId].slice()
      delete IA.forcedNextModifiers[teamId]
    } else if (Array.isArray(cfg.modifiers)) {
      mods = cfg.modifiers.slice()
    } else if (cfg.rollRandomModifiers !== false) {
      var eligible = []
      var allKeys = Object.keys(SIEGE_MODIFIERS)
      for (var i = 0; i < allKeys.length; i++) {
        var m = SIEGE_MODIFIERS[allKeys[i]]
        if (st >= m.minStage) eligible.push(m.id)
      }
      var targetCount = st >= 5 ? 2 : 1
      while (mods.length < targetCount && eligible.length > 0) {
        var pickIdx = Math.floor(Math.random() * eligible.length)
        mods.push(eligible.splice(pickIdx, 1)[0])
      }
    }

    return {
      modifiers: mods,
      objectives: Array.isArray(cfg.objectives) ? cfg.objectives.slice() : [],
      waveObjectives: cfg.waveObjectives || {},
      waveModifiers: cfg.waveModifiers || {},
      injectDefaultSpecialists: cfg.injectDefaultSpecialists !== false,
      exactCounts: !!cfg.exactCounts,
      requireObjectiveKillForWave: !!cfg.requireObjectiveKillForWave
    }
  }

  IA.hasSiegeModifier = function (siege, modId, waveIndexOpt) {
    if (!siege) return false
    if (siege.modifiers && siege.modifiers.indexOf(modId) !== -1) return true
    if (waveIndexOpt != null && siege.waveModifiers) {
      var wm = siege.waveModifiers[waveIndexOpt]
      if (Array.isArray(wm) && wm.indexOf(modId) !== -1) return true
    }
    return false
  }

  // --- Silent Directional Assault Vectors ---
  IA.pickAssaultVector = function (siege) {
    var prev = siege ? siege.assaultVector : null
    var choices = []
    for (var i = 0; i < COMPASS_VECTORS.length; i++) {
      if (COMPASS_VECTORS[i] !== prev) choices.push(COMPASS_VECTORS[i])
    }
    var pick = choices[Math.floor(Math.random() * choices.length)] || 'NORTH'
    if (siege) siege.assaultVector = pick
    return pick
  }

  var FORT_RING_OFFSETS = []
  for (var rdx = -3; rdx <= 3; rdx++) {
    for (var rdz = -3; rdz <= 3; rdz++) {
      if (Math.max(Math.abs(rdx), Math.abs(rdz)) >= 2) {
        FORT_RING_OFFSETS.push([rdx, rdz])
      }
    }
  }

  function offsetMatchesVector(dx, dz, vector, isFlanker) {
    var primary = false
    if (vector === 'NORTH') primary = dz < 0 && Math.abs(dz) >= Math.abs(dx)
    else if (vector === 'SOUTH') primary = dz > 0 && Math.abs(dz) >= Math.abs(dx)
    else if (vector === 'WEST') primary = dx < 0 && Math.abs(dx) >= Math.abs(dz)
    else if (vector === 'EAST') primary = dx > 0 && Math.abs(dx) >= Math.abs(dz)
    return isFlanker ? !primary : primary
  }

  IA.pickDirectionalFortRingPos = function (level, fort, vector, isFlanker) {
    if (!level || !fort) return { x: 0, y: 80, z: 0 }
    if (!vector) {
      return IA.pickFortRingSpawnPos ? IA.pickFortRingSpawnPos(level, fort) : { x: fort.x + 32, y: fort.y, z: fort.z }
    }
    var matching = []
    for (var i = 0; i < FORT_RING_OFFSETS.length; i++) {
      var off = FORT_RING_OFFSETS[i]
      if (offsetMatchesVector(off[0], off[1], vector, !!isFlanker)) matching.push(off)
    }
    if (matching.length === 0) matching = FORT_RING_OFFSETS

    var centerCx = fort.x >> 4
    var centerCz = fort.z >> 4
    var innerMinX = (centerCx - 1) * 16
    var innerMaxX = (centerCx + 2) * 16 - 1
    var innerMinZ = (centerCz - 1) * 16
    var innerMaxZ = (centerCz + 2) * 16 - 1

    for (var attempt = 0; attempt < 16; attempt++) {
      var pair = matching[Math.floor(Math.random() * matching.length)]
      var wx = ((centerCx + pair[0]) << 4) + 2 + Math.floor(Math.random() * 12)
      var wz = ((centerCz + pair[1]) << 4) + 2 + Math.floor(Math.random() * 12)
      if (wx >= (innerMinX - 2) && wx <= (innerMaxX + 2) && wz >= (innerMinZ - 2) && wz <= (innerMaxZ + 2)) continue
      var wy = IA.clampY(fort.y)
      try {
        var surf = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, wx, wz)
        if (surf >= -170 && surf <= 572) wy = surf
      } catch (e) {}
      try {
        if (!level.getBlockState(new BlockPos(wx, wy - 1, wz)).getFluidState().isEmpty()) continue
        if (!level.getBlockState(new BlockPos(wx, wy, wz)).getFluidState().isEmpty()) continue
      } catch (e2) {}
      return { x: wx, y: wy, z: wz }
    }
    return IA.pickFortRingSpawnPos ? IA.pickFortRingSpawnPos(level, fort) : { x: fort.x + 32, y: fort.y, z: fort.z }
  }

  // --- Helldivers-Style Orbital Drop-Pods ---
  IA.pickOrbitalDropPos = function (level, fort) {
    var centerCx = fort.x >> 4
    var centerCz = fort.z >> 4
    var innerMinX = (centerCx - 1) * 16 + 2
    var innerMaxX = (centerCx + 2) * 16 - 3
    var innerMinZ = (centerCz - 1) * 16 + 2
    var innerMaxZ = (centerCz + 2) * 16 - 3

    for (var attempt = 0; attempt < 18; attempt++) {
      var inInner = Math.random() < 0.65
      var wx, wz
      if (inInner) {
        wx = innerMinX + Math.floor(Math.random() * Math.max(1, innerMaxX - innerMinX + 1))
        wz = innerMinZ + Math.floor(Math.random() * Math.max(1, innerMaxZ - innerMinZ + 1))
        if (Math.abs(wx - fort.x) <= 1 && Math.abs(wz - fort.z) <= 1) continue
      } else {
        var rp = IA.pickFortRingSpawnPos ? IA.pickFortRingSpawnPos(level, fort) : { x: fort.x + 32, y: fort.y, z: fort.z }
        wx = rp.x
        wz = rp.z
      }
      var wy = IA.clampY(fort.y)
      try {
        var surf = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, wx, wz)
        if (surf >= -170 && surf <= 572) wy = surf
      } catch (e) {}
      try {
        var fl = level.getBlockState(new BlockPos(wx, wy - 1, wz))
        var ft = level.getBlockState(new BlockPos(wx, wy, wz))
        if (!fl.getFluidState().isEmpty() || !ft.getFluidState().isEmpty()) continue
        var fId = String(fl.block.id)
        if (fId === 'kubejs:fort_core' || fId.startsWith('lootr:')) continue
      } catch (e2) {}
      return { x: wx, y: Math.min(568, wy), z: wz }
    }
    return { x: fort.x + 8, y: Math.min(568, fort.y + 1), z: fort.z + 8 }
  }

  IA.scheduleOrbitalDropPod = function (server, level, fort, siege, encInst, mobSpec) {
    if (!level || !fort || !mobSpec) return null
    var land = IA.pickOrbitalDropPos(level, fort)
    var pod = {
      dim: String(level.dimension),
      teamId: fort.teamId,
      encInstId: encInst ? encInst.id : (mobSpec.opts ? mobSpec.opts.encounterId : null),
      x: land.x,
      y: land.y,
      z: land.z,
      ticksLeft: 36,
      totalTicks: 36,
      mobSpec: mobSpec
    }
    IA.activeDropPods.push(pod)
    try {
      level.playSound(null, land.x + 0.5, Math.min(572, land.y + 18), land.z + 0.5, SoundEvents.FIREWORK_ROCKET_LAUNCH, SoundSource.HOSTILE, 0.9, 0.55)
    } catch (e) {}
    return pod
  }

  IA.countPendingDropPodsForEncounter = function (encInstId) {
    if (!encInstId || IA.activeDropPods.length === 0) return 0
    var cnt = 0
    for (var i = 0; i < IA.activeDropPods.length; i++) {
      if (IA.activeDropPods[i].encInstId === encInstId) cnt++
    }
    return cnt
  }

  function clearDropPodsForTeam(teamId) {
    if (!teamId) {
      IA.activeDropPods = []
      return
    }
    IA.activeDropPods = IA.activeDropPods.filter(function (p) { return p.teamId !== teamId })
  }

  // --- EMP Turret Jam & Crash-Safe Restoration ---
  IA.jamTurretEmp = function (turret, durationTicks, teamId) {
    if (!turret || !TurretEnableType) return false
    try {
      var u = String(turret.uuid)
      if (!turret.persistentData.contains('ia_emp_prev_enable')) {
        var prevName = String(turret.getEnableType().name())
        turret.persistentData.putString('ia_emp_prev_enable', prevName)
      }
      turret.addTag('ia_emp_jammed')
      turret.setEnableType(TurretEnableType.ALWAYS_OFF)
      turret.setTarget(null)
      try {
        var es = turret.getEnergyStorage()
        if (es) {
          var curE = Number(es.getEnergyStored() || 0)
          if (curE > 0) es.setEnergy(Math.max(0, Math.floor(curE * 0.65)))
        }
      } catch (eEn) {}
      var now = turret.level.server ? turret.level.server.tickCount : 0
      IA.empJammedTurrets[u] = {
        dim: String(turret.level.dimension),
        unjamAtTick: now + (durationTicks || 160),
        teamId: teamId || ''
      }
      return true
    } catch (e) {
      IA.logError('04d_siege:jamTurretEmp', e)
    }
    return false
  }

  IA.unjamTurretEmp = function (turret) {
    if (!turret || !TurretEnableType) return false
    try {
      var u = String(turret.uuid)
      var prev = turret.persistentData.contains('ia_emp_prev_enable')
        ? String(turret.persistentData.getString('ia_emp_prev_enable'))
        : 'ALWAYS_ON'
      var restored = TurretEnableType.ALWAYS_ON
      try { restored = TurretEnableType.valueOf(prev) } catch (eVal) {}
      turret.setEnableType(restored)
      turret.removeTag('ia_emp_jammed')
      turret.persistentData.remove('ia_emp_prev_enable')
      delete IA.empJammedTurrets[u]
      return true
    } catch (e) {
      IA.logError('04d_siege:unjamTurretEmp', e)
    }
    return false
  }

  function unjamAllTurretsForTeam(server, teamId) {
    if (!server) return
    var keys = Object.keys(IA.empJammedTurrets)
    for (var i = 0; i < keys.length; i++) {
      var u = keys[i]
      var rec = IA.empJammedTurrets[u]
      if (teamId && rec.teamId !== teamId) continue
      var lvl = server.getLevel(rec.dim)
      if (lvl) {
        var t = IA.getEntityByUuid(lvl, u)
        if (t) IA.unjamTurretEmp(t)
        else delete IA.empJammedTurrets[u]
      } else {
        delete IA.empJammedTurrets[u]
      }
    }
  }
  IA.unjamAllTurretsForTeam = unjamAllTurretsForTeam

  // --- External Sally-Out Objectives (Mortar, Obelisk, EMP Jammer) ---
  function pickObjectiveSpawnPos(level, fort, siege) {
    var centerCx = fort.x >> 4
    var centerCz = fort.z >> 4
    var existingObjs = (siege && siege.objectives) ? Object.keys(siege.objectives).map(function (k) { return siege.objectives[k] }) : []

    for (var attempt = 0; attempt < 24; attempt++) {
      var off = FORT_RING_OFFSETS[Math.floor(Math.random() * FORT_RING_OFFSETS.length)]
      var wx = ((centerCx + off[0]) << 4) + 4 + Math.floor(Math.random() * 8)
      var wz = ((centerCz + off[1]) << 4) + 4 + Math.floor(Math.random() * 8)
      var dist = Math.hypot(wx - fort.x, wz - fort.z)
      if (dist < 24 || dist > 48) continue
      if (IA.isNearFactoryOpacClaim && IA.isNearFactoryOpacClaim(level, wx, wz, 0)) continue

      var tooClose = false
      for (var ei = 0; ei < existingObjs.length; ei++) {
        if (Math.hypot(wx - existingObjs[ei].x, wz - existingObjs[ei].z) < 12) {
          tooClose = true
          break
        }
      }
      if (tooClose) continue

      var wy = IA.clampY(fort.y)
      try {
        var surf = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, wx, wz)
        if (surf >= -170 && surf <= 568) wy = surf
      } catch (e) {}
      try {
        var fl = level.getBlockState(new BlockPos(wx, wy - 1, wz))
        var ft = level.getBlockState(new BlockPos(wx, wy, wz))
        if (!fl.getFluidState().isEmpty() || !ft.getFluidState().isEmpty()) continue
      } catch (e2) {}
      return { x: wx, y: wy, z: wz }
    }
    var fb = IA.pickFortRingSpawnPos ? IA.pickFortRingSpawnPos(level, fort) : { x: fort.x + 32, y: fort.y, z: fort.z }
    return { x: fb.x, y: fb.y, z: fb.z }
  }

  function placeObjectivePedestal(server, level, fort, siege, x, y, z, objType) {
    var coords = []
    var glassBlock = objType === 'mortar'
      ? Blocks.RED_STAINED_GLASS.defaultBlockState()
      : (objType === 'obelisk' ? Blocks.PURPLE_STAINED_GLASS.defaultBlockState() : Blocks.CYAN_STAINED_GLASS.defaultBlockState())
    var iron = Blocks.IRON_BLOCK.defaultBlockState()
    var beacon = Blocks.BEACON.defaultBlockState()
    var air = Blocks.AIR.defaultBlockState()

    // 3x3 real iron pyramid base at y for genuine Minecraft Beacon beam
    for (var dx = -1; dx <= 1; dx++) {
      for (var dz = -1; dz <= 1; dz++) {
        var bpBase = new BlockPos(x + dx, y, z + dz)
        var curBase = level.getBlockState(bpBase)
        var baseId = String(curBase.block.id)
        if (baseId === 'kubejs:fort_core' || baseId.startsWith('lootr:')) continue
        if (curBase.isAir() || curBase.canBeReplaced() || !curBase.hasBlockEntity()) {
          if (IA.placeTempSiegeBlock && IA.placeTempSiegeBlock(server, level, fort, siege, bpBase, iron)) {
            coords.push({ x: bpBase.x, y: bpBase.y, z: bpBase.z, dim: String(level.dimension) })
          } else {
            level.setBlock(bpBase, iron, 3)
            coords.push({ x: bpBase.x, y: bpBase.y, z: bpBase.z, dim: String(level.dimension) })
          }
        }
      }
    }

    // Beacon at y+1, colored stained glass cap at y+2
    var defs = [
      { pos: new BlockPos(x, y + 1, z), st: beacon },
      { pos: new BlockPos(x, y + 2, z), st: glassBlock }
    ]
    for (var i = 0; i < defs.length; i++) {
      var d = defs[i]
      if (IA.placeTempSiegeBlock && IA.placeTempSiegeBlock(server, level, fort, siege, d.pos, d.st)) {
        coords.push({ x: d.pos.x, y: d.pos.y, z: d.pos.z, dim: String(level.dimension) })
      } else {
        level.setBlock(d.pos, d.st, 3)
        coords.push({ x: d.pos.x, y: d.pos.y, z: d.pos.z, dim: String(level.dimension) })
      }
    }

    // Clear 3x4x3 air pocket above the glass so the objective NEVER suffocates
    for (var ax = -1; ax <= 1; ax++) {
      for (var az = -1; az <= 1; az++) {
        for (var ay = 3; ay <= 6; ay++) {
          var ap = new BlockPos(x + ax, y + ay, z + az)
          var ast = level.getBlockState(ap)
          if (ast.isAir()) continue
          var aId = String(ast.block.id)
          if (aId === 'kubejs:fort_core' || aId.startsWith('lootr:') || ast.hasBlockEntity()) continue
          if (ast.canBeReplaced() || aId.indexOf('leaves') !== -1 || aId.indexOf('log') !== -1 || aId.indexOf('snow') !== -1 || aId.indexOf('grass') !== -1 || aId.indexOf('bush') !== -1) {
            level.setBlock(ap, air, 3)
          }
        }
      }
    }

    // Clear leaves/replaceable blocks straight up above beacon column for sky access
    try {
      var topH = Math.min(572, level.getHeight(HeightmapTypes.MOTION_BLOCKING, x, z))
      for (var sy = y + 3; sy <= topH; sy++) {
        var sp = new BlockPos(x, sy, z)
        var sst = level.getBlockState(sp)
        if (sst.isAir()) continue
        var sId = String(sst.block.id)
        if (sId === 'kubejs:fort_core' || sId.startsWith('lootr:') || sst.hasBlockEntity()) continue
        if (sst.canBeReplaced() || sId.indexOf('leaves') !== -1 || sId.indexOf('snow') !== -1) {
          level.setBlock(sp, air, 3)
        }
      }
    } catch (eSky) {}

    return coords
  }

  function clearObjectivePedestal(server, level, fort, obj) {
    if (!obj || !obj.pedestal || !level) return
    var air = Blocks.AIR.defaultBlockState()
    for (var i = 0; i < obj.pedestal.length; i++) {
      var p = obj.pedestal[i]
      var bp = new BlockPos(p.x, p.y, p.z)
      try {
        if (IA.removeTempSiegeBlockEntry) IA.removeTempSiegeBlockEntry(server, fort, bp)
        level.setBlock(bp, air, 3)
        level.sendParticles(ParticleTypes.CLOUD, p.x + 0.5, p.y + 0.5, p.z + 0.5, 3, 0.2, 0.2, 0.2, 0.02)
      } catch (e) {}
    }
  }

  IA.spawnSiegeObjective = function (server, level, fort, siege, objType, stageOpt, waveIndexOpt) {
    if (!server || !level || !fort || !siege) return null
    var t = String(objType || 'mortar').toLowerCase()
    if (t !== 'mortar' && t !== 'obelisk' && t !== 'emp') t = 'mortar'
    if (!siege.objectives) siege.objectives = {}

    var pos = pickObjectiveSpawnPos(level, fort, siege)
    var pedestal = placeObjectivePedestal(server, level, fort, siege, pos.x, pos.y, pos.z, t)

    // Non-golem hostile-team entity (minecraft:witch) so siege zombies never target objectives
    var objMob = level.createEntity('minecraft:witch')
    if (!objMob) return null
    // Perched cleanly above the stained glass cap (y + 3.0) with noGravity so zero suffocation
    objMob.setPos(pos.x + 0.5, pos.y + 3.0, pos.z + 0.5)
    objMob.setNoAi(true)
    objMob.setSilent(true)
    objMob.setNoGravity(true)
    objMob.setPersistenceRequired()
    objMob.setCustomName(OBJ_LABELS[t])
    objMob.setCustomNameVisible(true)
    objMob.addTag('ia_siege_objective')
    objMob.addTag('ia_siege_obj_' + t)
    objMob.addTag('ia_siege_obj_team_' + fort.teamId)

    try {
      var helmId = t === 'mortar' ? 'minecraft:tnt' : (t === 'obelisk' ? 'minecraft:crying_obsidian' : 'minecraft:lightning_rod')
      objMob.setItemSlot(EquipmentSlot.HEAD, Item.of(helmId, 1))
      objMob.setDropChance(EquipmentSlot.HEAD, 0.0)
    } catch (eEq) {}

    var st = Math.max(1, Math.floor(stageOpt || 1))
    var targetHp = t === 'mortar' ? (120 + st * 25) : (t === 'emp' ? (110 + st * 22) : (100 + st * 20))
    var maxHpInst = IA.getAttributeHolder(objMob, ATTR_MAX_HEALTH)
    if (maxHpInst) {
      maxHpInst.setBaseValue(targetHp)
      objMob.setHealth(targetHp)
    }
    var scaleInst = IA.getAttributeHolder(objMob, ATTR_SCALE)
    if (scaleInst) scaleInst.setBaseValue(1.15)
    IA.addAttrMod(objMob, ATTR_ARMOR, 'ia_obj_armor', 4.0, 'addition')
    IA.addAttrMod(objMob, ATTR_KNOCKBACK_RES, 'ia_obj_kb', 1.0, 'addition')

    level.addFreshEntity(objMob)
    try {
      var sTeam = IA.getOrCreateSiegeTeam ? IA.getOrCreateSiegeTeam(server) : null
      if (sTeam) server.getScoreboard().addPlayerToTeam(objMob.getStringUUID(), sTeam)
    } catch (eTeam) {}
    try {
      objMob.addEffect(new MobEffectInstance(MobEffects.GLOWING, 72000, 0, false, false))
    } catch (eGlow) {}

    var uuidStr = String(objMob.uuid)
    var rec = {
      uuid: uuidStr,
      teamId: fort.teamId,
      type: t,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      dim: String(level.dimension),
      pedestal: pedestal,
      waveIndex: waveIndexOpt != null ? waveIndexOpt : -1,
      actionCd: t === 'emp' ? 2 : (t === 'obelisk' ? 10 : 12),
      mortarTarget: null,
      mortarDelay: 0,
      empTelegraph: 0,
      empActivated: false
    }
    siege.objectives[uuidStr] = rec

    var pls = IA.getTeamPlayers(server, fort.teamId)
    for (var i = 0; i < pls.length; i++) {
      pls[i].tell('§c§l[SALLY-OUT OBJECTIVE] §e' + OBJ_NAMES[t] + ' §fdeployed at §eX: ' + pos.x + ', Z: ' + pos.z + ' §7(Shielded >18b — push out to destroy!)')
    }
    return rec
  }

  IA.countActiveSiegeObjectives = function (teamId, waveIndexOpt) {
    if (!teamId || !IA.activeSieges || !IA.activeSieges[teamId]) return 0
    var objs = IA.activeSieges[teamId].objectives
    if (!objs) return 0
    var keys = Object.keys(objs)
    if (waveIndexOpt == null) return keys.length
    var cnt = 0
    for (var i = 0; i < keys.length; i++) {
      if (objs[keys[i]].waveIndex === waveIndexOpt) cnt++
    }
    return cnt
  }

  function warnShieldedAttacker(player, target) {
    if (!player || !player.isPlayer()) return
    var now = player.level.server ? player.level.server.tickCount : 0
    var u = String(player.uuid)
    if ((shieldMsgCooldowns[u] || -100) <= now) {
      shieldMsgCooldowns[u] = now + 60
      player.tell('§e[Objective Shield] §7Reduced damage (>18b)! Move within §f18 blocks §7to break the shield.')
    }
    try {
      target.level.playSound(null, target.x, target.y + 1.0, target.z, SoundEvents.SHIELD_BLOCK, SoundSource.BLOCKS, 0.9, 1.2)
      target.level.sendParticles(ParticleTypes.ENCHANTED_HIT, target.x, target.y + 1.1, target.z, 8, 0.4, 0.4, 0.4, 0.1)
    } catch (e) {}
  }

  // Anti-Snipe Shield for TaCZ firearms (>18b -> 85% reduction, no headshot)
  try {
    NativeEvents.onEvent('com.tacz.guns.api.event.common.EntityHurtByGunEvent$Pre', function (event) {
      IA.safeCall('04d_siege:objGunShield', function () {
        if (!event.getLogicalSide().isServer()) return
        var target = event.getHurtEntity()
        if (!target || !target.tags || !target.tags.contains('ia_siege_objective')) return
        var attacker = event.getAttacker()
        if (!attacker) return
        var dx = attacker.x - target.x
        var dy = attacker.y - target.y
        var dz = attacker.z - target.z
        var dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (dist > 18.0) {
          event.setBaseAmount(event.getBaseAmount() * 0.15)
          event.setHeadshot(false)
          warnShieldedAttacker(attacker, target)
        }
      })
    })
  } catch (e) {
    IA.logError('04d_siege:registerGunShieldHook', e)
  }

  // Anti-Snipe Shield for non-TaCZ hits (>18b -> 85% reduction; <=18b melee/explosion -> +25% bonus)
  EntityEvents.beforeHurt(function (event) {
    var shouldCancel = false
    IA.safeCall('04d_siege:objShield', function () {
      var target = event.getEntity()
      if (!target || target.level.clientSide || !target.tags || !target.tags.contains('ia_siege_objective')) return
      var src = event.getSource()
      if (!src) return
      var dmgType = String(src.getType())
      if (dmgType === 'inWall' || dmgType === 'cramming' || dmgType === 'drown') {
        shouldCancel = true
        return
      }
      if (dmgType.indexOf('bullet') !== -1 || dmgType.indexOf('tacz') !== -1) return

      var attacker = src.getActual()
      if (!attacker) return
      var dx = attacker.x - target.x
      var dy = attacker.y - target.y
      var dz = attacker.z - target.z
      var dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
      if (dist > 18.0) {
        event.setDamage(event.getDamage() * 0.15)
        warnShieldedAttacker(attacker, target)
      } else {
        var isMeleeOrExp = (src.getImmediate() === attacker) || dmgType.indexOf('explosion') !== -1
        if (isMeleeOrExp) {
          event.setDamage(event.getDamage() * 1.25)
        }
      }
    })
    if (shouldCancel) event.cancel()
  })

  // Objective destruction reward (NO Core Healing; +0.05 bonusVaultMult on siege win)
  EntityEvents.death(function (event) {
    IA.safeCall('04d_siege:objDeath', function () {
      var ent = event.entity
      if (!ent || ent.level.clientSide || !ent.tags || !ent.tags.contains('ia_siege_objective')) return
      var uuidStr = String(ent.uuid)
      var server = ent.level.server
      if (!server || !IA.activeSieges) return

      var sKeys = Object.keys(IA.activeSieges)
      for (var i = 0; i < sKeys.length; i++) {
        var tid = sKeys[i]
        var siege = IA.activeSieges[tid]
        if (!siege || !siege.objectives || !siege.objectives[uuidStr]) continue
        var obj = siege.objectives[uuidStr]
        var fort = IA.forts[tid]
        var lvl = server.getLevel(obj.dim)
        if (lvl && fort) clearObjectivePedestal(server, lvl, fort, obj)
        delete siege.objectives[uuidStr]
        if (obj.type === 'emp' && !hasActiveEmpForTeam(tid)) unjamAllTurretsForTeam(server, tid)
        siege.bonusVaultMult = Number(siege.bonusVaultMult || 0) + 0.05
        var pls = IA.getTeamPlayers(server, tid)
        for (var p = 0; p < pls.length; p++) {
          pls[p].tell('§a§l[OBJECTIVE DESTROYED] §e' + OBJ_NAMES[obj.type] + ' §eneutralized! §7(+0.05x War Vault bonus on victory)')
        }
        break
      }
    })
  })

  // --- Lifecycle Entrypoints ---
  IA.onSiegeStartedMechanics = function (server, fort, siege, encInst) {
    if (!server || !fort || !siege) return
    var level = server.getLevel(fort.dim)
    if (!level) return
    var stage = encInst && encInst.snapshot ? Math.max(1, encInst.snapshot.sEff) : 1
    var resolved = siege._resolvedCfg || IA.resolveSiegeConfig(fort.teamId, stage, encInst ? encInst.encounter : null)
    siege.modifiers = resolved.modifiers || []
    siege.waveObjectives = resolved.waveObjectives || {}
    siege.waveModifiers = resolved.waveModifiers || {}
    siege.objectives = siege.objectives || {}
    siege.bonusVaultMult = Number(siege.bonusVaultMult || 0)

    var toSpawn = []
    if (resolved.objectives && resolved.objectives.length > 0) {
      for (var i = 0; i < resolved.objectives.length; i++) toSpawn.push(resolved.objectives[i])
    }
    if (IA.hasSiegeModifier(siege, 'artillery_barrage', null)) {
      toSpawn.push('mortar')
      if (stage >= 6) toSpawn.push('mortar')
    }
    if (IA.hasSiegeModifier(siege, 'necrotic_conduit', null)) {
      toSpawn.push('obelisk')
      toSpawn.push('obelisk')
    }
    if (IA.hasSiegeModifier(siege, 'emp_blackout', null)) {
      toSpawn.push('emp')
    }
    for (var s = 0; s < toSpawn.length; s++) {
      IA.spawnSiegeObjective(server, level, fort, siege, toSpawn[s], stage, -1)
    }
  }

  IA.onSiegeWaveStartMechanics = function (server, level, fort, siege, encInst, waveIndex) {
    if (!server || !level || !fort || !siege) return
    var list = siege.waveObjectives ? siege.waveObjectives[waveIndex] : null
    if (!Array.isArray(list) || list.length === 0) return
    var stage = encInst && encInst.snapshot ? Math.max(1, encInst.snapshot.sEff) : 1
    for (var i = 0; i < list.length; i++) {
      IA.spawnSiegeObjective(server, level, fort, siege, list[i], stage, waveIndex)
    }
  }

  IA.onSiegeEndedMechanics = function (server, teamId) {
    if (!server || !teamId) return
    clearDropPodsForTeam(teamId)
    unjamAllTurretsForTeam(server, teamId)

    var siege = IA.activeSieges ? IA.activeSieges[teamId] : null
    var fort = IA.forts ? IA.forts[teamId] : null
    if (siege && siege.objectives) {
      var oKeys = Object.keys(siege.objectives)
      for (var i = 0; i < oKeys.length; i++) {
        var obj = siege.objectives[oKeys[i]]
        var lvl = server.getLevel(obj.dim)
        if (lvl) {
          var ent = IA.getEntityByUuid(lvl, obj.uuid)
          if (ent) ent.discard()
          if (fort) clearObjectivePedestal(server, lvl, fort, obj)
        }
      }
      siege.objectives = {}
    }
    if (IA.cleanupSiegeTempBlocks) {
      IA.cleanupSiegeTempBlocks(server, teamId)
    }
  }

  // Crash recovery on server load: unjam orphaned EMP turrets & remove orphaned objective golems
  ServerEvents.loaded(function (event) {
    var server = event.server
    IA.scheduleDelay(server, 50, function () {
      IA.safeCall('04d_siege:recovery', function () {
        server.getAllLevels().forEach(function (lvl) {
          var orphanObjs = []
          var jammed = []
          lvl.getAllEntities().forEach(function (ent) {
            if (!ent || !ent.tags) return
            if (ent.tags.contains('ia_siege_objective')) orphanObjs.push(ent)
            else if (ent.tags.contains('ia_emp_jammed')) jammed.push(ent)
          })
          for (var i = 0; i < orphanObjs.length; i++) orphanObjs[i].discard()
          for (var j = 0; j < jammed.length; j++) IA.unjamTurretEmp(jammed[j])
        })
      })
    })
  })

  // --- Main Ticker: Drop-Pods (2t), Objective Beacons (10t), Objective Actions & EMP Recovery (20t) ---
  ServerEvents.tick(function (event) {
    var server = event.server
    var now = server.tickCount

    // 1. Helldivers Orbital Drop-Pods (every 2 ticks)
    if (IA.activeDropPods.length > 0 && now % 2 === 0) {
      IA.safeCall('04d_siege:dropPods', function () {
        var remaining = []
        for (var i = 0; i < IA.activeDropPods.length; i++) {
          var pod = IA.activeDropPods[i]
          var lvl = server.getLevel(pod.dim)
          if (!lvl) continue
          pod.ticksLeft -= 2
          var prog = Math.max(0, Math.min(1, 1.0 - (pod.ticksLeft / pod.totalTicks)))
          var curY = pod.y + (1.0 - prog) * 44.0

          lvl.sendParticles(ParticleTypes.FLAME, pod.x + 0.5, curY, pod.z + 0.5, 4, 0.15, 0.6, 0.15, 0.02)
          lvl.sendParticles(ParticleTypes.SOUL_FIRE_FLAME, pod.x + 0.5, curY + 1.0, pod.z + 0.5, 2, 0.1, 0.4, 0.1, 0.01)
          lvl.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, pod.x + 0.5, curY + 2.2, pod.z + 0.5, 2, 0.2, 0.4, 0.2, 0.01)

          if (now % 4 === 0) {
            for (var a = 0; a < 8; a++) {
              var ang = (a * 45) * Math.PI / 180
              lvl.sendParticles(ParticleTypes.FLAME, pod.x + 0.5 + Math.cos(ang) * 1.6, pod.y + 0.2, pod.z + 0.5 + Math.sin(ang) * 1.6, 1, 0.0, 0.05, 0.0, 0.0)
            }
          }

          if (pod.ticksLeft <= 0) {
            lvl.playSound(null, pod.x + 0.5, pod.y + 0.5, pod.z + 0.5, SoundEvents.ANVIL_LAND, SoundSource.HOSTILE, 0.9, 0.55)
            lvl.playSound(null, pod.x + 0.5, pod.y + 0.5, pod.z + 0.5, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.HOSTILE, 0.65, 1.1)
            lvl.sendParticles(ParticleTypes.EXPLOSION, pod.x + 0.5, pod.y + 0.6, pod.z + 0.5, 1, 0.0, 0.0, 0.0, 0.0)
            lvl.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, pod.x + 0.5, pod.y + 0.5, pod.z + 0.5, 12, 1.1, 0.3, 1.1, 0.05)

            // Non-destructive 3b impact knockback & 4.0 dmg
            var pls = lvl.players
            for (var pi = 0; pi < pls.size(); pi++) {
              var p = pls.get(pi)
              if (!p || !p.isAlive() || p.isSpectator() || p.isCreative()) continue
              var dx = p.x - (pod.x + 0.5)
              var dy = p.y - pod.y
              var dz = p.z - (pod.z + 0.5)
              var d = Math.sqrt(dx * dx + dy * dy + dz * dz)
              if (d <= 3.0) {
                p.attack(lvl.damageSources().generic(), 4.0)
                var invD = d > 0.1 ? (1.0 / d) : 1.0
                p.addDeltaMovement(dx * invD * 0.5, 0.25, dz * invD * 0.5)
                p.hurtMarked = true
              }
            }

            var sp = pod.mobSpec
            var ent = IA.queueOrSpawnMob(lvl, sp.entityId, pod.x, pod.y, pod.z, sp.opts)
            if (ent && (ent instanceof Mob)) {
              if (sp.opts && sp.opts.siegeRole === 'heavy_miner' && sp.entityId !== 'born_in_chaos_v1:skeleton_thrasher' && IA.addAttrMod) {
                if (sp.entityId === 'born_in_chaos_v1:zombie_bruiser' || sp.entityId === 'born_in_chaos_v1:pumpkin_bruiser') {
                  IA.addAttrMod(ent, ATTR_ARMOR, 'ia_hm_armor', 6.0, 'addition')
                  IA.addAttrMod(ent, ATTR_KNOCKBACK_RES, 'ia_hm_kb', 0.8, 'addition')
                  IA.addAttrMod(ent, ResourceLocation.parse('minecraft:generic.movement_speed'), 'ia_hm_slow', -0.15, 'multiply_base')
                } else {
                  IA.addAttrMod(ent, ATTR_ARMOR, 'ia_hm_armor', 8.0, 'addition')
                  IA.addAttrMod(ent, ATTR_KNOCKBACK_RES, 'ia_hm_kb', 0.8, 'addition')
                  IA.addAttrMod(ent, ResourceLocation.parse('minecraft:generic.movement_speed'), 'ia_hm_slow', -0.25, 'multiply_base')
                  var scHm = IA.getAttributeHolder(ent, ATTR_SCALE)
                  if (scHm) scHm.setBaseValue(1.45)
                }
              }
              try { ent.addEffect(new MobEffectInstance(MobEffects.DAMAGE_RESISTANCE, 20, 1, false, false)) } catch (eRes) {}
            }
          } else {
            remaining.push(pod)
          }
        }
        IA.activeDropPods = remaining
      })
    }

    // 1.5 Triple Scaled Cataclysm EM_PULSE Shockwave Bursts (every tick while queued)
    if (IA.empShockwaves.length > 0) {
      IA.safeCall('04d_siege:empShockwaves', function () {
        var keepWaves = []
        for (var wi = 0; wi < IA.empShockwaves.length; wi++) {
          var w = IA.empShockwaves[wi]
          var wLvl = server.getLevel(w.dim)
          if (!wLvl) continue
          if (now >= w.nextPulseTick && w.pulsesLeft > 0) {
            emitScaledEmPulse(wLvl, w.x, w.y, w.z, w.scale || 5.0)
            var pitch = 0.9 + (3 - w.pulsesLeft) * 0.15
            wLvl.playSound(null, w.x, w.y, w.z, CAT_EMP_SOUND, SoundSource.HOSTILE, 1.6, pitch)
            w.pulsesLeft--
            w.nextPulseTick = now + 6
          }
          if (w.pulsesLeft > 0) keepWaves.push(w)
        }
        IA.empShockwaves = keepWaves
      })
    }

    // 2. EMP Disabled Turret Particles (every 5 ticks) & Continuous Lock / Unjam (every 20 ticks)
    if (now % 5 === 0 && Object.keys(IA.empJammedTurrets).length > 0) {
      IA.safeCall('04d_siege:empRecover', function () {
        var jKeys = Object.keys(IA.empJammedTurrets)
        for (var i = 0; i < jKeys.length; i++) {
          var u = jKeys[i]
          var rec = IA.empJammedTurrets[u]
          var lvl = server.getLevel(rec.dim)
          if (!lvl) {
            delete IA.empJammedTurrets[u]
            continue
          }
          var t = IA.getEntityByUuid(lvl, u)
          if (!t || !t.isAlive()) {
            delete IA.empJammedTurrets[u]
            continue
          }
          var empStillUp = hasActiveEmpForTeam(rec.teamId)
          if (!empStillUp && now >= rec.unjamAtTick) {
            IA.unjamTurretEmp(t)
          } else {
            // Disabled-turret visual effect using Cataclysm Spark
            lvl.sendParticles(CAT_SPARK, t.x, t.y + 0.9, t.z, 10, 0.45, 0.45, 0.45, 0.08)
            lvl.sendParticles(ParticleTypes.LARGE_SMOKE, t.x, t.y + 1.0, t.z, 2, 0.3, 0.3, 0.3, 0.01)
            if (now % 40 === 0) {
              lvl.playSound(null, t.x, t.y + 0.8, t.z, SoundEvents.REDSTONE_TORCH_BURNOUT, SoundSource.BLOCKS, 0.35, 1.6)
            }
          }
        }
      })
    }

    // 3. External Objective Beacons (10t) & Actions (20t)
    if (now % 10 !== 0) return
    var sKeys = Object.keys(IA.activeSieges)
    if (sKeys.length === 0) return

    IA.safeCall('04d_siege:objectives', function () {
      for (var si = 0; si < sKeys.length; si++) {
        var tid = sKeys[si]
        var siege = IA.activeSieges[tid]
        if (!siege || siege.phase !== 'active' || !siege.objectives) continue
        var fort = IA.forts[tid]
        if (!fort) continue
        var oKeys = Object.keys(siege.objectives)
        if (oKeys.length === 0) continue

        for (var oi = 0; oi < oKeys.length; oi++) {
          var oId = oKeys[oi]
          var obj = siege.objectives[oId]
          var lvl = server.getLevel(obj.dim)
          if (!lvl) continue
          var ent = IA.getEntityByUuid(lvl, obj.uuid)
          if (!ent || !ent.isAlive()) {
            clearObjectivePedestal(server, lvl, fort, obj)
            delete siege.objectives[oId]
            if (obj.type === 'emp' && !hasActiveEmpForTeam(tid)) unjamAllTurretsForTeam(server, tid)
            continue
          }

          // Subtle spire aura complementing the real Minecraft Beacon beam
          var beamP = obj.type === 'mortar' ? ParticleTypes.FLAME : (obj.type === 'obelisk' ? ParticleTypes.PORTAL : CAT_SPARK)
          lvl.sendParticles(beamP, obj.x + 0.5, obj.y + 3.6, obj.z + 0.5, 3, 0.35, 0.5, 0.35, 0.02)

          // Mortar active target ring (every 10t for smooth visual)
          if (obj.type === 'mortar' && obj.mortarTarget && obj.mortarDelay > 0) {
            var mt = obj.mortarTarget
            for (var ma = 0; ma < 10; ma++) {
              var mAng = (ma * 36) * Math.PI / 180
              lvl.sendParticles(ParticleTypes.FLAME, mt.x + 0.5 + Math.cos(mAng) * 2.5, mt.y + 0.25, mt.z + 0.5 + Math.sin(mAng) * 2.5, 1, 0.0, 0.08, 0.0, 0.0)
            }
            obj.mortarDelay -= 10
            if (obj.mortarDelay <= 30 && !obj.mortarWhistlePlayed) {
              obj.mortarWhistlePlayed = true
              try {
                lvl.playSound(null, mt.x + 0.5, mt.y + 6.0, mt.z + 0.5, CBC_SOUND_SHELL_FLYING, SoundSource.HOSTILE, 2.0, 0.95)
              } catch (eWh) {}
            }
            if (obj.mortarDelay <= 0) {
              var hadCbc = !!mt.hasCbcShell
              obj.mortarTarget = null
              if (!hadCbc) {
                lvl['explode(net.minecraft.world.entity.Entity,double,double,double,float,net.minecraft.world.level.Level$ExplosionInteraction)'](
                  ent, mt.x + 0.5, mt.y + 0.5, mt.z + 0.5, 2.8, ExplosionInteraction.TNT
                )
                var plsM = lvl.players
                for (var pm = 0; pm < plsM.size(); pm++) {
                  var plM = plsM.get(pm)
                  if (!plM.isAlive() || plM.isSpectator() || plM.isCreative()) continue
                  if (Math.hypot(plM.x - (mt.x + 0.5), plM.y - mt.y, plM.z - (mt.z + 0.5)) <= 3.5) {
                    plM.attack(lvl.damageSources().generic(), 6.0)
                  }
                }
              }
            }
          }

          if (now % 20 !== 0) continue

          // Continuous EMP turret lock while EMP tower stands
          if (obj.type === 'emp' && obj.empActivated) {
            var lockBox = new AABB(fort.x - 36, fort.y - 20, fort.z - 36, fort.x + 37, fort.y + 28, fort.z + 37)
            var lockList = lvl.getEntities(null, lockBox)
            for (var li = 0; li < lockList.size(); li++) {
              var lte = lockList.get(li)
              if (lte && lte.isAlive() && String(lte.type).startsWith('tacz_turrets:')) {
                if (!IA.empJammedTurrets[String(lte.uuid)]) {
                  IA.jamTurretEmp(lte, 999999, tid)
                }
              }
            }
          }

          if (obj.type === 'emp' && obj.empTelegraph > 0) {
            lvl.sendParticles(CAT_SPARK, obj.x + 0.5, obj.y + 3.5, obj.z + 0.5, 16, 0.9, 0.9, 0.9, 0.1)
            lvl.sendParticles(ParticleTypes.END_ROD, obj.x + 0.5, obj.y + 3.5, obj.z + 0.5, 6, 0.5, 0.5, 0.5, 0.05)
            obj.empTelegraph -= 20
            if (obj.empTelegraph <= 0) {
              obj.empActivated = true
              var fortBox = new AABB(fort.x - 36, fort.y - 20, fort.z - 36, fort.x + 37, fort.y + 28, fort.z + 37)
              var tList = lvl.getEntities(null, fortBox)
              for (var ti = 0; ti < tList.size(); ti++) {
                var te = tList.get(ti)
                if (te && te.isAlive() && String(te.type).startsWith('tacz_turrets:')) {
                  IA.jamTurretEmp(te, 999999, tid)
                }
              }
              triggerEmpShockwave(lvl, obj.x, obj.y, obj.z, fort)
            }
          }

          obj.actionCd = (obj.actionCd || 12) - 1
          if (obj.actionCd <= 0) {
            if (obj.type === 'mortar') {
              obj.actionCd = 15
              var tx = fort.x + Math.floor((Math.random() - 0.5) * 18)
              var tz = fort.z + Math.floor((Math.random() - 0.5) * 18)
              var ty = fort.y
              try {
                var surfM = lvl.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, tx, tz)
                if (surfM >= -170 && surfM <= 572) ty = surfM
              } catch (eM) {}
              var spawnedShell = IA.launchSiegeMortarShell(lvl, fort, obj, ent, tx, ty, tz)
              obj.mortarTarget = { x: tx, y: ty, z: tz, hasCbcShell: !!spawnedShell }
              obj.mortarDelay = 50
              obj.mortarWhistlePlayed = false
            } else if (obj.type === 'obelisk') {
              obj.actionCd = 15
              var obBox = new AABB(obj.x - 48, obj.y - 24, obj.z - 48, obj.x + 48, obj.y + 32, obj.z + 48)
              var obEnts = lvl.getEntities(null, obBox)
              for (var oe = 0; oe < obEnts.size(); oe++) {
                var oMob = obEnts.get(oe)
                if (oMob && oMob.isAlive() && (oMob instanceof Mob) && oMob.tags && oMob.tags.contains('ia_siege_mob')) {
                  try {
                    // Undead-safe buffs (NO Regeneration, which hurts undead!)
                    oMob.addEffect(new MobEffectInstance(MobEffects.DAMAGE_RESISTANCE, 120, 0, false, true))
                    oMob.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 120, 0, false, true))
                    oMob.addEffect(new MobEffectInstance(MobEffects.DAMAGE_BOOST, 120, 0, false, true))
                  } catch (eOb) {}
                }
              }
              siege.coreIntegrity = Math.max(0, (siege.coreIntegrity != null ? siege.coreIntegrity : 100) - 2)
              lvl.sendParticles(ParticleTypes.WITCH, fort.x + 0.5, fort.y + 1.0, fort.z + 0.5, 8, 0.5, 0.5, 0.5, 0.05)
              if (siege.coreIntegrity <= 0) IA.resolveSiegeFail(server, tid)
            } else if (obj.type === 'emp') {
              obj.actionCd = 12
              obj.empTelegraph = 40
              lvl.playSound(null, obj.x + 0.5, obj.y + 3.0, obj.z + 0.5, SoundEvents.BEACON_POWER_SELECT, SoundSource.HOSTILE, 1.4, 0.65)
            }
          }
        }
      }
    })
  })
})()
