// Industrial Archipelago — Custom Items & Blocks (KubeJS 2101 Startup)

global.IA = global.IA || {}

StartupEvents.registry('item', event => {
  event.create('neural_reset_serum')
    .displayName('Neural Reset Serum')
    .maxStackSize(16)
    .glow(true)
    .tooltip('§bRight-click to reset all Frontier & Class Skill points.')
    .tooltip('§7Allows full respec across all 9 skill trees.')
})

StartupEvents.registry('block', event => {
  event.create('fort_core')
    .displayName('Frontier Fort Core')
    .soundType('metal')
    .hardness(50.0)
    .resistance(1200.0)
    .requiresTool(true)
    .lightLevel(0.5)
    .tagBlock('minecraft:mineable/pickaxe')
    .tagBlock('minecraft:needs_iron_tool')
})
