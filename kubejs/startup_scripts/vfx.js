global.songVfx = {}

global.playvfx = function (name, player, options) {
    if (!global.songVfx.play) {
        console.error('[Songs] VFX is not loaded')
        return false
    }
    return global.songVfx.play(name, player, options)
}