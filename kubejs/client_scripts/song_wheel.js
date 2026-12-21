(() => {

const WHEEL_KEY = 'cycle_song'
const WHEEL_HOLD_TICKS = 6

const WHEEL_INNER_RADIUS = 40
const WHEEL_OUTER_RADIUS = 100
const WHEEL_DEAD_ZONE = 22
const WHEEL_CELL = 3
const WHEEL_GAP = 3
const WHEEL_ALPHA = 140
const WHEEL_ACTIVE_ALPHA = 205
const WHEEL_HOVER_ALPHA = 245
const WHEEL_HOVER_LIGHTEN = 0.3

const WHEEL_COLORS = {
  aggressium: [255, 85, 85],
  protisium: [85, 255, 255],
  mobilium: [255, 255, 85],
  supporium: [110, 185, 110]
}
const WHEEL_DEFAULT_COLOR = [170, 170, 170]
const WHEEL_WHITE = [255, 255, 255]
const WHEEL_HOVER_RIM = [255, 221, 85]

const WHEEL_TEXT_COLORS = {
  aggressium: 'red',
  protisium: 'aqua',
  mobilium: 'yellow',
  supporium: 'green'
}

const WheelMC = Java.loadClass('net.minecraft.client.Minecraft')
const WheelComponent = Java.loadClass('net.minecraft.network.chat.Component')
const WHEEL_DRAW_STRING = 'drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'
const WHEEL_DRAW_COMPONENT = 'drawString(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int,int,boolean)'
const WHEEL_WIDTH_STRING = 'width(java.lang.String)'

const wheel = {
  held: false,
  heldTicks: 0,
  requested: false,
  open: false,
  entries: [],
  active: -1,
  hover: -1,
  cells: [],
  textBroken: false
}

const wheelTextModes = [
  (graphics, font, text, x, y, color) => graphics[WHEEL_DRAW_STRING](font, text, x, y, color, true),
  (graphics, font, text, x, y, color) => graphics.drawString(font, text, x, y, color, true),
  (graphics, font, text, x, y, color) => graphics[WHEEL_DRAW_COMPONENT](font, WheelComponent.literal(text), x, y, color, true)
]
const wheelTextErrors = {}
let wheelTextMode = -1

function wheelTextWidth(font, text) {
  try {
    return Number(font[WHEEL_WIDTH_STRING](text))
  } catch (err) {
    return String(text).length * 6
  }
}

function wheelDrawText(graphics, font, text, x, y, color) {
  x = Math.floor(x)
  y = Math.floor(y)

  if (wheelTextMode >= 0) {
    try {
      wheelTextModes[wheelTextMode](graphics, font, text, x, y, color)
      return true
    } catch (err) {
      wheelTextMode = -1
    }
  }

  for (let i = 0; i < wheelTextModes.length; i++) {
    try {
      wheelTextModes[i](graphics, font, text, x, y, color)
      wheelTextMode = i
      return true
    } catch (err) {
      if (!wheelTextErrors[i]) {
        wheelTextErrors[i] = true
        console.error('[Songs] Wheel text method ' + i + ' failed: ' + err)
      }
    }
  }
  return false
}

function wheelDrawCentered(graphics, font, text, centerX, y, color) {
  return wheelDrawText(graphics, font, text, centerX - wheelTextWidth(font, text) / 2, y, color)
}

function wheelDrawScaledCentered(graphics, font, text, x, y, scale, color) {
  let pose = graphics.pose()
  pose.pushPose()
  try {
    pose.translate(x, y, 0)
    pose.scale(scale, scale, 1)
    return wheelDrawCentered(graphics, font, text, 0, -4, color)
  } finally {
    pose.popPose()
  }
}

function wheelColor(alpha, rgb) {
  return ((alpha << 24) | (rgb[0] << 16) | (rgb[1] << 8) | rgb[2]) | 0
}

function wheelTypeColor(entry) {
  return WHEEL_COLORS[entry.type] || WHEEL_DEFAULT_COLOR
}

function wheelLighten(rgb, amount) {
  return [
    Math.round(rgb[0] + (255 - rgb[0]) * amount),
    Math.round(rgb[1] + (255 - rgb[1]) * amount),
    Math.round(rgb[2] + (255 - rgb[2]) * amount)
  ]
}

function wheelBuildCells() {
  let count = wheel.entries.length
  let step = Math.PI * 2 / count
  let half = WHEEL_CELL / 2
  let cells = []

  for (let cy = -WHEEL_OUTER_RADIUS; cy < WHEEL_OUTER_RADIUS; cy += WHEEL_CELL) {
    for (let cx = -WHEEL_OUTER_RADIUS; cx < WHEEL_OUTER_RADIUS; cx += WHEEL_CELL) {
      let x = cx + half
      let y = cy + half
      let radius = Math.sqrt(x * x + y * y)
      if (radius < WHEEL_INNER_RADIUS || radius > WHEEL_OUTER_RADIUS) continue

      let angle = Math.atan2(x, -y)
      if (angle < 0) angle += Math.PI * 2
      let index = Math.floor(angle / step) % count

      if (count > 1) {
        let into = angle - index * step
        let sideEdge = Math.min(into, step - into) * radius
        if (sideEdge < WHEEL_GAP / 2) continue
      }

      cells.push({ x: cx, y: cy, index: index })
    }
  }
  wheel.cells = cells
}

function wheelUpdateHover(mc) {
  let window = mc.getWindow()
  let scaledX = mc.mouseHandler.xpos() * window.getGuiScaledWidth() / window.getScreenWidth()
  let scaledY = mc.mouseHandler.ypos() * window.getGuiScaledHeight() / window.getScreenHeight()
  let x = scaledX - window.getGuiScaledWidth() / 2
  let y = scaledY - window.getGuiScaledHeight() / 2

  if (Math.sqrt(x * x + y * y) < WHEEL_DEAD_ZONE) {
    wheel.hover = -1
    return
  }

  let angle = Math.atan2(x, -y)
  if (angle < 0) angle += Math.PI * 2
  let count = wheel.entries.length
  wheel.hover = Math.floor(angle / (Math.PI * 2 / count)) % count
}

function wheelClose(mc) {
  if (!wheel.open) return
  wheel.open = false
  wheel.hover = -1
  try {
    mc.mouseHandler.grabMouse()
  } catch (err) {
    console.error('[Songs] Could not re-grab the mouse: ' + err)
  }
}

function wheelRender(event) {
  let mc = WheelMC.getInstance()
  if (!wheel.open || mc.options.hideGui) return

  wheelUpdateHover(mc)

  let graphics = event.getGuiGraphics()
  let window = mc.getWindow()
  let centerX = Math.floor(window.getGuiScaledWidth() / 2)
  let centerY = Math.floor(window.getGuiScaledHeight() / 2)
  let count = wheel.entries.length
  let step = Math.PI * 2 / count

  let baseColors = []
  let activeColors = []
  let hoverColors = []
  for (let entry of wheel.entries) {
    let rgb = wheelTypeColor(entry)
    baseColors.push(wheelColor(WHEEL_ALPHA, rgb))
    activeColors.push(wheelColor(WHEEL_ACTIVE_ALPHA, rgb))
    hoverColors.push(wheelColor(WHEEL_HOVER_ALPHA, wheelLighten(rgb, WHEEL_HOVER_LIGHTEN)))
  }

  for (let cell of wheel.cells) {
    let isHover = cell.index === wheel.hover
    let isActive = cell.index === wheel.active
    let color = isHover ? hoverColors[cell.index] : (isActive ? activeColors[cell.index] : baseColors[cell.index])
    graphics.fill(centerX + cell.x, centerY + cell.y, centerX + cell.x + WHEEL_CELL, centerY + cell.y + WHEEL_CELL, color)
  }

  let font = mc.font
  let insideRadius = (WHEEL_INNER_RADIUS + WHEEL_OUTER_RADIUS) / 2
  let white = wheelColor(255, WHEEL_WHITE)
  let drewText = true

  for (let i = 0; i < count; i++) {
    let entry = wheel.entries[i]
    let mid = (i + 0.5) * step
    let dx = Math.sin(mid) * insideRadius
    let dy = -Math.cos(mid) * insideRadius
    let width = wheelTextWidth(font, entry.name)
    let scale = 1

    for (let attempt = 0; attempt < 30; attempt++) {
      let hw = (width * scale) / 2 + 3
      let hh = 5 * scale + 3
      let nearestX = Math.max(Math.abs(dx) - hw, 0)
      let nearestY = Math.max(Math.abs(dy) - hh, 0)
      let fits = Math.sqrt(nearestX * nearestX + nearestY * nearestY) >= WHEEL_INNER_RADIUS
      for (let sx of [-1, 1]) {
        for (let sy of [-1, 1]) {
          let x = dx + sx * hw
          let y = dy + sy * hh
          let radius = Math.sqrt(x * x + y * y)
          let offset = Math.atan2(Math.sin(Math.atan2(x, -y) - mid), Math.cos(Math.atan2(x, -y) - mid))
          if (radius > WHEEL_OUTER_RADIUS || (count > 1 && Math.abs(offset) > step / 2 - WHEEL_GAP / (2 * radius))) fits = false
          if (centerX + x < 2 || centerX + x > window.getGuiScaledWidth() - 2 || centerY + y < 2 || centerY + y > window.getGuiScaledHeight() - 2) fits = false
        }
      }
      if (fits) break
      scale *= 0.93
    }
    if (!wheelDrawScaledCentered(graphics, font, entry.name, centerX + dx, centerY + dy, scale, white)) drewText = false
  }

  let titleIndex = wheel.hover >= 0 ? wheel.hover : wheel.active
  if (titleIndex >= 0 && titleIndex < count) {
    let titleEntry = wheel.entries[titleIndex]
    let hint = titleIndex === wheel.active ? 'Active' : 'Release to select'
    let maxWidth = WHEEL_INNER_RADIUS * 2 - 10
    let titleScale = Math.min(1, maxWidth / Math.max(1, wheelTextWidth(font, titleEntry.name)))
    let hintScale = Math.min(1, maxWidth / Math.max(1, wheelTextWidth(font, hint)))
    if (!wheelDrawScaledCentered(graphics, font, titleEntry.name, centerX, centerY - 7, titleScale, wheelColor(255, wheelLighten(wheelTypeColor(titleEntry), 0.4)))) drewText = false
    if (!wheelDrawScaledCentered(graphics, font, hint, centerX, centerY + 7, hintScale, titleIndex === wheel.active ? white : wheelColor(255, WHEEL_HOVER_RIM))) drewText = false
  }

  wheel.textBroken = !drewText
}

KeyBindEvents.pressed(WHEEL_KEY, event => {
  wheel.held = true
  wheel.heldTicks = 0
  wheel.requested = false
})

KeyBindEvents.released(WHEEL_KEY, event => {
  let mc = WheelMC.getInstance()
  let player = mc.player
  if (!wheel.held) return
  wheel.held = false

  if (wheel.open) {
    wheelUpdateHover(mc)
    let chosen = wheel.hover
    wheelClose(mc)
    if (chosen >= 0 && player) player.sendData('songs_wheel_select', { index: chosen })
  } else if (!wheel.requested) {
    if (player) player.sendData('songs_next', {})
  }
  wheel.requested = false
})

ClientEvents.tick(event => {
  let mc = WheelMC.getInstance()
  let player = mc.player

  if (wheel.open && (!player || mc.screen != null)) {
    wheelClose(mc)
    wheel.held = false
    return
  }

  if (!wheel.held) return
  if (!player || mc.screen != null) {
    wheel.held = false
    return
  }

  wheel.heldTicks++
  if (!wheel.requested && wheel.heldTicks >= WHEEL_HOLD_TICKS) {
    wheel.requested = true
    player.sendData('songs_wheel_request', {})
  }
})

NetworkEvents.dataReceived('song_wheel', event => {
  if (!wheel.held || !wheel.requested || wheel.open) return

  let list = event.data.getList('entries', 8)
  let entries = []
  for (let i = 0; i < list.size(); i++) {
    let parts = String(list.getString(i)).split('|')
    entries.push({
      type: parts[0],
      prime: parts[1] === '1',
      name: parts.slice(2).join('|')
    })
  }
  if (entries.length === 0) return

  wheel.entries = entries
  wheel.textBroken = false
  wheel.active = event.data.getInt('active')
  wheel.hover = -1
  wheelBuildCells()

  let mc = WheelMC.getInstance()
  mc.mouseHandler.releaseMouse()
  wheel.open = true
})

NativeEvents.onEvent(
  'net.neoforged.neoforge.client.event.RenderGuiLayerEvent$Pre',
  event => {
    if (wheel.open) event.setCanceled(true)
  }
)

NativeEvents.onEvent(
  'net.neoforged.neoforge.client.event.RenderGuiEvent$Post',
  event => {
    try {
      wheelRender(event)
    } catch (err) {
      console.error('[Songs] Wheel error: ' + err)
    }
  }
)

})();
