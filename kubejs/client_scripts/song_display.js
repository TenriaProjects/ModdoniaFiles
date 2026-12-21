const SONG_BAR_DEFAULT_MAX_ENERGY = 100
 const SONG_BAR_HEIGHT = 32
 const SONG_BAR_THICKNESS = 3
 const SONG_BAR_CURVE = 3
 const SONG_BAR_PIXEL_STEP = 2
 const SONG_BAR_OFFSET_X = 12
 const SONG_BAR_OFFSET_Y = 0
 const SONG_BAR_SMOOTHING = 0.25
 const SONG_BAR_ALPHA = 179
 const SONG_BAR_SHOW_WITHOUT_SONG = false
 const SONG_BAR_COLORS = {
     aggressium: [255, 85, 85],
     protisium: [85, 255, 255],
     mobilium: [255, 255, 85],
     supporium: [110, 185, 110]
 }

 const SONG_BAR_NO_SONG_COLOR = [170, 170, 170]
 const SONG_BAR_EMPTY_COLOR = [45, 45, 45]

 const SONG_BAR_LAYER = 'minecraft:crosshair'

 const SONG_BAR_STATE = {
     energy: 0,
     maxEnergy: SONG_BAR_DEFAULT_MAX_ENERGY,
     shown: 0,
     type: ''
 }

 const SONG_BAR_MINECRAFT =
     Java.loadClass('net.minecraft.client.Minecraft')

 NetworkEvents.dataReceived('song_energy', event => {
     SONG_BAR_STATE.energy =
         event.data.getInt('energy')

     SONG_BAR_STATE.maxEnergy =
         Math.max(1, event.data.getInt('maxEnergy'))

     SONG_BAR_STATE.type =
         String(event.data.getString('type'))
 })

 function songBarColor(alpha, rgb) {
     return (
         (alpha << 24) |
         (rgb[0] << 16) |
         (rgb[1] << 8) |
         rgb[2]
     ) | 0
 }

 function songBarDrawCurve(graphics, x, y, ratio, rgb) {
     var height = SONG_BAR_HEIGHT
     var step = SONG_BAR_PIXEL_STEP
     var thickness = SONG_BAR_THICKNESS

     var fillStart = height * (1 - ratio)
     var activeColor = songBarColor(SONG_BAR_ALPHA, rgb)
     var emptyColor = songBarColor(
         SONG_BAR_ALPHA,
         SONG_BAR_EMPTY_COLOR
     )

     for (var row = 0; row < height; row += step) {
         var bandHeight = Math.min(step, height - row)
         var progress = (row + bandHeight / 2) / height
         var curveOffset = Math.round(
             Math.sin(progress * Math.PI) * SONG_BAR_CURVE
         )

         var drawX = x + curveOffset
         var drawY = y + row
         var isFilled =
             (row + bandHeight / 2) >= fillStart

         var color = isFilled
             ? activeColor
             : emptyColor

         graphics.fill(
             drawX,
             drawY,
             drawX + thickness,
             drawY + bandHeight,
             color
         )
     }
 }

 function songBarRender(event) {
     if (SONG_BAR_MINECRAFT.getInstance().options.hideGui) return
     if (String(event.getName()) !== SONG_BAR_LAYER) return

     var state = SONG_BAR_STATE
     var rgb = SONG_BAR_COLORS[state.type]

     if (!rgb) {
         if (!SONG_BAR_SHOW_WITHOUT_SONG) return
         rgb = SONG_BAR_NO_SONG_COLOR
     }

     state.shown +=
         (state.energy - state.shown) * SONG_BAR_SMOOTHING

     if (Math.abs(state.energy - state.shown) < 0.2) {
         state.shown = state.energy
     }
     var maxEnergy = Math.max(1, state.maxEnergy)

     var ratio = Math.max(
         0,
         Math.min(1, state.shown / maxEnergy)
     )

     var window =
         SONG_BAR_MINECRAFT.getInstance().getWindow()

     var centerX = Math.floor(
         window.getGuiScaledWidth() / 2
     )

     var centerY = Math.floor(
         window.getGuiScaledHeight() / 2
     )

     var x = centerX + SONG_BAR_OFFSET_X

     var y =
         centerY -
         Math.floor(SONG_BAR_HEIGHT / 2) +
         SONG_BAR_OFFSET_Y

     var graphics = event.getGuiGraphics()
     songBarDrawCurve(
         graphics,
         x,
         y,
         ratio,
         rgb
     )
 }

 NativeEvents.onEvent(
     'net.neoforged.neoforge.client.event.RenderGuiLayerEvent$Post',
     event => {
         try {
             songBarRender(event)
         } catch (err) {
             console.error(
                 '[Songs] Energy bar drawing error: ' + err
             )
         }
     }
 )
