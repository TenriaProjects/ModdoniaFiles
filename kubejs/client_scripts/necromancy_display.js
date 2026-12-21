const SOUL_BAR_DEFAULT_MAX_SOULS = 100
const SOUL_BAR_DEBUG_PREVIEW = false
const SOUL_BAR_DEBUG_PACKETS = false
const SOUL_BAR_HEIGHT = 32
const SOUL_BAR_THICKNESS = 3
const SOUL_BAR_CURVE = 3
const SOUL_BAR_PIXEL_STEP = 2
const SOUL_BAR_OFFSET_X = 12
const SOUL_BAR_OFFSET_Y = 0
const SOUL_BAR_SMOOTHING = 0.25
const SOUL_BAR_ALPHA = 179
const SOUL_BAR_COLOR = [175, 85, 255]
const SOUL_BAR_EMPTY_COLOR = [45, 45, 45]

const SOUL_BAR_LAYER = 'minecraft:crosshair'

const SOUL_BAR_STATE = {
    souls: 0,
    maxSouls: SOUL_BAR_DEFAULT_MAX_SOULS,
    shown: 0,
    active: false
}

const SOUL_BAR_MINECRAFT =
    Java.loadClass('net.minecraft.client.Minecraft')

NetworkEvents.dataReceived('necromancy_souls', event => {
    var data = event.data
    SOUL_BAR_STATE.souls = Math.max(0, Number(data.getInt('souls')))
    SOUL_BAR_STATE.maxSouls = Math.max(1, Number(data.getInt('maxSouls')))
    SOUL_BAR_STATE.active = String(data.getString('type')) === 'necromancy'
    if (SOUL_BAR_DEBUG_PACKETS) {
        console.info('[Necromancy] Received: active=' + SOUL_BAR_STATE.active +
            ', souls=' + SOUL_BAR_STATE.souls + '/' + SOUL_BAR_STATE.maxSouls)
    }
})

function soulBarColor(alpha, rgb) {
    return (
        (alpha << 24) |
        (rgb[0] << 16) |
        (rgb[1] << 8) |
        rgb[2]
    ) | 0
}

function soulBarDrawCurve(graphics, x, y, ratio, rgb) {
    var height = SOUL_BAR_HEIGHT
    var step = SOUL_BAR_PIXEL_STEP
    var thickness = SOUL_BAR_THICKNESS

    var fillStart = height * (1 - ratio)
    var activeColor = soulBarColor(SOUL_BAR_ALPHA, rgb)
    var emptyColor = soulBarColor(
        SOUL_BAR_ALPHA,
        SOUL_BAR_EMPTY_COLOR
    )

    for (var row = 0; row < height; row += step) {
        var bandHeight = Math.min(step, height - row)
        var progress = (row + bandHeight / 2) / height
        var curveOffset = Math.round(
            Math.sin(progress * Math.PI) * SOUL_BAR_CURVE
        )

        var drawX = x - curveOffset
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

function soulBarRender(event) {
    if (SOUL_BAR_MINECRAFT.getInstance().options.hideGui) return
    if (String(event.getName()) !== SOUL_BAR_LAYER) return

    var state = SOUL_BAR_STATE
    if (!state.active && !SOUL_BAR_DEBUG_PREVIEW) return
    var rgb = SOUL_BAR_COLOR

    state.shown +=
        ((SOUL_BAR_DEBUG_PREVIEW ? 50 : state.souls) - state.shown) * SOUL_BAR_SMOOTHING

    if (Math.abs((SOUL_BAR_DEBUG_PREVIEW ? 50 : state.souls) - state.shown) < 0.2) {
        state.shown = SOUL_BAR_DEBUG_PREVIEW ? 50 : state.souls
    }
    var maxSouls = Math.max(1, state.maxSouls)

    var ratio = Math.max(
        0,
        Math.min(1, state.shown / maxSouls)
    )

    var window =
        SOUL_BAR_MINECRAFT.getInstance().getWindow()

    var centerX = Math.floor(
        window.getGuiScaledWidth() / 2
    )

    var centerY = Math.floor(
        window.getGuiScaledHeight() / 2
    )

    var x = centerX - SOUL_BAR_OFFSET_X - SOUL_BAR_THICKNESS

    var y =
        centerY -
        Math.floor(SOUL_BAR_HEIGHT / 2) +
        SOUL_BAR_OFFSET_Y

    var graphics = event.getGuiGraphics()
    soulBarDrawCurve(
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
            soulBarRender(event)
        } catch (err) {
            console.error(
                '[Necromancy] Soul bar drawing error: ' + err
            )
        }
    }
)

var soulBarHadWorld = false
ClientEvents.tick(event => {
    var hasWorld = SOUL_BAR_MINECRAFT.getInstance().level != null
    if (soulBarHadWorld && !hasWorld) {
        SOUL_BAR_STATE.active = false
        SOUL_BAR_STATE.souls = 0
        SOUL_BAR_STATE.shown = 0
    }
    soulBarHadWorld = hasWorld
})
