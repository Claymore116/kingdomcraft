// priority: 600
// Industrial Archipelago — Neural Reset Serum, Boss Bonus Points & 6 Dual-Spec Synergies

;(function () {
  var IA = global.IA

  // --- Neural Reset Serum Recipe & Usage ---
  ServerEvents.recipes(function (event) {
    event.shaped('kubejs:neural_reset_serum', [
      ' G ',
      'ABA',
      ' C '
    ], {
      G: 'minecraft:ghast_tear',
      A: 'minecraft:amethyst_shard',
      B: 'minecraft:glass_bottle',
      C: 'create:precision_mechanism'
    })
  })

  ItemEvents.rightClicked('kubejs:neural_reset_serum', function (event) {
    var player = event.player
    if (!player || player.level.clientSide) return
    event.item.shrink(1)
    player.server.runCommandSilent('puffish_skills skills reset ' + player.username + ' archipelago:frontier')
    player.tell('§b[Neural Reset Serum] §eAll Frontier & Class Skill points have been refunded!')
  })

  // --- 10 Bonus Skill Points from Major Boss First-Kills ---
  var BOSS_POINTS = {
    'hybrid_aquatic:karkinos':     { pts: 1, key: 'karkinos', name: 'Karkinos' },
    'cataclysm:ancient_remnant':   { pts: 1, key: 'remnant', name: 'Ancient Remnant' },
    'cataclysm:maledictus':        { pts: 1, key: 'maledictus', name: 'Maledictus' },
    'alexscaves:magnetron':        { pts: 1, key: 'magnetron', name: 'Magnetron' },
    'cataclysm:the_harbinger':     { pts: 1, key: 'harbinger', name: 'The Harbinger' },
    'alexscaves:forsaken':         { pts: 1, key: 'forsaken', name: 'The Forsaken' },
    'cataclysm:scylla':            { pts: 1, key: 'scylla', name: 'Scylla' },
    'cataclysm:ignis':             { pts: 1, key: 'ignis', name: 'Ignis' },
    'cataclysm:the_leviathan':     { pts: 2, key: 'leviathan', name: 'The Leviathan' }
  }

  EntityEvents.death(function (event) {
    var ent = event.entity
    if (!ent || ent.level.clientSide) return
    var info = BOSS_POINTS[String(ent.type)]
    if (!info) return

    var players = ent.level.players
    for (var i = 0; i < players.size(); i++) {
      var p = players.get(i)
      if (p.distanceToEntity(ent) <= 100) {
        var tagKey = 'ia_boss_pt_' + info.key
        if (!p.persistentData.getBoolean(tagKey)) {
          p.persistentData.putBoolean(tagKey, true)
          p.server.runCommandSilent('puffish_skills points add ' + p.username + ' archipelago:frontier ' + info.pts + ' archipelago:boss_' + info.key)
          p.tell('§6[Boss Milestone] §eDefeated §f' + info.name + ' §e— awarded §a+' + info.pts + ' §eFrontier Skill Point(s)!')
        }
      }
    }
  })

  // --- 6 Passive Dual-Spec Synergies ---
  var SYNERGIES = [
    { id: 'sapper',           name: 'Sapper',            a: 'ia_keystone_prospector',  b: 'ia_keystone_demo',       desc: '+35% blast dmg vs armored/mech bosses; intact ore drops' },
    { id: 'ghost_medic',      name: 'Ghost Medic',       a: 'ia_keystone_homesteader', b: 'ia_keystone_outlaw',     desc: 'Cloaked AoE heal preserves stealth + 4s Speed burst' },
    { id: 'runic_ballistics', name: 'Runic Ballistics',  a: 'ia_keystone_arcane',      b: 'ia_keystone_sniper',     desc: 'Bypass boss dmg resistance; reduced stamina drain' },
    { id: 'arcane_foundry',   name: 'Arcane Foundry',    a: 'ia_keystone_arcane',      b: 'ia_keystone_engineer',   desc: 'Constructs/hits apply Slowness (Cold North) or Fire (Hot South)' },
    { id: 'servo_rig',        name: 'Servo-Assisted Rig',a: 'ia_keystone_heavy',       b: 'ia_keystone_engineer',   desc: '+20% shrapnel/turret resistance & rig stability' },
    { id: 'iron_rations',     name: 'Iron Rations',      a: 'ia_keystone_juggernaut',  b: 'ia_keystone_homesteader',desc: '+50% meal buff duration & 20% melee vampirism burst' }
  ]

  IA.getActiveSynergies = function (player) {
    var active = []
    for (var i = 0; i < SYNERGIES.length; i++) {
      var syn = SYNERGIES[i]
      if (player.tags.contains(syn.a) && player.tags.contains(syn.b)) {
        active.push(syn)
      }
    }
    return active
  }

  function hasSynergy(player, synId) {
    for (var i = 0; i < SYNERGIES.length; i++) {
      if (SYNERGIES[i].id === synId) {
        return player.tags.contains(SYNERGIES[i].a) && player.tags.contains(SYNERGIES[i].b)
      }
    }
    return false
  }

  // Sapper / Runic Ballistics / Arcane Foundry combat hooks
  EntityEvents.beforeHurt(function (event) {
    IA.safeCall('07_synergies:beforeHurt', function () {
      var target = event.getEntity()
      if (!target || target.level.clientSide) return
      var source = event.getSource()
      var attacker = source ? source.getActual() : null
      if (!attacker || !attacker.isPlayer()) return

      var msgId = String(source.getType())
      var tType = String(target.type)

      // Sapper: +35% blast damage vs armored/mech bosses
      if (hasSynergy(attacker, 'sapper') && msgId.indexOf('explosion') !== -1) {
        if (tType.indexOf('harbinger') !== -1 || tType.indexOf('prowler') !== -1 || tType.indexOf('magnetron') !== -1 || target.getArmorValue() >= 8) {
          event.setDamage(event.getDamage() * 1.35)
        }
      }

      // Runic Ballistics: +20% bonus damage bypassing boss resistance
      if (hasSynergy(attacker, 'runic_ballistics') && (target.tags.contains('ia_boss_mob') || tType.startsWith('cataclysm:') || tType.startsWith('alexscaves:'))) {
        event.setDamage(event.getDamage() * 1.20)
      }

      // Arcane Foundry: apply Slowness in Cold North or Fire DoT in Hot South
      if (hasSynergy(attacker, 'arcane_foundry')) {
        if (IA.biomeInTag(target.level, target.blockPosition(), 'archipelago:cold_north_biomes')) {
          target.potionEffects.add('minecraft:slowness', 80, 1, false, true)
        } else if (IA.biomeInTag(target.level, target.blockPosition(), 'archipelago:hot_south_biomes')) {
          target.setRemainingFireTicks(100)
        }
      }

      // Iron Rations: 20% melee vampirism when well-fed
      if (hasSynergy(attacker, 'iron_rations') && msgId === 'player' && attacker.getFoodData().getFoodLevel() >= 16) {
        attacker.heal(Math.min(4.0, event.getDamage() * 0.20))
      }
    })
  })

  // Ghost Medic: AoE heal + Speed burst when sneaking & right-clicking with food/potion
  ItemEvents.rightClicked(function (event) {
    var player = event.player
    if (!player || player.level.clientSide) return
    if (!player.isShiftKeyDown()) return
    if (!hasSynergy(player, 'ghost_medic')) return
    var id = String(event.item.id)
    if (id !== 'minecraft:golden_apple' && id !== 'minecraft:potion') return

    player.potionEffects.add('minecraft:speed', 80, 1, false, true)
    player.potionEffects.add('minecraft:invisibility', 80, 0, false, false)
    var allies = player.level.players
    for (var i = 0; i < allies.size(); i++) {
      var ally = allies.get(i)
      if (ally.distanceToEntity(player) <= 10) {
        ally.heal(4.0)
      }
    }
  })
})()
