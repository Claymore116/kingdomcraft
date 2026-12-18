// priority: 650
// Industrial Archipelago — Channel 3: Wandering Raids / Field Ambushes

;(function () {
  var IA = global.IA

  // Evaluated every 10 minutes (12000 ticks) in wild chunks; 1 real-day (1728000 ticks) party cooldown
  var PARTY_COOLDOWN_TICKS = 1728000

  ServerEvents.tick(function (event) {
    var server = event.server
    var now = server.tickCount
    if (now === 0 || now % 12000 !== 0) return

    IA.safeCall('06_raids:tick', function () {
      var players = server.playerList.players
      if (players.size() === 0) return

      var sdata = server.persistentData
      var cdTag = sdata.getCompound('ia_raid_cooldowns')

      for (var i = 0; i < players.size(); i++) {
        var p = players.get(i)
        if (p.isSpectator()) continue
        if (IA.getPlayerData(p).stage < 1) continue

        var teamId = IA.getTeamId(p)
        var lastRaid = cdTag.contains(teamId) ? cdTag.getLong(teamId) : 0
        if ((now - lastRaid) < PARTY_COOLDOWN_TICKS) continue

        // Blocked within 120b of Factories, Forts, or player respawn beds
        if (IA.isNearProtectedClaim(p.level, p.x, p.z, 120)) continue
        try {
          var respawn = p.getRespawnPosition()
          if (respawn && Math.hypot(p.x - respawn.x, p.z - respawn.z) <= 120) continue
        } catch (e) {
          IA.logError('06_raids:respawnCheck', e)
        }

        var eligible = IA.getEligibleEncounters(p, false)
        if (eligible.length === 0) continue

        // 25% chance per 10-min wild evaluation
        if (Math.random() > 0.25) continue

        var chosen = eligible[Math.floor(Math.random() * eligible.length)]
        cdTag.putLong(teamId, now)
        sdata.put('ia_raid_cooldowns', cdTag)

        p.tell('§c§l[AMBUSH TELEGRAPH] §eHostile movement detected nearby! §6' + chosen.name + ' §ebegins in 5 seconds!')
        ;(function (targetPlayer, encId) {
          IA.scheduleDelay(server, 100, function () {
            if (targetPlayer && targetPlayer.isAlive()) {
              IA.startEncounter(encId, targetPlayer.level, { x: targetPlayer.x, y: targetPlayer.y, z: targetPlayer.z }, targetPlayer, {
                source: 'raid'
              })
            }
          })
        })(p, chosen.id)
        break
      }
    })
  })
})()
