// priority: 740
// Industrial Archipelago — Chest-Style Frontier Fort Core Console & Paginated War Vault Viewer

;(function () {
  var IA = global.IA
  var ChestGuiMenu = Java.loadClass('com.archipelago.cavesfix.ChestGuiMenu')
  var Arrays = Java.loadClass('java.util.Arrays')
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  var DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
  var Style = Java.loadClass('net.minecraft.network.chat.Style')

  var abandonConfirm = {} // playerUuid -> { teamId, expireTick }

  function closePlayerMenu(sp) {
    if (!sp) return
    if (sp.closeMenu) sp.closeMenu()
    else if (sp.doCloseContainer) sp.doCloseContainer()
  }

  function btn(itemId, count, title, loreLines, glint) {
    var base = ChestGuiMenu.createItem(String(itemId), count || 1)
    var list = Arrays.asList(loreLines || [])
    return ChestGuiMenu.makeButton(base, String(title), list, !!glint)
  }

  function fillBorder(container, rows) {
    var pane = btn('minecraft:gray_stained_glass_pane', 1, ' ', [], false)
    var total = rows * 9
    for (var i = 0; i < total; i++) {
      var r = Math.floor(i / 9)
      var c = i % 9
      if (r === 0 || r === rows - 1 || c === 0 || c === 8) {
        container.setItem(i, pane.copy())
      }
    }
  }

  function prettyItemName(itemId) {
    var s = String(itemId)
    var parts = s.split(':')
    var raw = parts.length > 1 ? parts[1] : parts[0]
    return raw.replace(/_/g, ' ').replace(/\b\w/g, function (ch) { return ch.toUpperCase() })
  }

  function populateMainContainer(container, server, fort, viewerPlayer) {
    fillBorder(container, 6)

    var level = server.getLevel(fort.dim)
    var now = server.tickCount
    var gameTime = IA.getWorldGameTime ? IA.getWorldGameTime(server) : now
    var worldDay = level ? Math.floor(level.dayTime() / 24000) : 0
    var siege = IA.activeSieges[fort.teamId]
    var meta = IA.getTeamMeta ? IA.getTeamMeta(fort.teamId) : null
    var mVault = IA.getMVault(server, fort.teamId)
    var mAll = viewerPlayer ? IA.getMAll(viewerPlayer) : 1.0
    var tier = IA.getFactoryTier(fort.wins || 0)
    var nextTier = IA.getNextFactoryTier(fort.wins || 0)
    var vaultItems = fort.vaultItems || []
    var totalVaultQty = 0
    for (var vi = 0; vi < vaultItems.length; vi++) totalVaultQty += (vaultItems[vi].count || 0)

    var statusText = '§aPeacetime'
    if (siege && siege.phase === 'telegraph') statusText = '§eDawn Telegraph'
    else if (siege && siege.phase === 'active') statusText = '§cACTIVE SIEGE'
    else if (fort.occupied) statusText = '§4OCCUPIED BY GARRISON'
    else if (fort.cashoutEndTick && fort.cashoutEndTick > gameTime) statusText = '§6War Vault Extracting'
    else if (fort.decommissionEndDay > 0) statusText = '§eDecommissioning'

    var integ = siege && siege.coreIntegrity != null ? siege.coreIntegrity : 100
    var biomeStr = 'unknown'
    if (level) {
      try {
        var bOpt = level.getBiome(new BlockPos(fort.x, fort.y, fort.z)).unwrapKey()
        if (bOpt.isPresent()) biomeStr = String(bOpt.get().location())
      } catch (e) {}
    }

    // Slot 4: Fort Core Status
    var coreLore = [
      '§7Status: ' + statusText,
      '§7Core Integrity: §f' + Math.max(0, integ) + '%',
      '§7Location: §f' + fort.x + ', ' + fort.y + ', ' + fort.z + ' §8(7x7 claim: 3x3 buildable)',
      '§7Biome: §b' + biomeStr,
      '§7Fort Wins: §a' + (fort.wins || 0) + ' §7| Pending Siege: §f' + (fort.pendingSiege ? 'Yes' : 'No'),
      '§7World Day: §f' + worldDay + (meta && meta.nextSiegeDay > 0 ? (' §7| Next Siege: §eDay ' + meta.nextSiegeDay) : '')
    ]
    if (siege && siege.objectives) {
      var oKeys4 = Object.keys(siege.objectives)
      if (oKeys4.length > 0) {
        coreLore.push('§cActive Objectives: §f' + oKeys4.length)
        for (var oi4 = 0; oi4 < oKeys4.length && oi4 < 3; oi4++) {
          var ob4 = siege.objectives[oKeys4[oi4]]
          coreLore.push('§8- §e' + ob4.type.toUpperCase() + ' §f(' + ob4.x + ', ' + ob4.z + ')')
        }
      }
    }
    container.setItem(4, btn('minecraft:beacon', 1, '§6§lFrontier Fort Core', coreLore, !!siege))

    // Slot 11: OPAC Factory Tier
    var tierLore = [
      '§7Unlocked Chunks: §b' + tier.chunks,
      '§7Online Forceloads: §b' + (meta && meta.forceloadsSuspended ? '§c0 (SUSPENDED)' : tier.forceloads),
      '§7Factory Cores: §b' + tier.cores
    ]
    if (meta && meta.forceloadsSuspended) {
      tierLore.push('§cForceloads SUSPENDED while Fort is Occupied!')
    }
    if (nextTier) {
      tierLore.push('§8Next Tier (' + nextTier.wins + ' wins): §7' + nextTier.chunks + ' chunks, ' + nextTier.forceloads + ' forceloads, ' + nextTier.cores + ' cores')
    } else {
      tierLore.push('§aMaximum Factory Sanctuary Tier Reached!')
    }
    container.setItem(11, btn('minecraft:iron_block', 1, '§bFactory Sanctuary Tier', tierLore, false))

    // Slot 13: War Vault Storage Viewer (CLICKABLE)
    var projMult = mVault * mAll
    container.setItem(13, btn('minecraft:ender_chest', 1, '§d§lWar Vault Storage', [
      '§7Stored Stacks: §f' + vaultItems.length + ' §7(' + totalVaultQty + ' total items)',
      '§7Banked Siege Rides: §f' + (fort.vaultRides || 0),
      '§7Team M_vault: §e' + mVault.toFixed(2) + 'x',
      '§7Your Personal M_all: §e' + mAll.toFixed(2) + 'x',
      '§7Projected Payout Mult: §a' + projMult.toFixed(2) + 'x',
      '§e» Click to inspect all stored loot!'
    ], vaultItems.length > 0))

    // Slot 15: War Vault Cash-Out (CLICKABLE)
    var cashLore = []
    if (siege) {
      cashLore = ['§cLocked during active Telegraph / Siege!']
    } else if (fort.cashoutEndTick && fort.cashoutEndTick > gameTime) {
      var secLeft = Math.ceil((fort.cashoutEndTick - gameTime) / 20)
      cashLore = [
        '§6Smoke-flare extraction in progress!',
        '§7Time remaining: §f' + secLeft + 's',
        '§7Spawns Lootr War Vault Chest at Core when done.'
      ]
    } else if (vaultItems.length === 0 && mVault <= 1.0) {
      cashLore = [
        '§7War Vault is currently empty.',
        '§7Win Fort Sieges to bank 60% of spoils here!'
      ]
    } else {
      cashLore = [
        '§7Starts a §f3-minute §7extraction flare:',
        '§7- Broadcasts Fort coords to §ceveryone',
        '§7- Fires fireworks 50b above Fort every 5s',
        '§7- Team must stay in Fort §f3x3 claimed chunks',
        '§7Resets Team M_vault to §f1.00x §7on completion.',
        '§e» Click to ignite extraction flare!'
      ]
    }
    container.setItem(15, btn('minecraft:firework_rocket', 1, '§6War Vault Cash-Out', cashLore, fort.cashoutEndTick > gameTime))

    // Slot 20: Fort Auto-Restoration (plus legacy Salvage Vault access if old items exist)
    var damagedCount = fort.damagedBlocks ? Object.keys(fort.damagedBlocks).length : 0
    var salvageItems = fort.salvageItems || []
    var totalSalvageQty = 0
    for (var sv = 0; sv < salvageItems.length; sv++) totalSalvageQty += (salvageItems[sv].count || 0)
    var salvageLore = [
      '§7Queued Rebuild Blocks: §f' + damagedCount,
      '§7Broken Fort blocks auto-restore back',
      '§7into the world on Siege Victory.'
    ]
    if (salvageItems.length > 0) {
      salvageLore.push('§8Legacy Salvage Vault: §f' + totalSalvageQty + ' §8block(s)')
      if (!siege) salvageLore.push('§e» Click to claim legacy salvaged blocks!')
      else salvageLore.push('§cLegacy claim locked during siege.')
    } else if (damagedCount === 0) {
      salvageLore.push('§aFort structure intact.')
    }
    container.setItem(20, btn('minecraft:barrel', 1, '§e§lFort Auto-Restoration', salvageLore, damagedCount > 0 || (!siege && salvageItems.length > 0)))

    // Slot 22: Solo Siege Opt-In Toggle (CLICKABLE)
    var soloOn = !!IA.soloOptIn[fort.teamId]
    container.setItem(22, btn(soloOn ? 'minecraft:lime_dye' : 'minecraft:gray_dye', 1, '§aSolo Siege Opt-In: ' + (soloOn ? '§aENABLED' : '§7DISABLED'), [
      '§7Allows Base Sieges to trigger with §f1 §7teammate online',
      '§7at §f60% §7wave density.',
      '§e» Click to toggle!'
    ], soloOn))

    // Slot 24: Garrison Status
    var garLore = []
    if (fort.occupied) {
      var occDaysLeft = fort.occupationExpireDay > worldDay ? (fort.occupationExpireDay - worldDay) : 0
      garLore.push('§4Garrison Captain & Squad occupy your Fort!')
      garLore.push('§7Occupation expires in: §f' + occDaysLeft + ' §7day(s)')
      garLore.push('§7Kill the Garrison Captain to liberate your Fort Core!')
    } else {
      garLore.push('§aNo hostile occupation active.')
    }
    container.setItem(24, btn(fort.occupied ? 'minecraft:iron_sword' : 'minecraft:shield', 1, fort.occupied ? '§4Fort Occupied!' : '§aGarrison Status: Clear', garLore, !!fort.occupied))

    // Slot 30: 2-Day Decommission (CLICKABLE)
    var decLore = []
    if (siege) {
      decLore = ['§cLocked during active Dawn Telegraph / Siege!']
    } else if (fort.decommissionEndDay > 0) {
      var remDays = Math.max(0, fort.decommissionEndDay - worldDay)
      decLore = [
        '§eDecommission Timer Active!',
        remDays === 0 ? '§aReady! Left-click to recover Fort Core.' : ('§7Days remaining: §f' + remDays),
        '§e» Left-Click: Check / Recover Core',
        '§7» Right-Click: Cancel Decommission'
      ]
    } else {
      decLore = [
        '§7Safely pack up this Fort Core after a',
        '§f2-day §7decommission timer (preserves Wins).',
        '§e» Left-Click to start 2-day timer!'
      ]
    }
    container.setItem(30, btn('minecraft:clock', 1, '§e2-Day Decommission', decLore, fort.decommissionEndDay > 0))

    // Slot 32: Force-Abandon Fort (CLICKABLE with 2-click safety confirm)
    var armed = viewerPlayer && abandonConfirm[String(viewerPlayer.uuid)] && abandonConfirm[String(viewerPlayer.uuid)].teamId === fort.teamId && abandonConfirm[String(viewerPlayer.uuid)].expireTick > now
    container.setItem(32, btn('minecraft:tnt', 1, armed ? '§c§lCONFIRM FORCE-ABANDON?' : '§cForce-Abandon Fort', armed ? [
      '§c§lWARNING: Click again within 10s to confirm!',
      '§7Wipes War Vault, drops M_all -0.25x,',
      '§7and destroys Fort Core immediately!'
    ] : [
      '§7Emergency teardown with §cDefeat Penalty§7:',
      '§7Wipes War Vault, drops M_all -0.25x, 3-day cooldown.',
      '§c» Click to arm confirmation.'
    ], !!armed))

    // Slot 40: Siege & Biome Telemetry
    var teleLore = ['§7Center: §f' + fort.x + ', ' + fort.y + ', ' + fort.z]
    if (viewerPlayer) {
      var pd = IA.getPlayerData(viewerPlayer)
      var stInfo = IA.STAGES[pd.stage] || { name: 'Unknown' }
      var mDiff = IA.getMDiff(pd.diff, pd.stage)
      var elig = IA.getEligibleEncounters(viewerPlayer, false)
      teleLore.push('§7Your Stage: §f' + pd.stage + ' (' + stInfo.name + ')')
      teleLore.push('§7Difficulty: §f' + pd.diff.toFixed(1) + ' §7| §7M_diff: §f' + mDiff.toFixed(2) + 'x')
      teleLore.push('§7Eligible Biome Encounters: §f' + elig.length)
      if (elig.length > 0) {
        var preview = elig.slice(0, 3).map(function (e) { return e.name }).join(', ')
        teleLore.push('§8Sample: ' + preview + (elig.length > 3 ? '...' : ''))
      }
    }
    if (siege && siege.objectives) {
      var oKeys40 = Object.keys(siege.objectives)
      if (oKeys40.length > 0) {
        teleLore.push('§cSally-Out Objectives: §f' + oKeys40.length)
        for (var oi40 = 0; oi40 < oKeys40.length && oi40 < 4; oi40++) {
          var ob40 = siege.objectives[oKeys40[oi40]]
          teleLore.push('§8- §e' + ob40.type.toUpperCase() + ' §7@ §f' + ob40.x + ', ' + ob40.z)
        }
      }
    }
    container.setItem(40, btn('minecraft:compass', 1, '§bSiege & Biome Telemetry', teleLore, false))

    // Slot 49: Close
    container.setItem(49, btn('minecraft:barrier', 1, '§cClose Console', ['§7Click to close.'], false))

    // Slot 53: OP QA Shortcut
    if (viewerPlayer && viewerPlayer.hasPermissions(2)) {
      container.setItem(53, btn('minecraft:command_block', 1, '§d[OP] Quick QA Tools', [
        '§e» Left-Click: Bank sample War Vault loot',
        '§c» Right-Click: Trigger Dawn Telegraph'
      ], true))
    }
  }

  function populateVaultContainer(container, server, fort, viewerPlayer, page) {
    var items = fort.vaultItems || []
    var perPage = 45
    var totalPages = Math.max(1, Math.ceil(items.length / perPage))
    var curPage = Math.max(0, Math.min(totalPages - 1, page || 0))
    var startIdx = curPage * perPage

    var mVault = IA.getMVault(server, fort.teamId)
    var mAll = viewerPlayer ? IA.getMAll(viewerPlayer) : 1.0
    var totalM = mVault * mAll

    if (items.length === 0) {
      container.setItem(22, btn('minecraft:chest', 1, '§7War Vault Empty', [
        '§7No banked loot stored yet.',
        '§7Win Fort Sieges to bank 60% of spoils here!'
      ], false))
    } else {
      for (var slot = 0; slot < perPage; slot++) {
        var idx = startIdx + slot
        if (idx >= items.length) break
        var entry = items[idx]
        var est = Math.round((entry.count || 1) * totalM)
        var dispName = IA.specDisplayName ? IA.specDisplayName(entry) : prettyItemName(entry.id)
        var baseStack = IA.buildSpecItemStack ? IA.buildSpecItemStack(entry, Math.max(1, Math.min(64, entry.count || 1))) : ChestGuiMenu.createItem(String(entry.id), Math.max(1, Math.min(64, entry.count || 1)))
        var btnStack = ChestGuiMenu.makeButton(baseStack, null, Arrays.asList([
          '§7Stored Base: §fx' + entry.count,
          '§7Banked Stage: §bStage ' + (entry.stage || 1),
          '§7Team M_vault: §e' + mVault.toFixed(2) + 'x §7| Your M_all: §e' + mAll.toFixed(2) + 'x',
          '§7Projected Payout: §a~x' + est
        ]), false)
        var specNameComp = IA.getSpecNameComponent ? IA.getSpecNameComponent(entry) : null
        if (specNameComp) {
          btnStack.set(DataComponents.CUSTOM_NAME, specNameComp.copy().setStyle(Style.EMPTY.withItalic(false)).withColor(0xFFFFFF))
        }
        container.setItem(slot, btnStack)
      }
    }

    var footer = btn('minecraft:gray_stained_glass_pane', 1, ' ', [], false)
    for (var f = 45; f < 54; f++) container.setItem(f, footer.copy())

    container.setItem(45, btn('minecraft:arrow', 1, curPage > 0 ? '§ePrevious Page' : '§8First Page', ['§7Page ' + (curPage + 1) + ' / ' + totalPages], false))
    container.setItem(48, btn('minecraft:oak_door', 1, '§bBack to Fort Core', ['§7Return to main Fort Console.'], false))
    container.setItem(49, btn('minecraft:gold_block', 1, '§6War Vault Summary & Cash-Out', [
      '§7Stored Stacks: §f' + items.length,
      '§7Banked Rides: §f' + (fort.vaultRides || 0),
      '§7Projected Mult: §a' + totalM.toFixed(2) + 'x',
      '§e» Click to start 3-min Cash-Out!'
    ], items.length > 0))
    container.setItem(53, btn('minecraft:arrow', 1, curPage + 1 < totalPages ? '§eNext Page' : '§8Last Page', ['§7Page ' + (curPage + 1) + ' / ' + totalPages], false))
  }

  IA.openFortVaultMenu = function (player, fort, page) {
    IA.safeCall('04b_menu:openVault', function () {
      var server = player.server
      var items = fort.vaultItems || []
      var totalPages = Math.max(1, Math.ceil(items.length / 45))
      var curPage = Math.max(0, Math.min(totalPages - 1, page || 0))
      var container = ChestGuiMenu.createContainer(54)
      populateVaultContainer(container, server, fort, player, curPage)

      ChestGuiMenu.open(player, 'War Vault Storage (' + (curPage + 1) + '/' + totalPages + ')', 6, container, function (sp, slot, button, clickType, cont, menu) {
        IA.safeCall('04b_menu:vaultClick', function () {
          if (slot === 45 && curPage > 0) {
            IA.openFortVaultMenu(sp, fort, curPage - 1)
          } else if (slot === 53 && curPage + 1 < totalPages) {
            IA.openFortVaultMenu(sp, fort, curPage + 1)
          } else if (slot === 48) {
            IA.openFortCoreMenu(sp, fort)
          } else if (slot === 49) {
            closePlayerMenu(sp)
            IA.cashOutWarVault(server, sp, fort)
          }
        })
      }, null)
    })
  }

  IA.openFortCoreMenu = function (player, fort) {
    IA.safeCall('04b_menu:openMain', function () {
      if (fort && (fort.occupied || (IA.pendingGarrisons && IA.pendingGarrisons[fort.teamId]))) {
        player.tell('§4[FORT OCCUPIED] §cFort Core is locked until the occupying Garrison is defeated.')
        return
      }
      var server = player.server
      var container = ChestGuiMenu.createContainer(54)
      populateMainContainer(container, server, fort, player)

      ChestGuiMenu.open(player, 'Frontier Fort Core', 6, container, function (sp, slot, button, clickType, cont, menu) {
        IA.safeCall('04b_menu:mainClick', function () {
          if (slot === 13) {
            IA.openFortVaultMenu(sp, fort, 0)
            return
          }
          if (slot === 15) {
            IA.cashOutWarVault(server, sp, fort)
            populateMainContainer(cont, server, fort, sp)
            return
          }
          if (slot === 20) {
            if (!fort.salvageItems || fort.salvageItems.length === 0) {
              var dmgCnt = fort.damagedBlocks ? Object.keys(fort.damagedBlocks).length : 0
              sp.tell('§e[Fort Auto-Restoration] §7' + dmgCnt + ' damaged block(s) queued to rebuild automatically on Siege Victory.')
              return
            }
            if (IA.activeSieges[fort.teamId]) {
              sp.tell('§c[Block Salvage Vault] §7Locked during active Telegraph / Siege! Collect broken blocks after the siege.')
              return
            }
            IA.openFortSalvageMenu(sp, fort, 0)
            return
          }
          if (slot === 22) {
            IA.soloOptIn[fort.teamId] = !IA.soloOptIn[fort.teamId]
            fort.soloOptIn = !!IA.soloOptIn[fort.teamId]
            IA.saveFort(server, fort)
            sp.tell('§e[Frontier Fort] §7Solo Siege Opt-In: §f' + (fort.soloOptIn ? 'ENABLED (60% waves)' : 'DISABLED'))
            populateMainContainer(cont, server, fort, sp)
            return
          }
          if (slot === 30) {
            IA.toggleDecommission(server, sp, fort, button === 1)
            if (IA.forts[fort.teamId]) {
              populateMainContainer(cont, server, fort, sp)
            } else {
              closePlayerMenu(sp)
            }
            return
          }
          if (slot === 32) {
            var now = server.tickCount
            var uid = String(sp.uuid)
            var prev = abandonConfirm[uid]
            if (prev && prev.teamId === fort.teamId && prev.expireTick > now) {
              delete abandonConfirm[uid]
              closePlayerMenu(sp)
              IA.forceAbandonFort(server, sp, fort)
            } else {
              abandonConfirm[uid] = { teamId: fort.teamId, expireTick: now + 200 }
              sp.tell('§c[Frontier Fort] §7Force-Abandon armed! Click again within 10s to confirm.')
              populateMainContainer(cont, server, fort, sp)
            }
            return
          }
          if (slot === 49) {
            closePlayerMenu(sp)
            return
          }
          if (slot === 53 && sp.hasPermissions(2)) {
            if (button === 1) {
              IA.triggerSiegeTelegraph(server, fort.teamId)
            } else {
              var st = Math.max(1, IA.getPlayerData(sp).stage)
              var added = IA.rollWarVaultBank(server, fort, st, 1.0)
              IA.setMVault(server, fort.teamId, IA.getMVault(server, fort.teamId) + 0.20)
              sp.tell('§d[QA] §eBanked +' + added + ' Stage ' + st + ' items into War Vault.')
            }
            populateMainContainer(cont, server, fort, sp)
          }
        })
      }, null)
    })
  }

  function allPayoutsEmpty(payoutsObj) {
    if (!payoutsObj) return true
    var uKeys = Object.keys(payoutsObj)
    for (var i = 0; i < uKeys.length; i++) {
      var pe = payoutsObj[uKeys[i]]
      if (pe && pe.stacks && pe.stacks.length > 0) return false
    }
    return true
  }

  function populateVaultPayoutContainer(container, server, data, viewerPlayer, page) {
    var uuidStr = String(viewerPlayer.uuid)
    var pEntry = (data && data.payouts && data.payouts[uuidStr]) ? data.payouts[uuidStr] : { stacks: [], mult: 1.0, baseMult: 1.0, mAll: 1.0 }
    var stacks = pEntry.stacks || []
    var perPage = 45
    var totalPages = Math.max(1, Math.ceil(stacks.length / perPage))
    var curPage = Math.max(0, Math.min(totalPages - 1, page || 0))
    var startIdx = curPage * perPage

    var totalQty = 0
    for (var qi = 0; qi < stacks.length; qi++) totalQty += (stacks[qi].count || 0)

    if (stacks.length === 0) {
      container.setItem(22, btn('minecraft:chest', 1, '§aAll Payout Items Claimed!', [
        '§7Your War Vault payout is empty.'
      ], false))
    } else {
      for (var slot = 0; slot < perPage; slot++) {
        var idx = startIdx + slot
        if (idx >= stacks.length) break
        var st = stacks[idx]
        var dispNameP = IA.specDisplayName ? IA.specDisplayName(st) : prettyItemName(st.id)
        var baseStackP = IA.buildSpecItemStack ? IA.buildSpecItemStack(st, Math.max(1, Math.min(64, st.count || 1))) : ChestGuiMenu.createItem(String(st.id), Math.max(1, Math.min(64, st.count || 1)))
        var btnStackP = ChestGuiMenu.makeButton(baseStackP, null, Arrays.asList([
          '§7Amount: §fx' + st.count,
          '§e» Click to take into inventory!'
        ]), false)
        var specNameCompP = IA.getSpecNameComponent ? IA.getSpecNameComponent(st) : null
        if (specNameCompP) {
          btnStackP.set(DataComponents.CUSTOM_NAME, specNameCompP.copy().setStyle(Style.EMPTY.withItalic(false)).withColor(0xFFFFFF))
        }
        container.setItem(slot, btnStackP)
      }
    }

    var footer = btn('minecraft:gray_stained_glass_pane', 1, ' ', [], false)
    for (var f = 45; f < 54; f++) container.setItem(f, footer.copy())

    var minLeftStr = 'N/A'
    if (data && data.despawnAtGameTime > 0) {
      var lvl = server.getLevel(data.dim)
      if (lvl) {
        var curLvlTime = Number(lvl.time != null ? lvl.time : server.tickCount)
        var ticksLeft = Math.max(0, data.despawnAtGameTime - curLvlTime)
        minLeftStr = Math.ceil(ticksLeft / 1200) + 'm'
      }
    }

    container.setItem(45, btn('minecraft:arrow', 1, curPage > 0 ? '§ePrevious Page' : '§8First Page', ['§7Page ' + (curPage + 1) + ' / ' + totalPages], false))
    container.setItem(47, btn('minecraft:ender_chest', 1, '§6Your War Vault Payout', [
      '§7Remaining Stacks: §f' + stacks.length + ' §7(' + totalQty + ' items)',
      '§7Applied Mult: §a' + Number(pEntry.mult || 1.0).toFixed(2) + 'x §7(M_vault ' + Number(pEntry.baseMult || 1.0).toFixed(2) + 'x × M_all ' + Number(pEntry.mAll || 1.0).toFixed(2) + 'x)',
      '§7Chest Expires In: §e' + minLeftStr
    ], false))
    container.setItem(49, btn('minecraft:emerald_block', 1, '§a§lClaim All Fitting', [
      '§7Transfers as many stacks as fit',
      '§7into your inventory (no floor drops).',
      '§e» Click to claim!'
    ], stacks.length > 0))
    container.setItem(51, btn('minecraft:barrier', 1, '§cClose Vault', ['§7Click to close.'], false))
    container.setItem(53, btn('minecraft:arrow', 1, curPage + 1 < totalPages ? '§eNext Page' : '§8Last Page', ['§7Page ' + (curPage + 1) + ' / ' + totalPages], false))
    return curPage
  }

  IA.openVaultPayoutMenu = function (player, chestKey, page) {
    IA.safeCall('04b_menu:openVaultPayout', function () {
      var server = player.server
      var data = IA.getVaultPayoutChestData ? IA.getVaultPayoutChestData(server, chestKey) : null
      if (!data) {
        player.tell('§c[War Vault] §7This War Vault Chest has expired.')
        return
      }
      var uuidStr = String(player.uuid)
      var pEntry = data.payouts ? data.payouts[uuidStr] : null
      if (!pEntry || !pEntry.stacks || pEntry.stacks.length === 0) {
        player.tell('§a[War Vault] §7You have no remaining items in this War Vault Chest.')
        return
      }

      var perPage = 45
      var totalPages = Math.max(1, Math.ceil(pEntry.stacks.length / perPage))
      var curPage = Math.max(0, Math.min(totalPages - 1, page || 0))
      var container = ChestGuiMenu.createContainer(54)
      curPage = populateVaultPayoutContainer(container, server, data, player, curPage)

      ChestGuiMenu.open(player, 'War Vault Payout (' + (curPage + 1) + '/' + totalPages + ')', 6, container, function (sp, slot, button, clickType, cont, menu) {
        IA.safeCall('04b_menu:vaultPayoutClick', function () {
          var liveData = IA.getVaultPayoutChestData(server, chestKey)
          if (!liveData || !liveData.payouts || !liveData.payouts[String(sp.uuid)]) {
            closePlayerMenu(sp)
            return
          }
          var spUuid = String(sp.uuid)
          var liveEntry = liveData.payouts[spUuid]
          var liveStacks = liveEntry.stacks || []
          var liveTotalPages = Math.max(1, Math.ceil(liveStacks.length / perPage))
          var safePage = Math.max(0, Math.min(liveTotalPages - 1, curPage))

          if (slot === 45 && safePage > 0) {
            IA.openVaultPayoutMenu(sp, chestKey, safePage - 1)
            return
          }
          if (slot === 53 && safePage + 1 < liveTotalPages) {
            IA.openVaultPayoutMenu(sp, chestKey, safePage + 1)
            return
          }
          if (slot === 51) {
            closePlayerMenu(sp)
            return
          }
          if (slot === 49) {
            var movedCount = 0
            var kept = []
            for (var i = 0; i < liveStacks.length; i++) {
              var s = liveStacks[i]
              if (!s || (!s.id && !s.gunId && !s.ammoId && !s.attachmentId && !s.throwableId) || s.count <= 0) continue
              var itemStack = IA.buildSpecItemStack ? IA.buildSpecItemStack(s, s.count) : ChestGuiMenu.createItem(String(s.id), s.count)
              var rem = IA.insertIntoPlayerInventorySafe(sp, itemStack)
              if (rem < s.count) movedCount += (s.count - rem)
              if (rem > 0) {
                var remObj = { id: s.id, count: rem }
                if (s.gunId) remObj.gunId = s.gunId
                if (s.fireMode) remObj.fireMode = s.fireMode
                if (s.ammoId) remObj.ammoId = s.ammoId
                if (s.attachmentId) remObj.attachmentId = s.attachmentId
                if (s.throwableId) remObj.throwableId = s.throwableId
                if (s.stage) remObj.stage = s.stage
                if (s.applySiegeAffix) remObj.applySiegeAffix = true
                kept.push(remObj)
              }
            }
            liveEntry.stacks = kept
            sp.inventoryMenu.broadcastChanges()
            IA.saveVaultPayoutChestData(server, chestKey, liveData.payouts)
            if (movedCount > 0 && kept.length > 0) {
              sp.tell('§a[War Vault] §eClaimed §f' + movedCount + ' §eitem(s). §cInventory full — §f' + kept.length + ' §cstack(s) remain safely in the War Vault Chest!')
            } else if (movedCount > 0) {
              sp.tell('§a[War Vault] §eClaimed all §f' + movedCount + ' §eitem(s) from your War Vault payout!')
            } else if (kept.length > 0) {
              sp.tell('§c[War Vault] §7Your inventory is full! Free up space to claim the remaining §f' + kept.length + ' §7stack(s).')
            }
            if (kept.length === 0) {
              closePlayerMenu(sp)
              if (allPayoutsEmpty(liveData.payouts)) {
                IA.removeTimedLootChest(server, chestKey)
              }
            } else {
              IA.openVaultPayoutMenu(sp, chestKey, 0)
            }
            return
          }
          if (slot >= 0 && slot < perPage) {
            var idx = safePage * perPage + slot
            if (idx >= liveStacks.length) return
            var target = liveStacks[idx]
            var takeStack = IA.buildSpecItemStack ? IA.buildSpecItemStack(target, target.count) : ChestGuiMenu.createItem(String(target.id), target.count)
            var left = IA.insertIntoPlayerInventorySafe(sp, takeStack)
            if (left === target.count) {
              sp.tell('§c[War Vault] §7Inventory full! Free up a slot to take that stack.')
              return
            }
            if (left <= 0) {
              liveStacks.splice(idx, 1)
            } else {
              target.count = left
            }
            sp.inventoryMenu.broadcastChanges()
            IA.saveVaultPayoutChestData(server, chestKey, liveData.payouts)
            if (liveStacks.length === 0) {
              sp.tell('§a[War Vault] §eYou have claimed your entire War Vault payout!')
              closePlayerMenu(sp)
              if (allPayoutsEmpty(liveData.payouts)) {
                IA.removeTimedLootChest(server, chestKey)
              }
            } else {
              IA.openVaultPayoutMenu(sp, chestKey, safePage)
            }
          }
        })
      }, null)
    })
  }

  function populateSalvageContainer(container, fort, page) {
    var items = fort.salvageItems || []
    var perPage = 45
    var totalPages = Math.max(1, Math.ceil(items.length / perPage))
    var curPage = Math.max(0, Math.min(totalPages - 1, page || 0))
    var startIdx = curPage * perPage

    var totalQty = 0
    for (var qi = 0; qi < items.length; qi++) totalQty += (items[qi].count || 0)

    if (items.length === 0) {
      container.setItem(22, btn('minecraft:barrel', 1, '§aBlock Salvage Vault Empty', [
        '§7No broken siege blocks stored.'
      ], false))
    } else {
      for (var slot = 0; slot < perPage; slot++) {
        var idx = startIdx + slot
        if (idx >= items.length) break
        var entry = items[idx]
        var dispStack = ChestGuiMenu.createItem(String(entry.id), Math.max(1, Math.min(64, entry.count || 1)))
        container.setItem(slot, ChestGuiMenu.makeButton(dispStack, '§f' + prettyItemName(entry.id), Arrays.asList([
          '§7Stored Blocks: §fx' + entry.count,
          '§e» Click to take up to 1 stack into inventory!'
        ]), false))
      }
    }

    var footer = btn('minecraft:gray_stained_glass_pane', 1, ' ', [], false)
    for (var f = 45; f < 54; f++) container.setItem(f, footer.copy())

    container.setItem(45, btn('minecraft:arrow', 1, curPage > 0 ? '§ePrevious Page' : '§8First Page', ['§7Page ' + (curPage + 1) + ' / ' + totalPages], false))
    container.setItem(48, btn('minecraft:oak_door', 1, '§bBack to Fort Core', ['§7Return to main Fort Console.'], false))
    container.setItem(49, btn('minecraft:emerald_block', 1, '§a§lClaim All Fitting', [
      '§7Remaining: §f' + totalQty + ' §7block(s) across §f' + items.length + ' §7type(s)',
      '§7Transfers as many blocks as fit into inventory.',
      '§e» Click to claim!'
    ], items.length > 0))
    container.setItem(51, btn('minecraft:barrier', 1, '§cClose Vault', ['§7Click to close.'], false))
    container.setItem(53, btn('minecraft:arrow', 1, curPage + 1 < totalPages ? '§eNext Page' : '§8Last Page', ['§7Page ' + (curPage + 1) + ' / ' + totalPages], false))
    return curPage
  }

  IA.openFortSalvageMenu = function (player, fort, page) {
    IA.safeCall('04b_menu:openSalvage', function () {
      if (!fort) return
      if (IA.activeSieges[fort.teamId]) {
        player.tell('§c[Block Salvage Vault] §7Locked during active Telegraph / Siege!')
        return
      }
      var server = player.server
      var items = fort.salvageItems || []
      var perPage = 45
      var totalPages = Math.max(1, Math.ceil(items.length / perPage))
      var curPage = Math.max(0, Math.min(totalPages - 1, page || 0))
      var container = ChestGuiMenu.createContainer(54)
      curPage = populateSalvageContainer(container, fort, curPage)

      ChestGuiMenu.open(player, 'Block Salvage Vault (' + (curPage + 1) + '/' + totalPages + ')', 6, container, function (sp, slot, button, clickType, cont, menu) {
        IA.safeCall('04b_menu:salvageClick', function () {
          if (IA.activeSieges[fort.teamId]) {
            sp.tell('§c[Block Salvage Vault] §7Locked — a Siege has begun!')
            closePlayerMenu(sp)
            return
          }
          var liveItems = fort.salvageItems || []
          var liveTotalPages = Math.max(1, Math.ceil(liveItems.length / perPage))
          var safePage = Math.max(0, Math.min(liveTotalPages - 1, curPage))

          if (slot === 45 && safePage > 0) {
            IA.openFortSalvageMenu(sp, fort, safePage - 1)
            return
          }
          if (slot === 53 && safePage + 1 < liveTotalPages) {
            IA.openFortSalvageMenu(sp, fort, safePage + 1)
            return
          }
          if (slot === 48) {
            IA.openFortCoreMenu(sp, fort)
            return
          }
          if (slot === 51) {
            closePlayerMenu(sp)
            return
          }
          if (slot === 49) {
            var movedCount = 0
            var kept = []
            for (var i = 0; i < liveItems.length; i++) {
              var s = liveItems[i]
              if (!s || !s.id || s.count <= 0) continue
              var sample = ChestGuiMenu.createItem(String(s.id), 1)
              var maxSt = Math.max(1, Math.min(64, sample.maxStackSize || 64))
              var remTotal = s.count
              while (remTotal > 0) {
                var take = Math.min(maxSt, remTotal)
                var addStack = ChestGuiMenu.createItem(String(s.id), take)
                var left = IA.insertIntoPlayerInventorySafe(sp, addStack)
                var took = take - left
                movedCount += took
                remTotal -= took
                if (left > 0) break
              }
              if (remTotal > 0) kept.push({ id: s.id, count: remTotal })
            }
            fort.salvageItems = kept
            sp.inventoryMenu.broadcastChanges()
            IA.saveFort(server, fort)
            if (movedCount > 0 && kept.length > 0) {
              sp.tell('§a[Block Salvage Vault] §eClaimed §f' + movedCount + ' §eblock(s). §cInventory full — §f' + kept.length + ' §cstack(s) remain in the vault!')
            } else if (movedCount > 0) {
              sp.tell('§a[Block Salvage Vault] §eClaimed all §f' + movedCount + ' §eblock(s) into your inventory.')
            } else if (kept.length > 0) {
              sp.tell('§c[Block Salvage Vault] §7Your inventory is full! Free up space to claim remaining blocks.')
            }
            if (kept.length === 0) {
              IA.openFortCoreMenu(sp, fort)
            } else {
              IA.openFortSalvageMenu(sp, fort, 0)
            }
            return
          }
          if (slot >= 0 && slot < perPage) {
            var idx = safePage * perPage + slot
            if (idx >= liveItems.length) return
            var target = liveItems[idx]
            var sampleT = ChestGuiMenu.createItem(String(target.id), 1)
            var maxStT = Math.max(1, Math.min(64, sampleT.maxStackSize || 64))
            var giveAmt = Math.min(maxStT, target.count)
            var takeStack = ChestGuiMenu.createItem(String(target.id), giveAmt)
            var leftT = IA.insertIntoPlayerInventorySafe(sp, takeStack)
            var tookT = giveAmt - leftT
            if (tookT <= 0) {
              sp.tell('§c[Block Salvage Vault] §7Inventory full! Free up a slot to take those blocks.')
              return
            }
            target.count -= tookT
            if (target.count <= 0) {
              liveItems.splice(idx, 1)
            }
            sp.inventoryMenu.broadcastChanges()
            IA.saveFort(server, fort)
            IA.openFortSalvageMenu(sp, fort, safePage)
          }
        })
      }, null)
    })
  }

  IA.buildFortMenuContainersForTest = function (server, fort) {
    var mainCont = ChestGuiMenu.createContainer(54)
    populateMainContainer(mainCont, server, fort, null)
    var vaultCont = ChestGuiMenu.createContainer(54)
    populateVaultContainer(vaultCont, server, fort, null, 0)
    return { main: mainCont, vault: vaultCont }
  }
})()
