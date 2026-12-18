// priority: 750
// Industrial Archipelago — Channel 1: Frontier Forts, Base Sieges, 40/60 War Vault & Block Salvage Vault

;(function () {
  var IA = global.IA
  var HeightmapTypes = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  var ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var Items = Java.loadClass('net.minecraft.world.item.Items')
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  var Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  var OpenPACServerAPI = Java.loadClass('xaero.pac.common.server.api.OpenPACServerAPI')
  var PlayerConfigOptions = Java.loadClass('xaero.pac.common.server.player.config.api.v2.PlayerConfigOptions')
  var IClaimActionListenerAPI = Java.loadClass('xaero.pac.common.server.claims.action.listener.api.IClaimActionListenerAPI')
  var ClaimActionPermissionOverride = Java.loadClass('xaero.pac.common.server.claims.action.listener.override.api.ClaimActionPermissionOverride')
  var ClaimActionPermissionOverrideType = Java.loadClass('xaero.pac.common.server.claims.action.listener.override.api.ClaimActionPermissionOverrideType')
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var JavaBoolean = Java.loadClass('java.lang.Boolean')
  var JavaInteger = Java.loadClass('java.lang.Integer')

  var FACTORY_TIERS = [
    { wins: 12, chunks: 80, forceloads: 6, cores: 4 },
    { wins: 10, chunks: 66, forceloads: 6, cores: 4 },
    { wins: 9,  chunks: 56, forceloads: 5, cores: 4 },
    { wins: 8,  chunks: 48, forceloads: 5, cores: 3 },
    { wins: 6,  chunks: 40, forceloads: 4, cores: 3 },
    { wins: 4,  chunks: 32, forceloads: 3, cores: 2 },
    { wins: 3,  chunks: 24, forceloads: 2, cores: 2 },
    { wins: 2,  chunks: 18, forceloads: 2, cores: 1 },
    { wins: 1,  chunks: 12, forceloads: 1, cores: 1 },
    { wins: 0,  chunks: 6,  forceloads: 0, cores: 1 }
  ]

  // Stage 1-12 War Vault haul pools (85-90% current stage, 10-15% stage+1 preview)
  // Includes TaCZ ammo/guns/attachments, Create/CBC/CDG/CCA/Nuclear/CelesTech parts, armor plates, NVG, military armor, melee, foods & resources
  var VAULT_STAGE_POOLS = {
    1: [
      { id: 'minecraft:iron_ingot', min: 8, max: 16 },
      { id: 'create:andesite_alloy', min: 8, max: 16 },
      { id: 'minecraft:gunpowder', min: 6, max: 14 },
      { id: 'minecraft:coal', min: 10, max: 20 },
      { id: 'create:copper_sheet', min: 4, max: 8 },
      { id: 'create:cogwheel', min: 4, max: 8 },
      { id: 'farmersdelight:bacon_sandwich', min: 2, max: 5 },
      { id: 'trydeas_meleez:crowbar', min: 1, max: 1 },
      { id: 'trydeas_meleez:baseball_bat', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:9mm', min: 16, max: 32 },
      { id: 'tacz:ammo', ammoId: 'tacz:12g', min: 8, max: 16 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:glock_17', fireMode: 'SEMI', min: 1, max: 1 }
    ],
    2: [
      { id: 'minecraft:iron_ingot', min: 10, max: 20 },
      { id: 'create:zinc_ingot', min: 6, max: 12 },
      { id: 'minecraft:gold_ingot', min: 4, max: 10 },
      { id: 'minecraft:gunpowder', min: 8, max: 16 },
      { id: 'create:iron_sheet', min: 6, max: 12 },
      { id: 'create:mechanical_bearing', min: 1, max: 2 },
      { id: 'farmersdelight:beef_stew', min: 2, max: 4 },
      { id: 'trydeas_meleez:machete', min: 1, max: 1 },
      { id: 'trydeas_meleez:firefighter_axe', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:9mm', min: 24, max: 40 },
      { id: 'tacz:ammo', ammoId: 'tacz:45acp', min: 16, max: 32 },
      { id: 'tacz:ammo', ammoId: 'tacz:12g', min: 12, max: 24 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m1911', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:sight_acro_pistol', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_soviet_soldier_helmet', min: 1, max: 1 }
    ],
    3: [
      { id: 'create:brass_ingot', min: 8, max: 16 },
      { id: 'create:brass_sheet', min: 6, max: 12 },
      { id: 'minecraft:blaze_rod', min: 3, max: 6 },
      { id: 'minecraft:quartz', min: 8, max: 16 },
      { id: 'create:precision_mechanism', min: 1, max: 3 },
      { id: 'create:electron_tube', min: 2, max: 5 },
      { id: 'create:builders_tea', min: 2, max: 4 },
      { id: 'minecraft:golden_apple', min: 1, max: 3 },
      { id: 'trydeas_meleez:ka-bar', min: 1, max: 1 },
      { id: 'trydeas_meleez:kukri', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:9mm', min: 24, max: 48 },
      { id: 'tacz:ammo', ammoId: 'tacz:762x25', min: 24, max: 40 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:cz75', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:sight_coyote', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:light_extended_mag_1', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_soviet_soldier_chestplate', min: 1, max: 1 },
      { id: 'fracturepoint:steel_plate', min: 2, max: 5 }
    ],
    4: [
      { id: 'createbigcannons:cast_iron_ingot', min: 8, max: 16 },
      { id: 'createbigcannons:bronze_ingot', min: 6, max: 12 },
      { id: 'minecraft:obsidian', min: 6, max: 12 },
      { id: 'createdieselgenerators:crude_oil_bucket', min: 1, max: 2 },
      { id: 'create:brass_sheet', min: 6, max: 12 },
      { id: 'minecraft:diamond', min: 2, max: 5 },
      { id: 'farmersdelight:roast_chicken', min: 1, max: 2 },
      { id: 'trydeas_meleez:katana', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:556x45', min: 18, max: 36 },
      { id: 'tacz:ammo', ammoId: 'tacz:762x39', min: 18, max: 36 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m1897', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:uzi', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:muzzle_silencer_phantom_s1', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_fmj', min: 1, max: 1 },
      { id: 'fracturepoint:steel_plate', min: 2, max: 5 },
      { id: 'packengine:fracturepoint_nato_shturmovik_chestplate', min: 1, max: 1 }
    ],
    5: [
      { id: 'createbigcannons:autocannon_cartridge', min: 8, max: 16 },
      { id: 'createbigcannons:ap_autocannon_round', min: 6, max: 12 },
      { id: 'createdieselgenerators:diesel_bucket', min: 1, max: 3 },
      { id: 'createdieselgenerators:engine_piston', min: 2, max: 5 },
      { id: 'minecraft:diamond', min: 3, max: 6 },
      { id: 'create:sturdy_sheet', min: 4, max: 8 },
      { id: 'brewinandchewin:fiery_fondue', min: 1, max: 2 },
      { id: 'trydeas_meleez:tomahawk', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:762x39', min: 24, max: 48 },
      { id: 'tacz:ammo', ammoId: 'tacz:545x39', min: 24, max: 48 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:ak47', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:extended_mag_2', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:grip_magpul_afg', min: 1, max: 1 },
      { id: 'fracturepoint:ceramic_tile', min: 2, max: 5 },
      { id: 'fracturepoint:nvg_battery', min: 1, max: 3 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_chestplate', min: 1, max: 1 }
    ],
    6: [
      { id: 'minecraft:diamond', min: 4, max: 8 },
      { id: 'minecraft:amethyst_shard', min: 8, max: 16 },
      { id: 'minecraft:experience_bottle', min: 6, max: 14 },
      { id: 'create:sturdy_sheet', min: 5, max: 10 },
      { id: 'minecraft:golden_apple', min: 2, max: 4 },
      { id: 'create:precision_mechanism', min: 2, max: 4 },
      { id: 'born_in_chaos_v1:armor_plate_from_dark_metal', min: 2, max: 4 },
      { id: 'born_in_chaos_v1:sharpened_dark_metal_sword', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:556x45', min: 24, max: 48 },
      { id: 'tacz:ammo', ammoId: 'tacz:308', min: 12, max: 24 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m4a1', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_acog_ta31', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_hp', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet_ash', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_sso_soldier_chestplate', min: 1, max: 1 }
    ],
    7: [
      { id: 'createaddition:copper_wire', min: 10, max: 20 },
      { id: 'createaddition:electrum_ingot', min: 5, max: 10 },
      { id: 'createaddition:electrum_sheet', min: 4, max: 8 },
      { id: 'createaddition:capacitor', min: 1, max: 3 },
      { id: 'minecraft:redstone', min: 12, max: 24 },
      { id: 'create:precision_mechanism', min: 2, max: 4 },
      { id: 'brewinandchewin:horror_lasagna', min: 1, max: 2 },
      { id: 'trydeas_meleez:longsword', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:46x30', min: 24, max: 48 },
      { id: 'tacz:ammo', ammoId: 'tacz:308', min: 16, max: 32 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:hk416d', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:laser_peq15', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_overpressure_recoil', min: 1, max: 1 },
      { id: 'born_in_chaos_v1:armor_plate_from_dark_metal', min: 3, max: 6 },
      { id: 'packengine:fracturepoint_ratnik_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet_slate', min: 1, max: 1 }
    ],
    8: [
      { id: 'create:sturdy_sheet', min: 6, max: 12 },
      { id: 'createaddition:electrum_ingot', min: 6, max: 12 },
      { id: 'createbigcannons:ap_autocannon_round', min: 8, max: 16 },
      { id: 'minecraft:netherite_scrap', min: 2, max: 4 },
      { id: 'create:precision_mechanism', min: 2, max: 5 },
      { id: 'minecraft:golden_apple', min: 2, max: 4 },
      { id: 'born_in_chaos_v1:darkwarblade', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:308', min: 18, max: 36 },
      { id: 'tacz:ammo', ammoId: 'tacz:57x28', min: 24, max: 48 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:scar_h', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:extended_mag_3', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_he', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_killa_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_killa_helmet', min: 1, max: 1 }
    ],
    9: [
      { id: 'minecraft:experience_bottle', min: 10, max: 20 },
      { id: 'minecraft:lapis_lazuli', min: 12, max: 24 },
      { id: 'minecraft:diamond', min: 4, max: 8 },
      { id: 'minecraft:enchanted_golden_apple', min: 1, max: 1 },
      { id: 'create:brass_ingot', min: 10, max: 18 },
      { id: 'farmersdelight:honey_glazed_ham', min: 1, max: 2 },
      { id: 'born_in_chaos_v1:nightmare_scythe', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:338', min: 10, max: 20 },
      { id: 'tacz:ammo', ammoId: 'tacz:556x45', min: 30, max: 52 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mk14', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_lpvo_1_6', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_i', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet_slate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_iz_machine_gunner_chestplate_ops', min: 1, max: 1 }
    ],
    10: [
      { id: 'create:sturdy_sheet', min: 8, max: 14 },
      { id: 'minecraft:diamond', min: 5, max: 10 },
      { id: 'minecraft:netherite_scrap', min: 2, max: 5 },
      { id: 'minecraft:blaze_rod', min: 5, max: 10 },
      { id: 'createdieselgenerators:diesel_bucket', min: 2, max: 4 },
      { id: 'create:precision_mechanism', min: 3, max: 5 },
      { id: 'fracturepoint:tagilla_molot', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:50bmg', min: 6, max: 16 },
      { id: 'tacz:ammo', ammoId: 'tacz:68x51fury', min: 18, max: 36 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mcx_spear_lt', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_reap_ir', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:muzzle_silencer_wraith', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_tagilla_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_tagilla_helmet', min: 1, max: 1 }
    ],
    11: [
      { id: 'goingnuclear:crushed_uranium_ore', min: 6, max: 12 },
      { id: 'minecraft:netherite_ingot', min: 1, max: 3 },
      { id: 'celestech:basic_circuit', min: 3, max: 6 },
      { id: 'create:sturdy_sheet', min: 8, max: 14 },
      { id: 'goingnuclear:dosimeter', min: 1, max: 1 },
      { id: 'minecraft:golden_apple', min: 3, max: 6 },
      { id: 'born_in_chaos_v1:great_reaper_axe', min: 1, max: 1 },
      { id: 'tacz:ammo', ammoId: 'tacz:50bmg', min: 8, max: 18 },
      { id: 'tacz:ammo', ammoId: 'tacz:40mm', min: 3, max: 8 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m249', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_xm157', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_sso_machine_gunner_chestplate', min: 1, max: 1 },
      { id: 'celestech:neural_visor', min: 1, max: 1 }
    ],
    12: [
      { id: 'celestech:basic_circuit', min: 4, max: 8 },
      { id: 'celestech:battery_cell_1', min: 1, max: 3 },
      { id: 'minecraft:netherite_ingot', min: 2, max: 4 },
      { id: 'goingnuclear:crushed_uranium_ore', min: 8, max: 16 },
      { id: 'celestech:basic_analysis_chip', min: 1, max: 2 },
      { id: 'celestech:cadence_chip_1', min: 1, max: 2 },
      { id: 'minecraft:enchanted_golden_apple', min: 1, max: 2 },
      { id: 'tacz:ammo', ammoId: 'tacz:50bmg', min: 12, max: 24 },
      { id: 'tacz:ammo', ammoId: 'tacz:rpg_rocket', min: 2, max: 4 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:aa12', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m107', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_he', min: 1, max: 1 },
      { id: 'celestech:hyperadvanced_neural_visor', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_sso_machine_gunner_chestplate', min: 1, max: 1 }
    ]
  }

  IA.forts = {}         // teamId -> fort obj
  IA.activeSieges = {}  // teamId -> siege state
  IA.pendingGarrisons = {} // teamId -> { teamId, startTick, endTick, bar }
  IA.soloOptIn = {}     // teamId -> bool

  IA.getFactoryTier = function (wins) {
    for (var i = 0; i < FACTORY_TIERS.length; i++) {
      if (wins >= FACTORY_TIERS[i].wins) return FACTORY_TIERS[i]
    }
    return FACTORY_TIERS[FACTORY_TIERS.length - 1]
  }

  IA.getNextFactoryTier = function (wins) {
    for (var i = FACTORY_TIERS.length - 1; i >= 0; i--) {
      if (FACTORY_TIERS[i].wins > wins) return FACTORY_TIERS[i]
    }
    return null
  }

  function getWorldGameTime(server) {
    if (!server) return 0
    try {
      var ow = server.overworld()
      if (ow && ow.time != null) return Number(ow.time)
    } catch (e) {}
    return Number(server.tickCount || 0)
  }
  IA.getWorldGameTime = getWorldGameTime

  IA.teamMeta = {}

  function getTeamMeta(teamId) {
    if (!IA.teamMeta[teamId]) {
      IA.teamMeta[teamId] = {
        wins: 0,
        abandonCooldownUntilDay: 0,
        nextSiegeDay: 0,
        forceloadsSuspended: false,
        factoryBonusClaims: 0,
        factoryBonusForceloads: 0,
        lastOwnerUuid: ''
      }
    }
    return IA.teamMeta[teamId]
  }
  IA.getTeamMeta = getTeamMeta

  function saveTeamMeta(server, teamId) {
    if (!server || !teamId) return
    var meta = getTeamMeta(teamId)
    var sdata = server.persistentData
    var root = sdata.getCompound('ia_fort_team_meta')
    var mt = root.getCompound(teamId)
    mt.putInt('wins', meta.wins || 0)
    mt.putLong('abandonCooldownUntilDay', meta.abandonCooldownUntilDay || 0)
    mt.putLong('nextSiegeDay', meta.nextSiegeDay || 0)
    mt.putBoolean('forceloadsSuspended', !!meta.forceloadsSuspended)
    mt.putInt('factoryBonusClaims', meta.factoryBonusClaims || 0)
    mt.putInt('factoryBonusForceloads', meta.factoryBonusForceloads || 0)
    mt.putString('lastOwnerUuid', meta.lastOwnerUuid ? String(meta.lastOwnerUuid) : '')
    root.put(teamId, mt)
    sdata.put('ia_fort_team_meta', root)
  }
  IA.saveTeamMeta = saveTeamMeta

  function loadTeamMetaFromServer(server) {
    var sdata = server.persistentData
    if (!sdata.contains('ia_fort_team_meta')) return
    var root = sdata.getCompound('ia_fort_team_meta')
    var keys = root.getAllKeys()
    keys.forEach(function (teamId) {
      var mt = root.getCompound(teamId)
      IA.teamMeta[teamId] = {
        wins: mt.getInt('wins'),
        abandonCooldownUntilDay: mt.getLong('abandonCooldownUntilDay'),
        nextSiegeDay: mt.getLong('nextSiegeDay'),
        forceloadsSuspended: mt.getBoolean('forceloadsSuspended'),
        factoryBonusClaims: mt.getInt('factoryBonusClaims'),
        factoryBonusForceloads: mt.getInt('factoryBonusForceloads'),
        lastOwnerUuid: mt.contains('lastOwnerUuid') ? String(mt.getString('lastOwnerUuid')) : ''
      }
    })
  }

  IA.syncTeamFactoryOpacLimits = function (server, teamId, ownerUuidStr) {
    if (!server || !teamId) return false
    try {
      var meta = getTeamMeta(teamId)
      var ownerStr = ownerUuidStr || (IA.forts[teamId] && IA.forts[teamId].ownerUuid) || meta.lastOwnerUuid
      if (!ownerStr) return false
      meta.lastOwnerUuid = String(ownerStr)

      var pac = OpenPACServerAPI.get(server)
      if (!pac) return false
      var cfg = pac.getPlayerConfigManager().getLoadedConfig(IA.UUID.fromString(meta.lastOwnerUuid))
      if (!cfg) return false

      var tier = IA.getFactoryTier(meta.wins || 0)
      var targetBonusClaims = Math.max(0, tier.chunks - 6)
      var targetBonusForceloads = meta.forceloadsSuspended ? 0 : Math.max(0, tier.forceloads)

      var prevClaims = meta.factoryBonusClaims || 0
      var deltaClaims = targetBonusClaims - prevClaims
      if (deltaClaims !== 0) {
        var curClaims = Number(cfg.getRaw(PlayerConfigOptions.BONUS_CHUNK_CLAIMS) || 0)
        cfg.tryToSet(PlayerConfigOptions.BONUS_CHUNK_CLAIMS, JavaInteger.valueOf(Math.max(0, curClaims + deltaClaims)))
        meta.factoryBonusClaims = targetBonusClaims
      }

      var prevFl = meta.factoryBonusForceloads || 0
      var deltaFl = targetBonusForceloads - prevFl
      if (deltaFl !== 0) {
        var curFl = Number(cfg.getRaw(PlayerConfigOptions.BONUS_CHUNK_FORCELOADS) || 0)
        cfg.tryToSet(PlayerConfigOptions.BONUS_CHUNK_FORCELOADS, JavaInteger.valueOf(Math.max(0, curFl + deltaFl)))
        meta.factoryBonusForceloads = targetBonusForceloads
      }

      cfg.tryToSet(PlayerConfigOptions.FORCELOAD, JavaBoolean.valueOf(!meta.forceloadsSuspended))
      cfg.tryToSet(PlayerConfigOptions.ALLOWED_TO_ADD_FORCELOADS, JavaBoolean.valueOf(!meta.forceloadsSuspended))
      saveTeamMeta(server, teamId)
      return true
    } catch (e) {
      IA.logError('04_fort:syncTeamFactoryOpacLimits', e)
    }
    return false
  }

  function parseJsonArr(str) {
    if (!str) return []
    try {
      var parsed = JSON.parse(String(str))
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      return []
    }
  }

  var fortsLoaded = false

  function loadFortsFromServer(server) {
    fortsLoaded = true
    registerOpacFortClaimListener(server)
    loadTeamMetaFromServer(server)
    var sdata = server.persistentData
    if (!sdata.contains('ia_forts')) return
    var tag = sdata.getCompound('ia_forts')
    var keys = tag.getAllKeys()
    keys.forEach(function (teamId) {
      var ft = tag.getCompound(teamId)
      var solo = ft.getBoolean('soloOptIn')
      IA.soloOptIn[teamId] = solo
      var meta = getTeamMeta(teamId)
      var loadedWins = ft.getInt('wins')
      if (loadedWins > (meta.wins || 0)) {
        meta.wins = loadedWins
        saveTeamMeta(server, teamId)
      }
      IA.forts[teamId] = {
        teamId: teamId,
        dim: String(ft.getString('dim')),
        x: ft.getInt('x'),
        y: ft.getInt('y'),
        z: ft.getInt('z'),
        wins: meta.wins || loadedWins,
        pendingSiege: ft.getBoolean('pendingSiege'),
        cooldownUntilDay: ft.getLong('cooldownUntilDay'),
        decommissionEndDay: ft.getLong('decommissionEndDay'),
        vaultRides: ft.getInt('vaultRides'),
        cashoutEndTick: ft.getLong('cashoutEndTick'),
        occupied: ft.getBoolean('occupied'),
        garrisonSpawnAtGameTime: ft.contains('garrisonSpawnAtGameTime') ? ft.getLong('garrisonSpawnAtGameTime') : 0,
        occupationExpireDay: ft.contains('occupationExpireDay') ? ft.getLong('occupationExpireDay') : 0,
        garrisonCaptainUuid: ft.contains('garrisonCaptainUuid') ? String(ft.getString('garrisonCaptainUuid')) : '',
        _missingCapChecks: 0,
        soloOptIn: solo,
        ownerUuid: ft.contains('ownerUuid') ? String(ft.getString('ownerUuid')) : '',
        subConfigIndex: ft.contains('subConfigIndex') ? ft.getInt('subConfigIndex') : -1,
        ringSubConfigIndex: ft.contains('ringSubConfigIndex') ? ft.getInt('ringSubConfigIndex') : -1,
        bonusClaimsGranted: ft.contains('bonusClaimsGranted') ? ft.getInt('bonusClaimsGranted') : 0,
        vaultItems: parseJsonArr(ft.getString('vaultItemsJson')),
        salvageItems: parseJsonArr(ft.getString('salvageItemsJson')),
        _salvageDirty: false
      }
    })
    var nowGt = getWorldGameTime(server)
    var fKeys = Object.keys(IA.forts)
    for (var fi = 0; fi < fKeys.length; fi++) {
      var fObj = IA.forts[fKeys[fi]]
      if (fObj && fObj.ownerUuid && !IA.activeSieges[fObj.teamId]) {
        IA.applyFortOpacRules(server, fObj, 'peacetime')
        if (IA.ensureFortChunkClaims) IA.ensureFortChunkClaims(server, fObj)
        IA.syncTeamFactoryOpacLimits(server, fObj.teamId, fObj.ownerUuid)
      }
      if (fObj && fObj.occupied && fObj.garrisonSpawnAtGameTime > 0 && !IA.pendingGarrisons[fObj.teamId]) {
        var endGt = Math.max(nowGt + 40, fObj.garrisonSpawnAtGameTime)
        var pgBar = IA.createRaidBar('HOSTILE GARRISON INCOMING', 'PURPLE', 'NOTCHED_10')
        IA.pendingGarrisons[fObj.teamId] = {
          teamId: fObj.teamId,
          startGameTime: nowGt,
          endGameTime: endGt,
          bar: pgBar
        }
      }
    }
  }

  function saveFort(server, fort) {
    var sdata = server.persistentData
    var tag = sdata.getCompound('ia_forts')
    var ft = tag.getCompound(fort.teamId)
    ft.putString('dim', fort.dim)
    ft.putInt('x', fort.x)
    ft.putInt('y', fort.y)
    ft.putInt('z', fort.z)
    ft.putInt('wins', fort.wins || 0)
    ft.putBoolean('pendingSiege', !!fort.pendingSiege)
    ft.putLong('cooldownUntilDay', fort.cooldownUntilDay || 0)
    ft.putLong('decommissionEndDay', fort.decommissionEndDay || 0)
    ft.putInt('vaultRides', fort.vaultRides || 0)
    ft.putLong('cashoutEndTick', fort.cashoutEndTick || 0)
    ft.putBoolean('occupied', !!fort.occupied)
    ft.putLong('garrisonSpawnAtGameTime', fort.garrisonSpawnAtGameTime || 0)
    ft.putLong('occupationExpireDay', fort.occupationExpireDay || 0)
    ft.putString('garrisonCaptainUuid', fort.garrisonCaptainUuid ? String(fort.garrisonCaptainUuid) : '')
    ft.putBoolean('soloOptIn', !!IA.soloOptIn[fort.teamId])
    ft.putString('ownerUuid', fort.ownerUuid ? String(fort.ownerUuid) : '')
    ft.putInt('subConfigIndex', fort.subConfigIndex != null ? fort.subConfigIndex : -1)
    ft.putInt('ringSubConfigIndex', fort.ringSubConfigIndex != null ? fort.ringSubConfigIndex : -1)
    ft.putInt('bonusClaimsGranted', fort.bonusClaimsGranted || 0)
    ft.putString('vaultItemsJson', JSON.stringify(fort.vaultItems || []))
    ft.putString('salvageItemsJson', JSON.stringify(fort.salvageItems || []))
    fort._salvageDirty = false
    tag.put(fort.teamId, ft)
    sdata.put('ia_forts', tag)
  }
  IA.saveFort = saveFort

  function removeFort(server, teamId) {
    delete IA.forts[teamId]
    var sdata = server.persistentData
    if (sdata.contains('ia_forts')) {
      var tag = sdata.getCompound('ia_forts')
      tag.remove(teamId)
      sdata.put('ia_forts', tag)
    }
  }
  IA.removeFort = removeFort

  function vaultSpecKey(item) {
    return String(item.id || '') + '|' + String(item.gunId || '') + '|' + String(item.ammoId || '') + '|' + String(item.attachmentId || '')
  }

  IA.rollWarVaultBank = function (server, fort, stage, mDiff) {
    var st = Math.max(1, Math.min(12, Math.floor(stage || 1)))
    var curPool = VAULT_STAGE_POOLS[st] || VAULT_STAGE_POOLS[1]
    var stacks = 10 + Math.floor(Math.random() * 5)

    if (!fort.vaultItems) fort.vaultItems = []
    var byKey = {}
    for (var k = 0; k < fort.vaultItems.length; k++) {
      byKey[vaultSpecKey(fort.vaultItems[k])] = fort.vaultItems[k]
    }

    var addedCount = 0
    for (var i = 0; i < stacks; i++) {
      var usePreview = (st < 12) && (Math.random() < 0.12)
      var pool = curPool
      if (usePreview) {
        if (st >= 5 && st <= 10) {
          var midSt = 5 + Math.floor(Math.random() * 6)
          pool = VAULT_STAGE_POOLS[midSt] || curPool
        } else {
          pool = VAULT_STAGE_POOLS[Math.min(12, st + 1)] || curPool
        }
      }
      var pick = pool[Math.floor(Math.random() * pool.length)]
      var amt = Math.max(1, pick.min + Math.floor(Math.random() * (pick.max - pick.min + 1)))
      var key = vaultSpecKey(pick)
      if (byKey[key]) {
        byKey[key].count += amt
        byKey[key].stage = Math.max(byKey[key].stage || st, st)
      } else {
        var entry = { id: pick.id, count: amt, stage: st }
        if (pick.gunId) entry.gunId = pick.gunId
        if (pick.fireMode) entry.fireMode = pick.fireMode
        if (pick.ammoId) entry.ammoId = pick.ammoId
        if (pick.attachmentId) entry.attachmentId = pick.attachmentId
        fort.vaultItems.push(entry)
        byKey[key] = entry
      }
      addedCount += amt
    }
    fort.vaultRides = (fort.vaultRides || 0) + 1
    saveFort(server, fort)
    return addedCount
  }

  IA.getFortCoreNear = function (level, x, z, radius) {
    var dim = String(level.dimension)
    var rSq = radius * radius
    var keys = Object.keys(IA.forts)
    for (var i = 0; i < keys.length; i++) {
      var f = IA.forts[keys[i]]
      if (f.dim !== dim) continue
      var dx = f.x - x
      var dz = f.z - z
      if ((dx * dx + dz * dz) <= rSq) return f
    }
    return null
  }

  ServerEvents.loaded(function (event) {
    loadFortsFromServer(event.server)
  })

  // Recipe for Frontier Fort Core
  ServerEvents.recipes(function (event) {
    event.shaped('kubejs:fort_core', [
      'ABA',
      'BCB',
      'ABA'
    ], {
      A: 'minecraft:iron_block',
      B: 'create:andesite_casing',
      C: 'minecraft:lodestone'
    })
  })

  function getOceanOrRiverBiomeId(level, blockPos) {
    try {
      var holder = level.getBiome(blockPos)
      var biomeId = 'unknown'
      var keyOpt = holder.unwrapKey()
      if (keyOpt.isPresent()) biomeId = String(keyOpt.get().location())

      var tags = ['minecraft:is_ocean', 'minecraft:is_deep_ocean', 'minecraft:is_river', 'c:is_ocean', 'c:is_river']
      for (var t = 0; t < tags.length; t++) {
        if (IA.biomeInTag(level, blockPos, tags[t])) return biomeId
      }
      if (biomeId.indexOf('ocean') !== -1 || biomeId.indexOf('river') !== -1) {
        return biomeId
      }
    } catch (e) {
      IA.logError('04_fort:getOceanOrRiverBiomeId', e)
    }
    return null
  }

  function findNearbyOceanOrRiver(level, pos, radius) {
    var r = radius || 20
    var rSq = r * r
    var rawY = Math.floor(pos.y)
    var checkY = Math.max(64, rawY)
    var centerId = getOceanOrRiverBiomeId(level, new BlockPos(pos.x, rawY, pos.z)) || getOceanOrRiverBiomeId(level, new BlockPos(pos.x, checkY, pos.z))
    if (centerId) return { biome: centerId, dist: 0 }

    var best = null
    for (var dx = -r; dx <= r; dx += 4) {
      for (var dz = -r; dz <= r; dz += 4) {
        if (dx === 0 && dz === 0) continue
        var dSq = dx * dx + dz * dz
        if (dSq > rSq) continue
        var bid = getOceanOrRiverBiomeId(level, new BlockPos(pos.x + dx, checkY, pos.z + dz))
        if (bid) {
          var d = Math.round(Math.sqrt(dSq))
          if (!best || d < best.dist) best = { biome: bid, dist: d }
        }
      }
    }

    var diag = Math.round(r * 0.7071)
    var perim = [
      [r, 0], [-r, 0], [0, r], [0, -r],
      [diag, diag], [diag, -diag], [-diag, diag], [-diag, -diag]
    ]
    for (var i = 0; i < perim.length; i++) {
      var px = perim[i][0]
      var pz = perim[i][1]
      var pId = getOceanOrRiverBiomeId(level, new BlockPos(pos.x + px, checkY, pos.z + pz))
      if (pId) {
        var pd = Math.round(Math.hypot(px, pz))
        if (!best || pd < best.dist) best = { biome: pId, dist: pd }
      }
    }
    return best
  }

  var FTBTeamsAPI = null
  try { FTBTeamsAPI = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI') } catch (e) {}

  function resolveOpacOwnerUuid(server, player) {
    try {
      if (FTBTeamsAPI) {
        var mgr = FTBTeamsAPI.api().getManager()
        var opt = mgr.getTeamForPlayer(player)
        if (opt && opt.isPresent()) {
          var team = opt.get()
          if (team.isPartyTeam() && team.getOwner() != null) {
            return team.getOwner()
          }
        }
      }
    } catch (e) {}
    try {
      var pac = OpenPACServerAPI.get(server)
      if (pac) {
        var party = pac.getPartyManager().getPartyByMember(player.uuid)
        if (party != null && party.getOwner() != null) {
          return party.getOwner().getUUID()
        }
      }
    } catch (e) {}
    return player.uuid
  }

  function ownerIdFromFort(fort) {
    return IA.UUID.fromString(String(fort.ownerUuid))
  }

  function configureRingSubConfig(sub) {
    sub.tryToSet(PlayerConfigOptions.PROTECT_CLAIMED_CHUNKS, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.FULL_ACCESS, 'N')
    sub.tryToSet(PlayerConfigOptions.CLAIMS_NAME, 'Frontier Fort [PERIMETER]')
    sub.tryToSet(PlayerConfigOptions.CLAIMS_COLOR, JavaInteger.valueOf(0x64748B))
    sub.tryToSet(PlayerConfigOptions.CLAIM_MOB_GRIEFING_OVERRIDE, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_PLAYERS, 'N')
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_MOBS, 'N')
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_OTHER, 'N')
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_EXPLOSIONS, JavaBoolean.valueOf(false))
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_FIRE_SPREAD, JavaBoolean.valueOf(false))
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ITEM_USE, 'E')
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_PLAYERS, 'E')
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_MOBS, 'E')
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_EXPLOSIONS, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_PLAYERS_BY_PLAYERS, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_PLAYERS_BY_MOBS, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_PLAYERS_BY_OTHER, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_RAIDS, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_FLUID_BARRIER, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_DISPENSER_BARRIER, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_PISTON_BARRIER, JavaBoolean.valueOf(true))
    sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_HOSTILE_NATURAL_SPAWN, JavaBoolean.valueOf(true))
  }

  IA.applyFortOpacRules = function (server, fort, mode) {
    if (!fort || !fort.ownerUuid) return -1
    try {
      var pac = OpenPACServerAPI.get(server)
      if (!pac) return -1
      var ownerId = ownerIdFromFort(fort)
      var cfg = pac.getPlayerConfigManager().getLoadedConfig(ownerId)
      if (!cfg) return -1
      var sub = cfg.getSubConfig('frontier_fort')
      if (!sub) sub = cfg.createSubConfig('frontier_fort')
      if (!sub) return -1

      // Inner 3x3 buildable zone
      sub.tryToSet(PlayerConfigOptions.PROTECT_CLAIMED_CHUNKS, JavaBoolean.valueOf(true))
      sub.tryToSet(PlayerConfigOptions.FULL_ACCESS, 'P')
      sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_PLAYERS_BY_PLAYERS, JavaBoolean.valueOf(true))
      sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_PLAYERS_BY_MOBS, JavaBoolean.valueOf(true))
      sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_PLAYERS_BY_OTHER, JavaBoolean.valueOf(true))
      sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_RAIDS, JavaBoolean.valueOf(true))
      sub.tryToSet(PlayerConfigOptions.CLAIM_FLUID_BARRIER, JavaBoolean.valueOf(true))
      sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_HOSTILE_NATURAL_SPAWN, JavaBoolean.valueOf(true))

      if (mode === 'pve_siege') {
        sub.tryToSet(PlayerConfigOptions.CLAIMS_NAME, 'Frontier Fort [SIEGE]')
        sub.tryToSet(PlayerConfigOptions.CLAIMS_COLOR, JavaInteger.valueOf(0xDC2626))
        sub.tryToSet(PlayerConfigOptions.CLAIM_MOB_GRIEFING_OVERRIDE, JavaBoolean.valueOf(false))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_MOBS, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_OTHER, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_EXPLOSIONS, JavaBoolean.valueOf(true))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_EXPLOSIONS, JavaBoolean.valueOf(true))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_MOBS, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_PLAYERS, 'P')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ITEM_USE, 'P')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_PLAYERS, 'P')
        sub.tryToSet(PlayerConfigOptions.CLAIM_DISPENSER_BARRIER, JavaBoolean.valueOf(true))
        sub.tryToSet(PlayerConfigOptions.CLAIM_PISTON_BARRIER, JavaBoolean.valueOf(true))
      } else if (mode === 'pvp_siege') {
        sub.tryToSet(PlayerConfigOptions.CLAIMS_NAME, 'Frontier Fort [PVP SIEGE]')
        sub.tryToSet(PlayerConfigOptions.CLAIMS_COLOR, JavaInteger.valueOf(0x991B1B))
        sub.tryToSet(PlayerConfigOptions.CLAIM_MOB_GRIEFING_OVERRIDE, JavaBoolean.valueOf(false))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_MOBS, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_OTHER, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_EXPLOSIONS, JavaBoolean.valueOf(true))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_EXPLOSIONS, JavaBoolean.valueOf(true))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_MOBS, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_PLAYERS, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ITEM_USE, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_PLAYERS, 'E')
        sub.tryToSet(PlayerConfigOptions.CLAIM_DISPENSER_BARRIER, JavaBoolean.valueOf(false))
        sub.tryToSet(PlayerConfigOptions.CLAIM_PISTON_BARRIER, JavaBoolean.valueOf(false))
      } else {
        sub.tryToSet(PlayerConfigOptions.CLAIMS_NAME, 'Frontier Fort')
        sub.tryToSet(PlayerConfigOptions.CLAIMS_COLOR, JavaInteger.valueOf(0xE67E22))
        sub.tryToSet(PlayerConfigOptions.CLAIM_MOB_GRIEFING_OVERRIDE, JavaBoolean.valueOf(true))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_MOBS, 'N')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_OTHER, 'N')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_EXPLOSIONS, JavaBoolean.valueOf(false))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_EXPLOSIONS, JavaBoolean.valueOf(false))
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_MOBS, 'N')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_BLOCKS_BY_PLAYERS, 'P')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ITEM_USE, 'P')
        sub.tryToSet(PlayerConfigOptions.CLAIM_EXCEPTION_ENTITIES_BY_PLAYERS, 'P')
        sub.tryToSet(PlayerConfigOptions.CLAIM_DISPENSER_BARRIER, JavaBoolean.valueOf(true))
        sub.tryToSet(PlayerConfigOptions.CLAIM_PISTON_BARRIER, JavaBoolean.valueOf(true))
      }

      var ringSub = cfg.getSubConfig('fort_ring')
      if (!ringSub) ringSub = cfg.createSubConfig('fort_ring')
      if (ringSub) {
        configureRingSubConfig(ringSub)
        fort.ringSubConfigIndex = ringSub.getSubIndex()
      }
      fort.subConfigIndex = sub.getSubIndex()
      return fort.subConfigIndex
    } catch (e) {
      IA.logError('04_fort:applyOpacRules', e)
    }
    return -1
  }

  IA.getFortChunkZone = function (dimStr, cx, cz) {
    var keys = Object.keys(IA.forts)
    for (var i = 0; i < keys.length; i++) {
      var f = IA.forts[keys[i]]
      if (!f || f.dim !== dimStr) continue
      var cheb = Math.max(Math.abs(cx - (f.x >> 4)), Math.abs(cz - (f.z >> 4)))
      if (cheb <= 1) return { fort: f, zone: 'inner' }
      if (cheb <= 3) return { fort: f, zone: 'ring' }
    }
    return null
  }

  IA.findFortOwningChunk = function (dimStr, cx, cz) {
    var hit = IA.getFortChunkZone(dimStr, cx, cz)
    return hit ? hit.fort : null
  }

  IA.findFortInnerChunk = function (dimStr, cx, cz) {
    var hit = IA.getFortChunkZone(dimStr, cx, cz)
    return (hit && hit.zone === 'inner') ? hit.fort : null
  }

  IA._onFortClaimActionOverride = function (playerId, dim, cx, cz, action, claimsManager, currentOverride, server) {
    try {
      var fort = IA.findFortOwningChunk(String(dim), cx, cz)
      if (fort != null) {
        return new ClaimActionPermissionOverride(
          ClaimActionPermissionOverrideType.FORBID,
          Component.literal('Frontier Fort 7x7 claim (3x3 buildable + 2-chunk perimeter) cannot be claimed over or unclaimed manually.')
        )
      }
    } catch (e) {
      IA.logError('04_fort:claimActionOverride', e)
    }
    return currentOverride
  }

  function registerOpacFortClaimListener(server) {
    if (!server || IA._opacFortListenerServer === server) return
    try {
      var pac = OpenPACServerAPI.get(server)
      if (!pac) return
      var alm = pac.getServerClaimsManager().getActionListenerManager()
      alm.register(new IClaimActionListenerAPI({
        getName: function () { return 'industrial_archipelago_fort_lock' },
        overrideClaimingActionPermission: function (pid, dim, cx, cz, act, cm, cur, srv) {
          return global.IA._onFortClaimActionOverride(pid, dim, cx, cz, act, cm, cur, srv)
        },
        handleSuccessfulClaimingAction: function () {}
      }))
      IA._opacFortListenerServer = server
    } catch (e) {
      IA.logError('04_fort:registerClaimListener', e)
    }
  }

  IA.ensureFortChunkClaims = function (server, fort) {
    if (!server || !fort || !fort.ownerUuid) return 0
    try {
      registerOpacFortClaimListener(server)
      var pac = OpenPACServerAPI.get(server)
      if (!pac) return 0
      if (fort.subConfigIndex == null || fort.subConfigIndex < 0 || fort.ringSubConfigIndex == null || fort.ringSubConfigIndex < 0) {
        var mode = (IA.activeSieges && IA.activeSieges[fort.teamId]) ? (IA.activeSieges[fort.teamId].mode === 'pvp' ? 'pvp_siege' : 'pve_siege') : 'peacetime'
        IA.applyFortOpacRules(server, fort, mode)
      }
      var innerIdx = fort.subConfigIndex
      if (innerIdx == null || innerIdx < 0) return 0
      var ringIdx = (fort.ringSubConfigIndex != null && fort.ringSubConfigIndex >= 0) ? fort.ringSubConfigIndex : innerIdx

      var ownerUuid = ownerIdFromFort(fort)
      var claims = pac.getServerClaimsManager()
      var dimId = ResourceLocation.parse(String(fort.dim))
      var centerCx = fort.x >> 4
      var centerCz = fort.z >> 4
      var claimedCount = 0

      for (var dx = -3; dx <= 3; dx++) {
        for (var dz = -3; dz <= 3; dz++) {
          var cx = centerCx + dx
          var cz = centerCz + dz
          var targetSub = Math.max(Math.abs(dx), Math.abs(dz)) <= 1 ? innerIdx : ringIdx
          var existing = claims.get(dimId, cx, cz)
          if (existing == null) {
            claims.claim(dimId, ownerUuid, targetSub, cx, cz, false)
            claimedCount++
          } else if (String(existing.getPlayerId()) !== fort.ownerUuid || existing.getSubConfigIndex() !== targetSub) {
            claims.claim(dimId, ownerUuid, targetSub, cx, cz, false)
          }
        }
      }

      if (claimedCount > 0) {
        var cfg = pac.getPlayerConfigManager().getLoadedConfig(ownerUuid)
        if (cfg) {
          var curBonus = Number(cfg.getRaw(PlayerConfigOptions.BONUS_CHUNK_CLAIMS) || 0)
          cfg.tryToSet(PlayerConfigOptions.BONUS_CHUNK_CLAIMS, JavaInteger.valueOf(curBonus + claimedCount))
        }
        fort.bonusClaimsGranted = (fort.bonusClaimsGranted || 0) + claimedCount
      }
      saveFort(server, fort)
      return claimedCount
    } catch (e) {
      IA.logError('04_fort:ensureFortChunkClaims', e)
    }
    return 0
  }

  IA.claimFortChunks = function (server, player, fort) {
    try {
      var ownerUuid = resolveOpacOwnerUuid(server, player)
      fort.ownerUuid = String(ownerUuid)
      IA.applyFortOpacRules(server, fort, 'peacetime')
      return IA.ensureFortChunkClaims(server, fort)
    } catch (e) {
      IA.logError('04_fort:claimFortChunks', e)
    }
    return 0
  }

  IA.unclaimFortChunks = function (server, fort) {
    if (!fort || !fort.ownerUuid) return 0
    try {
      var pac = OpenPACServerAPI.get(server)
      if (!pac) return 0
      var claims = pac.getServerClaimsManager()
      var dimId = ResourceLocation.parse(String(fort.dim))
      var centerCx = fort.x >> 4
      var centerCz = fort.z >> 4
      var unclaimed = 0
      for (var dx = -3; dx <= 3; dx++) {
        for (var dz = -3; dz <= 3; dz++) {
          var cx = centerCx + dx
          var cz = centerCz + dz
          var existing = claims.get(dimId, cx, cz)
          if (existing != null && String(existing.getPlayerId()) === fort.ownerUuid) {
            var eSub = existing.getSubConfigIndex()
            var matchInner = fort.subConfigIndex < 0 || eSub === fort.subConfigIndex
            var matchRing = fort.ringSubConfigIndex >= 0 && eSub === fort.ringSubConfigIndex
            if (matchInner || matchRing) {
              claims.unclaim(dimId, cx, cz)
              unclaimed++
            }
          }
        }
      }
      var granted = fort.bonusClaimsGranted || 0
      if (granted > 0) {
        var cfg = pac.getPlayerConfigManager().getLoadedConfig(ownerIdFromFort(fort))
        if (cfg) {
          var curBonus = Number(cfg.getRaw(PlayerConfigOptions.BONUS_CHUNK_CLAIMS) || 0)
          cfg.tryToSet(PlayerConfigOptions.BONUS_CHUNK_CLAIMS, JavaInteger.valueOf(Math.max(0, curBonus - granted)))
        }
        fort.bonusClaimsGranted = 0
      }
      return unclaimed
    } catch (e) {
      IA.logError('04_fort:unclaimFortChunks', e)
    }
    return 0
  }

  IA.placeFortForPlayer = function (player, pos, skipValidation) {
    var level = player.level
    var teamId = IA.getTeamId(player)
    var worldDay = Math.floor(level.dayTime() / 24000)

    var meta = getTeamMeta(teamId)
    if (IA.forts[teamId]) {
      return { ok: false, msg: 'Your team already has an active Frontier Fort Core!' }
    }
    if (!skipValidation) {
      if (worldDay < (meta.abandonCooldownUntilDay || 0)) {
        return { ok: false, msg: 'Fort Force-Abandon cooldown active until Day ' + meta.abandonCooldownUntilDay + ' (' + (meta.abandonCooldownUntilDay - worldDay) + ' day(s) remaining).' }
      }
      if (pos.y < 50 && !(level.isFlat && level.isFlat())) return { ok: false, msg: 'Fort Core must be placed at Y >= 50.' }
      if (String(level.dimension) !== 'minecraft:overworld') return { ok: false, msg: 'Fort Cores can only be placed in the Overworld.' }
      if (IA.isNearFactoryOpacClaim(level, pos.x, pos.z, 10)) return { ok: false, msg: 'Fort Core must be >= 150 blocks from Factory claims.' }
      if (IA.isNearOpacClaim(level, pos.x, pos.z, 3, false)) return { ok: false, msg: 'Fort Core 7x7 claim area overlaps an existing OPAC claim.' }
      if (IA.getFortCoreNear(level, pos.x, pos.z, 150)) return { ok: false, msg: 'Fort Core must be >= 150 blocks from other Forts.' }

      try {
        var surfY = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, pos.x, pos.z)
        if (Math.abs(pos.y - surfY) > 20) return { ok: false, msg: 'Fort Core must be within 20 blocks of natural surface.' }
        var waterHit = findNearbyOceanOrRiver(level, pos, 20)
        if (waterHit) {
          if (waterHit.dist === 0) {
            return { ok: false, msg: 'Fort Core cannot be placed in ocean or river biomes (' + waterHit.biome + ').' }
          }
          return { ok: false, msg: 'Fort Core must be >= 20 blocks away from ocean and river biomes (found ' + waterHit.biome + ' ' + waterHit.dist + 'b away).' }
        }
      } catch (e) {
        IA.logError('04_fort:placeValidation', e)
      }
    }

    var fort = {
      teamId: teamId,
      dim: String(level.dimension),
      x: Math.floor(pos.x),
      y: Math.floor(pos.y),
      z: Math.floor(pos.z),
      wins: meta.wins || 0,
      pendingSiege: false,
      cooldownUntilDay: 0,
      decommissionEndDay: 0,
      vaultRides: 0,
      cashoutEndTick: 0,
      occupied: false,
      garrisonSpawnAtGameTime: 0,
      occupationExpireDay: 0,
      garrisonCaptainUuid: '',
      _missingCapChecks: 0,
      soloOptIn: !!IA.soloOptIn[teamId],
      ownerUuid: '',
      subConfigIndex: -1,
      ringSubConfigIndex: -1,
      bonusClaimsGranted: 0,
      vaultItems: [],
      salvageItems: [],
      _salvageDirty: false
    }
    if ((meta.nextSiegeDay || 0) <= worldDay) {
      meta.nextSiegeDay = Math.max(7, worldDay + 8 + Math.floor(Math.random() * 3))
      saveTeamMeta(player.server, teamId)
    }
    IA.forts[teamId] = fort
    IA.claimFortChunks(player.server, player, fort)
    IA.syncTeamFactoryOpacLimits(player.server, teamId, fort.ownerUuid)
    saveFort(player.server, fort)
    return { ok: true, fort: fort }
  }

  BlockEvents.placed('kubejs:fort_core', function (event) {
    var player = event.entity
    if (!player || !player.isPlayer() || event.level.clientSide) return
    var res = IA.placeFortForPlayer(player, event.block.pos, false)
    if (!res.ok) {
      player.tell('§c[Frontier Fort] §7' + res.msg)
      event.cancel()
    } else {
      player.tell('§a[Frontier Fort] §eFort Core established at §f' + res.fort.x + ', ' + res.fort.y + ', ' + res.fort.z + ' §7(7x7 claim: 3x3 buildable + 2-chunk perimeter).')
    }
  })

  // Outer 2-chunk ring is non-buildable by players; inner 3x3 is protected from non-team players in peacetime
  BlockEvents.placed(function (event) {
    if (event.level.clientSide) return
    var blockId = String(event.block.id)
    if (blockId === 'kubejs:fort_core') return
    var pos = event.block.pos
    var hit = IA.getFortChunkZone(String(event.level.dimension), pos.x >> 4, pos.z >> 4)
    if (!hit) return
    var player = event.entity && event.entity.isPlayer() ? event.entity : null
    if (hit.zone === 'ring') {
      if (!player || !(player.hasPermissions(2) && player.creative)) {
        if (player) player.tell('§c[Frontier Fort] §7You cannot build in the Fort\'s 2-chunk outer spawn perimeter!')
        event.cancel()
      }
      return
    }
    var siege = IA.activeSieges[hit.fort.teamId]
    if (siege && siege.phase === 'active') return
    if (player && IA.getTeamId(player) !== hit.fort.teamId && !player.hasPermissions(2)) {
      player.tell('§c[Frontier Fort] §7Protected during peacetime.')
      event.cancel()
    }
  })

  // Core unbreakable by hand + outer ring no-break + peacetime protection
  BlockEvents.broken(function (event) {
    if (event.level.clientSide) return
    var pos = event.block.pos
    var blockId = String(event.block.id)

    if (blockId === 'kubejs:fort_core') {
      if (event.player) event.player.tell('§c[Frontier Fort] §7Fort Cores cannot be broken by hand. Right-click the Fort Core to open the Fort Console.')
      event.cancel()
      return
    }

    var hit = IA.getFortChunkZone(String(event.level.dimension), pos.x >> 4, pos.z >> 4)
    var player = event.player
    if (hit && hit.zone === 'ring') {
      if (!player || !(player.hasPermissions(2) && player.creative)) {
        if (player) player.tell('§c[Frontier Fort] §7You cannot break blocks in the Fort\'s 2-chunk outer spawn perimeter!')
        event.cancel()
      }
      return
    }

    var fort = hit ? hit.fort : IA.getFortCoreNear(event.level, pos.x, pos.z, 72)
    if (!fort) return

    var siege = IA.activeSieges[fort.teamId]
    if (siege && siege.phase === 'active') {
      return
    }

    // Peacetime protection against non-team players
    if (player && IA.getTeamId(player) !== fort.teamId && !player.hasPermissions(2)) {
      player.tell('§c[Frontier Fort] §7Protected during peacetime.')
      event.cancel()
    }
  })

  // Right-click Fort Core: opens full Chest-Style Fort Core Console
  BlockEvents.rightClicked('kubejs:fort_core', function (event) {
    var shouldCancel = false
    IA.safeCall('04_fort:rightClicked', function () {
      var player = event.player
      if (!player || player.level.clientSide) return
      if (String(event.hand) !== 'MAIN_HAND') return
      var pos = event.block.pos
      var fort = IA.getFortCoreNear(player.level, pos.x, pos.z, 3)
      if (!fort) return
      if (IA.getTeamId(player) !== fort.teamId && !player.hasPermissions(2)) {
        player.tell('§c[Frontier Fort] §7Only fort owners can interact with this Core.')
        shouldCancel = true
        return
      }

      if (fort.occupied || (IA.pendingGarrisons && IA.pendingGarrisons[fort.teamId])) {
        var pending = IA.pendingGarrisons && IA.pendingGarrisons[fort.teamId]
        if (pending) {
          var secLeft = Math.max(0, Math.ceil((pending.endTick - player.server.tickCount) / 20))
          player.tell('§4[FORT OCCUPIED] §cFort Core is locked! Hostile Garrison arrives in §f' + secLeft + 's§c — defeat the Garrison Captain to regain access.')
        } else {
          player.tell('§4[FORT OCCUPIED] §cFort Core is locked! Defeat the occupying Garrison Captain to regain access.')
        }
        shouldCancel = true
        return
      }

      if (IA.openFortCoreMenu) {
        IA.openFortCoreMenu(player, fort)
        shouldCancel = true
      } else {
        player.tell('§c[Frontier Fort] §7Fort Core Menu is still initializing.')
      }
    })
    if (shouldCancel) event.cancel()
  })

  IA.prettyItemName = function (itemId) {
    var s = String(itemId)
    var parts = s.split(':')
    var raw = parts.length > 1 ? parts[1] : parts[0]
    return raw.replace(/_/g, ' ').replace(/\b\w/g, function (ch) { return ch.toUpperCase() })
  }

  IA.recordSalvagedItemId = function (fort, itemId, count) {
    if (!fort || !itemId) return false
    var cnt = Math.max(1, Math.floor(count || 1))
    var idStr = String(itemId)
    if (idStr === 'minecraft:air' || idStr === 'kubejs:fort_core') return false
    if (!fort.salvageItems) fort.salvageItems = []
    for (var i = 0; i < fort.salvageItems.length; i++) {
      if (fort.salvageItems[i].id === idStr) {
        fort.salvageItems[i].count = (fort.salvageItems[i].count || 0) + cnt
        fort._salvageDirty = true
        return true
      }
    }
    if (fort.salvageItems.length >= 512) return false
    fort.salvageItems.push({ id: idStr, count: cnt })
    fort._salvageDirty = true
    return true
  }

  IA.recordSalvagedBlock = function (fort, blockState) {
    if (!fort || !blockState) return false
    try {
      var block = blockState.getBlock()
      var bId = String(BuiltInRegistries.BLOCK.getKey(block))
      if (bId === 'minecraft:air' || bId === 'kubejs:fort_core' || bId.startsWith('lootr:')) return false
      var item = block.asItem()
      if (!item || item === Items.AIR) return false
      var itemId = String(BuiltInRegistries.ITEM.getKey(item))
      if (itemId === 'minecraft:air') return false
      return IA.recordSalvagedItemId(fort, itemId, 1)
    } catch (e) {}
    return false
  }

  var FORT_RING_OFFSETS = []
  for (var rdx = -3; rdx <= 3; rdx++) {
    for (var rdz = -3; rdz <= 3; rdz++) {
      if (Math.max(Math.abs(rdx), Math.abs(rdz)) >= 2) {
        FORT_RING_OFFSETS.push([rdx, rdz])
      }
    }
  }

  IA.pickFortRingSpawnPos = function (level, fort) {
    var centerCx = fort.x >> 4
    var centerCz = fort.z >> 4
    var innerMinX = (centerCx - 1) * 16
    var innerMaxX = (centerCx + 2) * 16 - 1
    var innerMinZ = (centerCz - 1) * 16
    var innerMaxZ = (centerCz + 2) * 16 - 1

    for (var attempt = 0; attempt < 16; attempt++) {
      var pair = FORT_RING_OFFSETS[Math.floor(Math.random() * FORT_RING_OFFSETS.length)]
      var cx = centerCx + pair[0]
      var cz = centerCz + pair[1]
      var wx = (cx << 4) + 2 + Math.floor(Math.random() * 12)
      var wz = (cz << 4) + 2 + Math.floor(Math.random() * 12)
      if (wx >= (innerMinX - 2) && wx <= (innerMaxX + 2) && wz >= (innerMinZ - 2) && wz <= (innerMaxZ + 2)) {
        continue
      }
      var wy = IA.clampY(fort.y)
      try {
        var surf = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, wx, wz)
        if (surf >= -170 && surf <= 572) wy = surf
      } catch (e) {}
      var floorPos = new BlockPos(wx, wy - 1, wz)
      var feetPos = new BlockPos(wx, wy, wz)
      try {
        if (!level.getBlockState(floorPos).getFluidState().isEmpty()) continue
        if (!level.getBlockState(feetPos).getFluidState().isEmpty()) continue
      } catch (e2) {}
      return { x: wx, y: wy, z: wz }
    }

    var fb = FORT_RING_OFFSETS[Math.floor(Math.random() * FORT_RING_OFFSETS.length)]
    var fx = ((centerCx + fb[0]) << 4) + 8
    var fz = ((centerCz + fb[1]) << 4) + 8
    var fy = IA.clampY(fort.y)
    try {
      var fSurf = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, fx, fz)
      if (fSurf >= -170 && fSurf <= 572) fy = fSurf
    } catch (e3) {}
    return { x: fx, y: fy, z: fz }
  }

  IA.toggleDecommission = function (server, player, fort, cancelOnly) {
    if (IA.activeSieges[fort.teamId]) {
      player.tell('§c[Frontier Fort] §7Decommission is locked during active Dawn Telegraph / Siege!')
      return false
    }
    var day = Math.floor(player.level.dayTime() / 24000)
    if (cancelOnly) {
      if (fort.decommissionEndDay > 0) {
        fort.decommissionEndDay = 0
        saveFort(server, fort)
        player.tell('§e[Frontier Fort] §7Decommission Timer cancelled.')
        return true
      }
      return false
    }
    if (fort.decommissionEndDay > 0) {
      if (day >= fort.decommissionEndDay) {
        IA.unclaimFortChunks(server, fort)
        removeFort(server, fort.teamId)
        clearFortCoreBlock(server, fort)
        player.give(Item.of('kubejs:fort_core', 1))
        player.tell('§a[Frontier Fort] §eDecommission complete. Fort Core recovered.')
        return true
      } else {
        player.tell('§e[Frontier Fort] §7Decommission in progress: §f' + (fort.decommissionEndDay - day) + ' §7day(s) remaining.')
        return false
      }
    }
    fort.decommissionEndDay = day + 2
    saveFort(server, fort)
    player.tell('§e[Frontier Fort] §72-day Decommission Timer started. Locked if a Siege Telegraph begins.')
    return true
  }

  function clearFortCoreBlock(server, fort) {
    var level = server.getLevel(fort.dim)
    if (level) {
      level.setBlock(new BlockPos(fort.x, fort.y, fort.z), Blocks.AIR.defaultBlockState(), 3)
    } else {
      server.runCommandSilent('execute in ' + fort.dim + ' run setblock ' + fort.x + ' ' + fort.y + ' ' + fort.z + ' minecraft:air replace')
    }
  }

  IA.forceAbandonFort = function (server, player, fort) {
    var siege = IA.activeSieges[fort.teamId]
    if (siege) {
      if (siege.telegraphBar) IA.destroyRaidBar(siege.telegraphBar)
      if (siege.encInstId) IA.abortEncounter(server, siege.encInstId, true)
      if (IA.clearEncounterMobs) IA.clearEncounterMobs(server, 'siege_summon_' + fort.teamId)
      if (IA.despawnFortCoreAnchor) IA.despawnFortCoreAnchor(server, fort.teamId)
      delete IA.activeSieges[fort.teamId]
      IA.activeSiegeNight = Object.keys(IA.activeSieges).length > 0
    }
    if (IA.pendingGarrisons[fort.teamId]) {
      if (IA.pendingGarrisons[fort.teamId].bar) IA.destroyRaidBar(IA.pendingGarrisons[fort.teamId].bar)
      delete IA.pendingGarrisons[fort.teamId]
    }
    var worldDay = Math.floor(server.overworld().dayTime() / 24000)
    var meta = getTeamMeta(fort.teamId)
    meta.abandonCooldownUntilDay = worldDay + 3
    meta.forceloadsSuspended = false
    saveTeamMeta(server, fort.teamId)
    IA.syncTeamFactoryOpacLimits(server, fort.teamId, fort.ownerUuid)
    IA.setMVault(server, fort.teamId, 1.0)
    var newAll = IA.setMAll(player, IA.getMAll(player) - 0.25)
    IA.unclaimFortChunks(server, fort)
    clearFortCoreBlock(server, fort)
    removeFort(server, fort.teamId)
    player.tell('§c[Frontier Fort] §7Fort force-abandoned! War Vault wiped, personal M_all dropped to §f' + newAll.toFixed(2) + 'x §7(3-day cooldown until Day ' + (worldDay + 3) + ').')
    return true
  }

  IA.adminRemoveFort = function (server, fort) {
    if (!fort) return false
    if (IA.activeSieges[fort.teamId]) {
      IA.abortSiege(server, fort.teamId)
    }
    if (IA.pendingGarrisons[fort.teamId]) {
      if (IA.pendingGarrisons[fort.teamId].bar) IA.destroyRaidBar(IA.pendingGarrisons[fort.teamId].bar)
      delete IA.pendingGarrisons[fort.teamId]
    }
    IA.unclaimFortChunks(server, fort)
    clearFortCoreBlock(server, fort)
    removeFort(server, fort.teamId)
    return true
  }

  IA.abortSiege = function (server, teamId) {
    var siege = IA.activeSieges[teamId]
    if (!siege) return false
    if (siege.telegraphBar) IA.destroyRaidBar(siege.telegraphBar)
    if (siege.encInstId) IA.abortEncounter(server, siege.encInstId, true)
    if (IA.clearEncounterMobs) IA.clearEncounterMobs(server, 'siege_summon_' + teamId)
    if (IA.despawnFortCoreAnchor) IA.despawnFortCoreAnchor(server, teamId)
    delete IA.activeSieges[teamId]
    IA.activeSiegeNight = Object.keys(IA.activeSieges).length > 0
    var fort = IA.forts[teamId]
    if (fort) IA.applyFortOpacRules(server, fort, 'peacetime')
    return true
  }

  // --- Hostile Occupation Garrison Captain + Squad ---
  function isSafeGarrisonSpot(level, x, y, z) {
    if (y < -170 || y > 570) return false
    var floorPos = new BlockPos(x, y - 1, z)
    var feetPos = new BlockPos(x, y, z)
    var headPos = new BlockPos(x, y + 1, z)
    var floorSt = level.getBlockState(floorPos)
    var feetSt = level.getBlockState(feetPos)
    var headSt = level.getBlockState(headPos)
    if (floorSt.getCollisionShape(level, floorPos).isEmpty() || !floorSt.getFluidState().isEmpty()) return false
    if (!feetSt.getCollisionShape(level, feetPos).isEmpty() || !feetSt.getFluidState().isEmpty()) return false
    if (!headSt.getCollisionShape(level, headPos).isEmpty() || !headSt.getFluidState().isEmpty()) return false
    return true
  }

  function findSafeGarrisonPos(level, cx, cy, cz, minR, maxR) {
    for (var attempt = 0; attempt < 28; attempt++) {
      var ang = Math.random() * Math.PI * 2
      var dist = minR + Math.random() * (maxR - minR)
      var tx = Math.floor(cx + Math.cos(ang) * dist)
      var tz = Math.floor(cz + Math.sin(ang) * dist)
      for (var dy = -3; dy <= 5; dy++) {
        var ty = IA.clampY(cy + dy)
        if (isSafeGarrisonSpot(level, tx, ty, tz)) {
          return { x: tx, y: ty, z: tz }
        }
      }
      var surfY = IA.clampY(level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, tx, tz))
      if (isSafeGarrisonSpot(level, tx, surfY, tz)) {
        return { x: tx, y: surfY, z: tz }
      }
    }
    var fallbackY = IA.clampY(level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, cx, cz))
    return { x: cx, y: Math.max(cy + 1, fallbackY), z: cz }
  }

  function liberateFortOccupation(server, fort, reasonMsg) {
    if (!fort) return
    fort.occupied = false
    fort.garrisonSpawnAtGameTime = 0
    fort.occupationExpireDay = 0
    fort.garrisonCaptainUuid = ''
    fort._missingCapChecks = 0
    saveFort(server, fort)

    var meta = getTeamMeta(fort.teamId)
    meta.forceloadsSuspended = false
    saveTeamMeta(server, fort.teamId)
    IA.syncTeamFactoryOpacLimits(server, fort.teamId, fort.ownerUuid)

    if (IA.clearEncounterMobs) {
      IA.clearEncounterMobs(server, 'garrison_' + fort.teamId)
    }
    if (reasonMsg) {
      var pls = IA.getTeamPlayers(server, fort.teamId)
      for (var p = 0; p < pls.length; p++) {
        pls[p].tell(reasonMsg)
      }
    }
  }

  IA.scheduleOccupationGarrison = function (server, fort) {
    if (!server || !fort) return
    if (IA.pendingGarrisons[fort.teamId]) {
      if (IA.pendingGarrisons[fort.teamId].bar) IA.destroyRaidBar(IA.pendingGarrisons[fort.teamId].bar)
      delete IA.pendingGarrisons[fort.teamId]
    }
    var gt = getWorldGameTime(server)
    var worldDay = Math.floor(server.overworld().dayTime() / 24000)
    fort.occupied = true
    fort.garrisonSpawnAtGameTime = gt + 1200
    fort.occupationExpireDay = worldDay + 3
    fort.garrisonCaptainUuid = ''
    saveFort(server, fort)

    var teamPlayers = IA.getTeamPlayers(server, fort.teamId)
    var bar = IA.createRaidBar('HOSTILE GARRISON INCOMING — 60s', 'PURPLE', 'NOTCHED_10')
    var level = server.getLevel(fort.dim)
    if (level) IA.updateRaidBar(bar, 'HOSTILE GARRISON INCOMING — 60s', 0.0, level, fort.x, fort.z, 160, 'PURPLE', teamPlayers)
    IA.pendingGarrisons[fort.teamId] = {
      teamId: fort.teamId,
      startGameTime: gt,
      endGameTime: gt + 1200,
      bar: bar
    }
    for (var p = 0; p < teamPlayers.length; p++) {
      teamPlayers[p].tell('§5§l[GARRISON INCOMING] §dEnemy occupation forces will arrive at your Fort in §f60 seconds§d!')
    }
  }

  IA.spawnOccupationGarrison = function (server, fort) {
    var level = server.getLevel(fort.dim)
    if (!level) return
    var worldDay = Math.floor(server.overworld().dayTime() / 24000)
    var capPos = findSafeGarrisonPos(level, fort.x, fort.y, fort.z, 2, 6)
    var capEnt = IA.spawnMobImmediate(level, 'born_in_chaos_v1:fallen_chaos_knight', capPos.x, capPos.y, capPos.z, {
      encounterId: 'garrison_' + fort.teamId,
      isBoss: true,
      customName: '§4Garrison Captain',
      tags: ['ia_siege_mob', 'ia_garrison_captain', 'ia_garrison_team_' + fort.teamId]
    })
    fort.occupied = true
    fort.garrisonSpawnAtGameTime = 0
    fort.occupationExpireDay = worldDay + 3
    fort.garrisonCaptainUuid = capEnt ? String(capEnt.uuid) : ''
    fort._missingCapChecks = 0
    saveFort(server, fort)

    for (var i = 0; i < 4; i++) {
      var gPos = findSafeGarrisonPos(level, fort.x, fort.y, fort.z, 3, 8)
      IA.queueOrSpawnMob(level, 'minecraft:zombie', gPos.x, gPos.y, gPos.z, {
        encounterId: 'garrison_' + fort.teamId,
        customName: '§eGarrison Guard',
        extraHpMult: 0.45,
        tags: ['ia_siege_mob'],
        equipment: {
          mainhand: 'minecraft:iron_sword',
          head: 'minecraft:iron_helmet',
          chest: 'minecraft:iron_chestplate'
        }
      })
    }
    var teamPlayers = IA.getTeamPlayers(server, fort.teamId)
    for (var p = 0; p < teamPlayers.length; p++) {
      teamPlayers[p].tell('§4[OCCUPIED] §cGarrison Captain & Squad occupy your Fort for 3 days! Slay the Captain to liberate your Fort Core & restore Factory forceloads.')
    }
  }

  EntityEvents.death(function (event) {
    IA.safeCall('04_fort:garrisonDeath', function () {
      var ent = event.entity
      if (!ent || ent.level.clientSide) return
      if (!ent.tags || !ent.tags.contains('ia_garrison_captain')) return

      var keys = Object.keys(IA.forts)
      for (var i = 0; i < keys.length; i++) {
        var fort = IA.forts[keys[i]]
        if (ent.tags.contains('ia_garrison_team_' + fort.teamId)) {
          liberateFortOccupation(ent.level.server, fort, '§a[Garrison Cleared] §eGarrison Captain defeated! Your Frontier Fort Core & Factory forceloads are restored.')
          break
        }
      }
    })
  })

  // --- Siege Lifecycle: Telegraph -> Active -> Win / Fail ---
  IA.triggerSiegeTelegraph = function (server, teamId) {
    var fort = IA.forts[teamId]
    if (!fort) return false
    if (IA.activeSieges[teamId]) return false

    fort.decommissionEndDay = 0 // lock decommission on telegraph
    saveFort(server, fort)

    var teamPlayers = IA.getTeamPlayers(server, teamId)
    var teleBar = IA.createRaidBar('DAWN TELEGRAPH — Fort Siege Begins at Dusk', 'YELLOW', 'PROGRESS')
    var level = server.getLevel(fort.dim)
    if (level) IA.updateRaidBar(teleBar, 'DAWN TELEGRAPH — Fort Siege Begins at Dusk', 1.0, level, fort.x, fort.z, 160, 'YELLOW', teamPlayers)

    IA.activeSieges[teamId] = {
      teamId: teamId,
      phase: 'telegraph',
      coreIntegrity: 100,
      lastEngagementTick: server.tickCount,
      suppressionTicks: 0,
      telegraphStartTick: server.tickCount,
      telegraphEndTick: server.tickCount + 12000, // ~10 min prep
      telegraphBar: teleBar
    }

    for (var i = 0; i < teamPlayers.length; i++) {
      teamPlayers[i].tell('§c§l[DAWN TELEGRAPH] §eA Frontier Fort Siege begins at Dusk (~10 minutes)! Prepare defenses or §f/ia siege start§e.')
    }
    return true
  }

  IA.startSiegeNow = function (server, teamId, forcedEncounterId) {
    var fort = IA.forts[teamId]
    if (!fort) return false
    var level = server.getLevel(fort.dim)
    if (!level) return false

    var players = IA.getTeamPlayers(server, teamId)
    var onlineCount = players.length
    if (onlineCount === 0) {
      var prevTele = IA.activeSieges[teamId]
      if (prevTele && prevTele.telegraphBar) IA.destroyRaidBar(prevTele.telegraphBar)
      fort.pendingSiege = true
      saveFort(server, fort)
      delete IA.activeSieges[teamId]
      return false
    }

    var countMult = (onlineCount === 1 && IA.soloOptIn[teamId]) ? 0.60 : 1.0
    var trigPlayer = players[0]

    var encId = forcedEncounterId
    if (!encId) {
      var eligible = IA.getEligibleEncounters(trigPlayer, false)
      if (eligible.length === 0) eligible = IA.getEligibleEncounters(trigPlayer, true)
      encId = eligible.length > 0 ? eligible[Math.floor(Math.random() * eligible.length)].id : 1
    }

    IA.activeSiegeNight = true
    var siegeState = IA.activeSieges[teamId] || { teamId: teamId }
    if (siegeState.telegraphBar) {
      IA.destroyRaidBar(siegeState.telegraphBar)
      siegeState.telegraphBar = null
    }
    siegeState.phase = 'active'
    siegeState.coreIntegrity = 100
    siegeState.lastEngagementTick = server.tickCount
    siegeState.suppressionTicks = 0
    IA.activeSieges[teamId] = siegeState

    IA.applyFortOpacRules(server, fort, 'pve_siege')

    if (IA.getOrSpawnFortCoreAnchor) {
      IA.getOrSpawnFortCoreAnchor(server, fort)
    }

    if (IA.clearNonSiegeHostiles) {
      var cleared = IA.clearNonSiegeHostiles(level, fort.x, fort.y, fort.z, 160)
      if (cleared > 0) {
        for (var cp = 0; cp < players.length; cp++) {
          players[cp].tell('§7[Siege] Cleared §f' + cleared + ' §7wild hostile mob(s) from the perimeter.')
        }
      }
    }

    var encInst = IA.startEncounter(encId, level, { x: fort.x, y: fort.y, z: fort.z }, trigPlayer, {
      source: 'siege',
      teamId: teamId,
      fort: fort,
      countMultOverride: countMult,
      extraBarPlayers: players,
      customBarUpdater: function (inst, lvl, alive) {
        var wNum = inst.waveIndex + 1
        var wMax = inst.encounter.waves.length
        var integ = siegeState.coreIntegrity != null ? siegeState.coreIntegrity : 100
        var title = 'FORT SIEGE: ' + inst.encounter.name + ' — Wave ' + wNum + '/' + wMax + ' | ' + alive + ' Left | Core: ' + Math.max(0, integ) + '%'
        var prog = inst.waveTotal > 0 ? (alive / inst.waveTotal) : 0.0
        IA.updateRaidBar(inst.raidBar, title, prog, lvl, inst.x, inst.z, 160, 'RED', inst.alwaysBarPlayers)
      },
      onComplete: function (won, inst) {
        if (won) IA.resolveSiegeWin(server, teamId, inst)
        else IA.resolveSiegeFail(server, teamId)
      }
    })
    siegeState.encInstId = encInst ? encInst.id : null

    // Anti-cheese: unreachable Core (>12 blocks above terrain) -> Phantom-riding zombies linked to encInst.id
    if (encInst) {
      try {
        var surfY = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, fort.x, fort.z)
        if ((fort.y - surfY) > 12) {
          for (var ph = 0; ph < 3; ph++) {
            var px = fort.x + (ph - 1) * 6
            var py = IA.clampY(fort.y + 8)
            var pz = fort.z
            var phantom = IA.spawnMobImmediate(level, 'minecraft:phantom', px, py, pz, {
              encounterId: encInst.id,
              teamId: teamId,
              siegeAggro: true,
              snapshot: encInst.snapshot,
              tags: ['ia_siege_mob', 'ia_siege_team_' + teamId]
            })
            if (phantom) {
              encInst.waveTotal++
              var rider = IA.spawnMobImmediate(level, 'minecraft:zombie', px, py, pz, {
                encounterId: encInst.id,
                teamId: teamId,
                siegeAggro: true,
                snapshot: encInst.snapshot,
                tags: ['ia_siege_mob', 'ia_standard_zombie', 'ia_siege_team_' + teamId]
              })
              if (rider) {
                encInst.waveTotal++
                try { rider.startRiding(phantom, true) } catch (rideErr) {}
              }
            }
          }
        }
      } catch (e) {}
    }

    var meta = getTeamMeta(teamId)
    var curWorldDay = Math.floor(server.overworld().dayTime() / 24000)
    meta.nextSiegeDay = curWorldDay + 8 + Math.floor(Math.random() * 3)
    saveTeamMeta(server, teamId)
    return true
  }

  IA.startPvpSiege = function (server, teamId, bypassOnlineCheck) {
    var fort = IA.forts[teamId]
    if (!fort) return false
    var existing = IA.activeSieges[teamId]
    if (existing && existing.phase === 'active' && existing.mode !== 'pvp') return false
    if (!bypassOnlineCheck && IA.getTeamPlayers(server, teamId).length === 0) return false
    var siegeState = existing || { teamId: teamId }
    if (siegeState.telegraphBar) {
      IA.destroyRaidBar(siegeState.telegraphBar)
      siegeState.telegraphBar = null
    }
    siegeState.phase = 'active'
    siegeState.mode = 'pvp'
    if (siegeState.coreIntegrity == null) siegeState.coreIntegrity = 100
    siegeState.lastEngagementTick = server.tickCount
    IA.activeSieges[teamId] = siegeState
    IA.applyFortOpacRules(server, fort, 'pvp_siege')
    var players = IA.getTeamPlayers(server, teamId)
    for (var i = 0; i < players.length; i++) {
      players[i].tell('§4§l[PVP SIEGE ACTIVE] §cYour Frontier Fort\'s 3x3 claim is now fully destructible by players & explosives!')
    }
    return true
  }

  IA.stopPvpSiege = function (server, teamId) {
    var fort = IA.forts[teamId]
    if (!fort) return false
    var siege = IA.activeSieges[teamId]
    if (siege && siege.mode === 'pvp' && !siege.encInstId) {
      delete IA.activeSieges[teamId]
      IA.activeSiegeNight = Object.keys(IA.activeSieges).length > 0
    }
    IA.applyFortOpacRules(server, fort, 'peacetime')
    var players = IA.getTeamPlayers(server, teamId)
    for (var i = 0; i < players.length; i++) {
      players[i].tell('§a[PVP SIEGE ENDED] §7Frontier Fort 3x3 claim restored to Peacetime protection.')
    }
    return true
  }

  IA.resolveSiegeWin = function (server, teamId, encInst) {
    var fort = IA.forts[teamId]
    var siege = IA.activeSieges[teamId]
    if (!fort || !siege) return
    delete IA.activeSieges[teamId]
    IA.activeSiegeNight = Object.keys(IA.activeSieges).length > 0
    if (IA.clearEncounterMobs) IA.clearEncounterMobs(server, 'siege_summon_' + teamId)
    if (IA.despawnFortCoreAnchor) IA.despawnFortCoreAnchor(server, teamId)
    IA.applyFortOpacRules(server, fort, 'peacetime')

    fort.wins = (fort.wins || 0) + 1
    fort.pendingSiege = false

    var metaW = getTeamMeta(teamId)
    metaW.wins = fort.wins
    metaW.forceloadsSuspended = false
    saveTeamMeta(server, teamId)
    IA.syncTeamFactoryOpacLimits(server, teamId, fort.ownerUuid)

    var newMVault = IA.setMVault(server, teamId, IA.getMVault(server, teamId) + 0.20)
    var tier = IA.getFactoryTier(fort.wins)
    var level = server.getLevel(fort.dim)
    var stage = encInst ? Math.max(1, encInst.snapshot.sEff) : 1
    var mDiff = encInst ? IA.getMDiff(encInst.snapshot.dEff, stage) : 1.0

    // Bank 60% into War Vault storage + 40% immediate Lootr crate at Fort Core (despawns after 10 min)
    var bankedCount = IA.rollWarVaultBank(server, fort, stage, mDiff)
    saveFort(server, fort)
    if (level) {
      IA.spawnLootrChest(level, fort.x, fort.y + 1, fort.z, stage, mDiff, false, '40% Siege Spoils', { despawnTicks: 12000 })
    }

    var players = IA.getTeamPlayers(server, teamId)
    for (var i = 0; i < players.length; i++) {
      var p = players[i]
      var newAll = IA.setMAll(p, IA.getMAll(p) + 0.05)
      IA.addDiff(p, 1.0, false)
      p.tell('§a§l[SIEGE VICTORY!] §eFort Wins: §f' + fort.wins + ' §7| §ePersonal M_all: §f' + newAll.toFixed(2) + 'x §7| §eWar Vault (60%): §f' + newMVault.toFixed(2) + 'x §7(+' + bankedCount + ' items banked)')
      p.tell('§e[40% Spoils] §7Lootr Chest spawned above Fort Core — §cdisappears in 10 minutes!')
      p.tell('§b[Factory Sanctuary] §7Unlocked OPAC tier: §f' + tier.chunks + ' chunks, ' + tier.forceloads + ' online forceloads, ' + tier.cores + ' cores.')
    }
  }

  IA.resolveSiegeFail = function (server, teamId) {
    var fort = IA.forts[teamId]
    var siege = IA.activeSieges[teamId]
    if (!fort) return
    if (siege && siege.telegraphBar) IA.destroyRaidBar(siege.telegraphBar)
    if (siege && siege.encInstId) {
      if (IA.activeEncounters[siege.encInstId]) {
        IA.activeEncounters[siege.encInstId].pendingWaveSpawns = []
        if (IA.activeEncounters[siege.encInstId].raidBar) {
          IA.destroyRaidBar(IA.activeEncounters[siege.encInstId].raidBar)
        }
      }
      IA.clearEncounterMobs(server, siege.encInstId)
      delete IA.activeEncounters[siege.encInstId]
    }
    if (IA.clearEncounterMobs) IA.clearEncounterMobs(server, 'siege_summon_' + teamId)
    delete IA.activeSieges[teamId]
    IA.activeSiegeNight = Object.keys(IA.activeSieges).length > 0
    if (IA.clearEncounterMobs) IA.clearEncounterMobs(server, 'siege_summon_' + teamId)
    if (IA.despawnFortCoreAnchor) IA.despawnFortCoreAnchor(server, teamId)
    IA.applyFortOpacRules(server, fort, 'peacetime')

    fort.vaultItems = []
    fort.vaultRides = 0
    fort.cashoutEndTick = 0
    fort.occupied = true
    saveFort(server, fort)

    IA.setMVault(server, teamId, 1.0)
    var metaF = getTeamMeta(teamId)
    metaF.forceloadsSuspended = true
    saveTeamMeta(server, teamId)
    IA.syncTeamFactoryOpacLimits(server, teamId, fort.ownerUuid)

    var players = IA.getTeamPlayers(server, teamId)
    for (var i = 0; i < players.length; i++) {
      var p = players[i]
      var newAll = IA.setMAll(p, IA.getMAll(p) - 0.25)
      p.tell('§c§l[SIEGE DEFEAT!] §7War Vault wiped! Personal M_all dropped to §f' + newAll.toFixed(2) + 'x§7. Factory forceloads suspended until the Garrison Captain is defeated!')
    }

    IA.scheduleOccupationGarrison(server, fort)
  }

  function isPlayerAtFort(player, fort) {
    if (!player || !fort || !player.isAlive() || player.isSpectator()) return false
    if (String(player.level.dimension) !== fort.dim) return false
    var pCx = Math.floor(player.x) >> 4
    var pCz = Math.floor(player.z) >> 4
    var fCx = fort.x >> 4
    var fCz = fort.z >> 4
    return Math.abs(pCx - fCx) <= 1 && Math.abs(pCz - fCz) <= 1
  }

  function spawnVaultFirework(server, fort, dx, dz) {
    var fx = (fort.x + 0.5 + (dx || 0)).toFixed(2)
    var fy = IA.clampY(fort.y + 50)
    var fz = (fort.z + 0.5 + (dz || 0)).toFixed(2)
    var cmd = 'execute in ' + fort.dim + ' run summon minecraft:firework_rocket ' + fx + ' ' + fy + ' ' + fz +
      ' {LifeTime:4,FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1,explosions:[{shape:"large_ball",colors:[I;16711680,16755200],fade_colors:[I;16776960],has_twinkle:1b,has_trail:1b},{shape:"star",colors:[I;16776960,16711680],fade_colors:[I;16777215],has_twinkle:1b,has_trail:1b}]}}}}'
    server.runCommandSilent(cmd)
  }

  function broadcastAll(server, msg) {
    var all = server.playerList.players
    for (var i = 0; i < all.size(); i++) {
      all.get(i).tell(msg)
    }
  }

  function buildSplitStacksForPlayer(snapshotItems, totalM) {
    var stacks = []
    for (var i = 0; i < snapshotItems.length; i++) {
      var item = snapshotItems[i]
      if (!item || (!item.id && !item.gunId && !item.ammoId && !item.attachmentId) || item.count <= 0) continue
      var raw = Number(item.count) * totalM
      var amt = Math.floor(raw) + (Math.random() < (raw - Math.floor(raw)) ? 1 : 0)
      if (amt <= 0) continue
      var maxStack = 64
      try {
        var sample = IA.buildSpecItemStack ? IA.buildSpecItemStack(item, 1) : Item.of(item.id, 1)
        if (sample && !sample.isEmpty()) {
          maxStack = Math.max(1, Math.min(64, sample.maxStackSize || 64))
        }
      } catch (e) {}
      while (amt > 0) {
        var take = Math.min(maxStack, amt)
        var sObj = { id: item.id, count: take }
        if (item.gunId) sObj.gunId = item.gunId
        if (item.fireMode) sObj.fireMode = item.fireMode
        if (item.ammoId) sObj.ammoId = item.ammoId
        if (item.attachmentId) sObj.attachmentId = item.attachmentId
        stacks.push(sObj)
        amt -= take
      }
    }
    return stacks
  }

  IA.cashOutWarVault = function (server, player, fort, durationTicksOverride) {
    if (IA.activeSieges[fort.teamId]) {
      player.tell('§c[War Vault] §7Cannot cash out during an active Telegraph or Siege!')
      return false
    }
    if (!isPlayerAtFort(player, fort)) {
      player.tell('§c[War Vault] §7You must be inside this Fort\'s 3x3 claimed chunks to start a cash-out!')
      return false
    }
    var gtNow = getWorldGameTime(server)
    if (fort.cashoutEndTick && fort.cashoutEndTick > gtNow) {
      var secLeft = Math.ceil((fort.cashoutEndTick - gtNow) / 20)
      player.tell('§e[War Vault] §7Extraction flare already burning (§f' + secLeft + 's §7remaining)!')
      return false
    }
    var mVault = IA.getMVault(server, fort.teamId)
    if ((!fort.vaultItems || fort.vaultItems.length === 0) && mVault <= 1.0) {
      player.tell('§7[War Vault] War Vault is currently empty. Win a Fort Siege to bank 60% spoils first!')
      return false
    }

    var durTicks = durationTicksOverride || 3600
    fort.cashoutEndTick = gtNow + durTicks
    fort.cashoutAbsentTicks = 0
    saveFort(server, fort)

    var secTotal = Math.round(durTicks / 20)
    broadcastAll(server, '§6§l[WAR VAULT EXTRACTION!] §eA Frontier Fort is extracting its War Vault at §fX: ' + fort.x + ', Y: ' + fort.y + ', Z: ' + fort.z + ' §e(' + fort.dim + ')! §c' + secTotal + 's remaining!')
    spawnVaultFirework(server, fort, 0, 0)
    player.tell('§6[War Vault] §eStay inside the Fort\'s 3x3 claimed chunks until extraction completes to receive your personal payout!')
    return true
  }

  // Track combat engagement for Perimeter Suppression Drain
  EntityEvents.afterHurt(function (event) {
    var ent = event.getEntity()
    if (!ent || ent.level.clientSide) return
    if (!ent.tags || !ent.tags.contains('ia_encounter_mob')) return
    var keys = Object.keys(IA.activeSieges)
    for (var i = 0; i < keys.length; i++) {
      var s = IA.activeSieges[keys[i]]
      if (s.encInstId && ent.tags.contains('ia_enc_' + s.encInstId)) {
        s.lastEngagementTick = ent.level.server.tickCount
      }
    }
  })

  // Logout after Telegraph saves Pending siege
  PlayerEvents.loggedOut(function (event) {
    var player = event.player
    var teamId = IA.getTeamId(player)
    var siege = IA.activeSieges[teamId]
    if (siege && siege.phase === 'telegraph') {
      var remaining = IA.getTeamPlayers(player.server, teamId).filter(function (p) { return String(p.uuid) !== String(player.uuid) })
      if (remaining.length === 0 && IA.forts[teamId]) {
        if (siege.telegraphBar) IA.destroyRaidBar(siege.telegraphBar)
        IA.forts[teamId].pendingSiege = true
        saveFort(player.server, IA.forts[teamId])
        delete IA.activeSieges[teamId]
      }
    }
  })

  // Base Siege Scheduler, Cash-Out Smoke-Flare & Perimeter Suppression Drain Ticker
  ServerEvents.tick(function (event) {
    var server = event.server
    if (!fortsLoaded) {
      loadFortsFromServer(server)
    }
    var now = server.tickCount
    if (now % 20 !== 0) return

    IA.safeCall('04_fort:tick', function () {
      var gameTime = getWorldGameTime(server)
      // 20-tick check for active War Vault Cash-Out countdowns, presence enforcement, & fireworks
      var fKeysAll = Object.keys(IA.forts)
      for (var fi = 0; fi < fKeysAll.length; fi++) {
        var fObj = IA.forts[fKeysAll[fi]]
        if (fObj.cashoutEndTick && fObj.cashoutEndTick > 0) {
          if (fObj.cashoutEndTick > gameTime + 72000) {
            fObj.cashoutEndTick = 0
            fObj.cashoutAbsentTicks = 0
            saveFort(server, fObj)
            continue
          }
          var fLvl = server.getLevel(fObj.dim)
          var teamAll = IA.getTeamPlayers(server, fObj.teamId)
          var presentPlayers = []
          for (var pp = 0; pp < teamAll.length; pp++) {
            if (isPlayerAtFort(teamAll[pp], fObj)) presentPlayers.push(teamAll[pp])
          }

          if (IA.activeSieges[fObj.teamId]) {
            fObj.cashoutEndTick = 0
            fObj.cashoutAbsentTicks = 0
            saveFort(server, fObj)
            broadcastAll(server, '§c[War Vault] §7Extraction at §f' + fObj.x + ', ' + fObj.y + ', ' + fObj.z + ' §7aborted due to an active Siege!')
            continue
          }

          if (gameTime >= fObj.cashoutEndTick) {
            fObj.cashoutEndTick = 0
            fObj.cashoutAbsentTicks = 0
            if (presentPlayers.length === 0) {
              saveFort(server, fObj)
              for (var tp0 = 0; tp0 < teamAll.length; tp0++) {
                teamAll[tp0].tell('§c[War Vault] §7Extraction aborted! No team member was inside the Fort\'s 3x3 claimed chunks when the timer finished (Vault & M_vault preserved).')
              }
              continue
            }

            var snapshotItems = (fObj.vaultItems || []).slice()
            var lockedVault = IA.getMVault(server, fObj.teamId)
            var maxSt = 1
            var playerPayouts = {}
            var presentSet = {}
            for (var pr = 0; pr < presentPlayers.length; pr++) {
              var presP = presentPlayers[pr]
              var pst = IA.getPlayerData(presP).stage
              if (pst > maxSt) maxSt = pst
              var pMAll = IA.getMAll(presP)
              var totalMult = lockedVault * pMAll
              var pUuid = String(presP.uuid)
              presentSet[pUuid] = true
              playerPayouts[pUuid] = {
                mult: totalMult,
                baseMult: lockedVault,
                mAll: pMAll,
                stacks: buildSplitStacksForPlayer(snapshotItems, totalMult)
              }
            }

            if (fLvl) {
              IA.spawnLootrChest(fLvl, fObj.x, fObj.y + 1, fObj.z, maxSt, lockedVault, true, '60% War Vault Cash-Out', {
                playerPayouts: playerPayouts,
                despawnTicks: 18000
              })
            }
            spawnVaultFirework(server, fObj, 0, 0)
            spawnVaultFirework(server, fObj, 3, -3)
            spawnVaultFirework(server, fObj, -3, 3)

            fObj.vaultItems = []
            fObj.vaultRides = 0
            IA.setMVault(server, fObj.teamId, 1.0)
            saveFort(server, fObj)

            broadcastAll(server, '§6§l[WAR VAULT EXTRACTED!] §eExtraction finished at §fX: ' + fObj.x + ', Y: ' + fObj.y + ', Z: ' + fObj.z + '§e!')
            for (var tp1 = 0; tp1 < teamAll.length; tp1++) {
              var tm = teamAll[tp1]
              if (presentSet[String(tm.uuid)]) {
                tm.tell('§a[War Vault] §eRight-click the War Vault Chest above the Fort Core to open your §fpaginated War Vault Payout §e(M_vault reset to 1.00x)!')
              } else {
                tm.tell('§c[War Vault] §7You missed the War Vault payout because you were not inside the Fort\'s 3x3 claimed chunks when extraction finished.')
              }
            }
          } else {
            if (presentPlayers.length === 0) {
              fObj.cashoutAbsentTicks = (fObj.cashoutAbsentTicks || 0) + 20
              if (fObj.cashoutAbsentTicks === 20) {
                for (var aw = 0; aw < teamAll.length; aw++) {
                  teamAll[aw].tell('§c[War Vault] §7No teammate inside the Fort\'s 3x3 claimed chunks! Return within §f15s §7or extraction will abort.')
                }
              }
              if (fObj.cashoutAbsentTicks >= 300) {
                fObj.cashoutEndTick = 0
                fObj.cashoutAbsentTicks = 0
                saveFort(server, fObj)
                broadcastAll(server, '§c[War Vault] §7Extraction at §f' + fObj.x + ', ' + fObj.y + ', ' + fObj.z + ' §7aborted (defenders left the Fort).')
                continue
              }
            } else {
              fObj.cashoutAbsentTicks = 0
            }

            if (fLvl) {
              fLvl.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, fObj.x + 0.5, fObj.y + 1.5, fObj.z + 0.5, 4, 0.15, 0.8, 0.15, 0.03)
            }
            if (now % 100 === 0) {
              spawnVaultFirework(server, fObj, 0, 0)
            }
            var secLeft = Math.ceil((fObj.cashoutEndTick - gameTime) / 20)
            if (secLeft === 120 || secLeft === 60 || secLeft === 30) {
              broadcastAll(server, '§6[WAR VAULT EXTRACTION] §e' + secLeft + 's remaining at §fX: ' + fObj.x + ', Y: ' + fObj.y + ', Z: ' + fObj.z + ' §e(' + fObj.dim + ')!')
            }
          }
        }
      }

      // 20-tick update for 1-minute Garrison Spawn countdown boss bars
      var pgKeys = Object.keys(IA.pendingGarrisons)
      for (var pgi = 0; pgi < pgKeys.length; pgi++) {
        var pgKey = pgKeys[pgi]
        var pg = IA.pendingGarrisons[pgKey]
        var pgFort = IA.forts[pgKey]
        if (!pgFort) {
          if (pg.bar) IA.destroyRaidBar(pg.bar)
          delete IA.pendingGarrisons[pgKey]
          continue
        }
        var pgLvl = server.getLevel(pgFort.dim)
        if (gameTime >= pg.endGameTime) {
          if (pg.bar) IA.destroyRaidBar(pg.bar)
          delete IA.pendingGarrisons[pgKey]
          IA.spawnOccupationGarrison(server, pgFort)
        } else if (pg.bar && pgLvl) {
          var pgProg = Math.max(0.0, Math.min(1.0, (gameTime - pg.startGameTime) / Math.max(1, pg.endGameTime - pg.startGameTime)))
          var pgSec = Math.max(0, Math.ceil((pg.endGameTime - gameTime) / 20))
          IA.updateRaidBar(pg.bar, 'HOSTILE GARRISON INCOMING — ' + pgSec + 's', pgProg, pgLvl, pgFort.x, pgFort.z, 160, 'PURPLE', IA.getTeamPlayers(server, pgKey))
        }
      }

      if (now % 100 !== 0) return

      // Flush dirty salvage vaults
      for (var fs = 0; fs < fKeysAll.length; fs++) {
        var fSalv = IA.forts[fKeysAll[fs]]
        if (fSalv && fSalv._salvageDirty) {
          saveFort(server, fSalv)
        }
      }

      // Self-heal Fort 7x7 OPAC claims (inner 3x3 + 2-chunk perimeter ring) if any chunk drifted
      try {
        var pacHeal = OpenPACServerAPI.get(server)
        if (pacHeal) {
          var claimsHeal = pacHeal.getServerClaimsManager()
          for (var fh = 0; fh < fKeysAll.length; fh++) {
            var fHeal = IA.forts[fKeysAll[fh]]
            if (!fHeal || !fHeal.ownerUuid) continue
            if (fHeal.subConfigIndex == null || fHeal.subConfigIndex < 0 || fHeal.ringSubConfigIndex == null || fHeal.ringSubConfigIndex < 0) {
              var healMode = (IA.activeSieges && IA.activeSieges[fHeal.teamId]) ? (IA.activeSieges[fHeal.teamId].mode === 'pvp' ? 'pvp_siege' : 'pve_siege') : 'peacetime'
              IA.applyFortOpacRules(server, fHeal, healMode)
            }
            if (fHeal.subConfigIndex == null || fHeal.subConfigIndex < 0) continue
            var dimHeal = ResourceLocation.parse(String(fHeal.dim))
            var ownerHeal = ownerIdFromFort(fHeal)
            var ringHealIdx = (fHeal.ringSubConfigIndex != null && fHeal.ringSubConfigIndex >= 0) ? fHeal.ringSubConfigIndex : fHeal.subConfigIndex
            var cHx = fHeal.x >> 4
            var cHz = fHeal.z >> 4
            for (var hdx = -3; hdx <= 3; hdx++) {
              for (var hdz = -3; hdz <= 3; hdz++) {
                var hcx = cHx + hdx
                var hcz = cHz + hdz
                var targetSubH = Math.max(Math.abs(hdx), Math.abs(hdz)) <= 1 ? fHeal.subConfigIndex : ringHealIdx
                var exH = claimsHeal.get(dimHeal, hcx, hcz)
                if (exH == null || String(exH.getPlayerId()) !== fHeal.ownerUuid || exH.getSubConfigIndex() !== targetSubH) {
                  claimsHeal.claim(dimHeal, ownerHeal, targetSubH, hcx, hcz, false)
                }
              }
            }
          }
        }
      } catch (healErr) {
        IA.logError('04_fort:claimSelfHeal', healErr)
      }

      var overworld = server.overworld()
      var dayTime = overworld.dayTime()
      var worldDay = Math.floor(dayTime / 24000)
      var tod = dayTime % 24000

      // 3-day Garrison expiry & missing-Captain anti-softlock
      for (var occIdx = 0; occIdx < fKeysAll.length; occIdx++) {
        var fOcc = IA.forts[fKeysAll[occIdx]]
        if (!fOcc || !fOcc.occupied || IA.pendingGarrisons[fOcc.teamId]) continue
        if (fOcc.occupationExpireDay > 0 && worldDay >= fOcc.occupationExpireDay) {
          liberateFortOccupation(server, fOcc, '§a[Garrison Withdrew] §eThe 3-day occupation has expired. Your Fort Core & Factory forceloads are restored.')
          continue
        }
        if (fOcc.garrisonCaptainUuid) {
          var occLvl = server.getLevel(fOcc.dim)
          if (occLvl && occLvl.hasChunk(fOcc.x >> 4, fOcc.z >> 4)) {
            var capEntCheck = IA.getEntityByUuid ? IA.getEntityByUuid(occLvl, fOcc.garrisonCaptainUuid) : null
            if (!capEntCheck || !capEntCheck.isAlive()) {
              fOcc._missingCapChecks = (fOcc._missingCapChecks || 0) + 1
              if (fOcc._missingCapChecks >= 3) {
                liberateFortOccupation(server, fOcc, '§a[Garrison Cleared] §eGarrison Captain is gone. Your Fort Core & Factory forceloads are restored.')
              }
            } else {
              fOcc._missingCapChecks = 0
            }
          }
        }
      }

      // Per-team randomized 8-10 day Dawn Telegraph scheduler (morning window tod < 6000)
      if (worldDay >= 7 && tod >= 0 && tod < 6000) {
        var fKeys = Object.keys(IA.forts)
        for (var i = 0; i < fKeys.length; i++) {
          var fort = IA.forts[fKeys[i]]
          if (IA.activeSieges[fort.teamId] || fort.occupied || IA.pendingGarrisons[fort.teamId]) continue
          var fMeta = getTeamMeta(fort.teamId)
          if (worldDay < (fMeta.abandonCooldownUntilDay || 0)) continue
          var tPlayers = IA.getTeamPlayers(server, fort.teamId)
          if (tPlayers.length === 0) continue
          var maxStage = 0
          for (var tp = 0; tp < tPlayers.length; tp++) {
            var st = IA.getPlayerData(tPlayers[tp]).stage
            if (st > maxStage) maxStage = st
          }
          if (maxStage < 1) continue
          if (tPlayers.length < 2 && !IA.soloOptIn[fort.teamId]) continue

          if ((fMeta.nextSiegeDay || 0) <= 0) {
            fMeta.nextSiegeDay = Math.max(7, worldDay + 8 + Math.floor(Math.random() * 3))
            saveTeamMeta(server, fort.teamId)
          }
          if (fort.pendingSiege || worldDay >= fMeta.nextSiegeDay) {
            IA.triggerSiegeTelegraph(server, fort.teamId)
          }
        }
      }

      // Active Siege checks: Telegraph -> Dusk start, & Perimeter Suppression Drain
      var sKeys = Object.keys(IA.activeSieges)
      for (var j = 0; j < sKeys.length; j++) {
        var s = IA.activeSieges[sKeys[j]]
        if (s.phase === 'telegraph') {
          var fT = IA.forts[s.teamId]
          if (fT && s.telegraphBar) {
            var lT = server.getLevel(fT.dim)
            var tRem = Math.max(0, (s.telegraphEndTick - now) / 12000.0)
            if (lT) IA.updateRaidBar(s.telegraphBar, 'DAWN TELEGRAPH — Fort Siege Begins at Dusk', tRem, lT, fT.x, fT.z, 160, 'YELLOW', IA.getTeamPlayers(server, s.teamId))
          }
          if (now >= s.telegraphEndTick || (tod >= 13000 && tod <= 14000 && (now - (s.telegraphStartTick || 0)) >= 2400)) {
            IA.startSiegeNow(server, s.teamId, null)
          }
        } else if (s.phase === 'active' && s.mode !== 'pvp') {
          var fAct = IA.forts[s.teamId]
          if (fAct) {
            var teamDef = IA.getTeamPlayers(server, s.teamId)
            var nearFort = false
            for (var td = 0; td < teamDef.length; td++) {
              var dp = teamDef[td]
              if (!dp.isAlive() || dp.isSpectator() || String(dp.level.dimension) !== fAct.dim) continue
              var adx = dp.x - (fAct.x + 0.5)
              var adz = dp.z - (fAct.z + 0.5)
              if ((adx * adx + adz * adz) <= (96 * 96)) {
                nearFort = true
                break
              }
            }
            if (!nearFort) {
              s.abandonedTicks = (s.abandonedTicks || 0) + 100
              if (s.abandonedTicks >= 400) {
                s.coreIntegrity = Math.max(0, (s.coreIntegrity != null ? s.coreIntegrity : 100) - 5)
                for (var aw = 0; aw < teamDef.length; aw++) {
                  teamDef[aw].tell('§c[Siege] You abandoned your Fort! Return within 96 blocks or your Fort Core will fall! Integrity: §f' + Math.max(0, s.coreIntegrity) + '%')
                }
                if (s.coreIntegrity <= 0) {
                  IA.resolveSiegeFail(server, s.teamId)
                  continue
                }
              }
            } else {
              s.abandonedTicks = 0
            }
          }

          var idleSec = (now - s.lastEngagementTick) / 20
          var aliveCount = 0
          var mKeys = Object.keys(IA.activeMobs)
          for (var mk = 0; mk < mKeys.length; mk++) {
            if (IA.activeMobs[mKeys[mk]].encounterId === s.encInstId) aliveCount++
          }
          if (aliveCount >= 10 && idleSec >= 45) {
            s.coreIntegrity -= 5
            var plList = IA.getTeamPlayers(server, s.teamId)
            for (var pl = 0; pl < plList.length; pl++) {
              plList[pl].tell('§c[Suppression Drain] §7' + aliveCount + ' unengaged siege mobs draining Fort Core! Integrity: §f' + Math.max(0, s.coreIntegrity) + '%')
            }
            if (s.coreIntegrity <= 0) {
              IA.resolveSiegeFail(server, s.teamId)
            }
          }
        }
      }
    })
  })

  PlayerEvents.loggedIn(function (event) {
    IA.safeCall('04_fort:loggedInSync', function () {
      var p = event.player
      if (!p || !p.server) return
      if (!fortsLoaded) loadFortsFromServer(p.server)
      var tid = IA.getTeamId(p)
      if (IA.teamMeta && IA.teamMeta[tid]) {
        var ownerUuid = resolveOpacOwnerUuid(p.server, p)
        IA.syncTeamFactoryOpacLimits(p.server, tid, String(ownerUuid))
      }
    })
  })

  // --- Per-Team TaCZ Turret Cap (4 per team across OPAC Party + FTB Teams) ---
  var PlacedTurrets = null
  var TurretItem = null
  var TurretFTBTeamsAPI = null
  try { PlacedTurrets = Java.loadClass('com.entropy.tacz_turrets.util.PlacedTurrets') } catch (e) {}
  try { TurretItem = Java.loadClass('com.entropy.tacz_turrets.item.TurretItem') } catch (e) {}
  try { TurretFTBTeamsAPI = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI') } catch (e) {}
  var TEAM_TURRET_LIMIT = 4

  IA.getTeamMemberUuids = function (server, player) {
    var seen = {}
    var out = []
    var addUuid = function (u) {
      if (!u) return
      var key = String(u)
      if (seen[key]) return
      seen[key] = true
      out.push(u)
    }
    if (!player) return out
    addUuid(player.uuid)
    if (!server) return out

    try {
      var pac = OpenPACServerAPI.get(server)
      if (pac) {
        var party = pac.getPartyManager().getPartyByMember(player.uuid)
        if (party != null) {
          party.getMemberInfoStream().forEach(function (m) {
            if (m && m.getUUID) addUuid(m.getUUID())
          })
        }
      }
    } catch (e) {}

    try {
      if (TurretFTBTeamsAPI) {
        var mgr = TurretFTBTeamsAPI.api().getManager()
        var teamOpt = mgr.getTeamForPlayer(player)
        if (teamOpt.isPresent()) {
          teamOpt.get().getMembers().forEach(function (u) {
            addUuid(u)
          })
        }
      }
    } catch (e) {}

    return out
  }

  IA.getTeamPlacedTurretCount = function (server, player) {
    if (!PlacedTurrets || !server || !player) return 0
    try {
      var pt = PlacedTurrets.get(server)
      if (!pt) return 0
      var uuids = IA.getTeamMemberUuids(server, player)
      var total = 0
      for (var i = 0; i < uuids.length; i++) {
        total += Number(pt.count(uuids[i]) || 0)
      }
      return total
    } catch (e) {}
    return 0
  }

  BlockEvents.rightClicked(function (event) {
    if (event.level.clientSide) return
    var player = event.player
    var itemStack = event.item
    if (!player || !itemStack || itemStack.isEmpty()) return
    var isTurretPlacement = false
    try {
      if (TurretItem && (itemStack.getItem() instanceof TurretItem)) {
        isTurretPlacement = true
      }
    } catch (e) {}
    if (!isTurretPlacement) {
      var itemId = String(itemStack.id)
      if (itemId.indexOf('tacz_turrets:') === 0 && itemId.endsWith('_turret')) {
        isTurretPlacement = true
      }
    }
    if (!isTurretPlacement) return
    if (player.isCreative()) return

    var server = event.level.server
    if (!server) return
    var teamCount = IA.getTeamPlacedTurretCount(server, player)
    if (teamCount >= TEAM_TURRET_LIMIT) {
      player.tell('§c[Turret Limit] §7Your team has reached the §f' + TEAM_TURRET_LIMIT + ' §7turret limit (§f' + teamCount + '/' + TEAM_TURRET_LIMIT + '§7 placed).')
      event.cancel()
    }
  })
})()
