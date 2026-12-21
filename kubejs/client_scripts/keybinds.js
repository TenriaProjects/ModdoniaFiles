KeyBindEvents.pressed('cast_song', event => {
  if (event.player) event.player.sendData('songs_cast', {});
  else console.warn('[Songs] Cast pressed without a player!');
});

KeyBindEvents.pressed('necromancy_cycle', event => {
    if (event.player) event.player.sendData('necromancy_cycle', {})
})
KeyBindEvents.pressed('necromancy_summon', event => {
    if (event.player) event.player.sendData('necromancy_summon', {})
})
KeyBindEvents.pressed('necromancy_desummon', event => {
    if (event.player) event.player.sendData('necromancy_desummon', {})
})