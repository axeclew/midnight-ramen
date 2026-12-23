# Midnight Ramen
Created for participation in a Y-Combinator challenge. 

Deliver ramen across a fictional Tokyo expressway, through the tunnel and over the bridge before the last train leaves. The timed route is 3.6 km with 83 seconds on the clock. The switch at bottom left selects Endless, which ends when the broth runs out.

**Play offline** by opening Midnight-Ramen.html in a WebGL browser. It includes the renderer, game and skyline. No sign-in, downloads or network calls are required during play.

## Driving

- A/D or left/right to steer. Release to straighten. The car accelerates automatically.
- Space, W or up to boost. S or down to brake. Escape pauses. Touch controls support simultaneous steering and boost.
- Pass close without hitting traffic to recharge boost. Chain close passes within five seconds for up to a 5× bonus.
- Gold bowls restore 4% broth and 28% boost. Hard reversals spill soup. Rail hits cost 8% and traffic collisions cost 18%.
- The score includes distance, overtakes, close passes, pickups, remaining broth and time left on a successful delivery. Best scores stay in the browser by mode.

## Development

Run `node --test drive.test.mjs` for the simulation tests and `node build.mjs` to regenerate the standalone version. Serve this directory with a static HTTP server to play the modular version. No package install needed.

The 3D vehicles, road, street furniture, signs, bridge, train and particle effects are generated in city.js. The distant city panorama is generated artwork. The score and engine sound are synthesized with Web Audio.

## Three.js license

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
