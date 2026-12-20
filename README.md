# Slate

Slate is an offline maths board for teachers. This repository contains the public website, teacher guide and a 50-second recording of the classroom app.

**Watch Demo** plays `assets/lesson.mp4` with English captions and a transcript. The recording shows the app reading practice handwriting, solving a quadratic equation, plotting a graph and sharing PDF notes. The QR code shown in the recording has expired.

## Preview locally

Serve the repository root with a static web server. For example, with Node installed, run `npx serve . -l 8187` and open [the homepage](http://localhost:8187/). Use a server with HTTP range support to seek through the recording. No build step is required.

## Files and licences

The navigation, teacher guide, transcript and release notes live in `index.html`. The video viewer uses `site.js` and `site.css`. [Figtree](assets/figtree-LICENSE.txt) is served locally under the SIL Open Font License.

The classroom app, model weights and classroom samples are kept separate from this site.
