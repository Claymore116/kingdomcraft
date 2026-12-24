// priority: 840
// Industrial Archipelago — Siege Apothic Affixes & Gun Perks Engine
// Uses installed ApothicAttributes, ApothicEnchanting & Puffish Attributes on Siege Spoils & War Vault gear.

;(function () {
  var IA = global.IA
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
  var ItemAttributeModifiers = Java.loadClass('net.minecraft.world.item.component.ItemAttributeModifiers')
  var AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  var AttributeModifierOp = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  var EquipmentSlotGroup = Java.loadClass('net.minecraft.world.entity.EquipmentSlotGroup')
  var CustomData = Java.loadClass('net.minecraft.world.item.component.CustomData')
  var ItemLore = Java.loadClass('net.minecraft.world.item.component.ItemLore')
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var Style = Java.loadClass('net.minecraft.network.chat.Style')
  var ArmorItem = Java.loadClass('net.minecraft.world.item.ArmorItem')
  var ShieldItem = Java.loadClass('net.minecraft.world.item.ShieldItem')
  var SwordItem = Java.loadClass('net.minecraft.world.item.SwordItem')
  var AxeItem = Java.loadClass('net.minecraft.world.item.AxeItem')
  var CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var ArrayList = Java.loadClass('java.util.ArrayList')
  var ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  var LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')

  var RARITIES = {
    uncommon: { id: 'uncommon', label: 'Uncommon', color: '§a', affixCount: 1, scale: 1.00, enchantChance: 0.35, perkChance: 0.00 },
    rare:     { id: 'rare',     label: 'Rare',     color: '§9', affixCount: 2, scale: 1.25, enchantChance: 0.55, perkChance: 0.45 },
    epic:     { id: 'epic',     label: 'Epic',     color: '§5', affixCount: 3, scale: 1.55, enchantChance: 0.80, perkChance: 0.75 },
    mythic:   { id: 'mythic',   label: 'Mythic',   color: '§6', affixCount: 3, scale: 1.95, enchantChance: 1.00, perkChance: 1.00 }
  }

  var GUN_AFFIXES = [
    { attr: 'apothic_attributes:projectile_damage', op: 'ADD_MULTIPLIED_BASE', min: 0.06, max: 0.14, label: 'Projectile Damage', pct: true },
    { attr: 'puffish_attributes:ranged_damage',     op: 'ADD_MULTIPLIED_BASE', min: 0.05, max: 0.12, label: 'Ranged Damage', pct: true },
    { attr: 'apothic_attributes:armor_pierce',      op: 'ADD_VALUE',           min: 1.5,  max: 4.5,  label: 'Armor Pierce', pct: false },
    { attr: 'apothic_attributes:armor_shred',       op: 'ADD_VALUE',           min: 0.08, max: 0.22, label: 'Armor Shred', pct: true },
    { attr: 'apothic_attributes:prot_pierce',       op: 'ADD_VALUE',           min: 1.0,  max: 3.0,  label: 'Protection Pierce', pct: false },
    { attr: 'apothic_attributes:crit_chance',       op: 'ADD_VALUE',           min: 0.05, max: 0.14, label: 'Crit Chance', pct: true },
    { attr: 'apothic_attributes:crit_damage',       op: 'ADD_VALUE',           min: 0.12, max: 0.30, label: 'Crit Damage', pct: true },
    { attr: 'apothic_attributes:life_steal',        op: 'ADD_VALUE',           min: 0.02, max: 0.06, label: 'Life Steal', pct: true },
    { attr: 'apothic_attributes:current_hp_damage', op: 'ADD_VALUE',           min: 0.02, max: 0.05, label: 'Current HP Damage', pct: true }
  ]

  var GUN_PERKS = [
    { id: 'incendiary',   label: 'Incendiary Rounds',  desc: 'Ignites targets for 4s on hit' },
    { id: 'cryo_shock',   label: 'Cryo-Shock',         desc: 'Applies Slowness II (3s) on hit' },
    { id: 'executioner',  label: 'Executioner',        desc: '+25% bonus dmg vs foes <35% HP' },
    { id: 'shatterpoint', label: 'Shatterpoint',       desc: 'Applies Weakness I (4s) on hit' },
    { id: 'leech',        label: 'Leech Rounds',       desc: 'Restores 0.75 HP per hit (1s CD)' }
  ]

  var ARMOR_AFFIXES = [
    { attr: 'minecraft:generic.armor_toughness',      op: 'ADD_VALUE',           min: 0.5,  max: 2.0,  label: 'Armor Toughness', pct: false },
    { attr: 'minecraft:generic.max_health',           op: 'ADD_VALUE',           min: 1.0,  max: 3.0,  label: 'Max Health', pct: false },
    { attr: 'minecraft:generic.knockback_resistance', op: 'ADD_VALUE',           min: 0.04, max: 0.12, label: 'Knockback Resist', pct: true },
    { attr: 'apothic_attributes:dodge_chance',        op: 'ADD_VALUE',           min: 0.02, max: 0.07, label: 'Dodge Chance', pct: true },
    { attr: 'apothic_attributes:healing_received',    op: 'ADD_VALUE',           min: 0.05, max: 0.14, label: 'Healing Received', pct: true },
    { attr: 'apothic_attributes:overheal',            op: 'ADD_VALUE',           min: 0.04, max: 0.12, label: 'Overheal', pct: true },
    { attr: 'puffish_attributes:ranged_resistance',   op: 'ADD_MULTIPLIED_BASE', min: 0.04, max: 0.10, label: 'Ranged Resist', pct: true },
    { attr: 'puffish_attributes:sprinting_speed',     op: 'ADD_MULTIPLIED_BASE', min: 0.03, max: 0.08, label: 'Sprint Speed', pct: true },
    { attr: 'puffish_attributes:stealth',             op: 'ADD_MULTIPLIED_BASE', min: 0.05, max: 0.14, label: 'Stealth', pct: true },
    { attr: 'puffish_attributes:natural_regeneration',op: 'ADD_MULTIPLIED_BASE', min: 0.05, max: 0.15, label: 'Natural Regen', pct: true }
  ]

  var MELEE_AFFIXES = [
    { attr: 'minecraft:generic.attack_damage',      op: 'ADD_VALUE', min: 1.0,  max: 3.5,  label: 'Attack Damage', pct: false },
    { attr: 'apothic_attributes:crit_chance',       op: 'ADD_VALUE', min: 0.06, max: 0.16, label: 'Crit Chance', pct: true },
    { attr: 'apothic_attributes:crit_damage',       op: 'ADD_VALUE', min: 0.15, max: 0.35, label: 'Crit Damage', pct: true },
    { attr: 'apothic_attributes:armor_pierce',      op: 'ADD_VALUE', min: 1.5,  max: 4.5,  label: 'Armor Pierce', pct: false },
    { attr: 'apothic_attributes:armor_shred',       op: 'ADD_VALUE', min: 0.08, max: 0.22, label: 'Armor Shred', pct: true },
    { attr: 'apothic_attributes:life_steal',        op: 'ADD_VALUE', min: 0.03, max: 0.08, label: 'Life Steal', pct: true },
    { attr: 'apothic_attributes:current_hp_damage', op: 'ADD_VALUE', min: 0.02, max: 0.06, label: 'Current HP Damage', pct: true },
    { attr: 'apothic_attributes:fire_damage',       op: 'ADD_VALUE', min: 1.0,  max: 3.5,  label: 'Fire Damage', pct: false },
    { attr: 'apothic_attributes:cold_damage',       op: 'ADD_VALUE', min: 1.0,  max: 3.5,  label: 'Cold Damage', pct: false }
  ]

  var ARMOR_ENCHANTS = [
    { id: 'minecraft:protection', min: 2, max: 4 },
    { id: 'minecraft:unbreaking', min: 2, max: 3 },
    { id: 'minecraft:mending', min: 1, max: 1 },
    { id: 'apothic_enchanting:reflective_defenses', min: 1, max: 3 },
    { id: 'apothic_enchanting:life_mending', min: 1, max: 2 },
    { id: 'apothic_enchanting:icy_thorns', min: 1, max: 3 }
  ]

  var MELEE_ENCHANTS = [
    { id: 'minecraft:sharpness', min: 3, max: 5 },
    { id: 'minecraft:looting', min: 1, max: 3 },
    { id: 'minecraft:unbreaking', min: 2, max: 3 },
    { id: 'apothic_enchanting:berserkers_fury', min: 1, max: 3 },
    { id: 'apothic_enchanting:scavenger', min: 1, max: 2 },
    { id: 'apothic_enchanting:knowledge_of_the_ages', min: 1, max: 2 }
  ]

  var SHIELD_ENCHANTS = [
    { id: 'minecraft:unbreaking', min: 2, max: 3 },
    { id: 'minecraft:mending', min: 1, max: 1 },
    { id: 'apothic_enchanting:shield_bash', min: 1, max: 3 },
    { id: 'apothic_enchanting:reflective_defenses', min: 1, max: 2 }
  ]

  var leechCooldowns = {}
  var inPerkBonusDamage = false
  var cachedServer = null
  ServerEvents.loaded(function (e) { cachedServer = e.server })

  function rollRarity(stage, isVault) {
    var st = Math.max(1, Math.min(12, Math.floor(stage || 1)))
    var r = Math.random() - (isVault ? 0.15 : 0.0)
    if (st >= 8) {
      if (r < 0.22) return RARITIES.mythic
      if (r < 0.62) return RARITIES.epic
      return RARITIES.rare
    }
    if (st >= 4) {
      if (r < 0.08) return RARITIES.mythic
      if (r < 0.42) return RARITIES.epic
      return RARITIES.rare
    }
    if (r < 0.35) return RARITIES.rare
    return RARITIES.uncommon
  }

  function detectArchetype(stack) {
    if (!stack || stack.isEmpty()) return null
    if (stack.getMaxStackSize() > 1) return null
    var item = stack.getItem()
    var id = String(BuiltInRegistries.ITEM.getKey(item))

    if (id === 'tacz:modern_kinetic_gun') {
      return { kind: 'gun', slotGroup: EquipmentSlotGroup.MAINHAND, slotKey: 'mainhand' }
    }
    if (id.indexOf('tacz:attachment') === 0 || id.indexOf('sophisticatedbackpacks:') === 0 ||
        id.indexOf('tacz_turrets:') === 0 || id === 'minecraft:enchanted_book' || id === 'minecraft:book' ||
        id.indexOf('apothic_enchanting:') === 0 || id.indexOf('create_radar:') === 0 ||
        id.indexOf('let_it_walk:') === 0 || id.indexOf('numismatics:') === 0 ||
        id.indexOf('lrtactical:throwable') === 0) {
      return null
    }

    if (item instanceof ShieldItem || id === 'fracturepoint:fsb_shield' ||
        id.indexOf('_shield') !== -1 || id.indexOf('_targe') !== -1) {
      return { kind: 'shield', slotGroup: EquipmentSlotGroup.OFFHAND, slotKey: 'offhand' }
    }

    if (item instanceof ArmorItem) {
      var eqSlot = item.getEquipmentSlot()
      var sName = String(eqSlot.getName()).toLowerCase()
      var sg = EquipmentSlotGroup.CHEST
      if (sName === 'head') sg = EquipmentSlotGroup.HEAD
      else if (sName === 'chest') sg = EquipmentSlotGroup.CHEST
      else if (sName === 'legs') sg = EquipmentSlotGroup.LEGS
      else if (sName === 'feet') sg = EquipmentSlotGroup.FEET
      return { kind: 'armor', slotGroup: sg, slotKey: sName }
    }

    if (id.indexOf('packengine:fracturepoint_') === 0 || id.indexOf('celestech:') === 0 && id.indexOf('visor') !== -1) {
      if (id.indexOf('helmet') !== -1 || id.indexOf('goggles') !== -1 || id.indexOf('visor') !== -1 ||
          id.indexOf('nvg') !== -1 || id.indexOf('balaclava') !== -1 || id.indexOf('cap') !== -1 || id.indexOf('panama') !== -1) {
        return { kind: 'armor', slotGroup: EquipmentSlotGroup.HEAD, slotKey: 'head' }
      }
      if (id.indexOf('chestplate') !== -1 || id.indexOf('uniform') !== -1 || id.indexOf('vest') !== -1) {
        return { kind: 'armor', slotGroup: EquipmentSlotGroup.CHEST, slotKey: 'chest' }
      }
      if (id.indexOf('leggings') !== -1) {
        return { kind: 'armor', slotGroup: EquipmentSlotGroup.LEGS, slotKey: 'legs' }
      }
      if (id.indexOf('boots') !== -1) {
        return { kind: 'armor', slotGroup: EquipmentSlotGroup.FEET, slotKey: 'feet' }
      }
      return null
    }

    if (item instanceof SwordItem || item instanceof AxeItem ||
        id.indexOf('trydeas_meleez:') === 0 || id === 'fracturepoint:tagilla_molot' ||
        id === 'cataclysm:ancient_spear' || id === 'cataclysm:coral_spear' ||
        (id.indexOf('born_in_chaos_v1:') === 0 && (
          id.indexOf('sword') !== -1 || id.indexOf('blade') !== -1 || id.indexOf('axe') !== -1 ||
          id.indexOf('scythe') !== -1 || id.indexOf('mace') !== -1 || id.indexOf('cutlass') !== -1 ||
          id.indexOf('hammer') !== -1 || id.indexOf('dagger') !== -1
        ))) {
      return { kind: 'melee', slotGroup: EquipmentSlotGroup.MAINHAND, slotKey: 'mainhand' }
    }

    return null
  }

  function getAttrHolder(attrId) {
    try {
      var rl = ResourceLocation.parse(attrId)
      var opt = BuiltInRegistries.ATTRIBUTE.getHolder(rl)
      if (opt && opt.isPresent()) return opt.get()
    } catch (e) {}
    return null
  }

  function copyBaseModifiers(stack) {
    var builder = ItemAttributeModifiers.builder()
    try {
      var existing = stack.getOrDefault(DataComponents.ATTRIBUTE_MODIFIERS, ItemAttributeModifiers.EMPTY)
      if (existing && !existing.modifiers().isEmpty()) {
        existing.modifiers().forEach(function (entry) {
          builder.add(entry.attribute(), entry.modifier(), entry.slot())
        })
        return builder
      }
      var defaults = stack.getItem().getDefaultAttributeModifiers(stack)
      if (defaults && !defaults.modifiers().isEmpty()) {
        defaults.modifiers().forEach(function (entry) {
          builder.add(entry.attribute(), entry.modifier(), entry.slot())
        })
      }
    } catch (e) {}
    return builder
  }

  function pickDistinct(pool, count) {
    var copy = pool.slice()
    var out = []
    while (copy.length > 0 && out.length < count) {
      var idx = Math.floor(Math.random() * copy.length)
      out.push(copy.splice(idx, 1)[0])
    }
    return out
  }

  function applyBonusEnchant(server, stack, enchPool, rarity) {
    if (!server || !enchPool || enchPool.length === 0) return null
    if (Math.random() > rarity.enchantChance) return null
    try {
      var reg = server.registryAccess().registryOrThrow(Registries.ENCHANTMENT)
      var pick = enchPool[Math.floor(Math.random() * enchPool.length)]
      var holderOpt = reg.getHolder(ResourceLocation.parse(pick.id))
      if (!holderOpt || !holderOpt.isPresent()) return null
      var maxLvl = pick.max
      var minLvl = pick.min
      var lvl = minLvl + Math.floor(Math.random() * (maxLvl - minLvl + 1))
      if (rarity.id === 'mythic' && lvl < maxLvl) lvl = maxLvl
      stack.enchant(holderOpt.get(), lvl)
      var shortName = pick.id.split(':')[1].replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase() })
      return shortName + ' ' + lvl
    } catch (e) {
      return null
    }
  }

  function formatAffixVal(val, pct) {
    if (pct) return '+' + Math.round(val * 100) + '%'
    return '+' + (Math.round(val * 10) / 10).toFixed(1)
  }

  function getBaseDisplayName(stack) {
    try {
      var cd = stack.get(DataComponents.CUSTOM_DATA)
      if (cd) {
        var tag = cd.copyTag()
        if (tag.contains('GunId')) {
          var gid = String(tag.getString('GunId'))
          var raw = gid.indexOf(':') !== -1 ? gid.split(':')[1] : gid
          return raw.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase() })
        }
      }
      return String(stack.getHoverName().getString())
    } catch (e) {
      return 'Siege Gear'
    }
  }

  IA.applySiegeAffixes = function (stack, stage, isVault, serverOverride) {
    if (!stack || stack.isEmpty()) return false
    var arch = detectArchetype(stack)
    if (!arch) return false

    // Skip if already affixed
    try {
      var existingCd = stack.get(DataComponents.CUSTOM_DATA)
      if (existingCd && existingCd.copyTag().contains('IASiegeRarity')) {
        return false
      }
    } catch (e) {}

    var server = serverOverride || cachedServer
    var st = Math.max(1, Math.min(12, Math.floor(stage || 1)))
    var rarity = rollRarity(st, !!isVault)
    var stageScale = 0.85 + (st * 0.08)
    var valScale = rarity.scale * stageScale

    var pool = arch.kind === 'gun' ? GUN_AFFIXES : (arch.kind === 'melee' ? MELEE_AFFIXES : ARMOR_AFFIXES)
    var count = arch.kind === 'gun' ? Math.max(1, Math.min(2, rarity.affixCount)) : rarity.affixCount
    var picked = pickDistinct(pool, count)

    var modBuilder = copyBaseModifiers(stack)
    var loreLines = new ArrayList()
    loreLines.add(Component.literal(rarity.color + '★ ' + rarity.label + ' Siege ' + (arch.kind === 'gun' ? 'Weapon' : (arch.kind === 'melee' ? 'Blade' : (arch.kind === 'shield' ? 'Shield' : 'Armor'))) + ' §8[Stage ' + st + ']'))

    var addedCount = 0
    for (var i = 0; i < picked.length; i++) {
      var def = picked[i]
      var holder = getAttrHolder(def.attr)
      if (!holder) continue
      var rawVal = def.min + Math.random() * (def.max - def.min)
      var finalVal = Math.round(rawVal * valScale * 1000.0) / 1000.0
      if (def.pct) finalVal = Math.min(def.attr === 'apothic_attributes:crit_damage' ? 0.80 : 0.45, finalVal)
      var op = def.op === 'ADD_MULTIPLIED_BASE' ? AttributeModifierOp.ADD_MULTIPLIED_BASE : AttributeModifierOp.ADD_VALUE
      var modId = ResourceLocation.parse('archipelago:siege_affix_' + arch.slotKey + '_' + i)
      modBuilder.add(holder, new AttributeModifier(modId, finalVal, op), arch.slotGroup)
      loreLines.add(Component.literal('§7  • ' + rarity.color + formatAffixVal(finalVal, def.pct) + ' ' + def.label))
      addedCount++
    }

    if (addedCount > 0) {
      stack.set(DataComponents.ATTRIBUTE_MODIFIERS, modBuilder.build())
    }

    var perkId = ''
    if (arch.kind === 'gun' && Math.random() < rarity.perkChance) {
      var perk = GUN_PERKS[Math.floor(Math.random() * GUN_PERKS.length)]
      perkId = perk.id
      loreLines.add(Component.literal('§6  ◆ Perk: §e' + perk.label + ' §7— ' + perk.desc))
    }

    if (arch.kind === 'armor' || arch.kind === 'melee' || arch.kind === 'shield') {
      var enchPool = arch.kind === 'melee' ? MELEE_ENCHANTS : (arch.kind === 'shield' ? SHIELD_ENCHANTS : ARMOR_ENCHANTS)
      var eDesc = applyBonusEnchant(server, stack, enchPool, rarity)
      if (eDesc) {
        loreLines.add(Component.literal('§b  ✦ Bonus Enchant: §f' + eDesc))
      }
      if (rarity.id === 'mythic' && Math.random() < 0.65) {
        var eDesc2 = applyBonusEnchant(server, stack, enchPool, rarity)
        if (eDesc2 && eDesc2 !== eDesc) {
          loreLines.add(Component.literal('§b  ✦ Bonus Enchant: §f' + eDesc2))
        }
      }
    }

    // Merge metadata into CUSTOM_DATA without wiping GunId or other mod NBT
    try {
      var cdPrev = stack.get(DataComponents.CUSTOM_DATA)
      var tag = cdPrev ? cdPrev.copyTag() : new CompoundTag()
      tag.putString('IASiegeRarity', rarity.id)
      tag.putInt('IASiegeStage', st)
      if (perkId) tag.putString('IASiegePerk', perkId)
      stack.set(DataComponents.CUSTOM_DATA, CustomData.of(tag))
    } catch (e) {
      IA.logError('02b_affix:customData', e)
    }

    var baseName = getBaseDisplayName(stack)
    stack.set(DataComponents.CUSTOM_NAME, Component.literal(rarity.color + rarity.label + ' ' + baseName).setStyle(Style.EMPTY.withItalic(false)))
    stack.set(DataComponents.LORE, new ItemLore(loreLines))
    return true
  }

  // Lightweight Siege Gun Perk combat handler
  EntityEvents.afterHurt(function (event) {
    if (inPerkBonusDamage) return
    IA.safeCall('02b_affix:gunPerkHurt', function () {
      var src = event.source
      if (!src) return
      var atk = src.actual
      if (!(atk instanceof ServerPlayer)) return
      var target = event.entity
      if (!(target instanceof LivingEntity) || target === atk) return

      var hand = atk.mainHandItem
      if (!hand || hand.isEmpty()) return
      if (String(BuiltInRegistries.ITEM.getKey(hand.getItem())) !== 'tacz:modern_kinetic_gun') return

      var cd = hand.get(DataComponents.CUSTOM_DATA)
      if (!cd) return
      var tag = cd.copyTag()
      if (!tag.contains('IASiegePerk')) return
      var perk = String(tag.getString('IASiegePerk'))

      if (perk === 'incendiary') {
        target.setRemainingFireTicks(Math.max(target.getRemainingFireTicks(), 80))
      } else if (perk === 'cryo_shock') {
        target.potionEffects.add('minecraft:slowness', 60, 1, false, true)
      } else if (perk === 'shatterpoint') {
        target.potionEffects.add('minecraft:weakness', 80, 0, false, true)
      } else if (perk === 'executioner') {
        var maxHp = Math.max(1.0, target.getMaxHealth())
        var dmgAmt = Number(event.damage || 0)
        if ((target.getHealth() / maxHp) < 0.35 && dmgAmt > 0) {
          inPerkBonusDamage = true
          try {
            target.hurt(atk.damageSources().playerAttack(atk), dmgAmt * 0.25)
          } finally {
            inPerkBonusDamage = false
          }
        }
      } else if (perk === 'leech') {
        var uuid = String(atk.uuid)
        var now = atk.server.tickCount
        var last = leechCooldowns[uuid] || 0
        if (now - last >= 20) {
          leechCooldowns[uuid] = now
          atk.heal(0.75)
        }
      }
    })
  })
})()
