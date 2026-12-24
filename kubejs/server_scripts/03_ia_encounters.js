// priority: 800
// Industrial Archipelago — 21 Curated Encounters Engine (Raids, Sieges & Airdrops)

;(function () {
  var IA = global.IA
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var HeightmapTypes = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')

  var ENCOUNTERS = [
    // --- T1 (Stages 1-2) ---
    {
      id: 1, slug: 'timberline_shakedown', name: 'Timberline Shakedown', tier: 'T1',
      minStage: 1, maxStage: 3, minDiff: 0, flags: [], biomeTag: 'archipelago:island_biomes',
      special: null,
      waves: [
        [{ id: 'born_in_chaos_v1:decaying_zombie', count: 4 }, { id: 'minecraft:zombie', count: 5 }],
        [{ id: 'born_in_chaos_v1:decaying_zombie', count: 5 }, { id: 'born_in_chaos_v1:door_knight', count: 2 }, { id: 'minecraft:zombie', count: 1, role: 'elite' }]
      ]
    },
    {
      id: 2, slug: 'blighted_dockyard', name: 'Blighted Dockyard', tier: 'T1',
      minStage: 1, maxStage: 3, minDiff: 5, flags: [], biomeTag: 'archipelago:island_biomes',
      special: null,
      waves: [
        [{ id: 'born_in_chaos_v1:zombie_fisherman', count: 4 }, { id: 'minecraft:drowned', count: 5 }],
        [{ id: 'rottencreatures:swampy', count: 4 }, { id: 'rottencreatures:dead_beard', count: 1, boss: true }]
      ]
    },
    {
      id: 3, slug: 'fly_blown', name: 'Fly-Blown', tier: 'T1',
      minStage: 1, maxStage: 3, minDiff: 5, flags: [], biomeTag: null,
      special: null,
      waves: [
        [{ id: 'born_in_chaos_v1:corpse_fly', count: 6 }, { id: 'born_in_chaos_v1:bloody_gadfly', count: 3 }],
        [{ id: 'born_in_chaos_v1:corpse_fly', count: 6 }, { id: 'born_in_chaos_v1:barrel_zombie', count: 2 }, { id: 'born_in_chaos_v1:decaying_zombie', count: 4 }]
      ]
    },
    {
      id: 4, slug: 'shaft_collapse', name: 'Shaft Collapse', tier: 'T1',
      minStage: 1, maxStage: 4, minDiff: 8, flags: [], biomeTag: 'archipelago:mountain_rich_biomes',
      special: null,
      waves: [
        [{ id: 'rottencreatures:undead_miner', count: 5 }, { id: 'born_in_chaos_v1:skeleton_demoman', count: 2 }],
        [{ id: 'rottencreatures:undead_miner', count: 6 }, { id: 'born_in_chaos_v1:skeleton_demoman', count: 2, role: 'breacher' }, { id: 'born_in_chaos_v1:zombie_bruiser', count: 1, boss: true }]
      ]
    },
    {
      id: 5, slug: 'black_flag_landfall', name: 'Black-Flag Landfall', tier: 'T1',
      minStage: 1, maxStage: 4, minDiff: 10, flags: [], biomeTag: null,
      special: null,
      waves: [
        [{ id: 'minecraft:pillager', count: 5 }, { id: 'minecraft:vindicator', count: 3 }],
        [{ id: 'minecraft:pillager', count: 6 }, { id: 'born_in_chaos_v1:missionary_raider', count: 2 }, { id: 'minecraft:ravager', count: 1, boss: true }]
      ]
    },
    {
      id: 6, slug: 'raptor_ridge_stampede', name: 'Raptor Ridge Stampede', tier: 'T1',
      minStage: 4, maxStage: 6, minDiff: 70, flags: ['flag_primordial'], biomeTag: null,
      special: null,
      waves: [
        [{ id: 'alexscaves:vallumraptor', count: 6 }],
        [{ id: 'alexscaves:vallumraptor', count: 8 }, { id: 'alexscaves:tremorsaurus', count: 1, boss: true }]
      ]
    },

    // --- T2 (Stages 2-4 / Early 5-10) ---
    {
      id: 7, slug: 'static_squall', name: 'Static Squall', tier: 'T2',
      minStage: 2, maxStage: 6, minDiff: 25, flags: [], biomeTag: null,
      special: 'lightning',
      waves: [
        [{ id: 'rottencreatures:zap', count: 5 }, { id: 'born_in_chaos_v1:dark_vortex', count: 2 }],
        [{ id: 'rottencreatures:zap', count: 6 }, { id: 'rottencreatures:immortal', count: 1, boss: true }]
      ]
    },
    {
      id: 8, slug: 'pharaohs_toll', name: "Pharaoh's Toll", tier: 'T2',
      minStage: 2, maxStage: 7, minDiff: 30, flags: [], biomeTag: 'archipelago:hot_south_biomes',
      special: null,
      siegeConfig: { objectives: ['obelisk'] },
      waves: [
        [{ id: 'rottencreatures:mummy', count: 6 }, { id: 'rottencreatures:scarab', count: 5 }],
        [{ id: 'cataclysm:koboleton', count: 6 }, { id: 'cataclysm:wadjet', count: 1, boss: true }]
      ]
    },
    {
      id: 9, slug: 'shell_cracker_reef', name: 'Shell-Cracker Reef', tier: 'T2',
      minStage: 2, maxStage: 6, minDiff: 25, flags: ['flag_reef'], biomeTag: null,
      special: null,
      waves: [
        [{ id: 'cataclysm:deepling', count: 5 }, { id: 'cataclysm:deepling_angler', count: 3 }],
        [{ id: 'cataclysm:deepling_brute', count: 3 }, { id: 'hybrid_aquatic:karkinos', count: 1, boss: true }]
      ]
    },
    {
      id: 10, slug: 'frostbite_hunting_party', name: 'Frostbite Hunting Party', tier: 'T2',
      minStage: 2, maxStage: 7, minDiff: 30, flags: [], biomeTag: 'archipelago:cold_north_biomes',
      special: 'frost_chill',
      waves: [
        [{ id: 'rottencreatures:frostbitten', count: 5 }, { id: 'minecraft:stray', count: 4 }],
        [{ id: 'rottencreatures:glacial_hunter', count: 4 }, { id: 'cataclysm:draugr', count: 4 }, { id: 'cataclysm:elite_draugr', count: 2, boss: true }]
      ]
    },
    {
      id: 11, slug: 'crimson_mark', name: 'Crimson Mark', tier: 'T2',
      minStage: 3, maxStage: 7, minDiff: 45, flags: [], biomeTag: null,
      special: 'midnight',
      waves: [
        [{ id: 'born_in_chaos_v1:nightmare_stalker', count: 3 }, { id: 'born_in_chaos_v1:restless_spirit', count: 4 }],
        [{ id: 'born_in_chaos_v1:fallen_chaos_knight', count: 3 }, { id: 'born_in_chaos_v1:supreme_bonescaller', count: 1, boss: true }]
      ]
    },

    // --- T3 (Stages 5-10) ---
    {
      id: 12, slug: 'magnet_storm_hijack', name: 'Magnet-Storm Hijack', tier: 'T3',
      minStage: 5, maxStage: 12, minDiff: 120, flags: ['flag_magnetic_caves'], biomeTag: null,
      special: 'magnetic_pull',
      waves: [
        [{ id: 'alexscaves:teletor', count: 4 }, { id: 'alexscaves:ferrouslime', count: 4 }, { id: 'alexscaves:boundroid', count: 3 }],
        [{ id: 'alexscaves:teletor', count: 4 }, { id: 'alexscaves:magnetron', count: 1, boss: true }]
      ]
    },
    {
      id: 13, slug: 'draugr_shieldwall', name: 'Draugr Shieldwall', tier: 'T3',
      minStage: 5, maxStage: 12, minDiff: 110, flags: ['flag_frosted_prison'], biomeTag: 'archipelago:cold_north_biomes',
      special: null,
      waves: [
        [{ id: 'cataclysm:draugr', count: 6 }, { id: 'cataclysm:elite_draugr', count: 3 }],
        [{ id: 'cataclysm:royal_draugr', count: 4 }, { id: 'cataclysm:aptrgangr', count: 1, boss: true }]
      ]
    },
    {
      id: 14, slug: 'ironclad_incursion', name: 'Ironclad Incursion', tier: 'T3',
      minStage: 5, maxStage: 12, minDiff: 150, flags: ['flag_ancient_factory'], biomeTag: null,
      special: null,
      siegeConfig: { objectives: ['mortar', 'emp'] },
      waves: [
        [{ id: 'cataclysm:the_watcher', count: 5 }, { id: 'born_in_chaos_v1:skeleton_demoman', count: 3, role: 'breacher' }],
        [{ id: 'cataclysm:the_watcher', count: 4 }, { id: 'cataclysm:the_prowler', count: 2, boss: true }]
      ]
    },
    {
      id: 15, slug: 'dune_breaker_convoy', name: 'Dune-Breaker Convoy', tier: 'T3',
      minStage: 5, maxStage: 12, minDiff: 95, flags: ['flag_cursed_pyramid'], biomeTag: 'archipelago:hot_south_biomes',
      special: 'dust_squall',
      waves: [
        [{ id: 'cataclysm:koboleton', count: 7 }, { id: 'rottencreatures:burned', count: 4 }],
        [{ id: 'cataclysm:koboleton', count: 6 }, { id: 'cataclysm:kobolediator', count: 2, boss: true }]
      ]
    },
    {
      id: 16, slug: 'soul_harvest', name: 'Soul-Harvest', tier: 'T3',
      minStage: 5, maxStage: 12, minDiff: 135, flags: ['flag_forlorn_hollows'], biomeTag: null,
      special: 'triangle_bosses',
      waves: [
        [{ id: 'born_in_chaos_v1:dark_vortex', count: 4 }, { id: 'born_in_chaos_v1:skeleton_thrasher', count: 4 }],
        [{ id: 'born_in_chaos_v1:supreme_bonescaller', count: 1, boss: true }, { id: 'born_in_chaos_v1:nightmare_stalker', count: 1, boss: true }, { id: 'born_in_chaos_v1:fallen_chaos_knight', count: 1, boss: true }]
      ]
    },

    // --- T4 (Endgame) ---
    {
      id: 17, slug: 'sky_pirate_tempest', name: 'Sky-Pirate Tempest', tier: 'T4',
      minStage: 8, maxStage: 12, minDiff: 180, flags: [], biomeTag: null,
      special: 'airship_phantoms',
      waves: [
        [{ id: 'minecraft:phantom', count: 6 }, { id: 'minecraft:pillager', count: 6 }],
        [{ id: 'minecraft:phantom', count: 6 }, { id: 'born_in_chaos_v1:missionary_raider', count: 3 }, { id: 'cataclysm:the_prowler', count: 1, boss: true }]
      ]
    },
    {
      id: 18, slug: 'sunken_cathedral_tide', name: 'Sunken Cathedral Tide', tier: 'T4',
      minStage: 11, maxStage: 12, minDiff: 250, flags: ['flag_the_abyss'], biomeTag: null,
      special: null,
      waves: [
        [{ id: 'cataclysm:deepling_brute', count: 5 }, { id: 'cataclysm:deepling_warlock', count: 3 }, { id: 'alexscaves:deep_one_knight', count: 4 }],
        [{ id: 'cataclysm:coral_golem', count: 2 }, { id: 'cataclysm:coralssus', count: 1, boss: true }, { id: 'cataclysm:amethyst_crab', count: 1, boss: true }]
      ]
    },
    {
      id: 19, slug: 'headless_harvest', name: 'Headless Harvest', tier: 'T4',
      minStage: 6, maxStage: 12, minDiff: 140, flags: [], biomeTag: null,
      special: 'blood_moon',
      waves: [
        [{ id: 'born_in_chaos_v1:mr_pumpkin', count: 5 }, { id: 'born_in_chaos_v1:pumpkin_dunce', count: 4 }],
        [{ id: 'born_in_chaos_v1:pumpkin_bruiser', count: 4 }, { id: 'born_in_chaos_v1:pumpkin_spirit', count: 3 }],
        [{ id: 'born_in_chaos_v1:skeleton_thrasher', count: 4 }, { id: 'born_in_chaos_v1:fallen_chaos_knight', count: 3 }],
        [{ id: 'born_in_chaos_v1:sir_pumpkinhead', count: 1, boss: true }, { id: 'born_in_chaos_v1:dark_vortex', count: 3 }],
        [{ id: 'born_in_chaos_v1:lord_pumpkinhead', count: 1, boss: true }, { id: 'born_in_chaos_v1:pumpkin_bruiser', count: 4 }]
      ]
    },
    {
      id: 20, slug: 'apex_stampede', name: 'Apex Stampede', tier: 'T4',
      minStage: 7, maxStage: 12, minDiff: 160, flags: ['flag_primordial'], biomeTag: null,
      special: null,
      waves: [
        [{ id: 'alexscaves:vallumraptor', count: 8 }],
        [{ id: 'alexscaves:tremorsaurus', count: 2, boss: true }, { id: 'alexscaves:relicheirus', count: 2 }],
        [{ id: 'alexscaves:luxtructosaurus', count: 1, boss: true }, { id: 'alexscaves:tremorsaurus', count: 1, boss: true }]
      ]
    },
    {
      id: 21, slug: 'archipelago_zero', name: 'Operation: Archipelago Zero', tier: 'T4',
      minStage: 12, maxStage: 12, minDiff: 295, flags: ['flag_celestech'], biomeTag: null,
      special: null,
      siegeConfig: { modifiers: ['orbital_drop'], objectives: ['mortar', 'emp'] },
      waves: [
        [{ id: 'born_in_chaos_v1:fallen_chaos_knight', count: 6, role: 'elite' }, { id: 'born_in_chaos_v1:skeleton_demoman', count: 4, role: 'breacher' }],
        [{ id: 'cataclysm:the_watcher', count: 6 }, { id: 'cataclysm:ignited_revenant', count: 4 }],
        [{ id: 'cataclysm:the_prowler', count: 2, boss: true }, { id: 'cataclysm:ignited_berserker', count: 2 }],
        [{ id: 'cataclysm:aptrgangr', count: 1, boss: true }, { id: 'cataclysm:kobolediator', count: 2, boss: true }],
        [{ id: 'cataclysm:the_harbinger', count: 1, boss: true }, { id: 'cataclysm:the_prowler', count: 1, boss: true }]
      ]
    },

    // --- QA / Showcase Test Siege (excluded from random pools) ---
    {
      id: 25, slug: 'siege_showcase_test', name: 'Siege Mechanics Showcase (Test)', tier: 'TEST',
      minStage: 1, maxStage: 12, minDiff: 0, flags: [], biomeTag: null,
      special: null,
      testOnly: true,
      siegeConfig: {
        rollRandomModifiers: false,
        injectDefaultSpecialists: false,
        exactCounts: true,
        requireObjectiveKillForWave: false,
        waveObjectives: {
          5: ['mortar'],
          6: ['obelisk'],
          7: ['emp']
        },
        waveModifiers: {
          8: ['orbital_drop']
        }
      },
      waves: [
        // Wave 1: Normal Miners / Sappers
        [{ id: 'minecraft:zombie', count: 3, role: 'miner' }],
        // Wave 2: Skeleton Demomen
        [{ id: 'born_in_chaos_v1:skeleton_demoman', count: 3, role: 'demoman' }],
        // Wave 3: Siege Builders (auto-decaying bridges & ramps)
        [{ id: 'minecraft:zombie', count: 3, role: 'builder' }],
        // Wave 4: Heavy 3x3 Miners (Zombie Bruiser, Pumpkin Bruiser & Skeleton Thrasher)
        [
          { id: 'born_in_chaos_v1:zombie_bruiser', count: 1, role: 'heavy_miner' },
          { id: 'born_in_chaos_v1:pumpkin_bruiser', count: 1, role: 'heavy_miner' },
          { id: 'born_in_chaos_v1:skeleton_thrasher', count: 1, role: 'thrasher_breaker' }
        ],
        // Wave 5: Ballistic Lobbers + 6 zombies to throw
        [{ id: 'born_in_chaos_v1:zombie_bruiser', count: 3, role: 'lobber' }, { id: 'minecraft:zombie', count: 6 }],
        // Wave 6: External Siege Mortar
        [{ id: 'minecraft:zombie', count: 3 }],
        // Wave 7: External Necrotic Obelisk
        [{ id: 'minecraft:zombie', count: 3 }],
        // Wave 8: External EMP Jammer
        [{ id: 'minecraft:zombie', count: 3 }],
        // Wave 9: Helldivers Orbital Drop-Pods
        [{ id: 'minecraft:zombie', count: 4 }, { id: 'born_in_chaos_v1:skeleton_demoman', count: 2, role: 'demoman' }]
      ]
    }
  ]

  IA.ENCOUNTERS = ENCOUNTERS
  for (var i = 0; i < ENCOUNTERS.length; i++) {
    var enc = ENCOUNTERS[i]
    IA.encountersById[enc.id] = enc
    IA.encountersBySlug[enc.slug] = enc
  }

  IA.activeEncounters = {} // encInstanceId -> state
  var nextEncSeq = 1

  IA.findEncounter = function (idOrSlug) {
    if (typeof idOrSlug === 'number' || /^\d+$/.test(String(idOrSlug))) {
      return IA.encountersById[Number(idOrSlug)] || null
    }
    return IA.encountersBySlug[String(idOrSlug).toLowerCase()] || null
  }

  IA.getEligibleEncounters = function (player, ignoreBiome) {
    var snap = IA.computePartySnapshot(player.level, player.x, player.y, player.z, player)
    if (snap.sEff === 0) return []
    var pos = player.blockPosition()

    var eligible = []
    for (var i = 0; i < ENCOUNTERS.length; i++) {
      var enc = ENCOUNTERS[i]
      if (enc.testOnly) continue
      if (snap.sEff < enc.minStage) continue
      if (snap.dEff < enc.minDiff) continue
      var flagOk = true
      for (var f = 0; f < enc.flags.length; f++) {
        if (!snap.flags[enc.flags[f]]) {
          flagOk = false
          break
        }
      }
      if (!flagOk) continue
      if (!ignoreBiome && enc.biomeTag) {
        if (!IA.biomeInTag(player.level, pos, enc.biomeTag)) continue
      }
      eligible.push(enc)
    }
    return eligible
  }

  function findSurfaceY(level, x, yHint, z) {
    try {
      var top = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, Math.floor(x), Math.floor(z))
      if (top > -170 && top <= 572) return top
    } catch (e) {}
    return IA.clampY(yHint)
  }

  function spawnWaveMobs(inst, waveIndex) {
    var enc = inst.encounter
    var wave = enc.waves[waveIndex]
    var level = inst.server.getLevel(inst.dim)
    if (!level || !wave) return

    var snap = inst.snapshot
    var sCfg = enc.siegeConfig || {}
    var exactCounts = !!sCfg.exactCounts
    var countMult = exactCounts ? 1.0 : ((inst.countMultOverride || 1.0) * snap.waveCountMult)
    var radius = enc.special === 'triangle_bosses' ? 28 : 24
    inst.waveTotal = 0
    inst.glowApplied = false
    inst.lastKillTick = inst.server.tickCount

    var waveMiners = 0
    var waveBreachers = 0
    var isSiege = inst.source === 'siege'
    var siege = (isSiege && inst.teamId && IA.activeSieges) ? IA.activeSieges[inst.teamId] : null
    var useOrbital = isSiege && siege && IA.hasSiegeModifier && IA.hasSiegeModifier(siege, 'orbital_drop', waveIndex)
    var assaultVec = (isSiege && !useOrbital && IA.pickAssaultVector) ? IA.pickAssaultVector(siege) : null
    var siegeNormals = []
    var siegeBosses = []

    var pickId = IA.getMinerPickaxeForStage ? IA.getMinerPickaxeForStage(snap.sEff) : 'minecraft:wooden_pickaxe'

    if (isSiege && siege && IA.onSiegeWaveStartMechanics) {
      IA.onSiegeWaveStartMechanics(inst.server, level, inst.fort, siege, inst, waveIndex)
    }

    function shuffleArray(arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1))
        var tmp = arr[i]
        arr[i] = arr[j]
        arr[j] = tmp
      }
    }

    function resolveWaveSpawnPos(angle, dist, isAirship) {
      if (isAirship) {
        var ax = inst.x + Math.cos(angle) * dist
        var az = inst.z + Math.sin(angle) * dist
        return { x: ax, y: IA.clampY(Math.max(inst.y + 8, 380)), z: az }
      }
      if (isSiege && inst.fort) {
        if (assaultVec && IA.pickDirectionalFortRingPos) {
          var isFlank = Math.random() < 0.30
          return IA.pickDirectionalFortRingPos(level, inst.fort, assaultVec, isFlank)
        }
        if (IA.pickFortRingSpawnPos) {
          return IA.pickFortRingSpawnPos(level, inst.fort)
        }
      }
      var fx = inst.x + Math.cos(angle) * dist
      var fz = inst.z + Math.sin(angle) * dist
      return { x: fx, y: findSurfaceY(level, fx, inst.y, fz), z: fz }
    }

    function buildSpecialistSpec(roleName, entityId, sx, sy, sz) {
      var tags = ['ia_siege_mob']
      if (inst.teamId) tags.push('ia_siege_team_' + inst.teamId)
      if (IA.isStandardZombieClass && IA.isStandardZombieClass(entityId)) tags.push('ia_standard_zombie')

      var opts = {
        encounterId: inst.id,
        wave: waveIndex + 1,
        isBoss: false,
        snapshot: snap,
        tags: tags,
        teamId: inst.teamId,
        siegeRole: roleName,
        siegeAggro: true
      }

      if (roleName === 'miner') {
        tags.push('ia_siege_miner')
        opts.equipment = { mainhand: pickId }
        waveMiners++
      } else if (roleName === 'demoman') {
        tags.push('ia_siege_demoman')
        waveBreachers++
      } else if (roleName === 'builder') {
        tags.push('ia_siege_builder')
        opts.customName = '§eSiege Builder'
        opts.equipment = { offhand: 'minecraft:scaffolding', head: 'minecraft:golden_helmet' }
      } else if (roleName === 'thrasher_breaker' || (roleName === 'heavy_miner' && entityId === 'born_in_chaos_v1:skeleton_thrasher')) {
        tags.push('ia_siege_heavy_miner')
        tags.push('ia_siege_3x3_breaker')
        opts.siegeRole = 'thrasher_breaker'
        waveMiners++
      } else if (roleName === 'heavy_miner') {
        tags.push('ia_siege_heavy_miner')
        tags.push('ia_siege_3x3_breaker')
        opts.customName = '§c§lHeavy Siege Miner'
        if (entityId === 'born_in_chaos_v1:zombie_bruiser' || entityId === 'born_in_chaos_v1:pumpkin_bruiser') {
          opts.extraHpMult = 1.5
        } else {
          opts.extraHpMult = 2.0
          var hmPick = snap.sEff >= 5 ? 'minecraft:netherite_pickaxe' : (snap.sEff >= 3 ? 'minecraft:diamond_pickaxe' : 'minecraft:iron_pickaxe')
          var hmTier = snap.sEff >= 5 ? 'netherite' : 'iron'
          opts.equipment = {
            mainhand: hmPick,
            head: 'minecraft:' + hmTier + '_helmet',
            chest: 'minecraft:' + hmTier + '_chestplate',
            legs: 'minecraft:' + hmTier + '_leggings',
            feet: 'minecraft:' + hmTier + '_boots'
          }
        }
        waveMiners++
      } else if (roleName === 'lobber') {
        tags.push('ia_siege_lobber')
        opts.customName = '§dSiege Lobber'
        opts.extraHpMult = 0.6
        opts.equipment = { head: 'minecraft:iron_helmet' }
      }

      return { entityId: entityId, x: sx, y: sy, z: sz, opts: opts }
    }

    function applyHeavyMinerAttrs(ent) {
      if (!ent || !IA.addAttrMod) return
      var eType = String(ent.type)
      if (eType === 'born_in_chaos_v1:skeleton_thrasher') return
      if (eType === 'born_in_chaos_v1:zombie_bruiser' || eType === 'born_in_chaos_v1:pumpkin_bruiser') {
        IA.addAttrMod(ent, 'minecraft:generic.armor', 'ia_hm_armor', 6.0, 'addition')
        IA.addAttrMod(ent, 'minecraft:generic.knockback_resistance', 'ia_hm_kb', 0.8, 'addition')
        IA.addAttrMod(ent, 'minecraft:generic.movement_speed', 'ia_hm_slow', -0.15, 'multiply_base')
        return
      }
      IA.addAttrMod(ent, 'minecraft:generic.armor', 'ia_hm_armor', 8.0, 'addition')
      IA.addAttrMod(ent, 'minecraft:generic.knockback_resistance', 'ia_hm_kb', 0.8, 'addition')
      IA.addAttrMod(ent, 'minecraft:generic.movement_speed', 'ia_hm_slow', -0.25, 'multiply_base')
      var scInst = IA.getAttributeHolder ? IA.getAttributeHolder(ent, 'minecraft:generic.scale') : null
      if (scInst) scInst.setBaseValue(1.45)
    }

    function dispatchSiegeSpec(spec) {
      if (useOrbital && siege && IA.scheduleOrbitalDropPod) {
        IA.scheduleOrbitalDropPod(inst.server, level, inst.fort, siege, inst, spec)
        return
      }
      var spawned = IA.queueOrSpawnMob(level, spec.entityId, spec.x, spec.y, spec.z, spec.opts)
      if (spawned) {
        inst.spawnedCount++
        if (spec.opts && spec.opts.siegeRole === 'heavy_miner') applyHeavyMinerAttrs(spawned)
      }
    }

    for (var g = 0; g < wave.length; g++) {
      var entry = wave[g]
      var rawCount = (entry.boss || exactCounts) ? entry.count : Math.max(1, Math.round(entry.count * countMult))
      for (var c = 0; c < rawCount; c++) {
        var angle = enc.special === 'triangle_bosses' && entry.boss
          ? ((g * 120) * Math.PI / 180)
          : (Math.random() * Math.PI * 2)
        var dist = isSiege
          ? (enc.special === 'triangle_bosses' && entry.boss ? (46 + Math.random() * 10) : (42 + Math.random() * 18))
          : (14 + Math.random() * (radius - 14))
        var spPos = resolveWaveSpawnPos(angle, dist, enc.special === 'airship_phantoms')
        var sx = spPos.x
        var sy = spPos.y
        var sz = spPos.z

        if (isSiege && (entry.role === 'miner' || entry.role === 'demoman' || entry.role === 'builder' ||
            entry.role === 'heavy_miner' || entry.role === 'thrasher_breaker' || entry.role === 'lobber')) {
          siegeNormals.push(buildSpecialistSpec(entry.role, entry.id, sx, sy, sz))
          continue
        }

        if (isSiege && entry.id === 'born_in_chaos_v1:skeleton_thrasher' && entry.break3x3) {
          siegeNormals.push(buildSpecialistSpec('thrasher_breaker', entry.id, sx, sy, sz))
          continue
        }

        if (isSiege && entry.id === 'rottencreatures:undead_miner') {
          siegeNormals.push(buildSpecialistSpec('miner', 'rottencreatures:undead_miner', sx, sy, sz))
          continue
        }

        if (isSiege && (entry.role === 'breacher' || entry.role === 'elite' || entry.id === 'minecraft:zombie')) {
          var zTags = ['ia_siege_mob', 'ia_standard_zombie']
          if (inst.teamId) zTags.push('ia_siege_team_' + inst.teamId)

          if (entry.role === 'breacher') {
            zTags.push('ia_siege_breacher')
            siegeNormals.push({
              entityId: 'minecraft:zombie',
              x: sx,
              y: sy,
              z: sz,
              opts: {
                encounterId: inst.id,
                wave: waveIndex + 1,
                isBoss: false,
                snapshot: snap,
                tags: zTags,
                teamId: inst.teamId,
                siegeRole: 'breacher',
                siegeAggro: true,
                equipment: {
                  offhand: 'minecraft:tnt'
                }
              }
            })
            waveBreachers++
            continue
          }

          if (entry.role === 'elite') {
            siegeNormals.push({
              entityId: 'minecraft:zombie',
              x: sx,
              y: sy,
              z: sz,
              opts: {
                encounterId: inst.id,
                wave: waveIndex + 1,
                isBoss: !!entry.boss,
                snapshot: snap,
                extraHpMult: 0.45,
                customName: '§eElite Siege Zombie',
                tags: zTags,
                teamId: inst.teamId,
                siegeRole: null,
                siegeAggro: true,
                equipment: {
                  mainhand: 'minecraft:iron_sword',
                  head: 'minecraft:iron_helmet',
                  chest: 'minecraft:iron_chestplate'
                }
              }
            })
            continue
          }

          siegeNormals.push({
            entityId: 'minecraft:zombie',
            x: sx,
            y: sy,
            z: sz,
            opts: {
              encounterId: inst.id,
              wave: waveIndex + 1,
              isBoss: !!entry.boss,
              snapshot: snap,
              tags: zTags,
              teamId: inst.teamId,
              siegeRole: null,
              siegeAggro: true
            }
          })
          continue
        }

        var mobTags = []
        var siegeRole = null
        if (isSiege) {
          mobTags.push('ia_siege_mob')
          if (IA.isStandardZombieClass && IA.isStandardZombieClass(entry.id)) {
            mobTags.push('ia_standard_zombie')
          }
          if (inst.teamId) mobTags.push('ia_siege_team_' + inst.teamId)
          if (entry.id === 'born_in_chaos_v1:skeleton_demoman') {
            mobTags.push('ia_siege_demoman')
            siegeRole = 'demoman'
            waveBreachers++
          }
        }

        var mobSpec = {
          entityId: entry.id,
          x: sx,
          y: sy,
          z: sz,
          opts: {
            encounterId: inst.id,
            wave: waveIndex + 1,
            isBoss: !!entry.boss,
            snapshot: snap,
            tags: mobTags,
            teamId: inst.teamId,
            siegeRole: siegeRole,
            siegeAggro: isSiege
          }
        }

        if (isSiege) {
          if (entry.boss) siegeBosses.push(mobSpec)
          else siegeNormals.push(mobSpec)
        } else {
          var ent = IA.queueOrSpawnMob(level, mobSpec.entityId, mobSpec.x, mobSpec.y, mobSpec.z, mobSpec.opts)
          inst.waveTotal++
          if (ent) inst.spawnedCount++
        }
      }
    }

    var NO_SAPPER_ENCOUNTERS = new Set([9, 17, 18, 20])
    if (isSiege) {
      var vanguard = []
      var shouldInject = sCfg.injectDefaultSpecialists !== false && !NO_SAPPER_ENCOUNTERS.has(enc.id)
      if (shouldInject) {
        var hasSapperSwarm = siege && IA.hasSiegeModifier && IA.hasSiegeModifier(siege, 'sapper_swarm', waveIndex)
        var hasHeavyVanguard = siege && IA.hasSiegeModifier && IA.hasSiegeModifier(siege, 'heavy_vanguard', waveIndex)

        var minMiners = Math.max(2, Math.min(5, Math.round((hasSapperSwarm ? 3 : 2) * countMult)))
        var needMiners = Math.max(hasSapperSwarm ? 3 : 2, minMiners - waveMiners)
        for (var mi = 0; mi < needMiners; mi++) {
          var mPos = resolveWaveSpawnPos(Math.random() * Math.PI * 2, 42 + Math.random() * 18, false)
          var sapperSpec = buildSpecialistSpec('miner', 'minecraft:zombie', mPos.x, mPos.y, mPos.z)
          if (mi === 0) vanguard.push(sapperSpec)
          else siegeNormals.push(sapperSpec)
        }

        var minBreachers = Math.max(1, Math.min(3, Math.round(1 * countMult)))
        var needBreachers = Math.max(1, minBreachers - waveBreachers)
        for (var bi = 0; bi < needBreachers; bi++) {
          var bPos = resolveWaveSpawnPos(Math.random() * Math.PI * 2, 42 + Math.random() * 18, false)
          var breacherSpec = buildSpecialistSpec('demoman', 'born_in_chaos_v1:skeleton_demoman', bPos.x, bPos.y, bPos.z)
          if (bi === 0) vanguard.push(breacherSpec)
          else siegeNormals.push(breacherSpec)
        }

        // Stage-gated new breaching specialists (silent)
        var numBuilders = hasSapperSwarm ? 2 : 1
        for (var bui = 0; bui < numBuilders; bui++) {
          var buPos = resolveWaveSpawnPos(Math.random() * Math.PI * 2, 42 + Math.random() * 18, false)
          siegeNormals.push(buildSpecialistSpec('builder', 'minecraft:zombie', buPos.x, buPos.y, buPos.z))
        }
        if (snap.sEff >= 2) {
          var numHeavy = hasHeavyVanguard ? 2 : 1
          var hmId = snap.sEff >= 5 ? 'born_in_chaos_v1:pumpkin_bruiser' : 'born_in_chaos_v1:zombie_bruiser'
          for (var hmi = 0; hmi < numHeavy; hmi++) {
            var hmPos = resolveWaveSpawnPos(Math.random() * Math.PI * 2, 42 + Math.random() * 18, false)
            if (hmi === 1 && snap.sEff >= 5) {
              siegeNormals.push(buildSpecialistSpec('thrasher_breaker', 'born_in_chaos_v1:skeleton_thrasher', hmPos.x, hmPos.y, hmPos.z))
            } else {
              siegeNormals.push(buildSpecialistSpec('heavy_miner', hmId, hmPos.x, hmPos.y, hmPos.z))
            }
          }
        }
        if (snap.sEff >= 3) {
          var numLobbers = hasHeavyVanguard ? 2 : 1
          for (var lbi = 0; lbi < numLobbers; lbi++) {
            var lbPos = resolveWaveSpawnPos(Math.random() * Math.PI * 2, 42 + Math.random() * 18, false)
            siegeNormals.push(buildSpecialistSpec('lobber', 'born_in_chaos_v1:zombie_bruiser', lbPos.x, lbPos.y, lbPos.z))
          }
        }
      }

      shuffleArray(siegeNormals)
      var allSpecs = vanguard.concat(siegeNormals).concat(siegeBosses)
      inst.waveTotal = allSpecs.length
      inst._useOrbitalThisWave = !!useOrbital

      var initialBurst = Math.min(useOrbital ? 4 : 2, allSpecs.length)
      for (var initIdx = 0; initIdx < initialBurst; initIdx++) {
        dispatchSiegeSpec(allSpecs[initIdx])
      }
      inst.pendingWaveSpawns = allSpecs.slice(initialBurst)
      inst.nextTrickleTick = inst.server.tickCount + (useOrbital ? 25 : 40)
    }
  }

  function broadcastNear(level, inst, msg) {
    var players = level.players
    var sent = {}
    for (var i = 0; i < players.size(); i++) {
      var p = players.get(i)
      if (Math.hypot(p.x - inst.x, p.z - inst.z) <= 160) {
        p.tell(msg)
        sent[String(p.uuid)] = true
      }
    }
    if (inst.alwaysBarPlayers && inst.alwaysBarPlayers.length) {
      for (var j = 0; j < inst.alwaysBarPlayers.length; j++) {
        var ap = inst.alwaysBarPlayers[j]
        if (ap && !sent[String(ap.uuid)] && String(ap.level.dimension) === String(level.dimension)) {
          ap.tell(msg)
          sent[String(ap.uuid)] = true
        }
      }
    }
  }

  function countInstanceAliveMobs(inst) {
    var count = 0
    var keys = Object.keys(IA.activeMobs)
    for (var i = 0; i < keys.length; i++) {
      if (IA.activeMobs[keys[i]].encounterId === inst.id) count++
    }
    for (var q = 0; q < IA.spawnQueue.length; q++) {
      if (IA.spawnQueue[q].opts && IA.spawnQueue[q].opts.encounterId === inst.id) count++
    }
    if (inst.pendingWaveSpawns && inst.pendingWaveSpawns.length > 0) {
      count += inst.pendingWaveSpawns.length
    }
    if (IA.countPendingDropPodsForEncounter) {
      count += IA.countPendingDropPodsForEncounter(inst.id)
    }
    if (inst.source === 'siege' && inst.teamId && inst.encounter && inst.encounter.siegeConfig &&
        inst.encounter.siegeConfig.requireObjectiveKillForWave && IA.countActiveSiegeObjectives) {
      count += IA.countActiveSiegeObjectives(inst.teamId, inst.waveIndex)
    }
    return count
  }

  IA.startEncounter = function (idOrSlug, level, centerPos, triggeringPlayer, options) {
    var enc = IA.findEncounter(idOrSlug)
    if (!enc) return null
    var opts = options || {}
    var cx = centerPos ? centerPos.x : triggeringPlayer.x
    var cy = IA.clampY(centerPos ? centerPos.y : triggeringPlayer.y)
    var cz = centerPos ? centerPos.z : triggeringPlayer.z

    var snap = IA.computePartySnapshot(level, cx, cy, cz, triggeringPlayer)
    var instId = 'e' + (nextEncSeq++)
    var barColor = opts.source === 'airdrop' ? 'BLUE' : (opts.source === 'siege' ? 'YELLOW' : 'RED')
    var raidBar = IA.createRaidBar(enc.name + ' — Wave 1/' + enc.waves.length, barColor, 'NOTCHED_10')
    var barPlayers = []
    if (snap && snap.players) {
      for (var bp = 0; bp < snap.players.length; bp++) barPlayers.push(snap.players[bp])
    }
    if (opts.extraBarPlayers && opts.extraBarPlayers.length) {
      for (var ep = 0; ep < opts.extraBarPlayers.length; ep++) barPlayers.push(opts.extraBarPlayers[ep])
    }

    var inst = {
      id: instId,
      encounter: enc,
      server: level.server,
      dim: String(level.dimension),
      x: cx,
      y: cy,
      z: cz,
      source: opts.source || 'raid',
      teamId: opts.teamId || null,
      fort: opts.fort || null,
      snapshot: snap,
      countMultOverride: opts.countMultOverride || 1.0,
      waveIndex: 0,
      waveTotal: 1,
      waveStartTick: level.server.tickCount,
      lastKillTick: level.server.tickCount,
      glowApplied: false,
      spawnedCount: 0,
      pendingWaveSpawns: [],
      nextTrickleTick: 0,
      raidBar: raidBar,
      alwaysBarPlayers: barPlayers,
      customBarUpdater: opts.customBarUpdater || null,
      onComplete: opts.onComplete || null
    }
    IA.activeEncounters[instId] = inst

    broadcastNear(level, inst, '§c§l[' + enc.tier + ' ENCOUNTER] §6' + enc.name + ' §7(' + enc.waves.length + ' waves, D_eff ' + snap.dEff.toFixed(1) + ', S_eff ' + snap.sEff + ')')
    spawnWaveMobs(inst, 0)
    updateEncounterBar(inst, level)
    return inst
  }

  function updateEncounterBar(inst, level) {
    if (!inst.raidBar) return
    var alive = countInstanceAliveMobs(inst)
    if (inst.customBarUpdater) {
      inst.customBarUpdater(inst, level, alive)
      return
    }
    var wNum = inst.waveIndex + 1
    var wMax = inst.encounter.waves.length
    var prefix = inst.source === 'siege' ? 'SIEGE: ' : ''
    var title = prefix + inst.encounter.name + ' — Wave ' + wNum + '/' + wMax + ' | ' + alive + ' Left'
    var prog = inst.waveTotal > 0 ? (alive / inst.waveTotal) : 0.0
    IA.updateRaidBar(inst.raidBar, title, prog, level, inst.x, inst.z, 160, null, inst.alwaysBarPlayers)
  }

  IA.abortEncounter = function (server, instId, suppressCallback) {
    var keys = instId ? [instId] : Object.keys(IA.activeEncounters)
    for (var i = 0; i < keys.length; i++) {
      var id = keys[i]
      var inst = IA.activeEncounters[id]
      if (!inst) continue
      inst.pendingWaveSpawns = []
      IA.destroyRaidBar(inst.raidBar)
      IA.clearEncounterMobs(server, id)
      delete IA.activeEncounters[id]
      if (!suppressCallback && inst.onComplete) inst.onComplete(false, inst)
    }
  }

  EntityEvents.death(function (event) {
    IA.safeCall('03_encounters:death', function () {
      var ent = event.entity
      if (!ent || ent.level.clientSide) return
      if (!ent.tags || !ent.tags.contains('ia_encounter_mob')) return
      var now = ent.level.server.tickCount
      var keys = Object.keys(IA.activeEncounters)
      for (var i = 0; i < keys.length; i++) {
        var inst = IA.activeEncounters[keys[i]]
        if (ent.tags.contains('ia_enc_' + inst.id)) {
          inst.lastKillTick = now
          inst.glowApplied = false
          updateEncounterBar(inst, ent.level)
          break
        }
      }
    })
  })

  // Main encounter ticker (wave progression + 45s Glowing + 90s relocation + special mechanics)
  ServerEvents.tick(function (event) {
    var server = event.server
    var now = server.tickCount
    if (now % 20 !== 0) return

    IA.safeCall('03_encounters:tick', function () {
      var ids = Object.keys(IA.activeEncounters)
      for (var i = 0; i < ids.length; i++) {
        var id = ids[i]
        var inst = IA.activeEncounters[id]
        var level = server.getLevel(inst.dim)
        if (!level) continue

        // Staggered siege wave trickle spawning
        if (inst.pendingWaveSpawns && inst.pendingWaveSpawns.length > 0) {
          inst.lastKillTick = now
          if (inst.source === 'siege' && inst.teamId && IA.activeSieges[inst.teamId]) {
            IA.activeSieges[inst.teamId].lastEngagementTick = now
          }
          if (now >= (inst.nextTrickleTick || 0)) {
            var nextSpec = inst.pendingWaveSpawns.shift()
            if (nextSpec) {
              var sObjT = (inst.source === 'siege' && inst.teamId && IA.activeSieges) ? IA.activeSieges[inst.teamId] : null
              var dropMode = inst._useOrbitalThisWave || (sObjT && IA.hasSiegeModifier && IA.hasSiegeModifier(sObjT, 'orbital_drop', inst.waveIndex))
              if (dropMode && sObjT && inst.fort && IA.scheduleOrbitalDropPod) {
                IA.scheduleOrbitalDropPod(server, level, inst.fort, sObjT, inst, nextSpec)
              } else {
                var spawnedEnt = IA.queueOrSpawnMob(level, nextSpec.entityId, nextSpec.x, nextSpec.y, nextSpec.z, nextSpec.opts)
                if (spawnedEnt) {
                  inst.spawnedCount++
                  if (nextSpec.opts && nextSpec.opts.siegeRole === 'heavy_miner' && nextSpec.entityId !== 'born_in_chaos_v1:skeleton_thrasher' && IA.addAttrMod) {
                    if (nextSpec.entityId === 'born_in_chaos_v1:zombie_bruiser' || nextSpec.entityId === 'born_in_chaos_v1:pumpkin_bruiser') {
                      IA.addAttrMod(spawnedEnt, 'minecraft:generic.armor', 'ia_hm_armor', 6.0, 'addition')
                      IA.addAttrMod(spawnedEnt, 'minecraft:generic.knockback_resistance', 'ia_hm_kb', 0.8, 'addition')
                      IA.addAttrMod(spawnedEnt, 'minecraft:generic.movement_speed', 'ia_hm_slow', -0.15, 'multiply_base')
                    } else {
                      IA.addAttrMod(spawnedEnt, 'minecraft:generic.armor', 'ia_hm_armor', 8.0, 'addition')
                      IA.addAttrMod(spawnedEnt, 'minecraft:generic.knockback_resistance', 'ia_hm_kb', 0.8, 'addition')
                      IA.addAttrMod(spawnedEnt, 'minecraft:generic.movement_speed', 'ia_hm_slow', -0.25, 'multiply_base')
                      var scHmT = IA.getAttributeHolder ? IA.getAttributeHolder(spawnedEnt, 'minecraft:generic.scale') : null
                      if (scHmT) scHmT.setBaseValue(1.45)
                    }
                  }
                }
              }
            }
            inst.nextTrickleTick = now + (inst.pendingWaveSpawns.length > 15 ? 20 : (inst._useOrbitalThisWave ? 25 : 40))
          }
        }

      var alive = countInstanceAliveMobs(inst)
      var stalledSec = (now - inst.waveStartTick) / 20

      // Special environmental hazards
      var sp = inst.encounter.special
      if (sp === 'lightning' && now % 100 === 0) {
        var lx = inst.x + (Math.random() - 0.5) * 26
        var lz = inst.z + (Math.random() - 0.5) * 26
        var ly = findSurfaceY(level, lx, inst.y, lz)
        server.runCommandSilent('execute in ' + inst.dim + ' run summon minecraft:lightning_bolt ' + lx.toFixed(1) + ' ' + ly + ' ' + lz.toFixed(1))
      } else if (sp === 'frost_chill' && now % 120 === 0) {
        var plF = level.players
        for (var pf = 0; pf < plF.size(); pf++) {
          var p0 = plF.get(pf)
          if (Math.hypot(p0.x - inst.x, p0.z - inst.z) <= 36) {
            p0.potionEffects.add('minecraft:slowness', 80, 0, false, true)
          }
        }
      } else if (sp === 'dust_squall' && now % 140 === 0) {
        var plD = level.players
        for (var pd = 0; pd < plD.size(); pd++) {
          var p1 = plD.get(pd)
          if (Math.hypot(p1.x - inst.x, p1.z - inst.z) <= 36) {
            p1.potionEffects.add('minecraft:blindness', 50, 0, false, true)
          }
        }
      } else if (sp === 'magnetic_pull' && now % 100 === 0) {
        var plM = level.players
        for (var pm = 0; pm < plM.size(); pm++) {
          var p2 = plM.get(pm)
          if (Math.hypot(p2.x - inst.x, p2.z - inst.z) <= 32) {
            var dx = inst.x - p2.x
            var dz = inst.z - p2.z
            var d = Math.max(1, Math.hypot(dx, dz))
            p2.addDeltaMovement(dx / d * 0.45, 0.15, dz / d * 0.45)
          }
        }
      }

      // 45s Glowing warning + 90s stuck-mob relocation (encounters only complete when mobs are actually defeated)
      var idleSec = (now - inst.lastKillTick) / 20
      if (alive > 0 && idleSec >= 45 && !inst.glowApplied) {
        inst.glowApplied = true
        var mKeysG = Object.keys(IA.activeMobs)
        for (var mg = 0; mg < mKeysG.length; mg++) {
          var mobInfo = IA.activeMobs[mKeysG[mg]]
          if (mobInfo.encounterId === id && mobInfo.dim === inst.dim) {
            var mobEnt = IA.getEntityByUuid(level, mKeysG[mg])
            if (mobEnt && mobEnt.isAlive()) {
              mobEnt.potionEffects.add('minecraft:glowing', 1200, 0, false, false)
            }
          }
        }
        broadcastNear(level, inst, '§e[Encounter] §fRemaining hostiles (§c' + alive + '§f) highlighted with §eGlowing§f!')
      }

      if (alive > 0 && idleSec >= 90) {
        var anchorX = inst.x
        var anchorY = inst.y
        var anchorZ = inst.z
        var pNear = level.players
        var bestDist = 128 * 128
        for (var pn = 0; pn < pNear.size(); pn++) {
          var cand = pNear.get(pn)
          if (cand.isSpectator()) continue
          var dSq = (cand.x - inst.x) * (cand.x - inst.x) + (cand.z - inst.z) * (cand.z - inst.z)
          if (dSq < bestDist) {
            bestDist = dSq
            anchorX = cand.x
            anchorY = cand.y
            anchorZ = cand.z
          }
        }
        var relocated = 0
        var mKeysR = Object.keys(IA.activeMobs)
        for (var mr = 0; mr < mKeysR.length; mr++) {
          var mInfo = IA.activeMobs[mKeysR[mr]]
          if (mInfo.encounterId === id && mInfo.dim === inst.dim) {
            var mEnt = IA.getEntityByUuid(level, mKeysR[mr])
            if (mEnt && mEnt.isAlive()) {
              var rx, ry, rz
              if (inst.source === 'siege' && inst.fort && IA.pickFortRingSpawnPos) {
                var ringP = IA.pickFortRingSpawnPos(level, inst.fort)
                rx = ringP.x
                ry = ringP.y
                rz = ringP.z
              } else {
                var angR = Math.random() * Math.PI * 2
                rx = anchorX + Math.cos(angR) * 14
                rz = anchorZ + Math.sin(angR) * 14
                ry = findSurfaceY(level, rx, anchorY, rz)
              }
              mEnt.teleportTo(rx, ry, rz)
              mEnt.potionEffects.add('minecraft:glowing', 1200, 0, false, false)
              relocated++
            }
          }
        }
        inst.lastKillTick = now
        inst.glowApplied = true
        if (relocated > 0) {
          broadcastNear(level, inst, '§e[Encounter] §7Relocated §f' + relocated + ' §7stuck hostile(s) back into combat!')
        }
      }

      updateEncounterBar(inst, level)

      if (alive === 0) {
        if (inst.source === 'siege') {
          var fortChunkLoaded = level.hasChunk(Math.floor(inst.x) >> 4, Math.floor(inst.z) >> 4)
          var defenderPresent = false
          if (fortChunkLoaded) {
            var pList = level.players
            for (var pi = 0; pi < pList.size(); pi++) {
              var pl = pList.get(pi)
              if (!pl || !pl.isAlive() || pl.isSpectator()) continue
              var pdx = pl.x - inst.x
              var pdz = pl.z - inst.z
              if ((pdx * pdx + pdz * pdz) <= (96 * 96)) {
                defenderPresent = true
                break
              }
            }
          }
          if (!fortChunkLoaded || !defenderPresent) {
            continue
          }
        }
        if (inst.waveIndex + 1 < inst.encounter.waves.length) {
          inst.waveIndex++
          inst.waveStartTick = now
          broadcastNear(level, inst, '§6[' + inst.encounter.name + '] §eWave ' + (inst.waveIndex + 1) + '/' + inst.encounter.waves.length + ' incoming!')
          spawnWaveMobs(inst, inst.waveIndex)
          updateEncounterBar(inst, level)
        } else {
          // Victory!
          IA.destroyRaidBar(inst.raidBar)
          delete IA.activeEncounters[id]
          IA.schedulePostEncounterCleanup(level, inst.x, inst.y, inst.z, 96)
          broadcastNear(level, inst, '§a§l[VICTORY] §e' + inst.encounter.name + ' §acleared!')

          if (inst.onComplete) {
            inst.onComplete(true, inst)
          } else {
            var mDiff = IA.getMDiff(inst.snapshot.dEff, inst.snapshot.sEff)
            var cy = findSurfaceY(level, inst.x, inst.y, inst.z)
            IA.spawnLootrChest(level, inst.x, cy, inst.z, Math.max(1, inst.snapshot.sEff), mDiff, false, inst.encounter.name)
            broadcastNear(level, inst, '§6[Lootr] §eInstanced reward crate spawned at §f' + Math.floor(inst.x) + ', ' + cy + ', ' + Math.floor(inst.z))
          }
        }
      }
    }
    })
  })
})()
