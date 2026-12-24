// priority: 870
// Industrial Archipelago — Stage-Gated & Difficulty-Scaled Standard Zombie Gear System

;(function () {
  var IA = global.IA
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var Items = Java.loadClass('net.minecraft.world.item.Items')

  var GunItemBuilder = null
  var FireMode = null
  try {
    GunItemBuilder = Java.loadClass('com.tacz.guns.api.item.builder.GunItemBuilder')
    FireMode = Java.loadClass('com.tacz.guns.api.item.gun.FireMode')
  } catch (e) {}

  var itemExistsCache = {}
  function itemExists(id) {
    if (!id) return false
    var s = String(id)
    if (s in itemExistsCache) return itemExistsCache[s]
    var ok = false
    try {
      var item = BuiltInRegistries.ITEM.get(ResourceLocation.parse(s))
      ok = (item != null && item !== Items.AIR)
    } catch (e) {
      ok = false
    }
    itemExistsCache[s] = ok
    return ok
  }

  function pickWeighted(entries) {
    if (!entries || entries.length === 0) return null
    var total = 0
    for (var i = 0; i < entries.length; i++) total += entries[i].w
    if (total <= 0) return null
    var r = Math.random() * total
    var acc = 0
    for (var j = 0; j < entries.length; j++) {
      acc += entries[j].w
      if (r <= acc) return entries[j]
    }
    return entries[entries.length - 1]
  }

  function pickRandom(arr) {
    if (!arr || arr.length === 0) return null
    return arr[Math.floor(Math.random() * arr.length)]
  }

  function buildTaczGun(gunId, modeName) {
    if (!GunItemBuilder || !FireMode) return null
    try {
      var fm = FireMode.SEMI
      if (modeName === 'AUTO') fm = FireMode.AUTO
      else if (modeName === 'BURST') fm = FireMode.BURST
      var stack = GunItemBuilder.create()
        .setId(ResourceLocation.parse(String(gunId)))
        .setAmmoCount(15)
        .setAmmoInBarrel(true)
        .setFireMode(fm)
        .build()
      if (stack && !stack.isEmpty()) return stack
    } catch (e) {
      IA.logError('01c_gear:buildTaczGun', e)
    }
    return null
  }

  // Armor sets by stage tier
  var ARMOR_SETS_BY_TIER = {
    1: [
      { w: 85, head: 'minecraft:leather_helmet', chest: 'minecraft:leather_chestplate', legs: 'minecraft:leather_leggings', feet: 'minecraft:leather_boots' },
      { w: 15, head: 'minecraft:chainmail_helmet', chest: 'minecraft:chainmail_chestplate', legs: 'minecraft:chainmail_leggings', feet: 'minecraft:chainmail_boots' }
    ],
    2: [
      { w: 40, head: 'minecraft:leather_helmet', chest: 'minecraft:leather_chestplate', legs: 'minecraft:leather_leggings', feet: 'minecraft:leather_boots' },
      { w: 40, head: 'minecraft:chainmail_helmet', chest: 'minecraft:chainmail_chestplate', legs: 'minecraft:chainmail_leggings', feet: 'minecraft:chainmail_boots' },
      { w: 10, head: 'create:copper_diving_helmet', chest: 'minecraft:chainmail_chestplate', legs: 'minecraft:chainmail_leggings', feet: 'create:copper_diving_boots' },
      { w: 10, head: 'minecraft:iron_helmet', chest: 'minecraft:iron_chestplate', legs: 'minecraft:iron_leggings', feet: 'minecraft:iron_boots' }
    ],
    3: [
      { w: 30, head: 'minecraft:chainmail_helmet', chest: 'minecraft:chainmail_chestplate', legs: 'minecraft:chainmail_leggings', feet: 'minecraft:chainmail_boots' },
      { w: 25, head: 'minecraft:golden_helmet', chest: 'minecraft:golden_chestplate', legs: 'minecraft:golden_leggings', feet: 'minecraft:golden_boots' },
      { w: 45, head: 'minecraft:iron_helmet', chest: 'minecraft:iron_chestplate', legs: 'minecraft:iron_leggings', feet: 'minecraft:iron_boots' }
    ],
    4: [
      { w: 60, head: 'minecraft:iron_helmet', chest: 'minecraft:iron_chestplate', legs: 'minecraft:iron_leggings', feet: 'minecraft:iron_boots' },
      { w: 15, head: 'minecraft:golden_helmet', chest: 'minecraft:golden_chestplate', legs: 'minecraft:golden_leggings', feet: 'minecraft:golden_boots' },
      { w: 15, head: 'alexscaves:primordial_helmet', chest: 'alexscaves:primordial_tunic', legs: 'alexscaves:primordial_pants', feet: 'minecraft:iron_boots' },
      { w: 10, head: 'born_in_chaos_v1:spiny_shell_armor_helmet', chest: 'born_in_chaos_v1:spiny_shell_armor_chestplate', legs: 'minecraft:iron_leggings', feet: 'minecraft:iron_boots' }
    ],
    5: [
      { w: 35, head: 'minecraft:iron_helmet', chest: 'minecraft:iron_chestplate', legs: 'minecraft:iron_leggings', feet: 'minecraft:iron_boots' },
      { w: 40, head: 'minecraft:diamond_helmet', chest: 'minecraft:diamond_chestplate', legs: 'minecraft:diamond_leggings', feet: 'minecraft:diamond_boots' },
      { w: 25, head: 'born_in_chaos_v1:dark_metal_armor_helmet', chest: 'born_in_chaos_v1:dark_metal_armor_chestplate', legs: 'born_in_chaos_v1:dark_metal_armor_leggings', feet: 'born_in_chaos_v1:dark_metal_armor_boots' }
    ],
    7: [
      { w: 45, head: 'minecraft:diamond_helmet', chest: 'minecraft:diamond_chestplate', legs: 'minecraft:diamond_leggings', feet: 'minecraft:diamond_boots' },
      { w: 30, head: 'born_in_chaos_v1:dark_metal_armor_helmet', chest: 'born_in_chaos_v1:dark_metal_armor_chestplate', legs: 'born_in_chaos_v1:dark_metal_armor_leggings', feet: 'born_in_chaos_v1:dark_metal_armor_boots' },
      { w: 25, head: 'born_in_chaos_v1:nightmare_mantleofthe_night_helmet', chest: 'born_in_chaos_v1:nightmare_mantleofthe_night_chestplate', legs: 'born_in_chaos_v1:nightmare_mantleofthe_night_leggings', feet: 'born_in_chaos_v1:nightmare_mantleofthe_night_boots' }
    ],
    9: [
      { w: 30, head: 'minecraft:diamond_helmet', chest: 'minecraft:diamond_chestplate', legs: 'minecraft:diamond_leggings', feet: 'minecraft:diamond_boots' },
      { w: 35, head: 'minecraft:netherite_helmet', chest: 'minecraft:netherite_chestplate', legs: 'minecraft:netherite_leggings', feet: 'minecraft:netherite_boots' },
      { w: 15, head: 'cataclysm:bone_reptile_helmet', chest: 'cataclysm:bone_reptile_chestplate', legs: 'minecraft:diamond_leggings', feet: 'minecraft:diamond_boots' },
      { w: 20, head: 'cataclysm:cursium_helmet', chest: 'cataclysm:cursium_chestplate', legs: 'cataclysm:cursium_leggings', feet: 'cataclysm:cursium_boots' }
    ],
    11: [
      { w: 35, head: 'minecraft:netherite_helmet', chest: 'minecraft:netherite_chestplate', legs: 'minecraft:netherite_leggings', feet: 'minecraft:netherite_boots' },
      { w: 25, head: 'cataclysm:cursium_helmet', chest: 'cataclysm:cursium_chestplate', legs: 'cataclysm:cursium_leggings', feet: 'cataclysm:cursium_boots' },
      { w: 25, head: 'cataclysm:ignitium_helmet', chest: 'cataclysm:ignitium_chestplate', legs: 'cataclysm:ignitium_leggings', feet: 'cataclysm:ignitium_boots' },
      { w: 15, head: 'celestech:advanced_neural_visor', chest: 'goingnuclear:lead_chestplate', legs: 'goingnuclear:lead_leggings', feet: 'goingnuclear:lead_boots' }
    ]
  }

  function getArmorSets(stage) {
    if (stage >= 11) return ARMOR_SETS_BY_TIER[11]
    if (stage >= 9) return ARMOR_SETS_BY_TIER[9]
    if (stage >= 7) return ARMOR_SETS_BY_TIER[7]
    if (stage >= 5) return ARMOR_SETS_BY_TIER[5]
    return ARMOR_SETS_BY_TIER[stage] || ARMOR_SETS_BY_TIER[1]
  }

  // Melee weapons & tools (no pickaxes outside Siege Sappers)
  var MELEE_BY_TIER = {
    1: ['minecraft:wooden_sword', 'minecraft:wooden_axe', 'minecraft:wooden_shovel', 'minecraft:stone_sword', 'minecraft:stone_axe', 'minecraft:stone_shovel', 'minecraft:stone_hoe'],
    2: ['minecraft:stone_sword', 'minecraft:stone_axe', 'minecraft:iron_shovel', 'minecraft:iron_hoe', 'minecraft:iron_sword', 'minecraft:iron_axe'],
    3: ['minecraft:iron_sword', 'minecraft:iron_axe', 'minecraft:golden_sword', 'minecraft:golden_axe', 'born_in_chaos_v1:skullbreaker_hammer'],
    4: ['minecraft:iron_sword', 'minecraft:iron_axe', 'minecraft:diamond_sword', 'minecraft:diamond_axe', 'minecraft:diamond_shovel', 'born_in_chaos_v1:shell_mace'],
    5: ['minecraft:diamond_sword', 'minecraft:diamond_axe', 'born_in_chaos_v1:sharpened_dark_metal_sword', 'born_in_chaos_v1:soul_cutlass'],
    8: ['minecraft:diamond_sword', 'minecraft:netherite_sword', 'minecraft:netherite_axe', 'born_in_chaos_v1:darkwarblade', 'born_in_chaos_v1:nightmare_scythe'],
    11: ['minecraft:netherite_sword', 'minecraft:netherite_axe', 'born_in_chaos_v1:great_reaper_axe', 'born_in_chaos_v1:darkwarblade']
  }

  function getMeleePool(stage) {
    if (stage >= 11) return MELEE_BY_TIER[11]
    if (stage >= 8) return MELEE_BY_TIER[8]
    if (stage >= 5) return MELEE_BY_TIER[5]
    return MELEE_BY_TIER[stage] || MELEE_BY_TIER[1]
  }

  // Utility mainhand items (active via Improved Mobs ItemUseGoal)
  var UTILITY_BY_TIER = {
    1: [],
    2: ['minecraft:bow'],
    3: ['minecraft:flint_and_steel', 'minecraft:bow', 'minecraft:crossbow'],
    4: ['minecraft:flint_and_steel', 'minecraft:wind_charge', 'minecraft:crossbow'],
    5: ['minecraft:flint_and_steel', 'minecraft:wind_charge', 'minecraft:crossbow', 'minecraft:trident']
  }

  function getUtilityPool(stage, typeId) {
    var base = stage >= 5 ? UTILITY_BY_TIER[5] : (UTILITY_BY_TIER[stage] || UTILITY_BY_TIER[1])
    if (String(typeId) === 'minecraft:drowned' && stage >= 2 && base.indexOf('minecraft:trident') === -1) {
      return base.concat(['minecraft:trident'])
    }
    return base
  }

  // TaCZ Guns (STRICTLY Stage 4+; 0% in Stages 0-3)
  var GUNS_BY_TIER = {
    4: [
      { id: 'tacz:glock_17', mode: 'SEMI' },
      { id: 'tacz:m1911', mode: 'SEMI' },
      { id: 'tacz:cz75', mode: 'SEMI' },
      { id: 'tacz:db_short', mode: 'SEMI' },
      { id: 'tacz:m1897', mode: 'SEMI' }
    ],
    5: [
      { id: 'tacz:uzi', mode: 'AUTO' },
      { id: 'tacz:ump45', mode: 'AUTO' },
      { id: 'tacz:hk_mp5a5', mode: 'AUTO' },
      { id: 'tacz:p320', mode: 'SEMI' },
      { id: 'tacz:m870', mode: 'SEMI' },
      { id: 'tacz:sks_tactical', mode: 'SEMI' }
    ],
    7: [
      { id: 'tacz:ak47', mode: 'AUTO' },
      { id: 'tacz:m16a1', mode: 'AUTO' },
      { id: 'tacz:m4a1', mode: 'AUTO' },
      { id: 'tacz:g36k', mode: 'AUTO' },
      { id: 'tacz:hk_mp7a1', mode: 'AUTO' },
      { id: 'tacz:spas_12', mode: 'SEMI' }
    ],
    9: [
      { id: 'tacz:hk416d', mode: 'AUTO' },
      { id: 'tacz:scar_l', mode: 'AUTO' },
      { id: 'tacz:scar_h', mode: 'AUTO' },
      { id: 'tacz:aug', mode: 'AUTO' },
      { id: 'tacz:p90', mode: 'AUTO' },
      { id: 'tacz:mk14', mode: 'SEMI' },
      { id: 'tacz:vector45', mode: 'AUTO' }
    ],
    11: [
      { id: 'tacz:mcx_spear_lt', mode: 'AUTO' },
      { id: 'tacz:scar_mk20', mode: 'SEMI' },
      { id: 'tacz:rpk', mode: 'AUTO' },
      { id: 'tacz:m249', mode: 'AUTO' },
      { id: 'tacz:aa12', mode: 'AUTO' },
      { id: 'tacz:fn_fal', mode: 'AUTO' },
      { id: 'tacz:svd', mode: 'SEMI' }
    ]
  }

  function getGunPool(stage) {
    if (stage < 4) return []
    if (stage >= 11) return GUNS_BY_TIER[11]
    if (stage >= 9) return GUNS_BY_TIER[9]
    if (stage >= 7) return GUNS_BY_TIER[7]
    if (stage >= 5) return GUNS_BY_TIER[5]
    return GUNS_BY_TIER[4]
  }

  var SHIELDS_BY_TIER = {
    2: ['minecraft:shield'],
    5: ['minecraft:shield', 'cataclysm:black_steel_targe'],
    8: ['minecraft:shield', 'cataclysm:black_steel_targe', 'alexscaves:resistor_shield'],
    11: ['cataclysm:black_steel_targe', 'cataclysm:azure_sea_shield', 'alexscaves:resistor_shield']
  }

  function getShieldPool(stage) {
    if (stage < 2) return []
    if (stage >= 11) return SHIELDS_BY_TIER[11]
    if (stage >= 8) return SHIELDS_BY_TIER[8]
    if (stage >= 5) return SHIELDS_BY_TIER[5]
    return SHIELDS_BY_TIER[2]
  }

  var TWO_HANDED_RANGED = new Set(['minecraft:bow', 'minecraft:crossbow'])

  IA.applyStagedZombieGear = function (mob, opts) {
    if (!mob || mob.level.clientSide || !(mob instanceof Mob)) return null
    var typeId = String(mob.type)
    if (IA.isStandardZombieClass && !IA.isStandardZombieClass(typeId)) return null

    var stage = opts && opts.stage != null ? Math.max(0, Math.min(12, Math.floor(opts.stage))) : 0
    var diff = opts && opts.diff != null ? Math.max(0, Math.min(400, Number(opts.diff))) : 0
    var isSiege = !!(opts && opts.isSiege)
    var role = opts ? opts.role : null
    var preserve = !!(opts && opts.preservePreEquipped)

    mob.addTag('ia_standard_zombie')
    mob.addTag('ia_staged_gear')

    // Preserve Heavy Siege Miner's custom pickaxe & armor
    if (role === 'heavy_miner' || (mob.tags && mob.tags.contains('ia_siege_heavy_miner'))) {
      return { stage: stage, diff: diff, armor: [], mainhand: null, offhand: null }
    }

    // Stage 0: strictly 0% gear
    if (stage <= 0) {
      return { stage: stage, diff: diff, armor: [], mainhand: null, offhand: null }
    }

    var dNorm = Math.min(1.0, Math.max(0.0, diff / 300.0))
    var siegeBonus = isSiege ? 0.12 : 0.0
    var armorChance = Math.min(0.92, 0.12 + dNorm * 0.68 + siegeBonus)
    var extraArmorChance = Math.min(0.85, 0.20 + dNorm * 0.58 + siegeBonus * 0.5)
    var mainhandChance = Math.min(0.90, 0.18 + dNorm * 0.62 + siegeBonus)
    var shieldChance = stage >= 2 ? Math.min(0.55, 0.06 + dNorm * 0.36 + siegeBonus * 0.5) : 0.0

    var equippedArmor = []
    var equippedMain = null
    var equippedOff = null

    // 1. Armor roll
    if (Math.random() < armorChance) {
      var armorSet = pickWeighted(getArmorSets(stage))
      if (armorSet) {
        var armorSlots = [
          ['head', EquipmentSlot.HEAD],
          ['chest', EquipmentSlot.CHEST],
          ['legs', EquipmentSlot.LEGS],
          ['feet', EquipmentSlot.FEET]
        ]
        var gaveOne = false
        for (var a = 0; a < armorSlots.length; a++) {
          var aKey = armorSlots[a][0]
          var aSlot = armorSlots[a][1]
          if (preserve && !mob.getItemBySlot(aSlot).isEmpty()) continue
          var aId = armorSet[aKey]
          if (!aId || !itemExists(aId)) continue
          if (!gaveOne || Math.random() < extraArmorChance) {
            mob.setItemSlot(aSlot, Item.of(aId, 1))
            mob.setDropChance(aSlot, 0.0)
            equippedArmor.push(aId)
            gaveOne = true
          }
        }
      }
    }

    // 2. Mainhand roll (respect Siege Sapper pickaxe or other pre-equipped mainhand)
    var hasPreMain = (preserve || role === 'miner') && !mob.getItemBySlot(EquipmentSlot.MAINHAND).isEmpty()
    if (!hasPreMain && Math.random() < mainhandChance) {
      var gunWeight = 0.0
      if (stage >= 4) {
        var stageFrac = Math.min(1.0, (stage - 4) / 7.0)
        gunWeight = 0.12 + stageFrac * 0.22 + dNorm * 0.08
      }
      var utilWeight = stage >= 4 ? 0.22 : (0.25 + dNorm * 0.10)
      var roll = Math.random()

      if (gunWeight > 0 && roll < gunWeight) {
        var gPick = pickRandom(getGunPool(stage))
        if (gPick) {
          var gunStack = buildTaczGun(gPick.id, gPick.mode)
          if (gunStack) {
            mob.setItemSlot(EquipmentSlot.MAINHAND, gunStack)
            mob.setDropChance(EquipmentSlot.MAINHAND, 0.0)
            equippedMain = gPick.id
          }
        }
      } else if (roll < (gunWeight + utilWeight)) {
        var uPool = getUtilityPool(stage, typeId)
        var uId = uPool.length > 0 ? pickRandom(uPool) : null
        if (uId && itemExists(uId)) {
          mob.setItemSlot(EquipmentSlot.MAINHAND, Item.of(uId, 1))
          mob.setDropChance(EquipmentSlot.MAINHAND, 0.0)
          equippedMain = uId
        } else {
          var mIdFallback = pickRandom(getMeleePool(stage))
          if (mIdFallback && itemExists(mIdFallback)) {
            mob.setItemSlot(EquipmentSlot.MAINHAND, Item.of(mIdFallback, 1))
            mob.setDropChance(EquipmentSlot.MAINHAND, 0.0)
            equippedMain = mIdFallback
          }
        }
      } else {
        var mId = pickRandom(getMeleePool(stage))
        if (mId && itemExists(mId)) {
          mob.setItemSlot(EquipmentSlot.MAINHAND, Item.of(mId, 1))
          mob.setDropChance(EquipmentSlot.MAINHAND, 0.0)
          equippedMain = mId
        }
      }
    } else if (hasPreMain) {
      equippedMain = String(mob.getItemBySlot(EquipmentSlot.MAINHAND).id)
    }

    // 3. Offhand shield roll (skip if Breacher TNT or 2-handed ranged mainhand)
    var hasPreOff = (preserve || role === 'breacher') && !mob.getItemBySlot(EquipmentSlot.OFFHAND).isEmpty()
    var mainIsGunOrTwoHanded = equippedMain && (equippedMain.indexOf('tacz:') === 0 || TWO_HANDED_RANGED.has(equippedMain))
    if (!hasPreOff && !mainIsGunOrTwoHanded && shieldChance > 0 && Math.random() < shieldChance) {
      var sId = pickRandom(getShieldPool(stage))
      if (sId && itemExists(sId)) {
        mob.setItemSlot(EquipmentSlot.OFFHAND, Item.of(sId, 1))
        mob.setDropChance(EquipmentSlot.OFFHAND, 0.0)
        equippedOff = sId
      }
    } else if (hasPreOff) {
      equippedOff = String(mob.getItemBySlot(EquipmentSlot.OFFHAND).id)
    }

    return {
      stage: stage,
      diff: diff,
      armor: equippedArmor,
      mainhand: equippedMain,
      offhand: equippedOff
    }
  }

  // Natural spawn hook for Standard Zombie Class outside encounters
  EntityEvents.spawned(function (event) {
    var ent = event.entity
    if (!ent || ent.level.clientSide || ent.isPlayer() || !(ent instanceof Mob)) return
    var typeId = String(ent.type)
    if (IA.isStandardZombieClass && !IA.isStandardZombieClass(typeId)) return
    if (ent.tags && (ent.tags.contains('ia_encounter_mob') || ent.tags.contains('ia_staged_gear'))) return

    IA.safeCall('01c_gear:naturalSpawn', function () {
      var level = ent.level
      var players = level.players
      var maxStage = 0
      var sumDiff = 0
      var count = 0
      var rSq = 128 * 128
      for (var i = 0; i < players.size(); i++) {
        var p = players.get(i)
        if (!p || p.isSpectator()) continue
        var dx = p.x - ent.x
        var dz = p.z - ent.z
        if ((dx * dx + dz * dz) <= rSq) {
          var pd = IA.getPlayerData ? IA.getPlayerData(p) : { stage: 0, diff: 0 }
          if (pd.stage > maxStage) maxStage = pd.stage
          sumDiff += pd.diff
          count++
        }
      }
      var meanDiff = count > 0 ? (sumDiff / count) : 0
      IA.applyStagedZombieGear(ent, {
        stage: maxStage,
        diff: meanDiff,
        isSiege: false,
        preservePreEquipped: false
      })
    })
  })
})()
