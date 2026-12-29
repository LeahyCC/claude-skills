# Deliverables

## Contents

- [The set](#the-set)
- [Web copy and poster](#web-copy-and-poster)
- [YouTube thumbnail](#youtube-thumbnail)
- [Product Hunt](#product-hunt)
- [YouTube](#youtube)
- [Publishing is the user's](#publishing-is-the-users)

## The set

```text
renders/
  film.mp4                 1920x1080, 30 fps, the master
  film-web.mp4             the same, smaller, fast start, for the product page
  poster.jpg               1920x1080, the first frame a page shows before play
  thumbnail.jpg            1280x720, for YouTube
  captions.en.srt          the on-screen words, for YouTube and the page's <track>
  producthunt/
    icon-240.png           240x240, the product's mark
    gallery-1.png ... -6   1270x760, the first one is the share image
    listing.md             tagline, description, first comment, image order, video link note
  youtube.md               title, description, tags
```

## Web copy and poster

```bash
ffmpeg -i renders/film.mp4 -c:v libx264 -crf 21 -preset slow -pix_fmt yuv420p -c:a aac -b:a 160k \
  -movflags +faststart renders/film-web.mp4
ffmpeg -ss <end card + 4 s> -i renders/film.mp4 -frames:v 1 -q:v 2 renders/poster.jpg   # logo, line and URL all in
```

`+faststart` moves the index to the front, so the page can play before the file has downloaded. Pick a poster frame that reads as a still: the end card, or a sharp product shot with its caption landed.

## YouTube thumbnail

`templates/thumbnail.html` is a one-second HyperFrames composition in its own folder, `thumb/`. It is rendered with `snapshot`, which names any font or image that did not load (`Fonts FAILED`, `failed to load`) but still writes the picture and exits 0: read its output.

```bash
mkdir -p $P/thumb && cp <skill>/templates/thumbnail.html $P/thumb/index.html     # then fill it
cp $P/<font>.woff2 $P/thumb/                                                      # it cannot load from ../
ffmpeg -ss <hero moment> -i $P/capture.mp4 -frames:v 1 $P/thumb/hero.png
(cd $P/thumb && npx --yes hyperframes@0.9.106 snapshot . --at 0.5 --no-end -o out)
ffmpeg -i $P/thumb/out/frame-00-at-0.5s.png -q:v 3 $P/renders/thumbnail.jpg
node <skill>/scripts/qa.mjs probe $P/renders/thumbnail.jpg                        # 1280x720
```

YouTube recommends 3840x2160 at 16:9, with at least 640 px wide, as JPG or PNG, under 50 MB. 1280x720 is above the minimum and is what the template renders. For a larger one, raise `data-width` and `data-height` and scale the layout to match. Three to five words, readable at the size of a phone feed.

## Product Hunt

Images:

- **Icon**: 240x240 PNG of the product's mark, 2 MB at most. Put the real mark SVG in a one-second 240x240 composition (like `thumb/`, with `data-width="240" data-height="240"`) and `hyperframes snapshot` it, so it is drawn sharp, not scaled down from a frame.
- **Gallery**: 1270x760 PNGs, 3 to 6 of them (one is required, and Product Hunt's checklist asks for 3 or more), from the film's own frames with the caption landed. The film is 16:9 and the gallery 5:3, so scale to the height and crop the sides: `ffmpeg -ss <t> -i renders/film.mp4 -frames:v 1 -vf "scale=-2:760,crop=1270:760" gallery-2.png`. Check the caption still fits after the crop.
- **The first gallery image is the share image**: it shows when the launch is shared. Make it the thumbnail's layout at 1270x760 (the thumbnail composition with `data-width="1270" data-height="760"`): the product, the logo and the one message.

Listing (`listing.md`), from the brief: a name of 40 characters at most, a tagline of 60, a description of 500 from the README's own claims, and the maker's first comment (why it exists, who it is for, what is free). Name anything not shipped.

Lessons from uploading cut 2:

- **Use Claude in Chrome (the extension) to edit the listing.** The built-in browser cannot upload files.
- **`file_upload` only takes files from the session's folders.** Copy the images into the working folder first.
- **Upload gallery images one at a time**, in order, and check the order after each. A multi-file upload lands in any order.
- **The first image is the share image.** Set it first, check it stays first.
- **The video field takes only a YouTube or Loom link.** Upload the film to YouTube first, then paste its link.

## YouTube

`youtube.md`:

- **Title** under 70 characters: product name and the one message.
- **Description**: two lines from the brief, the URL in the first line, then the end card's facts.
- **Chapters only if every section is 10 s or longer.** YouTube needs the first at 0:00, at least three, ascending, each at least 10 s. A 40-second film cut every 2 to 4 seconds has none, so leave chapters out.
- **Captions**: upload `captions.en.srt`, one cue per caption with its on-screen times.
- **Thumbnail**: `thumbnail.jpg`.

```text
1
00:00:08,033 --> 00:00:12,033
Your whole collection.
Big art, every album, and no gap between songs.
```

## Publishing is the user's

Make every file and write the copy. Uploading to YouTube, posting on Product Hunt or changing a live listing is the user's step, or done only on their explicit go for that action.
