KeyBindEvents.registry(event => {
  event.register('dragon_fly_forward', 'KEY_W').inGame();
  event.register('dragon_fly_backward', 'KEY_S').inGame();
  event.register('dragon_strafe_left', 'KEY_A').inGame();
  event.register('dragon_strafe_right', 'KEY_D').inGame();
  event.register('dragon_ascend', 'KEY_SPACE').inGame();
  event.register('dragon_descend', 'KEY_V').inGame();
  event.register('dragon_shoot_fireball').mouseInputType().defaultKey('MOUSE_BUTTON_RIGHT').inGame();
  event.register('dragon_breath').mouseInputType().defaultKey('MOUSE_BUTTON_LEFT').inGame();
  event.register('dragon_block_break', 'KEY_B').inGame();

  event.register('cast_song', 'KEY_MINUS').inGame();
  event.register('cycle_song', 'KEY_EQUAL').inGame();
  event.register('necromancy_cycle', 'KEY_F8').inGame();
  event.register('necromancy_summon', 'KEY_F9').inGame();
  event.register('necromancy_desummon', 'KEY_F10').inGame();
});