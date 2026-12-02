[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/aahcoba8-maker/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/aahcoba8-maker/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Lumenkeeper — Hold the Last Light

A single-screen arcade survival shooter. You are the Last Lantern, a golden
orb in a dark arena. Move with WASD or arrows, aim with the mouse, hold click
or Space to fire bolts of light. Shift or right-click unleashes a Nova blast
that clears nearby wisps — Nova charges refill by collecting ember shards.

Four original wisp types hunt you: Cinder drifts toward your light, Gale
telegraphs then dashes, Hollow splits into two minis when destroyed, and the
great Maw orbits slowly while birthing Cinders. Waves escalate in size and
speed. Destroyed wisps drop ember shards that raise your score multiplier up
to x8 — but the multiplier decays, and taking a hit resets it. Grazing a wisp
pays a small bonus. Three lantern flames are your lives; when they are gone
the light fades and your final score is shown — press R to play again
instantly.

Everything is drawn on canvas with no libraries and no network: neon glow
sprites, particles, floating score popups, and a radial lantern light that
pushes back the dark. Sounds are synthesized WebAudio blips.

Play locally: `node serve.ts`, then open http://localhost:8080/game/index.html
