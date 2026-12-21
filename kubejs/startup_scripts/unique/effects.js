StartupEvents.registry('mob_effect', event => {
  event.create('unique:resonance_sickness')
    .harmful()
    .color(0x7A5CFF)
    .modifyAttribute('minecraft:generic.max_health', 'unique:resonance_sickness_health', -4, 'add_value')
    .modifyAttribute('minecraft:generic.movement_speed', 'unique:resonance_sickness_speed', -0.2, 'add_multiplied_base')
})
