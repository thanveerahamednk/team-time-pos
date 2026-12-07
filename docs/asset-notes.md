# TeaTime visual assets

PWA launch icons under `public/icons/` are rasterized from the source-owned `public/favicon.svg` tea-cup mark by `scripts/generate-pwa-icons.mjs`. The maskable icon has additional safe-area padding. No external images or fonts are downloaded during generation.

The sample profile image at `public/images/avatar.svg` is an original local illustration.

Employee portraits in `public/images/employees/` are public sample images downloaded from [Pravatar](https://i.pravatar.cc/) using `scripts/download-employee-avatars.mjs`. They illustrate fictional staff records. Local copies keep the employee screens independent of an external image host.

The sign-in card artwork at `public/images/login-background.png` was generated with the built-in imagegen tool to match the supplied reference: a warm cafe wall, pendant lamp, tea and samosas on a marble counter at left, and a glass-fronted restaurant at sunset fading into a pale form background at right. Text and form controls are rendered in the app.

The login image at `public/images/teatime-login.png` was made with the built-in imagegen tool. Prompt: “Warm editorial food photograph, vertical 4:5. Glass cup of amber Indian tea with steam and a saucer, two golden samosas and red chutney on an ivory marble café counter. Food in the bottom third, pale cream plaster wall above with calm space for UI copy. Soft afternoon sunlight, out-of-focus green leaves and a dark pendant lamp. Warm cream, sand and peach. No text, logos or people.”

Menu and restaurant photographs are downloaded from Unsplash by `scripts/download-assets.mjs`. DM Sans and DM Serif Display fonts are from Google Fonts, with their open font licenses in this directory. All shipped image and font assets are local so native UI rendering does not depend on a remote image host.
