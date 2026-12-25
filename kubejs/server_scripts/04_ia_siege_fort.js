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
  var NbtUtils = Java.loadClass('net.minecraft.nbt.NbtUtils')
  var TagParser = Java.loadClass('net.minecraft.nbt.TagParser')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  var SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  var EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var TriState = Java.loadClass('net.neoforged.neoforge.common.util.TriState')
  var InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
  var BlockItem = Java.loadClass('net.minecraft.world.item.BlockItem')
  var BucketItem = Java.loadClass('net.minecraft.world.item.BucketItem')
  var MobBucketItem = Java.loadClass('net.minecraft.world.item.MobBucketItem')
  var FlintAndSteelItem = null
  var FireChargeItem = null
  var HangingEntityItem = null
  var ArmorStandItem = null
  var MinecartItem = null
  var BoatItem = null
  var SpawnEggItem = null
  var TurretItemTop = null
  try { FlintAndSteelItem = Java.loadClass('net.minecraft.world.item.FlintAndSteelItem') } catch (e) {}
  try { FireChargeItem = Java.loadClass('net.minecraft.world.item.FireChargeItem') } catch (e) {}
  try { HangingEntityItem = Java.loadClass('net.minecraft.world.item.HangingEntityItem') } catch (e) {}
  try { ArmorStandItem = Java.loadClass('net.minecraft.world.item.ArmorStandItem') } catch (e) {}
  try { MinecartItem = Java.loadClass('net.minecraft.world.item.MinecartItem') } catch (e) {}
  try { BoatItem = Java.loadClass('net.minecraft.world.item.BoatItem') } catch (e) {}
  try { SpawnEggItem = Java.loadClass('net.minecraft.world.item.SpawnEggItem') } catch (e) {}
  try { TurretItemTop = Java.loadClass('com.entropy.tacz_turrets.item.TurretItem') } catch (e) {}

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

  // Stage 1-12 War Vault Siege Spoils pools (80% current stage, 15% stage+1, 5% stage+2 preview)
  // High-value Siege-only loot: TaCZ Turrets, Backpacks, CBC/NeoWar/Warnautics, Tactical Armor/NVGs/Plates,
  // Numismatics Coins, Guns & Gun Perk Mods, LRTactical Grenades, Apothic Tomes/Shelves, Nuclear & CelesTech.
  var VAULT_STAGE_POOLS = {
    1: [
      { id: 'numismatics:bevel', min: 4, max: 10 },
      { id: 'numismatics:sprocket', min: 1, max: 4 },
      { id: 'tacz:ammo', ammoId: 'tacz:9mm', min: 28, max: 52 },
      { id: 'tacz:ammo', ammoId: 'tacz:45acp', min: 20, max: 40 },
      { id: 'tacz:ammo', ammoId: 'tacz:12g', min: 16, max: 28 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:smoke_grenade', min: 2, max: 4 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:flash_grenade', min: 2, max: 3 },
      { id: 'immersive_healing:first_aid_kit', min: 1, max: 2 },
      { id: 'packengine:fracturepoint_kevlar_plate_level_iiia', min: 2, max: 3 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:glock_17', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m1911', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:db_short', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:p320', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:sight_acro_pistol', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:light_extended_mag_1', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:iron_backpack', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:pickup_upgrade', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:magnet_upgrade', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_soviet_soldier_helmet', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_soviet_soldier_chestplate', min: 1, max: 1 },
      { id: 'fracturepoint:nvg_battery', min: 1, max: 2 },
      { id: 'trydeas_meleez:crowbar', min: 1, max: 1 },
      { id: 'trydeas_meleez:machete', min: 1, max: 1 },
      { id: 'apothic_enchanting:weapon_tome', min: 1, max: 1 }
    ],
    2: [
      { id: 'numismatics:sprocket', min: 2, max: 6 },
      { id: 'numismatics:cog', min: 1, max: 2 },
      { id: 'tacz:ammo', ammoId: 'tacz:9mm', min: 32, max: 60 },
      { id: 'tacz:ammo', ammoId: 'tacz:45acp', min: 24, max: 48 },
      { id: 'tacz:ammo', ammoId: 'tacz:12g', min: 20, max: 36 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:m67', min: 2, max: 4 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:molotov', min: 2, max: 4 },
      { id: 'immersive_healing:first_aid_kit', min: 1, max: 2 },
      { id: 'create:precision_mechanism', min: 1, max: 2 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:b93r', fireMode: 'BURST', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:cz75', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m1866', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m1897', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:hk_mk23', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:sight_coyote', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_fmj', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:gold_backpack', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:stack_upgrade_tier_1', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_soviet_officer_helmet', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_soviet_officer_chestplate', min: 1, max: 1 },
      { id: 'trydeas_meleez:ka-bar', min: 1, max: 1 },
      { id: 'trydeas_meleez:kukri', min: 1, max: 1 },
      { id: 'apothic_enchanting:helmet_tome', min: 1, max: 1 }
    ],
    3: [
      { id: 'numismatics:cog', min: 1, max: 3 },
      { id: 'create:precision_mechanism', min: 2, max: 4 },
      { id: 'createbigcannons:autocannon_cartridge', min: 8, max: 16 },
      { id: 'createbigcannons:ap_autocannon_round', min: 6, max: 12 },
      { id: 'cbc_more_content:small_mine', min: 2, max: 4 },
      { id: 'cbc_more_content:claymore', min: 2, max: 3 },
      { id: 'tacz:ammo', ammoId: 'tacz:556x45', min: 24, max: 44 },
      { id: 'tacz:ammo', ammoId: 'tacz:762x39', min: 24, max: 44 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:m67', min: 3, max: 5 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:rgn', min: 2, max: 4 },
      { id: 'packengine:fracturepoint_steel_plate_level_iii', min: 2, max: 3 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:uzi', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:ump45', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m870', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:kar98', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m16a1', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:sight_exp3', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:muzzle_silencer_phantom_s1', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:extended_mag_1', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:gold_backpack', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:refill_upgrade', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_nato_helmet', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_nato_shturmovik_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet', min: 1, max: 1 },
      { id: 'trydeas_meleez:katana', min: 1, max: 1 },
      { id: 'born_in_chaos_v1:shell_mace', min: 1, max: 1 },
      { id: 'apothic_enchanting:bow_tome', min: 1, max: 1 }
    ],
    4: [
      { id: 'numismatics:cog', min: 2, max: 5 },
      { id: 'create:sturdy_sheet', min: 4, max: 8 },
      { id: 'createbigcannons:ap_shell', min: 2, max: 4 },
      { id: 'createbigcannons:he_shell', min: 2, max: 4 },
      { id: 'cbc_more_content:bounding_mine', min: 2, max: 4 },
      { id: 'cbc_more_content:small_bomb', min: 1, max: 2 },
      { id: 'createdieselgenerators:engine_piston', min: 2, max: 5 },
      { id: 'tacz:ammo', ammoId: 'tacz:556x45', min: 32, max: 56 },
      { id: 'tacz:ammo', ammoId: 'tacz:762x39', min: 32, max: 56 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:m67', min: 3, max: 6 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:c4', min: 1, max: 2 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:ak47', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:hk_mp5a5', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:hk_g3', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m16a4', fireMode: 'BURST', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:scar_l', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_acog_ta31', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_hp', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:extended_mag_2', min: 1, max: 1 },
      { id: 'createdieselgenerators:diesel_engine', min: 1, max: 1 },
      { id: 'fracturepoint:backpack_upgrade_tier2', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_nato_mg_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_nato_sqad_leader_helmet', min: 1, max: 1 },
      { id: 'born_in_chaos_v1:sharpened_dark_metal_sword', min: 1, max: 1 },
      { id: 'trydeas_meleez:tomahawk', min: 1, max: 1 },
      { id: 'apothic_enchanting:improved_scrap_tome', min: 1, max: 1 }
    ],
    5: [
      { id: 'numismatics:crown', min: 1, max: 2 },
      { id: 'cbcmodernwarfare:era_block', min: 4, max: 8 },
      { id: 'cbcmodernwarfare:composite_block', min: 4, max: 8 },
      { id: 'cbcmodernwarfare:apds_autocannon_round', min: 8, max: 16 },
      { id: 'cbcmodernwarfare:he_autocannon_round', min: 8, max: 16 },
      { id: 'cbc_at:apds_item', min: 4, max: 8 },
      { id: 'cbc_more_content:c4', min: 1, max: 3 },
      { id: 'tacz:ammo', ammoId: 'tacz:556x45', min: 40, max: 64 },
      { id: 'tacz:ammo', ammoId: 'tacz:308', min: 20, max: 36 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:rgn', min: 3, max: 5 },
      { id: 'packengine:fracturepoint_ceramic_plate_level_iv', min: 2, max: 3 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m4a1', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:ak12', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:ak74m', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mk18', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:spas_12', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_elcan_4x', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_slug', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:diamond_backpack', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:advanced_magnet_upgrade', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:stack_upgrade_tier_2', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet_ash', min: 1, max: 1 },
      { id: 'trydeas_meleez:longsword', min: 1, max: 1 },
      { id: 'born_in_chaos_v1:soul_cutlass', min: 1, max: 1 },
      { id: 'apothic_enchanting:extraction_tome', min: 1, max: 1 }
    ],
    6: [
      { id: 'numismatics:crown', min: 1, max: 3 },
      { id: 'cbcmodernwarfare:hvap_autocannon_round', min: 8, max: 16 },
      { id: 'cbcmodernwarfare:heap_shell', min: 2, max: 4 },
      { id: 'cbc_at:armor_piercing_cartridge', min: 4, max: 8 },
      { id: 'cbc_more_content:medium_bomb', min: 1, max: 2 },
      { id: 'cbc_more_content:s8_rocket', min: 4, max: 8 },
      { id: 'createdieselgenerators:engine_turbocharger', min: 1, max: 2 },
      { id: 'tacz:ammo', ammoId: 'tacz:46x30', min: 32, max: 60 },
      { id: 'tacz:ammo', ammoId: 'tacz:308', min: 24, max: 44 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:m67', min: 4, max: 8 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:hk416d', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:hk_mp7a1', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:g36k', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:qbz_191', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m700', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:laser_peq15', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_hamr', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_overpressure_recoil', min: 1, max: 1 },
      { id: 'fracturepoint:fsb_shield', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet_ash', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_fsb_squad_leader_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet_slate', min: 1, max: 1 },
      { id: 'born_in_chaos_v1:darkwarblade', min: 1, max: 1 },
      { id: 'trydeas_meleez:tactical_kama', min: 1, max: 1 }
    ],
    7: [
      { id: 'numismatics:crown', min: 2, max: 4 },
      { id: 'createaddition:capacitor', min: 2, max: 4 },
      { id: 'createaddition:electrum_sheet', min: 4, max: 8 },
      { id: 'cbcmodernwarfare:hefrag_shell', min: 2, max: 4 },
      { id: 'cbc_more_content:s8_rocket', min: 6, max: 12 },
      { id: 'tacz:ammo', ammoId: 'tacz:308', min: 28, max: 48 },
      { id: 'tacz:ammo', ammoId: 'tacz:338', min: 14, max: 26 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:c4', min: 2, max: 4 },
      { id: 'packengine:fracturepoint_composite_plate_level_iv', min: 2, max: 3 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:scar_h', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:p90', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:vector45', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:deagle_golden', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:rpk', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:extended_mag_3', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_he', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_vudu', min: 1, max: 1 },
      { id: 'createaddition:electric_motor', min: 1, max: 1 },
      { id: 'fracturepoint:backpack_upgrade_tier3', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_beta7_nvg_helmet_slate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_fsb_machine_gunner_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_iz_helmet_ops', min: 1, max: 1 },
      { id: 'born_in_chaos_v1:nightmare_scythe', min: 1, max: 1 },
      { id: 'trydeas_meleez:first_blood', min: 1, max: 1 },
      { id: 'cataclysm:belt_of_beginner', min: 1, max: 1 }
    ],
    8: [
      { id: 'numismatics:crown', min: 3, max: 6 },
      { id: 'numismatics:sun', min: 1, max: 2 },
      { id: 'create_radar:guided_fuze', min: 2, max: 4 },
      { id: 'cbcmodernwarfare:apfsds_mediumcannon_cartridge', min: 2, max: 4 },
      { id: 'cbc_more_content:large_bomb', min: 1, max: 2 },
      { id: 'tacz:ammo', ammoId: 'tacz:68x51fury', min: 28, max: 52 },
      { id: 'tacz:ammo', ammoId: 'tacz:40mm', min: 4, max: 8 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:m67', min: 5, max: 8 },
      { id: 'minecraft:enchanted_golden_apple', min: 1, max: 2 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mcx_spear_lt', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:aug', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:pkm', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:fn_evolys', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:scar_mk20', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_lpvo_1_6', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_i', min: 1, max: 1 },
      { id: 'tacz_turrets:brass_turret', min: 1, max: 1 },
      { id: 'tacz_turrets:laser_designator', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:netherite_backpack', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:stack_upgrade_tier_3', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_killa_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_killa_helmet', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_rys_t_black_helmet', min: 1, max: 1 },
      { id: 'born_in_chaos_v1:great_reaper_axe', min: 1, max: 1 },
      { id: 'cataclysm:black_steel_targe', min: 1, max: 1 }
    ],
    9: [
      { id: 'numismatics:crown', min: 4, max: 8 },
      { id: 'numismatics:sun', min: 1, max: 2 },
      { id: 'create_radar:advanced_proxy_fuze', min: 2, max: 4 },
      { id: 'cbc_at:apdsfs_item', min: 4, max: 8 },
      { id: 'cbc_more_content:aim9', min: 1, max: 2 },
      { id: 'tacz:ammo', ammoId: 'tacz:338', min: 22, max: 38 },
      { id: 'tacz:ammo', ammoId: 'tacz:50bmg', min: 10, max: 20 },
      { id: 'tacz:ammo', ammoId: 'tacz:rpg_rocket', min: 2, max: 5 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:rgn', min: 5, max: 8 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m249', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:fn_fal', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:svd', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:ai_awp', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:rpg7', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_reap_ir', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:sniper_extended_mag_3', min: 1, max: 1 },
      { id: 'tacz_turrets:brass_turret', min: 1, max: 1 },
      { id: 'tacz_turrets:industrial_turret', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:everlasting_upgrade', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_iz_machine_gunner_chestplate_ops', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_rys_t_olive_helmet', min: 1, max: 1 },
      { id: 'fracturepoint:tagilla_molot', min: 1, max: 1 },
      { id: 'trydeas_meleez:first_blood_2', min: 1, max: 1 },
      { id: 'cataclysm:ancient_spear', min: 1, max: 1 }
    ],
    10: [
      { id: 'numismatics:sun', min: 1, max: 3 },
      { id: 'cbcmodernwarfare:infrared_seeker_guidance', min: 1, max: 2 },
      { id: 'cbc_at:ap_rocket_item', min: 4, max: 8 },
      { id: 'tacz:ammo', ammoId: 'tacz:50bmg', min: 14, max: 26 },
      { id: 'tacz:ammo', ammoId: 'tacz:40mm', min: 6, max: 12 },
      { id: 'tacz:ammo', ammoId: 'tacz:rpg_rocket', min: 3, max: 6 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:c4', min: 3, max: 5 },
      { id: 'minecraft:enchanted_golden_apple', min: 2, max: 3 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:aa12', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m107', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m95', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mrad', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:hm50b', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_xm157', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:shotgun_extended_mag_3', min: 1, max: 1 },
      { id: 'tacz_turrets:industrial_turret', min: 1, max: 1 },
      { id: 'tacz_turrets:modern_turret', min: 1, max: 1 },
      { id: 'let_it_walk:walker_core', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:xp_pump_upgrade', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_tagilla_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_tagilla_helmet', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_sso_squad_leader_chestplate', min: 1, max: 1 },
      { id: 'cataclysm:azure_sea_shield', min: 1, max: 1 }
    ],
    11: [
      { id: 'numismatics:sun', min: 2, max: 4 },
      { id: 'goingnuclear:yellowcake', min: 3, max: 6 },
      { id: 'goingnuclear:graphite_moderator', min: 2, max: 4 },
      { id: 'celestech:basic_circuit', min: 3, max: 6 },
      { id: 'celestech:battery_cell_1', min: 1, max: 3 },
      { id: 'tacz:ammo', ammoId: 'tacz:50bmg', min: 16, max: 32 },
      { id: 'tacz:ammo', ammoId: 'tacz:40mm', min: 8, max: 14 },
      { id: 'tacz:ammo', ammoId: 'tacz:rpg_rocket', min: 4, max: 7 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:m67', min: 6, max: 12 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m107', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:aa12', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:minigun', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m95', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:mrad', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz_turrets:industrial_turret', min: 1, max: 1 },
      { id: 'tacz_turrets:modern_turret', min: 1, max: 1 },
      { id: 'goingnuclear:dosimeter', min: 1, max: 1 },
      { id: 'goingnuclear:geiger_counter', min: 1, max: 1 },
      { id: 'celestech:neural_visor', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_sso_machine_gunner_chestplate', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_sso_machine_gunner_helmet', min: 1, max: 1 },
      { id: 'sophisticatedbackpacks:stack_upgrade_tier_4', min: 1, max: 1 }
    ],
    12: [
      { id: 'numismatics:sun', min: 3, max: 6 },
      { id: 'celestech:advanced_analysis_chip', min: 1, max: 2 },
      { id: 'celestech:cadence_chip_3', min: 1, max: 2 },
      { id: 'celestech:capacity_chip_3', min: 1, max: 2 },
      { id: 'celestech:efficiency_chip_3', min: 1, max: 2 },
      { id: 'tacz:ammo', ammoId: 'tacz:50bmg', min: 24, max: 40 },
      { id: 'tacz:ammo', ammoId: 'tacz:rpg_rocket', min: 5, max: 9 },
      { id: 'lrtactical:throwable', throwableId: 'lrtactical:c4', min: 4, max: 8 },
      { id: 'minecraft:enchanted_golden_apple', min: 2, max: 4 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:minigun', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:m107', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:aa12', fireMode: 'AUTO', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:hm50b', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:modern_kinetic_gun', gunId: 'tacz:rpg7', fireMode: 'SEMI', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:scope_xm157', min: 1, max: 1 },
      { id: 'tacz:attachment', attachmentId: 'tacz:ammo_mod_he', min: 1, max: 1 },
      { id: 'tacz_turrets:modern_turret', min: 1, max: 1 },
      { id: 'tacz_turrets:industrial_turret', min: 1, max: 1 },
      { id: 'tacz_turrets:laser_designator', min: 1, max: 1 },
      { id: 'celestech:hyperadvanced_neural_visor', min: 1, max: 1 },
      { id: 'celestech:auto_aim_chip', min: 1, max: 1 },
      { id: 'celestech:combat_drone', min: 1, max: 1 },
      { id: 'cbc_more_content:moab', min: 1, max: 1 },
      { id: 'packengine:fracturepoint_sso_machine_gunner_chestplate', min: 1, max: 1 }
    ]
  }
  IA.VAULT_STAGE_POOLS = VAULT_STAGE_POOLS

  IA.forts = {}         // teamId -> fort obj
  IA.activeSieges = {}  // teamId -> siege state
  IA.pendingGarrisons = {} // teamId -> { teamId, startTick, endTick, bar }
  IA.soloOptIn = {}     // teamId -> bool

  // Persistent anti-pre-digging chunk tamper tracker (Overworld chunks edited outside claims)
  var CHUNK_TAMPER_FILE = 'world/ia_data/chunk_tamper.json'
  IA.chunkTamper = {}
  var chunkTamperDirty = false
  var chunkTamperLoaded = false

  function loadChunkTamper() {
    chunkTamperLoaded = true
    IA.chunkTamper = {}
    try {
      var raw = JsonIO.readJson(CHUNK_TAMPER_FILE)
      if (!raw) return
      var str = String(raw.toString())
      var parsed = JSON.parse(str)
      if (parsed && typeof parsed === 'object') {
        var keys = Object.keys(parsed)
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i]
          var v = parsed[k]
          if (v && typeof v === 'object') {
            IA.chunkTamper[k] = { b: Number(v.b || 0), p: Number(v.p || 0) }
          }
        }
      }
    } catch (e) {
      // Fresh world or file not yet created
    }
  }

  function saveChunkTamper() {
    if (!chunkTamperDirty) return
    chunkTamperDirty = false
    try {
      JsonIO.write(CHUNK_TAMPER_FILE, IA.chunkTamper)
    } catch (e) {
      IA.logError('04_fort:saveChunkTamper', e)
    }
  }

  function recordChunkTamper(level, cx, cz, brokenDelta, placedDelta) {
    try {
      if (!level || level.clientSide) return
      if (String(level.dimension) !== 'minecraft:overworld') return
      if (brokenDelta <= 0 && placedDelta <= 0) return
      if (IA.getFortChunkZone('minecraft:overworld', cx, cz)) return
      try {
        var pac = OpenPACServerAPI.get(level.server)
        if (pac && pac.getServerClaimsManager().get(ResourceLocation.parse('minecraft:overworld'), cx, cz) != null) return
      } catch (e) {}
      if (!chunkTamperLoaded) loadChunkTamper()
      var key = cx + ',' + cz
      var rec = IA.chunkTamper[key]
      if (!rec) {
        rec = { b: 0, p: 0 }
        IA.chunkTamper[key] = rec
      }
      rec.b += brokenDelta
      rec.p += placedDelta
      chunkTamperDirty = true
    } catch (e) {}
  }

  IA.clearChunkTamperRadius = function (centerCx, centerCz, radiusChunks) {
    if (!chunkTamperLoaded) loadChunkTamper()
    var r = Math.max(0, Math.min(32, Math.floor(radiusChunks || 4)))
    var cleared = 0
    for (var dx = -r; dx <= r; dx++) {
      for (var dz = -r; dz <= r; dz++) {
        var k = (centerCx + dx) + ',' + (centerCz + dz)
        if (IA.chunkTamper[k]) {
          delete IA.chunkTamper[k]
          cleared++
        }
      }
    }
    if (cleared > 0) {
      chunkTamperDirty = true
      saveChunkTamper()
    }
    return cleared
  }

  function validateFortOuterRingUntampered(centerCx, centerCz) {
    if (!chunkTamperLoaded) loadChunkTamper()
    var totalEdits = 0
    for (var dx = -3; dx <= 3; dx++) {
      for (var dz = -3; dz <= 3; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) < 2) continue // outer 2-chunk ring only (40 chunks)
        var rec = IA.chunkTamper[(centerCx + dx) + ',' + (centerCz + dz)]
        if (!rec) continue
        var b = Number(rec.b || 0)
        var p = Number(rec.p || 0)
        if (b >= 25 || p >= 25) {
          return {
            ok: false,
            msg: 'Outer perimeter chunk (' + (centerCx + dx) + ', ' + (centerCz + dz) + ') has heavy prior digging/building (' + b + ' broken, ' + p + ' placed). Pick an untouched area.'
          }
        }
        totalEdits += (b + p)
      }
    }
    if (totalEdits >= 80) {
      return {
        ok: false,
        msg: 'Outer perimeter shows excessive prior terraforming (' + totalEdits + ' edits across outer ring). Pick an untouched area.'
      }
    }
    return { ok: true }
  }

  function isWaterOrStreamBlock(level, pos) {
    try {
      var st = level.getBlockState(pos)
      if (!st) return false
      var id = String(BuiltInRegistries.BLOCK.getKey(st.getBlock()))
      if (id === 'minecraft:water' || id === 'streamsreflowing:stream' || id === 'minecraft:ice' ||
          id === 'minecraft:frosted_ice' || id === 'minecraft:kelp' || id === 'minecraft:kelp_plant' ||
          id === 'minecraft:seagrass' || id === 'minecraft:tall_seagrass' || id === 'minecraft:bubble_column') {
        return true
      }
      var fs = st.getFluidState()
      if (fs && !fs.isEmpty()) {
        var fid = String(BuiltInRegistries.FLUID.getKey(fs.getType()))
        if (fid.indexOf('water') !== -1 || fid.indexOf('stream') !== -1) return true
      }
    } catch (e) {}
    return false
  }

  function isTrapOrManmadeBlockId(id) {
    return id === 'minecraft:lava' || id === 'minecraft:magma_block' || id === 'minecraft:obsidian' ||
      id === 'minecraft:cobblestone' || id === 'minecraft:cobbled_deepslate' || id === 'minecraft:tnt' ||
      id.indexOf('create:') === 0
  }

  function validateFortTerrain(level, pos) {
    var centerCx = pos.x >> 4
    var centerCz = pos.z >> 4
    var minX = (centerCx - 3) * 16
    var maxX = (centerCx + 3) * 16 + 15
    var minZ = (centerCz - 3) * 16
    var maxZ = (centerCz + 3) * 16 + 15
    var biomeCheckY = Math.max(64, Math.floor(pos.y))

    // 1. Biome check across full 7x7 claim + 8-block margin (zero ocean/river biomes touching outer ring)
    for (var bx = minX - 8; bx <= maxX + 8; bx += 8) {
      for (var bz = minZ - 8; bz <= maxZ + 8; bz += 8) {
        var bid = getOceanOrRiverBiomeId(level, new BlockPos(bx, biomeCheckY, bz))
        if (bid) {
          return { ok: false, msg: 'Fort 7x7 perimeter must stay clear of ocean/river biomes (+8b buffer; found ' + bid + ' at ' + bx + ', ' + bz + ').' }
        }
      }
    }

    // 2. Full 7x7 block/water/flatness/subsurface scan (4-block grid)
    var innerHeights = []
    var allHeights = []
    var innerMinY = 9999, innerMaxY = -9999
    var allMinY = 9999, allMaxY = -9999
    var innerWaterHits = 0
    var outerCols = 0
    var outerHollowCols = 0
    var outerTrapBlocks = 0
    var gridY = {}

    for (var gx = minX; gx <= maxX; gx += 4) {
      for (var gz = minZ; gz <= maxZ; gz += 4) {
        var cx = gx >> 4
        var cz = gz >> 4
        var cheb = Math.max(Math.abs(cx - centerCx), Math.abs(cz - centerCz))
        var isOuter = cheb >= 2

        var sy = level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, gx, gz)
        var wsY = level.getHeight(HeightmapTypes.WORLD_SURFACE, gx, gz)
        var pTop = new BlockPos(gx, sy - 1, gz)
        var pWs = new BlockPos(gx, Math.max(sy, wsY) - 1, gz)
        var pBelow1 = new BlockPos(gx, sy - 2, gz)
        var pBelow2 = new BlockPos(gx, sy - 3, gz)
        var pBelow3 = new BlockPos(gx, sy - 4, gz)

        var hitWater = isWaterOrStreamBlock(level, pTop) || isWaterOrStreamBlock(level, pWs) || isWaterOrStreamBlock(level, pBelow1)
        if (isOuter) {
          outerCols++
          if (hitWater) {
            return { ok: false, msg: 'Outer 2-chunk perimeter cannot contain water, lakes, rivers, or streams (found water at ' + gx + ', ' + gz + ').' }
          }
          // Subsurface hidden-water check (catches filled lakes/oceans)
          if (isWaterOrStreamBlock(level, pBelow2) || isWaterOrStreamBlock(level, pBelow3)) {
            return { ok: false, msg: 'Outer perimeter has hidden water under a thin crust at ' + gx + ', ' + gz + '. Choose natural dry ground.' }
          }
          // Hollow-crust check (catches covered moats/dug-out chambers)
          var b1Air = level.getBlockState(pBelow1).isAir()
          var b2Air = level.getBlockState(pBelow2).isAir()
          var b3Air = level.getBlockState(pBelow3).isAir()
          if (b1Air || b2Air || b3Air) outerHollowCols++

          var topId = String(BuiltInRegistries.BLOCK.getKey(level.getBlockState(pTop).getBlock()))
          if (isTrapOrManmadeBlockId(topId)) outerTrapBlocks++
        } else {
          if (hitWater) {
            innerWaterHits++
            if (innerWaterHits > 2 || isWaterOrStreamBlock(level, pBelow2)) {
              return { ok: false, msg: 'Fort inner 3x3 zone has too much or deep water (found at ' + gx + ', ' + gz + ').' }
            }
          }
          innerHeights.push(sy)
          if (sy < innerMinY) innerMinY = sy
          if (sy > innerMaxY) innerMaxY = sy
        }

        allHeights.push(sy)
        if (sy < allMinY) allMinY = sy
        if (sy > allMaxY) allMaxY = sy
        gridY[gx + ',' + gz] = { y: sy, outer: isOuter }

        // Adjacent 4-block slope check on outer ring (rejects cliffs & pre-dug straight trenches)
        if (isOuter) {
          var prevX = gridY[(gx - 4) + ',' + gz]
          var prevZ = gridY[gx + ',' + (gz - 4)]
          if (prevX && prevX.outer && Math.abs(sy - prevX.y) >= 6) {
            return { ok: false, msg: 'Outer perimeter terrain is too steep or dug out (cliff/trench delta ' + Math.abs(sy - prevX.y) + 'b near ' + gx + ', ' + gz + ').' }
          }
          if (prevZ && prevZ.outer && Math.abs(sy - prevZ.y) >= 6) {
            return { ok: false, msg: 'Outer perimeter terrain is too steep or dug out (cliff/trench delta ' + Math.abs(sy - prevZ.y) + 'b near ' + gx + ', ' + gz + ').' }
          }
        }
      }
    }

    if (outerCols > 0 && (outerHollowCols / outerCols) > 0.08) {
      return { ok: false, msg: 'Outer perimeter has too many hollow underground spaces beneath the surface (' + Math.round(100 * outerHollowCols / outerCols) + '% hollow).' }
    }
    if (outerTrapBlocks >= 8) {
      return { ok: false, msg: 'Outer perimeter contains too many lava/trap/man-made blocks (' + outerTrapBlocks + ' found). Pick clean natural terrain.' }
    }

    if (innerHeights.length > 0) {
      innerHeights.sort(function (a, b) { return a - b })
      var innerMed = innerHeights[Math.floor(innerHeights.length / 2)]
      if ((innerMaxY - innerMinY) > 14) {
        return { ok: false, msg: 'Fort inner 3x3 area must be flatter (height spread ' + (innerMaxY - innerMinY) + 'b, max 14b).' }
      }
      if (Math.abs(pos.y - innerMed) > 6) {
        return { ok: false, msg: 'Fort Core must sit near natural inner ground height (median Y=' + innerMed + ', max +/-6b).' }
      }
    }

    if (allHeights.length > 0) {
      allHeights.sort(function (a, b) { return a - b })
      var p05 = allHeights[Math.floor((allHeights.length - 1) * 0.05)]
      var p95 = allHeights[Math.floor((allHeights.length - 1) * 0.95)]
      if ((p95 - p05) > 18 || (allMaxY - allMinY) > 24) {
        return { ok: false, msg: 'Full 7x7 Fort area must be slightly flat (p95-p05=' + (p95 - p05) + 'b max 18b; total=' + (allMaxY - allMinY) + 'b max 24b).' }
      }
    }

    return { ok: true }
  }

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

  function parseJsonObj(str) {
    if (!str) return {}
    try {
      var parsed = JSON.parse(String(str))
      return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {}
    } catch (e) {
      return {}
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
        damagedBlocks: parseJsonObj(ft.contains('damagedBlocksJson') ? ft.getString('damagedBlocksJson') : ''),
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
    ft.putString('damagedBlocksJson', JSON.stringify(fort.damagedBlocks || {}))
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
    return String(item.id || '') + '|' + String(item.gunId || '') + '|' + String(item.ammoId || '') + '|' + String(item.attachmentId || '') + '|' + String(item.throwableId || '')
  }

  function isVaultSpecNonStackable(spec) {
    if (!spec) return false
    if (spec.gunId || spec.attachmentId) return true
    if (spec.ammoId || spec.throwableId) return false
    if (spec.min === 1 && spec.max === 1) {
      try {
        var sample = IA.buildSpecItemStack ? IA.buildSpecItemStack(spec, 1) : Item.of(spec.id, 1)
        if (sample && !sample.isEmpty()) return sample.getMaxStackSize() <= 1
      } catch (e) {}
      return true
    }
    return false
  }

  function pickDistinctVaultNonStack(baseStage, seenMap) {
    var st = Math.max(1, Math.min(12, Math.floor(baseStage || 1)))
    var stagesToTry = [IA.rollSiegePreviewStage ? IA.rollSiegePreviewStage(st) : st, st, Math.min(12, st + 1), Math.min(12, st + 2), Math.max(1, st - 1)]
    for (var s = 0; s < stagesToTry.length; s++) {
      var pool = VAULT_STAGE_POOLS[stagesToTry[s]]
      if (!pool) continue
      var cands = []
      for (var i = 0; i < pool.length; i++) {
        var p = pool[i]
        if (!isVaultSpecNonStackable(p)) continue
        var k = vaultSpecKey(p)
        if (!seenMap[k]) cands.push({ spec: p, key: k, stage: stagesToTry[s] })
      }
      if (cands.length > 0) {
        return cands[Math.floor(Math.random() * cands.length)]
      }
    }
    return null
  }

  IA.rollWarVaultBank = function (server, fort, stage, mDiff) {
    var st = Math.max(1, Math.min(12, Math.floor(stage || 1)))
    var stacks = 10 + Math.floor(Math.random() * 5)

    if (!fort.vaultItems) fort.vaultItems = []
    var byKey = {}
    for (var k = 0; k < fort.vaultItems.length; k++) {
      byKey[vaultSpecKey(fort.vaultItems[k])] = fort.vaultItems[k]
    }

    var addedCount = 0
    for (var i = 0; i < stacks; i++) {
      var rolledSt = IA.rollSiegePreviewStage ? IA.rollSiegePreviewStage(st) : st
      var pool = VAULT_STAGE_POOLS[rolledSt] || VAULT_STAGE_POOLS[st] || VAULT_STAGE_POOLS[1]
      var pick = pool[Math.floor(Math.random() * pool.length)]
      var key = vaultSpecKey(pick)

      // Avoid banking duplicate non-stackables
      if (isVaultSpecNonStackable(pick) && byKey[key]) {
        var alt = pickDistinctVaultNonStack(rolledSt, byKey)
        if (alt) {
          pick = alt.spec
          key = alt.key
          rolledSt = alt.stage
        } else {
          continue
        }
      }

      var amt = Math.max(1, pick.min + Math.floor(Math.random() * (pick.max - pick.min + 1)))
      if (byKey[key] && !isVaultSpecNonStackable(pick)) {
        byKey[key].count += amt
        byKey[key].stage = Math.max(byKey[key].stage || rolledSt, rolledSt)
      } else {
        var entry = { id: pick.id, count: isVaultSpecNonStackable(pick) ? 1 : amt, stage: rolledSt }
        if (pick.gunId) entry.gunId = pick.gunId
        if (pick.fireMode) entry.fireMode = pick.fireMode
        if (pick.ammoId) entry.ammoId = pick.ammoId
        if (pick.attachmentId) entry.attachmentId = pick.attachmentId
        if (pick.throwableId) entry.throwableId = pick.throwableId
        if (isVaultSpecNonStackable(pick)) entry.applySiegeAffix = true
        fort.vaultItems.push(entry)
        byKey[key] = entry
      }
      addedCount += isVaultSpecNonStackable(pick) ? 1 : amt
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
    loadChunkTamper()
  })

  ServerEvents.unloaded(function () {
    saveChunkTamper()
  })

  // Track explosions outside active Fort sieges for anti-pre-digging detection
  try {
    NativeEvents.onEvent(EventPriority.LOW, 'net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', function (event) {
      try {
        var lvl = event.getLevel()
        if (!lvl || lvl.clientSide || String(lvl.dimension) !== 'minecraft:overworld') return
        var affected = event.getAffectedBlocks()
        if (!affected || affected.size() < 10) return
        var counts = {}
        for (var i = 0; i < affected.size(); i++) {
          var bp = affected.get(i)
          var k = (bp.getX() >> 4) + ',' + (bp.getZ() >> 4)
          counts[k] = (counts[k] || 0) + 1
        }
        var cks = Object.keys(counts)
        for (var j = 0; j < cks.length; j++) {
          var parts = cks[j].split(',')
          recordChunkTamper(lvl, parseInt(parts[0], 10), parseInt(parts[1], 10), counts[cks[j]], 0)
        }
      } catch (e) {}
    })
  } catch (e) {}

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
        var isFlatWorld = !!(level.isFlat && level.isFlat())
        if (!isFlatWorld) {
          var terrainRes = validateFortTerrain(level, pos)
          if (!terrainRes.ok) return terrainRes
          var tamperRes = validateFortOuterRingUntampered(pos.x >> 4, pos.z >> 4)
          if (!tamperRes.ok) return tamperRes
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
      damagedBlocks: {},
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

  // Outer 2-chunk ring is non-buildable by players (blocks side-face, multi-block, turret & deployer placement);
  // inner 3x3 is protected from non-team players in peacetime.
  var ringMsgCooldowns = {}

  function isAdminCreativeBypass(player) {
    return !!(player && player.hasPermissions && player.hasPermissions(2) && player.creative)
  }

  function isPlacementItemStack(stack) {
    if (!stack || stack.isEmpty()) return false
    var item = stack.getItem()
    if (!item) return false
    if (item instanceof BlockItem) return true
    if (item instanceof BucketItem) return true
    if (item instanceof MobBucketItem) return true
    if (FlintAndSteelItem && (item instanceof FlintAndSteelItem)) return true
    if (FireChargeItem && (item instanceof FireChargeItem)) return true
    if (HangingEntityItem && (item instanceof HangingEntityItem)) return true
    if (ArmorStandItem && (item instanceof ArmorStandItem)) return true
    if (MinecartItem && (item instanceof MinecartItem)) return true
    if (BoatItem && (item instanceof BoatItem)) return true
    if (SpawnEggItem && (item instanceof SpawnEggItem)) return true
    if (TurretItemTop && (item instanceof TurretItemTop)) return true
    var id = ''
    try { id = String(BuiltInRegistries.ITEM.getKey(item)) } catch (e) {}
    if (id.indexOf('tacz_turrets:') === 0 && id.indexOf('_turret') !== -1) return true
    if (id.indexOf('constructionstick') !== -1 || id.indexOf('schematic') !== -1 || id.indexOf('block_placer') !== -1) return true
    return false
  }

  function tellPerimeterDenied(player, reason) {
    if (!player || !player.isPlayer || !player.isPlayer()) return
    var srv = player.level ? player.level.server : null
    var now = srv ? srv.tickCount : 0
    var u = String(player.uuid)
    if (srv && now < (ringMsgCooldowns[u] || 0)) return
    if (srv) ringMsgCooldowns[u] = now + 10
    if (reason === 'ring') {
      player.tell('§c[Frontier Fort] §7You cannot build in the Fort\'s 2-chunk outer spawn perimeter!')
    } else if (reason === 'peacetime') {
      player.tell('§c[Frontier Fort] §7Protected during peacetime.')
    }
  }

  IA.isFortPerimeterPlacementBlocked = function (level, player, clickedPos, face, stack) {
    if (!level || !clickedPos) return { blocked: false, reason: null, placePos: null, fort: null }
    if (isAdminCreativeBypass(player)) return { blocked: false, reason: null, placePos: null, fort: null }
    if (!isPlacementItemStack(stack)) return { blocked: false, reason: null, placePos: null, fort: null }

    var dimStr = String(level.dimension)
    var clickedState = null
    try { clickedState = level.getBlockState(clickedPos) } catch (e) {}
    var replaceable = false
    try { replaceable = !!(clickedState && clickedState.canBeReplaced()) } catch (eR) {}
    var placePos = (face != null && !replaceable) ? clickedPos.relative(face) : clickedPos
    var hitPlace = IA.getFortChunkZone(dimStr, placePos.getX() >> 4, placePos.getZ() >> 4)
    if (!hitPlace) return { blocked: false, reason: null, placePos: placePos, fort: null }

    if (hitPlace.zone === 'ring') {
      return { blocked: true, reason: 'ring', placePos: placePos, fort: hitPlace.fort }
    }
    var siege = IA.activeSieges ? IA.activeSieges[hitPlace.fort.teamId] : null
    if (!(siege && siege.phase === 'active') && player && IA.getTeamId(player) !== hitPlace.fort.teamId && !(player.hasPermissions && player.hasPermissions(2))) {
      return { blocked: true, reason: 'peacetime', placePos: placePos, fort: hitPlace.fort }
    }
    return { blocked: false, reason: null, placePos: placePos, fort: hitPlace.fort }
  }

  IA.isFortMultiPlaceBlocked = function (level, player, posList) {
    if (!level || !posList) return { blocked: false, reason: null, pos: null }
    if (isAdminCreativeBypass(player)) return { blocked: false, reason: null, pos: null }
    var dimStr = String(level.dimension)
    for (var i = 0; i < posList.length; i++) {
      var bp = posList[i]
      if (!bp) continue
      var hit = IA.getFortChunkZone(dimStr, bp.getX() >> 4, bp.getZ() >> 4)
      if (!hit) continue
      if (hit.zone === 'ring') return { blocked: true, reason: 'ring', pos: bp }
      var siege = IA.activeSieges ? IA.activeSieges[hit.fort.teamId] : null
      if (!(siege && siege.phase === 'active') && player && IA.getTeamId(player) !== hit.fort.teamId && !(player.hasPermissions && player.hasPermissions(2))) {
        return { blocked: true, reason: 'peacetime', pos: bp }
      }
    }
    return { blocked: false, reason: null, pos: null }
  }

  // Layer 1: Intercept RightClickBlock before placement (catches side-face clicks from inner 3x3 or wild into ring)
  try {
    NativeEvents.onEvent(EventPriority.HIGHEST, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', function (event) {
      IA.safeCall('04_fort:rightClickPerimeterLock', function () {
        var level = event.getLevel()
        if (!level || level.clientSide) return
        var player = event.getEntity()
        if (!player) return
        var stack = player.getItemInHand(event.getHand())
        var clickedPos = event.getPos()
        var res = IA.isFortPerimeterPlacementBlocked(level, player, clickedPos, event.getFace(), stack)
        if (!res.blocked) return

        event.setUseItem(TriState.FALSE)
        var hitClicked = IA.getFortChunkZone(String(level.dimension), clickedPos.getX() >> 4, clickedPos.getZ() >> 4)
        var isShift = false
        try { isShift = !!player.isShiftKeyDown() } catch (eS) {}
        if (isShift || (hitClicked && hitClicked.zone === 'ring') || res.reason === 'peacetime') {
          event.setCancellationResult(InteractionResult.FAIL)
          event.setCanceled(true)
        }
        tellPerimeterDenied(player, res.reason)
      })
    })
  } catch (e) {
    IA.logError('04_fort:registerRightClickPerimeterLock', e)
  }

  // Layer 2: Multi-block snapshot guard (doors, beds, double chests, walls, Create multiblocks, Construction Sticks)
  try {
    NativeEvents.onEvent(EventPriority.HIGHEST, 'net.neoforged.neoforge.event.level.BlockEvent$EntityMultiPlaceEvent', function (event) {
      IA.safeCall('04_fort:multiPlacePerimeterLock', function () {
        var level = event.getLevel()
        if (!level || level.clientSide) return
        var entity = event.getEntity()
        var player = entity && entity.isPlayer && entity.isPlayer() ? entity : null
        var snaps = event.getReplacedBlockSnapshots()
        if (!snaps || snaps.isEmpty()) return
        var positions = []
        for (var i = 0; i < snaps.size(); i++) {
          var s = snaps.get(i)
          if (s) positions.push(s.getPos())
        }
        var res = IA.isFortMultiPlaceBlocked(level, player, positions)
        if (!res.blocked) return
        event.setCanceled(true)
        tellPerimeterDenied(player, res.reason)
      })
    })
  } catch (e) {
    IA.logError('04_fort:registerMultiPlacePerimeterLock', e)
  }

  // Layer 3: HIGHEST-priority single-block EntityPlaceEvent guard (FakePlayers, Deployers, edge bypasses)
  try {
    NativeEvents.onEvent(EventPriority.HIGHEST, 'net.neoforged.neoforge.event.level.BlockEvent$EntityPlaceEvent', function (event) {
      IA.safeCall('04_fort:entityPlacePerimeterLock', function () {
        var level = event.getLevel()
        if (!level || level.clientSide) return
        var placedState = event.getPlacedBlock()
        if (placedState) {
          var pId = String(BuiltInRegistries.BLOCK.getKey(placedState.getBlock()))
          if (pId === 'kubejs:fort_core') return
        }
        var pos = event.getPos()
        var hit = IA.getFortChunkZone(String(level.dimension), pos.getX() >> 4, pos.getZ() >> 4)
        if (!hit) return
        var entity = event.getEntity()
        var player = entity && entity.isPlayer && entity.isPlayer() ? entity : null
        if (hit.zone === 'ring') {
          if (!isAdminCreativeBypass(player)) {
            event.setCanceled(true)
            tellPerimeterDenied(player, 'ring')
          }
          return
        }
        var siege = IA.activeSieges ? IA.activeSieges[hit.fort.teamId] : null
        if (siege && siege.phase === 'active') return
        if (player && IA.getTeamId(player) !== hit.fort.teamId && !(player.hasPermissions && player.hasPermissions(2))) {
          event.setCanceled(true)
          tellPerimeterDenied(player, 'peacetime')
        }
      })
    })
  } catch (e) {
    IA.logError('04_fort:registerEntityPlacePerimeterLock', e)
  }

  BlockEvents.placed(function (event) {
    if (event.level.clientSide) return
    var blockId = String(event.block.id)
    if (blockId === 'kubejs:fort_core') return
    var pos = event.block.pos
    var hit = IA.getFortChunkZone(String(event.level.dimension), pos.x >> 4, pos.z >> 4)
    var player = event.entity && event.entity.isPlayer() ? event.entity : null
    if (!hit) {
      if (player && !player.creative) recordChunkTamper(event.level, pos.x >> 4, pos.z >> 4, 0, 1)
      return
    }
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
    if (!fort) {
      if (player && !player.creative) recordChunkTamper(event.level, pos.x >> 4, pos.z >> 4, 1, 0)
      return
    }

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

  // Exact BlockState recorder for automatic Fort world restoration on Siege Win
  IA.recordDamagedBlock = function (fort, level, pos, blockState) {
    if (!fort || !level || !pos || !blockState) return false
    try {
      if (blockState.isAir() || !blockState.getFluidState().isEmpty()) return false
      if (blockState.hasBlockEntity()) return false
      var bId = String(BuiltInRegistries.BLOCK.getKey(blockState.getBlock()))
      if (bId === 'minecraft:air' || bId === 'kubejs:fort_core' || bId.startsWith('lootr:')) return false
      if (IA.isTempSiegeBlock && IA.isTempSiegeBlock(fort, pos)) return false
      if (!fort.damagedBlocks) fort.damagedBlocks = {}
      var bx = Math.floor(pos.x)
      var by = Math.floor(pos.y)
      var bz = Math.floor(pos.z)
      var key = bx + ',' + by + ',' + bz
      if (fort.damagedBlocks[key]) return false // preserve original pre-siege block
      var nbtStr = String(NbtUtils.writeBlockState(blockState).toString())
      fort.damagedBlocks[key] = { x: bx, y: by, z: bz, dim: String(level.dimension), nbt: nbtStr }
      fort._salvageDirty = true
      return true
    } catch (e) {
      IA.logError('04_fort:recordDamagedBlock', e)
    }
    return false
  }

  function restoreDamagedBatch(server, entries) {
    if (!server || !entries || entries.length === 0) return
    var batch = entries.slice(0, 24)
    var rest = entries.slice(24)
    var placed = 0
    var lastLvl = null
    var lastX = 0, lastY = 0, lastZ = 0
    for (var i = 0; i < batch.length; i++) {
      var e = batch[i]
      if (!e || !e.nbt) continue
      try {
        var lvl = server.getLevel(e.dim)
        if (!lvl) continue
        var bp = new BlockPos(e.x, e.y, e.z)
        var cur = lvl.getBlockState(bp)
        var curId = String(BuiltInRegistries.BLOCK.getKey(cur.getBlock()))
        if (curId === 'kubejs:fort_core' || curId.startsWith('lootr:')) continue
        if (!cur.isAir() && cur.getFluidState().isEmpty() && !cur.canBeReplaced()) continue
        var tag = TagParser.parseTag(String(e.nbt))
        var getter = lvl.holderLookup ? lvl.holderLookup(Registries.BLOCK) : lvl.registryAccess().lookupOrThrow(Registries.BLOCK)
        var restoredState = NbtUtils.readBlockState(getter, tag)
        if (restoredState && !restoredState.isAir()) {
          lvl.setBlock(bp, restoredState, 3)
          lvl.sendParticles(ParticleTypes.HAPPY_VILLAGER, e.x + 0.5, e.y + 0.5, e.z + 0.5, 2, 0.25, 0.25, 0.25, 0.02)
          placed++
          lastLvl = lvl
          lastX = e.x + 0.5
          lastY = e.y + 0.5
          lastZ = e.z + 0.5
        }
      } catch (err) {
        IA.logError('04_fort:restoreDamagedBatch', err)
      }
    }
    if (placed > 0 && lastLvl) {
      try {
        lastLvl.playSound(null, lastX, lastY, lastZ, SoundEvents.STONE_PLACE, SoundSource.BLOCKS, 0.7, 1.1)
      } catch (eSnd) {}
    }
    if (rest.length > 0) {
      IA.scheduleDelay(server, 2, function () {
        restoreDamagedBatch(server, rest)
      })
    }
  }

  IA.restoreFortDamagedBlocks = function (server, fort, immediate) {
    if (!server || !fort || !fort.damagedBlocks) return 0
    var keys = Object.keys(fort.damagedBlocks)
    if (keys.length === 0) return 0
    var entries = []
    for (var i = 0; i < keys.length; i++) {
      entries.push(fort.damagedBlocks[keys[i]])
    }
    fort.damagedBlocks = {}
    saveFort(server, fort)
    if (immediate) {
      while (entries.length > 0) {
        var chunk = entries.splice(0, 24)
        restoreDamagedBatch(server, chunk)
      }
    } else {
      restoreDamagedBatch(server, entries)
    }
    return keys.length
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
      if (IA.onSiegeEndedMechanics) IA.onSiegeEndedMechanics(server, fort.teamId)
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
    if (IA.onSiegeEndedMechanics) IA.onSiegeEndedMechanics(server, teamId)
    if (siege.telegraphBar) IA.destroyRaidBar(siege.telegraphBar)
    if (siege.encInstId) IA.abortEncounter(server, siege.encInstId, true)
    if (IA.clearEncounterMobs) IA.clearEncounterMobs(server, 'siege_summon_' + teamId)
    if (IA.despawnFortCoreAnchor) IA.despawnFortCoreAnchor(server, teamId)
    delete IA.activeSieges[teamId]
    IA.activeSiegeNight = Object.keys(IA.activeSieges).length > 0
    var fort = IA.forts[teamId]
    if (fort) {
      IA.applyFortOpacRules(server, fort, 'peacetime')
      if (IA.restoreFortDamagedBlocks) IA.restoreFortDamagedBlocks(server, fort, false)
    }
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
    siegeState.tempBlocks = {}
    siegeState.objectives = {}
    siegeState.modifiers = []
    siegeState.bonusVaultMult = 0.0
    siegeState.assaultVector = null
    var trigSnap = IA.computePartySnapshot(level, fort.x, fort.y, fort.z, trigPlayer)
    var encObjPre = IA.findEncounter ? IA.findEncounter(encId) : null
    if (IA.resolveSiegeConfig) {
      siegeState._resolvedCfg = IA.resolveSiegeConfig(teamId, Math.max(1, trigSnap.sEff), encObjPre)
      siegeState.modifiers = siegeState._resolvedCfg.modifiers || []
      siegeState.waveModifiers = siegeState._resolvedCfg.waveModifiers || {}
      siegeState.waveObjectives = siegeState._resolvedCfg.waveObjectives || {}
    }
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
        var objCnt = IA.countActiveSiegeObjectives ? IA.countActiveSiegeObjectives(teamId, null) : 0
        var objSuffix = objCnt > 0 ? (' | Obj: ' + objCnt) : ''
        var title = 'FORT SIEGE: ' + inst.encounter.name + ' — Wave ' + wNum + '/' + wMax + ' | ' + alive + ' Left' + objSuffix + ' | Core: ' + Math.max(0, integ) + '%'
        var prog = inst.waveTotal > 0 ? (alive / inst.waveTotal) : 0.0
        IA.updateRaidBar(inst.raidBar, title, prog, lvl, inst.x, inst.z, 160, 'RED', inst.alwaysBarPlayers)
      },
      onComplete: function (won, inst) {
        if (won) IA.resolveSiegeWin(server, teamId, inst)
        else IA.resolveSiegeFail(server, teamId)
      }
    })
    siegeState.encInstId = encInst ? encInst.id : null
    if (encInst && IA.onSiegeStartedMechanics) {
      IA.onSiegeStartedMechanics(server, fort, siegeState, encInst)
    }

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
    var bonusVault = Number(siege.bonusVaultMult || 0)
    if (IA.onSiegeEndedMechanics) IA.onSiegeEndedMechanics(server, teamId)
    delete IA.activeSieges[teamId]
    IA.activeSiegeNight = Object.keys(IA.activeSieges).length > 0
    if (IA.clearEncounterMobs) IA.clearEncounterMobs(server, 'siege_summon_' + teamId)
    if (IA.despawnFortCoreAnchor) IA.despawnFortCoreAnchor(server, teamId)
    IA.applyFortOpacRules(server, fort, 'peacetime')

    var restoredCount = 0
    if (IA.restoreFortDamagedBlocks && fort.damagedBlocks && Object.keys(fort.damagedBlocks).length > 0) {
      IA.scheduleDelay(server, 6, function () {
        IA.restoreFortDamagedBlocks(server, fort, false)
      })
      restoredCount = Object.keys(fort.damagedBlocks).length
    }

    fort.wins = (fort.wins || 0) + 1
    fort.pendingSiege = false

    var metaW = getTeamMeta(teamId)
    metaW.wins = fort.wins
    metaW.forceloadsSuspended = false
    saveTeamMeta(server, teamId)
    IA.syncTeamFactoryOpacLimits(server, teamId, fort.ownerUuid)

    var newMVault = IA.setMVault(server, teamId, IA.getMVault(server, teamId) + 0.20 + bonusVault)
    var tier = IA.getFactoryTier(fort.wins)
    var level = server.getLevel(fort.dim)
    var stage = encInst ? Math.max(1, encInst.snapshot.sEff) : 1
    var mDiff = encInst ? IA.getMDiff(encInst.snapshot.dEff, stage) : 1.0

    // Bank 60% into War Vault storage + 40% immediate Lootr crate at Fort Core (despawns after 10 min)
    var bankedCount = IA.rollWarVaultBank(server, fort, stage, mDiff)
    saveFort(server, fort)
    if (level) {
      IA.spawnLootrChest(level, fort.x, fort.y + 1, fort.z, stage, mDiff, false, '40% Siege Spoils', { lootType: 'siege', despawnTicks: 12000 })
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
    if (IA.onSiegeEndedMechanics) IA.onSiegeEndedMechanics(server, teamId)
    delete IA.activeSieges[teamId]
    IA.activeSiegeNight = Object.keys(IA.activeSieges).length > 0
    if (IA.clearEncounterMobs) IA.clearEncounterMobs(server, 'siege_summon_' + teamId)
    if (IA.despawnFortCoreAnchor) IA.despawnFortCoreAnchor(server, teamId)
    IA.applyFortOpacRules(server, fort, 'peacetime')

    fort.vaultItems = []
    fort.vaultRides = 0
    fort.cashoutEndTick = 0
    fort.damagedBlocks = {}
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

  function cloneSpecObj(item, count, stage, affix) {
    var sObj = { id: item.id, count: count }
    if (item.gunId) sObj.gunId = item.gunId
    if (item.fireMode) sObj.fireMode = item.fireMode
    if (item.ammoId) sObj.ammoId = item.ammoId
    if (item.attachmentId) sObj.attachmentId = item.attachmentId
    if (item.throwableId) sObj.throwableId = item.throwableId
    if (stage != null) sObj.stage = stage
    if (affix) sObj.applySiegeAffix = true
    return sObj
  }

  function buildSplitStacksForPlayer(snapshotItems, totalM) {
    var stacks = []
    var seenNonStack = {}
    for (var i = 0; i < snapshotItems.length; i++) {
      var item = snapshotItems[i]
      if (!item || (!item.id && !item.gunId && !item.ammoId && !item.attachmentId && !item.throwableId) || item.count <= 0) continue
      var raw = Number(item.count) * totalM
      var amt = Math.floor(raw) + (Math.random() < (raw - Math.floor(raw)) ? 1 : 0)
      if (amt <= 0) continue
      var maxStack = 64
      try {
        var sample = IA.buildSpecItemStack ? IA.buildSpecItemStack(cloneSpecObj(item, 1, item.stage || 1, false), 1) : Item.of(item.id, 1)
        if (sample && !sample.isEmpty()) {
          maxStack = Math.max(1, Math.min(64, sample.maxStackSize || 64))
        }
      } catch (e) {}

      if (maxStack <= 1) {
        // Non-stackables: NEVER clone identical copies! Emit distinct items + roll extras from Siege pools.
        var baseKey = vaultSpecKey(item)
        var baseSt = item.stage || 1
        if (!seenNonStack[baseKey]) {
          seenNonStack[baseKey] = true
          stacks.push(cloneSpecObj(item, 1, baseSt, true))
        } else {
          var swap = pickDistinctVaultNonStack(baseSt, seenNonStack)
          if (swap) {
            seenNonStack[swap.key] = true
            stacks.push(cloneSpecObj(swap.spec, 1, swap.stage, true))
          }
        }
        var extraCount = Math.max(0, amt - 1)
        for (var ex = 0; ex < extraCount; ex++) {
          var picked = pickDistinctVaultNonStack(baseSt, seenNonStack)
          if (picked) {
            seenNonStack[picked.key] = true
            stacks.push(cloneSpecObj(picked.spec, 1, picked.stage, true))
          }
        }
      } else {
        while (amt > 0) {
          var take = Math.min(maxStack, amt)
          stacks.push(cloneSpecObj(item, take, item.stage || 1, false))
          amt -= take
        }
      }
    }
    return stacks
  }
  IA.buildSplitStacksForPlayer = buildSplitStacksForPlayer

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
    if (now % 1200 === 0 && chunkTamperDirty) {
      saveChunkTamper()
    }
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
