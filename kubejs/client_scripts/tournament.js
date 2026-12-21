(function () {
    var ROUND_CHANNEL = 'chaos:tournament_rounds';
    var ROUNDS = 7;
    var WIDTH = 182, HEIGHT = 5;
    var failed = false;
    var seen = false, rendered = false;
    try {
        var Event = Java.loadClass('net.neoforged.neoforge.client.event.CustomizeGuiOverlayEvent$BossEventProgress');
        var Minecraft = Java.loadClass('net.minecraft.client.Minecraft');
        NativeEvents.onEvent(Event, function(e) {
            if (failed) return;
            try {
                var component = e.getBossEvent().getName();
                var name = String(component.getString());
                if (!seen) { seen = true; console.info('[TournamentRounds] Bossbar render event received'); }
                var marker = String(component.getStyle().getInsertion());
                if (marker.indexOf(ROUND_CHANNEL + ':') !== 0) return;
                var match = /^(\d+)-(\d+)-(\d+)$/.exec(marker.substring(ROUND_CHANNEL.length + 1));
                if (!match) return;
                var counts = [Number(match[1]), Number(match[2]), Number(match[3])];
                if (counts[0] + counts[1] + counts[2] !== ROUNDS) return;
                var g = e.getGuiGraphics(), x = e.getX(), y = e.getY();
                var font = Minecraft.getInstance().font;
                var titleWidth = font['width(java.lang.String)'](name);
                var tx = Math.floor(x + (WIDTH - titleWidth) / 2);
                g['drawString(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int,int,boolean)'](font, component, tx, y - 9, 0xffffff, true);
                var palette = [
                    [0xff005500 | 0, 0xff55ff55 | 0, 0xff00aa00 | 0, 0xff007700 | 0],
                    [0xff363636 | 0, 0xffa5a5a5 | 0, 0xff777777 | 0, 0xff555555 | 0],
                    [0xff681818 | 0, 0xffff6666 | 0, 0xffdc3030 | 0, 0xff9d2020 | 0]
                ];
                g.fill(x, y, x + WIDTH, y + HEIGHT, 0xff151515 | 0);
                for (var i = 0; i < ROUNDS; i++) {
                    var side = i < counts[0] ? 0 : i < counts[0] + counts[1] ? 1 : 2;
                    var p = palette[side];
                    var left = x + Math.round(WIDTH * i / ROUNDS);
                    var right = x + Math.round(WIDTH * (i + 1) / ROUNDS);
                    g.fill(left + 1, y, right, y + HEIGHT, p[0]);
                    g.fill(left + 1, y + 1, right - 1, y + 2, p[1]);
                    g.fill(left + 1, y + 2, right - 1, y + 3, p[2]);
                    g.fill(left + 1, y + 3, right - 1, y + 4, p[3]);
                }
                e.setCanceled(true);
                if (!rendered) { rendered = true; console.info('[TournamentRounds] Custom bossbar rendered successfully'); }
            } catch(err) {
                failed = true;
                console.error('[TournamentRounds] Custom bossbar disabled; vanilla fallback: ' + err);
            }
        });
    } catch(err) {
    }
})();
