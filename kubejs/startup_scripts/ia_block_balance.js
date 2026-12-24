// Industrial Archipelago — Global High-Blast-Resistance Block Hardness Balance
// Keeps blast resistance 100% intact while capping destroySpeed at 6.5 so obsidian-tier blocks
// are faster to mine everywhere (players & siege miners) without siege-only mining overrides.

BlockEvents.modification(function (event) {
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var adjusted = 0
  var skipped = 0
  var seen = 0

  var allBlocks = BuiltInRegistries.BLOCK.stream().toList()
  for (var i = 0; i < allBlocks.size(); i++) {
    var block = allBlocks.get(i)
    if (!block) continue
    seen++
    try {
      var id = String(BuiltInRegistries.BLOCK.getKey(block))
      if (id === 'kubejs:fort_core' || id.startsWith('lootr:')) {
        skipped++
        continue
      }
      var blast = 0.0
      try {
        blast = Number(block.getExplosionResistance())
      } catch (eBlast) {
        continue
      }
      if (blast < 100.0) continue

      var hard = -1.0
      try {
        hard = Number(block.defaultDestroyTime())
      } catch (eHard) {
        try {
          hard = Number(block.defaultBlockState().getDestroySpeed(null, null))
        } catch (eHard2) {
          continue
        }
      }
      if (hard < 0.0) continue // unbreakable (bedrock, barrier, etc.)
      if (hard > 6.5) {
        event.modify(id, function (mod) {
          mod.setDestroySpeed(6.5)
        })
        adjusted++
      }
    } catch (e) {
      // ignore exotic blocks
    }
  }

  console.info('[IA Block Balance] Scanned ' + seen + ' blocks; capped destroySpeed to 6.5 on ' + adjusted + ' high-blast-resistance blocks (skipped ' + skipped + ' protected).')
})
