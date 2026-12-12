# The Clever Part: YouTube channel setup

Handle: **@cleverpartexplained**. Everything below is done in **YouTube Studio** (studio.youtube.com) on a computer.

## 1. Customization → Profile

| Field | What to put |
|---|---|
| Picture | `icon.png` (800×800) |
| Banner image | `banner.png` (2560×1440; all text sits in the area every device shows) |
| Video watermark | `watermark.png` (150×150). Display time: **End of video** |
| Name | `The Clever Part` |
| Handle | `@cleverpartexplained` |
| Description | Copy the block below |
| Links | Leave empty for now |
| Contact info | Your own business email (optional) |

**Channel description:**

```
The clever engineering hiding inside ordinary things.

Pens, locks, zippers, seatbelts, engines: I take everyday objects apart and show you the one part that makes them work, why it's shaped that way, and why someone had to invent it.

Real objects, real footage, no fluff. New video every week.
```

## 2. Customization → Layout

- Channel trailer / Featured video: **leave empty** until you have 3 videos.
- Sections: leave the default until you have 3 videos.

## 3. Settings → Channel

**Basic info**
- Country of residence: **the country you actually live in** (this decides tax and payouts, so it must be true).
- Keywords (paste as-is):
  `"how it works" "engineering explained" "how things work" mechanism "everyday objects" "hidden engineering" "how is it made" "inside look" teardown "clever design"`

**Advanced settings**
- Audience: **No, set this channel as not made for kids**.

## 4. Settings → Upload defaults

**Basic info**
- Title: leave empty
- Description template (paste, then edit per video):

```
[ONE SENTENCE: what this video shows]

Chapters:
0:00 

About The Clever Part: the clever engineering hiding inside ordinary things. New video every week.
#howitworks #engineering
```

- Visibility: **Private** (you switch to Public when it's ready)
- Tags: `how it works, engineering explained, how things work, mechanism, everyday objects`

**Advanced settings**
- Category: **Science & Technology**
- Video language and title/description language: **English**
- License: **Standard YouTube License**
- Allow embedding: on
- Comments: **On**, "Hold potentially inappropriate comments for review"
- Show how many viewers like this video: on

## 5. Settings → Permissions / Features

- **Verify the channel with your phone number** (Settings → Channel → Feature eligibility). You need this for custom thumbnails and videos longer than 15 minutes.

## 6. Clean out the GTA leftovers

1. Studio → **Content** → **Videos** tab and **Shorts** tab: tick all GTA videos → Edit → Visibility → **Private** (or Delete, your choice).
2. Studio → **Content** → **Playlists**: delete or make private any GTA playlists.
3. Studio → **Customization**: remove any GTA links.

## 7. On every upload (checklist)

- "Altered or synthetic content": **No**, as long as it's your own real footage.
- Made for kids: **No**.
- Custom thumbnail: always (needs step 5).
- Add chapters in the description (`0:00 Intro` etc.).
- End screen: "Subscribe" + "Best for viewer" video.

## Monetization targets (YouTube Partner Program)

[Likely, check YouTube's current page before relying on it]
- Ads revenue: **1,000 subscribers + 4,000 watch hours in the last 12 months**.
- Earlier tier (memberships, Super Thanks): **500 subscribers + 3 uploads in 90 days + 3,000 watch hours in 12 months**.

## Regenerating the images

`make.py` writes `icon.svg` and `banner.svg`; `shot.js` (Node + Playwright) renders them to PNG:

```
python3 make.py && node shot.js .
```
