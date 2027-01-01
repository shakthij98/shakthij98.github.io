# shakthij98.github.io

Personal website and CV of Shakthivelu Janardhanan. Plain HTML, CSS, and JavaScript: no build step, no external requests, no tracking.

## See it on your computer

Download the repository and double-click `index.html`. To run it as a local server instead:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Change something

| What | Where |
| --- | --- |
| All text: CV, projects, tools, papers, awards | `data/profile.js` |
| Profile photo (square) | `assets/photo.jpg` |
| Colors and layout | `assets/style.css` |
| City map, cut sets, and routes | `assets/network.js` |
| Demo menu, the good/bad tiles, the line charts | `assets/demos.js` |
| RAN demo | `assets/split.js` |
| Satellite-RAN demo | `assets/satellite.js` |
| Rail demo | `assets/rail.js` |
| Access network demo | `assets/access.js` |
| Sovereignty demo, paper list, contact menu, filters | `assets/site.js` |
| Drawings in the paper drop-downs (the words are in `data/profile.js`, `brief`) | `assets/figures.js` |

After changing `assets/style.css`, raise the number in `style.css?v=9` in `index.html`, so returning visitors don't see new pages with old styles.

After changing `data/profile.js`, rebuild the PDF so it matches the page:

```
pip install reportlab
python tools/build_cv.py
```

`python tools/build_cv.py --private contact.json` makes a copy with the phone number for job applications. It lands in `cv/private/`, which git ignores.

## Credits

Topology: "nobel-germany" from [SNDlib](https://sndlib.put.poznan.pl/). Typeface: [Montserrat](https://github.com/JulietaUla/Montserrat), SIL Open Font License (`assets/fonts/OFL.txt`).
