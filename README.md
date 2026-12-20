# Slate

Slate is a maths board for teachers. This repository contains the public introduction, a captioned 50-second recording of the classroom app and a small interactive board.

## Preview locally

Serve the repository root with a static web server. For example, with Node installed, run `npx serve . -l 8187` and visit [the homepage](http://localhost:8187/) or [the interactive board](http://localhost:8187/demo/). No build or backend is needed. Use a server with HTTP range support to seek through the recording.

Run the recogniser and solver tests with Node 22.7 or later using `node --test tests/demo.test.mjs`.

## What visitors can try

- **Watch Demo** plays `assets/lesson.mp4` with English captions and a transcript. The recording shows real app interactions using scripted practice handwriting. The temporary QR link in the video is inactive.
- **Try Demo** opens the board in the same page. Solve the example, graph it, then download both pages as a PDF. Or clear the board, write a line with space between symbols, choose **Read ink** and check the result. **Neaten** typesets the equation. **Undo** restores the original ink.
- The browser demo matches pen strokes against original templates for digits, x, y, a raised 2 after x, plus, minus, equals and parentheses. It can misread handwriting. The editable field accepts linear and quadratic equations in x, including forms such as `y = x^2 - 4`. For an equation with two sides the graph plots their difference. For an explicit function, **Solve** finds its real x-intercepts.
- Ink and calculations stay in the current tab. Closing the viewer keeps the board until the page is reloaded or left. PDF generation runs in the browser and loads its library on first use.

The classroom app has its own recognition model, slides, recovery, step checking and local Wi-Fi sharing. This website contains no app installer, model weights or classroom samples.

## Files and licences

The navigation, teacher guide, transcript and release notes live in `index.html`. The viewer uses `site.js` and `site.css`. The standalone board and its modules are in `demo/`.

- [Figtree](assets/figtree-LICENSE.txt) is served locally under the SIL Open Font License.
- [pdf-lib 1.17.1](demo/vendor/pdf-lib-LICENSE.md) is served locally under the MIT License.
