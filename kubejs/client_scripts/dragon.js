(() => {
  var DragonMC = Java.loadClass('net.minecraft.client.Minecraft');
  var keysDown = {
    forward: false, backward: false, left: false, right: false, ascend: false, descend: false
  };
  var breathHeld = false;
  var firePending = false;
  var breakPending = false;
  var lastMounted = false;

  KeyBindEvents.tick('dragon_fly_forward', e => { keysDown.forward = true; });
  KeyBindEvents.released('dragon_fly_forward', e => { keysDown.forward = false; });
  KeyBindEvents.tick('dragon_fly_backward', e => { keysDown.backward = true; });
  KeyBindEvents.released('dragon_fly_backward', e => { keysDown.backward = false; });
  KeyBindEvents.tick('dragon_strafe_left', e => { keysDown.left = true; });
  KeyBindEvents.released('dragon_strafe_left', e => { keysDown.left = false; });
  KeyBindEvents.tick('dragon_strafe_right', e => { keysDown.right = true; });
  KeyBindEvents.released('dragon_strafe_right', e => { keysDown.right = false; });
  KeyBindEvents.tick('dragon_ascend', e => { keysDown.ascend = true; });
  KeyBindEvents.released('dragon_ascend', e => { keysDown.ascend = false; });
  KeyBindEvents.tick('dragon_descend', e => { keysDown.descend = true; });
  KeyBindEvents.released('dragon_descend', e => { keysDown.descend = false; });
  KeyBindEvents.tick('dragon_breath', e => { breathHeld = true; });
  KeyBindEvents.released('dragon_breath', e => { breathHeld = false; });
  KeyBindEvents.pressed('dragon_shoot_fireball', e => { firePending = true; });
  KeyBindEvents.pressed('dragon_block_break', e => { breakPending = true; });

  ClientEvents.tick(event => {
    var mc = DragonMC.getInstance();
    var player = mc.player;
    if (!player || !player.getVehicle()) {
      firePending = false;
      breakPending = false;
      lastMounted = false;
      return;
    }
    lastMounted = true;
    if (breakPending) {
      breakPending = false;
      player.sendData('dragonbreaktoggle', {});
    }
    var fire = firePending;
    firePending = false;
    player.sendData('dragoncontrols', {
      forward: (keysDown.forward ? 1 : 0) - (keysDown.backward ? 1 : 0),
      strafe: (keysDown.right ? 1 : 0) - (keysDown.left ? 1 : 0),
      up: keysDown.ascend,
      down: keysDown.descend,
      fire: fire,
      breath: breathHeld
    });
  });
})();