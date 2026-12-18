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
  try {
    GunItemBuilder = Java.loadClass('com.tacz.guns.api.item.builder.GunItemBuilder')
    AmmoItemBuilder = Java.loadClass('com.tacz.guns.api.item.builder.AmmoItemBuilder')
    AttachmentItemBuilder = Java.loadClass('com.tacz.guns.api.item.builder.AttachmentItemBuilder')
    FireMode = Java.loadClass('com.tacz.guns.api.item.gun.FireMode')
  } catch (e) {}

  function getLevelTime(lvl) {
    if (!lvl) return 0
    return Number(lvl.time != null ? lvl.time : lvl.server.tickCount)
  }

  IA.buildSpecItemStack = function (spec, countOverride) {
    if (!spec) return Item.of('minecraft:iron_ingot', 1)
    var cnt = Math.max(1, Math.floor(countOverride != null ? countOverride : (spec.count || 1)))
    try {
      if (spec.gunId && GunItemBuilder && FireMode) {
        var fm = FireMode.SEMI
        if (spec.fireMode === 'AUTO') fm = FireMode.AUTO
        else if (spec.fireMode === 'BURST') fm = FireMode.BURST
        var g = GunItemBuilder.create()
          .setId(ResourceLocation.parse(String(spec.gunId)))
          .setAmmoCount(15)
          .setAmmoInBarrel(true)
          .setFireMode(fm)
          .setCount(1)
          .build()
        if (g && !g.isEmpty()) return g
      }
      if (spec.ammoId && AmmoItemBuilder) {
        var a = AmmoItemBuilder.create()
          .setId(ResourceLocation.parse(String(spec.ammoId)))
          .setCount(cnt)
          .build()
        if (a && !a.isEmpty()) return a
      }
      if (spec.attachmentId && AttachmentItemBuilder) {
        var att = AttachmentItemBuilder.create()
          .setId(ResourceLocation.parse(String(spec.attachmentId)))
          .setCount(cnt)
          .build()
        if (att && !att.isEmpty()) return att
      }
    } catch (e) {
      IA.logError('02_loot:buildSpecItemStack', e)
    }
    return Item.of(String(spec.id || 'minecraft:iron_ingot'), cnt)
  }

  IA.specDisplayName = function (spec) {
    if (!spec) return 'Item'
    var pretty = IA.prettyItemName || function (s) { return String(s) }
    if (spec.gunId) return 'Gun: ' + pretty(spec.gunId)
    if (spec.ammoId) return 'Ammo: ' + pretty(spec.ammoId)
    if (spec.attachmentId) return 'Attachment: ' + pretty(spec.attachmentId)
    return pretty(spec.id)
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

  IA.rollScaledStageLoot = function (server, level, lootTableKey, posVec, player, totalM) {
    var lootTable = server.reloadableRegistries().getLootTable(lootTableKey)
    if (!lootTable || lootTable == LootTable.EMPTY) {
      return { stacks: [], baseStackables: 0, scaledStackables: 0, baseNonStack: 0, finalNonStack: 0, ok: false }
    }

    var builder = new LootParamsBuilder(level).withParameter(LootContextParams.ORIGIN, posVec)
    if (player) {
      builder.withLuck(player.getLuck())
      builder.withParameter(LootContextParams.THIS_ENTITY, player)
    }
    var params = builder.create(LootContextParamSets.CHEST)

    var M = Math.max(0.0, Number(totalM != null ? totalM : 1.0))
    var baseList = lootTable.getRandomItems(params)
    var stackableGroups = []
    var nonStackables = []
    var baseStackables = 0
    var baseNonStack = 0

    for (var i = 0; i < baseList.size(); i++) {
      var st = baseList.get(i)
      if (!st || st.isEmpty()) continue
      var maxSt = Math.max(1, st.getMaxStackSize())
      if (maxSt <= 1) {
        nonStackables.push(st.copy())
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
    if (M >= 1.0) {
      for (var nsi = 0; nsi < nonStackables.length; nsi++) {
        finalStacks.push(nonStackables[nsi])
        finalNonStack++
      }
      var extraFactor = M - 1.0
      var extraRolls = Math.floor(extraFactor) + (Math.random() < (extraFactor - Math.floor(extraFactor)) ? 1 : 0)
      for (var r = 0; r < extraRolls; r++) {
        var extraList = lootTable.getRandomItems(params)
        for (var ei = 0; ei < extraList.size(); ei++) {
          var est = extraList.get(ei)
          if (!est || est.isEmpty()) continue
          if (est.getMaxStackSize() <= 1) {
            finalStacks.push(est.copy())
            finalNonStack++
          }
        }
      }
    } else {
      for (var nsj = 0; nsj < nonStackables.length; nsj++) {
        if (Math.random() < M) {
          finalStacks.push(nonStackables[nsj])
          finalNonStack++
        }
      }
    }

    return {
      stacks: finalStacks,
      baseStackables: baseStackables,
      scaledStackables: scaledStackables,
      baseNonStack: baseNonStack,
      finalNonStack: finalNonStack,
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
    var tableId = 'archipelago:chests/stage_' + st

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
        for (var vi = 0; vi < vaultItems.length; vi++) {
          var vItem = vaultItems[vi]
          if (!vItem || !vItem.id || vItem.count <= 0) continue
          var rawV = Number(vItem.count) * totalM
          var amtV = Math.floor(rawV) + (Math.random() < (rawV - Math.floor(rawV)) ? 1 : 0)
          if (amtV > 0) {
            player.give(Item.of(vItem.id, amtV))
            deliveredStacks++
          }
        }
        player.tell('§6[War Vault Cash-Out] §eDelivered §f' + deliveredStacks + ' §ebanked stacks at §f' + totalM.toFixed(2) + 'x §7(M_vault ' + baseMult.toFixed(2) + 'x × Personal ' + mAll.toFixed(2) + 'x)!')
        return
      }

      var provider = ILootrInfoProvider.of(pos, player.level)
      if (!provider || !provider.canPlayerOpen(player)) return

      var savedData = LootrAPI.getData(provider)
      if (savedData != null && savedData.getInventory(player) != null) return

      entry.putString('openedBy', openedStr ? (openedStr + ',' + uuidStr) : uuidStr)
      chestsTag.put(key, entry)
      sdata.put('ia_loot_chests', chestsTag)

      if (Math.abs(totalM - 1.0) <= 0.001) return

      var lootTableKey = provider.getInfoLootTable()
      if (!lootTableKey) {
        lootTableKey = ResourceKey.create(Registries.LOOT_TABLE, ResourceLocation.parse('archipelago:chests/stage_' + stage))
      }

      var inv = LootrAPI.getInventory(provider, player, EmptyLootFiller.INSTANCE, null)
      if (!inv) return

      var rolled = IA.rollScaledStageLoot(player.server, player.level, lootTableKey, provider.getInfoVec(), player, totalM)
      if (rolled.ok) {
        var fillRes = IA.fillContainerWithScaledLoot(inv, rolled.stacks)
        try {
          CriteriaTriggers.GENERATE_LOOT.trigger(player, lootTableKey)
        } catch (ce) {}

        var overflowCount = fillRes.overflow.length
        if (overflowCount > 0) {
          var pInv = player.getInventory()
          for (var oi = 0; oi < overflowCount; oi++) {
            var ost = fillRes.overflow[oi]
            pInv.add(ost)
            if (!ost.isEmpty()) {
              player.drop(ost, false)
            }
          }
          player.inventoryMenu.broadcastChanges()
        }

        var modeLabel = isVault ? 'War Vault' : 'Supply Crate'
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
