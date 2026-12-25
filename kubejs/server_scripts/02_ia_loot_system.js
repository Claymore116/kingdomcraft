// priority: 850
// Industrial Archipelago — Stage Lootr Chests & Split Multiplier Economy

;(function () {
  var IA = global.IA
  var Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  var ChestBlock = Java.loadClass('net.minecraft.world.level.block.ChestBlock')
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  var CriteriaTriggers = Java.loadClass('net.minecraft.advancements.CriteriaTriggers')
  var DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
  var CustomData = Java.loadClass('net.minecraft.world.item.component.CustomData')
  var CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var LootTable = Java.loadClass('net.minecraft.world.level.storage.loot.LootTable')
  var LootParamsBuilder = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
  var LootContextParams = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams')
  var LootContextParamSets = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var LootrAPI = Java.loadClass('noobanidus.mods.lootr.common.api.LootrAPI')
  var ILootrInfoProvider = Java.loadClass('noobanidus.mods.lootr.common.api.data.ILootrInfoProvider')
  var EmptyLootFiller = Java.loadClass('noobanidus.mods.lootr.common.api.data.EmptyLootFiller')
  var hasTimedChests = false
  var timedChestsCheckedOnLoad = false

  var GunItemBuilder = null
  var AmmoItemBuilder = null
  var AttachmentItemBuilder = null
  var FireMode = null
  var TimelessAPI = null
  var IGun = null
  var Component = null
  var Style = null
  try {
    GunItemBuilder = Java.loadClass('com.tacz.guns.api.item.builder.GunItemBuilder')
    AmmoItemBuilder = Java.loadClass('com.tacz.guns.api.item.builder.AmmoItemBuilder')
    AttachmentItemBuilder = Java.loadClass('com.tacz.guns.api.item.builder.AttachmentItemBuilder')
    FireMode = Java.loadClass('com.tacz.guns.api.item.gun.FireMode')
    TimelessAPI = Java.loadClass('com.tacz.guns.api.TimelessAPI')
    IGun = Java.loadClass('com.tacz.guns.api.item.IGun')
  } catch (e) {}
  try {
    Component = Java.loadClass('net.minecraft.network.chat.Component')
    Style = Java.loadClass('net.minecraft.network.chat.Style')
  } catch (e) {}

  function prettyRawId(rawId) {
    var s = String(rawId || '')
    var raw = s.indexOf(':') !== -1 ? s.split(':')[1] : s
    return raw.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase() })
  }

  IA.unloadTaczGun = function (stack) {
    if (!stack || stack.isEmpty()) return false
    var item = stack.getItem()
    var id = String(BuiltInRegistries.ITEM.getKey(item))
    if (id !== 'tacz:modern_kinetic_gun') return false
    try {
      if (IGun && item instanceof IGun) {
        item.setCurrentAmmoCount(stack, 0)
        item.setBulletInBarrel(stack, false)
      }
    } catch (e) {}
    try {
      var cdPrev = stack.get(DataComponents.CUSTOM_DATA)
      var tag = cdPrev ? cdPrev.copyTag() : new CompoundTag()
      tag.putInt('GunCurrentAmmoCount', 0)
      tag.putBoolean('HasBulletInBarrel', false)
      stack.set(DataComponents.CUSTOM_DATA, CustomData.of(tag))
    } catch (e) {
      IA.logError('02_loot:unloadTaczGun', e)
    }
    return true
  }

  IA.getLocalizedStackNameComponent = function (stack) {
    if (!stack || stack.isEmpty()) return Component ? Component.literal('Item') : null
    var item = stack.getItem()
    var id = String(BuiltInRegistries.ITEM.getKey(item))
    try {
      var cd = stack.get(DataComponents.CUSTOM_DATA)
      if (cd && TimelessAPI && Component) {
        var tag = cd.copyTag()
        if (id === 'tacz:modern_kinetic_gun' && tag.contains('GunId')) {
          var gid = String(tag.getString('GunId'))
          var gOpt = TimelessAPI.getCommonGunIndex(ResourceLocation.parse(gid))
          if (gOpt && gOpt.isPresent()) {
            var gNameKey = String(gOpt.get().getPojo().getName() || '')
            if (gNameKey) return Component.translatable(gNameKey)
          }
          return Component.literal(prettyRawId(gid))
        }
        if (id === 'tacz:ammo' && tag.contains('AmmoId')) {
          var aid = String(tag.getString('AmmoId'))
          var aOpt = TimelessAPI.getCommonAmmoIndex(ResourceLocation.parse(aid))
          if (aOpt && aOpt.isPresent()) {
            var aNameKey = String(aOpt.get().getPojo().getName() || '')
            if (aNameKey) return Component.translatable(aNameKey)
          }
          return Component.literal(prettyRawId(aid))
        }
        if (id === 'tacz:attachment' && tag.contains('AttachmentId')) {
          var attId = String(tag.getString('AttachmentId'))
          var attOpt = TimelessAPI.getCommonAttachmentIndex(ResourceLocation.parse(attId))
          if (attOpt && attOpt.isPresent()) {
            var attNameKey = String(attOpt.get().getPojo().getName() || '')
            if (attNameKey) return Component.translatable(attNameKey)
          }
          return Component.literal(prettyRawId(attId))
        }
      }
      var itemName = item.getName(stack)
      if (itemName) return itemName.copy()
    } catch (e) {}
    try {
      return Component.literal(prettyRawId(id))
    } catch (e2) {
      return null
    }
  }

  IA.getSpecNameComponent = function (spec) {
    if (!spec) return Component ? Component.literal('Item') : null
    try {
      if (TimelessAPI && Component) {
        if (spec.gunId) {
          var gOpt = TimelessAPI.getCommonGunIndex(ResourceLocation.parse(String(spec.gunId)))
          if (gOpt && gOpt.isPresent()) {
            var gKey = String(gOpt.get().getPojo().getName() || '')
            if (gKey) return Component.translatable(gKey)
          }
          return Component.literal(prettyRawId(spec.gunId))
        }
        if (spec.ammoId) {
          var aOpt = TimelessAPI.getCommonAmmoIndex(ResourceLocation.parse(String(spec.ammoId)))
          if (aOpt && aOpt.isPresent()) {
            var aKey = String(aOpt.get().getPojo().getName() || '')
            if (aKey) return Component.translatable(aKey)
          }
          return Component.literal(prettyRawId(spec.ammoId))
        }
        if (spec.attachmentId) {
          var attOpt = TimelessAPI.getCommonAttachmentIndex(ResourceLocation.parse(String(spec.attachmentId)))
          if (attOpt && attOpt.isPresent()) {
            var attKey = String(attOpt.get().getPojo().getName() || '')
            if (attKey) return Component.translatable(attKey)
          }
          return Component.literal(prettyRawId(spec.attachmentId))
        }
      }
      if (spec.id) {
        var sample = Item.of(String(spec.id), 1)
        if (sample && !sample.isEmpty()) {
          var baseComp = sample.getItem().getName(sample)
          if (baseComp) return baseComp.copy()
        }
      }
    } catch (e) {}
    return Component ? Component.literal(IA.specDisplayName ? IA.specDisplayName(spec) : prettyRawId(spec.id)) : null
  }

  // Safe replacement for Inventory.add(ItemStack): vanilla silently deletes items
  // (setCount(0); return true) in Creative mode when the inventory is full.
  IA.insertIntoPlayerInventorySafe = function (player, stack) {
    if (!player || !stack || stack.isEmpty()) return 0
    var inv = player.getInventory()
    var invMax = Math.max(1, inv.getMaxStackSize())

    // Pass 1: merge into existing matching stacks in main inventory (slots 0..35)
    if (stack.isStackable()) {
      for (var i = 0; i < 36; i++) {
        var existing = inv.getItem(i)
        if (existing.isEmpty()) continue
        if (!ItemStack.isSameItemSameComponents(existing, stack)) continue
        var mergeCap = Math.min(invMax, existing.getMaxStackSize())
        var room = mergeCap - existing.getCount()
        if (room > 0) {
          var addAmt = Math.min(room, stack.getCount())
          existing.grow(addAmt)
          stack.shrink(addAmt)
          if (stack.isEmpty()) break
        }
      }
    }

    // Pass 2: place remainder into empty main inventory slots (slots 0..35)
    if (!stack.isEmpty()) {
      for (var j = 0; j < 36; j++) {
        if (!inv.getItem(j).isEmpty()) continue
        var slotCap = Math.min(invMax, stack.getMaxStackSize())
        var take = Math.min(slotCap, stack.getCount())
        inv.setItem(j, stack.split(take))
        if (stack.isEmpty()) break
      }
    }

    inv.setChanged()
    return stack.getCount()
  }

  function getLevelTime(lvl) {
    if (!lvl) return 0
    return Number(lvl.time != null ? lvl.time : lvl.server.tickCount)
  }

  IA.buildSpecItemStack = function (spec, countOverride) {
    if (!spec) return Item.of('minecraft:iron_ingot', 1)
    var cnt = Math.max(1, Math.floor(countOverride != null ? countOverride : (spec.count || 1)))
    var out = null
    try {
      if (spec.gunId && GunItemBuilder && FireMode) {
        var fm = FireMode.SEMI
        if (spec.fireMode === 'AUTO') fm = FireMode.AUTO
        else if (spec.fireMode === 'BURST') fm = FireMode.BURST
        var g = GunItemBuilder.create()
          .setId(ResourceLocation.parse(String(spec.gunId)))
          .setAmmoCount(0)
          .setAmmoInBarrel(false)
          .setFireMode(fm)
          .setCount(1)
          .build()
        if (g && !g.isEmpty()) out = g
      } else if (spec.ammoId && AmmoItemBuilder) {
        var a = AmmoItemBuilder.create()
          .setId(ResourceLocation.parse(String(spec.ammoId)))
          .setCount(cnt)
          .build()
        if (a && !a.isEmpty()) out = a
      } else if (spec.attachmentId && AttachmentItemBuilder) {
        var att = AttachmentItemBuilder.create()
          .setId(ResourceLocation.parse(String(spec.attachmentId)))
          .setCount(cnt)
          .build()
        if (att && !att.isEmpty()) out = att
      } else if (spec.throwableId) {
        var thr = Item.of('lrtactical:throwable', cnt)
        if (thr && !thr.isEmpty()) {
          var tTag = new CompoundTag()
          tTag.putString('ThrowableId', String(spec.throwableId))
          thr.set(DataComponents.CUSTOM_DATA, CustomData.of(tTag))
          out = thr
        }
      }
    } catch (e) {
      IA.logError('02_loot:buildSpecItemStack', e)
    }
    if (!out || out.isEmpty()) {
      out = Item.of(String(spec.id || 'minecraft:iron_ingot'), cnt)
    }
    if (out && !out.isEmpty()) {
      IA.unloadTaczGun(out)
    }
    if (spec.applySiegeAffix && IA.applySiegeAffixes && out && !out.isEmpty()) {
      IA.applySiegeAffixes(out, spec.stage || 1, true)
    }
    return out
  }

  IA.buildSpecItemStackWithAffix = function (spec, countOverride, isVault) {
    var st = IA.buildSpecItemStack(spec, countOverride)
    if (spec && spec.applySiegeAffix && IA.applySiegeAffixes && st && !st.isEmpty()) {
      IA.applySiegeAffixes(st, spec.stage || 1, isVault !== false)
    }
    return st
  }

  IA.specDisplayName = function (spec) {
    if (!spec) return 'Item'
    var pretty = IA.prettyItemName || function (s) { return String(s) }
    if (spec.gunId) return 'Gun: ' + pretty(spec.gunId)
    if (spec.ammoId) return 'Ammo: ' + pretty(spec.ammoId)
    if (spec.attachmentId) return 'Attachment: ' + pretty(spec.attachmentId)
    if (spec.throwableId) return 'Grenade: ' + pretty(spec.throwableId)
    return pretty(spec.id)
  }

  IA.getNonStackKey = function (stack) {
    if (!stack || stack.isEmpty()) return ''
    var id = String(BuiltInRegistries.ITEM.getKey(stack.getItem()))
    var extra = ''
    try {
      var cd = stack.get(DataComponents.CUSTOM_DATA)
      if (cd) {
        var tag = cd.copyTag()
        if (tag.contains('GunId')) extra += '|gun=' + String(tag.getString('GunId'))
        if (tag.contains('AttachmentId')) extra += '|att=' + String(tag.getString('AttachmentId'))
        if (tag.contains('AmmoId')) extra += '|ammo=' + String(tag.getString('AmmoId'))
        if (tag.contains('ThrowableId')) extra += '|thr=' + String(tag.getString('ThrowableId'))
      }
      var storedEnch = stack.get(DataComponents.STORED_ENCHANTMENTS)
      if (storedEnch && !storedEnch.isEmpty()) extra += '|sench=' + String(storedEnch)
      var ench = stack.get(DataComponents.ENCHANTMENTS)
      if (ench && !ench.isEmpty()) extra += '|ench=' + String(ench)
    } catch (e) {}
    return id + extra
  }

  // Exact Siege cross-stage preview distribution: 80% N, 15% N+1, 5% N+2 (clamped at 12)
  IA.rollSiegePreviewStage = function (baseStage) {
    var st = Math.max(1, Math.min(12, Math.floor(baseStage || 1)))
    if (st >= 12) return 12
    var r = Math.random()
    if (r < 0.05) return Math.min(12, st + 2)
    if (r < 0.20) return Math.min(12, st + 1)
    return st
  }

  function chestKey(dim, x, y, z) {
    return String(dim) + ':' + Math.floor(x) + ',' + Math.floor(y) + ',' + Math.floor(z)
  }

  function addScaledItemToList(list, sample, count, maxStack) {
    var rem = Math.floor(count)
    var cap = Math.max(1, maxStack || 64)
    while (rem > 0) {
      var take = Math.min(cap, rem)
      list.push(sample.copyWithCount(take))
      rem -= take
    }
  }

  IA.rollScaledStageLoot = function (server, level, lootTableKey, posVec, player, totalM, opts) {
    var lootTable = server.reloadableRegistries().getLootTable(lootTableKey)
    if (!lootTable || lootTable == LootTable.EMPTY) {
      return { stacks: [], baseStackables: 0, scaledStackables: 0, baseNonStack: 0, finalNonStack: 0, previewN1: 0, previewN2: 0, duplicateNonStackCount: 0, ok: false }
    }

    var builder = new LootParamsBuilder(level).withParameter(LootContextParams.ORIGIN, posVec)
    if (player) {
      builder.withLuck(player.getLuck())
      builder.withParameter(LootContextParams.THIS_ENTITY, player)
    }
    var params = builder.create(LootContextParamSets.CHEST)

    var locStr = String(lootTableKey.location())
    var isSiege = locStr.indexOf('archipelago:chests/siege_stage_') === 0 || !!(opts && opts.lootType === 'siege')
    var baseStage = 1
    if (isSiege) {
      var m = locStr.match(/siege_stage_(\d+)$/)
      baseStage = m ? Math.max(1, Math.min(12, parseInt(m[1], 10))) : 1
    } else {
      var m2 = locStr.match(/stage_(\d+)$/)
      baseStage = m2 ? Math.max(1, Math.min(12, parseInt(m2[1], 10))) : 1
    }

    function getTableForStage(st) {
      var safeSt = Math.max(1, Math.min(12, Math.floor(st || 1)))
      var prefix = isSiege ? 'archipelago:chests/siege_stage_' : 'archipelago:chests/stage_'
      var k = ResourceKey.create(Registries.LOOT_TABLE, ResourceLocation.parse(prefix + safeSt))
      var t = server.reloadableRegistries().getLootTable(k)
      return (t && t != LootTable.EMPTY) ? t : lootTable
    }

    function drawOneMatching(tbl, wantNonStack, seenMap, maxTries) {
      var tries = maxTries || 12
      var fallback = null
      for (var t = 0; t < tries; t++) {
        var list = tbl.getRandomItems(params)
        for (var li = 0; li < list.size(); li++) {
          var cand = list.get(li)
          if (!cand || cand.isEmpty()) continue
          var isNs = cand.getMaxStackSize() <= 1
          if (wantNonStack && isNs) {
            var k = IA.getNonStackKey(cand)
            if (!fallback) fallback = cand.copy()
            if (!seenMap[k]) {
              return { stack: cand.copy(), key: k, isDup: false }
            }
          } else if (!wantNonStack && !isNs) {
            return { stack: cand.copy(), key: '', isDup: false }
          }
        }
      }
      if (fallback) {
        return { stack: fallback, key: IA.getNonStackKey(fallback), isDup: true }
      }
      return null
    }

    var M = Math.max(0.0, Number(totalM != null ? totalM : 1.0))
    var baseList = lootTable.getRandomItems(params)
    var stackableGroups = []
    var nonStackables = []
    var seenNonStack = {}
    var baseStackables = 0
    var baseNonStack = 0
    var previewN1 = 0
    var previewN2 = 0
    var dupCount = 0

    for (var i = 0; i < baseList.size(); i++) {
      var st = baseList.get(i)
      if (!st || st.isEmpty()) continue
      var effStage = baseStage
      if (isSiege) {
        effStage = IA.rollSiegePreviewStage(baseStage)
        if (effStage === Math.min(12, baseStage + 2) && effStage > baseStage) previewN2++
        else if (effStage === Math.min(12, baseStage + 1) && effStage > baseStage) previewN1++
        if (effStage !== baseStage) {
          var wantNs = st.getMaxStackSize() <= 1
          var rep = drawOneMatching(getTableForStage(effStage), wantNs, seenNonStack, 12)
          if (rep && rep.stack) {
            st = rep.stack
          }
        }
      }

      var maxSt = Math.max(1, st.getMaxStackSize())
      if (maxSt <= 1) {
        var nsKey = IA.getNonStackKey(st)
        if (seenNonStack[nsKey]) {
          var reroll = drawOneMatching(getTableForStage(effStage), true, seenNonStack, 12)
          if (reroll && reroll.stack && !reroll.isDup) {
            st = reroll.stack
            nsKey = reroll.key
          } else {
            dupCount++
          }
        }
        seenNonStack[nsKey] = true
        nonStackables.push({ stack: st.copy(), stage: effStage })
        baseNonStack += st.getCount()
      } else {
        baseStackables += st.getCount()
        var merged = false
        for (var g = 0; g < stackableGroups.length; g++) {
          if (ItemStack.isSameItemSameComponents(stackableGroups[g].sample, st)) {
            stackableGroups[g].count += st.getCount()
            merged = true
            break
          }
        }
        if (!merged) {
          stackableGroups.push({
            sample: st.copyWithCount(1),
            maxStack: maxSt,
            count: st.getCount()
          })
        }
      }
    }

    var finalStacks = []
    var scaledStackables = 0
    for (var gi = 0; gi < stackableGroups.length; gi++) {
      var grp = stackableGroups[gi]
      var raw = grp.count * M
      var scaledCount = Math.floor(raw) + (Math.random() < (raw - Math.floor(raw)) ? 1 : 0)
      if (scaledCount > 0) {
        scaledStackables += scaledCount
        addScaledItemToList(finalStacks, grp.sample, scaledCount, grp.maxStack)
      }
    }

    var finalNonStack = 0
    var chosenNonStackEntries = []
    if (M >= 1.0) {
      for (var nsi = 0; nsi < nonStackables.length; nsi++) {
        chosenNonStackEntries.push(nonStackables[nsi])
      }
      var extraFactor = M - 1.0
      var extraRolls = Math.floor(extraFactor) + (Math.random() < (extraFactor - Math.floor(extraFactor)) ? 1 : 0)
      for (var r = 0; r < extraRolls; r++) {
        var rStage = isSiege ? IA.rollSiegePreviewStage(baseStage) : baseStage
        if (isSiege) {
          if (rStage === Math.min(12, baseStage + 2) && rStage > baseStage) previewN2++
          else if (rStage === Math.min(12, baseStage + 1) && rStage > baseStage) previewN1++
        }
        var rTable = getTableForStage(rStage)
        // Determine target number of extra non-stackables from this roll
        var targetCount = 0
        var probeList = rTable.getRandomItems(params)
        var uniqueThisRoll = []
        for (var ei = 0; ei < probeList.size(); ei++) {
          var est = probeList.get(ei)
          if (!est || est.isEmpty() || est.getMaxStackSize() > 1) continue
          targetCount++
          var eKey = IA.getNonStackKey(est)
          if (!seenNonStack[eKey]) {
            seenNonStack[eKey] = true
            uniqueThisRoll.push({ stack: est.copy(), stage: rStage })
          }
        }
        // Fill any slots that collided with already-seen non-stackables using distinct retries
        var need = Math.max(0, targetCount - uniqueThisRoll.length)
        for (var nd = 0; nd < need; nd++) {
          var pick = drawOneMatching(rTable, true, seenNonStack, 14)
          if (pick && pick.stack && !pick.isDup) {
            seenNonStack[pick.key] = true
            uniqueThisRoll.push({ stack: pick.stack, stage: rStage })
          } else if (isSiege && rStage !== baseStage) {
            var pickBase = drawOneMatching(lootTable, true, seenNonStack, 10)
            if (pickBase && pickBase.stack && !pickBase.isDup) {
              seenNonStack[pickBase.key] = true
              uniqueThisRoll.push({ stack: pickBase.stack, stage: baseStage })
            }
          }
        }
        for (var u = 0; u < uniqueThisRoll.length; u++) {
          chosenNonStackEntries.push(uniqueThisRoll[u])
        }
      }
    } else {
      for (var nsj = 0; nsj < nonStackables.length; nsj++) {
        if (Math.random() < M) {
          chosenNonStackEntries.push(nonStackables[nsj])
        }
      }
    }

    var applyAffix = isSiege && !(opts && opts.skipAffix) && IA.applySiegeAffixes
    for (var ce = 0; ce < chosenNonStackEntries.length; ce++) {
      var entryObj = chosenNonStackEntries[ce]
      if (IA.unloadTaczGun) IA.unloadTaczGun(entryObj.stack)
      if (applyAffix) {
        IA.applySiegeAffixes(entryObj.stack, entryObj.stage, !!(opts && opts.isVault), server)
      }
      finalStacks.push(entryObj.stack)
      finalNonStack++
    }

    return {
      stacks: finalStacks,
      baseStackables: baseStackables,
      scaledStackables: scaledStackables,
      baseNonStack: baseNonStack,
      finalNonStack: finalNonStack,
      previewN1: previewN1,
      previewN2: previewN2,
      duplicateNonStackCount: dupCount,
      ok: true
    }
  }

  IA.fillContainerWithScaledLoot = function (container, stacks) {
    var size = container.getContainerSize()
    var normalized = []
    var contMax = Math.max(1, container.getMaxStackSize())
    for (var i = 0; i < stacks.length; i++) {
      var st = stacks[i]
      if (!st || st.isEmpty()) continue
      var cap = Math.max(1, Math.min(contMax, st.getMaxStackSize()))
      if (st.getCount() <= cap) {
        normalized.push(st.copy())
      } else {
        addScaledItemToList(normalized, st.copyWithCount(1), st.getCount(), cap)
      }
    }

    var slots = []
    for (var s = 0; s < size; s++) slots.push(s)
    for (var k = slots.length - 1; k > 0; k--) {
      var j = Math.floor(Math.random() * (k + 1))
      var tmp = slots[k]
      slots[k] = slots[j]
      slots[j] = tmp
    }

    var placed = 0
    var overflow = []
    for (var idx = 0; idx < normalized.length; idx++) {
      if (idx < size) {
        container.setItem(slots[idx], normalized[idx])
        placed++
      } else {
        overflow.push(normalized[idx])
      }
    }
    container.setChanged()
    return { placed: placed, overflow: overflow }
  }

  IA.spawnLootrChest = function (level, x, y, z, stage, baseMult, isVault, label, extraOpts) {
    var st = Math.max(1, Math.min(12, Math.floor(stage || 1)))
    var cx = Math.floor(x)
    var cy = IA.clampY(y)
    var cz = Math.floor(z)
    var lootType = (extraOpts && extraOpts.lootType) ? String(extraOpts.lootType) : 'airdrop'
    var tableId = (extraOpts && extraOpts.tableId)
      ? String(extraOpts.tableId)
      : (lootType === 'siege' ? ('archipelago:chests/siege_stage_' + st) : ('archipelago:chests/stage_' + st))

    // Clear any existing Lootr chest block entity first so Lootr assigns a fresh tileId UUID
    var targetPos = new BlockPos(cx, cy, cz)
    var existingState = level.getBlockState(targetPos)
    if (existingState && String(existingState.block.id) === 'lootr:lootr_chest') {
      level.removeBlockEntity(targetPos)
      level.setBlock(targetPos, Blocks.AIR.defaultBlockState(), 2)
    }

    // Place Lootr chest directly and bind the stage LootTable on its block entity
    var lootrChestBlock = BuiltInRegistries.BLOCK.get(ResourceLocation.parse('lootr:lootr_chest'))
    if (lootrChestBlock && lootrChestBlock != Blocks.AIR) {
      level.setBlock(targetPos, lootrChestBlock.defaultBlockState(), 3)
      var be = level.getBlockEntity(targetPos)
      if (be && be.setLootTable) {
        var ltKey = ResourceKey.create(Registries.LOOT_TABLE, ResourceLocation.parse(tableId))
        be.setLootTable(ltKey)
        if (be.setLootTableSeed) be.setLootTableSeed(level.random.nextLong())
        be.setChanged()
      }
    } else {
      var cmd = 'execute in ' + String(level.dimension) + ' run setblock ' + cx + ' ' + cy + ' ' + cz + ' lootr:lootr_chest{LootTable:"' + tableId + '"} replace'
      level.server.runCommandSilent(cmd)
    }

    // Store multiplier metadata so each player gets their personal M_all scaling on first open
    var sdata = level.server.persistentData
    var chestsTag = sdata.getCompound('ia_loot_chests')
    var key = chestKey(level.dimension, cx, cy, cz)
    var entry = chestsTag.getCompound(key)
    entry.putString('dim', String(level.dimension))
    entry.putInt('x', cx)
    entry.putInt('y', cy)
    entry.putInt('z', cz)
    entry.putInt('stage', st)
    entry.putDouble('baseMult', Number(baseMult || 1.0))
    entry.putBoolean('isVault', !!isVault)
    entry.putString('lootType', lootType)
    entry.putString('table', tableId)
    entry.putString('label', String(label || ('Stage ' + st + ' Supply Crate')))
    entry.putString('openedBy', '')

    if (extraOpts && extraOpts.despawnTicks > 0) {
      entry.putLong('despawnAtGameTime', getLevelTime(level) + Math.floor(extraOpts.despawnTicks))
      hasTimedChests = true
    } else if (entry.contains('despawnAtGameTime')) {
      entry.remove('despawnAtGameTime')
    }

    if (extraOpts && extraOpts.playerPayouts) {
      entry.putBoolean('isVaultPayout', true)
      entry.putString('playerPayoutsJson', JSON.stringify(extraOpts.playerPayouts))
      if (entry.contains('vaultItemsJson')) entry.remove('vaultItemsJson')
    } else {
      entry.putBoolean('isVaultPayout', false)
      if (entry.contains('playerPayoutsJson')) entry.remove('playerPayoutsJson')
      if (extraOpts && extraOpts.vaultItems && extraOpts.vaultItems.length > 0) {
        entry.putString('vaultItemsJson', JSON.stringify(extraOpts.vaultItems))
      } else if (entry.contains('vaultItemsJson')) {
        entry.remove('vaultItemsJson')
      }
    }

    chestsTag.put(key, entry)
    sdata.put('ia_loot_chests', chestsTag)

    return { x: cx, y: cy, z: cz, stage: st, table: tableId, key: key }
  }

  IA.getVaultPayoutChestData = function (server, key) {
    if (!server || !key) return null
    var sdata = server.persistentData
    if (!sdata.contains('ia_loot_chests')) return null
    var chestsTag = sdata.getCompound('ia_loot_chests')
    if (!chestsTag.contains(key)) return null
    var entry = chestsTag.getCompound(key)
    if (!entry.getBoolean('isVaultPayout')) return null
    var payouts = {}
    try {
      if (entry.contains('playerPayoutsJson')) {
        payouts = JSON.parse(String(entry.getString('playerPayoutsJson'))) || {}
      }
    } catch (e) {
      IA.logError('02_loot:parsePlayerPayouts', e)
    }
    return {
      key: key,
      dim: String(entry.getString('dim')),
      x: entry.getInt('x'),
      y: entry.getInt('y'),
      z: entry.getInt('z'),
      despawnAtGameTime: entry.contains('despawnAtGameTime') ? entry.getLong('despawnAtGameTime') : 0,
      payouts: payouts
    }
  }

  IA.saveVaultPayoutChestData = function (server, key, payoutsObj) {
    if (!server || !key) return false
    var sdata = server.persistentData
    if (!sdata.contains('ia_loot_chests')) return false
    var chestsTag = sdata.getCompound('ia_loot_chests')
    if (!chestsTag.contains(key)) return false
    var entry = chestsTag.getCompound(key)
    entry.putString('playerPayoutsJson', JSON.stringify(payoutsObj || {}))
    chestsTag.put(key, entry)
    sdata.put('ia_loot_chests', chestsTag)
    return true
  }

  IA.removeTimedLootChest = function (server, key) {
    if (!server || !key) return false
    var sdata = server.persistentData
    if (!sdata.contains('ia_loot_chests')) return false
    var chestsTag = sdata.getCompound('ia_loot_chests')
    if (!chestsTag.contains(key)) return false
    var entry = chestsTag.getCompound(key)
    var dim = entry.contains('dim') ? String(entry.getString('dim')) : ''
    var x = entry.getInt('x')
    var y = entry.getInt('y')
    var z = entry.getInt('z')
    if (!dim && key.indexOf(':') !== -1) {
      var lastColon = key.lastIndexOf(':')
      dim = key.substring(0, lastColon)
      var coords = key.substring(lastColon + 1).split(',')
      if (coords.length === 3) {
        x = parseInt(coords[0], 10)
        y = parseInt(coords[1], 10)
        z = parseInt(coords[2], 10)
      }
    }
    var lvl = dim ? server.getLevel(dim) : null
    if (lvl) {
      var pos = new BlockPos(x, y, z)
      var st = lvl.getBlockState(pos)
      if (st && String(st.block.id) === 'lootr:lootr_chest') {
        lvl.removeBlockEntity(pos)
        lvl.setBlock(pos, Blocks.AIR.defaultBlockState(), 3)
      }
    }
    chestsTag.remove(key)
    sdata.put('ia_loot_chests', chestsTag)
    return true
  }

  ServerEvents.tick(function (event) {
    var server = event.server
    var now = server.tickCount
    if (now % 40 !== 0) return
    if (!hasTimedChests && timedChestsCheckedOnLoad) return

    IA.safeCall('02_loot:timedChestSweep', function () {
      timedChestsCheckedOnLoad = true
      var sdata = server.persistentData
      if (!sdata.contains('ia_loot_chests')) {
        hasTimedChests = false
        return
      }
      var chestsTag = sdata.getCompound('ia_loot_chests')
      var keys = []
      chestsTag.getAllKeys().forEach(function (k) { keys.push(String(k)) })

      var anyRemaining = false
      var expired = []
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i]
        var entry = chestsTag.getCompound(k)
        if (!entry.contains('despawnAtGameTime')) continue
        var despawnAt = entry.getLong('despawnAtGameTime')
        if (despawnAt <= 0) continue
        var dim = entry.contains('dim') ? String(entry.getString('dim')) : 'minecraft:overworld'
        var lvl = server.getLevel(dim)
        if (lvl && getLevelTime(lvl) >= despawnAt) {
          expired.push(k)
        } else {
          anyRemaining = true
        }
      }
      for (var j = 0; j < expired.length; j++) {
        IA.removeTimedLootChest(server, expired[j])
      }
      hasTimedChests = anyRemaining
    })
  })

  BlockEvents.rightClicked('lootr:lootr_chest', function (event) {
    var shouldCancel = false
    IA.safeCall('02_loot:rightClicked', function () {
      var player = event.player
      if (!player || player.level.clientSide) return
      var pos = event.block.pos
      var key = chestKey(player.level.dimension, pos.x, pos.y, pos.z)
      var sdata = player.server.persistentData
      if (!sdata.contains('ia_loot_chests')) return
      var chestsTag = sdata.getCompound('ia_loot_chests')
      if (!chestsTag.contains(key)) return

      var entry = chestsTag.getCompound(key)
      if (entry.getBoolean('isVaultPayout')) {
        shouldCancel = true
        if (String(event.hand) !== 'MAIN_HAND') return
        var data = IA.getVaultPayoutChestData(player.server, key)
        var uuidStrP = String(player.uuid)
        if (!data || !data.payouts || !data.payouts[uuidStrP]) {
          player.tell('§c[War Vault] §7You have no payout in this War Vault Chest (only team members present at the Fort when extraction finished receive a payout).')
          return
        }
        var pEntry = data.payouts[uuidStrP]
        if (!pEntry.stacks || pEntry.stacks.length === 0) {
          player.tell('§a[War Vault] §7You have already claimed all of your War Vault payout!')
          return
        }
        if (IA.openVaultPayoutMenu) {
          IA.openVaultPayoutMenu(player, key, 0)
        }
        return
      }

      if (String(event.hand) !== 'MAIN_HAND') return
      if (player.isShiftKeyDown() || player.isSpectator()) return
      if (ChestBlock.isChestBlockedAt(player.level, pos)) return

      var openedStr = String(entry.getString('openedBy'))
      var uuidStr = String(player.uuid)
      if (openedStr.indexOf(uuidStr) !== -1) return

      var stage = entry.getInt('stage')
      var baseMult = entry.getDouble('baseMult')
      var isVault = entry.getBoolean('isVault')
      var mAll = IA.getMAll(player)
      var totalM = baseMult * mAll

      if (entry.contains('vaultItemsJson')) {
        entry.putString('openedBy', openedStr ? (openedStr + ',' + uuidStr) : uuidStr)
        chestsTag.put(key, entry)
        sdata.put('ia_loot_chests', chestsTag)

        var vaultItems = []
        try {
          vaultItems = JSON.parse(String(entry.getString('vaultItemsJson')))
        } catch (e) {
          IA.logError('02_loot:parseVaultItems', e)
        }
        var deliveredStacks = 0
        var seenLegacyNs = {}
        for (var vi = 0; vi < vaultItems.length; vi++) {
          var vItem = vaultItems[vi]
          if (!vItem || !vItem.id || vItem.count <= 0) continue
          var sampleV = IA.buildSpecItemStack(vItem, 1)
          if (!sampleV || sampleV.isEmpty()) continue
          if (sampleV.getMaxStackSize() <= 1) {
            var lk = IA.getNonStackKey(sampleV)
            if (!seenLegacyNs[lk]) {
              seenLegacyNs[lk] = true
              if (IA.applySiegeAffixes) IA.applySiegeAffixes(sampleV, vItem.stage || stage, true, player.server)
              player.give(sampleV)
              deliveredStacks++
            }
          } else {
            var rawV = Number(vItem.count) * totalM
            var amtV = Math.floor(rawV) + (Math.random() < (rawV - Math.floor(rawV)) ? 1 : 0)
            if (amtV > 0) {
              player.give(IA.buildSpecItemStack(vItem, amtV))
              deliveredStacks++
            }
          }
        }
        player.tell('§6[War Vault Cash-Out] §eDelivered §f' + deliveredStacks + ' §ebanked stacks at §f' + totalM.toFixed(2) + 'x §7(M_vault ' + baseMult.toFixed(2) + 'x × Personal ' + mAll.toFixed(2) + 'x)!')
        return
      }

      var provider = ILootrInfoProvider.of(pos, player.level)
      if (!provider || !provider.canPlayerOpen(player)) return

      var savedData = LootrAPI.getData(provider)
      if (savedData != null && savedData.getInventory(player.getUUID()) != null) return

      entry.putString('openedBy', openedStr ? (openedStr + ',' + uuidStr) : uuidStr)
      chestsTag.put(key, entry)
      sdata.put('ia_loot_chests', chestsTag)

      var savedLootType = entry.contains('lootType') ? String(entry.getString('lootType')) : 'airdrop'
      var savedTable = entry.contains('table') ? String(entry.getString('table')) : ''
      var lootTableKey = provider.getInfoLootTable()
      if (!lootTableKey) {
        var fallbackTable = savedTable || (savedLootType === 'siege' ? ('archipelago:chests/siege_stage_' + stage) : ('archipelago:chests/stage_' + stage))
        lootTableKey = ResourceKey.create(Registries.LOOT_TABLE, ResourceLocation.parse(fallbackTable))
      }

      var inv = LootrAPI.getInventory(provider, player, EmptyLootFiller.INSTANCE, null)
      if (!inv) return

      var rolled = IA.rollScaledStageLoot(player.server, player.level, lootTableKey, provider.getInfoVec(), player, totalM, { lootType: savedLootType, isVault: isVault })
      if (rolled.ok) {
        var fillRes = IA.fillContainerWithScaledLoot(inv, rolled.stacks)
        try {
          CriteriaTriggers.GENERATE_LOOT.trigger(player, lootTableKey)
        } catch (ce) {}

        var overflowCount = fillRes.overflow.length
        if (overflowCount > 0) {
          for (var oi = 0; oi < overflowCount; oi++) {
            var ost = fillRes.overflow[oi]
            var remO = IA.insertIntoPlayerInventorySafe(player, ost)
            if (remO > 0 && !ost.isEmpty()) {
              player.drop(ost, false)
            }
          }
          player.inventoryMenu.broadcastChanges()
        }

        var modeLabel = isVault ? 'War Vault' : (savedLootType === 'siege' ? 'Siege Spoils' : 'Supply Crate')
        player.tell(
          '§6[' + modeLabel + '] §eStage §f' + stage + ' §eloot scaled to §f' + totalM.toFixed(2) +
          'x §7(Base ' + baseMult.toFixed(2) + 'x × Personal ' + mAll.toFixed(2) + 'x) — ' +
          fillRes.placed + ' stack(s) in chest' +
          (overflowCount > 0 ? (' §7(+' + overflowCount + ' overflow stack(s) to inventory)') : '') + '.'
        )
      }
    })
    if (shouldCancel) event.cancel()
  })
})()
